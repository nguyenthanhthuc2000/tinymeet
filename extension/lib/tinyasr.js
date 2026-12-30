// Thin wrapper over the tinyasr C API (WebAssembly build, one thread).
// One Recognizer holds one loaded model and at most one live session.
const GREEDY = 1;

export class Recognizer {
  #x;
  #models = 0;
  #session = 0;

  constructor(wasmModule, asrModel, vadModel) {
    const now = () => performance.now() / 1000;
    this.#x = new WebAssembly.Instance(wasmModule, { env: { now } }).exports;
    const asr = this.#put(asrModel);
    const vad = this.#put(vadModel);
    try {
      this.#models = this.#call((err, n) => this.#x.tinyasr_load(...asr, ...vad, err, n));
    } finally {
      this.#free(asr);
      this.#free(vad);
    }
  }

  start(lang) {
    this.finish();
    const code = this.#put(new TextEncoder().encode(lang + "\0"));
    try {
      this.#session = this.#call((err, n) =>
        this.#x.tinyasr_session_new(this.#models, code[0], this.#x.tinyasr_clock(), GREEDY, 0, err, n));
    } finally {
      this.#free(code);
    }
  }

  /** @param {Float32Array} pcm mono, 16 kHz. Returns tinyasr events. */
  push(pcm) {
    if (!this.#session) return [];
    const bytes = pcm.length * 4;
    const p = this.#x.tinyasr_alloc(bytes);
    try {
      new Float32Array(this.#x.memory.buffer, p, pcm.length).set(pcm);
      return this.#json(this.#x.tinyasr_session_push(this.#session, p, pcm.length));
    } finally {
      this.#x.tinyasr_dealloc(p, bytes);
    }
  }

  /** Ends the live session and returns its last events. */
  finish() {
    if (!this.#session) return [];
    const events = this.#json(this.#x.tinyasr_session_finish(this.#session));
    this.#x.tinyasr_session_free(this.#session);
    this.#session = 0;
    return events;
  }

  // Memory can grow on any call, so views are always made fresh.
  #put(bytes) {
    const p = this.#x.tinyasr_alloc(bytes.length);
    new Uint8Array(this.#x.memory.buffer, p, bytes.length).set(bytes);
    return [p, bytes.length];
  }

  #free([p, n]) {
    this.#x.tinyasr_dealloc(p, n);
  }

  #string(p) {
    if (!p) return "";
    const mem = new Uint8Array(this.#x.memory.buffer);
    return new TextDecoder().decode(mem.subarray(p, mem.indexOf(0, p)));
  }

  #json(p) {
    return p ? JSON.parse(this.#string(p)) : [];
  }

  #call(make) {
    const size = 512;
    const err = this.#x.tinyasr_alloc(size);
    new Uint8Array(this.#x.memory.buffer)[err] = 0;
    const result = make(err, size);
    const reason = this.#string(err);
    this.#x.tinyasr_dealloc(err, size);
    if (!result) throw new Error(reason || "tinyasr failed");
    return result;
  }
}
