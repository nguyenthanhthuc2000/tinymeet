import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { canTranslate, defaultTarget, languageName, modelUrl, SOURCES, TARGETS, translationCode } from "../extension/lib/languages.js";
import { SpeechQueue } from "../extension/lib/speech-queue.js";
import { Pace, sentenceAt, spokenText, toSentences } from "../extension/lib/transcript.js";
import { joinWords } from "../extension/lib/text.js";
import { pickVoice, voicesFor } from "../extension/lib/voices.js";

const tick = () => new Promise((resolve) => setImmediate(resolve));

test("joins words, respecting words written without a space", () => {
  assert.equal(joinWords([{ text: "Good" }, { text: "morning." }]), "Good morning.");
  assert.equal(joinWords([{ text: "你" }, { text: "好", join: true }]), "你好");
  assert.equal(joinWords([]), "");
});

test("every spoken language has a model and a name", () => {
  assert.equal(new Set(SOURCES).size, SOURCES.length);
  for (const source of SOURCES) {
    assert.match(modelUrl(source), /\.tzf\.gz$/);
    for (const ui of ["vi", "en-US"]) assert.ok(languageName(source, ui));
  }
  for (const target of TARGETS) assert.ok(languageName(target, "vi"));
  assert.throws(() => modelUrl("xx"));
});

test("maps tinyasr codes to Translator API codes", () => {
  assert.equal(translationCode("zh-Hans"), "zh");
  assert.equal(translationCode("zh-Hant"), "zh-Hant");
  assert.equal(translationCode("no-Bokmål"), "no");
  assert.equal(translationCode("ar-EG"), "ar");
  assert.equal(canTranslate("vi"), true);
  assert.equal(canTranslate("km"), false);
  assert.equal(canTranslate("yue"), false);
});

test("default target follows the browser language", () => {
  assert.equal(defaultTarget("vi"), "vi");
  assert.equal(defaultTarget("pt-BR"), "pt");
  assert.equal(defaultTarget("zh-TW"), "zh-Hant");
  assert.equal(defaultTarget("nb"), "no");
  assert.equal(defaultTarget("eu"), "en");
});

test("prefers good voices on the device and never picks a network voice by itself", () => {
  const voices = [
    { voiceName: "Google US English", lang: "en-US", remote: true },
    { voiceName: "Albert", lang: "en-US", remote: false },
    { voiceName: "Samantha", lang: "en-US", remote: false },
    { voiceName: "Google vi", lang: "vi-VN", remote: true },
    { voiceName: "Mei", lang: "zh-TW", remote: false },
  ];
  assert.equal(pickVoice(voicesFor("en", voices)).voiceName, "Samantha");
  assert.equal(pickVoice(voicesFor("vi", voices)), undefined);
  assert.equal(pickVoice(voicesFor("vi", voices), "Google vi").voiceName, "Google vi");
  assert.deepEqual(voicesFor("zh", voices), []);
  assert.equal(voicesFor("zh-Hant", voices).length, 1);
});

test("reads in order, one at a time, faster when behind, dropping the oldest", async () => {
  const spoken = [];
  const skipped = [];
  const speaking = [];
  let finish;
  const queue = new SpeechQueue((text, rate) => {
    spoken.push([text, rate]);
    return new Promise((resolve) => { finish = resolve; });
  }, (on) => speaking.push(on));
  for (const text of ["a", "b", "c", "d", "e"]) queue.add(text, () => skipped.push(text));
  assert.deepEqual(spoken.map(([text]) => text), ["a"]);
  assert.deepEqual(skipped, ["b"]);
  for (let i = 0; i < 4; i++) { finish(); await tick(); }
  assert.deepEqual(spoken.map(([text]) => text), ["a", "c", "d", "e"]);
  assert.ok(spoken[1][1] > spoken[3][1]);
  assert.deepEqual(speaking, [true, false]);
});

test("a cleared queue stops, then works again", async () => {
  const spoken = [];
  const speaking = [];
  const finishers = [];
  const queue = new SpeechQueue((text) => {
    spoken.push(text);
    return new Promise((resolve) => finishers.push(resolve));
  }, (on) => speaking.push(on));
  queue.add("a");
  queue.add("b");
  queue.clear();
  queue.add("c");
  finishers[0](); // the interrupted sentence reports its end late
  await tick();
  assert.deepEqual(spoken, ["a", "c"]);
  finishers[1]();
  await tick();
  assert.deepEqual(speaking, [true, false, true, false]);
});

test("both interface languages have the same messages, and the panel's all exist", () => {
  const read = (lang) => JSON.parse(readFileSync(new URL(`../extension/_locales/${lang}/messages.json`, import.meta.url)));
  const en = read("en");
  assert.deepEqual(Object.keys(read("vi")).sort(), Object.keys(en).sort());
  const file = (name) => readFileSync(new URL(`../extension/${name}`, import.meta.url), "utf8");
  const used = [...file("panel.html").matchAll(/data-i18n="(\w+)"/g), ...file("panel.js").matchAll(/\bt\("(\w+)"/g)];
  assert.ok(used.length > 10);
  for (const [, key] of used) assert.ok(en[key], key);
});

test("drops sounds and joins caption lines into sentences", () => {
  assert.equal(spokenText("♪ We're no strangers ♪ [Music] >> to love (Applause)"), "We're no strangers to love");
  const sentences = toSentences([
    { start: 0, text: "[Music]" },
    { start: 2, text: "so in college" },
    { start: 4, text: "I wrote papers." },
    { start: 7, text: "Now" },
    { start: 8, text: "(Laughter)" },
    { start: 10, text: "listen" },
  ]);
  assert.deepEqual(sentences, [
    { start: 2, end: 7, text: "so in college I wrote papers." },
    { start: 7, end: 8, text: "Now" },
    { start: 10, end: 15, text: "listen" },
  ]);
  assert.equal(sentenceAt(sentences, 3), 0);
  assert.equal(sentenceAt(sentences, 7), 1);
  assert.equal(sentenceAt(sentences, 9), -1);
  assert.equal(sentenceAt(sentences, 1), -1);
});

test("captions without punctuation are cut before they get too long", () => {
  const sentences = toSentences(Array.from({ length: 12 }, (_, i) => ({ start: i * 4, text: "a few words" })));
  assert.ok(sentences.length >= 4);
  for (const { start, end } of sentences) assert.ok(end - start <= 12);
});

test("reads faster when a sentence has little time, and learns the voice's pace", () => {
  const pace = new Pace("vi");
  const text = "x".repeat(56);
  assert.equal(pace.rateFor(text, 10), 1);
  assert.equal(pace.rateFor(text, 1), 1.8);
  const before = pace.rateFor(text, 3);
  assert.ok(before > 1 && before < 1.8);
  pace.learn(text, 1, 6); // slower than assumed
  assert.ok(pace.rateFor(text, 3) > before);
});
