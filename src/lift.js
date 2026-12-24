// Picture House uses this for its reels, and the page for your own clip uses it too.
//
// Lifts the shadows of dark scenes before a film is converted. More contrast does not help there: a night
// scene nearly always has a lamp or a face in it, so its light already runs from black to white. What
// is dark is most of the picture, so what we measure is the middle light of a frame (half of it is
// darker), and what we change is the shadows, with a gamma curve that leaves the bright parts alone.
//
// A scene is measured as a whole, and evened out over some seconds, or the picture would pump. A lifted
// night stays darker than day. A film can say "lift": false, for a dark that is meant, as behind the outlaw.
const lum = (f, i) => f[i] * 0.299 + f[i + 1] * 0.587 + f[i + 2] * 0.114, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const LIFTED = 1;      // add one after any change here, and dropped films are made again with it
export const SMALL = [48, 34], DARK = 48, NIGHT = 14;      // a middle light under DARK is a dark scene; at NIGHT or less it gets the whole lift
// How strong for each look: 1 less this is the gamma at its strongest. Dots on black turn to speckle sooner than flat colours do
export const STRENGTH = { bold: 0.42, blocks: 0.4, 'two-tone': 0.42, edges: 0.5, shaded: 0.28, 'four-tone': 0.42, 'four-own': 0.42, 'four-colours': 0.42, 'colour-cells': 0.28, 'fine-cells': 0.28, cells: 0.28, movie: 0.28, 'movie-four': 0.28 };   // the last three are what the page calls them

// Small RGB frames of the whole film in, and for each: how dark its scene is, 0 to 1, and the scene's bright end.
const [SW, SH] = SMALL, SN = SW * SH;
function light(f) { const n = SN, bars = new Float32Array(32), l = new Float32Array(n); let vivid = 0; for (let i = 0; i < n; i++) { l[i] = lum(f, i * 3); bars[Math.min(31, l[i] >> 3)] += 1 / n; vivid += Math.max(f[i * 3], f[i * 3 + 1], f[i * 3 + 2]) - Math.min(f[i * 3], f[i * 3 + 1], f[i * 3 + 2]); } l.sort(); return { bars, middle: l[n >> 1], high: l[Math.floor(n * 0.985)], vivid: vivid / n }; }
// A cut: the spread of light changes at once
const isCut = (a, b) => b.bars.reduce((d, v, k) => d + Math.abs(v - a.bars[k]), 0) > 0.7;
const over = (near) => { const mean = (k) => near.reduce((s, q) => s + q[k], 0) / near.length; return { dark: clamp((DARK - mean('middle')) / (DARK - NIGHT), 0, 1), high: mean('high') }; };
// A black and white film can carry a trace of colour, which a lift would show
const greyish = (seen) => seen.map((s) => s.vivid).sort((a, b) => a - b)[Math.floor(seen.length * 0.9)] < 7;
export function measure(small, rate) {
  const seen = small.map(light), cuts = [0]; seen.forEach((s, i) => { if (i && isCut(seen[i - 1], s)) cuts.push(i); }); cuts.push(seen.length);
  const out = [], reach = Math.round(rate * 2.5);
  for (let c = 0; c + 1 < cuts.length; c++) { const part = seen.slice(cuts[c], cuts[c + 1]);
    for (let i = 0; i < part.length; i++) { out.push(over(part.slice(Math.max(0, i - reach), i + reach + 1))); } }
  return { frames: out, grey: greyish(seen), cuts: cuts.length - 2 };
}
// One frame, w x h, with `each` bytes to a pixel (3 or 4). Returns the same frame if the scene is not dark
export function lift(f, w, h, each, { dark, high }, grey, strength) {
  if (dark < 0.02) return f; const n = w * h, l = new Float32Array(n), soft = new Float32Array(n), mid = new Float32Array(n), out = Uint8Array.from(f), gamma = 1 - dark * strength, top = clamp(high, 60, 255), reach = clamp(170 / top, 1, 1 + 0.5 * dark);
  for (let i = 0; i < n; i++) l[i] = lum(f, i * each);
  // Grain is lifted too, so in the shadows a pixel is mostly the average of its neighbours
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let k = -2; k <= 2; k++) s += l[y * w + clamp(x + k, 0, w - 1)]; mid[y * w + x] = s / 5; }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0; for (let k = -2; k <= 2; k++) s += mid[clamp(y + k, 0, h - 1) * w + x]; soft[y * w + x] = s / 5; }
  for (let i = 0; i < n; i++) {
    const shade = clamp(1 - l[i] / 70, 0, 1) * dark * 0.7, v = l[i] + (soft[i] - l[i]) * shade, to = v >= top ? v : Math.pow(Math.max(0, v - 2) / (top - 2), gamma) * top * reach, k = to / Math.max(1, l[i]);   // the lowest two steps are black, not detail
    for (let c = 0; c < 3; c++) out[i * each + c] = clamp(grey ? to : f[i * each + c] * Math.min(k, 6), 0, 255);
  }
  return out;
}

// A frame of w x h made small, to measure. box: the part of it with film in, [left, top, right, bottom] from 0 to 1, as black borders are not a dark scene
export function shrunk(f, w, h, each = 3, [l, t, r, b] = [0, 0, 1, 1]) {
  const to = new Uint8Array(SN * 3), at = (k, n, a, z, size) => clamp(Math.floor((a + ((z - a) * k) / n) * size), 0, size - 1);
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) { const x0 = at(x, SW, l, r, w), x1 = Math.max(x0 + 1, at(x + 1, SW, l, r, w)), y0 = at(y, SH, t, b, h), y1 = Math.max(y0 + 1, at(y + 1, SH, t, b, h)); for (let c = 0; c < 3; c++) { let s = 0; for (let v = y0; v < y1; v++) for (let u = x0; u < x1; u++) s += f[(v * w + u) * each + c]; to[(y * SW + x) * 3 + c] = s / (x1 - x0) / (y1 - y0); } }
  return to;
}
// For frames that come one at a time: it holds each until it has seen two and a half seconds more, and gives what
// measure() and lift() give for the whole film. push(frame) and end() return the frames that are ready
export function lifting(w, h, rate, strength, { grey = false, box } = {}) {
  const reach = Math.round(rate * 2.5), held = [], past = []; let last = null;       // past: the light of frames already given back
  const ready = (all) => {
    const out = [];
    while (held.length && (all || held.length > reach || held.findIndex((q, i) => i && q.cut) > 0)) {
      if (held[0].cut) past.length = 0; const cut = held.findIndex((q, i) => i && q.cut), ahead = held.slice(0, Math.min(reach + 1, cut > 0 ? cut : Infinity)), { f, seen } = held.shift();
      out.push(lift(f, w, h, 3, over([...past, ...ahead.map((q) => q.seen)]), grey, strength)); past.push(seen); if (past.length > reach) past.shift();
    }
    return out;
  };
  return { push(f) { const seen = light(shrunk(f, w, h, 3, box)); held.push({ f, seen, cut: !!last && isCut(last, seen) }); last = seen; return ready(false); }, end: () => ready(true) };
}
// Single moments, each taken as a scene of its own: for the small pictures of a look
export function liftEach(frames, w, h, strength, box) { const seen = frames.map((f) => light(shrunk(f, w, h, 3, box))), grey = greyish(seen); return { grey, frames: frames.map((f, i) => lift(f, w, h, 3, over([seen[i]]), grey, strength)) }; }
