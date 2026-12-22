// Prepares the frames of a film in films/films.json, and turns them into pictures.
// The films are fetched once into films/sources/, which is not in git. Needs ffmpeg.
import { execFileSync as run } from 'node:child_process';
import fs from 'node:fs';
import { steady, shapes, WIDE, ROWS } from '../src/steady.js';
import { fill } from '../src/fill.js';

export const FILMS = JSON.parse(fs.readFileSync('films/films.json', 'utf8')), HOLD = 5;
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
  if (!film.fill) return steady(frames(file, film, `${WIDE}:${ROWS}:flags=area`, 'rgb24', WIDE * ROWS * 3), film.look);
  const w = 240, h = 240, tries = frames(file, film, `${w}:${h}`, 'gray', w * h).map((g) => fill(g, w, h, film.fill.in, film.fill.sky));
  // A creature stays about the same size. A drawing where none of the tries does shows the one before
  const sizes = tries.flatMap((t) => (t[0] ? [t[0].size] : [])).sort((a, b) => a - b), usual = sizes[sizes.length >> 1];
  const good = tries.map((t) => t.filter((m) => m.size > usual * 0.88 && m.size < usual * 1.16).sort((a, b) => Math.abs(a.size - usual) - Math.abs(b.size - usual))[0]?.mask);
  let last = good.find(Boolean), missed = 0;
  const masks = good.map((m) => {
    if (m) last = m; else missed++;
    const out = new Float32Array(WIDE * ROWS), part = (w / WIDE) * (h / ROWS);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out[Math.floor((y * ROWS) / h) * WIDE + Math.floor((x * WIDE) / w)] += last[y * w + x] / part;
    return out;
  });
  if (missed) console.log(`${film.id}: ${missed} of ${masks.length} drawings could not be filled in, and show the one before`);
  return shapes(masks, film.look);
}
// Where the picture suddenly goes white, in seconds: gunshots
export async function flashes(film) {
  const light = frames(await source(film), film, '1:1:flags=area', 'gray', 1).map((f) => f[0]), at = [];
  light.forEach((v, i) => { if (i && v - light[i - 1] > 25 && !(i - at.at(-1) < 4)) at.push(i); });
  return at.map((i) => i / PER_SECOND);
}
