// Builds the parts of site/ that are made: the page's script, the emulator's worker, the licences
// of the packages in them, the cartridge and its pictures. The emulator and esbuild come from
// Picture Cart's packages. Run `make page`.
import { execFileSync as run } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { PROGRAMME } from '../page/programme.mjs';
import os from 'node:os';
import { FILMS, HOLD, movieFrame, MP4, original, reel } from './film.mjs';
import { HOLD as STRIDE, plate } from './horse.mjs';
import { seen } from '../src/steady.js';
import { MOVIE, readField } from '../src/moviecart.js';

// The programme, with how big each cartridge is
fs.mkdirSync('site/carts', { recursive: true }); fs.mkdirSync('site/film', { recursive: true });
const SECOND = 3579545 / 3 / 76 / 262;                    // TV frames
const list = []; for (const p of PROGRAMME) {
  const f = FILMS.find((q) => q.id === p.id), versions = (p.versions ?? [{ id: p.id, about: p.about }]).map((v) => { const file = v.id + (v.movie ? '.mvc' : '.bin'); fs.copyFileSync('build/' + file, 'site/carts/' + file); return { ...v, kb: fs.statSync('build/' + file).size / 1024 }; });
  const sharp = p.id !== 'horse', [w, h] = sharp ? [96, 116] : [40, 192], each = w * h * 3, n = { horse: 6, dance: 40, moon: 215, train: 17, fantasmagorie: 98, gertie: 38, duck: 60, bunny: 30 }[p.id], still = n * each;
  run('magick', ['-size', `${w}x${h}`, '-depth', '8', 'rgb:-', '-filter', 'point', '-resize', '384x264!', '-strip', `site/img/${p.id}.png`], { input: fs.readFileSync(`build/${sharp ? p.id : 'horse-gallop'}.rgb`).subarray(still, still + each) });
  if (f) for (const { id } of versions.slice(2).filter((v) => !v.movie)) run('magick', ['-size', `${w}x${h}`, '-depth', '8', 'rgb:-', '-filter', 'point', '-resize', '384x264!', '-strip', `site/img/${id}.png`], { input: fs.readFileSync(`build/${id}.rgb`).subarray(still, still + each) });
  for (const { id } of versions.filter((v) => v.movie)) {     // the same moment, at 30 pictures a second: its two fields together, 96 lines of the 192
    const all = fs.readFileSync(`site/carts/${id}.mvc`), at = n * 4 * MOVIE.field, [a, b] = [0, 1].map((k) => readField(all.subarray(at + k * MOVIE.field, at + (k + 1) * MOVIE.field)).dots);
    run('magick', ['-size', '80x96', '-depth', '8', 'rgb:-', '-filter', 'point', '-resize', '384x264!', '-strip', `site/img/${id}.png`], { input: Buffer.from(Array.from({ length: 80 * 96 }, (_, i) => seen(0, a[i + 80 * 48] || b[i + 80 * 48])).flat()) });
  }
  if (p.id === 'bunny') {                                  // two more for compare.html
    run('magick', ['-size', `${w}x${h}`, '-depth', '8', 'rgb:-', '-filter', 'point', '-resize', '384x464!', '-resize', '384x264!', '-strip', 'site/img/bunny-steady.png'], { input: fs.readFileSync('build/bunny-steady.rgb').subarray(still, still + each) });
    const m = await movieFrame(f, n); run('magick', ['-size', '80x192', '-depth', '8', 'rgb:-', '-filter', 'point', '-resize', '320x384!', '-filter', 'box', '-resize', '283x384!', '-strip', 'site/img/bunny-moviecart-tall.png'], { input: Buffer.from(Array.from(m.bits, (b, i) => seen(0, b ? m.ink[Math.floor(i / 80) * 10 + ((i % 80) >> 3)] : 0)).flat()) });
  }
  if (!f) {
    plate(n, 'site/img/horse-film.jpg');
    if (!fs.existsSync('site/film/horse.mp4')) {             // the eleven photographs, eleven times over
      const at = fs.mkdtempSync(path.join(os.tmpdir(), 'horse-')); for (let i = 0; i < 121; i++) if (i < 11) plate(i, `${at}/${String(i).padStart(3, '0')}.jpg`); else fs.copyFileSync(`${at}/${String(i % 11).padStart(3, '0')}.jpg`, `${at}/${String(i).padStart(3, '0')}.jpg`);
      run('ffmpeg', ['-v', 'error', '-y', '-framerate', String(SECOND / STRIDE), '-i', `${at}/%03d.jpg`, ...MP4, 'site/film/horse.mp4']); fs.rmSync(at, { recursive: true });
    }
  } else if (!fs.existsSync(`site/film/${p.id}.mp4`)) await reel(f, `site/film/${p.id}.mp4`);   // delete one to make it again
  if (f) await original(f, n, `site/img/${p.id}-film.jpg`);
  const long = f ? fs.statSync(`build/${p.id}.rgb`).size / each * HOLD / SECOND : 121 * STRIDE / SECOND;   // seconds, for the film beside it
  list.push({ ...p, about: undefined, long: Number(long.toFixed(3)), versions, sharp, tune: f?.tune && `${f.tune.name}, ${f.tune.by}` });
}
fs.writeFileSync('page/programme.json', JSON.stringify(list, null, 1) + '\n');

