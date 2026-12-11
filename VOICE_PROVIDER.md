# Neural voice: Kokoro-82M

Bluff Professor now uses Kokoro-82M through `kokoro-js` directly in the browser.

## What this changes

- No ElevenLabs account, API key, paid plan, or voice-generation endpoint.
- No Node server is required. The existing Cloudflare static-assets Worker can serve the game unchanged.
- Speech is generated on the player's device using WebGPU when available, with WebAssembly fallback.
- The first neural speech request downloads the model (quantized 8-bit weights, roughly 92 MB before transfer compression); the browser/model runtime may cache it for later visits.
- The professor's mouth animation follows the generated audio's live amplitude envelope. This is audio-synchronised mouth movement, not phoneme-perfect viseme animation.

## Default voice

`bm_george` — British English male. Other supported British male presets are `bm_fable`, `bm_daniel`, and `bm_lewis`.

The selected preset is stored in localStorage under `bp_kokoro_voice`. The code exposes `window.__bp.KokoroVoice.setVoice('bm_fable')` for testing from the browser console. The default remains `bm_george`.

## Runtime behaviour

1. The game loads normally without downloading the model immediately.
2. The first time the professor speaks, Kokoro.js is loaded from jsDelivr and the model is loaded from Hugging Face.
3. WebGPU is attempted first. If that fails, the client retries with WebAssembly.
4. If neural loading or generation fails, the existing browser speech engine is used as a fallback.

## Browser and device considerations

- A modern browser is recommended. Chrome and Edge desktop generally offer the best WebGPU support.
- WebAssembly fallback is more broadly compatible but can be much slower, especially on older phones.
- The first neural line can take noticeably longer because the model must be downloaded and initialised.
- The model is not hosted in this repository or Cloudflare Worker; it is fetched from public model/CDN endpoints.
- The game still works if neural voice cannot initialise; it falls back to browser speech.

## Licence notes

The `kokoro-js` package is Apache-2.0 and the ONNX community Kokoro model is Apache-2.0 according to their published project/model information. Keep their notices and check the upstream licences before redistributing model weights or modifying this integration.


## Model repository correction

Use the model ID documented by the upstream Kokoro ONNX model card: `onnx-community/Kokoro-82M-ONNX`. The similarly named `Kokoro-82M-v1.0-ONNX` repository is not the model ID used in the Kokoro.js quick-start example.


## Same-origin model delivery

The browser rewrites only Kokoro model-file requests from Hugging Face to
`/hf/onnx-community/Kokoro-82M-ONNX/resolve/main/...` on the game's own
origin. `worker.js` streams those files from Hugging Face and adds explicit
CORS headers, while preserving byte-range requests. The proxy is restricted
to this single public model repository and does not accept arbitrary target
URLs. This avoids exposing the browser to cross-origin Hugging Face/Xet
redirect behavior. It does not host or permanently store the 82M model itself.


### Legacy voice URL compatibility

`kokoro-js@1.2.1` can request voice embeddings using the legacy `Kokoro-82M-v1.0-ONNX` repository path even when the main model is loaded from `Kokoro-82M-ONNX`. The browser fetch shim now rewrites both repository paths to the same-origin `/hf/` Worker route and normalizes legacy voice requests to the canonical current repository. The Worker independently applies the same normalization.
