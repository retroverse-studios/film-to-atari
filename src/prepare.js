// Gets the frames of any clip ready for steady.js: takes away grain, evens out the background and
// turns light and dark round, then makes them 96 x 116. What ffmpeg's filters do for our own films
// (tools/film.mjs), in plain JavaScript, so that the web page can do it to a visitor's clip.
//
// Frames come in twice as big, 192 x 232 pixels of RGB. No file access and no page here.
import { WIDE } from './film.js';

export const WORK = { wide: WIDE.wide * 2, lines: WIDE.lines * 2 };
const W = WORK.wide, H = WORK.lines, N = W * H;
export const greyOf = (f) => { const g = new Float32Array(f.length / 3); for (let i = 0; i < g.length; i++) g[i] = f[i * 3] * 0.299 + f[i * 3 + 1] * 0.587 + f[i * 3 + 2] * 0.114; return g; };

// The average of the square around each pixel, the edges repeated
export function blur(a, r) {
  const across = (from, n, m, step, jump) => { const to = new Float32Array(N); for (let l = 0; l < m; l++) { const o = l * jump, at = (i) => from[o + Math.max(0, Math.min(n - 1, i)) * step]; let s = 0; for (let i = -r; i <= r; i++) s += at(i); for (let i = 0; i < n; i++) { to[o + i * step] = s / (2 * r + 1); s += at(i + r + 1) - at(i - r); } } return to; };
  return across(across(a, W, H, 1, W), H, W, W, 1);
}
// The middle one of each pixel and its eight neighbours: specks go, edges stay
export function middle(a) {
  const to = new Float32Array(N), p = new Float32Array(9);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let n = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const q = a[Math.max(0, Math.min(H - 1, y + v)) * W + Math.max(0, Math.min(W - 1, x + u))]; let k = n++; while (k > 0 && p[k - 1] > q) { p[k] = p[k - 1]; k--; } p[k] = q; }
    to[y * W + x] = p[4];
  }
  return to;
}
// grey      true: colour does not matter
// clean     true: take away grain and specks
// even      take away changes of light wider than this many pixels, and bring out the rest `gain` times
// part      how much of those changes to take away, 0 to 1. The rest of the frame's level is evened anyway
// thin      true: the bright lines matter, so keep the brightest of each four pixels and leave specks
// negate    true: turn light and dark round
// Returns a function to give one frame after another, as cleaning looks at the frame before.
export function preparer({ grey, clean, even, part = 1, gain = 3, thin, negate } = {}) {
  let before = null;
  return (f) => {
    let sides = grey || even ? [greyOf(f)] : [0, 1, 2].map((c) => Float32Array.from({ length: N }, (_, i) => f[i * 3 + c]));
    if (clean) {
      if (!thin) sides = sides.map(middle);
      // Small changes since the last frame are grain, and mostly ignored. Big ones are movement
      if (before) sides.forEach((s, c) => { const b = before[c]; for (let i = 0; i < N; i++) { const d = s[i] - b[i]; s[i] = b[i] + d * Math.min(1, 0.3 + Math.abs(d) / 30); } });
      before = sides;
    }
    if (even) { let far = sides[0]; for (let k = 0; k < 3; k++) far = blur(far, even); const mean = far.reduce((s, v) => s + v, 0) / N; sides = [sides[0].map((v, i) => 128 + (v - far[i] * part - mean * (1 - part)) * gain)]; }
    const out = new Uint8Array(WIDE.wide * WIDE.lines * 3);
    for (let y = 0; y < WIDE.lines; y++) for (let x = 0; x < WIDE.wide; x++) for (let c = 0; c < 3; c++) {
      const s = sides[c] ?? sides[0], i = (y * W + x) * 2, four = [s[i], s[i + 1], s[i + W], s[i + W + 1]].map((v) => (negate ? 255 - v : v));
      out[(y * WIDE.wide + x) * 3 + c] = Math.max(0, Math.min(255, thin ? Math.max(...four) * 0.6 + (four[0] + four[1] + four[2] + four[3]) * 0.1 : (four[0] + four[1] + four[2] + four[3]) / 4));
    }
    return out;
  };
}
