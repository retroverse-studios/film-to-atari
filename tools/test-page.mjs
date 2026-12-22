// Opens the page in Chrome with no window, at desk and phone sizes. The horse must play, hold and
// go on, with the picture on screen being one from the film. Then every other
// cartridge is chosen, and must show its own pictures and play its own sound. Give a folder to save screenshots in.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync as run } from 'node:child_process';
import { chrome } from '../../picture-cart/tools/chrome.mjs';

const TYPES = { html: 'text/html', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', js: 'text/javascript' }, shots = process.argv[2];
const server = http.createServer((q, a) => {
  const f = path.join('site', q.url === '/' ? 'index.html' : q.url.split('?')[0]);
  if (!fs.existsSync(f)) { a.writeHead(404); return a.end(); }
  a.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] ?? 'application/octet-stream' }); a.end(fs.readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const home = `http://127.0.0.1:${server.address().port}/`, bad = [], ok = (yes, what) => { console.log(yes ? 'ok  ' : 'FAIL', what); if (!yes) bad.push(what); };
const raw = (args, input) => run('magick', [...args, '-depth', '8', 'rgb:-'], { input, maxBuffer: 1 << 26 });
const film = raw(['site/img/stride.png']);
// Which of the eleven pictures the screen shows, and the share of its 40 x 192 blocks that differ
async function screen(c) {
  const clip = await c.js('(()=>{const r=document.querySelector(".screen").getBoundingClientRect();return{x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height,scale:2}})()');
  const png = Buffer.from((await c.send('Page.captureScreenshot', { format: 'png', clip, captureBeyondViewport: true })).data, 'base64'), seen = raw(['-', '-filter', 'point', '-resize', '160x192!'], png);
  let best = [-1, 1];
  for (let k = 0; k < 11; k++) { let off = 0; for (let y = 1; y < 191; y++) for (let x = 0; x < 40; x++) { const a = (y * 160 + x * 4 + 2) * 3, b = (y * 1760 + k * 160 + x * 4 + 2) * 3; if (Math.abs(seen[a] - film[b]) + Math.abs(seen[a + 1] - film[b + 1]) + Math.abs(seen[a + 2] - film[b + 2]) > 90) off++; } if (off / 7600 < best[1]) best = [k, off / 7600]; }
  return best;
}
// The same for a film with sound: which of its pictures the screen is most like, and how unlike it
// is: 0 is the same. The page shows the average of two TV frames of a sharp film, so when
// the picture changes there is half of each.
async function nearest(c, rgb, sharp) {
  const clip = await c.js('(()=>{const r=document.querySelector(".screen").getBoundingClientRect();return{x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height,scale:2}})()');
  // The page shows a sharp film 1.6 times larger: 96 of 160 x 1.6, and 116 of 192 x 1.6, of the box
  const [w, h] = sharp ? [96, 116] : [40, 192], [bw, bh] = sharp ? [100, 120] : [40, 192], left = (bw - w) / 2, top = (bh - h) / 2;
  const got = raw(['-', '-filter', 'box', '-resize', `${bw}x${bh}!`], Buffer.from((await c.send('Page.captureScreenshot', { format: 'png', clip, captureBeyondViewport: true })).data, 'base64'));
  const grey = (b, i) => b[i] * 0.3 + b[i + 1] * 0.59 + b[i + 2] * 0.11, a = []; for (let y = 2; y < h - 2; y++) for (let x = 0; x < w; x++) a.push(grey(got, ((y + top) * bw + x + left) * 3));
  const flat = (l) => { const m = l.reduce((s, v) => s + v, 0) / l.length, d = l.map((v) => v - m), n = Math.hypot(...[d.reduce((s, v) => s + v * v, 0) ** 0.5]); return d.map((v) => v / (n || 1)); }, A = flat(a);
  // Picture k, or for a sharp film the moment it changes to `then`: 8 columns from one, 8 from the other, or 16 and 16 for Colour cells
  const each = w * h * 3, count = rgb.length / each, unlike = (k, then = k, side = 0) => { const b = []; for (let y = 2; y < h - 2; y++) for (let x = 0; x < w; x++) b.push(grey(rgb, (((x >> (sharp === 'cells' ? 4 : 3)) & 1) === side ? k : then) * each + (y * w + x) * 3)); return 1 - flat(b).reduce((s, v, i) => s + v * A[i], 0); };
  let best = [-1, 2]; for (let k = 0; k < count; k++) { const off = unlike(k); if (off < best[1]) best = [k, off]; }
  const [k] = best, by = (n) => (k + n + count) % count;
  if (sharp) for (const [from, to] of [[by(-1), k], [k, by(1)]]) for (const side of [0, 1]) best[1] = Math.min(best[1], unlike(from, to, side));
  return best;
}
// Keeps what the page sends to the loudspeaker
const TAP = `(()=>{const go=AudioNode.prototype.connect;AudioNode.prototype.connect=function(to,...r){if(to instanceof AudioDestinationNode&&!this.tapped){this.tapped=true;const p=this.context.createScriptProcessor(4096,1,1);p.onaudioprocess=(e)=>{if(window.keep)window.keep.push(...e.inputBuffer.getChannelData(0));};go.call(this,p);go.call(p,to);window.rate=this.context.sampleRate;}return go.call(this,to,...r);};})()`;
// How well it matches the film's own sound: 1 is the same. Which film it is, the pictures have shown.
// Judged in pieces of an eighth of a second, and the middle score taken, because a busy
// computer makes the emulator skip a moment, and a piece with a skip in it matches nothing.
const sounds = Object.fromEntries(fs.readdirSync('site/carts').filter((n) => /^[^.].*\.bin$/.test(n) && n !== 'horse.bin').map((n) => { const w = fs.readFileSync('build/' + n.replace('.bin', '.wav')); return [n.slice(0, -4), { rate: w.readUInt32LE(24), all: Float32Array.from(w.subarray(44), (v) => v - 128) }]; }));
function match(x, w) {
  const N = x.length, xm = x.reduce((s, v) => s + v, 0) / N, xx = x.reduce((s, v) => s + (v - xm) ** 2, 0); let best = 0; if (xx < 1) return 0;
  for (let o = 0; o < w.length; o++) { let xy = 0, y1 = 0, yy = 0; for (let i = 0, j = o; i < N; i++, j++) { if (j === w.length) j = 0; const y = w[j]; xy += (x[i] - xm) * y; y1 += y; yy += y * y; } const v = yy - (y1 * y1) / N; if (v > 1) best = Math.max(best, Math.abs(xy) / Math.sqrt(xx * v)); }
  return best;
}
async function listen(c, id) {
  await c.js('window.keep=[]'); await c.until('window.keep.length > window.rate * 0.9', 5000);
  const got = await c.js('(()=>{const k=window.keep;window.keep=null;return{rate:window.rate,k:k.map((v)=>Math.round(v*1e4))}})()'), rate = sounds[id].rate, step = got.rate / rate, a = [];
  for (let i = 0; (i + 1) * step < got.k.length; i++) { let s = 0, n = 0; for (let j = Math.floor(i * step); j < (i + 1) * step; j++) { s += got.k[j]; n++; } a.push(s / n); }
  const size = Math.round(rate / 8), pieces = Array.from({ length: Math.min(5, Math.floor(a.length / size)) }, (_, k) => Float32Array.from(a.slice(k * size, (k + 1) * size)));
  const own = pieces.map((x) => match(x, sounds[id].all)).sort((p, q) => p - q); return { mid: own[own.length >> 1], worst: own[0] };
}
async function others(name, size, ids) {
  const c = await chrome('about:blank', size); await c.send('Emulation.setScrollbarsHidden', { hidden: true }); /* or a screenshot shifts the page by its width */ await c.send('Page.addScriptToEvaluateOnNewDocument', { source: TAP }); await c.send('Page.navigate', { url: home });
  try {
    await c.until('document.getElementById("scene")?.dataset.playing === "horse"', 15000);
    for (const id of ids) {
      const t = `${name}, ${id}: `, film = id.startsWith('horse') ? 'horse' : id.replace(/-(steady|cells|edges|two-tone)$/, '');
      await c.js(`document.querySelector('#list [data-id="${film}"]').click()`); if (film !== id) await c.js(`document.querySelector('#which [data-id="${id}"]').click()`);
      ok(await c.until(`document.getElementById("scene").dataset.playing === "${id}" && !document.getElementById("hold").disabled`, 15000), t + 'it starts'); await c.wait(1200);
      const rgb = fs.readFileSync(`build/${id}.rgb`), seen = new Set(), offs = []; for (let i = 0; i < 7; i++) { const [k, off] = await nearest(c, rgb, film !== 'horse' && (id.endsWith('-cells') ? 'cells' : true)); seen.add(k); offs.push(off); await c.wait(90); }
      offs.sort((a, b) => a - b);                            // the middle one: a busy computer drops a frame now and then. On a phone thin lines are shrunk unevenly
      ok(seen.size > 2 && offs[3] < (size.mobile ? 0.1 : 0.02), `${t}it shows its pictures (${[...seen].join(' ')}; ${offs[3].toFixed(3)} unlike, at worst ${offs[6].toFixed(3)})`);
      const like = await listen(c, id); ok(like.mid > 0.8, `${t}the sound is right (${like.mid.toFixed(2)}, worst piece ${like.worst.toFixed(2)})`);
      ok(await c.js(film === 'horse' ? 'document.getElementById("pair").hidden' : `!document.getElementById("pair").hidden && ["was", "is"].every((n) => { const i = document.getElementById(n); return i.complete && i.naturalWidth && i.src.includes("/${film}"); })`), t + 'the frame beside the original is its own');
      if (film !== 'horse') {
        await c.js('document.getElementById("hold").click()'); await c.wait(300); await c.js('dispatchEvent(new Event("resize"))'); await c.wait(300); const [k, off] = await nearest(c, rgb, id.endsWith('-cells') ? 'cells' : true);
        ok(off < (size.mobile ? 0.12 : 0.05), `${t}on Pause, after the window changes size, the picture is whole (${k}, ${off.toFixed(3)})`); await c.js('document.getElementById("hold").click()'); await c.wait(300);
      }
      if (shots) await c.shot(path.join(shots, `${name}-${id}.png`));
    }
    await c.js('document.getElementById("sound").click(); window.keep=[]'); await c.wait(600); await c.js('window.keep=[]'); await c.wait(500);
    ok(await c.js('window.keep.length > 1000 && Math.max(...window.keep.slice(-5000).map(Math.abs)) < 0.001'), name + ': Sound: off is silent');
    ok(!c.errors.length, name + ': no errors ' + c.errors.join(' '));
  } finally { await c.close(); }
}
async function visit(name, size) {
  const c = await chrome(home, size), press = () => c.js('document.getElementById("hold").click()');
  try {
    ok(await c.until('document.getElementById("hold").textContent === "Pause" && !document.getElementById("hold").disabled && !document.getElementById("live").hidden', 15000), name + ': it starts');
    await c.wait(500);
    const seen = new Set(); let worst = 0; for (let i = 0; i < 8; i++) { const [k, off] = await screen(c); seen.add(k); worst = Math.max(worst, off); await c.wait(70); }
    ok(seen.size > 2, `${name}: the horse moves (${[...seen].join(' ')})`); ok(worst < 0.04, `${name}: it shows the film's pictures (${(worst * 100).toFixed(1)}% of blocks off at worst)`);
    await press(); await c.wait(400); const a = await screen(c); await c.wait(400); const b = await screen(c); ok(a[0] === b[0], name + ': Pause holds it');
    if (shots) await c.shot(path.join(shots, name + '.png'), true);
    await press(); await c.wait(300); const on = new Set(); for (let i = 0; i < 6; i++) { on.add((await screen(c))[0]); await c.wait(70); } ok(on.size > 1, name + ': Play carries on');
    ok(await c.js('[...document.images].every((i) => i.closest("[hidden]") || (i.complete && i.naturalWidth))'), name + ': every picture loads');
    ok(await c.js('document.documentElement.scrollWidth <= innerWidth'), name + ': no sideways scroll');
    for (const h of new Set(await c.js('[...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")).filter((h) => !/^https?:/.test(h))'))) ok(h[0] === '#' ? await c.js(`!!document.querySelector(${JSON.stringify(h)})`) : fs.existsSync(path.join('site', h)), `${name}: link ${h}`);
    ok(c.asked.every((u) => u.startsWith(home) || /^(data|blob):/.test(u)), name + ': nothing asked for outside'); ok(!c.errors.length, name + ': no errors ' + c.errors.join(' '));
  } finally { await c.close(); }
}
try { await Promise.all([visit('desk', { width: 1280, height: 900 }), visit('phone', { width: 390, height: 844, mobile: true }), others('desk', { width: 1280, height: 900 }, ['dance', 'moon', 'horse-gallop', 'horse-song']), others('phone', { width: 390, height: 844, mobile: true }, ['train', 'fantasmagorie', 'gertie', 'moon-steady']), others('desk', { width: 1280, height: 900 }, ['duck', 'gertie-steady', 'bunny', 'bunny-cells', 'train-cells', 'gertie-edges', 'dance-two-tone'])]); } finally { server.close(); }
for (const f of fs.readdirSync('site/carts').filter((n) => /^[^.].*\.bin$/.test(n))) ok(fs.readFileSync('site/carts/' + f).equals(fs.readFileSync('build/' + f)), f + ' on the page is the one tested');
if (bad.length) process.exit(1);
