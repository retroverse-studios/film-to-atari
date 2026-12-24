// Turns a visitor's clip into a cartridge. Everything happens here in the browser: the clip is
// never sent anywhere.
import { CELLS, buildLinesFilm, buildCellsFilm, buildSoundFilm, buildWideFilm, LOT, MOST, RATE, WIDE } from '../src/film.js';
import { seen } from '../src/steady.js';
import { WORK } from '../src/prepare.js';
import { BEHIND, INKS, isFour, LOOKS, maker, TINTS, tint } from '../src/looks.js';
import { blend, fineTones } from '../src/tones.js';
import { cells } from '../src/cells.js';
import { lifting, liftEach, STRENGTH } from '../src/lift.js';
import { dots, theatre } from './theatre.js';
import { MOVIE, movieField, spread } from '../src/moviecart.js';
import { toLevels } from '../src/sound.js';
import { clipSound } from '../src/clip-sound.js';
import { play } from '../src/piano.js';
import { PALETTE } from '../../picture-cart/src/core/palette.js';
import { LOUD, mount, run, spent } from './tv.js';
import FILMS from '../films/films.json';

const $ = (id) => document.getElementById(id), HOLD = 4, SPEED = RATE / LOT / HOLD, SHAPE = 1.462;   // pictures a second; how wide a picture is for its height
const video = document.createElement('video'); video.muted = true; video.playsInline = true; video.preload = 'auto';
const work = Object.assign(document.createElement('canvas'), { width: WORK.wide, height: WORK.lines }), pen = work.getContext('2d', { willReadFrequently: true });
// What to make: 'one' cartridge, a 'set' of them, or the whole 'film' as a MovieCart file. Any look goes
// into any of them, but for the two kinds of Fine cells, which are only for a film. They have 30 pictures a second, or 15 with
// four tones, and two shapes, in lines out of 192. 1.767: how wide a dot is for its height
const out = () => document.querySelector('[name=out]:checked').value, film = () => out() === 'film', MOSTLY = { one: 17, set: 300, film: 600 }, FULL = MOST - 1;
const SHAPES = { wide: 96, tall: 192 }, lines = () => SHAPES[$('shape').value], movieShape = () => (MOVIE.wide * 1.767) / lines(), fine = (id) => id === 'movie' || id === 'movie-four', shape = (id = look) => (fine(id) ? movieShape() : SHAPE), pace = () => (look === 'movie' ? MOVIE.fields / 2 : film() ? MOVIE.fields / 4 : SPEED);
const TUNES = FILMS.filter((f) => f.tune).map((f) => f.tune);
let clip = null, look = 'bold', samples = [], turn = 0, busy = false, stop = false, tv = null, show = null, going = false, address = null;

