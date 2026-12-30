// Collects mono samples into 100 ms blocks (the context runs at 16 kHz).
class Pcm extends AudioWorkletProcessor {
  #block = new Float32Array(1600);
  #filled = 0;

  process([[samples]]) {
    if (!samples) return true;
    let offset = 0;
    while (offset < samples.length) {
      const part = samples.subarray(offset, offset + this.#block.length - this.#filled);
      this.#block.set(part, this.#filled);
      this.#filled += part.length;
      offset += part.length;
      if (this.#filled === this.#block.length) {
        this.port.postMessage(this.#block, [this.#block.buffer]);
        this.#block = new Float32Array(1600);
        this.#filled = 0;
      }
    }
    return true;
  }
}
registerProcessor("pcm", Pcm);
