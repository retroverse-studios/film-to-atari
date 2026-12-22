// The films in films/films.json as cartridges with their music or speech: build/<id>.bin, and what each one
// sounds like: build/<id>.wav. The same without flicker: build/<id>-steady.bin.
// One marked "mini" also comes with a colour for every 8 dots: build/<id>-mini.bin. Name some to make only those.
import { LOT, RATE } from '../src/film.js';
import { toLevels } from '../src/sound.js';
import { play, bangs } from '../src/piano.js';
import { FILMS, HOLD, pictures, voice, flashes } from './film.mjs';
import { save } from './save.mjs';

export async function film(f) {
  const pics = await pictures(f), length = pics.length * HOLD * LOT, wave = f.voice || f.music ? await voice(f, length, RATE) : play(f.tune, length, RATE);
  if (f.bang) bangs(wave, RATE, await flashes(f));
  return { pics, levels: toLevels(wave) };
}
if (import.meta.filename === process.argv[1]) {
  const only = process.argv.slice(2);
  for (const f of FILMS) if (!only.length || only.includes(f.id)) { const { pics, levels } = await film(f); save(f.id, pics, levels); save(f.id + '-steady', await pictures(f, 'lines'), levels, 'lines'); if (f.mini) save(f.id + '-mini', await pictures(f, 'mini'), levels, 'mini'); }
}
