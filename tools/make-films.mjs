// The films in films/films.json as cartridges with their music: build/<id>.bin, and what each one
// sounds like: build/<id>.wav. Name some to make only those.
import { LOT, RATE } from '../src/film.js';
import { toLevels } from '../src/sound.js';
import { play, bangs } from '../src/piano.js';
import { FILMS, HOLD, pictures, flashes } from './film.mjs';
import { save } from './save.mjs';

export async function film(f) {
  const pics = await pictures(f), wave = play(f.tune, pics.length * HOLD * LOT, RATE);
  if (f.bang) bangs(wave, RATE, await flashes(f));
  return { pics, levels: toLevels(wave) };
}
if (import.meta.filename === process.argv[1]) {
  const only = process.argv.slice(2);
  for (const f of FILMS) if (!only.length || only.includes(f.id)) { const { pics, levels } = await film(f); save(f.id, pics, levels); }
}
