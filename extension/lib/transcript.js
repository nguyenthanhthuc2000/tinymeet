// YouTube's transcript as sentences to read aloud: { start, end, text }, in seconds of the video.
const MAX_SECONDS = 12;
const MAX_CHARS = 220;
const LAST_SECONDS = 5;
const SENTENCE_END = /[.!?。？！…।؟]["'”’)\]]*$/;

/** Drops what is not speech: [Music], (Applause), ♪, >> */
export function spokenText(text) {
  return text.replace(/\[[^\]]*\]|\([^)]*\)|（[^）]*）|♪|>>/g, " ").replace(/\s+/g, " ").trim();
}

/** Automatic captions cut sentences into short lines: join them until a sentence ends, or it gets too long to wait. */
export function toSentences(lines) {
  const sentences = [];
  let open = null;
  lines.forEach(({ start, text }, i) => {
    const words = spokenText(text);
    const end = lines[i + 1]?.start ?? start + LAST_SECONDS;
    if (!words) { open = null; return; }
    if (open && end - open.start <= MAX_SECONDS && open.text.length + words.length <= MAX_CHARS) {
      open.text += ` ${words}`;
      open.end = end;
    } else {
      open = { start, end, text: words };
      sentences.push(open);
    }
    if (SENTENCE_END.test(words)) open = null;
  });
  return sentences;
}

/** Index of the sentence being spoken at `time`, or -1. */
export function sentenceAt(sentences, time) {
  return sentences.findLastIndex(({ start, end }) => time >= start && time < end);
}

const MAX_RATE = 1.8;
const LEARNING = 0.3;

/** Finds how fast to read so that a sentence fits its time, from how long earlier sentences really took. */
export class Pace {
  #charsPerSecond;

  constructor(target) {
    this.#charsPerSecond = /^(zh|ja|ko)/.test(target) ? 5 : 14;
  }

  rateFor(text, seconds) {
    const needed = text.length / this.#charsPerSecond / Math.max(seconds, 0.5);
    return Math.min(Math.max(needed, 1), MAX_RATE);
  }

  learn(text, rate, seconds) {
    if (text.length < 10 || seconds < 0.5) return;
    this.#charsPerSecond += LEARNING * (text.length / rate / seconds - this.#charsPerSecond);
  }
}