const cart = path.resolve('../picture-cart'), used = new Set(), empty = cart + '/src/empty.js';
// The emulator's afterglow keeps the brighter of two frames. For a film that shows half its columns
// at a time that leaves stripes, so here it gives the average of this frame and the last, in light.
const swap = (text, pairs) => pairs.reduce((s, [a, b]) => { if (!s.includes(a)) throw new Error('6502.ts has changed: ' + a); return s.replace(a, () => b); }, text);
const average = { name: 'average', setup(b) {
  b.onLoad({ filter: /driver\/video\/shader\.js$/ }, ({ path: p }) => ({ contents: swap(fs.readFileSync(p, 'utf8'), [[/float decayed = previous[\s\S]*?return max\(new, decayed\);/.exec(fs.readFileSync(p, 'utf8'))?.[0] ?? 'float decayed', 'return pow(mix(pow(new, 2.2), pow(previous, 2.2), u_PhosphorLevel), 1.0 / 2.2);']]) }));
  b.onLoad({ filter: /PhosphorProcessor\.js$/ }, ({ path: p }) => ({ contents: swap(fs.readFileSync(p, 'utf8'), [
    ['gl.bindTexture(gl.TEXTURE_2D, this._texture0);', 'gl.bindTexture(gl.TEXTURE_2D, this._last);'],
    ['const t = this._texture1;', 'gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0); gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 0, 0, this._width, this._height, 0); const t = this._texture1;'],
    ['if (this._texture1)\n            gl.deleteTexture(this._texture1);\n        this._texture0 =', 'if (this._texture1)\n            gl.deleteTexture(this._texture1);\n        if (this._last) gl.deleteTexture(this._last);\n        this._last = gl.createTexture();\n        this._texture0 ='],
    // When the window changes size, what is on show stays. Otherwise a film on Pause lost half its columns
    ['this._width = width;', 'if (this._last && this._width === width && this._height === height) return; this._width = width;'],
    ['of [this._texture0, this._texture1]', 'of [this._last, this._texture0, this._texture1]'],
  ]) }));
  b.onLoad({ filter: /web\/driver\/Video\.js$/ }, ({ path: p }) => ({ contents: swap(fs.readFileSync(p, 'utf8'), [
    ['if (this._hasFrame)\n            this._draw();', 'if (this._hasFrame)\n            this._draw(true);'],
    // Counts the frames, shown or not, so that a film beside the screen can keep in step
    ['static _frameHandler(imageDataPoolMember, self) {', 'static _frameHandler(imageDataPoolMember, self) { globalThis.tvFrames = (globalThis.tvFrames || 0) + 1;'],
    ['_draw() {', '_draw(again) {'], ['processor.render(texture);', 'if (!again) processor.render(texture);'],
  ]) }));
} };
const { build } = (await import(cart + '/node_modules/esbuild/lib/main.js')).default;
for (const [from, to] of [['page/page.js', 'page.js'], ['page/make.js', 'make.js'], [cart + '/src/worker.js', 'worker.js']]) {
  const r = await build({ entryPoints: [from], outfile: 'site/' + to, bundle: true, minify: true, format: 'iife', metafile: true, legalComments: 'inline', plugins: [average], nodePaths: [cart + '/node_modules'], alias: { fs: empty, path: empty, crypto: empty } });
  for (const i of Object.keys(r.metafile.inputs)) { const m = i.match(/^.*node_modules\/((?:@[^/]+\/)?[^/]+)/); if (m) used.add(path.resolve(m[0])); }
}
fs.writeFileSync('site/licences.txt', [...used].sort().map((d) => {
  const p = JSON.parse(fs.readFileSync(d + '/package.json', 'utf8')), f = fs.readdirSync(d).find((n) => /^(licen[cs]e|copying)/i.test(n));
  const text = f ? fs.readFileSync(d + '/' + f, 'utf8') : fs.readFileSync(d + '/README.md', 'utf8').match(/\n[^\n]*licen[cs]e[^\n]*\n[\s\S]*Permission is hereby[\s\S]*/i)?.[0];
  if (!text) throw new Error('No licence text for ' + p.name);
  return `${p.name} ${p.version} (${typeof p.license === 'string' ? p.license : p.license?.type})\n\n${text.trim()}`;
}).join('\n\n----\n\n') + '\n');
fs.copyFileSync('build/horse.png', 'site/img/stride.png');
run('magick', ['build/horse.png', '-crop', '160x192+0+0', '+repage', '-strip', 'site/img/first.png']);
run('magick', ['site/img/first.png', '-filter', 'point', '-resize', '900x630!', '-background', '#100d0c', '-gravity', 'center', '-extent', '1200x630', 'site/img/card.png']);
console.log('Made site/:', fs.readdirSync('site').filter((f) => !f.startsWith('.')).join(' '));
