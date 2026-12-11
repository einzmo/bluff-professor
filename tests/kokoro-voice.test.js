import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');

test('pre-generated neural voice is the selected default provider; live Kokoro stays dormant', () => {
  assert.match(html, /VoiceProviders\.register\('recorded'/);
  assert.match(html, /VoiceProviders\.select\('recorded'\)/);
  assert.doesNotMatch(html, /VoiceProviders\.select\('kokoro'\)/);
  assert.match(html, /VoiceProviders\.register\('kokoro'/);
  assert.match(html, /kokoro-js@1\.2\.1/);
});

test('British male presets are present and George is the default', () => {
  assert.match(html, /const VOICES = \['bm_george', 'bm_fable', 'bm_daniel', 'bm_lewis'\]/);
  assert.match(html, /let active = false, generation = 0, envelope = 0, samples = null, voice = 'bm_george'/);
});

test('neural voice supports WebGPU and WASM fallback', () => {
  assert.match(html, /device: 'webgpu'/);
  assert.match(html, /device: 'wasm'/);
});

test('speech is generated locally and mouth movement reads generated audio', () => {
  assert.match(html, /tts\.generate\(/);
  assert.match(html, /getFloatTimeDomainData\(samples\)/);
  assert.doesNotMatch(html, /\/api\/voice\/speak/);
  assert.doesNotMatch(html, /elevenlabs/i);
});


test('voice audition page is shipped and shares the selected voice key', async () => {
  const lab = await readFile(new URL('../voice-lab.html', import.meta.url), 'utf8');
  assert.match(lab, /bm_george/);
  assert.match(lab, /bm_fable/);
  assert.match(lab, /bm_daniel/);
  assert.match(lab, /bm_lewis/);
  assert.match(lab, /bp_kokoro_voice/);
});


test('browser model requests are rewritten to the same-origin Cloudflare proxy', async () => {
  const lab = await readFile(new URL('../voice-lab.html', import.meta.url), 'utf8');
  const game = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  for (const html of [lab, game]) {
    assert.match(html, /new URL\('\/hf'\s*\+\s*normalizedPath\s*\+\s*url\.search,\s*location\.origin\)/);
    assert.match(html, /Kokoro-82M-v1\.0-ONNX/);
    assert.match(html, /normalizedPath/);
  }
  assert.doesNotMatch(lab, /url\.pathname='\/hf'\+url\.pathname/);
});


test('Kokoro checks for a usable GPU adapter before selecting WebGPU', async () => {
  const lab = await readFile(new URL('../voice-lab.html', import.meta.url), 'utf8');
  const game = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(lab, /navigator\.gpu\.requestAdapter\(\)/);
  assert.match(lab, /No compatible WebGPU adapter is available/);
  assert.match(game, /navigator\.gpu\.requestAdapter\(\)/);
  assert.match(game, /no usable WebGPU adapter; selecting WebAssembly directly/i);
});


test('model requests fall back to Hugging Face directly if the Worker relay is missing or failing', async () => {
  const lab = await readFile(new URL('../voice-lab.html', import.meta.url), 'utf8');
  const game = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  for (const html of [lab, game]) {
    assert.match(html, /directHref/);
    assert.match(html, /__bpProxyDead/);
    assert.match(html, /https:\/\/huggingface\.co'\s*\+\s*normalizedPath/);
  }
});
