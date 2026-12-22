// A clip's own sound, made ready for the console: the rumble taken out, the treble lifted so that
// words stay clear, then 7,850 samples a second. toLevels() in sound.js does the rest.
// What ffmpeg does for Duck and Cover (tools/film.mjs), in plain JavaScript for the web page.

// Two standard filters, from Robert Bristow-Johnson's Audio EQ Cookbook
function filter(wave, [b0, b1, b2, a0, a1, a2]) {
  const out = new Float32Array(wave.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < wave.length; i++) { const x = wave[i], y = (b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0; x2 = x1; x1 = x; y2 = y1; y1 = y; out[i] = y; }
  return out;
}
export function highpass(wave, rate, hz) { const w = (2 * Math.PI * hz) / rate, c = Math.cos(w), al = Math.sin(w) * Math.SQRT1_2; return filter(wave, [(1 + c) / 2, -1 - c, (1 + c) / 2, 1 + al, -2 * c, 1 - al]); }
export function treble(wave, rate, hz, db) {
  const A = 10 ** (db / 40), w = (2 * Math.PI * hz) / rate, c = Math.cos(w), q = 2 * Math.sqrt(A) * Math.sin(w) * Math.SQRT1_2;
  return filter(wave, [A * (A + 1 + (A - 1) * c + q), -2 * A * (A - 1 + (A + 1) * c), A * (A + 1 + (A - 1) * c - q), A + 1 - (A - 1) * c + q, 2 * (A - 1 - (A + 1) * c), A + 1 - (A - 1) * c - q]);
}
// Fewer samples a second. Everything too high for the new rate is taken out first, or it would whistle
export function resample(wave, from, to, length) {
  const out = new Float32Array(length), step = from / to, cut = Math.min(1, to / from) * 0.92, half = 24 / cut;
  for (let k = 0; k < length; k++) {
    const at = k * step, a = Math.max(0, Math.ceil(at - half)), b = Math.min(wave.length - 1, Math.floor(at + half)); let s = 0;
    for (let i = a; i <= b; i++) { const d = i - at, x = Math.PI * d * cut; s += wave[i] * (d ? Math.sin(x) / x : 1) * (0.5 + 0.5 * Math.cos((Math.PI * d) / half)); }
    out[k] = s * cut;
  }
  return out;
}
export const clipSound = (wave, rate, to, length) => resample(treble(highpass(wave, rate, 150), rate, 2200, 6), rate, to, length);
