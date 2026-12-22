// Turns a visitor's clip into a cartridge. Everything happens here in the browser: the clip is
// never sent anywhere.
import { buildLinesFilm, buildCellsFilm, buildWideFilm, LOT, MOST, RATE, WIDE } from '../src/film.js';
import { seen } from '../src/steady.js';
import { WORK } from '../src/prepare.js';
import { LOOKS, INKS, maker } from '../src/looks.js';
import { cells } from '../src/cells.js';
import { MOVIE, movieField, readField, spread } from '../src/moviecart.js';
import { toLevels } from '../src/sound.js';
import { clipSound } from '../src/clip-sound.js';
import { play } from '../src/piano.js';
import { PALETTE } from '../../picture-cart/src/core/palette.js';
import { LOUD, mount, run } from './tv.js';
import FILMS from '../films/films.json';

const $ = (id) => document.getElementById(id), HOLD = 4, SPEED = RATE / LOT / HOLD, SHAPE = 1.462;   // pictures a second; how wide a picture is for its height
const video = document.createElement('video'); video.muted = true; video.playsInline = true; video.preload = 'auto';
const work = Object.assign(document.createElement('canvas'), { width: WORK.wide, height: WORK.lines }), pen = work.getContext('2d', { willReadFrequently: true });
// What to make: 'one' cartridge, a 'set' of them, or the whole 'film' as a MovieCart file. Any look goes
// into any of them, but for MovieCart's own, which is only for a film. That one has 30 pictures a second
// and two shapes, in lines out of 192. 1.767: how wide a dot is for its height
const out = () => document.querySelector('[name=out]:checked').value, film = () => out() === 'film', MOSTLY = { one: 17, set: 300, film: 600 }, FULL = MOST - 1;
const SHAPES = { wide: 96, tall: 192 }, lines = () => SHAPES[$('shape').value], movieShape = () => (MOVIE.wide * 1.767) / lines(), shape = (id = look) => (id === 'movie' ? movieShape() : SHAPE), pace = () => (look === 'movie' ? MOVIE.fields / 2 : film() ? MOVIE.fields / 4 : SPEED);
const TUNES = FILMS.filter((f) => f.tune).map((f) => f.tune);
let clip = null, look = 'bold', samples = [], turn = 0, busy = false, stop = false, tv = null, show = null, going = false, address = null;

const say = (text, bad) => { $('say').textContent = text; $('say').classList.toggle('bad', !!bad); };
const num = (id) => Number($(id).value), clock = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const long = () => Math.min(Math.min(num('long'), MOSTLY[out()]), clip.long - num('from'));
const count = () => Math.max(1, Math.min(out() === 'one' ? FULL : Infinity, Math.floor(long() * pace())));

