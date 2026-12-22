// Sharp films: random dots, colours and sound. Every pixel of every TV frame, each showing its half
// of the columns, and every sample.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { play } from '../../picture-cart/tools/emulator.mjs';
import { buildWideFilm, buildLinesFilm, buildCellsFilm, CELLS, WIDE, LOT } from '../src/film.js';
import { movieField, readField, spread } from '../src/moviecart.js';
import { watchWide } from './watch.mjs';

for (const lines of [false, true]) for (const [count, hold, seed] of [[2, 1, 3], [5, 4, 8], [15, 3, 21]]) test(`${lines ? 'steady' : 'sharp'}: random pictures and sound, ${count} held for ${hold}`, async () => {
  let s = seed; const roll = (n) => { s = (s * 1103515245 + 12345) & 0x7fffffff; return (s >> 8) % n; };
  const pics = Array.from({ length: count }, () => ({ paper: Array.from({ length: WIDE.rows }, () => roll(128) * 2), ink: Array.from({ length: WIDE.rows }, () => roll(128) * 2), bits: Array.from({ length: WIDE.wide * WIDE.lines }, () => roll(2)) }));
  const sound = Uint8Array.from({ length: count * hold * LOT }, () => roll(16));
  await watchWide((lines ? buildLinesFilm : buildWideFilm)(pics, sound, { hold }), pics, sound, hold, 4, lines ? 'lines' : 'wide');   // up to 4 pixels: see settle.js
});
test('sharp: one wrong dot is noticed', async () => {
  const pic = { paper: Array(58).fill(0), ink: Array(58).fill(14), bits: Array(96 * 116).fill(0) }, sound = new Uint8Array(4 * LOT);
  const rom = buildWideFilm([pic], sound), other = { ...pic, bits: pic.bits.with(5000, 1) };
  await assert.rejects(watchWide(rom, [other], sound, 4, 0));
});
test('steady: every TV frame is the same, and one wrong dot is noticed', async () => {
  const pic = { paper: Array(58).fill(4), ink: Array(58).fill(14), bits: Array.from({ length: 96 * 116 }, (_, i) => (i * 7) % 3 & 1) }, sound = new Uint8Array(4 * LOT), rom = buildLinesFilm([pic], sound); let first = null;
  await play(rom, 16, (_, n, f) => { if (n === 8) first = f.pixels; if (n > 8) assert.deepEqual(f.pixels, first); });
  await assert.rejects(watchWide(rom, [{ ...pic, bits: pic.bits.with(4 * 96 + 3, 1 - pic.bits[4 * 96 + 3]) }], sound, 4, 0, 'lines'));
});
for (const [count, hold, seed] of [[2, 1, 3], [5, 4, 8], [15, 3, 21]]) test(`cells: random cells and sound, ${count} held for ${hold}`, async () => {
  let s = seed; const roll = (n) => { s = (s * 1103515245 + 12345) & 0x7fffffff; return (s >> 8) % n; };
  const pics = Array.from({ length: count }, () => ({ ink: Array.from({ length: WIDE.rows * 4 }, () => roll(128) * 2), bits: Array.from({ length: WIDE.wide * WIDE.lines }, (_, i) => (i < CELLS.blank * 96 || i >= (WIDE.lines - CELLS.blank) * 96 ? 0 : roll(2))) })), sound = Uint8Array.from({ length: count * hold * LOT }, () => roll(16));
  await watchWide(buildCellsFilm(pics, sound, { hold }), pics, sound, hold, 4, 'cells');
  if (count === 5) { const other = pics.map((p) => ({ ...p, ink: p.ink.map((c, i) => (i === 40 ? c ^ 8 : c)), bits: p.bits.map((b, i) => (Math.floor(i / 96) === 9 ? 1 : b)) })); await assert.rejects(watchWide(buildCellsFilm(pics, sound, { hold }), other, sound, hold, 4, 'cells')); }
});
test('a picture of any look fits a MovieCart field', () => {
  const pic = { ink: Uint8Array.from({ length: 58 }, (_, r) => 130 + r), paper: Uint8Array.from({ length: 58 }, (_, r) => r * 2), bits: Uint8Array.from({ length: 96 * 116 }, (_, i) => (i * 7) % 3 === 0) }, p = spread(pic), sound = Uint8Array.from({ length: 524 }, (_, i) => i % 16);
  const [a, b] = [0, 1].map((k) => readField(movieField(p, sound.subarray(k * 262), k)));
  for (let y = 0; y < 116; y++) for (let x = 0; x < 80; x++) { const i = (y + 38) * 80 + x; assert.equal(a.dots[i] || b.dots[i], pic.bits[y * 96 + x + 8] ? pic.ink[y >> 1] : pic.paper[y >> 1]); assert.ok(!(a.dots[i] && b.dots[i])); }
  assert.deepEqual([...a.sound, ...b.sound], [...sound]);
});
