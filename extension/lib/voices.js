// macOS lists novelty and low-quality voices next to the good ones; use them only as a last resort.
const WEAK = new RegExp("^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|" +
  "Whisper|Wobble|Zarvox|Fred|Junior|Kathy|Ralph|Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley)\\b");
const ALIASES = { no: ["no", "nb", "nn"], he: ["he", "iw"], id: ["id", "in"] };

/** Voices that speak `target`, best first: on the device before those that use the network. */
export function voicesFor(target, voices) {
  const wanted = target === "zh-Hant" ? /^zh[-_](TW|HK|Hant)/i
    : target === "zh" ? /^zh([-_](CN|SG|Hans)|$)/i
    : new RegExp(`^(${(ALIASES[target] ?? [target]).join("|")})([-_]|$)`, "i");
  const rank = (voice) => (voice.remote ? 2 : 0) + (WEAK.test(voice.voiceName) ? 1 : 0);
  return voices.filter((voice) => wanted.test(voice.lang ?? "")).sort((a, b) => rank(a) - rank(b));
}

/** The chosen voice if it is still there, else the best one on the device. Never picks a network voice by itself. */
export function pickVoice(candidates, chosenName) {
  return candidates.find((voice) => voice.voiceName === chosenName) ?? candidates.find((voice) => !voice.remote);
}
