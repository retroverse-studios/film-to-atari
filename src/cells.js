// Three more looks: outlines alone, two of the film's own colours a line, and a colour for every
// 8 dots. The first versions, in Python and then in JavaScript, came out of another session that
// Michael Borck ran with a generative AI model. Here they give dots and colour numbers for a cartridge.
//
// Every function takes frames of RGB one after another, as each remembers the one before.
import { PALETTE } from '../../picture-cart/src/core/palette.js';

export const lum = (r, g, b) => r * 0.299 + g * 0.587 + b * 0.114;
export const GREY = PALETTE.map((c) => lum(...c));
export const LIGHT = Float32Array.from({ length: 256 }, (_, i) => (i <= 10 ? i / 3295 : ((i / 255 + 0.055) / 1.055) ** 2.4));   // dots blend by the light they give off
export const cap = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);
const near = new Int16Array(32768).fill(-1);
// The console's colour closest to this one. A grey stays grey, as it would often turn olive. 0 to 127
export function pick(r, g, b) {
  [r, g, b] = [cap(r), cap(g), cap(b)]; const top = Math.max(r, g, b), v = lum(r, g, b); let best = Infinity, at = 0;
  if (top - Math.min(r, g, b) <= 10 + top * 0.12) { for (let i = 0; i < 8; i++) { const d = Math.abs(GREY[i] - v); if (d < best) { best = d; at = i; } } return at; }
  const k = (r >> 3 << 10) | (g >> 3 << 5) | (b >> 3); if (near[k] >= 0) return near[k];
  [r, g, b] = [r, g, b].map((v) => (v >> 3) * 8 + 4);      // the middle of its group, so that the answer never depends on which was asked first
  PALETTE.forEach((c, i) => { const d = (c[0] - r) ** 2 * 0.3 + (c[1] - g) ** 2 * 0.59 + (c[2] - b) ** 2 * 0.11; if (d < best) { best = d; at = i; } }); return near[k] = at;
}
// Film grain makes dots crawl, so a value stays until it has changed by more than this
export function still(negate) { let was = null; return (f) => { if (!was || was.length !== f.length) was = Uint8Array.from(f, (v) => (negate ? 255 - v : v)); else for (let i = 0; i < f.length; i++) { const v = negate ? 255 - f[i] : f[i], d = v - was[i]; if (d > 9 || d < -9) was[i] = v; } return was; }; }
export function blur(from, w, h, r) {
  const go = (a, n, m, step, jump) => { const to = new Float32Array(a.length); for (let l = 0; l < m; l++) { const o = l * jump, at = (i) => a[o + Math.max(0, Math.min(n - 1, i)) * step]; let s = 0; for (let i = -r; i <= r; i++) s += at(i); for (let i = 0; i < n; i++) { to[o + i * step] = s / (2 * r + 1); s += at(i + r + 1) - at(i - r); } } return to; };
  return go(go(from, w, h, 1, w), h, w, w, 1);
}
// From W x H pixels of RGB to a red, a green, a blue and a grey picture of w x h
export function shrink(f, W, H, w, h) {
  const out = [0, 1, 2, 3].map(() => new Float32Array(w * h)), a = W / w, b = H / h;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = [0, 0, 0], q = y * w + x; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) for (let c = 0; c < 3; c++) s[c] += f[((y * b + j) * W + x * a + i) * 3 + c]; for (let c = 0; c < 3; c++) out[c][q] = s[c] / a / b; out[3][q] = lum(out[0][q], out[1][q], out[2][q]); }
  return out;
}
// The values that these parts of a picture are darker than
export function range(g, ...parts) { const h = new Uint32Array(256); for (const v of g) h[cap(v) | 0]++; return parts.map((p) => { let s = 0, k = 0; while (k < 255 && (s += h[k]) <= g.length * p) k++; return k; }); }

