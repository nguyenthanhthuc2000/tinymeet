// On YouTube: shows the subtitles on the video itself (also in full screen, where the side panel is hidden), reads the
// video's transcript, and tells the panel where the video is. Does nothing until a session uses this tab.
const PLAYERS = "#movie_player, #shorts-player";
const HIDE_AFTER_MS = 8000;

let active = false;

const toPanel = (message) => {
  // chrome.runtime.id is gone once the extension was updated under an open page.
  if (chrome.runtime?.id) chrome.runtime.sendMessage({ to: "panel", ...message }).catch(() => {});
};
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---- Subtitles on the video ----

const host = document.createElement("div");
const box = host.attachShadow({ mode: "open" });
box.innerHTML = `<style>
  :host { position: absolute; inset: auto 0 72px; z-index: 40; pointer-events: none; text-align: center; }
  :host(.top) { inset: 56px 0 auto; }
  p { width: fit-content; max-width: 84%; margin: 4px auto; padding: 2px 10px; border-radius: 4px;
      background: rgb(0 0 0 / .78); color: #fff; font: 14px/1.4 system-ui, sans-serif; overflow-wrap: anywhere; }
  p:empty { display: none; }
  #main { font-size: clamp(16px, 2.4vw, 32px); }
  #live { color: #d5dbd9; }
</style><p id="main"></p><p id="live"></p>`;
const timers = new Map();
const main = box.getElementById("main");
const live = box.getElementById("live");

function write(line, text, ms = HIDE_AFTER_MS) {
  line.textContent = text;
  clearTimeout(timers.get(line));
  timers.set(line, setTimeout(() => { line.textContent = ""; }, ms));
}

function place() {
  // A hidden player (the one of a page left behind) has no boxes.
  const player = [...document.querySelectorAll(PLAYERS)].find((element) => element.getClientRects().length);
  if (!player) return;
  if (host.parentElement !== player) player.append(host);
  // YouTube's own captions sit at the bottom, so move out of their way.
  host.className = player.querySelector('.ytp-subtitles-button[aria-pressed="true"]') ? "top" : "";
}

function clear() {
  main.textContent = live.textContent = "";
}

// ---- Transcript ----

const OPEN_BUTTON = "ytd-video-description-transcript-section-renderer button";
const SEGMENTS = "transcript-segment-view-model, ytd-transcript-segment-renderer";
const TIMESTAMP = ".ytwTranscriptSegmentViewModelTimestamp, .segment-timestamp";
const TEXT = ".ytAttributedStringHost, .segment-text";
const BUTTON_WAIT_MS = 6000;
const CLICK_AGAIN_MS = 3000;
const TOTAL_WAIT_MS = 12_000;

let video = null; // the video whose transcript was asked for last
let lastRead = "";
let following = false; // the panel has this video's transcript and needs the time

const currentVideo = () => (location.pathname === "/watch" ? new URLSearchParams(location.search).get("v") : null);

function readSegments() {
  return [...document.querySelectorAll(SEGMENTS)].map((segment) => ({
    start: (segment.querySelector(TIMESTAMP)?.textContent ?? "").trim().split(":")
      .reduce((seconds, part) => seconds * 60 + Number(part), 0),
    text: segment.querySelector(TEXT)?.textContent.trim() ?? "",
  })).filter(({ start, text }) => text && Number.isFinite(start));
}

/**
 * The transcript, through the panel YouTube offers every viewer: opened, read, and closed again.
 * Null when the video has none, or the viewer has moved on.
 */
async function readTranscript(id) {
  const start = Date.now();
  let clicked = 0;
  while (id === video && Date.now() - start < TOTAL_WAIT_MS) {
    const lines = readSegments();
    // YouTube keeps the last video's lines for a moment after it changes video.
    if (lines.length && JSON.stringify(lines) !== lastRead) {
      lastRead = JSON.stringify(lines);
      if (clicked) closePanel();
      return lines;
    }
    const button = document.querySelector(OPEN_BUTTON);
    if (!button && !clicked && Date.now() - start > BUTTON_WAIT_MS) return null;
    // The page may not react yet to a click right after it changed, so ask again if nothing comes.
    if (button && !lines.length && Date.now() - clicked > CLICK_AGAIN_MS) {
      button.click();
      clicked = Date.now();
    }
    await wait(150);
  }
  if (clicked) closePanel();
  return null;
}

function closePanel() {
  document.querySelector(SEGMENTS)?.closest("ytd-engagement-panel-section-list-renderer")
    ?.querySelector("#visibility-button button")?.click();
}

async function sendTranscript() {
  const id = video = currentVideo();
  following = false;
  toPanel({ type: "transcript", video: id, loading: true });
  const lines = id && await readTranscript(id).catch((error) => { console.warn("tinymeet:", error); return null; });
  if (!active || id !== video) return;
  following = Boolean(lines);
  toPanel({ type: "transcript", video: id, lines });
}

document.addEventListener("yt-navigate-finish", () => {
  if (!active || currentVideo() === video) return;
  clear();
  sendTranscript();
});

// ---- The panel's requests, and what the viewer does ----

function begin() {
  if (active) return;
  active = true;
  lastRead = "";
  sendTranscript();
}

chrome.runtime.onMessage.addListener((message, _sender, respond) => {
  if (message.type === "hasTranscripts") respond(currentVideo() !== null);
  else if (message.type === "session") {
    if (message.on) return begin();
    active = following = false;
    video = null;
    clear();
    host.remove();
  } else if (message.type === "caption" && active) {
    if (message.text !== undefined) write(main, message.text, message.ms);
    if (message.live !== undefined) write(live, message.live);
    place();
  }
});

function onPlayer(event, act) {
  // Media events do not bubble, but they can be captured. Other videos on the page are muted previews.
  document.addEventListener(event, ({ target }) => {
    const player = active && target.closest?.(PLAYERS);
    if (player) act(target, player.classList.contains("ad-showing"));
  }, true);
}

onPlayer("pause", () => toPanel({ type: "video", change: "pause" }));
onPlayer("play", () => toPanel({ type: "video", change: "play" }));
for (const event of ["seeking", "loadstart"]) {
  onPlayer(event, () => {
    clear();
    toPanel({ type: "video", change: "jump" });
  });
}
onPlayer("timeupdate", ({ currentTime, playbackRate, seeking }, ad) => {
  // An advertisement plays in the same element, with a time of its own.
  if (following && !ad && !seeking) toPanel({ type: "time", video: currentVideo(), time: currentTime, speed: playbackRate });
});

toPanel({ type: "page" }); // a session may be waiting for this page to come back after a reload
