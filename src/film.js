// Joins converted pictures into one cartridge that plays them on a loop. A picture is what
// Picture Cart's convert() returns for kind 'full'. No file access here, so a page can use it.
//
// buildFilm()       192 lines of detail, silent (src/film.asm)
// buildSoundFilm()  the same detail, but colours change every second line, with recorded sound (src/sound.asm)
// buildWideFilm()   96 pixels wide in the middle of the screen, flickering, with sound (src/wide.asm)
// buildLinesFilm()  the same without the flicker, half the columns on each line (src/lines.asm)
// buildCellsFilm()   four colours on every two lines, half the columns at a time (src/cells.asm)
import { PACK } from '../../picture-cart/src/core/pack.js';
import { settle } from '../../picture-cart/src/core/settle.js';
import { PLAYERS } from './player.js';

const SLICE = 2048, NAMES = ['PAPER', 'INK', 'B0', 'B1', 'B2', 'B3', 'B4', 'B5'];
const TABLES = Object.fromEntries(NAMES.map((n, i) => [n, i * 256]));
const PAIRED = Object.fromEntries([...NAMES, 'C0', 'C1', 'C2', 'C3', 'C4', 'C5'].map((n, i) => [n, i * 96])), SOUND = 14 * 96;
export const MOST = 255;                                    // 512K, less the program's own slice

// Sound: samples of 0 to 15, one every two TV lines, whichever of them have a picture
export const LOT = 131, RATE = 3579545 / 3 / 152;           // samples in a TV frame, and in a second
export const ROWS = 96, LONGEST = Math.floor((SLICE - SOUND) / LOT);   // TV frames a picture with sound can stay

