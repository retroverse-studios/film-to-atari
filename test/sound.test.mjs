// Films with recorded sound: the pictures as in film.test.mjs, and every sample that reaches the
// sound chip, with the moment it does.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { play } from '../../picture-cart/tools/emulator.mjs';
import { noise, wrong } from '../../picture-cart/test/pictures.mjs';
import { buildSoundFilm, halve, LOT, LONGEST } from '../src/film.js';
import { horse, HOLD } from '../tools/horse.mjs';
import { hooves } from '../tools/horse-sound.mjs';
import { inOrder, SETTLE } from './watch.mjs';

async function listen(rom, pics, count, near) {
  const seen = [], heard = []; let on = false;
  const r = await play(rom, count, (board, n, frame) => {
    if (n > SETTLE) seen.push(pics.findIndex((p) => wrong(frame, p) <= near));
    if (on) return; on = true;
    const bus = board.getBus(), clock = 3579545 / 3; let cycle = 0; board.cpuClock.addHandler((c) => { cycle += c; });
    bus.event.write.addHandler(() => { if ((bus.getLastAddresBusValue() & 0x10bf) === 0x19) heard.push([cycle, bus.getLastDataBusValue()]); });
  });
  return { seen, heard, frames: r.frames.slice(SETTLE) };
}
function rightSound(heard, sound) {
  assert.ok(heard.length > sound.length, `${heard.length} samples heard`);
  assert.deepEqual([...new Set(heard.slice(1).map(([c], i) => c - heard[i][0]))], [152], 'cycles between samples');
  // Find where in the film the listening began, then all of it must follow
  const v = heard.map((h) => h[1]); let from = 0;
  while (from < sound.length && !v.every((x, i) => x === sound[(from + i) % sound.length])) from++;
  assert.ok(from < sound.length, 'the samples are the ones that went in, in order');
}
for (const [count, hold] of [[2, 1], [5, LONGEST], [15, 5]]) test(`random pictures and sound, ${count} held for ${hold}`, async () => {
  const pics = Array.from({ length: count }, (_, i) => noise('full', i + 1)); let s = 5;
  const sound = Uint8Array.from({ length: count * hold * LOT }, () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return (s >> 8) & 15; });
  const { seen, heard, frames } = await listen(buildSoundFilm(pics, sound, { hold }), pics.map(halve), SETTLE + 2 * count * hold + 4, 48);
  assert.ok(inOrder(seen, count, hold) > count);
  assert.deepEqual([...new Set(frames)], [262], 'lines in a frame'); rightSound(heard, sound);
});
test('the horse with its hoofbeats, three times round', async () => {
  const pics = horse(), sound = hooves();
  const { seen, heard, frames } = await listen(buildSoundFilm(pics, sound, { hold: HOLD }), pics.map(halve), SETTLE + 3 * 11 * HOLD + HOLD, 0);
  assert.ok(inOrder(seen, 11, HOLD) > 33);
  assert.deepEqual([...new Set(frames)], [262], 'lines in a frame'); rightSound(heard, sound);
});
