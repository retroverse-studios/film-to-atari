// Turns a visitor's clip into a cartridge. Everything happens here in the browser: the clip is
// never sent anywhere.
import { buildLinesFilm, buildMiniFilm, buildWideFilm, LOT, MINI, MOST, RATE, WIDE } from '../src/film.js';
import { seen } from '../src/steady.js';
import { WORK } from '../src/prepare.js';
import { LOOKS, INKS, maker } from '../src/looks.js';
import { cells } from '../src/cells.js';
import { MOVIE, movieField, readField } from '../src/moviecart.js';
import { toLevels } from '../src/sound.js';
import { clipSound } from '../src/clip-sound.js';
import { play } from '../src/piano.js';
import { PALETTE } from '../../picture-cart/src/core/palette.js';
import { LOUD, mount, run } from './tv.js';
import FILMS from '../films/films.json';

const $ = (id) => document.getElementById(id), HOLD = 4, SPEED = RATE / LOT / HOLD, SHAPE = 1.462;   // pictures a second; how wide a picture is for its height
const video = document.createElement('video'); video.muted = true; video.playsInline = true; video.preload = 'auto';
const work = Object.assign(document.createElement('canvas'), { width: WORK.wide, height: WORK.lines }), pen = work.getContext('2d', { willReadFrequently: true });
// A MovieCart file: 30 pictures a second, and two shapes, in lines out of 192. 1.767: how wide a dot is for its height
const PACE = MOVIE.fields / 2, SHAPES = { wide: 96, tall: 192 }, film = () => $('movie').checked, lines = () => SHAPES[$('shape').value], shape = () => (film() ? (MOVIE.wide * 1.767) / lines() : SHAPE);
const TUNES = FILMS.filter((f) => f.tune).map((f) => f.tune);
let clip = null, look = 'bold', samples = [], turn = 0, busy = false, stop = false, tv = null, show = null, going = false, address = null;

const say = (text, bad) => { $('say').textContent = text; $('say').classList.toggle('bad', !!bad); };
const num = (id) => Number($(id).value), clock = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const long = () => Math.min(num(film() ? 'longer' : 'long'), clip.long - num('from'));
const count = () => (film() ? Math.max(1, Math.floor(long() * PACE)) : Math.max(1, Math.min(MOST - 1, Math.floor(long() * SPEED))));

// Goes to a moment in the clip, one at a time, and waits until its picture is there
let queue = Promise.resolve();
const go = (t) => (queue = queue.catch(() => {}).then(() => new Promise((yes, no) => {
  t = Math.max(0, Math.min(clip.long - 0.02, t)); if (Math.abs(video.currentTime - t) < 1e-4 && video.readyState >= 2) return yes();
  const late = setTimeout(() => done(new Error('the clip stopped answering')), 15000), done = (e) => { clearTimeout(late); video.removeEventListener('seeked', ok); e ? no(e) : yes(); }, ok = () => done();
  video.addEventListener('seeked', ok); video.currentTime = t;
})));
// Which part of the clip is used. Zoom 0 shows all of it, 1 fills the picture, and it goes to 3
function part() {
  const w = video.videoWidth, h = video.videoHeight, z = num('zoom'), fill = Math.min(w / shape(), h), all = Math.max(w / shape(), h), tall = z < 1 ? all + (fill - all) * z : fill / z, wide = tall * shape();
  return [(w - wide) * num('across'), (h - tall) * num('down'), wide, tall];
}
function draw(to, w, h) { to.fillStyle = '#000'; to.fillRect(0, 0, w, h); to.imageSmoothingQuality = 'high'; const [x, y, a, b] = part(), k = w / a, m = h / b; to.drawImage(video, 0, 0, video.videoWidth, video.videoHeight, -x * k, -y * m, video.videoWidth * k, video.videoHeight * m); }
async function frame(t, wide = WORK.wide, tall = WORK.lines) {
  if (work.width !== wide || work.height !== tall) { work.width = wide; work.height = tall; }
  await go(t); draw(pen, wide, tall); const d = pen.getImageData(0, 0, wide, tall).data, f = new Uint8Array(wide * tall * 3); for (let i = 0, j = 0; j < f.length; i += 4) { f[j++] = d[i]; f[j++] = d[i + 1]; f[j++] = d[i + 2]; } return f;
}
const grab = (t) => (film() ? frame(t, MOVIE.wide * 2, lines()) : frame(t));

