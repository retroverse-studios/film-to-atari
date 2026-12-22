// Opens the page in Chrome with no window, at desk and phone sizes. The horse must play, hold and
// go on, with the picture on screen being one from the film. Give a folder to save screenshots in.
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
const film = raw(['site/img/horse.png']);
// Which of the eleven pictures the screen shows, and the share of its 40 x 192 blocks that differ
async function screen(c) {
  const clip = await c.js('(()=>{const r=document.querySelector(".screen").getBoundingClientRect();return{x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height,scale:2}})()');
  const png = Buffer.from((await c.send('Page.captureScreenshot', { format: 'png', clip, captureBeyondViewport: true })).data, 'base64'), seen = raw(['-', '-filter', 'point', '-resize', '160x192!'], png);
  let best = [-1, 1];
  for (let k = 0; k < 11; k++) { let off = 0; for (let y = 1; y < 191; y++) for (let x = 0; x < 40; x++) { const a = (y * 160 + x * 4 + 2) * 3, b = (y * 1760 + k * 160 + x * 4 + 2) * 3; if (Math.abs(seen[a] - film[b]) + Math.abs(seen[a + 1] - film[b + 1]) + Math.abs(seen[a + 2] - film[b + 2]) > 90) off++; } if (off / 7600 < best[1]) best = [k, off / 7600]; }
  return best;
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
    ok(await c.js('[...document.images].every((i) => i.complete && i.naturalWidth)'), name + ': every picture loads');
    ok(await c.js('document.documentElement.scrollWidth <= innerWidth'), name + ': no sideways scroll');
    for (const h of new Set(await c.js('[...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href")).filter((h) => !/^https?:/.test(h))'))) ok(h[0] === '#' ? await c.js(`!!document.querySelector(${JSON.stringify(h)})`) : fs.existsSync(path.join('site', h)), `${name}: link ${h}`);
    ok(c.asked.every((u) => u.startsWith(home) || /^(data|blob):/.test(u)), name + ': nothing asked for outside'); ok(!c.errors.length, name + ': no errors ' + c.errors.join(' '));
  } finally { await c.close(); }
}
try { await Promise.all([visit('desk', { width: 1280, height: 900 }), visit('phone', { width: 390, height: 844, mobile: true })]); } finally { server.close(); }
ok(fs.readFileSync('site/horse.bin').equals(fs.readFileSync('build/horse.bin')), 'the cartridge on the page is the one tested');
if (bad.length) process.exit(1);
