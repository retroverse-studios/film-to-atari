// The picture house on the front page. The real cartridges, played by 6502.ts's Stellerator (MIT,
// Christian Speckner and contributors). Until it runs, and if it cannot, a still picture stays up.
import * as stelleratorModule from '6502.ts/lib/web/embedded/stellerator/Stellerator';
import FILMS from './programme.json';

let Stellerator = stelleratorModule;
while (typeof Stellerator !== 'function' && 'Stellerator' in Stellerator) Stellerator = Stellerator.Stellerator;
while (typeof Stellerator !== 'function' && 'default' in Stellerator) Stellerator = Stellerator.default;

const $ = (id) => document.getElementById(id), LOUD = 0.6;
let tv = null, going = false, sound = true, film = FILMS[0], version = film.versions[0], turn = 0;

// Plain dots. The other films flicker: each shows half its columns in one frame and half in the
// next. For those the level is set to a half in start(), which here means the average of the last
// two frames, as an eye sees it (see tools/build-page.mjs)
const mount = () => new Stellerator($('live'), 'worker.js', { keyboardTarget: $('live'), fullscreenViaKeyboard: false, pauseViaKeyboard: false, resetViaKeyboard: false, enableGamepad: false, enableTouch: false, paddleViaMouse: false, tvEmulation: 'none', scalingMode: 'none', phosphorLevel: 0, scanlineLevel: 0, volume: LOUD });

function show() {
  $('title').textContent = `${film.title}, ${film.year}`;
  $('msg').textContent = `${film.by[0].toUpperCase() + film.by.slice(1)}. ${version.about}${film.tune ? ` The piano plays ${film.tune}.` : ''}`;
  $('save').href = `carts/${version.id}.bin`; $('save').download = version.id + '.bin'; $('save').textContent = `Save this cartridge (${version.kb}K)`;
  $('scene').classList.toggle('sharp', film.sharp);
  $('sound').hidden = version.id === 'horse';
  for (const b of $('list').children) b.setAttribute('aria-pressed', b.dataset.id === film.id);
  $('pair').hidden = !film.sharp;
  if (film.sharp) { $('was').src = `img/${film.id}-film.jpg`; $('is').src = `img/${film.id}.png`; }
  $('which').hidden = film.versions.length < 2;
  $('which').replaceChildren(...film.versions.map((v) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = v.name; b.dataset.id = v.id; b.setAttribute('aria-pressed', v === version); b.onclick = () => { version = v; start(); $('which').querySelector('[aria-pressed=true]').focus(); }; return b; }));
}
function failed(e) {
  $('live').hidden = $('hold').hidden = true; $('first').hidden = false;
  $('msg').textContent = 'The emulator could not play it here: ' + (e.message ?? e) + '. You can still save the cartridge and play it in Stella.';
}
async function start() {
  const mine = ++turn, id = version.id; show(); $('hold').disabled = true;
  if (!tv || $('live').hidden) { $('first').src = film.id === 'horse' ? 'img/first.png' : `img/${film.id}.png`; $('first').alt = `A scene from ${film.title}`; }
  try {
    const got = await fetch(`carts/${id}.bin`); if (!got.ok) throw new Error('the cartridge did not arrive');
    const rom = new Uint8Array(await got.arrayBuffer()); if (mine !== turn) return;     // another was chosen meanwhile
    $('live').hidden = false; tv ||= mount(); tv.setPhosphorLevel(film.sharp ? 0.5 : 0);
    if ((await tv.run(rom, 'ntsc', { cartridgeType: 'bankswitch_3E' })) === 'error') throw tv.lastError() || new Error('it gave no reason');
    if (mine !== turn) return;
    tv.resize(); $('hold').hidden = false; set(true); $('scene').dataset.playing = id;
  } catch (e) { if (mine === turn) failed(e); }
}
function set(yes) { going = yes; $('hold').textContent = yes ? 'Pause' : 'Play'; $('hold').disabled = false; }

$('hold').onclick = async () => { if (!tv) return start(); $('hold').disabled = true; try { await (going ? tv.pause() : tv.resume()); set(!going); } catch (e) { failed(e); } };
$('sound').onclick = () => { sound = !sound; tv?.setVolume(sound ? LOUD : 0); $('sound').textContent = 'Sound: ' + (sound ? 'on' : 'off'); $('sound').setAttribute('aria-pressed', sound); };
addEventListener('resize', () => tv?.resize());

$('list').replaceChildren(...FILMS.map((f) => {
  const b = document.createElement('button'), i = new Image(384, 264), name = document.createElement('strong'), who = document.createElement('span');
  b.type = 'button'; b.dataset.id = f.id; i.src = `img/${f.id}.png`; i.alt = ''; i.loading = 'lazy'; name.textContent = f.title; who.textContent = `${f.by[0].toUpperCase() + f.by.slice(1)}, ${f.year}`;
  b.append(i, name, who); b.onclick = () => { film = f; version = f.versions[0]; start(); $('scene').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }; return b;
}));
show();
if (matchMedia('(prefers-reduced-motion: reduce)').matches) { $('hold').textContent = 'Play'; $('hold').hidden = false; } else start();
