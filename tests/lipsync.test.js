import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const src = html.split('/* LIPSYNC:BEGIN */')[1].split('/* LIPSYNC:END */')[0];
const Lip = new Function(src + '\nreturn Lip;')();

// Synthetic vowels: a harmonic series shaped by formant peaks (F1, F2).
const FORMANTS = { a: [800, 1200], e: [550, 1900], i: [320, 2300], o: [500, 900], u: [350, 700] };
function vowel(name, sr = 24000, secs = .6, f0 = 110) {
  const [f1, f2] = FORMANTS[name], out = new Float32Array(Math.floor(sr * secs));
  for (let h = 1; h * f0 < 5000; h++) {
    const f = h * f0, amp = 1 / (1 + ((f - f1) / 110) ** 2) + .7 / (1 + ((f - f2) / 160) ** 2) + .02;
    for (let i = 0; i < out.length; i++) out[i] += amp * Math.sin(2 * Math.PI * f * i / sr) * .2;
  }
  return out;
}
const mean = (a, from = .25, to = .75) => { let s = 0, n = 0; for (let i = Math.floor(a.length * from); i < Math.floor(a.length * to); i++) { s += a[i]; n++; } return s / n; };

test('audio analysis orders vowels from rounded to wide', () => {
  const w = {}; for (const v of Object.keys(FORMANTS)) w[v] = mean(Lip.analyse(vowel(v), 24000).w);
  assert.ok(w.u < w.a, `u (${w.u}) should be rounder than a (${w.a})`);
  assert.ok(w.o < w.e, `o (${w.o}) should be rounder than e (${w.e})`);
  assert.ok(w.e <= w.i, `i (${w.i}) should be at least as wide as e (${w.e})`);
  assert.ok(w.o < 0 && w.u < 0 && w.i > .5, JSON.stringify(w));
  assert.ok(w.i > w.a, `i (${w.i}) should be wider than a (${w.a})`);
});

test('open vowels open the jaw more than closed vowels', () => {
  const o = {}; for (const v of ['a', 'i', 'u']) o[v] = mean(Lip.analyse(vowel(v), 24000).o);
  assert.ok(o.a > o.i && o.a > o.u, JSON.stringify(o));
});

test('silence closes the lips', () => {
  const tr = Lip.analyse(new Float32Array(24000), 24000);
  assert.ok(Math.max(...tr.o) < .01);
  assert.deepEqual(Lip.evalAudio(tr, .3), { o: 0, w: 0 });
});

test('text track maps vowels and closed consonants to different shapes', () => {
  const tr = Lip.textTrack('moo ah');
  const m = Lip.evalText(tr, Lip.fracAt(tr, 1) - .001), ah = Lip.evalText(tr, Lip.fracAt(tr, 5) - .001);
  assert.ok(m.o < .1, 'm closes the lips');
  assert.ok(ah.o > .6, 'a opens the jaw');
});
