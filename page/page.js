// The picture house on the front page. The real cartridges, played by 6502.ts's Stellerator (MIT,
// Christian Speckner and contributors). Until it runs, and if it cannot, a still picture stays up.
import FILMS from './programme.json';
import { LOUD, mount, run } from './tv.js';
import { theatre } from './theatre.js';
import { MOVIE } from '../src/moviecart.js';

const $ = (id) => document.getElementById(id);
let tv = null, movie = null, going = false, sound = true, film = FILMS[0], version = film.versions[0], turn = 0;

function show() {
  $('title').textContent = `${film.title}, ${film.year}`;
  $('msg').textContent = `${film.by[0].toUpperCase() + film.by.slice(1)}. ${version.about}${film.tune ? ` The piano plays ${film.tune}.` : ''}`;
  const file = version.id + (version.movie ? '.mvc' : '.bin'); $('save').href = 'carts/' + file; $('save').download = file; $('save').textContent = version.movie ? `Save this MovieCart file (${(version.kb / 1024).toFixed(1)} MB)` : `Save this cartridge (${version.kb}K)`;
  $('what').textContent = version.what ?? ''; $('what').hidden = !version.what;
  $('scene').classList.toggle('sharp', film.sharp);
  $('sound').hidden = version.id === 'horse';
  for (const b of $('list').children) b.setAttribute('aria-pressed', b.dataset.id === film.id);
  $('was').src = `img/${film.id}-film.jpg`; $('is').src = `img/${film.sharp ? version.id.replace('-steady', '') : film.id}.png`;
  $('wasnote').textContent = film.sharp ? 'A frame of the film' : 'One of Muybridge’s photographs'; $('isnote').textContent = film.sharp ? 'The same frame on the Atari' : 'The same photograph on the Atari';
  pair();
  $('which').hidden = film.versions.length < 2;
  $('which').replaceChildren(...film.versions.map((v) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = v.name; b.dataset.id = v.id; b.setAttribute('aria-pressed', v === version); b.onclick = () => { version = v; start(); $('which').querySelector('[aria-pressed=true]').focus(); }; return b; }));
}
function failed(e) {
  $('live').hidden = $('stage').hidden = $('hold').hidden = true; $('first').hidden = false;
  $('msg').textContent = 'The emulator could not play it here: ' + (e.message ?? e) + '. You can still save the file and play it in Stella.';
}
async function start() {
  const mine = ++turn, id = version.id; show(); $('hold').disabled = true; movie?.stop(); movie = null;
  if (!tv || $('live').hidden) { $('first').src = film.id === 'horse' ? 'img/first.png' : `img/${film.id}.png`; $('first').alt = `A scene from ${film.title}`; }
  try {
    if (version.movie && tv && !$('live').hidden) await tv.pause();
    const got = await fetch($('save').href); if (!got.ok) throw new Error('the file did not arrive');
    const rom = new Uint8Array(await got.arrayBuffer()); if (mine !== turn) return;     // another was chosen meanwhile
    if (version.movie) {
      const fields = Array.from({ length: rom.length / MOVIE.field }, (_, i) => rom.subarray(i * MOVIE.field, (i + 1) * MOVIE.field)), levels = new Uint8Array(fields.length * MOVIE.samples); fields.forEach((f, i) => levels.set(f.subarray(7, 7 + MOVIE.samples), i * MOVIE.samples));
      $('live').hidden = true; $('stage').hidden = false; movie = theatre($('stage'), fields, levels, () => (sound ? LOUD / 2 : 0), 96);
      $('hold').hidden = false; set(true); $('scene').dataset.playing = id; return;
    }
    $('stage').hidden = true; $('live').hidden = false; tv ||= mount($('live')); if (going && !movie) await tv.pause(); first = window.tvFrames ?? 0; await run(tv, rom, film.sharp && !id.endsWith('-steady'));
    if (mine !== turn) { if (version.movie) await tv.pause(); return; }
    tv.resize(); $('hold').hidden = false; set(true); $('scene').dataset.playing = id;
  } catch (e) { if (mine === turn) failed(e); }
}
// The film itself, beside the Atari's. It follows the cartridge by the TV frames the emulator has made, which
// it counts in window.tvFrames (see tools/build-page.mjs): a busy computer makes them late
let beside = false, first = 0;
const SECOND = 3579545 / 3 / 76 / 262, spent = () => Math.max(0, (window.tvFrames ?? 0) - first) / SECOND;
function follow() {
  const reel = $('reel'); if (!beside || reel.readyState < 2) return;
  const long = Math.min(film.long, reel.duration); let off = ((movie ? movie.at() : spent()) % film.long) - reel.currentTime; off -= long * Math.round(off / long);
  if (!going) { if (!reel.paused) reel.pause(); return; }
  if (Math.abs(off) > 0.2 && !reel.seeking) { reel.currentTime = (reel.currentTime + off + long) % long; reel.playbackRate = 1; } else reel.playbackRate = Math.max(0.8, Math.min(1.25, 1 + off));
  if (reel.paused) reel.play().catch(() => {});
}
setInterval(follow, 100);
window.filmAt = () => (movie ? movie.at() : spent());                         // for tools/test-page.mjs
function pair() {
  const at = `film/${film.id}.mp4`; $('scene').classList.toggle('both', beside); $('reelbox').hidden = !beside; $('pair').hidden = beside;
  $('beside').setAttribute('aria-pressed', beside); if (beside && $('reel').getAttribute('src') !== at) $('reel').src = at;
}
$('beside').onclick = () => { beside = !beside; pair(); if (!beside) $('reel').pause(); tv?.resize(); follow(); };
function set(yes) { follow(); going = yes; $('hold').textContent = yes ? 'Pause' : 'Play'; $('hold').disabled = false; }

$('hold').onclick = async () => { const it = movie || tv; if (!it) return start(); $('hold').disabled = true; try { await (going ? it.pause() : it.resume()); set(!going); } catch (e) { failed(e); } };
$('sound').onclick = () => { sound = !sound; tv?.setVolume(sound ? LOUD : 0); movie?.loud(); $('sound').textContent = 'Sound: ' + (sound ? 'on' : 'off'); $('sound').setAttribute('aria-pressed', sound); };
addEventListener('resize', () => tv?.resize());

$('list').replaceChildren(...FILMS.map((f) => {
  const b = document.createElement('button'), i = new Image(384, 264), name = document.createElement('strong'), who = document.createElement('span');
  b.type = 'button'; b.dataset.id = f.id; i.src = `img/${f.id}.png`; i.alt = ''; i.loading = 'lazy'; name.textContent = f.title; who.textContent = `${f.by[0].toUpperCase() + f.by.slice(1)}, ${f.year}`;
  b.append(i, name, who); b.onclick = () => { film = f; version = f.versions[0]; start(); $('scene').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }; return b;
}));
show();
if (matchMedia('(prefers-reduced-motion: reduce)').matches) { $('hold').textContent = 'Play'; $('hold').hidden = false; } else start();
