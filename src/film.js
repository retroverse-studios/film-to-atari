// Joins converted pictures into one cartridge that plays them on a loop. A picture is what
// Picture Cart's convert() returns for kind 'full'. No file access here, so a page can use it.
//
// buildFilm()       192 lines of detail, silent (src/film.asm)
// buildSoundFilm()  96 rows of detail, with recorded sound (src/sound.asm)
import { PACK } from '../../picture-cart/src/core/pack.js';
import { settle } from '../../picture-cart/src/core/settle.js';
import { PLAYERS } from './player.js';

const SLICE = 2048, NAMES = ['PAPER', 'INK', 'B0', 'B1', 'B2', 'B3', 'B4', 'B5'];
const TABLES = Object.fromEntries(NAMES.map((n, i) => [n, i * 256]));
const HALF = Object.fromEntries(NAMES.map((n, i) => [n, (i >> 1) * 256 + (i & 1) * 96])), SOUND = 0x400;
export const MOST = 255;                                    // 512K, less the program's own slice

// Sound: samples of 0 to 15, one every two TV lines, whichever of them have a picture
export const LOT = 131, RATE = 3579545 / 3 / 152;           // samples in a TV frame, and in a second
export const ROWS = 96, LONGEST = Math.floor((SLICE - SOUND) / LOT);   // TV frames a picture with sound can stay

function join(slices, hold, player) {
  if (!slices.length || slices.length > MOST) throw new Error(`1 to ${MOST} pictures, not ${slices.length}`);
  // Emulators only work out the type of a 3E cartridge from 32K up. Sizes double from there.
  let size = 16; while (size < slices.length + 1) size *= 2;
  const out = new Uint8Array(size * SLICE).fill(255), last = (size - 1) * SLICE;
  slices.forEach((s, i) => out.set(s, i * SLICE));
  out.set(Uint8Array.from(atob(player.code), (c) => c.charCodeAt(0)), last);
  out[last + player.at.Count] = slices.length; out[last + player.at.Hold] = hold;
  return out;
}
function check(pics, hold, most) {
  for (const p of pics) if (p.kind !== 'full') throw new Error(`a film needs full-screen pictures, not ${p.kind}`);
  if (!Number.isInteger(hold) || hold < 1 || hold > most) throw new Error(`a picture stays 1 to ${most} TV frames, not ${hold}`);
}

// hold: how many TV frames, 60 a second, each picture stays
export function buildFilm(pics, { hold = 4 } = {}) {
  check(pics, hold, 255);
  return join(pics.map((pic) => {
    const rom = new Uint8Array(SLICE);
    PACK.full(rom, TABLES, pic);
    settle(rom, TABLES, 192);                                // no bytes that pass for another type of cartridge
    return rom;
  }), hold, PLAYERS.film);
}

// Each row is two lines alike. In a picture made for 192 lines, the first of each two is used.
// sound: LOT * hold samples for each picture, one after another
export function buildSoundFilm(pics, sound, { hold = 5 } = {}) {
  check(pics, hold, LONGEST);
  if (sound.length !== pics.length * hold * LOT) throw new Error(`${pics.length * hold * LOT} samples wanted, not ${sound.length}`);
  return join(pics.map((pic, k) => {
    const rom = new Uint8Array(SLICE), full = new Uint8Array(SLICE);
    PACK.full(full, TABLES, pic);
    for (const n of NAMES) for (let r = 0; r < ROWS; r++) rom[HALF[n] + r] = full[TABLES[n] + r * 2 + 1];   // bottom row first
    settle(rom, HALF, ROWS);
    for (let f = 0; f < hold; f++) for (let i = 0; i < LOT; i++) {
      const v = sound[(k * hold + f) * LOT + i]; if (!(v >= 0 && v <= 15)) throw new Error('a sample is 0 to 15, not ' + v);
      // The program plays the picture's 96 samples backwards from 95, then the rest backwards from 130
      rom[SOUND + f * LOT + (i < ROWS ? ROWS - 1 - i : LOT - 1 - (i - ROWS))] = v;
    }
    return rom;
  }), hold, PLAYERS.sound);
}

// The picture buildSoundFilm() shows for `pic`
export function halve(pic) {
  const top = (list, wide) => list.map((_, i) => list[((i / wide) & ~1) * wide + (i % wide)]);
  return { ...pic, ink: top(pic.ink, 1), paper: top(pic.paper, 1), bits: top(pic.bits, pic.wide) };
}
