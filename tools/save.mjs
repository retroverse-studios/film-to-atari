// Writes a film with sound: build/<name>.bin, the cartridge; build/<name>.wav, the sound as the
// console plays it; and build/<name>.rgb, the pictures as 40 x 96 blocks of red, green and blue,
// which the tests and the web page read.
import fs from 'node:fs';
import { PALETTE } from '../../picture-cart/src/core/palette.js';
import { buildSoundFilm, RATE } from '../src/film.js';
import { HOLD } from './film.mjs';

function wav(levels, to) {
  const data = Buffer.from(levels.map((v) => v * 17)), h = Buffer.alloc(44);
  h.write('RIFF'); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(Math.round(RATE), 24); h.writeUInt32LE(Math.round(RATE), 28); h.writeUInt16LE(1, 32); h.writeUInt16LE(8, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  fs.writeFileSync(to, Buffer.concat([h, data]));
}
const blocks = (p) => Buffer.from(Array.from({ length: 40 * 96 }, (_, i) => { const y = Math.floor(i / 40) * 2; return PALETTE[(p.bits[y * 40 + (i % 40)] ? p.ink[y] : p.paper[y]) >> 1]; }).flat());

export function save(name, pics, levels) {
  const rom = buildSoundFilm(pics, levels, { hold: HOLD });
  fs.mkdirSync('build', { recursive: true });
  fs.writeFileSync(`build/${name}.bin`, rom); wav(levels, `build/${name}.wav`); fs.writeFileSync(`build/${name}.rgb`, Buffer.concat(pics.map(blocks)));
  console.log(`build/${name}.bin: ${pics.length} pictures, ${(levels.length / RATE).toFixed(1)} seconds, ${rom.length / 1024}K`);
}
