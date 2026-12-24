// Four tones, or four colours, from a console that gives two to a line. Two pictures with the same paper are
// shown in turn, so a dot is lit in both, in one, in the other or in neither, and the eye adds them up:
//   0  the paper    1  the dimmer ink    2  the brighter ink    3  both
// It is an old trick of the scene, often called flicker blending. The cost is more flicker, as each comes round 15
// times a second, and a cartridge that lasts half as long. On every other row the two change places, so that the
// screen as a whole stays equally bright.
//
// Three looks: four shades of one colour, four tones in the clip's own colours, and four colours for the whole
// picture. Each gives { halves: [picture, picture] }, two of the pictures buildWideFilm() takes, for 2 TV frames each.
import { PALETTE } from '../../picture-cart/src/core/palette.js';
import { lum, cap, pick, still, blur, shrink, range, GREY } from './cells.js';

const LIN = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, GLOW = PALETTE.map((c) => c.map(LIN));
const out = (x) => Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055));
// What the eye makes of a dot: four TV frames, in two of which its column is not drawn. dark: true for a MovieCart, where that leaves black
export const blend = (paper, a, b, dark = false) => [0, 1, 2].map((c) => out(((dark ? 0 : 2 * GLOW[paper >> 1][c]) + GLOW[a >> 1][c] + GLOW[b >> 1][c]) / 4));

// Each dot's tone, 0 to 3. The line between dark and light is Two-tone's, by what is around the dot, and each side is parted once more
function tones(g0, w, h, detail) {
  const [lo, hi] = range(g0, 0.02, 0.98), g = g0.map((v) => cap(((v - lo) / Math.max(30, hi - lo)) * 255)), far = blur(blur(g, w, h, 8), w, h, 8);
  return Uint8Array.from(g, (v, i) => { const t = Math.max(8, 0.72 * far[i] + 33 - detail * 10); return v <= t ? (v <= t * 0.5 ? 0 : 1) : v > t + (255 - t) * 0.42 ? 3 : 2; });
}
// rows: { paper, a, b }, a colour number each for every row
function halves(tone, { paper, a, b }, w, h) {
  const R = h / 2, make = () => ({ ink: new Uint8Array(R), paper: Uint8Array.from(paper), bits: new Uint8Array(w * h) }), two = [make(), make()];
  for (let r = 0; r < R; r++) { two[r & 1].ink[r] = a[r]; two[1 - (r & 1)].ink[r] = b[r]; for (let i = r * 2 * w; i < (r + 1) * 2 * w; i++) { two[r & 1].bits[i] = tone[i] >> 1; two[1 - (r & 1)].bits[i] = tone[i] & 1; } }
  return { halves: two };
}
const near = (c) => { let best = Infinity, at = 0; GLOW.forEach((p, i) => { const d = p.reduce((s, v, k) => s + (Math.sqrt(v) - Math.sqrt(c[k])) ** 2, 0); if (d < best) { best = d; at = i; } }); return at * 2; };

