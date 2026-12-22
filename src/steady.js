// Turns the frames of a film into sharp pictures for src/wide.asm, keeping still things still.
//
// A picture is 96 x 116 pixels. Every two lines, a row, have two colours: the paper, and the ink
// that dots are drawn in. Choosing them afresh for each frame makes the picture shimmer, so each
// row starts from the two it had in the frame before and moves towards what it now sees. A row
// takes another of the console's colours, or a pixel changes sides, only when that is clearly
// better.
//
// A dot is on screen in every other TV frame only, so the eye sees it half way between ink and
// paper. The ink is chosen so that this mixture is the colour wanted.
//
// frames: Uint8Array of 96 x 116 pixels of RGB. Returns [{ ink, paper: 58 each, bits: 96 x 116 }].
import { PALETTE } from '../../picture-cart/src/core/palette.js';
import { WIDE as SIZE } from './film.js';

const { wide: WIDE, lines: LINES, rows: ROWS } = SIZE;
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
// Oklab (Björn Ottosson), where equal distances look about equally different. r, g, b: amounts of light
function lab(r, g, b) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const LIGHT = Float32Array.from({ length: 256 }, (_, i) => lin(i)), GLOW = PALETTE.map((c) => c.map(lin)), COLOURS = GLOW.map((c) => lab(...c));
// SEEN[paper][ink]: what a dot looks like
const SEEN = GLOW.map((p) => GLOW.map((i) => lab((p[0] + i[0]) / 2, (p[1] + i[1]) / 2, (p[2] + i[2]) / 2)));
// The same as red, green and blue, for the page's small pictures and for looking at
export const seen = (paper, ink) => GLOW[paper >> 1].map((v, c) => { const x = (v + GLOW[ink >> 1][c]) / 2; return Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)); });
const far = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
const clamp = (v) => Math.max(0, Math.min(1, v)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// Bryce Bayer's pattern (1973)
const PATTERN = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]].map((r) => r.map((v) => (v + 0.5) / 8 - 1));

