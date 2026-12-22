// Turns a visitor's clip into a cartridge. Everything happens here in the browser: the clip is
// never sent anywhere.
import { buildLinesFilm, buildWideFilm, LOT, MOST, RATE, WIDE } from '../src/film.js';
import { steadier, seen } from '../src/steady.js';
import { preparer, WORK } from '../src/prepare.js';
import { LOOKS, INKS, setUp } from '../src/looks.js';
import { toLevels } from '../src/sound.js';
import { clipSound } from '../src/clip-sound.js';
import { play } from '../src/piano.js';
import { PALETTE } from '../../picture-cart/src/core/palette.js';
import { LOUD, mount, run } from './tv.js';
import FILMS from '../films/films.json';

const $ = (id) => document.getElementById(id), HOLD = 4, SPEED = RATE / LOT / HOLD, SHAPE = 1.462;   // pictures a second; how wide a picture is for its height
const video = document.createElement('video'); video.muted = true; video.playsInline = true; video.preload = 'auto';
const work = Object.assign(document.createElement('canvas'), { width: WORK.wide, height: WORK.lines }), pen = work.getContext('2d', { willReadFrequently: true });
const TUNES = FILMS.filter((f) => f.tune).map((f) => f.tune);
let clip = null, look = 'bold', samples = [], turn = 0, busy = false, stop = false, tv = null, going = false, address = null;

const say = (text, bad) => { $('say').textContent = text; $('say').classList.toggle('bad', !!bad); };
const num = (id) => Number($(id).value), clock = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const long = () => Math.min(num('long'), clip.long - num('from'));
const count = () => Math.max(1, Math.min(MOST - 1, Math.floor(long() * SPEED)));

// Goes to a moment in the clip, one at a time, and waits until its picture is there
let queue = Promise.resolve();
const go = (t) => (queue = queue.catch(() => {}).then(() => new Promise((yes, no) => {
  t = Math.max(0, Math.min(clip.long - 0.02, t)); if (Math.abs(video.currentTime - t) < 1e-4 && video.readyState >= 2) return yes();
  const late = setTimeout(() => done(new Error('the clip stopped answering')), 15000), done = (e) => { clearTimeout(late); video.removeEventListener('seeked', ok); e ? no(e) : yes(); }, ok = () => done();
  video.addEventListener('seeked', ok); video.currentTime = t;
})));
// Which part of the clip is used. Zoom 0 shows all of it, 1 fills the picture, and it goes to 3
function part() {
  const w = video.videoWidth, h = video.videoHeight, z = num('zoom'), fill = Math.min(w / SHAPE, h), all = Math.max(w / SHAPE, h), tall = z < 1 ? all + (fill - all) * z : fill / z, wide = tall * SHAPE;
  return [(w - wide) * num('across'), (h - tall) * num('down'), wide, tall];
}
function draw(to, w, h) { to.fillStyle = '#000'; to.fillRect(0, 0, w, h); to.imageSmoothingQuality = 'high'; const [x, y, a, b] = part(), k = w / a, m = h / b; to.drawImage(video, 0, 0, video.videoWidth, video.videoHeight, -x * k, -y * m, video.videoWidth * k, video.videoHeight * m); }
async function frame(t) { await go(t); draw(pen, WORK.wide, WORK.lines); const d = pen.getImageData(0, 0, WORK.wide, WORK.lines).data, f = new Uint8Array(WORK.wide * WORK.lines * 3); for (let i = 0, j = 0; j < f.length; i += 4) { f[j++] = d[i]; f[j++] = d[i + 1]; f[j++] = d[i + 2]; } return f; }

const settings = (id) => { const s = setUp(id, samples, { detail: num('detail'), ink: INKS[num('ink')], round: $('round').checked }); return { ...s, look: { ...s.look, rows: kind() === 'lines' } }; };
const kind = () => document.querySelector('[name=kind]:checked').value;
function paint(canvas, pic) {
  const to = canvas.getContext('2d'), d = to.createImageData(WIDE.wide, WIDE.lines), lines = kind() === 'lines';
  for (let i = 0; i < pic.bits.length; i++) {
    const y = (i / WIDE.wide) | 0, r = y >> 1, own = !lines || (((i % WIDE.wide) >> 3) & 1) === (y & 1), c = lines ? PALETTE[(pic.bits[i] && own ? pic.ink[r] : pic.paper[r]) >> 1] : seen(pic.paper[r], pic.bits[i] ? pic.ink[r] : pic.paper[r]);
    d.data.set([...c, 255], i * 4);
  }
  to.putImageData(d, 0, 0);
}
// Three moments of the clip in each look
const cards = LOOKS.map((l) => {
  const b = document.createElement('button'), name = document.createElement('strong'), about = document.createElement('span'), row = document.createElement('span'); row.className = 'row';
  const views = [0, 1, 2].map(() => Object.assign(document.createElement('canvas'), { width: WIDE.wide, height: WIDE.lines })); row.append(...views);
  b.type = 'button'; b.dataset.id = l.id; name.textContent = l.name; about.textContent = l.about; b.append(row, name, about);
  b.onclick = () => { look = l.id; marks(); }; return { ...l, b, views };
});
$('looks').append(...cards.map((c) => c.b));
function marks() { for (const c of cards) c.b.setAttribute('aria-pressed', c.id === look); $('inks').hidden = look === 'colour'; }
function looks() { for (const c of cards) { const s = settings(c.id); samples.forEach((f, i) => paint(c.views[i], steadier(s.look)(preparer(s.prepare)(f)))); } }
const views = [...$('yours').querySelectorAll('canvas')];
async function refresh() {
  if (!clip || busy) return; const mine = ++turn; $('make').disabled = true;
  $('fromsay').textContent = `${clock(num('from'))} to ${clock(num('from') + long())}`;
  try {
    const got = []; for (const [i, p] of [0.12, 0.5, 0.88].entries()) { const f = await frame(num('from') + long() * p); if (mine !== turn) return; got.push(f); draw(views[i].getContext('2d'), views[i].width, views[i].height); }
    samples = got; looks(); $('work').hidden = false; $('make').disabled = false; $('looks').dataset.ready = mine;
  } catch (e) { if (mine === turn) say(`That did not work: ${e.message}.`, true); }
}
let soon = 0; const later = (f) => () => { clearTimeout(soon); soon = setTimeout(f, 180); };
for (const id of ['from', 'long', 'zoom', 'across', 'down']) $(id).addEventListener('input', later(refresh));
for (const id of ['detail', 'ink', 'round', 'flick', 'fine']) $(id).addEventListener('input', later(() => samples.length && looks()));
$('ink').append(...INKS.map(([n], i) => new Option(n, i))); $('sound').append(...TUNES.map((t, i) => new Option(`Piano: ${t.name}`, i)));

