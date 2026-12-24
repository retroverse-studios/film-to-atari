// Assembles src/film.asm, sound.asm, wide.asm, lines.asm and cells.asm with dasm and writes them into src/player.js, so that
// nothing else needs an assembler. Run `make player` after changing one.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'film-')), out = {};
for (const name of ['film', 'sound', 'wide', 'lines', 'cells']) {
  const bin = path.join(tmp, name + '.bin'), sym = path.join(tmp, name + '.sym');
  const r = spawnSync('dasm', [name + '.asm', '-f3', '-o' + bin, '-s' + sym], { cwd: 'src', encoding: 'utf8' });
  if (r.status !== 0 || !fs.existsSync(bin) || fs.statSync(bin).size !== 2048) { console.error(name, r.stdout, r.stderr); process.exit(1); }
  const at = {};
  for (const l of fs.readFileSync(sym, 'utf8').split('\n')) { const m = l.match(/^(Count|Hold|Behind)\s+([0-9a-f]{4})\s/i); if (m) at[m[1]] = parseInt(m[2], 16) & 0x7ff; }
  if (at.Count === undefined || at.Hold === undefined) throw new Error(name + ': Count or Hold is missing');
  out[name] = { at, code: fs.readFileSync(bin).toString('base64') };
}
fs.writeFileSync('src/player.js', `// Made by tools/build-player.mjs from src/film.asm, sound.asm, wide.asm, lines.asm and cells.asm. Do not edit by hand.
export const PLAYERS = ${JSON.stringify(out)};
`);
fs.rmSync(tmp, { recursive: true });
console.log('wrote src/player.js');
