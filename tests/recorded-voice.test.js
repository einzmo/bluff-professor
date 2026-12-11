import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const idSrc = html.split('/* RECORDED:ID:BEGIN */')[1].split('/* RECORDED:ID:END */')[0];
const clipId = new Function(idSrc + '\nreturn clipId;')();
const manifest = JSON.parse(await readFile(new URL('../voice/manifest.json', import.meta.url), 'utf8'));
const claims = JSON.parse(await readFile(new URL('../claims.json', import.meta.url), 'utf8'));
const lines = JSON.parse(execFileSync('node', [new URL('../tools/dump_lines.mjs', import.meta.url).pathname], { encoding: 'utf8' }));

test('every claim has a recorded clip', () => {
  const missing = claims.filter(c => !manifest.clips[clipId(c.t)]).map(c => c.t);
  assert.deepEqual(missing, [], 'Run tools/generate_voice.py to record: ' + missing.slice(0, 3).join(' | '));
});

test('every professor line has a recorded clip', () => {
  const missing = Object.values(lines).flat().filter(t => !manifest.clips[clipId(t)]);
  assert.deepEqual(missing, [], 'Run tools/generate_voice.py to record: ' + missing.slice(0, 3).join(' | '));
});

test('every manifest entry has its mp3 file', async () => {
  for (const id of Object.keys(manifest.clips)) await access(new URL(`../voice/${id}.mp3`, import.meta.url));
});

test('clip ids match the Python generator (FNV-1a over UTF-8)', () => {
  const py = execFileSync('python3', ['-c', "import sys;sys.path.insert(0,'tools');from generate_voice import clip_id;print(clip_id('Hello,  world \u00e9.'))"], { encoding: 'utf8' }).trim();
  assert.equal(clipId('Hello,  world \u00e9.'), py);
});
