// The horse cartridge, compared with the pictures that went in on every TV frame.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { horse, stillGrass, HOLD } from '../tools/horse.mjs';
import { watch, inOrder, SETTLE } from './watch.mjs';

const moving = horse();
for (const [name, pics] of [['horse', moving], ['horse-still-grass', stillGrass(moving)]]) test(`${name}: every pixel of every frame, three times round`, async () => {
  const rom = new Uint8Array(fs.readFileSync(`build/${name}.bin`));
  assert.equal(rom.length, 32768);
  const { seen, frames } = await watch(rom, pics, SETTLE + 3 * pics.length * HOLD + HOLD);
  assert.ok(inOrder(seen, pics.length, HOLD) > 3 * pics.length);
  assert.deepEqual([...new Set(frames)], [262], 'lines in a frame');
});

const stella = spawnSync('stella', ['-help']).error ? 'Stella is not installed' : false;
test('Stella takes the horse for a 3E cartridge', { skip: stella }, () => {
  const { stdout } = spawnSync('stella', ['-rominfo', 'build/horse.bin'], { encoding: 'utf8' });
  assert.match(stdout, /3E\*? \(/);
});
