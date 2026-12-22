// Films of random dots and colours, the hardest pictures to get right.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { noise } from '../../picture-cart/test/pictures.mjs';
import { buildFilm } from '../src/film.js';
import { watch, inOrder, SETTLE } from './watch.mjs';

for (const [count, hold] of [[1, 4], [2, 1], [15, 2]]) test(`random dots and colours, ${count} pictures held for ${hold}`, async () => {
  const pics = Array.from({ length: count }, (_, i) => noise('full', i + 1));
  const { seen, frames } = await watch(buildFilm(pics, { hold }), pics, SETTLE + 2 * count * hold + 4, 32);   // settle() may change a few dots
  if (count > 1) assert.ok(inOrder(seen, count, hold) > count); else assert.deepEqual([...new Set(seen)], [0]);
  assert.deepEqual([...new Set(frames)], [262], 'lines in a frame');
});

// Makes sure the comparison can fail. Plain pictures, which settle() has no reason to change.
test('one wrong dot is noticed', async () => {
  const plain = (paper) => ({ kind: 'full', wide: 40, ink: new Uint8Array(192), paper: new Uint8Array(192).fill(paper), bits: new Uint8Array(192 * 40) });
  const pics = [plain(66), plain(218)], rom = buildFilm(pics, { hold: 2 }), look = async () => (await watch(rom, pics, SETTLE + 8)).seen.includes(-1);
  assert.equal(await look(), false);
  rom[0x380] ^= 1;
  assert.equal(await look(), true);
});
