// Turns ordinary sound into what the console can play: 16 levels, one every two TV lines.
// `wave` holds numbers from -1 to 1 at RATE samples a second.
export function toLevels(wave) {
  // Quiet and loud parts are brought closer together, since 16 levels leave little room for quiet
  let loud = 0; const near = new Float32Array(wave.length), fall = Math.exp(-1 / 1200);
  for (let i = 0; i < wave.length; i++) { loud = Math.max(Math.abs(wave[i]), loud * fall); near[i] = loud; }
  const peak = near.reduce((a, b) => Math.max(a, b), 0) || 1, out = new Uint8Array(wave.length); let owed = 0;
  for (let i = 0; i < wave.length; i++) {
    const level = near[i] / peak, v = level > 0.01 ? (wave[i] / peak) * level ** -0.45 : 0;
    // What rounding got wrong is taken off the next sample, which turns the error into a faint hiss
    const want = 7.5 + v * 7.5 - owed * 0.6, got = Math.max(0, Math.min(15, Math.round(want)));
    owed = Math.max(-1, Math.min(1, got - want)); out[i] = got;
  }
  return out;
}

// One stride of a gallop, `length` samples long: four hooves, then the moment with none down.
// at: when each lands, as a part of the stride.
export function gallop(length, rate, at) {
  const wave = new Float32Array(length); let seed = 7;
  const noise = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x3fffffff - 1; };
  at.forEach((when, k) => {
    let soft = 0; const start = Math.round(when * length), low = [92, 104, 84, 110][k % 4], hard = [0.8, 0.9, 0.85, 1][k % 4];
    for (let i = 0; i < rate * 0.16; i++) {
      const t = i / rate, n = noise(); soft += (n - soft) * 0.35;                       // earth: a low knock with grit on top
      wave[(start + i) % length] += hard * (Math.sin(2 * Math.PI * (low * t + 1.6 * (1 - Math.exp(-t * 60)))) * Math.exp(-t * 28) + soft * 0.9 * Math.exp(-t * 55));
    }
  });
  return wave;
}
