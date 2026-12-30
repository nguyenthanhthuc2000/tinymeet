const MAX_WAITING = 3;

/** Reads sentences one after another; speeds up when behind, and drops the oldest ones when far behind. */
export class SpeechQueue {
  #waiting = [];
  #busy = false;
  #generation = 0;

  /**
   * @param {(text: string, rate: number) => Promise<void>} speak resolves when the sentence has been read
   * @param {(speaking: boolean) => void} onSpeaking
   */
  constructor(speak, onSpeaking) {
    this.speak = speak;
    this.onSpeaking = onSpeaking;
  }

  /**
   * @param {() => void} onSkip called when the sentence is dropped without being read
   * @param {{ rate?: number, maxWaiting?: number }} options the slowest rate to read it at, and how far behind to fall
   */
  add(text, onSkip = () => {}, { rate = 1.1, maxWaiting = MAX_WAITING } = {}) {
    this.#waiting.push({ text, onSkip, rate });
    while (this.#waiting.length > maxWaiting) this.#waiting.shift().onSkip();
    if (!this.#busy) this.#run();
  }

  /** Forgets everything waiting. The caller silences the sentence being read. */
  clear() {
    this.#waiting = [];
    this.#generation++;
    if (this.#busy) this.onSpeaking(false);
    this.#busy = false;
  }

  async #run() {
    const generation = this.#generation;
    this.#busy = true;
    this.onSpeaking(true);
    while (this.#waiting.length) {
      const { text, rate } = this.#waiting.shift();
      await this.speak(text, Math.max(rate, 1.1 + 0.2 * this.#waiting.length));
      if (generation !== this.#generation) return;
    }
    this.#busy = false;
    this.onSpeaking(false);
  }
}
