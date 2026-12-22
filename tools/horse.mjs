// Muybridge's galloping horse, eleven pictures, as a cartridge: build/horse.bin
// The cutting out and the colours are the ones worked out in ../2600-goggles/tools/make-horse.mjs.
// Needs ../picture-cart beside this folder, and ImageMagick.
import { execFileSync as run } from 'node:child_process';
import fs from 'node:fs';
import { convert } from '../../picture-cart/src/core/convert.js';
import { screen } from '../../picture-cart/src/core/cart.js';
import { buildFilm } from '../src/film.js';

// Rider's cap (x) and ground (y), measured on the plate shrunk to 1400 wide
const CAPS = [[224, 563, 906, 1243], [229, 565, 905, 1236], [224, 562, 897]], GROUND = [222, 444, 662];
const SCALE = 5694 / 1400, W = 274, H = 192, n = (v) => Math.round(v * SCALE);
// The sky and ground, a colour for each band of lines, top to bottom, as 2600 colour numbers.
// The photographs are grey: these colours are ours.
const SKY = [66, 68, 70, 54, 56, 40, 42, 26, 28, 30], GRASS = [218, 216, 214, 212], HORIZON = 150;
const band = (list, y, from, to) => list[Math.min(list.length - 1, Math.floor(((y - from) * list.length) / (to - from)))];

// Each line keeps its shape and gets black for the dark dots and one band colour for the rest.
// The colours are the same in every picture, so nothing but the horse and the grass moves.
function paint(pic) {
  const bright = (c) => c & 14;
  for (let y = 0; y < 192; y++) {
    const flip = bright(pic.ink[y]) > bright(pic.paper[y]), dark = Math.min(bright(pic.ink[y]), bright(pic.paper[y])) < 7;
    for (let x = 0; x < pic.wide; x++) { const i = y * pic.wide + x; pic.bits[i] = dark && (flip ? !pic.bits[i] : pic.bits[i]) ? 1 : 0; }
    pic.ink[y] = 0; pic.paper[y] = y < HORIZON ? band(SKY, y, 0, HORIZON) : band(GRASS, y, HORIZON, 192);
  }
  return pic;
}

// Marks on the old plate: small flat groups of dark dots high in the sky or along the bottom edge.
// They are in one picture and not the next, so they would flash. The legs are left alone.
function clean(pic) {
  const { wide, bits } = pic, seen = new Uint8Array(bits.length);
  for (let i = 0; i < bits.length; i++) {
    if (!bits[i] || seen[i]) continue;
    const group = [i]; seen[i] = 1;
    for (const at of group) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = (at % wide) + dx, y = Math.floor(at / wide) + dy, to = y * wide + x;
      if (x >= 0 && x < wide && y >= 0 && y < 192 && bits[to] && !seen[to]) { seen[to] = 1; group.push(to); }
    }
    const rows = group.map((at) => Math.floor(at / wide)), first = Math.min(...rows), last = Math.max(...rows);
    // Five lines at most: in one picture the rider's head is a small group of its own, and taller
    if (group.length < 40 && last - first < 5 && (last < 110 || first > 184)) for (const at of group) bits[at] = 0;
  }
  return pic;
}

export const HOLD = 5;                                      // TV frames for each picture: 12 pictures a second
export function horse() {
  return CAPS.flatMap((row, r) => row.map((cap) => {
    const data = run('magick', ['films/horse-in-motion.jpg', '-crop', `${n(W)}x${n(H)}+${n(cap - 161)}+${n(GROUND[r] - 175)}`, '+repage', '-resize', '548x384!', '-depth', '8', 'rgba:-'], { maxBuffer: 1 << 26 });
    return clean(paint(convert({ width: 548, height: 384, data }, { kind: 'full', colours: 0, dither: 'none', sharpen: 0, shape: 'stretch' })));
  }));
}

if (import.meta.filename === process.argv[1]) {
  const pics = horse(), rom = buildFilm(pics, { hold: HOLD });
  fs.mkdirSync('build', { recursive: true });
  fs.writeFileSync('build/horse.bin', rom);
  // Every picture in a row, to look at
  const strip = Buffer.alloc(160 * pics.length * 192 * 4);
  pics.forEach((p, k) => { const s = Buffer.from(screen(p)); for (let y = 0; y < 192; y++) s.copy(strip, (y * pics.length + k) * 640, y * 640, (y + 1) * 640); });
  run('magick', ['-size', `${160 * pics.length}x192`, '-depth', '8', 'rgba:-', 'build/horse.png'], { input: strip });
  console.log(`build/horse.bin: ${pics.length} pictures, ${rom.length / 1024}K`);
}
