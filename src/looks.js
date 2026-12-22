// The looks the web page offers for a clip, and how each sets itself up from a few of the clip's
// frames. setUp() is for the first four: { prepare: for prepare.js, look: for steady.js }. The
// others are in cells.js. maker() gives any of them as a function from frame to picture.
import { greyOf, preparer, WORK } from './prepare.js';
import { steadier } from './steady.js';
import { cells, edges, twoTone } from './cells.js';
import { MINI, WIDE } from './film.js';

export const LOOKS = [
  { id: 'bold', name: 'Bold', about: 'Two colours, big shapes' },
  { id: 'lines', name: 'Lines', about: 'Only the outlines' },
  { id: 'shaded', name: 'Shaded', about: 'One colour, with dots for the tones between' },
  { id: 'colour', name: 'Colour', about: 'The clip’s own colours' },
  { id: 'edges', name: 'Edges', about: 'Fine outlines, best for drawings' },
  { id: 'two-tone', name: 'Two-tone', about: 'The clip’s own light and dark colour on each line' },
  { id: 'mini', name: 'Mini MovieCart', about: 'A colour for every 8 dots. Dark, and it flickers' },
];
// Colours to choose from: [name, paper, ink], the console's own numbers
export const INKS = [['Green on black', 0, 204], ['Yellow on black', 0, 30], ['White on black', 0, 14], ['Orange on black', 0, 42], ['Blue on black', 0, 156], ['Yellow on blue', 130, 30], ['Black on cream', 254, 240]];

const at = (sorted, part) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * part))];
// The cut between dark and light that best makes two groups (Nobuyuki Otsu's method, 1979), 0 to 255
export function parting(greys) {
  const h = new Float64Array(256); let n = 0, sum = 0; for (const g of greys) for (const v of g) { const k = Math.max(0, Math.min(255, Math.round(v))); h[k]++; n++; sum += k; }
  let w = 0, s = 0, best = -1, from = 0, to = 0; for (let k = 0; k < 256; k++) { w += h[k]; s += k * h[k]; if (!w || w === n) continue; const d = (s / w - (sum - s) / (n - w)) ** 2 * w * (n - w); if (d > best * 1.000001) { best = d; from = to = k; } else if (d >= best * 0.999999) to = k; }
  return (from + to) / 2;
}
const L = (v) => Math.cbrt(v <= 10 ? v / 3295 : ((v / 255 + 0.055) / 1.055) ** 2.4);   // how light steady.js will find a grey

// samples: a few frames of the clip, 192 x 232. detail: -2 to 2, how much of the clip to keep.
// ink: one of INKS. round: true to turn light and dark round from what is chosen here
export function setUp(id, samples, { detail = 0, ink = INKS[0], round = false } = {}) {
  const [, paper, dot] = ink, two = { ink: 0, paper: 0, sky: [paper], dots: [dot] };
  if (id === 'bold') {
    const prepare = { clean: true, even: 40, part: 0.6, gain: 1.6 }, greys = samples.map((f) => greyOf(preparer(prepare)(f))), cut = parting(greys);
    const lit = greys.reduce((s, g) => s + g.reduce((t, v) => t + (v > cut), 0) / g.length, 0) / greys.length, negate = (lit > 0.5) !== round;
    return { prepare: { ...prepare, negate }, look: { ...two, black: 0, white: 1, sharpen: 0.3 + detail * 0.15, cut: L((negate ? 255 - cut : cut) - detail * 12) } };
  }
  if (id === 'lines') {
    // Dark lines on light, or light on dark? Whichever stand out more from what is around them
    const greys = samples.map((f) => greyOf(preparer({ grey: true, even: 6, gain: 1 })(f))); let up = 0, down = 0; for (const g of greys) for (const v of g) { const d = v - 128; if (d > 0) up += d ** 3; else down -= d ** 3; }
    const off = greys.flatMap((g) => Array.from(g, (v) => Math.abs(v - 128))).sort((a, b) => a - b), gain = Math.max(1, Math.min(12, 60 / Math.max(4, at(off, 0.95))));
    return { prepare: { clean: true, even: 6, gain, thin: true, negate: (down > up) !== round }, look: { ...two, black: 0, white: 1, sharpen: 0.2, cut: L(165 - detail * 12) } };
  }
  const all = samples.flatMap((f) => { const g = greyOf(f), o = []; for (let i = 0; i < g.length; i += 7) o.push(L(g[i])); return o; }).sort((a, b) => a - b), black = at(all, 0.03), white = Math.max(black + 0.2, at(all, 0.985));
  const tones = { black, white, sharpen: 0.6 + detail * 0.25, shade: 0.7 };
  if (id === 'shaded') return { prepare: { grey: true, clean: true, negate: round }, look: { ...tones, ...(round ? { black: 1 - white + 0.05, white: 1.02 - black } : {}), ink: dot >> 4, paper: dot >> 4, sky: [paper] } };
  // A black and white clip has a faint tint that would be made strong, so it gets greys
  let strong = 0, n = 0; for (const f of samples) for (let i = 0; i < f.length; i += 21) { strong += Math.max(f[i], f[i + 1], f[i + 2]) - Math.min(f[i], f[i + 1], f[i + 2]); n++; }
  return { prepare: { clean: true, negate: round }, look: { ...tones, ...(strong / n < 12 ? { ink: 0, paper: 0 } : { colour: 1.5 }) } };
}

// frame of 192 x 232 pixels of RGB in, picture out, for buildWideFilm() or, for mini, buildMiniFilm().
// rows: true for buildLinesFilm()
export function maker(id, samples, { rows = false, ...how } = {}) {
  const size = { from: [WORK.wide, WORK.lines], to: [WIDE.wide, WIDE.lines] }, [, paper, ink] = how.ink ?? INKS[0];
  if (id === 'edges') return edges({ ...size, ...how, rows, paper, ink });
  if (id === 'two-tone') return twoTone({ ...size, ...how, rows });
  if (id === 'mini') return cells({ ...size, ...how, to: [MINI.wide, MINI.rows] });
  const s = setUp(id, samples, how), first = preparer(s.prepare), next = steadier({ ...s.look, rows }); return (f) => next(first(f));
}
