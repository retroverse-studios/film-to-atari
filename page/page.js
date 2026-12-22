// The horse on the front page: the real cartridge, played by 6502.ts's Stellerator (MIT, Christian
// Speckner and contributors). Until it runs, and if it cannot, the first picture stays up.
import * as stelleratorModule from '6502.ts/lib/web/embedded/stellerator/Stellerator';

let Stellerator = stelleratorModule;
while (typeof Stellerator !== 'function' && 'Stellerator' in Stellerator) Stellerator = Stellerator.Stellerator;
while (typeof Stellerator !== 'function' && 'default' in Stellerator) Stellerator = Stellerator.default;

const $ = (id) => document.getElementById(id); let tv = null, going = false;
async function start() {
  const got = await fetch('horse.bin'); if (!got.ok) throw new Error('the cartridge did not arrive');
  $('live').hidden = false;
  // Plain dots and no afterglow, so that the colours meet the ones beside the screen
  tv = new Stellerator($('live'), 'worker.js', { keyboardTarget: $('live'), fullscreenViaKeyboard: false, pauseViaKeyboard: false, resetViaKeyboard: false, enableGamepad: false, enableTouch: false, paddleViaMouse: false, tvEmulation: 'none', scalingMode: 'none', phosphorLevel: 0, scanlineLevel: 0, volume: 0 });
  if ((await tv.run(new Uint8Array(await got.arrayBuffer()), 'ntsc', { cartridgeType: 'bankswitch_3E' })) === 'error') throw tv.lastError() || new Error('it gave no reason');
  tv.resize();
}
async function go(yes) {
  $('hold').disabled = true;
  try { if (yes) await (tv ? tv.resume() : start()); else await tv.pause(); going = yes; $('hold').textContent = yes ? 'Pause' : 'Play'; }
  catch (e) { $('live').hidden = true; $('hold').hidden = true; $('msg').textContent = 'The emulator could not play it here: ' + (e.message ?? e) + '. You can still save the cartridge and play it in Stella.'; }
  $('hold').disabled = false;
}
$('hold').onclick = () => go(!going);
addEventListener('resize', () => tv?.resize());
$('hold').hidden = false;
if (matchMedia('(prefers-reduced-motion: reduce)').matches) $('hold').textContent = 'Play'; else go(true);
