// Plays a whole cartridge from build/, start to end and a little more, against the files
// made with it. Every block or pixel of every TV frame, how long each picture stays, every sample and the
// time between them, and the lines in each frame. Usage: node test/whole.mjs dance
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { play } from '../../picture-cart/tools/emulator.mjs';
import { LOT } from '../src/film.js';
import { HOLD as SHARP } from '../tools/film.mjs';
import { HOLD } from '../tools/horse.mjs';
import { even, watchWide, SETTLE } from './watch.mjs';

const id = process.argv[2];
if (!id.startsWith('horse')) {
  const pics = JSON.parse(fs.readFileSync(`build/${id}.json`)).map((p) => p.map((l) => new Uint8Array(Buffer.from(l, 'base64')))).map(([paper, ink, bits]) => ({ paper, ink, bits }));
  // Up to 4 pixels a frame may differ, changed on purpose: see settle.js in Picture Cart
  const r = await watchWide(new Uint8Array(fs.readFileSync(`build/${id}.bin`)), pics, fs.readFileSync(`build/${id}.wav`).subarray(44).map((v) => v / 17), SHARP, 4, id.endsWith('-steady') ? 'lines' : id.endsWith('-cells') ? 'cells' : id.endsWith('-blocks') ? 'blocks' : 'wide');
  console.log(`${id}: ${r.frames} TV frames and ${r.samples} samples right`); process.exit(0);
}
const rgb = fs.readFileSync(`build/${id}.rgb`), sound = fs.readFileSync(`build/${id}.wav`).subarray(44).map((v) => v / 17), EACH = 40 * 192 * 3;
const count = rgb.length / EACH; assert.equal(sound.length, count * HOLD * LOT, 'as much sound as film');
const off = (f, k) => { let n = 0; for (let y = 0; y < 192; y++) for (let x = 0; x < 160; x++) { const p = f.pixels[y * 160 + x], i = k * EACH + (y * 40 + (x >> 2)) * 3; if ((p & 255) !== rgb[i] || ((p >> 8) & 255) !== rgb[i + 1] || ((p >> 16) & 255) !== rgb[i + 2]) n++; } return n; };
const heard = []; let on = false, at = null, checked = 0;
const r = await play(new Uint8Array(fs.readFileSync(`build/${id}.bin`)), SETTLE + (count + 3) * HOLD, (board, n, frame) => {
  if (!on) {
    on = true; const bus = board.getBus(); let cycle = 0; board.cpuClock.addHandler((c) => { cycle += c; });
    bus.event.write.addHandler(() => { if ((bus.getLastAddresBusValue() & 0x10bf) === 0x19) heard.push([cycle, bus.getLastDataBusValue()]); });
  }
  if (n <= SETTLE) return;
  // Where in the film the first frame is: a place that fits it and the next HOLD frames too
  at ??= Array.from({ length: 4 * HOLD }, (_, i) => i).filter((i) => !off(frame, Math.floor(i / HOLD) % count));
  at = at.filter((i) => !off(frame, Math.floor((i + checked) / HOLD) % count)); checked++;
  assert.ok(at.length, `TV frame ${n} is not the picture that comes next`);
});
assert.ok(checked > count * HOLD);
assert.deepEqual([...new Set(r.frames.slice(SETTLE))], [262], 'lines in a frame');
even(heard);
let from = 0; while (from < sound.length && !heard.every(([, v], i) => v === sound[(from + i) % sound.length])) from++;
assert.ok(from < sound.length && heard.length > sound.length, 'the samples are the ones that went in, in order');
console.log(`${id}: ${checked} TV frames and ${heard.length} samples right`);
