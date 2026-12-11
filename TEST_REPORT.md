# Test report — Kokoro neural voice integration

## Automated checks performed in this build

- Inline browser JavaScript syntax check: passed.
- Node.js syntax check for the test scripts: passed.
- Daily schedule tests: run with `npm test`.
- Voice integration static assertions: run with `npm test`.
- Confirmed the ElevenLabs API endpoint and voice-design script are no longer referenced by the runtime.
- Confirmed the static runtime still loads `claims.json` and `three.min.js` from the same directory.

## Not yet verified

- Actual model download and inference against Hugging Face from a real browser.
- Actual audio playback on the user's Cloudflare deployment.
- WebGPU and WebAssembly performance on the user's mobile device.
- Per-device audio quality and voice preference between the four British male presets.

These require a real browser/device and network access. The current build does not claim those live checks have passed.


## Neural reliability update

The model relay has automated tests for:
- same-origin model URL rewriting and CORS response headers;
- strict allow-listing of the configured public model path;
- OPTIONS preflight handling.

All nine automated tests pass, including the existing daily-schedule and Kokoro integration tests. These are code-level tests; they do not substitute for a live browser download of the ONNX weights or a mobile performance trace.

## Adapter-selection regression coverage
- Added a test verifying both the voice studio and game request a real WebGPU adapter before selecting the WebGPU backend.
- Added a test verifying the no-adapter path selects WebAssembly directly.
- Latest automated suite: 11/11 passing. Inline JavaScript syntax checks pass.
- Not verified in a live Chrome session on the user's hardware; actual model download and audio playback still require deployment/browser confirmation.
