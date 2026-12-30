import { modelUrl, MODELS_VERSION } from "./lib/languages.js";
import { Recognizer } from "./lib/tinyasr.js";
import { joinWords } from "./lib/text.js";

const VENDOR = "vendor/tinyasr/";
const CACHE = `tinyasr-${MODELS_VERSION}`;
let recognizer = null;
let language = null;

async function gunzip(blob) {
  const stream = blob.stream().pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function download(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  const total = Number(response.headers.get("content-length"));
  const parts = [];
  let received = 0;
  let shown = 0;
  for await (const part of response.body) {
    parts.push(part);
    received += part.length;
    const progress = total ? Math.min(received / total, 1) : 0;
    if (progress - shown >= 0.01) postMessage({ type: "progress", progress: shown = progress });
  }
  return new Blob(parts);
}

async function loadModel(url) {
  for (const name of await caches.keys()) if (name !== CACHE) await caches.delete(name);
  const cache = await caches.open(CACHE);
  const hit = await cache.match(url);
  if (hit) return gunzip(await hit.blob());
  const packed = await download(url);
  const model = await gunzip(packed); // throws on a damaged download, before it is kept
  await cache.put(url, new Response(packed));
  return model;
}

async function start(source) {
  let model;
  try {
    model = await loadModel(modelUrl(source));
  } catch (error) {
    postMessage({ type: "error", code: "download", reason: String(error) });
    return;
  }
  const [wasm, vad] = await Promise.all([
    fetch(`${VENDOR}tinyasr-relaxed.wasm`).then((r) => r.arrayBuffer()).then((b) => WebAssembly.compile(b)),
    fetch(`${VENDOR}silero_vad.onnx.gz`).then((r) => r.blob()).then(gunzip),
  ]);
  recognizer = new Recognizer(wasm, model, vad);
  language = source;
  recognizer.start(source);
  postMessage({ type: "ready" });
}

function hear(pcm) {
  // tinyasr commits one finished sentence at a time.
  for (const event of recognizer.push(pcm)) {
    if (event.type === "commit") postMessage({ type: "sentence", text: joinWords(event.words) });
    else if (event.type === "partial") {
      postMessage({ type: "partial", text: joinWords([...event.open, ...event.tail]) });
    }
  }
}

onmessage = async ({ data }) => {
  try {
    if (data.type === "start") await start(data.source);
    // A jump in the video: what was half heard has no ending any more.
    else if (data.type === "reset") {
      recognizer?.start(language);
      postMessage({ type: "reset" });
    }
    else if (data.type === "audio" && recognizer) hear(data.pcm);
  } catch (error) {
    recognizer = null;
    postMessage({ type: "error", code: "recognize", reason: String(error) });
  }
};
