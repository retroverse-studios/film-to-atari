// Prepares the frames of a film in films/films.json, and turns them into pictures.
// The films are fetched once into films/sources/, which is not in git. Needs ffmpeg.
import { execFileSync as run } from 'node:child_process';
import fs from 'node:fs';
import { steady } from '../src/steady.js';
import { WIDE } from '../src/film.js';

export const FILMS = JSON.parse(fs.readFileSync('films/films.json', 'utf8')), HOLD = 4;
const PER_SECOND = 3579545 / 3 / 76 / 262 / HOLD;            // pictures, at the console's own speed

export async function source(film) {
  const file = 'films/sources/' + film.file;
  if (!fs.existsSync(file)) {
    fs.mkdirSync('films/sources', { recursive: true });
    const r = await fetch(film.from, { headers: { 'user-agent': 'film-to-atari/1.0' } });
    if (!r.ok) throw new Error(`${film.id}: ${r.status} from ${film.from}`);
    fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  }
  return file;
}
function frames(file, film, scale, format, size) {
  return film.cuts.flatMap(([from, long]) => {
    const thick = (film.negate ? 'negate,' : '') + 'dilation,'.repeat(film.thicken ?? 0);
    const all = run('ffmpeg', ['-v', 'error', '-ss', String(from), '-t', String(long), '-i', file, '-vf', `crop=${film.crop},${thick}fps=${PER_SECOND},scale=${scale}`, '-pix_fmt', format, '-f', 'rawvideo', '-'], { maxBuffer: 1 << 30 });
    return Array.from({ length: Math.floor(all.length / size) }, (_, i) => new Uint8Array(all.subarray(i * size, (i + 1) * size)));
  });
}
export async function pictures(film) {
  const file = await source(film);
  return steady(frames(file, film, `${WIDE.wide}:${WIDE.lines}:flags=area`, 'rgb24', WIDE.wide * WIDE.lines * 3), film.look);
}
// Where the picture suddenly goes white, in seconds: gunshots
export async function flashes(film) {
  const light = frames(await source(film), film, '1:1:flags=area', 'gray', 1).map((f) => f[0]), at = [];
  light.forEach((v, i) => { if (i && v - light[i - 1] > 25 && !(i - at.at(-1) < 4)) at.push(i); });
  return at.map((i) => i / PER_SECOND);
}
