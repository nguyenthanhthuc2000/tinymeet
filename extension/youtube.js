// On YouTube: shows the subtitles on the video itself (also in full screen, where the side panel is hidden) and tells
// the panel when the viewer pauses, plays, or jumps to another place or video. Silent until a session uses this tab.
const PLAYERS = "#movie_player, #shorts-player";
const HIDE_AFTER_MS = 8000;

let active = false;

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

function write(line, text) {
  line.textContent = text;
  clearTimeout(timers.get(line));
  timers.set(line, setTimeout(() => { line.textContent = ""; }, HIDE_AFTER_MS));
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

chrome.runtime.onMessage.addListener((message) => {
  if (message.type === "session") {
    active = message.on;
    if (!active) { clear(); host.remove(); }
  } else if (message.type === "caption") {
    active = true; // also after the page was reloaded in the middle of a session
    if (message.text !== undefined) write(main, message.text);
    if (message.live !== undefined) write(live, message.live);
    place();
  }
});

function tellPanel(change) {
  if (active && chrome.runtime?.id) chrome.runtime.sendMessage({ to: "panel", type: "video", change }).catch(() => {});
}

const CHANGES = { pause: "pause", play: "play", seeking: "jump", loadstart: "jump" };
for (const [event, change] of Object.entries(CHANGES)) {
  // Media events do not bubble, but they can be captured. Other videos on the page are muted previews.
  document.addEventListener(event, ({ target }) => {
    if (!target.closest?.(PLAYERS)) return;
    if (change === "jump") clear();
    tellPanel(change);
  }, true);
}