const how = () => ({ detail: num('detail'), round: $('round').checked }), looker = (id) => maker(id, samples, { ...how(), ink: INKS[num('ink')], rows: kind() === 'lines' });
const movie = () => cells({ from: [MOVIE.wide * 2, lines()], to: [MOVIE.wide, lines()], ...how() });
const kind = () => document.querySelector('[name=kind]:checked').value;
// Half of a MovieCart's cells are lit in each TV frame, and a quarter of a Mini's
function dots(canvas, w, h, colour) { if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } const to = canvas.getContext('2d'), d = to.createImageData(w, h); for (let i = 0; i < w * h; i++) { const [r, g, b] = colour(i % w, (i / w) | 0); d.data.set([r, g, b, 255], i * 4); } to.putImageData(d, 0, 0); }
function paint(canvas, pic, id) {
  const steady = kind() === 'lines', w = WIDE.wide, lit = (x, r, wide) => (pic.bits[r * wide + x] ? pic.ink[(r * wide) / 8 + (x >> 3)] : 0);
  if (film()) dots(canvas, MOVIE.wide, lines(), (x, y) => seen(0, lit(x, y, MOVIE.wide)));
  else if (id === 'mini') dots(canvas, w, WIDE.lines, (x, y) => seen(0, ((x >> 3) & 1) === (y & 1) ? lit(x, y >> 1, MINI.wide) : 0));
  else dots(canvas, w, WIDE.lines, (x, y) => { const r = y >> 1, on = pic.bits[y * w + x]; return steady ? PALETTE[(on && ((x >> 3) & 1) === (y & 1) ? pic.ink[r] : pic.paper[r]) >> 1] : seen(pic.paper[r], on ? pic.ink[r] : pic.paper[r]); });
}
// Three moments of the clip in each look
const cards = LOOKS.map((l) => {
  const b = document.createElement('button'), name = document.createElement('strong'), about = document.createElement('span'), row = document.createElement('span'); row.className = 'row';
  const views = [0, 1, 2].map(() => Object.assign(document.createElement('canvas'), { width: WIDE.wide, height: WIDE.lines })); row.append(...views);
  b.type = 'button'; b.dataset.id = l.id; name.textContent = l.name; about.textContent = l.about; b.append(row, name, about);
  b.onclick = () => { look = l.id; marks(); }; return { ...l, b, views };
});
$('looks').append(...cards.map((c) => c.b));
function marks() { for (const c of cards) c.b.setAttribute('aria-pressed', c.id === look); $('inks').hidden = film() || ['colour', 'two-tone', 'mini'].includes(look);
  for (const e of document.querySelectorAll('.for-cart')) e.hidden = film(); for (const e of document.querySelectorAll('.for-movie')) e.hidden = !film(); $('ways').hidden = film() || look === 'mini'; $('dark').hidden = film() || look !== 'mini';
  $('make').textContent = film() ? 'Make the MovieCart file' : 'Make the cartridge'; for (const c of [...views, ...shown]) c.style.aspectRatio = shape(); }
