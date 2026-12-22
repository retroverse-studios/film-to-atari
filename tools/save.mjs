// Writes a film with sound: build/<name>.bin, the cartridge; build/<name>.wav, the sound as the
// console plays it; build/<name>.rgb, the pictures as the eye sees them, 40 x 192 blocks
// or 96 x 116 pixels of red, green and blue, for the tests and the web page; and for a sharp film
// build/<name>.json, the pictures themselves, for the test.
import fs from 'node:fs';
import { PALETTE } from '../../picture-cart/src/core/palette.js';
import { buildLinesFilm, buildCellsFilm, buildSoundFilm, CELLS, buildWideFilm, WIDE, RATE } from '../src/film.js';
import { seen } from '../src/steady.js';
import { HOLD } from './film.mjs';
import { HOLD as HORSE } from './horse.mjs';

function wav(levels, to) {
  const data = Buffer.from(levels.map((v) => v * 17)), h = Buffer.alloc(44);
  h.write('RIFF'); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(Math.round(RATE), 24); h.writeUInt32LE(Math.round(RATE), 28); h.writeUInt16LE(1, 32); h.writeUInt16LE(8, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  fs.writeFileSync(to, Buffer.concat([h, data]));
}
const blocks = (p) => Buffer.from(Array.from({ length: 40 * 192 }, (_, i) => { const y = Math.floor(i / 40), c = y & ~1; return PALETTE[(p.bits[y * 40 + (i % 40)] ? p.ink[c] : p.paper[c]) >> 1]; }).flat());

const dots = (p) => Buffer.from(Array.from(p.bits, (b, i) => { const r = Math.floor(i / 192); return seen(p.paper[r], b ? p.ink[r] : p.paper[r]); }).flat());

// The steady kind is shown as it is on the screen, with a line on and a line off in every column
const lined = (p) => Buffer.from(Array.from(p.bits, (b, i) => { const y = Math.floor(i / WIDE.wide), r = y >> 1, own = (((i % WIDE.wide) >> 3) & 1) === (y & 1); return PALETTE[(b && own ? p.ink[r] : p.paper[r]) >> 1]; }).flat());

// Colour cells: a cell is lit on one of the two lines of its row, in every other TV frame
const celled = (p) => Buffer.from(Array.from({ length: WIDE.wide * WIDE.lines }, (_, i) => { const x = i % CELLS.wide, y = Math.floor(i / CELLS.wide), r = y >> 1; return seen(0, ((x >> 3) & 1) === (y & 1) && p.bits[r * CELLS.wide + x] ? p.ink[r * 12 + (x >> 3)] : 0); }).flat());

export function save(name, pics, levels, kind = 'wide') {
  const sharp = pics[0].kind !== 'full', rom = kind === 'lines' ? buildLinesFilm(pics, levels, { hold: HOLD }) : kind === 'cells' ? buildCellsFilm(pics, levels, { hold: HOLD }) : sharp ? buildWideFilm(pics, levels, { hold: HOLD }) : buildSoundFilm(pics, levels, { hold: HORSE });
  fs.mkdirSync('build', { recursive: true });
  fs.writeFileSync(`build/${name}.bin`, rom); wav(levels, `build/${name}.wav`); fs.writeFileSync(`build/${name}.rgb`, Buffer.concat(pics.map(kind === 'lines' ? lined : kind === 'cells' ? celled : sharp ? dots : blocks)));
  if (sharp) fs.writeFileSync(`build/${name}.json`, JSON.stringify(pics.map((p) => [p.paper ?? [], p.ink, p.bits].map((l) => Buffer.from(l).toString('base64')))));
  console.log(`build/${name}.bin: ${pics.length} pictures, ${(levels.length / RATE).toFixed(1)} seconds, ${rom.length / 1024}K`);
}
