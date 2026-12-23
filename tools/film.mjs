// Prepares the frames of a film in films/films.json, and turns them into pictures.
// The films are fetched once into films/sources/, which is not in git. Needs ffmpeg.
import { execFileSync as run } from 'node:child_process';
import fs from 'node:fs';
import { INKS, LOOKS, maker } from '../src/looks.js';
import { cells } from '../src/cells.js';
import { WORK } from '../src/prepare.js';
import { MOVIE } from '../src/moviecart.js';

export const FILMS = JSON.parse(fs.readFileSync('films/films.json', 'utf8')), HOLD = 4;
const PER_SECOND = 3579545 / 3 / 76 / 262 / HOLD;            // pictures, at the console's own speed

export async function source(film) {
  const file = 'films/sources/' + film.file;
  if (!fs.existsSync(file)) {
    fs.mkdirSync('films/sources', { recursive: true });
    const r = await fetch(film.from, { headers: { 'user-agent': 'film-to-atari/1.0' } });
    if (!r.ok) throw new Error(`${film.id}: ${r.status} from ${film.from}`);
    const got = Buffer.from(await r.arrayBuffer()); if (!film.zip) fs.writeFileSync(file, got);
    else { fs.writeFileSync(file + '.zip', got); fs.writeFileSync(file, run('unzip', ['-p', file + '.zip', '*.mp4'], { maxBuffer: 1 << 30 })); fs.rmSync(file + '.zip'); }
  }
  return file;
}
// One thread: with more, the decoder of .ogv files gives slightly different frames every time
function frames(file, film, scale, format, size, rate = PER_SECOND) {
  return film.cuts.flatMap(([from, long]) => {
    const all = run('ffmpeg', ['-v', 'error', '-threads', '1', '-ss', String(from), '-t', String(long), '-i', file, '-vf', `crop=${film.crop},fps=${rate},scale=${scale}`, '-pix_fmt', format, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 30 });
    return Array.from({ length: Math.floor(all.length / size) }, (_, i) => new Uint8Array(all.subarray(i * size, (i + 1) * size)));
  });
}
// Every film comes in each look of the page for your own clips but Blocks, set up as that page does it. In films/films.json,
// how: the look it opens with, and the one that also comes steady. ink: the page's name for the colours of
// bold, edges and shaded. blocks: true for a film that comes in Blocks too
export const ALSO = LOOKS.map((l) => l.id).filter((id) => id !== 'blocks');
// kind: 'wide', 'lines' (steady) or 'cells'
export async function pictures(film, kind = 'wide', how = film.how) {
  const all = frames(await source(film), film, `${WORK.wide}:${WORK.lines}:flags=area`, 'rgb24', WORK.wide * WORK.lines * 3);
  return all.map(maker(how, [0.12, 0.5, 0.88].map((p) => all[Math.floor(all.length * p)]), { rows: kind === 'lines', ink: INKS.find(([n]) => n === film.ink) }));
}
// The film's own sound, for one with speech or music: `length` samples from -1 to 1
export async function voice(film, length, rate) {
  const file = await source(film), all = film.cuts.map(([from, long]) => run('ffmpeg', ['-v', 'error', '-ss', String(from), '-t', String(long + 1), '-i', file, '-ac', '1', '-af', `${film.music ? 'highpass=f=120,treble=g=4:f=2200,acompressor=threshold=-24dB:ratio=3:attack=10:release=200:makeup=4' : 'highpass=f=180,afftdn=nr=12,treble=g=7:f=2200,acompressor=threshold=-24dB:ratio=4:attack=5:release=80:makeup=6'},aresample=${Math.round(rate)}:filter_size=64`, '-f', 'f32le', '-'], { maxBuffer: 1 << 28 }));
  if (all.length !== 1) throw new Error('sound from one cut only, so far');
  const wave = new Float32Array(all[0].buffer.slice(all[0].byteOffset, all[0].byteOffset + length * 4)); if (wave.length < length) throw new Error('the sound is too short');
  return wave;
}
// A film in MovieCart's own look, 30 pictures a second, in the shape of our cartridges: 80 x 96
export async function moviePictures(film) {
  const [w, h] = [MOVIE.wide, 96]; return frames(await source(film), { cuts: film.cuts, crop: film.crop }, `${w * 2}:${h}:flags=area`, 'rgb24', w * 2 * h * 3, PER_SECOND * HOLD / 2).map(cells({ from: [w * 2, h], to: [w, h] }));
}
// Picture `n` of a film in MovieCart's own look, in its tall shape, for the page that compares them
export async function movieFrame(film, n) {
  const [w, h, x, y] = film.crop.split(':').map(Number), wide = Math.round(h * 0.736), size = [160, 192], raw = run('ffmpeg', ['-v', 'error', '-threads', '1', '-ss', String(film.cuts[0][0] + n / PER_SECOND), '-i', await source(film), '-frames:v', '1', '-vf', `crop=${wide}:${h}:${x + Math.round((w - wide) * 0.7)}:${y},scale=160:192:flags=area`, '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-']);
  return cells({ from: size, to: [80, 192] })(new Uint8Array(raw));
}
// Where the picture suddenly goes white, in seconds: gunshots
export async function flashes(film) {
  const light = frames(await source(film), film, '1:1:flags=area', 'gray', 1).map((f) => f[0]), at = [];
  light.forEach((v, i) => { if (i && v - light[i - 1] > 25 && !(i - at.at(-1) < 4)) at.push(i); });
  return at.map((i) => i / PER_SECOND);
}
// The film as it was, the same seconds and the same part of the frame, to play beside the cartridge: an MP4 with no sound
export async function reel(film, to) {
  const file = await source(film), long = film.cuts.map(([, l]) => Math.floor(l * PER_SECOND) / PER_SECOND), one = film.cuts.map((_, i) => `[${i}:v]crop=${film.crop},scale=480:330,setsar=1,fps=${PER_SECOND * 2},setpts=PTS-STARTPTS[c${i}]`).join(';');
  run('ffmpeg', ['-v', 'error', '-y', '-threads', '1', ...film.cuts.flatMap(([from], i) => ['-ss', String(from), '-t', String(long[i]), '-i', file]), '-filter_complex', `${one};${film.cuts.map((_, i) => `[c${i}]`).join('')}concat=n=${film.cuts.length}[v]`, '-map', '[v]', '-an', ...MP4, to]);
}
export const MP4 = ['-c:v', 'libx264', '-crf', '27', '-preset', 'slow', '-g', '15', '-pix_fmt', 'yuv420p', '-map_metadata', '-1', '-movflags', '+faststart'];
// One frame of the film as it was, the one that became picture `n`: a JPEG
export async function original(film, n, to) {
  let at = n / PER_SECOND; for (const [from, long] of film.cuts) { if (at < long) { at += from; break; } at -= long; }
  run('ffmpeg', ['-v', 'error', '-y', '-threads', '1', '-ss', String(at), '-i', await source(film), '-frames:v', '1', '-vf', `crop=${film.crop},scale=480:330`, '-q:v', '4', to]);
}
