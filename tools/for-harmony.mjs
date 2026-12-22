// The horse and the horse with hoofbeats, as files to try on a real console: build/harmony/
// A first Harmony may hold only 28K of a 3E cartridge, and these films need 24K of their 32K, so
// each comes in both sizes. Each also comes under both names that a Harmony might want.
import fs from 'node:fs';
fs.mkdirSync('build/harmony', { recursive: true });
for (const [from, name] of [['horse', 'horse'], ['horse-gallop', 'gallop']]) {
  const rom = fs.readFileSync(`build/${from}.bin`), small = Buffer.concat([rom.subarray(0, 11 * 2048), rom.subarray(15 * 2048)]);
  for (const [size, file] of [[32, rom], [24, small]]) for (const type of ['3E', '3F']) fs.writeFileSync(`build/harmony/${name}${size}.${type}`, file);
}
console.log(fs.readdirSync('build/harmony').filter((f) => !f.startsWith('.')).join(' '));
