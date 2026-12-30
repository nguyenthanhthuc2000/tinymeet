/** Words from tinyasr as one string. `join` marks a word written without a space before it. */
export function joinWords(words) {
  return words.map((word, i) => (i && !word.join ? " " : "") + word.text).join("").trim();
}
