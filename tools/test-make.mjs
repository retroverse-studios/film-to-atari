// Uses the page that makes a film as a visitor would, in Chrome with no window: gives it a clip,
// chooses a look, makes a cartridge and saves it. Then plays the saved file in the emulator, where every
// pixel and every sample must be the ones the page meant. Give a clip and a folder to only take
// screenshots of that clip instead.
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync as run } from 'node:child_process';
import { chrome } from '../../picture-cart/tools/chrome.mjs';
import { RATE } from '../src/film.js';
import { MOVIE, readField } from '../src/moviecart.js';
import { watchWide } from '../test/watch.mjs';

const TYPES = { html: 'text/html', css: 'text/css', svg: 'image/svg+xml', js: 'text/javascript', mp4: 'video/mp4' }, [given, shots] = process.argv.slice(2);
const server = http.createServer((q, a) => { const f = path.join('site', q.url.split('?')[0]); if (!fs.existsSync(f)) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] ?? 'application/octet-stream' }); a.end(fs.readFileSync(f)); });
await new Promise((r) => server.listen(0, '127.0.0.1', r));
// ONLY='cells' tries just those with that in their name
const skip = (name) => process.env.ONLY && !name.includes(process.env.ONLY);
// All of them to the end, even if one breaks, so that each closes its own Chrome
const all = async (list) => { for (const r of await Promise.allSettled(list)) if (r.status === 'rejected') ok(false, r.reason?.message ?? String(r.reason)); };
const home = `http://127.0.0.1:${server.address().port}/`, bad = [], ok = (yes, what) => { console.log(yes ? 'ok  ' : 'FAIL', what); if (!yes) bad.push(what); };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'film-make-')), DESK = { width: 1280, height: 900 }, PHONE = { width: 390, height: 844, mobile: true };
const ready = (c) => c.until('+document.getElementById("looks").dataset.ready > 0 && !document.getElementById("make").disabled', 40000);
const set = (c, id, v) => c.js(`(()=>{const e=document.getElementById(${JSON.stringify(id)});if(e.type==='radio'||e.type==='checkbox')e.click();else{e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}))}})()`);
const settle = async (c) => { await c.wait(300); await ready(c); };