function join(slices, hold, player, behind = 0) {
  if (!slices.length || slices.length > MOST) throw new Error(`1 to ${MOST} pictures, not ${slices.length}`);
  // Emulators only work out the type of a 3E cartridge from 32K up. Sizes double from there.
  let size = 16; while (size < slices.length + 1) size *= 2;
  const out = new Uint8Array(size * SLICE).fill(255), last = (size - 1) * SLICE;
  slices.forEach((s, i) => out.set(s, i * SLICE));
  out.set(Uint8Array.from(atob(player.code), (c) => c.charCodeAt(0)), last);
  out[last + player.at.Count] = slices.length; out[last + player.at.Hold] = hold; if (player.at.Behind !== undefined) out[last + player.at.Behind] = behind;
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

// Each two lines share their colours. In a picture where they differ, the first line's are used.
// sound: LOT * hold samples for each picture, one after another
export function buildSoundFilm(pics, sound, { hold = 5 } = {}) {
  check(pics, hold, LONGEST);
  if (sound.length !== pics.length * hold * LOT) throw new Error(`${pics.length * hold * LOT} samples wanted, not ${sound.length}`);
  return join(pics.map((pic, k) => {
    const rom = new Uint8Array(SLICE), full = new Uint8Array(SLICE);
    PACK.full(full, TABLES, pic);
    // Bottom row first. B: the first line of each two. C: the second
    for (const n of NAMES) for (let r = 0; r < ROWS; r++) { rom[PAIRED[n] + r] = full[TABLES[n] + r * 2 + 1]; if (n[0] === 'B') rom[PAIRED['C' + n[1]] + r] = full[TABLES[n] + r * 2]; }
    settle(rom, PAIRED, ROWS);
    for (let f = 0; f < hold; f++) for (let i = 0; i < LOT; i++) {
      const v = sound[(k * hold + f) * LOT + i]; if (!(v >= 0 && v <= 15)) throw new Error('a sample is 0 to 15, not ' + v);
      // The program plays the picture's 96 samples backwards from 95, then the rest backwards from 130
      rom[SOUND + f * LOT + (i < ROWS ? ROWS - 1 - i : LOT - 1 - (i - ROWS))] = v;
    }
    return rom;
  }), hold, PLAYERS.sound);
}

// The picture buildSoundFilm() shows for `pic`
export function pair(pic) {
  const top = (list) => list.map((_, y) => list[y & ~1]);
  return { ...pic, ink: top(pic.ink), paper: top(pic.paper) };
}

// Sharp pictures: { ink, paper: 58 colours, bits: 96 x 116 }
export const WIDE = { wide: 96, lines: 116, rows: 58, longest: 4 };
const COLUMNS = Object.fromEntries(['PAPER', 'INK', ...['U', 'L'].flatMap((h) => Array.from({ length: 12 }, (_, c) => h + c))].map((n, i) => [n, 4 * LOT + i * WIDE.rows]));
function checkWide(pics, sound, hold) {
  if (!Number.isInteger(hold) || hold < 1 || hold > WIDE.longest) throw new Error(`a picture stays 1 to ${WIDE.longest} TV frames, not ${hold}`);
  if (sound.length !== pics.length * hold * LOT) throw new Error(`${pics.length * hold * LOT} samples wanted, not ${sound.length}`);
}
const level = (v) => { if (!(v >= 0 && v <= 15)) throw new Error('a sample is 0 to 15, not ' + v); return v; };
const byte = (pic, y, c) => { let b = 0; for (let x = 0; x < 8; x++) b = (b << 1) | pic.bits[y * WIDE.wide + c * 8 + x]; return b; };
export function buildWideFilm(pics, sound, { hold = 4 } = {}) {
  checkWide(pics, sound, hold);
  return join(pics.map((pic, k) => {
    const rom = new Uint8Array(SLICE), { rows } = WIDE;
    for (let r = 0; r < rows; r++) {
      const i = rows - 1 - r; rom[COLUMNS.PAPER + i] = pic.paper[r]; rom[COLUMNS.INK + i] = pic.ink[r];
      for (const [half, h] of [['U', 0], ['L', 1]]) for (let c = 0; c < 12; c++) rom[COLUMNS[half + c] + i] = byte(pic, r * 2 + h, c);
    }
    settle(rom, COLUMNS, rows);
    for (let f = 0; f < hold; f++) for (let i = 0; i < LOT; i++) {
      rom[f * LOT + (i < rows ? rows - 1 - i : LOT - 1 - (i - rows))] = level(sound[(k * hold + f) * LOT + i]);
    }
    return rom;
  }), hold, PLAYERS.wide);
}

// The same pictures. Of each row, the first line gives the even columns and the second the odd ones:
// half of the dots, so make both lines of a row alike (see `rows` in steady.js) and nothing is lost
const LINED = Object.fromEntries([['PAPER', 0x83], ['INK', 0xbd], ...[0x183, 0x1bd, 0x283, 0x2bd, 0x383, 0x3bd, 0x400, 0x43a, 0x474, 0x4ae, 0x500, 0x53a].map((a, c) => ['C' + c, a])]);
export function buildLinesFilm(pics, sound, { hold = 4 } = {}) {
  checkWide(pics, sound, hold);
  return join(pics.map((pic, k) => {
    const rom = new Uint8Array(SLICE), { rows } = WIDE;
    for (let r = 0; r < rows; r++) {
      const i = rows - 1 - r; rom[LINED.PAPER + i] = pic.paper[r]; rom[LINED.INK + i] = pic.ink[r];
      for (let c = 0; c < 12; c++) rom[LINED['C' + c] + i] = byte(pic, r * 2 + (c & 1), c);
    }
    settle(rom, LINED, rows);
    for (let f = 0; f < hold; f++) for (let i = 0; i < LOT; i++) rom[f * 256 + (i < rows ? rows - 1 - i : LOT - 1 - (i - rows))] = level(sound[(k * hold + f) * LOT + i]);
    return rom;
  }), hold, PLAYERS.lines);
}

// Pictures from sharedCells() in cells.js: { ink: 4 colours for each of 58 rows, bits: 96 x 116 }. There is room for
// 54 rows, so the first two and the last two are not used and must be black. `behind` is the colour between the dots, the same in every picture
export const CELLS = { rows: 54, blank: 4 };
const CELLED = Object.fromEntries([...[0, 1, 2, 3].map((c) => 'K' + c), ...['U', 'L'].flatMap((h) => Array.from({ length: 12 }, (_, c) => h + c))].map((n, i) => [n, 0x20c + i * CELLS.rows]));
// settle() knows four tables of colours by these names
const SETTLED = Object.fromEntries(Object.entries(CELLED).map(([n, at]) => [{ K0: 'PAPER', K1: 'INK', K2: 'UPAPER', K3: 'UINK' }[n] ?? n, at]));
export function buildCellsFilm(pics, sound, { hold = 4 } = {}) {
  checkWide(pics, sound, hold);
  return join(pics.map((pic, k) => {
    const rom = new Uint8Array(SLICE), { rows, blank } = CELLS;
    for (let r = 0; r < rows; r++) {
      const i = rows - 1 - r, at = r + blank / 2; for (let c = 0; c < 4; c++) rom[CELLED['K' + c] + i] = pic.ink[at * 4 + c];
      for (const [half, h] of [['U', 0], ['L', 1]]) for (let c = 0; c < 12; c++) rom[CELLED[half + c] + i] = byte(pic, at * 2 + h, c);
    }
    settle(rom, SETTLED, rows);
    for (let f = 0; f < hold; f++) for (let i = 0; i < LOT; i++) rom[f * LOT + (i < rows ? rows - 1 - i : LOT - 1 - (i - rows))] = level(sound[(k * hold + f) * LOT + i]);
    return rom;
  }), hold, PLAYERS.cells, pics[0].behind ?? 0);
}
