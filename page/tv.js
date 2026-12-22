// The emulator, for the front page and the one that makes a film: 6502.ts's Stellerator (MIT,
// Christian Speckner and contributors).
import * as stelleratorModule from '6502.ts/lib/web/embedded/stellerator/Stellerator';
let Stellerator = stelleratorModule;
while (typeof Stellerator !== 'function' && 'Stellerator' in Stellerator) Stellerator = Stellerator.Stellerator;
while (typeof Stellerator !== 'function' && 'default' in Stellerator) Stellerator = Stellerator.default;

export const LOUD = 0.6;
// Plain dots. The sharp films flicker: each shows half its columns in one frame and half in the
// next. For those setPhosphorLevel(0.5), which here means the average of the last two frames, as an
// eye sees it (see tools/build-page.mjs)
export const mount = (canvas) => new Stellerator(canvas, 'worker.js', { keyboardTarget: canvas, fullscreenViaKeyboard: false, pauseViaKeyboard: false, resetViaKeyboard: false, enableGamepad: false, enableTouch: false, paddleViaMouse: false, tvEmulation: 'none', scalingMode: 'none', phosphorLevel: 0, scanlineLevel: 0, volume: LOUD });
export async function run(tv, rom, sharp) {
  tv.setPhosphorLevel(sharp ? 0.5 : 0);
  if ((await tv.run(rom, 'ntsc', { cartridgeType: 'bankswitch_3E' })) === 'error') throw tv.lastError() || new Error('it gave no reason');
}
