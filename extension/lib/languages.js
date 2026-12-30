// Spoken languages come from tinyasr's models, target languages from Chrome's Translator API.

// Pinned, so that the models always match the bundled tinyasr WebAssembly file.
export const MODELS_VERSION = "c2e03f26442ab2e4b9e14c3919a85eede2f86d84";
const MODELS_BASE = `https://raw.githubusercontent.com/dkaraush/tinyasr/${MODELS_VERSION}/models/`;

const MODELS = {
  "en-ru-uk": ["en", "ru", "uk"],
  "en-es-it-pt": ["es", "it", "pt"],
  "fr-de": ["fr", "de"],
  vi: ["vi"],
  zh: ["zh-Hans", "zh-Hant"],
  yue: ["yue"],
  ja: ["ja"],
  ko: ["ko"],
  "id-ms": ["id", "ms"],
  "th-lo": ["th", "lo"],
  "en-km": ["km"],
  my: ["my"],
  "hi-mr-ur": ["hi", "mr", "ur"],
  bn: ["bn"],
  "gu-bn-pa-si-or-as": ["gu", "pa", "si", "or", "as"],
  "ta-te-kn-ml": ["ta", "te", "kn", "ml"],
  ar: ["ar", "ar-EG", "ar-Levantine", "ar-Gulf", "ar-IQ", "ar-MA", "ar-DZ", "ar-TN", "ar-LY", "ar-SD", "ar-YE", "ar-MR"],
  fa: ["fa"],
  he: ["he"],
  ku: ["ku-Kurmanji", "ku-Sorani"],
  "tr-az": ["tr", "az"],
  uz: ["uz-Latn", "uz-Cyrl"],
  "kk-ky": ["kk", "ky"],
  tk: ["tk"],
  tg: ["tg"],
  "tt-ba": ["tt", "ba"],
  mn: ["mn"],
  "ka-hy": ["ka", "hy"],
  am: ["am"],
  "pl-cs-sk": ["pl", "cs", "sk"],
  "bg-sr-hr-bs-sl-mk": ["bg", "sr", "sr_latn", "hr", "bs", "sl", "mk"],
  be: ["be"],
  "lt-lv": ["lt", "lv"],
  "ro-sq": ["ro", "sq"],
  el: ["el"],
  "hu-fi-et": ["hu", "fi", "et"],
  "nl-sv-no-da-is-af": ["nl", "sv", "no-Bokmål", "no-Nynorsk", "da", "is", "af"],
};

export const SOURCES = Object.values(MODELS).flat();

// https://developer.chrome.com/docs/ai/translator-api, checked 2026-12-30
export const TARGETS = [
  "ar", "bg", "bn", "cs", "da", "de", "el", "en", "es", "fi", "fr", "he", "hi", "hr", "hu", "id", "it", "ja", "kn",
  "ko", "lt", "mr", "nl", "no", "pl", "pt", "ro", "ru", "sk", "sl", "sv", "ta", "te", "th", "tr", "uk", "vi", "zh",
  "zh-Hant",
];

export function modelUrl(source) {
  const file = Object.keys(MODELS).find((name) => MODELS[name].includes(source));
  if (!file) throw new Error(`No model for ${source}`);
  return `${MODELS_BASE}${file}.tzf.gz`;
}

/** tinyasr's code for a language as the code the Translator API uses. */
export function translationCode(source) {
  return source === "zh-Hant" ? source : source.split(/[-_]/)[0];
}

export function canTranslate(source) {
  return TARGETS.includes(translationCode(source));
}

export function defaultTarget(uiLanguage) {
  if (/^zh-(TW|HK|Hant)/i.test(uiLanguage)) return "zh-Hant";
  const base = uiLanguage.split("-")[0];
  const code = base === "nb" || base === "nn" ? "no" : base;
  return TARGETS.includes(code) ? code : "en";
}

const VARIANTS = {
  "ar-Levantine": "Levantine", "ar-Gulf": "Gulf", "ku-Kurmanji": "Kurmanji", "ku-Sorani": "Sorani",
  "no-Bokmål": "Bokmål", "no-Nynorsk": "Nynorsk",
};

export function languageName(code, uiLanguage) {
  const names = new Intl.DisplayNames([uiLanguage], { type: "language", languageDisplay: "standard" });
  let name;
  if (VARIANTS[code]) name = `${names.of(code.split("-")[0])} (${VARIANTS[code]})`;
  else if (code === "zh") name = names.of("zh-Hans");
  else name = names.of(code === "sr_latn" ? "sr-Latn" : code);
  return name[0].toLocaleUpperCase(uiLanguage) + name.slice(1);
}
