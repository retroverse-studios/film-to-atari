// Shows a MovieCart file, read back from its own bytes. The emulator on these pages does not know them,
// so this is a drawing: each picture is its two fields together, as bright as they look in turn.
import { MOVIE, readField } from '../src/moviecart.js';
import { seen } from '../src/steady.js';

export function dots(canvas, w, h, colour) { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } const to = canvas.getContext('2d'), d = to.createImageData(w, h); for (let i = 0; i < w * h; i++) { const [r, g, b] = colour(i % w, (i / w) | 0); d.data.set([r, g, b, 255], i * 4); } to.putImageData(d, 0, 0); }
// file: its fields, one after another. levels: all of its sound. volume(): how loud, now.
// lines: how many to show, from the middle of the 192
export function theatre(canvas, file, levels, volume, lines = MOVIE.lines) {
  const box = new AudioContext(), gain = box.createGain(), long = levels.length / MOVIE.rate, top = (MOVIE.lines - lines) >> 1; let from = 0, began = 0, on = true, last = -1, source = null; gain.connect(box.destination);
  const buffer = box.createBuffer(1, levels.length, MOVIE.rate), wave = buffer.getChannelData(0); for (let i = 0; i < wave.length; i++) wave[i] = levels[i] / 7.5 - 1;
  const at = () => (from + (on ? box.currentTime - began : 0)) % long;
  const start = () => { source = box.createBufferSource(); source.buffer = buffer; source.loop = true; source.connect(gain); source.start(0, from); began = box.currentTime; };
  const loud = () => { gain.gain.value = volume(); };
  const step = () => { const k = Math.min(file.length / 2 - 1, Math.floor(at() * MOVIE.fields / 2)); if (k !== last) { last = k; const [a, b] = [0, 1].map((f) => readField(file[k * 2 + f]).dots); dots(canvas, MOVIE.wide, lines, (x, y) => { const i = (y + top) * MOVIE.wide + x; return seen(0, a[i] || b[i]); }); } loop = requestAnimationFrame(step); };
  let loop = 0; box.resume(); loud(); start(); step();
  return { at, loud, resize() {}, async pause() { from = at(); on = false; source.stop(); }, async resume() { on = true; start(); }, stop() { cancelAnimationFrame(loop); box.close(); } };
}