function looks() { if (film()) samples.forEach((f, i) => paint(shown[i], movie()(f))); else for (const c of cards) samples.forEach((f, i) => paint(c.views[i], looker(c.id)(f), c.id)); }
const views = [...$('yours').querySelectorAll('canvas')], shown = [...$('shown').querySelectorAll('canvas')];
async function refresh() {
  if (!clip || busy) return; const mine = ++turn; $('make').disabled = true;
  $('fromsay').textContent = `${clock(num('from'))} to ${clock(num('from') + long())}`;
  try {
    const got = []; for (const [i, p] of [0.12, 0.5, 0.88].entries()) { const f = await grab(num('from') + long() * p); if (mine !== turn) return; got.push(f); views[i].width = Math.round(views[i].height * shape()); draw(views[i].getContext('2d'), views[i].width, views[i].height); }
    samples = got; looks(); $('work').hidden = false; $('make').disabled = false; $('looks').dataset.ready = mine;
  } catch (e) { if (mine === turn) say(`That did not work: ${e.message}.`, true); }
}
let soon = 0; const later = (f) => () => { clearTimeout(soon); soon = setTimeout(f, 180); };
for (const id of ['cart', 'movie', 'shape']) $(id).addEventListener('input', () => { marks(); samples = []; refresh(); });
for (const id of ['from', 'long', 'longer', 'zoom', 'across', 'down']) $(id).addEventListener('input', later(refresh));
for (const id of ['detail', 'ink', 'round', 'flick', 'fine']) $(id).addEventListener('input', later(() => samples.length && looks()));
$('ink').append(...INKS.map(([n], i) => new Option(n, i))); $('sound').append(...TUNES.map((t, i) => new Option(`Piano: ${t.name}`, i)));

