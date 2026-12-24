// The lift for dark scenes
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lift, lifting, measure, shrunk, SMALL } from '../src/lift.js';

test('a dark scene is lifted and stays darker than day, and a light one is left alone', () => {
  const [w, h] = SMALL, frame = (v) => Uint8Array.from({ length: w * h * 3 }, (_, i) => (i < w * 9 ? 230 : v + ((Math.floor(i / 3) % 2) * 4))), film = [...Array(24).fill(frame(130)), ...Array(24).fill(frame(16))], { frames, grey, cuts } = measure(film, 12), middle = (f) => [...f].sort((a, b) => a - b)[f.length >> 1];
  assert.equal(cuts, 1); assert.ok(grey); assert.equal(frames.length, 48); assert.ok(frames.slice(0, 24).every((s) => s.dark === 0) && frames.slice(24).every((s) => s.dark > 0.8));   // the day does not leak into the night
  assert.equal(lift(film[0], w, h, 3, frames[0], grey, 0.42), film[0]); const up = middle(lift(film[30], w, h, 3, frames[30], grey, 0.42)); assert.ok(up > 25 && up < 90, 'lifted to ' + up);
});

// 96 x 68 frames: twice SMALL, so that shrunk() is exact. Night, a cut to day, a cut to dusk that slowly brightens
const w = 96, h = 68, film = Array.from({ length: 150 }, (_, n) => { const f = new Uint8Array(w * h * 3), base = n < 60 ? 12 : n < 90 ? 150 : 20 + (n - 90) / 2; for (let i = 0; i < w * h; i++) f.fill(Math.min(255, base + ((i * 7 + n) % 11) + (i % w > 80 ? 90 : 0)), i * 3, i * 3 + 3); return f; });
test('a picture at a time, the lift is the same as for the whole film at once', () => {
  const { frames, grey, cuts } = measure(film.map((f) => shrunk(f, w, h)), 12); assert.equal(cuts, 2); assert.ok(grey);
  const whole = film.map((f, i) => lift(f, w, h, 3, frames[i], grey, 0.42)), up = lifting(w, h, 12, 0.42, { grey }), out = []; let most = 0;
  film.forEach((f, i) => { out.push(...up.push(f)); most = Math.max(most, i + 1 - out.length); }); out.push(...up.end());
  assert.equal(out.length, film.length); out.forEach((f, i) => assert.deepEqual(f, whole[i], 'picture ' + i)); assert.ok(most <= 30, 'it holds ' + most);
  assert.ok(whole[30][0] > film[30][0] + 8, 'the night is lifted'); assert.equal(out[75], film[75], 'the day is not touched');
});
test('black borders do not make a day into a night', () => {
  const f = new Uint8Array(w * h * 3); for (let y = 24; y < 44; y++) f.fill(140, y * w * 3, (y + 1) * w * 3); const at = (box) => measure([shrunk(f, w, h, 3, box)], 12).frames[0].dark;
  assert.equal(at([0, 24 / 68, 1, 44 / 68]), 0); assert.equal(at(), 1);
});
