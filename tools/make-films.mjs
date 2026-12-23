// The films in films/films.json as cartridges with their music or speech: build/<id>.bin, and what each one
// sounds like: build/<id>.wav. The same without flicker: build/<id>-steady.bin.
// And in the other looks: build/<id>-bold.bin, -edges.bin, -two-tone.bin, -shaded.bin and -cells.bin. And as a film
// for MovieCart: build/<id>-moviecart.mvc. Some also come in Blocks: build/<id>-blocks.bin. The rabbit's is only for compare.html. Name some to make only those.
import { LOT, RATE } from '../src/film.js';
import { toLevels } from '../src/sound.js';
import { play, bangs } from '../src/piano.js';
import fs from 'node:fs';
import { MOVIE, movieField } from '../src/moviecart.js';
import { ALSO, FILMS, HOLD, moviePictures, pictures, voice, flashes } from './film.mjs';
import { save } from './save.mjs';

async function sound(f, length, rate) {
  const wave = f.voice || f.music ? await voice(f, length, rate) : play(f.tune, length, rate);
  if (f.bang) bangs(wave, rate, await flashes(f));
  return toLevels(wave);
}
export async function film(f) { const pics = await pictures(f); return { pics, levels: await sound(f, pics.length * HOLD * LOT, RATE) }; }
async function movie(f) {
  const pics = await moviePictures(f), each = MOVIE.samples, levels = await sound(f, pics.length * 2 * each, MOVIE.rate), name = `build/${f.id}-moviecart.mvc`;
  fs.writeFileSync(name, Buffer.concat(pics.flatMap((p, i) => [0, 1].map((k) => movieField(p, levels.subarray((i * 2 + k) * each), i * 2 + k)))));
  console.log(`${name}: ${pics.length} pictures, ${(pics.length * 2 / MOVIE.fields).toFixed(1)} seconds`);
}
if (import.meta.filename === process.argv[1]) {
  const only = process.argv.slice(2);
  for (const f of FILMS) if (!only.length || only.includes(f.id)) { const { pics, levels } = await film(f); save(f.id, pics, levels); save(f.id + '-steady', await pictures(f, 'lines'), levels, 'lines'); for (const how of ALSO) if (how !== f.how) { const kind = how === 'cells' ? 'cells' : 'wide'; save(`${f.id}-${how}`, await pictures(f, kind, how), levels, kind); } if (f.blocks || f.id === 'bunny') save(f.id + '-blocks', await pictures(f, 'blocks', 'blocks'), levels, 'blocks'); await movie(f); }
}