// Goes to a moment in the clip, one at a time, and waits until its picture is there
let queue = Promise.resolve();
const go = (t) => (queue = queue.catch(() => {}).then(() => new Promise((yes, no) => {
  t = Math.max(0, Math.min(clip.long - 0.02, t)); if (Math.abs(video.currentTime - t) < 1e-4 && video.readyState >= 2) return yes();
  const late = setTimeout(() => done(new Error('the clip stopped answering')), 15000), done = (e) => { clearTimeout(late); video.removeEventListener('seeked', ok); e ? no(e) : yes(); }, ok = () => done();
  video.addEventListener('seeked', ok); video.currentTime = t;
})));
// Which part of the clip is used. Zoom 0 shows all of it, 1 fills the picture, and it goes to 3
function part(id) {
  const w = video.videoWidth, h = video.videoHeight, z = num('zoom'), s = shape(id), fill = Math.min(w / s, h), all = Math.max(w / s, h), tall = z < 1 ? all + (fill - all) * z : fill / z, wide = tall * s;
  return [(w - wide) * num('across'), (h - tall) * num('down'), wide, tall];
}
function draw(to, w, h, id = look) { to.fillStyle = '#000'; to.fillRect(0, 0, w, h); to.imageSmoothingQuality = 'high'; const [x, y, a, b] = part(id), k = w / a, m = h / b; to.drawImage(video, 0, 0, video.videoWidth, video.videoHeight, -x * k, -y * m, video.videoWidth * k, video.videoHeight * m); }
// A moment of the clip, of the size and shape that a look needs
async function frame(t, id) {
  const [wide, tall] = id === 'movie' ? [MOVIE.wide * 2, lines()] : [WORK.wide, WORK.lines]; if (work.width !== wide || work.height !== tall) { work.width = wide; work.height = tall; }
  await go(t); draw(pen, wide, tall, id); const d = pen.getImageData(0, 0, wide, tall).data, f = new Uint8Array(wide * tall * 3); for (let i = 0, j = 0; j < f.length; i += 4) { f[j++] = d[i]; f[j++] = d[i + 1]; f[j++] = d[i + 2]; } return f;
}
const how = () => ({ detail: num('detail'), round: $('round').checked });
const looker = (id) => (id === 'movie' ? cells({ from: [MOVIE.wide * 2, lines()], to: [MOVIE.wide, lines()], ...how() }) : maker(id, samples.map((s) => s.plain), { ...how(), ink: INKS[num('ink')], rows: steady() }));
const plain = (id) => id !== 'cells' && id !== 'movie', steady = () => !film() && kind() === 'lines';
const kind = () => document.querySelector('[name=kind]:checked').value;
// Half of a MovieCart's cells are lit in each TV frame, and a quarter of those of Colour cells
function dots(canvas, w, h, colour) { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } const to = canvas.getContext('2d'), d = to.createImageData(w, h); for (let i = 0; i < w * h; i++) { const [r, g, b] = colour(i % w, (i / w) | 0); d.data.set([r, g, b, 255], i * 4); } to.putImageData(d, 0, 0); }
function paint(canvas, pic, id) {
  const w = WIDE.wide;
  if (film() || id === 'movie') { const p = id === 'movie' ? pic : spread(pic), h = p.bits.length / MOVIE.wide; dots(canvas, MOVIE.wide, h, (x, y) => seen(0, p.bits[y * MOVIE.wide + x] ? p.ink[y * MOVIE.cells + (x >> 3)] : (p.paper?.[y] ?? 0))); }
  else if (id === 'cells') dots(canvas, w, WIDE.lines, (x, y) => seen(0, ((x >> 3) & 1) === (y & 1) && pic.bits[(y >> 1) * w + x] ? pic.ink[(y >> 1) * 12 + (x >> 3)] : 0));
  else dots(canvas, w, WIDE.lines, (x, y) => { const r = y >> 1, on = pic.bits[y * w + x]; return steady() ? PALETTE[(on && ((x >> 3) & 1) === (y & 1) ? pic.ink[r] : pic.paper[r]) >> 1] : seen(pic.paper[r], on ? pic.ink[r] : pic.paper[r]); });
  const s = id === 'movie' ? movieShape() : film() ? SHAPE / 1.2 : SHAPE; canvas.style.aspectRatio = s; canvas.style.width = `${100 * Math.min(1, s / SHAPE)}%`;
}
// Three moments of the clip in each look
const cards = [...LOOKS, { id: 'movie', name: 'MovieCart', about: 'The most colour and detail. Whole film only' }].map((l) => {
  const b = document.createElement('button'), name = document.createElement('strong'), about = document.createElement('span'), row = document.createElement('span'); row.className = 'row';
  const views = [0, 1, 2].map(() => Object.assign(document.createElement('canvas'), { width: WIDE.wide, height: WIDE.lines })); row.append(...views);
  b.type = 'button'; b.dataset.id = l.id; name.textContent = l.name; about.textContent = l.about; b.append(row, name, about);
  b.onclick = () => { look = l.id; if (look === 'movie' && !film()) { $('film').checked = true; refit(); } else { marks(); note(); thumbs(); } }; return { ...l, b, views };
});
$('looks').append(...cards.map((c) => c.b));
function marks() {
  for (const c of cards) c.b.setAttribute('aria-pressed', c.id === look); $('inks').hidden = !['bold', 'edges', 'shaded'].includes(look); $('shapes').hidden = look !== 'movie';
  $('ways').hidden = $('onscreen').hidden = film() || !plain(look); $('dark').hidden = film() || look !== 'cells';
  for (const o of $('long').options) o.disabled = o.hidden = o.value > MOSTLY[out()];
  $('make').textContent = film() ? 'Make the film' : out() === 'set' ? 'Make the cartridges' : 'Make the cartridge';
}
const mega = (b) => `${(b / 1048576).toFixed(b < 1e7 ? 1 : 0)} MB`;
// How big it will be
function note() {
  const s = long(), n = count(), parts = Math.ceil(n / FULL); $('fromsay').textContent = `${clock(num('from'))} to ${clock(num('from') + s)}`;
  $('size').textContent = film() ? `One file of ${mega(Math.floor(n / pace() * MOVIE.fields) * MOVIE.field)}` : parts > 1 ? `${parts} cartridges of up to 512K` : `One cartridge of ${romSize(n)}K`;
}
const romSize = (n) => { let k = 32; while (k < (n + 1) * 2) k *= 2; return k; };
function looks() { for (const c of cards) samples.forEach((s, i) => { paint(c.views[i], looker(c.id)(c.id === 'movie' ? s.movie : s.plain), c.id); }); }
const views = [...$('yours').querySelectorAll('canvas')];
// The three moments as they are in the clip. A film in any look but its own loses 8 dots of 96 at each side
async function thumbs() {
  const mine = ++turn, cut = film() && look !== 'movie' ? 1.2 : 1; if (busy || !clip) return;
  for (const [i, t] of moments().entries()) { await go(t); if (mine !== turn) return; const v = views[i], s = shape() / cut; v.style.aspectRatio = s; v.width = Math.round(v.height * s); const to = v.getContext('2d'); to.translate((v.width * (1 - cut)) / 2, 0); draw(to, v.width * cut, v.height); }
}
const moments = () => [0.12, 0.5, 0.88].map((p) => num('from') + long() * p);
async function refresh() {
  if (!clip || busy) return; let mine = ++turn; $('make').disabled = true; note();
  try {
    const got = []; for (const t of moments()) { const one = { plain: await frame(t, 'bold'), movie: await frame(t, 'movie') }; if (mine !== turn) return; got.push(one); }
    samples = got; looks(); await thumbs(); if (turn !== mine + 1) return; $('work').hidden = false; $('make').disabled = false; $('looks').dataset.ready = mine;
  } catch (e) { if (mine === turn || mine + 1 === turn) say(`That did not work: ${e.message}.`, true); }
}
// Something else is to be made: a look or a length that it cannot have gives way
let was = 'one';
function refit() { if (!film() && look === 'movie') look = 'cells'; if (num('long') > MOSTLY[out()] || (was === 'one' && num('long') === 17)) $('long').value = { one: 17, set: 60, film: 60 }[out()]; was = out(); marks(); refresh(); }
let soon = 0; const later = (f) => () => { clearTimeout(soon); soon = setTimeout(f, 180); };
for (const id of ['one', 'several', 'film']) $(id).addEventListener('input', refit);
for (const id of ['from', 'long', 'shape', 'zoom', 'across', 'down']) $(id).addEventListener('input', later(refresh));
for (const id of ['detail', 'ink', 'round', 'flick', 'fine']) $(id).addEventListener('input', later(() => samples.length && looks()));
$('ink').append(...INKS.map(([n], i) => new Option(n, i))); $('sound').append(...TUNES.map((t, i) => new Option(`Piano: ${t.name}`, i)));

