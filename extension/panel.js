import { canTranslate, defaultTarget, languageName, SOURCES, TARGETS, translationCode } from "./lib/languages.js";
import { SpeechQueue } from "./lib/speech-queue.js";
import { pickVoice, voicesFor } from "./lib/voices.js";

const MAX_SENTENCES = 200;
const $ = (id) => document.getElementById(id);
const t = (key, ...args) => chrome.i18n.getMessage(key, args.map(String));
const ui = chrome.i18n.getUILanguage();
const toOffscreen = (message) => chrome.runtime.sendMessage({ to: "offscreen", ...message }).catch(() => null);

const settings = {
  source: null, target: defaultTarget(ui), speak: true, overlay: true, voices: {},
  ...await chrome.storage.local.get(["source", "target", "speak", "overlay", "voices"]),
};
let phase = "idle";
let tabId = null; // the tab being heard
let jumps = 0; // resets not confirmed yet: words that still arrive are from before the jump
let place = 0; // grows when the video jumps, so that sentences from before are not read
let offscreen = null; // open while a session runs, so that closing the panel ends it
let voices = [];
let translator = null;
let pair = 0; // grows with every change of languages, so that late answers are ignored
let translating = Promise.resolve();

// ---- Settings ----

function fillLanguages(select, codes, selected) {
  const options = codes.map((code) => new Option(languageName(code, ui), code));
  options.sort((a, b) => a.text.localeCompare(b.text, ui));
  select.replaceChildren(...options);
  select.value = selected;
}

function save(changes) {
  Object.assign(settings, changes);
  return chrome.storage.local.set(changes);
}

async function refreshVoices() {
  voices = voicesFor(settings.target, await chrome.tts.getVoices());
  const options = voices.map(({ voiceName, remote }) =>
    new Option(remote ? t("networkVoice", voiceName) : voiceName, voiceName));
  const current = pickVoice(voices, settings.voices[settings.target]);
  if (!current) options.unshift(new Option(t("noVoice"), ""));
  $("voice").replaceChildren(...options);
  $("voice").value = current?.voiceName ?? "";
  $("voice").disabled = !voices.length;
  showNotice();
}

const currentVoice = () => pickVoice(voices, settings.voices[settings.target]);

// ---- Translation ----

let translation = "none"; // none | same | needsPack | packLoading | packFailed | ready
let packProgress = 0;

function showNotice() {
  const text = {
    none: () => t("onlySubtitles"),
    same: () => t("sameLanguage"),
    needsPack: () => t("needsPack"),
    packLoading: () => t("packLoading", packProgress),
    packFailed: () => t("packFailed"),
    ready: () => (settings.speak && !currentVoice() ? t("noDeviceVoice") : ""),
  }[translation]();
  $("notice-text").textContent = text;
  $("notice").hidden = !text;
  $("get-pack").hidden = translation !== "needsPack" && translation !== "packFailed";
}

function setTranslation(next) {
  translation = next;
  showNotice();
}

function languagePair() {
  return { sourceLanguage: translationCode($("source").value), targetLanguage: settings.target };
}

async function preparePair() {
  const mine = ++pair;
  translator?.destroy();
  translator = null;
  const languages = languagePair();
  if (languages.sourceLanguage === languages.targetLanguage) return setTranslation("same");
  if (!canTranslate($("source").value) || !("Translator" in self)) return setTranslation("none");
  const available = await Translator.availability(languages).catch(() => "unavailable");
  if (mine !== pair) return;
  if (available === "unavailable") setTranslation("none");
  else if (available === "available") await createTranslator();
  else setTranslation("needsPack"); // a download has to start from a click
}

async function createTranslator() {
  const mine = pair;
  packProgress = 0;
  setTranslation("packLoading");
  try {
    const created = await Translator.create({
      ...languagePair(),
      monitor: (monitor) => monitor.addEventListener("downloadprogress", ({ loaded }) => {
        if (mine !== pair || translation !== "packLoading") return;
        packProgress = Math.round(loaded * 100);
        showNotice();
      }),
    });
    if (mine !== pair) return created.destroy();
    translator = created;
    setTranslation("ready");
  } catch (error) {
    console.warn("Translator:", error);
    if (mine === pair) setTranslation(error.name === "NotAllowedError" ? "needsPack" : "packFailed");
  }
}

// ---- Reading aloud ----

function speak(text, rate) {
  const voice = currentVoice();
  if (!voice) return Promise.resolve();
  return new Promise((resolve) => {
    chrome.tts.speak(text, {
      voiceName: voice.voiceName, extensionId: voice.extensionId, lang: voice.lang, rate,
      onEvent: ({ type }) => { if (["end", "interrupted", "cancelled", "error"].includes(type)) resolve(); },
    }).catch((error) => { console.warn("TTS:", error); resolve(); });
  });
}

const speech = new SpeechQueue(speak, (on) => toOffscreen({ type: "duck", on }));

function silence() {
  speech.clear();
  chrome.tts.stop();
}

// ---- Subtitles on the video (youtube.js) ----

const toTab = (message) => { if (tabId !== null) chrome.tabs.sendMessage(tabId, message).catch(() => {}); };

function showOnVideo(caption) {
  if (settings.overlay) toTab({ type: "caption", ...caption });
}

/** The sentence still being spoken, translated as it grows: one at a time, always the newest text. */
let draft = null;
let drafting = false;

async function showDraft(text) {
  draft = text;
  if (!settings.overlay || drafting) return;
  drafting = true;
  while (draft) {
    const source = draft;
    const using = translator;
    const from = place;
    draft = null;
    const live = using ? await using.translate(source).catch(() => "") : source;
    // Dropped when the sentence ended meanwhile, or when the video or the languages changed.
    if (live && using === translator && from === place && $("partial").textContent) showOnVideo({ live });
  }
  drafting = false;
}

