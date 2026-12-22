// The horse and the horse with hoofbeats, as files to try on a real console: build/harmony/
// A first Harmony may hold only 28K of a 3E cartridge, and these films need 24K of their 32K, so
// each comes in both sizes. Each also comes under both names that a Harmony might want.
// Then the dancer, 96 pixels wide, to judge the flicker, and to find the biggest file a cartridge
// takes: 24K (less than a second, round and round), 32K, 64K, 128K, 256K and 512K. And the dancer
// without flicker in the three smallest: steady24, 32 and 64.
import fs from 'node:fs';
import { buildLinesFilm, buildWideFilm, LOT } from '../src/film.js';
import { HOLD } from './film.mjs';

fs.mkdirSync('build/harmony', { recursive: true });
for (const [from, name] of [['horse', 'horse'], ['horse-gallop', 'gallop']]) {
  const rom = fs.readFileSync(`build/${from}.bin`), small = Buffer.concat([rom.subarray(0, 11 * 2048), rom.subarray(15 * 2048)]);
  for (const [size, file] of [[32, rom], [24, small]]) for (const type of ['3E', '3F']) fs.writeFileSync(`build/harmony/${name}${size}.${type}`, file);
}
const read = (name) => JSON.parse(fs.readFileSync(`build/${name}.json`)).map((p) => p.map((l) => new Uint8Array(Buffer.from(l, 'base64')))).map(([paper, ink, bits]) => ({ paper, ink, bits })), pics = read('dance'), steady = read('dance-steady'), sound = fs.readFileSync('build/dance.wav').subarray(44).map((v) => v / 17);
for (const [size, count, name = 'dancer'] of [[24, 11], [32, 15], [64, 31], [128, 63], [256, 127], [512, 253], [24, 11, 'steady'], [32, 15, 'steady'], [64, 31, 'steady']]) {
  let rom = Buffer.from((name === 'steady' ? buildLinesFilm : buildWideFilm)((name === 'steady' ? steady : pics).slice(0, count), sound.subarray(0, count * HOLD * LOT), { hold: HOLD }));
  if (size === 24) rom = Buffer.concat([rom.subarray(0, 11 * 2048), rom.subarray(15 * 2048)]);
  if (rom.length !== size * 1024) throw new Error(`${size}K came out as ${rom.length}`);
  for (const type of ['3E', '3F']) fs.writeFileSync(`build/harmony/${name}${size}.${type}`, rom);
}
console.log(fs.readdirSync('build/harmony').filter((f) => !f.startsWith('.')).join(' '));
