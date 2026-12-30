// Turns a click on the icon into a tab audio stream for the offscreen document.
// Keeps no state of its own: Chrome may stop this worker at any time.
let creating = null;

async function ensureOffscreen() {
  const open = await chrome.runtime.getContexts({ contextTypes: ["OFFSCREEN_DOCUMENT"] });
  if (open.length) return;
  creating ??= chrome.offscreen.createDocument({
    url: "offscreen.html",
    reasons: ["USER_MEDIA"],
    justification: "Listen to the tab's audio, play it back, and recognize speech on the device.",
  }).finally(() => { creating = null; });
  await creating;
}

async function start(tabId) {
  await chrome.storage.session.remove("startError");
  const { source } = await chrome.storage.local.get("source");
  if (!source) return; // first run: the panel asks for the languages first
  try {
    await ensureOffscreen();
    // A tab can be captured only once, so any earlier capture has to end first.
    await chrome.runtime.sendMessage({ to: "offscreen", type: "stop" });
    const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tabId });
    // Speech recognition is only needed where YouTube has no transcript, which youtube.js finds out.
    const transcript = await chrome.tabs.sendMessage(tabId, { type: "hasTranscripts" }).catch(() => false);
    await chrome.runtime.sendMessage({ to: "offscreen", type: "start", streamId, source, tabId, transcript });
  } catch (error) {
    console.warn("Could not start:", error);
    await chrome.storage.session.set({ startError: { at: Date.now() } });
  }
}

async function startUnlessRunning(tabId) {
  const state = await chrome.runtime.sendMessage({ to: "offscreen", type: "getState" }).catch(() => null);
  const running = state && ["loading", "listening", "transcript"].includes(state.phase);
  if (!running || state.tabId !== tabId) await start(tabId);
}

chrome.action.onClicked.addListener((tab) => {
  // open() needs the click itself, so it comes before anything asynchronous.
  chrome.sidePanel.open({ windowId: tab.windowId }).catch(console.warn);
  startUnlessRunning(tab.id);
});

chrome.runtime.onMessage.addListener((message, _sender, respond) => {
  if (message.to !== "background" || message.type !== "start") return;
  start(message.tabId).then(() => respond(true));
  return true;
});
