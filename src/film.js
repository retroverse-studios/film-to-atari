// Joins converted pictures into one cartridge that plays them on a loop. A picture is what
// Picture Cart's convert() returns for kind 'full'. No file access here, so a page can use it.
import { PACK } from '../../picture-cart/src/core/pack.js';
import { settle } from '../../picture-cart/src/core/settle.js';
import { PLAYER } from './player.js';

const SLICE = 2048, TABLES = { PAPER: 0, INK: 0x100, B0: 0x200, B1: 0x300, B2: 0x400, B3: 0x500, B4: 0x600, B5: 0x700 };
export const MOST = 255;                                    // 512K, less the program's own slice

function slice(pic) {
  if (pic.kind !== 'full') throw new Error(`a film needs full-screen pictures, not ${pic.kind}`);
  const rom = new Uint8Array(SLICE);
  PACK.full(rom, TABLES, pic);
  settle(rom, TABLES, 192);                                  // no bytes that pass for another type of cartridge
  return rom;
}

// hold: how many TV frames, 60 a second, each picture stays
export function buildFilm(pics, { hold = 4 } = {}) {
  if (!pics.length || pics.length > MOST) throw new Error(`1 to ${MOST} pictures, not ${pics.length}`);
  if (!Number.isInteger(hold) || hold < 1 || hold > 255) throw new Error(`a picture stays 1 to 255 TV frames, not ${hold}`);
  // Emulators only work out the type of a 3E cartridge from 32K up. Sizes double from there.
  let slices = 16; while (slices < pics.length + 1) slices *= 2;
  const out = new Uint8Array(slices * SLICE).fill(255), last = (slices - 1) * SLICE;
  pics.forEach((p, i) => out.set(slice(p), i * SLICE));
  out.set(Uint8Array.from(atob(PLAYER.code), (c) => c.charCodeAt(0)), last);
  out[last + PLAYER.at.Count] = pics.length; out[last + PLAYER.at.Hold] = hold;
  return out;
}