// look:
//   ink, paper    the hue, 0 to 15, of each, for a film that is grey; leave both out to keep the
//                 film's own colours
//   black, white  how light, 0 to 1, the film's darkest and brightest should be taken to be
//   colour        how much stronger to make the film's own colours
//   apart         rows whose two colours are closer than this get only one
//   sharpen       how much to bring out edges
//   shade         0 to 1: mix the two colours in a fine pattern for the tones between them
//   level         true: stretch every frame to the same range, for a film that flickers or is hazy
//   lines         true: keep only thin bright lines, for drawings on an uneven background
//                 (tools/film.mjs turns a film of dark lines round first, with "negate")
//   cut           0 to 1: every pixel lighter than this is a dot and the rest are paper, however the
//                 row looks. For an evened film (see tools/film.mjs), with sky and dots
//   rows          true: make the two lines of each row alike, for src/lines.asm
//   sky, dots     colour numbers for the paper and the ink, in even bands from the top, instead of
//                 chosen ones
export const steady = (frames, look) => frames.map(steadier(look));
// The same, a frame at a time: gives a function that takes each in turn
export function steadier({ ink, paper, black = 0.15, white = 0.9, colour = 1, apart = 0.05, sharpen = 0.5, shade = 0.7, level, lines, cut, rows: alike, sky, dots } = {}) {
  const own = ink === undefined; let rows = null, was = null, light = null;
  const nearest = (c, hue, old, table) => {
    let best = -1, off = Infinity; const from = own ? 0 : hue * 8, to = own ? 128 : from + 8, cost = (k) => (own ? far(c, table[k]) : (c[0] - table[k][0]) ** 2);
    if (table === COLOURS && c[0] < 0.17) return 0;
    for (let k = from; k < to; k++) { const d = cost(k); if (d < off) { off = d; best = k; } }
    return old >= from && old < to && Math.sqrt(cost(old)) < Math.sqrt(off) + 0.03 ? old : best;
  };
  const band = (list, r) => list[Math.floor((r * list.length) / ROWS)] >> 1;
  return (f) => {
    const px = Array.from({ length: WIDE * LINES }, (_, i) => { const c = lab(LIGHT[f[i * 3]], LIGHT[f[i * 3 + 1]], LIGHT[f[i * 3 + 2]]); return [clamp((c[0] - black) / (white - black)), own ? c[1] * colour : 0, own ? c[2] * colour : 0]; });
    if (lines) {                                             // take away everything wider than a line
      const pass = (L, how) => { const go = (A, step, n, at) => A.map((_, i) => { let v = A[i]; for (let d = -4; d <= 4; d++) if (at(i) + d >= 0 && at(i) + d < n) v = how(v, A[i + d * step]); return v; }); return go(go(L, 1, WIDE, (i) => i % WIDE), WIDE, LINES, (i) => (i / WIDE) | 0); };
      const back = pass(pass(px.map((p) => p[0]), Math.min), Math.max); px.forEach((p, i) => { p[0] = clamp((p[0] - back[i]) * 2.5); });
    }
    if (level) {
      const s = px.map((p) => p[0]).sort((a, b) => a - b), lo = s[(s.length * 0.2) | 0], hi = Math.max(lo + 0.2, s[(s.length * 0.985) | 0]);
      for (const p of px) p[0] = clamp((p[0] - lo) / (hi - lo));
    }
    // Thin lines and hard edges take the brighter of the two, so that they do not go faint
    if (alike) for (let i = 0; i < px.length; i++) if (!(((i / WIDE) | 0) & 1)) { const a = px[i], b = px[i + WIDE], m = lines || cut !== undefined ? (a[0] > b[0] ? a : b) : mix(a, b, 0.5); px[i] = m.slice(); px[i + WIDE] = m.slice(); }
    if (sharpen) { const L = px.map((p) => p[0]); for (let i = 0; i < px.length; i++) { const x = i % WIDE; px[i][0] = clamp(L[i] + sharpen * (L[i] - (L[i - (x > 0)] + L[i + (x < WIDE - 1)] + L[i < WIDE ? i : i - WIDE] + L[i + WIDE < L.length ? i + WIDE : i]) / 4)); } }
    // A cut to another scene: start again
    const now = px.map((p) => p[0]), change = light ? now.reduce((s, v, i) => s + Math.abs(v - light[i]), 0) / now.length : 1;
    if (change > 0.2) rows = was = null; light = now;
    const next = [], pic = { ink: new Uint8Array(ROWS), paper: new Uint8Array(ROWS), bits: new Uint8Array(LINES * WIDE) };
    for (let r = 0; r < ROWS; r++) {
      const near = []; for (const [q, w] of [[r * 2 - 1, 1], [r * 2, 2], [r * 2 + 1, 2], [r * 2 + 2, 1]]) if (q >= 0 && q < LINES) for (let x = 0; x < WIDE; x++) near.push([px[q * WIDE + x], w]);
      const old = rows?.[r]; let lo = old?.lo, hi = old?.hi;
      if (!old || Math.abs(hi[0] - lo[0]) < 0.05) { const s = near.map((n) => n[0]).sort((a, b) => a[0] - b[0]); lo = s[Math.floor(s.length * 0.1)]; hi = s[Math.floor(s.length * 0.95)]; }
      for (let k = 0; k < 5; k++) {                          // the two colours that fit best: Stuart Lloyd's method, k-means
        const a = [0, 0, 0, 0], b = [0, 0, 0, 0];
        for (const [p, w] of near) { const t = far(p, lo) <= far(p, hi) ? a : b; t[0] += p[0] * w; t[1] += p[1] * w; t[2] += p[2] * w; t[3] += w; }
        if (a[3]) lo = [a[0] / a[3], a[1] / a[3], a[2] / a[3]]; if (b[3]) hi = [b[0] / b[3], b[1] / b[3], b[2] / b[3]];
      }
      if (lo[0] > hi[0]) [lo, hi] = [hi, lo];
      if (old) { lo = mix(old.lo, lo, 0.5); hi = mix(old.hi, hi, 0.5); }
      const one = cut === undefined && Math.sqrt(far(lo, hi)) < apart, P = sky ? band(sky, r) : nearest(one ? mix(lo, hi, 0.5) : lo, paper, old?.P ?? -1, COLOURS), Q = one ? P : dots ? band(dots, r) : nearest(hi, ink, old?.Q ?? -1, SEEN[P]);
      next.push({ lo, hi, P, Q }); pic.paper[r] = P * 2; pic.ink[r] = Q * 2;
      const wide = far(lo, hi) || 1;
      // `lean` is -1 at the darker colour and 1 at the brighter. The pattern moves the line between
      for (const y of [r * 2, r * 2 + 1]) for (let x = 0; x < WIDE; x++) {
        const i = y * WIDE + x, lean = (far(px[i], lo) - far(px[i], hi)) / wide;
        pic.bits[i] = cut !== undefined ? (px[i][0] > cut + (was ? (was[i] ? -0.03 : 0.03) : 0) ? 1 : 0) : !one && lean > shade * PATTERN[alike ? r & 3 : y & 3][x & 3] + (was ? (was[i] ? -0.12 : 0.12) : 0) ? 1 : 0;
      }
    }
    was = pic.bits; rows = next;
    return pic;
  };
}
