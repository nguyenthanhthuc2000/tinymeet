# tinyasr

From https://github.com/dkaraush/tinyasr at commit `c2e03f26442ab2e4b9e14c3919a85eede2f86d84`, unmodified:

- `tinyasr-relaxed.wasm`: `web/tinyasr-relaxed.wasm`, Apache License 2.0 (see `LICENSE`)
- `silero_vad.onnx.gz`: `models/silero_vad.onnx.gz`, from [Silero VAD](https://github.com/snakers4/silero-vad), MIT

The speech models are downloaded from the same commit when first used. To update, replace these files and
`MODELS_VERSION` in `lib/languages.js` together.