// Four shades from `paper` to `ink`. If the ink is the darker, as black on cream, light and dark keep their places
export function fourTone({ from: [W, H], to: [w, h], detail = 0, round = false, paper = 0, ink = 14 }) {
  const calm = still(round), flip = GREY[ink >> 1] < GREY[paper >> 1], R = h / 2, half = near(GLOW[paper >> 1].map((v, c) => v + (GLOW[ink >> 1][c] - v) * 0.45)), rows = { paper: Array(R).fill(paper), a: Array(R).fill(ink), b: Array(R).fill(half) };
  return (f) => { const t = tones(shrink(calm(f), W, H, w, h)[3], w, h, detail); return halves(flip ? t.map((v) => 3 - v) : t, rows, w, h); };
}
// Four tones in the clip's own colours, for each two lines
export function ownTones({ from: [W, H], to: [w, h], detail = 0, round = false }) {
  const calm = still(round), R = h / 2;
  return (f) => {
    const s = shrink(calm(f), W, H, w, h), t = tones(s[3], w, h, detail), sum = new Float64Array(R * 16), rows = { paper: [], a: [], b: [] };
    for (let i = 0; i < w * h; i++) { const o = (Math.floor(i / w) >> 1) * 16 + t[i] * 4; sum[o]++; for (let c = 0; c < 3; c++) sum[o + 1 + c] += s[c][i]; }
    for (let r = 0; r < R; r++) {
      // The rows around have a say, so that the colours do not jump from line to line
      const c = [0, 1, 2, 3].map((k) => { let n = 1e-3; const m = [0, 0, 0]; for (let v = Math.max(0, r - 4); v <= Math.min(R - 1, r + 4); v++) { const much = 5 - Math.abs(v - r), o = v * 16 + k * 4; n += sum[o] * much; for (let q = 0; q < 3; q++) m[q] += sum[o + 1 + q] * much; } return n < 1 ? null : m.map((v) => v / n); });
      const light = c[3] ?? c[2] ?? c[1] ?? c[0], top = Math.min(240, lum(...light) * 1.25), strong = (q, to) => { const m = lum(...q), k = Math.min(3, to / Math.max(8, m)); return pick(...q.map((v) => (m + (v - m) * 1.35) * k)) * 2; };
      const deep = c[0] ?? c[1] ?? light, a = c[2] && c[3] ? c[2].map((v, i) => (v + c[3][i]) / 2) : light;
      rows.paper.push(strong(deep, lum(...deep) * 0.5)); rows.a.push(strong(a, top)); rows.b.push(strong(c[1] ?? c[2] ?? light, top * 0.72));
    }
    return halves(t, rows, w, h);
  };
}
// Four colours for the whole picture, found by k-means (Stuart Lloyd, 1957) and carried from picture to picture. The
// console has to make them from a paper and two inks, so what is shown is the nearest set that adds up
export function fourColours({ from: [W, H], to: [w, h], detail = 0, round = false }) {
  const calm = still(round), n = w * h, R = h / 2; let mid = null, kept = null;
  const far = (a, b) => (a[0] - b[0]) ** 2 * 0.3 + (a[1] - b[1]) ** 2 * 0.59 + (a[2] - b[2]) ** 2 * 0.11;
  const closest = (p, m) => { let b = 0, d = Infinity; for (let j = 0; j < 4; j++) { const e = far(p, m[j]); if (e < d) { d = e; b = j; } } return [b, d]; };
  const settle = (px, m, times) => { let err = 0, much; for (let k = 0; k < times; k++) { const s = m.map(() => [0, 0, 0, 0]); err = 0; for (const p of px) { const [b, d] = closest(p, m); err += d; s[b][3]++; for (let c = 0; c < 3; c++) s[b][c] += p[c]; } m = m.map((q, j) => (s[j][3] ? s[j].slice(0, 3).map((v) => v / s[j][3]) : q)); much = s.map((q) => q[3] / px.length); } return { m, err, much }; };
  // Paper, inks and which colour each tone stands for. Seen at half light, as any dot here is
  const fit = (m, much) => {
    const order = [0, 1, 2, 3].sort((a, b) => lum(...m[a]) - lum(...m[b])), want = m.map((q) => { const a = lum(...q); return q.map((v) => Math.sqrt(LIN(cap(a + (v - a) * 1.4)) * 0.5)); }), base = near(m[order[0]].map((v) => LIN(v) * 0.5)) >> 1, P = GLOW[base], rest = order.slice(1);
    const cost = (g, j) => (0.15 + much[j]) * g.reduce((s, v, c) => s + (Math.sqrt(v) - want[j][c]) ** 2 * [0.3, 0.59, 0.11][c], 0), one = GLOW.map((g) => rest.map((j) => cost(g.map((v, c) => (3 * P[c] + v) / 4), j)));
    let best = { off: Infinity };
    for (let a = 0; a < 128; a++) for (let b = 0; b < 128; b++) for (let x = 0; x < 3; x++) { const y = (x + 1) % 3, z = 3 - x - y, off = one[a][x] + one[b][y]; if (off >= best.off) continue; const all = off + cost(P.map((v, c) => (2 * v + GLOW[a][c] + GLOW[b][c]) / 4), rest[z]); if (all < best.off) best = { off: all, paper: base * 2, a: a * 2, b: b * 2, x, y, z, order }; }
    return best;
  };
  return (f) => {
    const s = shrink(calm(f), W, H, w, h), soft = s.slice(0, 3).map((c) => blur(c, w, h, 1)), px = []; for (let i = 0; i < n; i += 5) px.push([soft[0][i], soft[1][i], soft[2][i]]);
    const first = [px[0]]; while (first.length < 4) { let far0 = -1, at = px[0]; for (const p of px) { const d = Math.min(...first.map((q) => far(p, q))); if (d > far0) { far0 = d; at = p; } } first.push(at); }
    const fresh = settle(px, first, 7), old = mid && settle(px, mid, 2), cut = !old || fresh.err < old.err * 0.6; mid = cut ? fresh.m : mid.map((q, j) => q.map((v, c) => v + (old.m[j][c] - v) * 0.4));
    // The colours change only at a cut, or when what is on show has drifted
    if (cut || !kept || mid.some((q, j) => far(q, kept.for[j]) > 90)) kept = { ...fit(mid, (cut ? fresh : old).much), for: mid };
    const { order, x, y, z } = kept, rest = order.slice(1), stands = []; stands[order[0]] = 0; stands[rest[x]] = 2; stands[rest[y]] = 1; stands[rest[z]] = 3;
    const t = new Uint8Array(n), sharp = 0.5 + detail * 0.25; for (let i = 0; i < n; i++) t[i] = stands[closest([0, 1, 2].map((c) => soft[c][i] + (s[c][i] - soft[c][i]) * (0.6 + sharp)), mid)[0]];
    return halves(t, { paper: Array(R).fill(kept.paper), a: Array(R).fill(kept.a), b: Array(R).fill(kept.b) }, w, h);
  };
}
