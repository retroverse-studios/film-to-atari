// Plays a film in an emulator (6502.ts, from Picture Cart) and says which picture was on screen.
import assert from 'node:assert/strict';
import { play } from '../../picture-cart/tools/emulator.mjs';
import { createRequire } from 'node:module';
import { PALETTE } from '../../picture-cart/src/core/palette.js';
import { wrong } from '../../picture-cart/test/pictures.mjs';

export const SETTLE = 6;                                    // TV frames an emulator takes to lock on after power-on
// Which picture was on screen at each TV frame, -1 if none matched, and the lengths of the frames.
export async function watch(rom, pics, count, near = 0) {
  const seen = [], r = await play(rom, count, (_, n, frame) => { if (n > SETTLE) seen.push(pics.findIndex((p) => wrong(frame, p) <= near)); });
  return { seen, frames: r.frames.slice(SETTLE) };
}
// They must come in order, each for `hold` frames, and go round.
export function inOrder(seen, count, hold) {
  assert.ok(!seen.includes(-1), `a frame matched no picture: ${seen.join(' ')}`);
  const runs = []; for (const s of seen) if (runs.at(-1)?.[0] === s) runs.at(-1)[1]++; else runs.push([s, 1]);
  runs.forEach(([s], i) => { if (i) assert.equal(s, (runs[i - 1][0] + 1) % count, 'the next picture'); });
  for (const [, n] of runs.slice(1, -1)) assert.equal(n, hold, 'TV frames on screen');
  return runs.length;
}
// Samples, as [cycle, value], must be two lines apart: 152 cycles, never more than one out, and with
// no drift. The one is a load across a page (see src/sound.asm).
export function even(heard) {
  let least = 0, most = 0; heard.forEach(([c], i) => { const off = c - heard[0][0] - i * 152; least = Math.min(least, off); most = Math.max(most, off); });
  assert.ok(most - least <= 1, `samples up to ${most - least} cycles out of step`);
}

// The emulator does not know a 3E cartridge over 32K when it sees one, so it is told
const require = createRequire(new URL('../../picture-cart/package.json', import.meta.url)), un = (m) => m.default ?? m;
const Factory = un(require('6502.ts/lib/machine/stella/cartridge/CartridgeFactory')), Info = un(require('6502.ts/lib/machine/stella/cartridge/CartridgeInfo')), make = Factory.prototype.createCartridge;
Factory.prototype.createCartridge = function (rom) { return make.call(this, rom, Info.CartridgeType.bankswitch_3E); };

// Plays a sharp film all the way round and checks everything about it. `near`: pixels a frame may be out.
// kind: 'wide'; 'lines', without flicker, where the even columns are on even lines and the odd on odd;
// 'blocks', 40 across the whole screen; or 'cells', on black, where every fourth column shares a colour
export async function watchWide(rom, pics, sound, hold, near = 0, kind = 'wide') {
  const count = pics.length, num = PALETTE.map(([r, g, b]) => r | (g << 8) | (b << 16)), heard = []; let on = false, at = null, checked = 0;
  // off(): how many pixels are not picture k showing its even (0) or odd (1) columns
  const off = (f, k, odd) => { let n = 0; const p = pics[k]; for (let y = 0; y < 192; y++) { const v = y - 38, r = v >> 1, inside = v >= 0 && v < 116; for (let x = 0; x < 160; x++) { const u = x - 32; let want = num[0]; if (inside && u >= 0 && u < 96 && kind === 'cells') { const c = u >> 3; want = num[((c & 1) === odd && p.bits[v * 96 + u] ? p.ink[r * 4 + (c & 3)] : v >= 4 && v < 112 ? p.behind ?? 0 : 0) >> 1]; } else if (inside && u >= 0 && u < 96) want = num[((((u >> 3) & 1) === (kind === 'lines' ? v & 1 : odd) && p.bits[v * 96 + u] ? p.ink[r] : p.paper[r])) >> 1]; if ((f.pixels[y * 160 + x] & 0xffffff) !== want) n++; } } return n; };
  const full = kind === 'blocks' && pics.map((p) => ({ ...p, kind: 'full', wide: 40 })), differ = (f, k, odd) => (full ? wrong(f, full[k]) : off(f, k, odd));
  const r = await play(rom, SETTLE + (count + 3) * hold + 4, (board, n, frame) => {
    if (!on) { on = true; const bus = board.getBus(); let cycle = 0; board.cpuClock.addHandler((c) => { cycle += c; }); bus.event.write.addHandler(() => { if ((bus.getLastAddresBusValue() & 0x10bf) === 0x19) heard.push([cycle, bus.getLastDataBusValue()]); }); }
    if (n <= SETTLE) return;
    at ??= Array.from({ length: 24 }, (_, i) => [i >> 1, i & 1]);
    at = at.filter(([i, odd]) => differ(frame, Math.floor((i + checked) / hold) % count, (odd + checked) & 1) <= near); checked++;
    assert.ok(at.length, `TV frame ${n} is not the picture that comes next`);
  });
  assert.deepEqual([...new Set(r.frames.slice(SETTLE))], [262], 'lines in a frame'); even(heard);
  let from = 0; while (from < sound.length && !heard.every(([, v], i) => v === sound[(from + i) % sound.length])) from++;
  assert.ok(from < sound.length && heard.length > sound.length, 'the samples are the ones that went in, in order');
  return { frames: checked, samples: heard.length };
}
