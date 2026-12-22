// The pianist in the corner of the picture house. Plays a tune, with a bass and chords worked out
// from the chord names, so that it lasts exactly as long as the film and can go round for ever.
//
// tune: { time, melody, chords } in the notation of Two Voices (../two-voices/songs/christmas.txt):
//   melody  D5q = the D in octave 5, a quarter note; w h q e s, "." half as long again, R a rest,
//           ~ holds the note before. Bars end with |
//   chords  one a bar, or several, with :beats after each if they are not equal
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, LONG = { w: 4, h: 2, q: 1, e: 0.5, s: 0.25 };
const semi = (name) => STEP[name[0]] + (name[1] === '#' ? 1 : name[1] === 'b' ? -1 : 0), hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

export function notes({ time, melody, chords }) {
  const [top, under] = time.split('/').map(Number), bar = (top * 4) / under, out = []; let last = null;
  melody.split('|').forEach((b, n) => {
    let at = n * bar;
    for (const token of b.trim().split(/\s+/).filter(Boolean)) for (const part of token.split(/(?=~)/)) {
      const m = part.match(/^(R|~|[A-G][#b]?\d)([whqes])(\.?)$/); if (!m) throw new Error('not a note: ' + part);
      const long = LONG[m[2]] * (m[3] ? 1.5 : 1);
      if (m[1] === '~') { if (last) last.long += long; }
      else if (m[1] === 'R') last = null;
      else out.push((last = { at, long, midi: 12 * (Number(m[1].at(-1)) + 1) + semi(m[1]), loud: 1 }));
      at += long;
    }
    if (at > (n + 1) * bar + 1e-6) throw new Error(`bar ${n + 1} is too long`);
  });
  const beat = under === 8 ? 1.5 : 1;                         // where the left hand comes down
  chords.split('|').forEach((b, n) => {
    const names = b.trim().split(/\s+/), given = names.map((c) => Number(c.split(':')[1]) * (4 / under)); let at = n * bar;
    names.forEach((c, k) => {
      const long = given[k] || bar / names.length, name = c.split(':')[0];
      if (name !== '-') {
        const root = 36 + ((semi(name) + 8) % 12) + 4, third = /^[A-G][#b]?m/.test(name) ? 3 : 4;
        out.push({ at, long: beat, midi: root, loud: 0.75 });
        for (let t = under === 8 ? 1 : beat; t < long - 0.01; t += beat) for (const up of [12, 12 + third, 19]) out.push({ at: at + t, long: beat * 0.45, midi: root + up, loud: 0.2 });
      }
      at += long;
    });
  });
  return { notes: out, beats: melody.split('|').length * bar };
}

// length: samples in the film. Returns the sound, -1 to 1 or a little over.
export function play(tune, length, rate) {
  const { notes: list, beats } = notes(tune), wave = new Float32Array(length), each = length / beats;
  for (const { at, long, midi, loud } of list) {
    const f = hz(midi), start = Math.round(at * each), hold = long * each * 0.92, end = Math.min(length, Math.round(hold + rate * 0.12));
    for (let i = 0; i < end; i++) {
      const t = i / rate; let v = 0;
      // Strings that are not quite together, as in a piano nobody has tuned for years
      for (let k = 1; k <= 6 && k * f < rate * 0.45; k++) v += ((Math.sin(2 * Math.PI * f * k * 1.0015 * t) + Math.sin(2 * Math.PI * f * k * 0.9985 * t)) / (2 * k ** 1.15)) * Math.exp(-t * (1.6 + k * 0.9 + midi / 60));
      wave[(start + i) % length] += v * loud * Math.min(1, i / 12) * (i > hold ? Math.exp(-(i - hold) / (rate * 0.03)) : 1);
    }
  }
  return wave;
}

// Adds a gunshot at each of these moments, in seconds
export function bangs(wave, rate, moments) {
  let seed = 11, low = 0; const peak = wave.reduce((a, v) => Math.max(a, Math.abs(v)), 0.1);
  for (const m of moments) for (let i = 0; i < rate * 0.7; i++) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff; const t = i / rate, n = seed / 0x3fffffff - 1; low += (n - low) * (0.75 * Math.exp(-t * 9) + 0.08);
    const k = (Math.round(m * rate) + i) % wave.length; wave[k] = wave[k] * Math.min(1, t * 1.4) + low * peak * 2.2 * Math.exp(-t * 6);
  }
  return wave;
}
