// Every cartridge with sound, whole. One process each, at the same time.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import { MOVIE, movieField, readField } from '../src/moviecart.js';
import { FILMS, moviePictures } from '../tools/film.mjs';
import { notes, play } from '../src/piano.js';
import { PROGRAMME } from '../page/programme.mjs';
const run = promisify(execFile);

const ids = [...new Set([...PROGRAMME.flatMap((p) => (p.versions ?? [p]).filter((v) => !v.movie).map((v) => v.id)), ...FILMS.map((f) => f.id)])].filter((id) => id !== 'horse');
test('whole cartridges', { concurrency: 8 }, async (t) => { await Promise.all(ids.map((id) => t.test(id, async () => { assert.match((await run(process.execPath, ['test/whole.mjs', id])).stdout, /right/); }))); });

// The MovieCart files: made again from the film, every picture must be the one in the file, and there must be sound
test('MovieCart files', { concurrency: 4 }, async (t) => { await Promise.all(FILMS.map((f) => t.test(f.id, async () => {
  const all = fs.readFileSync(`build/${f.id}-moviecart.mvc`), pics = await moviePictures(f), quiet = new Set(); assert.equal(all.length, pics.length * 2 * MOVIE.field);
  for (let k = 0; k < pics.length * 2; k++) {
    const field = all.subarray(k * MOVIE.field, (k + 1) * MOVIE.field), got = readField(field); assert.equal(got.number, k); for (const v of got.sound) { assert.ok(v < 16); quiet.add(v); }
    assert.ok(field.equals(movieField(pics[k >> 1], got.sound, k)), `field ${k}`);
  }
  assert.ok(quiet.size > 8, 'it has sound');
}))); });

test('every tune fills its bars, and the piano plays the notes', () => {
  for (const f of FILMS) if (f.tune) assert.ok(notes(f.tune).notes.length > 20, f.id);
  const w = play({ time: '4/4', melody: 'A4w', chords: '-' }, 8000, 8000), power = (hz) => Math.hypot(...[Math.cos, Math.sin].map((g) => w.reduce((s, v, i) => s + v * g((2 * Math.PI * hz * i) / 8000), 0)));
  assert.ok(power(440) > 10 * power(415) && power(440) > 10 * power(466), 'A is 440');
  assert.throws(() => notes({ time: '3/4', melody: 'A4w', chords: '-' }), /too long/);
});
