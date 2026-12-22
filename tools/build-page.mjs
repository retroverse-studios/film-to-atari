// Builds the parts of site/ that are made: the page's script, the emulator's worker, the licences
// of the packages in them, the cartridge and its pictures. The emulator and esbuild come from
// Picture Cart's packages. Run `make page`.
import { execFileSync as run } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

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
fs.copyFileSync('build/horse.bin', 'site/horse.bin');
fs.copyFileSync('build/horse.png', 'site/img/horse.png');
run('magick', ['build/horse.png', '-crop', '160x192+0+0', '+repage', '-strip', 'site/img/first.png']);
run('magick', ['site/img/first.png', '-filter', 'point', '-resize', '900x630!', '-background', '#100d0c', '-gravity', 'center', '-extent', '1200x630', 'site/img/card.png']);
console.log('Made site/:', fs.readdirSync('site').filter((f) => !f.startsWith('.')).join(' '));
