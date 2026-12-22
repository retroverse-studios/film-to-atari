// The horse in 96 rows with recorded sound, to compare with build/horse.bin:
//   build/horse-gallop.bin   hoofbeats made by src/sound.js, 32K
//   build/horse-song.bin     a recording, if you name one:
//                            node tools/horse-sound.mjs song.mp3 [start] [seconds]
// Also writes each sound as a .wav, as the console plays it. The recording needs ffmpeg.
import { execFileSync as run } from 'node:child_process';
import fs from 'node:fs';
import { screen } from '../../picture-cart/src/core/cart.js';
import { buildSoundFilm, halve, LOT, RATE } from '../src/film.js';
import { toLevels, gallop } from '../src/sound.js';
import { horse, HOLD } from './horse.mjs';

export const EACH = LOT * HOLD;                             // samples for each picture
// The hooves come down around the 4th, 5th, 7th and 9th pictures. In the 3rd none is down.
export const hooves = () => toLevels(gallop(11 * EACH, RATE, [3.2, 4.8, 6.6, 8.6].map((p) => p / 11)));

function wav(levels, to) {
  const data = Buffer.from(levels.map((v) => v * 17)), h = Buffer.alloc(44);
  h.write('RIFF'); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(Math.round(RATE), 24); h.writeUInt32LE(Math.round(RATE), 28); h.writeUInt16LE(1, 32); h.writeUInt16LE(8, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  fs.writeFileSync(to, Buffer.concat([h, data]));
}
function save(name, pics, levels) {
  const rom = buildSoundFilm(pics, levels, { hold: HOLD });
  fs.writeFileSync(`build/${name}.bin`, rom); wav(levels, `build/${name}.wav`);
  console.log(`build/${name}.bin: ${pics.length} pictures, ${(levels.length / RATE).toFixed(1)} seconds, ${rom.length / 1024}K`);
}
if (import.meta.filename === process.argv[1]) {
  const pics = horse(), [song, start = '0', seconds = '10'] = process.argv.slice(2);
  fs.mkdirSync('build', { recursive: true });
  save('horse-gallop', pics, hooves());
  const strip = Buffer.alloc(1760 * 192 * 4);
  pics.forEach((p, k) => { const s = Buffer.from(screen(halve(p))); for (let y = 0; y < 192; y++) s.copy(strip, (y * 11 + k) * 640, y * 640, (y + 1) * 640); });
  run('magick', ['-size', '1760x192', '-depth', '8', 'rgba:-', 'build/horse-gallop.png'], { input: strip });
  if (song) {
    const count = Math.round((Number(seconds) * RATE) / EACH / 11) * 11, n = count * EACH;
    const raw = run('ffmpeg', ['-v', 'error', '-ss', start, '-t', String(Number(seconds) + 2), '-i', song, '-ac', '1', '-af', `highpass=f=120,treble=g=6:f=2500,aresample=${Math.round(RATE)}:filter_size=64`, '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
    const wave = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + n * 4));
    if (wave.length < n) throw new Error('the recording is too short');
    save('horse-song', Array.from({ length: count }, (_, i) => pics[i % 11]), toLevels(wave));
  }
}