const say = (text, bad) => { $('say').textContent = text; $('say').classList.toggle('bad', !!bad); };
const num = (id) => Number($(id).value), clock = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
// Four-tone and four colours show two pictures for each one of the clip, so a cartridge holds half as much
const turns = () => (isFour(look) ? 2 : 1), fits = () => FULL / turns();
const long = () => Math.min(Math.min(num('long'), MOSTLY[out()] / (out() === 'one' ? turns() : 1)), clip.long - num('from'));
const count = () => Math.max(1, Math.min(out() === 'one' ? fits() : Infinity, Math.floor(long() * pace())));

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
function draw(to, w, h, id = look, from = video, box = part(id)) { to.fillStyle = '#000'; to.fillRect(0, 0, w, h); to.imageSmoothingQuality = 'high'; const [x, y, a, b] = box, k = w / a, m = h / b, W = from.videoWidth, H = from.videoHeight; to.drawImage(from, 0, 0, W, H, -x * k, -y * m, W * k, H * m); }
// A moment of the clip, of the size and shape that a look needs
async function frame(t, id) {
  const [wide, tall] = sizeOf(id); if (work.width !== wide || work.height !== tall) { work.width = wide; work.height = tall; }
  await go(t); draw(pen, wide, tall, id); const d = pen.getImageData(0, 0, wide, tall).data, f = new Uint8Array(wide * tall * 3); for (let i = 0, j = 0; j < f.length; i += 4) { f[j++] = d[i]; f[j++] = d[i + 1]; f[j++] = d[i + 2]; } return f;
}
const how = () => ({ detail: num('detail'), round: $('round').checked, behind: BEHIND[num('behind')][1] });
const looker = (id) => (fine(id) ? (id === 'movie' ? cells : fineTones)({ from: [MOVIE.wide * 2, lines()], to: [MOVIE.wide, lines()], ...how() }) : maker(id, raised(id).map((f) => dyed(f, id)), { ...how(), ink: INKS[num('ink')], rows: steady(), film: film() }));
// The part of a frame with the clip in it, 0 to 1: zoomed out, it has black borders
const filled = (id) => { const [x, y, a, b] = part(id), z = (v) => Math.max(0, Math.min(1, v)); return [z(-x / a), z(-y / b), z((video.videoWidth - x) / a), z((video.videoHeight - y) / b)]; };
// The three moments for a look, with dark scenes lifted if that is asked for
const raised = (id) => { const all = samples.map((s) => (fine(id) ? s.movie : s.plain)); return $('lift').checked ? liftEach(all, ...sizeOf(id), STRENGTH[id], filled(id)).frames : all; };
const sizeOf = (id) => (fine(id) ? [MOVIE.wide * 2, lines()] : [WORK.wide, WORK.lines]);
// The other looks keep the clip's colours, and can be tinted instead
const inked = (id) => ['bold', 'edges', 'shaded', 'four-tone'].includes(id), dyed = (f, id) => (inked(id) ? f : tint(f, TINTS[num('tint')]));
const plain = (id) => !['cells', 'blocks', 'movie'].includes(id) && !isFour(id), whole = (id) => fine(id) || id === 'blocks', steady = () => !film() && kind() === 'lines';
const kind = () => document.querySelector('[name=kind]:checked').value;
// Half of the cells are lit in each TV frame
function paint(canvas, pic, id) {
  const w = WIDE.wide;
  if (pic.halves) {
    const dark = film() || fine(id), [a, b] = (dark && !fine(id) ? spread(pic) : pic).halves, W = dark ? MOVIE.wide : w, per = dark ? MOVIE.cells : 0, one = (p, x, y) => (p.bits[y * W + x] ? p.ink[per ? y * per + (x >> 3) : y >> 1] : p.paper?.[per ? y : y >> 1] ?? p.behind ?? 0);
    dots(canvas, W, a.bits.length / W, (x, y) => blend(a.paper?.[per ? y : y >> 1] ?? 0, one(a, x, y), one(b, x, y), dark));
  } else if (film() || id === 'movie') { const p = whole(id) ? pic : spread(pic), h = p.bits.length / MOVIE.wide; dots(canvas, MOVIE.wide, h, (x, y) => seen(0, p.bits[y * MOVIE.wide + x] ? p.ink[y * MOVIE.cells + (x >> 3)] : (p.paper?.[y] ?? p.behind ?? 0))); }
  else if (id === 'blocks') dots(canvas, 40, 192, (x, y) => PALETTE[(pic.bits[y * 40 + x] ? pic.ink[y] : pic.paper[y]) >> 1]);
  else if (id === 'cells') dots(canvas, w, WIDE.lines, (x, y) => { const back = y < CELLS.blank || y >= WIDE.lines - CELLS.blank ? 0 : pic.behind ?? 0; return seen(back, pic.bits[y * w + x] ? pic.ink[(y >> 1) * 4 + ((x >> 3) & 3)] : back); });
  else dots(canvas, w, WIDE.lines, (x, y) => { const r = y >> 1, on = pic.bits[y * w + x]; return steady() ? PALETTE[(on && ((x >> 3) & 1) === (y & 1) ? pic.ink[r] : pic.paper[r]) >> 1] : seen(pic.paper[r], on ? pic.ink[r] : pic.paper[r]); });
  const s = fine(id) ? movieShape() : film() && id !== 'blocks' ? SHAPE / 1.2 : SHAPE; canvas.style.aspectRatio = s; canvas.style.width = `${100 * Math.min(1, s / SHAPE)}%`;
}
// Three moments of the clip in each look
const cards = [...LOOKS, { id: 'movie', name: 'Fine cells', about: 'The most colour and detail, inspired by MovieCart. Whole film only' }, { id: 'movie-four', name: 'Fine cells, four tones', about: 'Smoother, but flickers more. Whole film only' }].map((l) => {
  const b = document.createElement('button'), name = document.createElement('strong'), about = document.createElement('span'), row = document.createElement('span'); row.className = 'row';
  const views = [0, 1, 2].map(() => Object.assign(document.createElement('canvas'), { width: WIDE.wide, height: WIDE.lines })); row.append(...views);
  b.type = 'button'; b.dataset.id = l.id; name.textContent = l.name; about.textContent = l.about; b.append(row, name, about);
  b.onclick = () => { look = l.id; if (fine(look) && !film()) { $('film').checked = true; refit(); } else { marks(); note(); thumbs(); } }; return { ...l, b, views };
});
$('looks').append(...cards.map((c) => c.b));
function marks() {
  for (const c of cards) c.b.setAttribute('aria-pressed', c.id === look); $('inks').hidden = !inked(look); $('tints').hidden = inked(look); $('shapes').hidden = !fine(look); $('behinds').hidden = look !== 'cells' && !fine(look); $('four').hidden = !isFour(look) || fine(look); $('finefour').hidden = look !== 'movie-four';
  $('ways').hidden = $('onscreen').hidden = film() || !plain(look); $('dark').hidden = film() || look !== 'cells'; $('big').hidden = film() || look !== 'blocks';
  for (const o of $('long').options) o.disabled = o.hidden = o.value > MOSTLY[out()];
  $('make').textContent = film() ? 'Make the film' : out() === 'set' ? 'Make the cartridges' : 'Make the cartridge';
}
const mega = (b) => `${(b / 1048576).toFixed(b < 1e7 ? 1 : 0)} MB`;
// How big it will be
function note() {
  const s = long(), n = count(), parts = Math.ceil(n / fits()); $('fromsay').textContent = `${clock(num('from'))} to ${clock(num('from') + s)}`;
  $('size').textContent = film() ? `One file of ${mega(Math.floor(n / pace() * MOVIE.fields) * MOVIE.field)}` : parts > 1 ? `${parts} cartridges of up to 512K` : `One cartridge of ${romSize(n * turns())}K`;
}
const romSize = (n) => { let k = 32; while (k < (n + 1) * 2) k *= 2; return k; };
function looks() { for (const c of cards) raised(c.id).forEach((f, i) => { paint(c.views[i], looker(c.id)(dyed(f, c.id)), c.id); }); }
const views = [...$('yours').querySelectorAll('canvas')];
// The three moments as they are in the clip. A film in any look but Fine cells and Blocks loses 8 dots of 96 at each side
async function thumbs() {
  const mine = ++turn, cut = film() && !whole(look) ? 1.2 : 1; if (busy || !clip) return;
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
function refit() { if (!film() && fine(look)) look = 'cells'; if (num('long') > MOSTLY[out()] || (was === 'one' && num('long') === 17)) $('long').value = { one: 17, set: 60, film: 60 }[out()]; was = out(); marks(); refresh(); }
let soon = 0; const later = (f) => () => { clearTimeout(soon); soon = setTimeout(f, 180); };
for (const id of ['one', 'several', 'film']) $(id).addEventListener('input', refit);
for (const id of ['from', 'long', 'shape', 'zoom', 'across', 'down']) $(id).addEventListener('input', later(refresh));
for (const id of ['detail', 'ink', 'tint', 'behind', 'round', 'lift', 'flick', 'fine']) $(id).addEventListener('input', later(() => samples.length && looks()));
$('behind').append(...BEHIND.map(([n], i) => new Option(n, i))); $('ink').append(...INKS.map(([n], i) => new Option(n, i))); $('tint').append(...TINTS.map(([n], i) => new Option(n, i))); $('sound').append(...TUNES.map((t, i) => new Option(`Piano: ${t.name}`, i)));

async function open(file, sound = 'own') {
  if (!file || busy) return; reel.pause(); reel.removeAttribute('src'); shown = null; $('sound').value = sound; $('make').disabled = true; say(`Opening ${file.name}…`); clip = null; samples = []; turn++; $('work').hidden = $('done').hidden = true; tv?.pause?.(); show?.stop(); show = null; if (address) URL.revokeObjectURL(address);
  address = URL.createObjectURL(file);
  try {
    await new Promise((yes, no) => { video.onloadeddata = yes; video.onerror = () => no(new Error('')); video.src = address; video.load(); });
    if (!video.videoWidth) throw new Error('');
    // A recording made in a browser can lack its length until it has been played to the end
    if (!Number.isFinite(video.duration)) await new Promise((yes, no) => { const t = setTimeout(() => no(new Error('')), 15000); video.ondurationchange = () => { if (Number.isFinite(video.duration)) { clearTimeout(t); yes(); } }; video.currentTime = 1e7; });
  } catch { return say(`This browser cannot open ${file.name}. MP4 and WebM files usually work, but not some old ones.`, true); }
  clip = { file, long: video.duration, name: file.name.replace(/\.[^.]*$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'film' };
  $('from').max = Math.max(0, clip.long - 1); $('from').value = 0; $('zoom').value = 1; $('across').value = $('down').value = 0.5; $('detail').value = $('tint').value = $('behind').value = 0; $('round').checked = false; $('lift').checked = true;
  say(''); await refresh(); if (tooLong()) say('This clip is over 20 minutes or 600 MB, too big for this page to read its sound. The film will be silent unless you cut the clip down first, or choose a piano tune.');
}
$('file').onchange = () => open($('file').files[0]);
// A clip dropped anywhere on the page counts: a browser would leave the page to show it
for (const n of ['dragover', 'dragleave', 'drop']) addEventListener(n, (e) => { e.preventDefault(); $('drop').classList.toggle('over', n === 'dragover'); if (n === 'drop') open(e.dataTransfer.files[0]); });

// For a visitor with no clip at hand: Bert the Turtle, to a piano tune, as that copy has no sound
$('ours').onclick = async () => {
  if (busy) return; say('Fetching Bert…');
  try { const got = await fetch('film/duck.mp4'); if (!got.ok) throw 0; await open(new File([await got.blob()], 'bert-the-turtle.mp4', { type: 'video/mp4' }), String(TUNES.indexOf(FILMS.find((f) => f.id === 'moon').tune))); } catch { say('The film did not arrive.', true); }
};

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
// One of the files made: ready to save, and if it is a cartridge, on the screen
let files = [];
function offer(i) { const f = files[i]; $('save').href = f.at; $('save').download = f.name; $('save').textContent = `Save ${f.name} (${f.rom ? `${f.blob.size / 1024}K` : mega(f.blob.size)})`; $('done').hidden = false; [...$('parts').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); }
async function choose(i) {
  offer(i); shown = { ...cast, from: cast.from + i * cast.fits / cast.every, long: Math.min(cast.fits, cast.n - i * cast.fits) / cast.every }; $('hold').hidden = false; $('hold').disabled = true;
  $('screen').classList.toggle('sharp', files[i].sharp);   // these leave the edges of the screen empty, so the middle is shown larger
  try { tv ||= mount($('live')); if (going) await tv.pause(); await run(tv, files[i].rom, files[i].flickers); tv.resize(); going = true; $('hold').textContent = 'Pause'; $('hold').disabled = false; return true; } catch { $('hold').hidden = true; return false; }
}
$('all').onclick = async () => { for (const f of files) { Object.assign(document.createElement('a'), { href: f.at, download: f.name }).click(); await new Promise((r) => setTimeout(r, 400)); } };
// Lets the page answer for a moment. Not by setTimeout, which a browser holds back to one a second in a tab
// that is out of sight
const door = new MessageChannel(), waiting = []; door.port1.onmessage = () => waiting.shift()?.();
const breathe = () => new Promise((r) => { waiting.push(r); door.port2.postMessage(0); });
const left = (s) => (s < 50 ? 'under a minute left' : `about ${Math.round(s / 60) || 1} minute${s >= 90 ? 's' : ''} left`);

// The clip beside what was made from it: the same part of it, cut and zoomed the same way whatever the
// sliders say now, and in step. shown: what is playing. cast: how all of it was made
const reel = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto' });
let beside = false, shown = null, cast = null, sought = 0, lead = 0;
const played = () => (show ? show.at() : spent()) % shown.long;
reel.addEventListener('seeked', () => { lead = Math.min(2, (performance.now() - sought) / 1000); });
function follow() {
  if (!beside || !shown || $('done').hidden || reel.readyState < 1 || reel.seeking) return;
  const off = shown.from + played() - reel.currentTime, since = performance.now() - sought;
  // A big clip can take a while to find its place, so it aims ahead by what the last time took
  if (Math.abs(off) > 1 || (Math.abs(off) > 0.2 && since > 1500)) { sought = performance.now(); reel.currentTime = Math.min(clip.long - 0.02, reel.currentTime + off + (going ? lead : 0)); return; }
  reel.playbackRate = Math.max(0.8, Math.min(1.25, 1 + off)); if (going && reel.paused && !reel.ended) reel.play().catch(() => {}); if (!going && !reel.paused) reel.pause();
}
setInterval(follow, 100);
// On a MovieCart the picture is a band across a tall screen, and any look but Fine cells and Blocks loses 8 dots of 96 at each side
function project() {
  if (beside && shown && !$('done').hidden) {
    const c = $('reel'), [w, h] = shown.whole ? [424, 576] : [636, 432], to = c.getContext('2d'); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    if (reel.readyState >= 2) { const tall = shown.whole ? Math.round((h * shown.lines) / MOVIE.lines) : h, wide = w * shown.cut; to.setTransform(1, 0, 0, 1, 0, 0); to.fillStyle = '#000'; to.fillRect(0, 0, w, h); to.setTransform(1, 0, 0, 1, (w - wide) / 2, (h - tall) / 2); draw(to, wide, tall, null, reel, shown.box); }
  }
  if (beside) requestAnimationFrame(project);
}
function pair() {
  $('show').classList.toggle('side', beside); $('show').classList.toggle('film', !!shown?.whole); $('reelbox').hidden = !beside; $('beside').textContent = beside ? 'Hide the clip' : 'Show the clip beside it';
  if (beside && shown && reel.getAttribute('src') !== address) { reel.src = address; reel.load(); } if (!beside) reel.pause(); if (!show) tv?.resize();
}
$('beside').onclick = () => { beside = !beside; pair(); if (beside) project(); };
addEventListener('beforeunload', (e) => { if (busy) e.preventDefault(); });
async function make() {
  if (busy) { stop = true; return; }
  busy = true; stop = false; $('make').textContent = 'Stop'; $('set').disabled = $('file').disabled = $('ours').disabled = true; reel.pause(); shown = null; $('bar').hidden = false; $('done').hidden = true; for (const f of files) URL.revokeObjectURL(f.at); let note = '';
  try {
    const n = count(), from = num('from'), every = pace(), all = film(), kept = look, next = looker(look), two = turns(), kindOf = two > 1 ? 'wide' : look === 'cells' || look === 'blocks' ? look : steady() ? 'lines' : 'wide'; $('bar').max = n;
    if (tv && going && !show) await tv.pause(); show?.stop(); show = null; going = false;
    cast = { from, every, n, fits: fits(), whole: all, box: part(kept), cut: all && !whole(kept) ? 1.2 : 1 };
    const each = MOVIE.fields / every, length = n * (all ? MOVIE.samples * each : HOLD * LOT), rate = all ? MOVIE.rate : RATE, want = $('sound').value; let wave = null;
    say('Making the sound…'); await breathe();
    if (want === 'own') [wave, note = ''] = await ownSound(from, length, rate); else if (want !== 'none') wave = play(TUNES[want], length, rate);
    const levels = wave ? toLevels(wave) : new Uint8Array(length), pics = [], fields = [], began = performance.now(); wave = null; say('Making the pictures…');
    // The lift looks ahead, so pictures come out of it a little later than they go in
    const up = $('lift').checked ? lifting(...sizeOf(kept), every, STRENGTH[kept], { grey: liftEach(samples.map((s) => (fine(kept) ? s.movie : s.plain)), ...sizeOf(kept), 0, filled(kept)).grey, box: filled(kept) }) : { push: (f) => [f], end: () => [] };
    let i = 0; const add = (f) => {
      const pic = next(dyed(f, kept)), p = all && !whole(kept) ? spread(pic) : pic, shows = p.halves ?? [p]; cast.lines ??= shows[0].bits.length / MOVIE.wide;
      if (all) for (let k = i * each; k < (i + 1) * each; k++) fields.push(movieField(shows[Math.floor(((k % each) * two) / each)], levels.subarray(k * MOVIE.samples), k)); if (!all || n < 400) pics.push(...shows); i++;
    };
    for (let i = 0; i < n; i++) {
      if (stop) throw 0; up.push(await frame(from + i / every + 0.001, kept)).forEach(add);
      $('bar').value = i + 1; if (i % 5 === 0) { const s = (performance.now() - began) / 1000; $('count').textContent = `Picture ${i + 1} of ${n}${s > 3 ? `, ${left((s / (i + 1)) * (n - i - 1))}` : ''}`; await breathe(); }
    }
    for (const f of up.end()) { if (stop) throw 0; add(f); await breathe(); }
    files = []; $('screen').hidden = all; $('theatre').hidden = !all; $('plays').hidden = all; $('plays-movie').hidden = !all;
    if (all) files.push({ name: `${clip.name}-${kept}.mvc`, blob: new Blob(fields, { type: 'application/octet-stream' }) });
    else for (let a = 0, k = 1; a < n * two; a += FULL, k++) {
      const rom = { blocks: buildSoundFilm, cells: buildCellsFilm, lines: buildLinesFilm, wide: buildWideFilm }[kindOf](pics.slice(a, a + FULL), levels.subarray(a * HOLD / two * LOT, (a + FULL) * HOLD / two * LOT), { hold: HOLD / two });
      files.push({ name: `${clip.name}-${kept}${kindOf === 'lines' ? '-steady' : ''}${n * two > FULL ? `-${String(k).padStart(2, '0')}` : ''}.bin`, blob: new Blob([rom], { type: 'application/octet-stream' }), rom, flickers: kindOf !== 'lines' && kindOf !== 'blocks', sharp: kindOf !== 'blocks' });
    }
    for (const f of files) f.at = URL.createObjectURL(f.blob);
    $('yourfilm').textContent = all ? 'Your film' : files.length > 1 ? 'Your cartridges' : 'Your cartridge'; $('parts').hidden = $('all').hidden = files.length < 2; $('all').textContent = `Save all ${files.length}`;
    $('parts').replaceChildren(...files.map((f, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = `Part ${i + 1}`; b.onclick = () => choose(i); return b; }));
    window.made = { pics, levels, kind: all ? 'film' : kindOf, names: files.map((f) => f.name), each: each / two, hold: HOLD / two };   // for tools/test-make.mjs
    if (all) { offer(0); shown = { ...cast, long: n / every }; show = theatre($('stage'), fields, levels, () => ($('mute').getAttribute('aria-pressed') === 'true' ? LOUD / 2 : 0)); going = true; $('hold').hidden = false; $('hold').textContent = 'Pause'; } else if (!(await choose(0))) note += ' The emulator could not play it here, but you can save it and play it in Stella.';
    pair(); say(''); $('result').textContent = `${n} pictures, ${(n / every).toFixed(1)} seconds. ${note}`;
    $('done').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  } catch (e) { say(e ? `That did not work: ${e.message}.` : 'Stopped.', !!e); }
  busy = false; $('count').textContent = ''; $('set').disabled = $('file').disabled = $('ours').disabled = false; $('bar').hidden = true; marks();
}
$('make').onclick = make;
$('hold').onclick = async () => { const it = show || tv; $('hold').disabled = true; await (going ? it.pause() : it.resume()); going = !going; $('hold').textContent = going ? 'Pause' : 'Play'; $('hold').disabled = false; };
$('mute').onclick = () => { const on = $('mute').getAttribute('aria-pressed') !== 'true'; $('mute').setAttribute('aria-pressed', on); $('mute').textContent = `Sound: ${on ? 'on' : 'off'}`; tv?.setVolume(on ? LOUD : 0); show?.loud(); };
addEventListener('resize', () => { if (!show) tv?.resize(); });
marks();