async function open(file) {
  if (!file || busy) return; say(`Opening ${file.name}…`); clip = null; samples = []; turn++; $('work').hidden = $('done').hidden = true; tv?.pause?.(); show?.stop(); show = null; if (address) URL.revokeObjectURL(address);
  address = URL.createObjectURL(file);
  try {
    await new Promise((yes, no) => { video.onloadeddata = yes; video.onerror = () => no(new Error('')); video.src = address; video.load(); });
    if (!video.videoWidth) throw new Error('');
    // A recording made in a browser can lack its length until it has been played to the end
    if (!Number.isFinite(video.duration)) await new Promise((yes, no) => { const t = setTimeout(() => no(new Error('')), 15000); video.ondurationchange = () => { if (Number.isFinite(video.duration)) { clearTimeout(t); yes(); } }; video.currentTime = 1e7; });
  } catch { return say(`This browser cannot open ${file.name}. MP4 and WebM files usually work, but not some old ones.`, true); }
  clip = { file, long: video.duration, name: file.name.replace(/\.[^.]*$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'film' };
  $('from').max = Math.max(0, clip.long - 1); $('from').value = 0; $('zoom').value = 1; $('across').value = $('down').value = 0.5; $('detail').value = 0; $('round').checked = false;
  say(''); await refresh();
}
$('file').onchange = () => open($('file').files[0]);
for (const n of ['dragover', 'dragleave', 'drop']) $('drop').addEventListener(n, (e) => { e.preventDefault(); $('drop').classList.toggle('over', n === 'dragover'); if (n === 'drop') open(e.dataTransfer.files[0]); });

// The clip's own sound. Returns null, and says why, if there is none to be had
async function ownSound(from, length, to = RATE) {
  if (clip.long > 1200 || clip.file.size > 6e8) return [null, 'The clip is too long for this page to read its sound, so the film is silent. Cut it down first.'];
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
  const step = () => { const k = Math.min(file.length / 2 - 1, Math.floor(at() * PACE)); if (k !== last) { last = k; const [a, b] = [0, 1].map((f) => readField(file[k * 2 + f]).dots); dots($('stage'), MOVIE.wide, MOVIE.lines, (x, y) => seen(0, a[y * MOVIE.wide + x] || b[y * MOVIE.wide + x])); } loop = requestAnimationFrame(step); };
  let loop = 0; box.resume(); loud(); start(); step();
  return { loud, resize() {}, async pause() { from = at(); on = false; source.stop(); }, async resume() { on = true; start(); }, stop() { cancelAnimationFrame(loop); box.close(); } };
}
const breathe = () => new Promise((r) => setTimeout(r));
async function make() {
  if (busy) { stop = true; return; }
  busy = true; stop = false; $('make').textContent = 'Stop'; $('set').disabled = true; $('bar').hidden = false; $('done').hidden = true; let note = '';
  try {
    const n = count(), from = num('from'), mvc = film(), pace = mvc ? PACE : SPEED, lines = kind() === 'lines', next = mvc ? movie() : looker(look), pics = []; $('bar').max = n;
    if (tv && going && !show) await tv.pause(); show?.stop(); show = null; going = false;
    const length = n * (mvc ? MOVIE.samples * 2 : HOLD * LOT), rate = mvc ? MOVIE.rate : RATE, want = $('sound').value; let wave = null, saved, name;
    for (let i = 0; i < n; i++) { if (stop) throw 0; pics.push(next(await grab(from + i / pace + 0.001))); $('bar').value = i + 1; if (i % 5 === 0) { say(`Picture ${i + 1} of ${n}`); await breathe(); } }
    say('Making the sound…'); await breathe();
    if (want === 'own') [wave, note = ''] = await ownSound(from, length, rate); else if (want !== 'none') wave = play(TUNES[want], length, rate);
    const levels = wave ? toLevels(wave) : new Uint8Array(length); $('screen').hidden = mvc; $('theatre').hidden = !mvc; $('yourfilm').textContent = mvc ? 'Your film' : 'Your cartridge'; $('plays').hidden = mvc; $('plays-movie').hidden = !mvc;
    const ready = () => { URL.revokeObjectURL($('save').href); $('save').href = URL.createObjectURL(saved); $('save').download = name; $('save').textContent = `Save ${name} (${mvc ? `${(saved.size / 1048576).toFixed(1)} MB` : `${saved.size / 1024}K`})`; $('done').hidden = false; };
    if (mvc) {
      const file = pics.flatMap((p, i) => [0, 1].map((k) => movieField(p, levels.subarray((i * 2 + k) * MOVIE.samples), i * 2 + k))); name = `${clip.name}.mvc`; saved = new Blob(file, { type: 'application/octet-stream' });
      ready(); window.made = { pics, levels, name, movie: true }; show = theatre(file, levels); going = true; $('hold').hidden = false; $('hold').textContent = 'Pause';
    } else {
      const mini = look === 'mini', rom = (mini ? buildMiniFilm : lines ? buildLinesFilm : buildWideFilm)(pics, levels, { hold: HOLD }); name = `${clip.name}${mini ? '-mini' : lines ? '-steady' : ''}.bin`; saved = new Blob([rom], { type: 'application/octet-stream' });
      ready(); window.made = { pics, levels, kind: mini ? 'mini' : lines ? 'lines' : 'wide', name };   // for tools/test-make.mjs
      try { tv ||= mount($('live')); await run(tv, rom, mini || !lines); tv.resize(); going = true; $('hold').hidden = false; $('hold').textContent = 'Pause'; } catch { $('hold').hidden = true; note += ' The emulator could not play it here, but you can save it and play it in Stella.'; }
    }
    say(''); $('result').textContent = `${n} pictures, ${(n / pace).toFixed(1)} seconds. ${note}`;
    $('done').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  } catch (e) { say(e ? `That did not work: ${e.message}.` : 'Stopped.', !!e); }
  busy = false; $('set').disabled = false; $('bar').hidden = true; marks();
}
$('make').onclick = make;
$('hold').onclick = async () => { const it = show || tv; $('hold').disabled = true; await (going ? it.pause() : it.resume()); going = !going; $('hold').textContent = going ? 'Pause' : 'Play'; $('hold').disabled = false; };
$('mute').onclick = () => { const on = $('mute').getAttribute('aria-pressed') !== 'true'; $('mute').setAttribute('aria-pressed', on); $('mute').textContent = `Sound: ${on ? 'on' : 'off'}`; tv?.setVolume(on ? LOUD : 0); show?.loud(); };
addEventListener('resize', () => tv?.resize());
marks();
