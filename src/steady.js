// Turns the frames of a film into pictures for a cartridge, keeping still things still.
//
// Every row can have two colours. Choosing them afresh for each frame makes the picture shimmer,
// so here each row starts from the two it had in the frame before and moves towards what it now
// sees. A row changes to another of the console's colours, or a block from one of the row's
// colours to the other, only when the new one is clearly better.
//
// frames: Uint8Array of 40 x 96 pixels of RGB, 11,520 bytes each.
import { PALETTE } from '../../picture-cart/src/core/palette.js';

export const WIDE = 40, ROWS = 96;
const LIN = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
// Oklab (Björn Ottosson), where equal distances look about equally different
function lab([R, G, B]) {
  const r = LIN[R], g = LIN[G], b = LIN[B];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const COLOURS = PALETTE.map(lab), far = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
const clamp = (v) => Math.max(0, Math.min(1, v)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// look:
//   light       the same for the brighter colour, or for the creature in a filled-in drawing
//   ink, paper  the hue, 0 to 15, for the brighter and darker colour of a row, for a film that is
//               grey; leave both out to keep the film's own colours
//   black, white  how light, 0 to 1, the film's darkest and brightest should be taken to be
//   colour      how much stronger to make the film's own colours
//   apart       rows whose two colours are closer than this get only one
//   sharpen     how much to bring out edges from side to side
//   level       true: stretch every frame to the same range, for a film that flickers or is hazy
//   lines       true: keep only thin bright lines, for drawings on an uneven background
//               (tools/film.mjs turns a film of dark lines round first, with "negate")
//   sky         colour numbers for the darker colour, in even bands from the top, instead of the
//               film's own. 'haze' makes it one colour, as light as the frame's background
export function steady(frames, { ink, paper, black = 0.15, white = 0.9, colour = 1, apart = 0.07, sharpen = 0.5, level, lines, sky, light: glow } = {}) {
  const own = ink === undefined; let rows = null, was = null, light = null, haze = 0;
  const nearest = (c, hue, old) => {
    let best = -1, off = Infinity; const from = own ? 0 : hue * 8, to = own ? 128 : from + 8;
    const cost = (k) => (own ? far(c, COLOURS[k]) : (c[0] - COLOURS[k][0]) ** 2);
    if (c[0] < 0.2) return 0;
    for (let k = from; k < to; k++) { const d = cost(k); if (d < off) { off = d; best = k; } }
    return old >= from && old < to && old >= 0 && Math.sqrt(cost(old)) < Math.sqrt(off) + 0.035 ? old : best;
  };
  return frames.map((f) => {
    const px = Array.from({ length: WIDE * ROWS }, (_, i) => { const c = lab([f[i * 3], f[i * 3 + 1], f[i * 3 + 2]]); return [clamp((c[0] - black) / (white - black)), own ? c[1] * colour : 0, own ? c[2] * colour : 0]; });
    if (lines) {                                             // take away everything wider than a line
      const pass = (L, how) => L.map((_, i) => { const x = i % WIDE, y = (i / WIDE) | 0; let v = L[i]; for (let dy = -5; dy <= 5; dy++) for (let dx = -2; dx <= 2; dx++) if (x + dx >= 0 && x + dx < WIDE && y + dy >= 0 && y + dy < ROWS) v = how(v, L[i + dy * WIDE + dx]); return v; });
      const back = pass(pass(px.map((p) => p[0]), Math.min), Math.max); px.forEach((p, i) => { p[0] = clamp((p[0] - back[i]) * 2.2); });
    }
    if (level) {
      const s = px.map((p) => p[0]).sort((a, b) => a - b), lo = s[(s.length * 0.3) | 0], hi = Math.max(lo + 0.12, s[(s.length * 0.985) | 0]);
      haze += (lo - haze) * 0.7; for (const p of px) p[0] = clamp((p[0] - lo) / (hi - lo));
    }
    if (sharpen) { const L = px.map((p) => p[0]); for (let i = 0; i < px.length; i++) { const x = i % WIDE; px[i][0] = clamp(L[i] + sharpen * (L[i] - (L[i - (x > 0)] + L[i + (x < WIDE - 1)]) / 2)); } }
    // A cut to another scene: start again
    const now = px.map((p) => p[0]), change = light ? now.reduce((s, v, i) => s + Math.abs(v - light[i]), 0) / now.length : 1;
    if (change > 0.2) rows = was = null; light = now;
    const next = [], pic = { kind: 'full', wide: WIDE, lines: 192, top: 0, ink: new Uint8Array(192), paper: new Uint8Array(192), bits: new Uint8Array(192 * WIDE) };
    for (let r = 0; r < ROWS; r++) {
      const near = []; for (const [q, w] of [[r - 1, 1], [r, 2], [r + 1, 1]]) if (q >= 0 && q < ROWS) for (let x = 0; x < WIDE; x++) near.push([px[q * WIDE + x], w]);
      const old = rows?.[r]; let lo, hi;
      if (old) { lo = old.lo; hi = old.hi; }
      if (!old || Math.abs(hi[0] - lo[0]) < 0.05) { const s = near.map((n) => n[0]).sort((a, b) => a[0] - b[0]); lo = s[Math.floor(s.length * 0.1)]; hi = s[Math.floor(s.length * 0.95)]; }
      for (let k = 0; k < 5; k++) {
        const a = [0, 0, 0, 0], b = [0, 0, 0, 0];
        for (const [p, w] of near) { const t = far(p, lo) <= far(p, hi) ? a : b; t[0] += p[0] * w; t[1] += p[1] * w; t[2] += p[2] * w; t[3] += w; }
        if (a[3]) lo = [a[0] / a[3], a[1] / a[3], a[2] / a[3]]; if (b[3]) hi = [b[0] / b[3], b[1] / b[3], b[2] / b[3]];
      }
      if (lo[0] > hi[0]) [lo, hi] = [hi, lo];
      if (old) { lo = mix(old.lo, lo, 0.5); hi = mix(old.hi, hi, 0.5); }
      const one = Math.sqrt(far(lo, hi)) < apart, all = one ? mix(lo, hi, 0.5) : null;
      const P = nearest(all ?? lo, paper, old?.P ?? -1), Q = one ? P : nearest(hi, ink, old?.Q ?? -1);
      next.push({ lo, hi, P, Q });
      const under = !sky ? P * 2 : sky === 'haze' ? (haze < 0.08 ? 0 : (paper * 8 + Math.min(4, Math.floor(haze * 6))) * 2) : sky[Math.floor((r * sky.length) / ROWS)];
      for (const y of [r * 2, r * 2 + 1]) { pic.paper[y] = under; pic.ink[y] = glow && !one ? glow[Math.floor((r * glow.length) / ROWS)] : Q * 2; }
      const wide = far(lo, hi) || 1;
      for (let x = 0; x < WIDE; x++) {
        const i = r * WIDE + x, lean = (far(px[i], lo) - far(px[i], hi)) / wide, on = !one && lean > (was ? (was[i] ? -0.15 : 0.15) : 0) ? 1 : 0;
        pic.bits[r * 2 * WIDE + x] = pic.bits[(r * 2 + 1) * WIDE + x] = on;
      }
    }
    was = Uint8Array.from({ length: WIDE * ROWS }, (_, i) => pic.bits[Math.floor(i / WIDE) * 2 * WIDE + (i % WIDE)]); rows = next;
    return pic;
  });
}

// The same for masks from fill.js, shrunk to 40 x 96: how much of each block is creature, 0 to 255
export function shapes(masks, { sky, light }) {
  const band = (list) => Uint8Array.from({ length: 192 }, (_, y) => list[Math.floor((y * list.length) / 192)]); let was = null;
  return masks.map((m) => {
    was = Uint8Array.from(m, (v, i) => (v > (was?.[i] ? 100 : 140) ? 1 : 0));
    return { kind: 'full', wide: WIDE, lines: 192, top: 0, ink: band(light), paper: band(sky), bits: Uint8Array.from({ length: 192 * WIDE }, (_, i) => was[(Math.floor(i / WIDE) >> 1) * WIDE + (i % WIDE)]) };
  });
}