// A white ball crossing a dark hall with a 440 Hz tone, then with the tone gone
function clip(name, ...codec) { return ball(3, name, ...codec); }
function ball(long, name, ...codec) { const to = path.join(tmp, name); run('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `color=0x202428:s=640x360:r=25:d=${long},geq=lum='if(lt(hypot(X-100-140*mod(T,3),Y-180),70),235,lum(X,Y))':cb=128:cr=128`, '-f', 'lavfi', '-i', `sine=440:r=44100:d=${long}`, '-shortest', ...codec, to]); return to; }
// The clip beside what was made: the ball must be at the same place in both, by a picture of the page.
// speed: how much of the picture's width it crosses in a second
async function beside(c, t, made, speed) {
  const rect = (id) => c.js(`(()=>{const r=document.getElementById("${id}").getBoundingClientRect();return {x:Math.round(r.x+scrollX),y:Math.round(r.y+scrollY),w:Math.floor(r.width),h:Math.floor(r.height)}})()`);
  await c.js('document.getElementById("beside").click()'); await c.wait(2500); const [a, b] = [await rect(made), await rect('reel')], offs = [], f = path.join(tmp, t.replace(/\W/g, '') + '.png');
  const box = made === 'live' ? await c.js('(()=>{const r=document.querySelector("#screen .screen").getBoundingClientRect();return {x:Math.round(r.x+scrollX),y:Math.round(r.y+scrollY),w:Math.floor(r.width),h:Math.floor(r.height)}})()') : a;
  ok(Math.abs(box.w - b.w) < 3 && Math.abs(box.h - b.h) < 3 && (Math.abs(box.y - b.y) < 3 ? b.x >= box.x + box.w : b.y >= box.y + box.h), t + 'the clip beside it is the same size');
  const ball = ({ x, y, w, h }) => { const d = run('magick', [f, '-crop', `${w}x${h}+${x}+${y}`, '+repage', '-colorspace', 'gray', '-depth', '8', 'gray:-'], { maxBuffer: 1 << 26 }), top = d.reduce((m, v) => Math.max(m, v), 0), most = Uint8Array.from(d).sort()[d.length >> 1], over = Math.max(top * 0.6, (most + top) / 2); let s = 0, n = 0; if (top > 90) d.forEach((v, i) => { if (v > over) { s += i % w; n++; } }); return n > w * h * 0.01 && n < w * h * 0.4 ? s / n / w : null; };
  for (let i = 0; i < 12; i++) { await c.shot(f, true); const p = ball(box), q = ball(b); if (p !== null && q !== null) offs.push((p - q) / speed); await c.wait(170); }
  offs.sort((p, q) => p - q); ok(offs.length > 3 && Math.abs(offs[offs.length >> 1]) < 0.2, `${t}and in step (${offs.map((o) => o.toFixed(2)).join(' ')} seconds)`);
}
const still = async (c, t) => { const now = () => c.js('document.getElementById("reel").toDataURL()'); await c.js('document.getElementById("hold").click()'); await c.wait(500); const a = await now(); await c.wait(400); ok(a === await now(), t + 'Pause holds the clip too'); await c.js('document.getElementById("beside").click()'); ok(await c.js('document.getElementById("reelbox").hidden'), t + 'and it goes away again'); };
async function make(name, size, file, how) {
  if (skip(name)) return;
  const c = await chrome(home + 'make.html', size), t = name + ': ';
  try {
    await c.choose(file); ok(await ready(c), t + 'the clip opens'); await how.before?.(c, t); await settle(c);
    const sums = await c.js(`[...document.querySelectorAll('#looks button')].map((b)=>[...b.querySelectorAll('canvas')].map((v)=>v.toDataURL().length+v.toDataURL().slice(-60)).join())`);
    ok(new Set(sums).size === 11, t + 'the eleven looks differ');
    await c.js('document.getElementById("make").click()'); ok(await c.until('window.made && document.getElementById("done").hidden === false', 60000), t + 'it makes a cartridge');
    const made = await c.js('({pics:made.pics.map((p)=>({ink:[...p.ink],paper:[...(p.paper??[])],bits:[...p.bits].join("")})),levels:[...made.levels],kind:made.kind,hold:made.hold,behind:made.pics[0].behind,names:made.names,say:document.getElementById("result").textContent})');
    const all = made.names.length > 1; await c.js(`document.getElementById("${all ? 'all' : 'save'}").click()`); const pics = made.pics.map((p) => ({ ...p, behind: made.behind, bits: Uint8Array.from(p.bits, Number) })), levels = Uint8Array.from(made.levels), EACH = made.hold * 131;
    for (const [k, file] of made.names.entries()) {
      const saved = path.join(c.saved, file), mine = pics.slice(k * 254, (k + 1) * 254); for (let i = 0; i < 200 && !fs.existsSync(saved); i++) await c.wait(100); await c.wait(200);
      const rom = new Uint8Array(fs.readFileSync(saved)); let r = null; try { r = await watchWide(rom, mine, levels.slice(k * 254 * EACH, (k * 254 + mine.length) * EACH), made.hold, made.kind === 'blocks' ? 48 : 4, made.kind); } catch (e) { console.log(e.message); }
      ok(r, `${t}${file}, ${rom.length / 1024}K, plays right in the emulator (${mine.length} pictures)`);
    }
    how.after?.(made, pics, t); if (all) { await c.js('document.querySelector("#parts button:last-child").click()'); ok(await c.until(`document.getElementById("save").download === ${JSON.stringify(made.names.at(-1))} && document.querySelector("#parts button:last-child").getAttribute("aria-pressed") === "true" && !document.getElementById("hold").disabled`, 15000), t + 'another part can be chosen'); }
    ok(await c.until('document.getElementById("hold").textContent === "Pause" && !document.getElementById("hold").hidden', 15000), t + 'and on the page');
    await beside(c, t, 'live', 140 / (360 * 1.462)); ok(await c.js('document.documentElement.scrollWidth <= innerWidth'), t + 'no sideways scroll'); await still(c, t);
    ok(c.asked.every((u) => u.startsWith(home) || /^(data|blob):/.test(u)), t + 'nothing asked for outside'); ok(!c.errors.length, t + 'no errors ' + c.errors.join(' '));
  } finally { await c.close(); }
}
const tone = (levels, hz) => { const a = levels.slice(1000, 9000); return Math.hypot(...[Math.cos, Math.sin].map((g) => a.reduce((s, v, i) => s + (v - 7.5) * g((2 * Math.PI * hz * i) / RATE), 0))) / a.length; };
const middle = (p) => { let s = 0, n = 0; p.bits.forEach((b, i) => { if (b) { s += i % 96; n++; } }); return s / n; };
// A whole film: read back, the two fields of a picture must hold all of its dots, and nothing else
async function movie(name, size, file, look, shape) {
  if (skip(name)) return null;
  const c = await chrome(home + 'make.html', size), t = name + ': ';
  try {
    await c.choose(file); await ready(c); if (look !== 'movie') { await set(c, 'film'); await settle(c); } await c.js(`document.querySelector('#looks [data-id="${look}"]').click()`); await settle(c); if (shape) { await set(c, 'shape', shape); await settle(c); }
    ok(await c.js('document.getElementById("film").checked && document.getElementById("ways").hidden'), t + 'the page changes over');
    await c.js('document.getElementById("make").click()'); ok(await c.until('window.made && document.getElementById("done").hidden === false', 60000), t + 'it makes a film');
    const made = await c.js('({ink:made.pics.map((p)=>[...p.ink]),paper:made.pics.map((p)=>[...(p.paper??[])]),bits:made.pics.map((p)=>[...p.bits].join("")),levels:[...made.levels],name:made.names[0],each:made.each})'), L = made.bits[0].length / 80, n = made.bits.length * made.each;
    await c.js('document.getElementById("save").click()'); const saved = path.join(c.saved, made.name), long = n * MOVIE.field; for (let i = 0; i < 200 && !(fs.existsSync(saved) && fs.statSync(saved).size === long); i++) await c.wait(100);
    const b = new Uint8Array(fs.readFileSync(saved)), top = (192 - L) / 2; let wrong = b.length === long ? 0 : 1, lit = 0;
    for (let k = 0; k < n; k += 2) {
      const i = Math.floor(k / made.each), bits = made.bits[i], [a, z] = [k, k + 1].map((f) => readField(b.subarray(f * 4096, (f + 1) * 4096))); if (a.number !== k || z.number !== k + 1) wrong++;
      for (let y = 1; y < 192; y++) for (let x = 0; x < 80; x++) { const q = y - top, p = y * 80 + x, want = q < 0 || q >= L ? 0 : bits[q * 80 + x] === '1' ? made.ink[i][q * 10 + (x >> 3)] : (made.paper[i][q] ?? 0); lit += want > 0; if ((a.dots[p] || z.dots[p]) !== want || (a.dots[p] && z.dots[p])) wrong++; }
      if ([...a.sound, ...z.sound].some((v, q) => v !== made.levels[k * 262 + q])) wrong++;
    }
    ok(!wrong && lit > 1000, `${t}${made.name}, ${made.bits.length} pictures, every dot and sample is in the file (${wrong} wrong)`);
    const now = () => c.js('document.getElementById("stage").toDataURL()'), a = await now(); await c.wait(700); ok(a !== await now(), t + 'it plays on the page');
    await beside(c, t, 'stage', 140 / (360 * (look === 'blocks' ? 1.473 : !look.startsWith('movie') ? 1.218 : shape === 'wide' ? 1.473 : 0.736))); ok(await c.js('document.documentElement.scrollWidth <= innerWidth'), t + 'no sideways scroll with it');
    await c.js('document.getElementById("hold").click()'); await c.wait(300); const h = await now(); await c.wait(400); ok(h === await now(), t + 'Pause holds it');
    ok(await c.js('document.documentElement.scrollWidth <= innerWidth'), t + 'no sideways scroll'); ok(!c.errors.length, t + 'no errors ' + c.errors.join(' ')); return made;
  } finally { await c.close(); }
}
async function wrong() {
  if (skip('wrong')) return;
  const c = await chrome(home + 'make.html', DESK), f = path.join(tmp, 'notes.mp4'); fs.writeFileSync(f, 'not a film');
  try { await c.choose(f); ok(await c.until('/cannot open notes.mp4/.test(document.getElementById("say").textContent)', 10000), 'a file that is not a film: it says so'); ok(await c.js('document.getElementById("work").hidden'), 'and offers nothing to make');
    const slow = path.join(tmp, 'long.mp4'); run('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=gray:s=64x48:r=1:d=1260', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', slow]); await c.choose(slow); ok(await c.until('/over 20 minutes/.test(document.getElementById("say").textContent) && !document.getElementById("make").disabled', 20000), 'a clip of 21 minutes: it says there will be no sound');
    await c.js('document.getElementById("ours").click()'); ok(await c.until('/^Piano/.test(document.getElementById("sound").selectedOptions[0].text) && !document.getElementById("work").hidden && !document.getElementById("make").disabled', 20000), 'a visitor with no clip can try ours, with the piano');
    ok(await c.js('(()=>{const e=new Event("drop",{bubbles:true,cancelable:true});e.dataTransfer={files:[]};document.body.dispatchEvent(e);return e.defaultPrevented})()'), 'a clip dropped beside the box does not leave the page');
    // Stopping half way, then making it after all
    await c.choose(clip('again.mp4', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-an')); await ready(c); await c.js('(()=>{const b=document.getElementById("make"),bar=document.getElementById("bar");new MutationObserver((_,o)=>{if(bar.value>3){o.disconnect();b.click()}}).observe(document.getElementById("count"),{childList:true});b.click()})()');   // by the page itself, or a short clip can be done first
    ok(await c.until('document.getElementById("say").textContent === "Stopped." && document.getElementById("done").hidden', 10000), 'Stop stops it'); await set(c, 'long', '2'); await settle(c); await c.js('document.getElementById("make").click()');
    ok(await c.until('window.made && /silent/.test(document.getElementById("result").textContent)', 40000), 'a clip with no sound makes a silent film, and says so');
  } finally { await c.close(); }
}
try {
  if (given) for (const [name, size] of [['desk', DESK], ['phone', PHONE]]) {
    const c = await chrome(home + 'make.html', size); if (name === 'phone') await c.shot(path.join(shots, 'make-empty.png'), true); await c.choose(given); if (!(await ready(c))) throw new Error(await c.js('document.getElementById("say").textContent')); if (process.argv[4]) { await set(c, 'from', process.argv[4]); await settle(c); } await set(c, 'long', '4.2'); await settle(c);
    await c.js('document.getElementById("make").click()'); await c.until('window.made', 90000); await c.wait(2500); await c.shot(path.join(shots, `make-${name}.png`), true); console.log(await c.js('document.getElementById("result").textContent')); await c.close();
  } else {
    const moves = (_, pics, t) => { const x = pics.map(middle); ok(x.at(-1) - x[3] > 15 && x.every(Number.isFinite), t + `the ball crosses the picture (${x[3].toFixed(0)} to ${x.at(-1).toFixed(0)})`); };
    await all([
      make('desk, MP4, sharp', DESK, clip('My ball.mp4', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac'), { before: async (c, t) => { await set(c, 'long', '2'); await settle(c); const look = () => c.js(`document.querySelector('#looks [data-id=shaded] canvas').toDataURL()`), tick = async () => { await c.js('document.getElementById("lift").click()'); await c.wait(1500); }, up = await look(); await tick(); const down = await look(); await tick(); ok(up !== down && up === await look(), t + 'the dark clip is lifted, unless you say not to'); }, after(m, pics, t) { moves(m, pics, t); ok(m.names[0] === 'my-ball-bold.bin', t + 'named after the clip'); ok(tone(m.levels, 440) > 8 * Math.max(tone(m.levels, 415), tone(m.levels, 466)), t + 'the tone is still 440 Hz'); } }),
      make('phone, WebM, steady', PHONE, clip('ball.webm', '-c:v', 'libvpx', '-c:a', 'libopus'), { before: async (c) => { await set(c, 'long', '2'); await set(c, 'fine'); await c.js('document.getElementById("lift").click()'); await set(c, 'sound', '0'); await set(c, 'ink', '1'); await settle(c); await c.js('document.querySelector("#looks [data-id=shaded]").click()'); }, after(m, pics, t) { ok(m.kind === 'lines' && m.names[0] === 'ball-shaded-steady.bin', t + 'the steady kind'); ok(new Set(m.levels).size > 8, t + 'the piano plays'); } }),
      wrong(),
    ]);
    await all([
      make('desk, MP4, cells', DESK, clip('cells.mp4', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac'), { before: async (c) => { await set(c, 'long', '2'); await settle(c); await c.js('document.querySelector("#looks [data-id=cells]").click()'); await set(c, 'tint', '2'); await set(c, 'behind', '1'); }, after(m, _, t) { ok(m.behind === 4, t + 'dark grey behind the dots'); ok(m.pics.some((p) => p.ink.some((v) => v >= 16)), t + 'a tint gives a grey clip a colour'); ok(m.kind === 'cells' && m.names[0] === 'cells-cells.bin', t + 'the cells kind'); } }),
      movie('desk, MovieCart, tall', DESK, clip('tall.mp4', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac'), 'movie').then((m) => { if (!m) return; const f = (hz) => { const a = m.levels.slice(2000, 18000); return Math.hypot(...[Math.cos, Math.sin].map((g) => a.reduce((s, v, i) => s + (v - 7.5) * g((2 * Math.PI * hz * i) / MOVIE.rate), 0))); }; ok(f(440) > 8 * Math.max(f(415), f(466)), 'MovieCart: the tone is still 440 Hz'); }),
      movie('phone, whole film, two-tone', PHONE, clip('two.mp4', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac'), 'two-tone'),
      movie('desk, whole film, cells', DESK, clip('many.mp4', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-an'), 'cells'),
      make('desk, MP4, a set', DESK, ball(20, 'set.mp4', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac'), { before: async (c) => { await set(c, 'several'); await settle(c); await set(c, 'long', '30'); await settle(c); await c.js('document.querySelector("#looks [data-id=edges]").click()'); }, after(m, _, t) { ok(m.names.join() === 'set-edges-01.bin,set-edges-02.bin', t + 'two parts'); } }),
      make('phone, MP4, blocks', PHONE, clip('big.mp4', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac'), { before: async (c, t) => { await set(c, 'long', '2'); await settle(c); await c.js('document.querySelector("#looks [data-id=blocks]").click()'); ok(await c.js('document.getElementById("ways").hidden && !document.getElementById("big").hidden'), t + 'no choice of sharp or steady'); }, after(m, pics, t) { ok(m.kind === 'blocks' && m.names[0] === 'big-blocks.bin' && pics[0].bits.length === 40 * 192, t + 'the blocks kind'); ok(pics.every((p) => [...p.ink, ...p.paper].every((v) => v < 16)), t + 'a grey clip stays grey'); } }),
      movie('desk, whole film, blocks', DESK, clip('bigfilm.mp4', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-an'), 'blocks'),
      movie('desk, MovieCart, wide', DESK, clip('wide.mp4', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-an'), 'movie', 'wide'),
    ]);
    await all([
      ...[['four-own', 'aac'], ['four-colours', 'aac']].map(([id]) => make(`desk, MP4, ${id}`, DESK, clip(`${id}.mp4`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac'), { before: async (c, t) => { await c.js(`document.querySelector("#looks [data-id=${id}]").click()`); ok(await c.js('document.getElementById("ways").hidden && !document.getElementById("four").hidden'), t + 'says that it flickers more'); await set(c, 'long', '2'); await settle(c); }, after(m, pics, t) { ok(m.hold === 2 && m.kind === 'wide' && m.names[0] === `${id}-${id}.bin`, t + 'two pictures in turn'); } })),
      make('desk, MP4, four-tone set', DESK, ball(20, 'turns.mp4', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac'), { before: async (c) => { await set(c, 'several'); await settle(c); await set(c, 'long', '30'); await c.js('document.querySelector("#looks [data-id=four-tone]").click()'); await settle(c); }, after(m, _, t) { ok(m.names.length === 3, t + 'three parts for 20 seconds'); } }),
      movie('desk, MovieCart, four tones', DESK, clip('finefour.mp4', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac'), 'movie-four'),
      movie('desk, whole film, four-own', DESK, clip('ownfilm.mp4', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-an'), 'four-own'),
    ]);
  }
} finally { server.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
if (bad.length) process.exit(1);