async function open(file) {
  if (!file || busy) return; $('make').disabled = true; say(`Opening ${file.name}…`); clip = null; samples = []; turn++; $('work').hidden = $('done').hidden = true; tv?.pause?.(); show?.stop(); show = null; if (address) URL.revokeObjectURL(address);
  address = URL.createObjectURL(file);
  try {
    await new Promise((yes, no) => { video.onloadeddata = yes; video.onerror = () => no(new Error('')); video.src = address; video.load(); });
    if (!video.videoWidth) throw new Error('');
    // A recording made in a browser can lack its length until it has been played to the end
    if (!Number.isFinite(video.duration)) await new Promise((yes, no) => { const t = setTimeout(() => no(new Error('')), 15000); video.ondurationchange = () => { if (Number.isFinite(video.duration)) { clearTimeout(t); yes(); } }; video.currentTime = 1e7; });
  } catch { return say(`This browser cannot open ${file.name}. MP4 and WebM files usually work, but not some old ones.`, true); }
  clip = { file, long: video.duration, name: file.name.replace(/\.[^.]*$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'film' };
  $('from').max = Math.max(0, clip.long - 1); $('from').value = 0; $('zoom').value = 1; $('across').value = $('down').value = 0.5; $('detail').value = 0; $('round').checked = false;
  say(''); await refresh(); if (tooLong()) say('This clip is over 20 minutes or 600 MB, too big for this page to read its sound. The film will be silent unless you cut the clip down first, or choose a piano tune.');
}
$('file').onchange = () => open($('file').files[0]);
for (const n of ['dragover', 'dragleave', 'drop']) $('drop').addEventListener(n, (e) => { e.preventDefault(); $('drop').classList.toggle('over', n === 'dragover'); if (n === 'drop') open(e.dataTransfer.files[0]); });

// The clip's own sound. Returns null, and says why, if there is none to be had
const tooLong = () => clip.long > 1200 || clip.file.size > 6e8;
async function ownSound(from, length, to = RATE) {
  if (tooLong()) return [null, 'The clip is too long for this page to read its sound, so the film is silent. Cut it down first.'];
  try {
    const box = new OfflineAudioContext(1, 1, 44100), all = await box.decodeAudioData(await clip.file.arrayBuffer()), rate = all.sampleRate, a = Math.floor(from * rate), n = Math.ceil((length / to + 0.1) * rate), wave = new Float32Array(n);
    for (let c = 0; c < all.numberOfChannels; c++) { const d = all.getChannelData(c); for (let i = 0; i < n && a + i < d.length; i++) wave[i] += d[a + i] / all.numberOfChannels; }
    if (!wave.some((v) => Math.abs(v) > 1e-4)) return [null, 'That part of the clip has no sound, so the film is silent.'];
    return [clipSound(wave, rate, to, length)];
  } catch { return [null, 'This browser found no sound in the clip, so the film is silent.']; }
}
// Shows a MovieCart file, read back from its own bytes. The emulator on this page does not know them,
// so this is a drawing: each picture is its two fields together, as bright as they look in turn
function theatre(file, levels) {
  const box = new AudioContext(), gain = box.createGain(), long = levels.length / MOVIE.rate; let from = 0, began = 0, on = true, last = -1, source = null; gain.connect(box.destination);
  const buffer = box.createBuffer(1, levels.length, MOVIE.rate), wave = buffer.getChannelData(0); for (let i = 0; i < wave.length; i++) wave[i] = levels[i] / 7.5 - 1;
  const at = () => (from + (on ? box.currentTime - began : 0)) % long;
  const start = () => { source = box.createBufferSource(); source.buffer = buffer; source.loop = true; source.connect(gain); source.start(0, from); began = box.currentTime; };
  const loud = () => { gain.gain.value = $('mute').getAttribute('aria-pressed') === 'true' ? LOUD / 2 : 0; };
  const step = () => { const k = Math.min(file.length / 2 - 1, Math.floor(at() * MOVIE.fields / 2)); if (k !== last) { last = k; const [a, b] = [0, 1].map((f) => readField(file[k * 2 + f]).dots); dots($('stage'), MOVIE.wide, MOVIE.lines, (x, y) => seen(0, a[y * MOVIE.wide + x] || b[y * MOVIE.wide + x])); } loop = requestAnimationFrame(step); };
  let loop = 0; box.resume(); loud(); start(); step();
  return { loud, resize() {}, async pause() { from = at(); on = false; source.stop(); }, async resume() { on = true; start(); }, stop() { cancelAnimationFrame(loop); box.close(); } };
}
// One of the files made: ready to save, and if it is a cartridge, on the screen
let files = [];
function offer(i) { const f = files[i]; $('save').href = f.at; $('save').download = f.name; $('save').textContent = `Save ${f.name} (${f.rom ? `${f.blob.size / 1024}K` : mega(f.blob.size)})`; $('done').hidden = false; [...$('parts').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); }
async function choose(i) {
  offer(i); $('hold').hidden = false; $('hold').disabled = true;
  try { tv ||= mount($('live')); await run(tv, files[i].rom, files[i].flickers); tv.resize(); going = true; $('hold').textContent = 'Pause'; $('hold').disabled = false; return true; } catch { $('hold').hidden = true; return false; }
}
$('all').onclick = async () => { for (const f of files) { Object.assign(document.createElement('a'), { href: f.at, download: f.name }).click(); await new Promise((r) => setTimeout(r, 400)); } };
const breathe = () => new Promise((r) => setTimeout(r));
async function make() {
  if (busy) { stop = true; return; }
  busy = true; stop = false; $('make').textContent = 'Stop'; $('set').disabled = true; $('bar').hidden = false; $('done').hidden = true; for (const f of files) URL.revokeObjectURL(f.at); let note = '';
  try {
    const n = count(), from = num('from'), every = pace(), whole = film(), kept = look, next = looker(look), kindOf = look === 'cells' ? 'cells' : steady() ? 'lines' : 'wide'; $('bar').max = n;
    if (tv && going && !show) await tv.pause(); show?.stop(); show = null; going = false;
    const each = MOVIE.fields / every, length = n * (whole ? MOVIE.samples * each : HOLD * LOT), rate = whole ? MOVIE.rate : RATE, want = $('sound').value; let wave = null;
    say('Making the sound…'); await breathe();
    if (want === 'own') [wave, note = ''] = await ownSound(from, length, rate); else if (want !== 'none') wave = play(TUNES[want], length, rate);
    const levels = wave ? toLevels(wave) : new Uint8Array(length), pics = [], fields = []; wave = null;
    for (let i = 0; i < n; i++) {
      if (stop) throw 0; const pic = next(await frame(from + i / every + 0.001, kept)), p = whole && kept !== 'movie' ? spread(pic) : pic;
      if (whole) for (let k = i * each; k < (i + 1) * each; k++) fields.push(movieField(p, levels.subarray(k * MOVIE.samples), k)); if (!whole || n < 400) pics.push(p);
      $('bar').value = i + 1; if (i % 5 === 0) { say(`Picture ${i + 1} of ${n}`); await breathe(); }
    }
    files = []; $('screen').hidden = whole; $('theatre').hidden = !whole; $('plays').hidden = whole; $('plays-movie').hidden = !whole;
    if (whole) files.push({ name: `${clip.name}-${kept}.mvc`, blob: new Blob(fields, { type: 'application/octet-stream' }) });
    else for (let a = 0, k = 1; a < n; a += FULL, k++) {
      const rom = { cells: buildCellsFilm, lines: buildLinesFilm, wide: buildWideFilm }[kindOf](pics.slice(a, a + FULL), levels.subarray(a * HOLD * LOT, (a + FULL) * HOLD * LOT), { hold: HOLD });
      files.push({ name: `${clip.name}-${kept}${kindOf === 'lines' ? '-steady' : ''}${n > FULL ? `-${String(k).padStart(2, '0')}` : ''}.bin`, blob: new Blob([rom], { type: 'application/octet-stream' }), rom, flickers: kindOf !== 'lines' });
    }
    for (const f of files) f.at = URL.createObjectURL(f.blob);
    $('yourfilm').textContent = whole ? 'Your film' : files.length > 1 ? 'Your cartridges' : 'Your cartridge'; $('parts').hidden = $('all').hidden = files.length < 2; $('all').textContent = `Save all ${files.length}`;
    $('parts').replaceChildren(...files.map((f, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = `Part ${i + 1}`; b.onclick = () => choose(i); return b; }));
    window.made = { pics, levels, kind: whole ? 'film' : kindOf, names: files.map((f) => f.name), each };   // for tools/test-make.mjs
    if (whole) { offer(0); show = theatre(fields, levels); going = true; $('hold').hidden = false; $('hold').textContent = 'Pause'; } else if (!(await choose(0))) note += ' The emulator could not play it here, but you can save it and play it in Stella.';
    say(''); $('result').textContent = `${n} pictures, ${(n / every).toFixed(1)} seconds. ${note}`;
    $('done').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  } catch (e) { say(e ? `That did not work: ${e.message}.` : 'Stopped.', !!e); }
  busy = false; $('set').disabled = false; $('bar').hidden = true; marks();
}
$('make').onclick = make;
$('hold').onclick = async () => { const it = show || tv; $('hold').disabled = true; await (going ? it.pause() : it.resume()); going = !going; $('hold').textContent = going ? 'Pause' : 'Play'; $('hold').disabled = false; };
$('mute').onclick = () => { const on = $('mute').getAttribute('aria-pressed') !== 'true'; $('mute').setAttribute('aria-pressed', on); $('mute').textContent = `Sound: ${on ? 'on' : 'off'}`; tv?.setVolume(on ? LOUD : 0); show?.loud(); };
addEventListener('resize', () => { if (!show) tv?.resize(); });
marks();