// Only the outlines, by John Canny's method (1986): where the light changes fastest, joined up from
// the strong places through the weak ones. The change is measured with the Sobel operator (1968). from: size in, W x H. to: size out. rows: make lines alike in pairs
export function edges({ from: [W, H], to: [w, h], detail = 0, round = false, rows = false, paper = 0, ink = 14 }) {
  const calm = still();
  return (f) => {
    f = calm(f); let g = new Float32Array(W * H); for (let i = 0; i < g.length; i++) g[i] = lum(f[i * 3], f[i * 3 + 1], f[i * 3 + 2]); g = blur(blur(g, W, H, 1), W, H, 1);
    const sx = new Float32Array(W * H), sy = new Float32Array(W * H), mag = new Float32Array(W * H), on = new Uint8Array(W * H), stack = [];
    const inside = (go) => { for (let y = 1; y < H - 1; y++) for (let i = y * W + 1, e = i + W - 2; i < e; i++) go(i); };
    inside((i) => { const a = g[i - W - 1], c = g[i - W + 1], j = g[i + W - 1], l = g[i + W + 1]; sx[i] = c + 2 * g[i + 1] + l - a - 2 * g[i - 1] - j; sy[i] = j + 2 * g[i + W] + l - a - 2 * g[i - W] - c; mag[i] = Math.abs(sx[i]) + Math.abs(sy[i]); });
    const high = Math.max(36, Math.min(150, range(mag, 0.93)[0])) * (1 - detail * 0.25), low = high * 0.4;
    inside((i) => { const m = mag[i]; if (m < low) return; const ax = Math.abs(sx[i]), ay = Math.abs(sy[i]), o = ay < ax * 0.414 ? 1 : ax < ay * 0.414 ? W : sx[i] * sy[i] > 0 ? W + 1 : W - 1; if (m > mag[i - o] && m >= mag[i + o]) { on[i] = 1; if (m >= high) { on[i] = 2; stack.push(i); } } });
    while (stack.length) { const i = stack.pop(); for (const o of [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1]) if (on[i + o] === 1) { on[i + o] = 2; stack.push(i + o); } }
    const bits = new Uint8Array(w * h), a = W / w, b = (H / h) * (rows ? 2 : 1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let n = 0; for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) n += on[((rows ? y >> 1 : y) * b + j) * W + x * a + i] === 2; bits[y * w + x] = (n >= (rows ? 2 : 1)) !== round ? 1 : 0; }
    return { ink: new Uint8Array(h / 2).fill(ink), paper: new Uint8Array(h / 2).fill(paper), bits };
  };
}
// Light or dark by what is around each pixel, with the film's own light and dark colour for each two lines. This way of parting is known as adaptive thresholding
export function twoTone({ from: [W, H], to: [w, h], detail = 0, round = false, rows = false }) {
  const calm = still(round), R = h / 2;
  return (f) => {
    const s = shrink(calm(f), W, H, w, rows ? R : h), lines = rows ? R : h, [lo, hi] = range(s[3], 0.02, 0.98), g = s[3].map((v) => cap(((v - lo) / Math.max(30, hi - lo)) * 255)), far = blur(blur(g, w, lines, 8), w, lines, 8);
    const sum = new Float64Array(R * 8), bits = new Uint8Array(w * h), pic = { ink: new Uint8Array(R), paper: new Uint8Array(R), bits };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (rows ? y >> 1 : y) * w + x, b = g[i] > 0.72 * far[i] + 33 - detail * 10 ? 1 : 0, o = (y >> 1) * 8 + b * 4; bits[y * w + x] = b; sum[o]++; for (let c = 0; c < 3; c++) sum[o + 1 + c] += s[c][i]; }
    for (let r = 0; r < R; r++) for (const b of [0, 1]) {
      let n = 1e-3, c = [0, 0, 0]; for (let v = Math.max(0, r - 4); v <= Math.min(R - 1, r + 4); v++) { const k = 5 - Math.abs(v - r), o = v * 8 + b * 4; n += sum[o] * k; for (let q = 0; q < 3; q++) c[q] += sum[o + 1 + q] * k; }
      c = c.map((v) => v / n); const m = (c[0] + c[1] + c[2]) / 3; pic[b ? 'ink' : 'paper'][r] = pick(...c.map((v) => (m + (v - m) * 1.35) * (b ? 1.2 : 0.5))) * 2;
    }
    return pic;
  };
}
// The colour behind the dots of the two looks below, by its number. On black, dots only add light. On another colour
// a cell is drawn in light or in dark dots, whichever it has that stands out more
const under = (behind) => { const base = LIGHT[GREY[behind >> 1] | 0]; return { grey: GREY[behind >> 1], base, on: (v, up) => (up > base ? v > (up + base) / 2 : up < base && v < (up + base) / 2) }; };
// A colour for every 8 dots of every line, on black, the way MovieCart shares colours out. The dots
// carry the light and dark and the cells the colour. Returns { ink: w / 8 for each line, bits: w x h }
export function cells({ from: [W, H], to: [w, h], detail = 0, round = false, behind = 0 }) {
  const calm = still(round), n = w / 8, { grey, base, on } = under(behind);
  return (f) => {
    const s = shrink(calm(f), W, H, w, h), g = s[3], soft = blur(g, w, h, 1), [lo, hi] = range(g, 0.005, 0.995), gain = Math.min(2.2, 245 / Math.max(30, hi - lo)), down = lo * 0.9;
    const ink = new Uint8Array(n * h), bits = new Uint8Array(w * h), light = new Float32Array(w); let err = new Float32Array(w + 2), next = new Float32Array(w + 2);
    for (let y = 0; y < h; y++) {
      const o = y * w, way = y & 1 ? -1 : 1; let carry = 0; next.fill(0);
      for (let x = 0; x < w; x++) light[x] = cap((g[o + x] + (g[o + x] - soft[o + x]) * (1.1 + detail * 0.5) - down) * gain);
      for (let k = 0; k < n; k++) { const c = [0, 0, 0]; let top = 40, low = 255; for (let x = k * 8; x < k * 8 + 8; x++) { top = Math.max(top, light[x]); low = Math.min(low, light[x]); for (let q = 0; q < 3; q++) c[q] += s[q][o + x] / 8; } const m = (behind && grey - low > top - grey ? low : Math.min(240, top)) / Math.max(8, lum(...c)); ink[y * n + k] = pick(...c.map((v) => v * m)) * 2; }
      // What a dot gets wrong is shared among its neighbours (Robert Floyd and Louis Steinberg, 1976)
      for (let i = 0, x = way > 0 ? 0 : w - 1; i < w; i++, x += way) {
        const up = LIGHT[GREY[ink[y * n + (x >> 3)] >> 1] | 0], v = LIGHT[light[x] | 0] + err[x + 1] + carry, lit = on(v, up), e = Math.max(-0.35, Math.min(0.35, v - (lit ? up : base))) * 0.9;
        bits[o + x] = lit ? 1 : 0; carry = (e * 7) / 16; next[x + 1 - way] += (e * 3) / 16; next[x + 1] += (e * 5) / 16; next[x + 1 + way] += e / 16;
      }
      [err, next] = [next, err];
    }
    return behind ? { ink, bits, behind } : { ink, bits };
  };
}
// The same for a cartridge with no chip to help. The console has two sprites, so a TV frame has two colours a
// line and a picture has four: see cells.asm. Columns k, k + 4 and k + 8 of cells share one.
// blank: lines left black at the top and the bottom. Returns { ink: 4 for each two lines, bits: w x h }
export function sharedCells({ from: [W, H], to: [w, h], blank = 0, detail = 0, round = false, behind = 0 }) {
  const calm = still(round), { grey, base, on } = under(behind), R = h / 2, first = blank / 2, C = w / 8;
  return (f) => {
    const s = shrink(calm(f), W, H, w, h), g = s[3], soft = blur(g, w, h, 1), [lo, hi] = range(g, 0.005, 0.995), gain = Math.min(2.2, 245 / Math.max(30, hi - lo)), down = lo * 0.9;
    const ink = new Uint8Array(R * 4), bits = new Uint8Array(w * h), light = g.map((v, i) => cap((v + (v - soft[i]) * (1.1 + detail * 0.5) - down) * gain));
    // Each cell of two lines: its colour, how much light it has, and its brightest dot
    const cell = Array.from({ length: R * C }, (_, i) => { const r = Math.floor(i / C), c = [0, 0, 0]; let sum = 0, top = 0, low = 255; for (const y of [r * 2, r * 2 + 1]) for (let x = (i % C) * 8, e = x + 8; x < e; x++) { const q = y * w + x; for (let k = 0; k < 3; k++) c[k] += s[k][q] / 16; sum += light[q] / 16; top = Math.max(top, light[q]); low = Math.min(low, light[q]); } return { c, sum, top, low, grey: Math.max(8, lum(...c)) }; });
    for (let r = first; r < R - first; r++) for (let k = 0; k < 4; k++) {
      // The rows above and below have a say, so that the colour does not jump from line to line
      const near = []; let top = 40, low = 255; for (let v = Math.max(0, r - 1); v <= Math.min(R - 1, r + 1); v++) for (let c = k; c < C; c += 4) { const one = cell[v * C + c]; near.push([one, (one.sum + 2) * (v === r ? 1 : 0.4)]); if (v === r) { top = Math.max(top, one.top); low = Math.min(low, one.low); } }
      // As bright as the brightest cell needs. The error is not squared: two grey cells then outvote a bright
      // yellow one, where an average would turn all three a little yellow
      const m = behind && grey - low > top - grey ? low : Math.min(240, top), want = near.map(([o, n]) => [...o.c.map((v) => cap((v * m) / o.grey)), n]); let best = Infinity, at = 0;
      for (const i of new Set(want.map((o) => pick(o[0], o[1], o[2])))) { let d = 0; for (const [a, b, c, n] of want) d += n * Math.sqrt((PALETTE[i][0] - a) ** 2 * 0.3 + (PALETTE[i][1] - b) ** 2 * 0.59 + (PALETTE[i][2] - c) ** 2 * 0.11); if (d < best) { best = d; at = i; } }
      ink[r * 4 + k] = at * 2;
    }
    let err = new Float32Array(w + 2), next = new Float32Array(w + 2);
    for (let y = blank; y < h - blank; y++) {
      const o = y * w, way = y & 1 ? -1 : 1; let carry = 0; next.fill(0);
      for (let i = 0, x = way > 0 ? 0 : w - 1; i < w; i++, x += way) {
        const up = LIGHT[GREY[ink[(y >> 1) * 4 + ((x >> 3) & 3)] >> 1] | 0], v = LIGHT[light[o + x] | 0] + err[x + 1] + carry, lit = on(v, up), e = Math.max(-0.35, Math.min(0.35, v - (lit ? up : base))) * 0.9;
        bits[o + x] = lit ? 1 : 0; carry = (e * 7) / 16; next[x + 1 - way] += (e * 3) / 16; next[x + 1] += (e * 5) / 16; next[x + 1 + way] += e / 16;
      }
      [err, next] = [next, err];
    }
    return behind ? { ink, bits, behind } : { ink, bits };
  };
}
