// Builds the parts of site/ that are made: the page's script, the emulator's worker, the licences
// of the packages in them, the cartridge and its pictures. The emulator and esbuild come from
// Picture Cart's packages. Run `make page`.
import { execFileSync as run } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { PROGRAMME } from '../page/programme.mjs';
import { FILMS } from './film.mjs';

// The programme: how big each cartridge is, and the colours beside the screen, which are the
// film's own if the darker colour of every row stays the same all through it
const hex = (b, i) => '#' + b.subarray(i, i + 3).toString('hex');
function beside(id) {
  const rgb = fs.readFileSync(`build/${id}.rgb`), rows = Array.from({ length: 96 }, (_, r) => { const seen = {}; for (let k = 0; k < rgb.length; k += 11520) for (const x of [0, 39]) { const c = hex(rgb, k + (r * 40 + x) * 3); seen[c] = (seen[c] ?? 0) + 1; } return Object.entries(seen).sort((a, b) => b[1] - a[1])[0][0]; });
  const bands = []; rows.forEach((c, r) => { if (bands.at(-1)?.[0] !== c) bands.push([c, r]); });
  return `linear-gradient(${bands.map(([c, r], i) => `${c} ${((r / 96) * 100).toFixed(3)}% ${(((bands[i + 1]?.[1] ?? 96) / 96) * 100).toFixed(3)}%`).join(',')})`;
}
fs.mkdirSync('site/carts', { recursive: true });
const list = PROGRAMME.map((p) => {
  const f = FILMS.find((q) => q.id === p.id), versions = (p.versions ?? [{ id: p.id, about: p.about }]).map((v) => { fs.copyFileSync(`build/${v.id}.bin`, `site/carts/${v.id}.bin`); return { ...v, kb: fs.statSync(`build/${v.id}.bin`).size / 1024 }; });
  const rgb = fs.readFileSync(`build/${p.id === 'horse' ? 'horse-gallop' : p.id}.rgb`), still = { horse: 6, dance: 0, moon: 172, train: 11, fantasmagorie: 172, gertie: 36 }[p.id] * 11520;
  run('magick', ['-size', '40x96', '-depth', '8', 'rgb:-', '-filter', 'point', '-resize', '320x224!', '-strip', `site/img/${p.id}.png`], { input: rgb.subarray(still, still + 11520) });
  return { ...p, about: undefined, versions, side: ['horse', 'moon', 'gertie'].includes(p.id) ? (p.id === 'horse' ? null : beside(p.id)) : '#000', tune: f && `${f.tune.name}, ${f.tune.by}` };
});
fs.writeFileSync('page/programme.json', JSON.stringify(list, null, 1) + '\n');

const cart = path.resolve('../picture-cart'), used = new Set(), empty = cart + '/src/empty.js';
const { build } = (await import(cart + '/node_modules/esbuild/lib/main.js')).default;
for (const [from, to] of [['page/page.js', 'page.js'], [cart + '/src/worker.js', 'worker.js']]) {
  const r = await build({ entryPoints: [from], outfile: 'site/' + to, bundle: true, minify: true, format: 'iife', metafile: true, legalComments: 'inline', nodePaths: [cart + '/node_modules'], alias: { fs: empty, path: empty, crypto: empty } });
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