async function videoChanged(change) {
  if (change === "pause") chrome.tts.pause();
  else if (change === "play") chrome.tts.resume();
  else {
    place++;
    draft = null;
    silence();
    $("partial").textContent = "";
    jumps++;
    await toOffscreen({ type: "reset" });
    jumps--;
  }
}

// ---- Captions ----

function paragraph(className, text) {
  const p = document.createElement("p");
  p.className = className;
  p.textContent = text;
  return p;
}

/** Keeps the newest line in view, unless the reader has scrolled up. */
function keepingScroll(change) {
  const box = $("captions");
  const atEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
  change();
  if (atEnd) box.scrollTop = box.scrollHeight;
}

function addSentence(text) {
  const item = document.createElement("li");
  const original = paragraph("original", text);
  original.lang = translationCode($("source").value);
  item.className = "untranslated";
  item.append(original);
  keepingScroll(() => {
    $("empty").hidden = true;
    $("partial").textContent = "";
    $("sentences").append(item);
    if ($("sentences").children.length > MAX_SENTENCES) $("sentences").firstChild.remove();
  });
  draft = null;
  const using = translator;
  const from = place;
  if (using) translating = translating.then(() => translate(item, text, using, from));
  else showOnVideo({ text, live: "" });
}

async function translate(item, text, using, from) {
  if (using !== translator) return;
  let result;
  try {
    result = await using.translate(text);
  } catch (error) {
    if (using !== translator) return;
    console.warn("Translate:", error);
    keepingScroll(() => item.append(paragraph("note", t("translateFailed"))));
    if (from === place) showOnVideo({ text, live: "" });
    return;
  }
  if (using !== translator) return;
  const line = paragraph("translation", result);
  line.lang = settings.target;
  keepingScroll(() => {
    item.classList.remove("untranslated");
    item.prepend(line);
  });
  if (from !== place) return;
  showOnVideo({ text: result, live: "" });
  if (settings.speak && currentVoice() && phase === "listening") {
    speech.add(result, () => keepingScroll(() => item.append(paragraph("note", t("skipped")))));
  }
}

// ---- Session ----

const running = () => phase === "loading" || phase === "listening";

function showState(state) {
  const was = running();
  phase = state.phase;
  tabId = state.tabId ?? tabId;
  const text = {
    idle: () => t("idle"),
    loading: () => t("loading", Math.round((state.progress ?? 0) * 100)),
    listening: () => t("listening"),
    error: () => ({
      start: t("errorStart"), capture: t("errorCapture"), download: t("errorDownload"),
    })[state.code] ?? t("errorRecognize"),
  }[phase]();
  $("status").textContent = text;
  $("status").classList.toggle("error", phase === "error");
  $("toggle").textContent = running() ? t("stop") : t("start");
  $("toggle").classList.toggle("primary", !running());
  if (running() && !offscreen) {
    offscreen = chrome.runtime.connect();
    offscreen.onDisconnect.addListener(() => { offscreen = null; });
  }
  if (!was && running()) toTab({ type: "session", on: true });
  if (was && !running()) {
    toTab({ type: "session", on: false });
    silence();
    $("partial").textContent = "";
  }
}

async function startThisTab() {
  await save({ source: $("source").value, target: settings.target });
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  await chrome.runtime.sendMessage({ to: "background", type: "start", tabId: tab.id });
}

chrome.runtime.onMessage.addListener((message, sender) => {
  if (message.to !== "panel") return;
  if (message.type === "state") showState(message.state);
  else if (message.type === "sentence" && !jumps) addSentence(message.text);
  else if (message.type === "partial" && !jumps) {
    keepingScroll(() => { $("partial").textContent = message.text; });
    showDraft(message.text);
  } else if (message.type === "video" && running() && sender.tab?.id === tabId) videoChanged(message.change);
});

chrome.storage.session.onChanged.addListener(({ startError }) => {
  if (startError?.newValue) showState({ phase: "error", code: "start" });
});

$("toggle").addEventListener("click", () => {
  if (running()) toOffscreen({ type: "stop" });
  else startThisTab();
});
$("source").addEventListener("change", async () => {
  await save({ source: $("source").value });
  silence();
  $("partial").textContent = "";
  if (running()) toOffscreen({ type: "setSource", source: settings.source });
  preparePair();
});
$("target").addEventListener("change", async () => {
  await save({ target: $("target").value });
  silence();
  refreshVoices();
  preparePair();
});
$("voice").addEventListener("change", async () => {
  await save({ voices: { ...settings.voices, [settings.target]: $("voice").value } });
  refreshVoices();
});
$("speak").addEventListener("change", async () => {
  await save({ speak: $("speak").checked });
  if (!settings.speak) silence();
  showNotice();
});
$("overlay").addEventListener("change", async () => {
  await save({ overlay: $("overlay").checked });
  if (!settings.overlay) toTab({ type: "caption", text: "", live: "" });
});
$("get-pack").addEventListener("click", createTranslator);
$("settings").addEventListener("submit", (event) => event.preventDefault());

document.documentElement.lang = ui;
for (const element of document.querySelectorAll("[data-i18n]")) element.textContent = t(element.dataset.i18n);
fillLanguages($("source"), SOURCES, settings.source ?? "en");
fillLanguages($("target"), TARGETS, settings.target);
$("speak").checked = settings.speak;
$("overlay").checked = settings.overlay;
chrome.tts.onVoicesChanged.addListener(refreshVoices);

const { startError } = await chrome.storage.session.get("startError");
showState(startError ? { phase: "error", code: "start" } : (await toOffscreen({ type: "getState" })) ?? { phase: "idle" });
await refreshVoices();
await preparePair();
