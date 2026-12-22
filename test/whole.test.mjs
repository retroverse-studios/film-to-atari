// Every cartridge with sound, whole. One process each, at the same time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import { notes, play } from '../src/piano.js';
import { FILMS } from '../tools/film.mjs';
import { PROGRAMME } from '../page/programme.mjs';
const run = promisify(execFile);

const ids = [...new Set([...PROGRAMME.flatMap((p) => (p.versions ?? [p]).map((v) => v.id)), ...FILMS.map((f) => f.id)])].filter((id) => id !== 'horse');
test('whole cartridges', { concurrency: true }, async (t) => { await Promise.all(ids.map((id) => t.test(id, async () => { assert.match((await run(process.execPath, ['test/whole.mjs', id])).stdout, /right/); }))); });

test('every tune fills its bars, and the piano plays the notes', () => {
  for (const f of FILMS) if (f.tune) assert.ok(notes(f.tune).notes.length > 20, f.id);
  const w = play({ time: '4/4', melody: 'A4w', chords: '-' }, 8000, 8000), power = (hz) => Math.hypot(...[Math.cos, Math.sin].map((g) => w.reduce((s, v, i) => s + v * g((2 * Math.PI * hz * i) / 8000), 0)));
  assert.ok(power(440) > 10 * power(415) && power(440) > 10 * power(466), 'A is 440');
  assert.throws(() => notes({ time: '3/4', melody: 'A4w', chords: '-' }), /too long/);
});
