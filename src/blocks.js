// The look Blocks: 40 wide blocks on a line and 192 lines, two colours for each two lines, over the whole
// screen. It is the console's own way to draw a background, and the only look here that never flickers.
// Picture Cart's converter does the work, as it does for the horse and for Picture House.
import { convert } from '../../picture-cart/src/core/convert.js';
import { PALETTE } from '../../picture-cart/src/core/palette.js';
import { pair } from './film.js';

const light = (r, g, b) => r * 0.299 + g * 0.587 + b * 0.114;
// A clip in black and white, or in one tint, keeps to one of the console's 16 hues. Left to choose from all of
// them, dark greys come out in bands of green and brown. Returns 'all' for a clip in colour
export function hueOf(samples) {
  const sum = [0, 0, 0]; let n = 0, off = 0; for (const f of samples) for (let i = 0; i < f.length; i += 21) { for (let c = 0; c < 3; c++) sum[c] += f[i + c]; n++; }
  const all = light(...sum) || 1, dye = sum.map((v) => v / all);
  for (const f of samples) for (let i = 0; i < f.length; i += 21) { const v = light(f[i], f[i + 1], f[i + 2]); off += Math.max(...dye.map((d, c) => Math.abs(f[i + c] - d * v))); }
  if (off / n > 6) return 'all';
  if (Math.max(...dye) - Math.min(...dye) < 0.2) return 0;
  const far = (h) => { const p = PALETTE[h * 8 + 4], v = light(...p); return p.reduce((s, q, c) => s + (q / v - dye[c]) ** 2, 0); };
  return Array.from({ length: 15 }, (_, i) => i + 1).reduce((a, h) => (far(h) < far(a) ? h : a));
}

// samples: a few frames of the clip, which set its hue and its black and white, so that neither changes from
// one picture to the next. film: true for a MovieCart file: 80 dots, two to a block, and 96 lines
export function blocks({ from: [W, H], samples, detail = 0, round = false, film = false }) {
  const greys = samples.flatMap((f) => { const o = []; for (let i = 0; i < f.length; i += 21) o.push(light(f[i], f[i + 1], f[i + 2])); return o; }).sort((a, b) => a - b), at = (p) => greys[Math.floor((greys.length - 1) * p)] ?? 0;
  const black = at(0.02), gain = 255 / Math.max(50, at(0.985) - black), colours = hueOf(samples);
  return (f) => {
    const data = new Uint8ClampedArray(W * H * 4).fill(255);
    for (let i = 0, j = 0; i < f.length; i += 3, j += 4) for (let c = 0; c < 3; c++) { const v = Math.max(0, Math.min(255, (f[i + c] - black) * gain)); data[j + c] = round ? 255 - v : v; }
    const p = pair(convert({ width: W, height: H, data }, { kind: 'full', shape: 'stretch', dither: 'none', levels: false, sharpen: Math.max(0, 0.6 + detail * 0.3), colours }));
    if (!film) return p;
    const h = 96, to = { ink: new Uint8Array(h * 10), paper: new Uint8Array(h), bits: new Uint8Array(h * 80) };
    for (let y = 0; y < h; y++) { to.paper[y] = p.paper[y * 2]; to.ink.fill(p.ink[y * 2], y * 10, y * 10 + 10); for (let x = 0; x < 80; x++) to.bits[y * 80 + x] = p.bits[y * 80 + (x >> 1)]; }
    return to;
  };
}
