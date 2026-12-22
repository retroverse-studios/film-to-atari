// Plays a film in an emulator (6502.ts, from Picture Cart) and says which picture was on screen.
import assert from 'node:assert/strict';
import { play } from '../../picture-cart/tools/emulator.mjs';
import { wrong } from '../../picture-cart/test/pictures.mjs';

export const SETTLE = 6;                                    // TV frames an emulator takes to lock on after power-on
// Which picture was on screen at each TV frame, -1 if none matched, and the lengths of the frames.
export async function watch(rom, pics, count, near = 0) {
  const seen = [], r = await play(rom, count, (_, n, frame) => { if (n > SETTLE) seen.push(pics.findIndex((p) => wrong(frame, p) <= near)); });
  return { seen, frames: r.frames.slice(SETTLE) };
}
// They must come in order, each for `hold` frames, and go round.
export function inOrder(seen, count, hold) {
  assert.ok(!seen.includes(-1), `a frame matched no picture: ${seen.join(' ')}`);
  const runs = []; for (const s of seen) if (runs.at(-1)?.[0] === s) runs.at(-1)[1]++; else runs.push([s, 1]);
  runs.forEach(([s], i) => { if (i) assert.equal(s, (runs[i - 1][0] + 1) % count, 'the next picture'); });
  for (const [, n] of runs.slice(1, -1)) assert.equal(n, hold, 'TV frames on screen');
  return runs.length;
}
