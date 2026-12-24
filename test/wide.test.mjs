// Sharp films: random dots, colours and sound. Every pixel of every TV frame, each showing its half
// of the columns, and every sample.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { play } from '../../picture-cart/tools/emulator.mjs';
import { buildWideFilm, buildLinesFilm, buildCellsFilm, CELLS, WIDE, LOT } from '../src/film.js';
import { movieField, readField, spread } from '../src/moviecart.js';
import { blend, fineTones, fourColours, fourTone, ownTones } from '../src/tones.js';
import { cells, GREY, sharedCells } from '../src/cells.js';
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
  const on = pics.map((p) => ({ ...p, behind: 250 })); await watchWide(buildCellsFilm(on, sound, { hold }), on, sound, hold, 4, 'cells'); await assert.rejects(watchWide(buildCellsFilm(on, sound, { hold }), pics, sound, hold, 4, 'cells'));
  if (count === 5) { const other = pics.map((p) => ({ ...p, ink: p.ink.map((c, i) => (i === 40 ? c ^ 8 : c)), bits: p.bits.map((b, i) => (Math.floor(i / 96) === 9 ? 1 : b)) })); await assert.rejects(watchWide(buildCellsFilm(pics, sound, { hold }), other, sound, hold, 4, 'cells')); }
});
test('a picture of any look fits a MovieCart field', () => {
  const pic = { ink: Uint8Array.from({ length: 58 }, (_, r) => 130 + r), paper: Uint8Array.from({ length: 58 }, (_, r) => r * 2), bits: Uint8Array.from({ length: 96 * 116 }, (_, i) => (i * 7) % 3 === 0) }, p = spread(pic), sound = Uint8Array.from({ length: 524 }, (_, i) => i % 16);
  const [a, b] = [0, 1].map((k) => readField(movieField(p, sound.subarray(k * 262), k)));
  for (let y = 0; y < 116; y++) for (let x = 0; x < 80; x++) { const i = (y + 38) * 80 + x; assert.equal(a.dots[i] || b.dots[i], pic.bits[y * 96 + x + 8] ? pic.ink[y >> 1] : pic.paper[y >> 1]); assert.ok(!(a.dots[i] && b.dots[i])); }
  assert.deepEqual([...a.sound, ...b.sound], [...sound]);
});

// The looks of tones.js: two pictures shown in turn, and what the eye adds up must be the tones that went in
const SIZE = { from: [192, 232], to: [96, 116] }, slope = (a, b) => { const f = new Uint8Array(192 * 232 * 3); for (let y = 0; y < 232; y++) for (let x = 0; x < 192; x++) for (let c = 0; c < 3; c++) f[(y * 192 + x) * 3 + c] = a[c] + ((b[c] - a[c]) * x) / 191; return f; };
for (const [name, make] of [['four-tone', () => fourTone(SIZE)], ['four-tone, own colours', () => ownTones(SIZE)], ['four colours', () => fourColours(SIZE)]]) test(`${name}: four steps from dark to light, and a cartridge that plays them`, async () => {
  const look = make(), pics = [slope([0, 0, 0], [250, 250, 250]), slope([10, 0, 60], [250, 220, 90])].flatMap((f) => look(f).halves), sound = Uint8Array.from({ length: 4 * 2 * LOT }, (_, i) => (i * 5) % 16);
  const [a, b] = pics, at = (x) => { const i = 50 * 96 + x; return blend(a.paper[25], a.bits[i] ? a.ink[25] : a.paper[25], b.bits[i] ? b.ink[25] : b.paper[25]); }, row = Array.from({ length: 96 }, (_, x) => at(x).reduce((p, q) => p + q)), steps = row.filter((v, i) => v !== row[i - 1]);
  assert.equal(new Set(row).size, 4, 'four tones: ' + steps); assert.ok(steps.every((v, i) => !i || v > steps[i - 1]), 'dark to light: ' + steps); assert.deepEqual([...a.paper], [...b.paper], 'the paper does not flicker');
  await watchWide(buildWideFilm(pics, sound, { hold: 2 }), pics, sound, 2, 4);
});
test('four-tone, black on cream: light stays light', () => { const { halves: [a, b] } = fourTone({ ...SIZE, paper: 254, ink: 240 })(slope([0, 0, 0], [250, 250, 250])); const i = 50 * 96; assert.ok(a.bits[i + 2] && b.bits[i + 2] && !a.bits[i + 93] && !b.bits[i + 93]); });
test('another colour behind: the average light of a grey slope still climbs, in light and dark dots', () => {
  for (const make of [cells, sharedCells]) { const p = make({ ...SIZE, behind: 8 })(slope([0, 0, 0], [250, 250, 250])), per = p.ink.length / (make === cells ? 116 : 58), light = [0, 1, 2, 3].map((q) => { let s = 0; for (let y = 8; y < 108; y++) for (let x = q * 24; x < q * 24 + 24; x++) s += GREY[(p.bits[y * 96 + x] ? p.ink[(make === cells ? y : y >> 1) * per + (make === cells ? x >> 3 : (x >> 3) & 3)] : 8) >> 1]; return s; });
    assert.equal(p.behind, 8); assert.ok(light.every((v, i) => !i || v > light[i - 1]), light.join()); }
});
test('fine cells, four tones: a slope is smoother than with two, and both pictures fit a MovieCart file', () => {
  const size = { from: [160, 96], to: [80, 96] }, f = new Uint8Array(160 * 96 * 3); for (let i = 0; i < 160 * 96; i++) f.fill(((i % 160) * 250) / 159, i * 3, i * 3 + 3);
  const lin = (v) => (v / 255) ** 2.2, { halves: [a, b] } = fineTones(size)(f), p = cells(size)(f), ink = (q, i) => (q.bits[i] ? q.ink[Math.floor(i / 80) * 10 + ((i % 80) >> 3)] : 0);
  const four = Array.from({ length: 80 * 96 }, (_, i) => lin(blend(0, ink(a, i), ink(b, i), true)[0])), two = Array.from({ length: 80 * 96 }, (_, i) => lin(blend(0, ink(p, i), ink(p, i), true)[0]));
  // How uneven each column of 8 dots is, for how bright it is
  const rough = (v) => { let r = 0; for (let k = 1; k < 9; k++) { const c = v.filter((_, i) => (i % 80) >> 3 === k), m = c.reduce((s, q) => s + q) / c.length; r += Math.sqrt(c.reduce((s, q) => s + (q - m) ** 2, 0) / c.length) / m; } return r; }, means = (v) => Array.from({ length: 10 }, (_, k) => v.reduce((s, q, i) => s + ((i % 80) >> 3 === k ? q : 0), 0));
  assert.ok(rough(four) < rough(two) * 0.75, `${rough(four)} against ${rough(two)}`); assert.ok(means(four).every((v, i, l) => !i || v > l[i - 1]), 'it climbs');
  const sound = new Uint8Array(262); [a, b].forEach((q, k) => { const [e, o] = [0, 1].map((n) => readField(movieField(q, sound, k * 2 + n)).dots); for (let i = 0; i < 80 * 96; i++) assert.equal(e[i + 48 * 80] || o[i + 48 * 80], ink(q, i)); });
});
