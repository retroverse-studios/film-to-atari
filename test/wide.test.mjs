// Sharp films: random dots, colours and sound. Every pixel of every TV frame, each showing its half
// of the columns, and every sample.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { play } from '../../picture-cart/tools/emulator.mjs';
import { buildWideFilm, buildLinesFilm, WIDE, LOT } from '../src/film.js';
import { watchWide } from './watch.mjs';

for (const lines of [false, true]) for (const [count, hold, seed] of [[2, 1, 3], [5, 4, 8], [15, 3, 21]]) test(`${lines ? 'steady' : 'sharp'}: random pictures and sound, ${count} held for ${hold}`, async () => {
  let s = seed; const roll = (n) => { s = (s * 1103515245 + 12345) & 0x7fffffff; return (s >> 8) % n; };
  const pics = Array.from({ length: count }, () => ({ paper: Array.from({ length: WIDE.rows }, () => roll(128) * 2), ink: Array.from({ length: WIDE.rows }, () => roll(128) * 2), bits: Array.from({ length: WIDE.wide * WIDE.lines }, () => roll(2)) }));
  const sound = Uint8Array.from({ length: count * hold * LOT }, () => roll(16));
  await watchWide((lines ? buildLinesFilm : buildWideFilm)(pics, sound, { hold }), pics, sound, hold, 4, lines);   // up to 4 pixels: see settle.js
});
test('sharp: one wrong dot is noticed', async () => {
  const pic = { paper: Array(58).fill(0), ink: Array(58).fill(14), bits: Array(96 * 116).fill(0) }, sound = new Uint8Array(4 * LOT);
  const rom = buildWideFilm([pic], sound), other = { ...pic, bits: pic.bits.with(5000, 1) };
  await assert.rejects(watchWide(rom, [other], sound, 4, 0));
});
test('steady: every TV frame is the same, and one wrong dot is noticed', async () => {
  const pic = { paper: Array(58).fill(4), ink: Array(58).fill(14), bits: Array.from({ length: 96 * 116 }, (_, i) => (i * 7) % 3 & 1) }, sound = new Uint8Array(4 * LOT), rom = buildLinesFilm([pic], sound); let first = null;
  await play(rom, 16, (_, n, f) => { if (n === 8) first = f.pixels; if (n > 8) assert.deepEqual(f.pixels, first); });
  await assert.rejects(watchWide(rom, [{ ...pic, bits: pic.bits.with(4 * 96 + 3, 1 - pic.bits[4 * 96 + 3]) }], sound, 4, 0, true));
});