async function open(file) {
  if (!file || busy) return; say(`Opening ${file.name}…`); clip = null; samples = []; turn++; $('work').hidden = $('done').hidden = true; tv?.pause?.(); if (address) URL.revokeObjectURL(address);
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
async function ownSound(from, length) {
  if (clip.long > 1200 || clip.file.size > 6e8) return [null, 'The clip is too long for this page to read its sound, so the film is silent. Cut it down first.'];
  try {
    const box = new OfflineAudioContext(1, 1, 44100), all = await box.decodeAudioData(await clip.file.arrayBuffer()), rate = all.sampleRate, a = Math.floor(from * rate), n = Math.ceil((length / RATE + 0.1) * rate), wave = new Float32Array(n);
    for (let c = 0; c < all.numberOfChannels; c++) { const d = all.getChannelData(c); for (let i = 0; i < n && a + i < d.length; i++) wave[i] += d[a + i] / all.numberOfChannels; }
    if (!wave.some((v) => Math.abs(v) > 1e-4)) return [null, 'That part of the clip has no sound, so the film is silent.'];
    return [clipSound(wave, rate, RATE, length)];
  } catch { return [null, 'This browser found no sound in the clip, so the film is silent.']; }
}
const breathe = () => new Promise((r) => setTimeout(r));
async function make() {
  if (busy) { stop = true; return; }
  busy = true; stop = false; $('make').textContent = 'Stop'; $('set').disabled = true; $('bar').hidden = false; $('done').hidden = true; let note = '';
  try {
    const s = settings(look), first = preparer(s.prepare), next = steadier(s.look), n = count(), from = num('from'), lines = kind() === 'lines', pics = []; $('bar').max = n;
    if (tv && going) { await tv.pause(); going = false; }
    for (let i = 0; i < n; i++) { if (stop) throw 0; const f = await frame(from + i / SPEED + 0.001); pics.push(next(first(f))); $('bar').value = i + 1; if (i % 5 === 0) say(`Picture ${i + 1} of ${n}`); await breathe(); }
    say('Making the sound…'); await breathe();
    const length = n * HOLD * LOT, want = $('sound').value; let wave = null;
    if (want === 'own') [wave, note = ''] = await ownSound(from, length); else if (want !== 'none') wave = play(TUNES[want], length, RATE);
    const levels = wave ? toLevels(wave) : new Uint8Array(length), rom = (lines ? buildLinesFilm : buildWideFilm)(pics, levels, { hold: HOLD });
    const name = `${clip.name}${lines ? '-steady' : ''}.bin`; URL.revokeObjectURL($('save').href);
    $('save').href = URL.createObjectURL(new Blob([rom], { type: 'application/octet-stream' })); $('save').download = name; $('save').textContent = `Save ${name} (${rom.length / 1024}K)`;
    $('done').hidden = false; say(''); $('result').textContent = `${n} pictures, ${(n / SPEED).toFixed(1)} seconds. ${note}`;
    window.made = { pics, levels, lines, name };                                          // for tools/test-make.mjs
    try { tv ||= mount($('live')); await run(tv, rom, !lines); tv.resize(); going = true; $('hold').hidden = false; $('hold').textContent = 'Pause'; } catch { $('hold').hidden = true; $('result').textContent += ' The emulator could not play it here, but you can save it and play it in Stella.'; }
    $('done').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  } catch (e) { say(e ? `That did not work: ${e.message}.` : 'Stopped.', !!e); }
  busy = false; $('make').textContent = 'Make the cartridge'; $('set').disabled = false; $('bar').hidden = true;
}
$('make').onclick = make;
$('hold').onclick = async () => { $('hold').disabled = true; await (going ? tv.pause() : tv.resume()); going = !going; $('hold').textContent = going ? 'Pause' : 'Play'; $('hold').disabled = false; };
$('mute').onclick = () => { const on = $('mute').getAttribute('aria-pressed') !== 'true'; $('mute').setAttribute('aria-pressed', on); $('mute').textContent = `Sound: ${on ? 'on' : 'off'}`; tv?.setVolume(on ? LOUD : 0); };
addEventListener('resize', () => tv?.resize());
marks();
