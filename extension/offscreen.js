// Owns the tab's audio: plays it back to the user and feeds it to the recognizer.
const DUCKED_VOLUME = 0.2;
const RAMP_SECONDS = 0.08;
const PANEL_TIMEOUT_MS = 10_000;

let state = { phase: "idle" };
let capture = null; // { stream, playback, gain, recognition }
let worker = null;
let panels = 0;
let resets = 0; // asked of the worker and not done yet: what it still sends is from before the jump

function setState(next) {
  state = { ...next, tabId: capture?.tabId };
  toPanel({ type: "state", state });
}

function toPanel(message) {
  // Rejects when no panel is open, which is fine.
  chrome.runtime.sendMessage({ to: "panel", ...message }).catch(() => {});
}

async function start({ streamId, source, tabId, transcript }) {
  stop();
  let mine;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { mandatory: { chromeMediaSource: "tab", chromeMediaSourceId: streamId } },
    });
    // Capturing mutes the tab, so its sound is played again here.
    const playback = new AudioContext();
    const gain = playback.createGain();
    playback.createMediaStreamSource(stream).connect(gain).connect(playback.destination);
    const recognition = new AudioContext({ sampleRate: 16000 });
    mine = capture = { stream, playback, gain, recognition, tabId };
    stream.getAudioTracks()[0].onended = () => { if (capture === mine) stop(); };

    await recognition.audioWorklet.addModule("pcm-worklet.js");
    if (capture !== mine) return;
    const tap = new AudioWorkletNode(recognition, "pcm", {
      channelCount: 1, channelCountMode: "explicit", // mixes stereo down
    });
    tap.port.onmessage = ({ data }) => worker?.postMessage({ type: "audio", pcm: data }, [data.buffer]);
    recognition.createMediaStreamSource(stream).connect(tap).connect(recognition.destination);
    if (transcript) followTranscript();
    else recognize(source);
  } catch (error) {
    if (mine && capture !== mine) return;
    fail("capture", error);
  }
}

/** The panel reads the video's transcript: only the volume is needed from here. */
function followTranscript() {
  worker?.terminate();
  worker = null;
  setState({ phase: "transcript" });
}

function recognize(source) {
  worker?.terminate();
  resets = 0;
  const mine = worker = new Worker("asr-worker.js", { type: "module" });
  setState({ phase: "loading", progress: 0 });
  mine.onmessage = ({ data }) => {
    if (worker !== mine) return;
    if (data.type === "progress") setState({ phase: "loading", progress: data.progress });
    else if (data.type === "ready") setState({ phase: "listening" });
    else if (data.type === "error") fail(data.code, data.reason);
    else if (data.type === "reset") resets--;
    else if (!resets) toPanel(data);
  };
  mine.onerror = (event) => { if (worker === mine) fail("recognize", event.message); };
  mine.postMessage({ type: "start", source });
}

function release() {
  worker?.terminate();
  worker = null;
  if (!capture) return;
  const { stream, playback, recognition } = capture;
  capture = null;
  for (const track of stream.getTracks()) track.stop();
  playback.close();
  recognition.close();
}

function stop() {
  release();
  setState({ phase: "idle" });
}

function fail(code, reason) {
  console.error(code, reason);
  release();
  setState({ phase: "error", code });
}

function duck(on) {
  if (!capture) return;
  const { gain, playback } = capture;
  gain.gain.setTargetAtTime(on ? DUCKED_VOLUME : 1, playback.currentTime, RAMP_SECONDS);
}

chrome.runtime.onMessage.addListener((message, _sender, respond) => {
  if (message.to !== "offscreen") return;
  if (message.type === "start") {
    start(message);
    setTimeout(() => { if (!panels) stop(); }, PANEL_TIMEOUT_MS);
  } else if (message.type === "stop") stop();
  else if (message.type === "duck") duck(message.on);
  else if (message.type === "reset" && worker) {
    resets++;
    worker.postMessage({ type: "reset" });
  } else if (message.type === "recognize" && capture) recognize(message.source);
  else if (message.type === "followTranscript" && capture) followTranscript();
  respond(state);
});

// The panel is the only control, so closing it ends everything.
chrome.runtime.onConnect.addListener((port) => {
  panels++;
  port.onDisconnect.addListener(() => { if (--panels === 0) stop(); });
});
