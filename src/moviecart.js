// Writes films for MovieCart, Lodef Mode's cartridge with a processor and a memory card in it, and
// for emulators that know its files, such as Stella. This is our own writer, from the layout of
// the files. None of MovieCart's code is here. https://github.com/lodefmode/moviecart
//
// A file is a row of fields of 4096 bytes, one for each TV frame, 60 a second:
//     0  'M' 'V' 'C' 0, then the field's number in 3 bytes. The first is 2
//     7  262 samples of sound, 0 to 15, one for each TV line
//   269  192 lines of 5 bytes: dots
//  1229  60 bytes: a clock, to show when the film is wound on. We leave it empty
//  1289  192 lines of 5 bytes: the colours of those dots
//  2249  192 bytes: the colour behind them on each line. It shows only in the five cells that have dots
// A line shows five cells of 8 dots, every other one of ten. The next field shows the rest.
export const MOVIE = { wide: 80, cells: 10, lines: 192, field: 4096, samples: 262, fields: 60, rate: 15720 };
const AT = { sound: 7, dots: 269, colours: 1289, paper: 2249 };
// A field with an odd number is drawn one line lower. The first cell of a line is the second of the ten on even rows
const place = (number, row) => [row + (number & 1), row & 1 ? 0 : 1];

// pic: { ink: 10 for each line, paper: one for each line, or none for black, bits: 80 x lines }, up to
// 192 lines. It goes in the middle.
// sound: 262 levels. number: 0 for the film's first field. Each picture needs an even field and then an odd one
export function movieField(pic, sound, number) {
  const to = new Uint8Array(MOVIE.field), n = number + 2, tall = pic.ink.length / MOVIE.cells, top = (MOVIE.lines - tall) >> 1;
  to.set([77, 86, 67, 0, (n >> 16) & 255, (n >> 8) & 255, n & 255]); to.set(sound.subarray(0, MOVIE.samples), AT.sound);
  for (let row = 0; row < MOVIE.lines; row++) {
    const [line, first] = place(n, row), y = line - top; if (y < 0 || y >= tall) continue;
    for (let k = 0; k < 5; k++) { const c = first + k * 2; let b = 0; for (let x = 0; x < 8; x++) b = (b << 1) | pic.bits[y * MOVIE.wide + c * 8 + x]; to[AT.dots + row * 5 + k] = b; to[AT.colours + row * 5 + k] = pic.ink[y * MOVIE.cells + c]; }
  }
  if (pic.paper) to.set(pic.paper, AT.paper + top); else if (pic.behind) to.fill(pic.behind, AT.paper + top, AT.paper + top + tall);
  return to;
}
// A picture of any other look, 96 x 116 from looks.js, made ready for
// movieField(). It loses 8 dots at each side
export function spread(pic) {
  if (pic.halves) return { halves: pic.halves.map(spread) };
  const cells = !pic.paper, h = pic.bits.length / 96, to = { ink: new Uint8Array(h * MOVIE.cells), paper: new Uint8Array(h), bits: new Uint8Array(h * MOVIE.wide) };
  for (let y = 0; y < h; y++) {
    const r = y >> 1, o = y * 96 + 8; to.bits.set(pic.bits.subarray(o, o + MOVIE.wide), y * MOVIE.wide); to.paper[y] = cells ? pic.behind ?? 0 : pic.paper[r];
    for (let c = 0; c < MOVIE.cells; c++) to.ink[y * MOVIE.cells + c] = cells ? pic.ink[y * 12 + c + 1] : pic.ink[r];
  }
  return to;
}
// Reads a field back: a colour number for each of 80 x 192 pixels, 0 where nothing is drawn, and the sound
export function readField(field) {
  if (String.fromCharCode(...field.subarray(0, 3)) !== 'MVC') throw new Error('not a MovieCart field');
  const n = (field[4] << 16) | (field[5] << 8) | field[6], dots = new Uint8Array(MOVIE.wide * MOVIE.lines);
  for (let row = 0; row < MOVIE.lines; row++) { const [line, first] = place(n, row); if (line < MOVIE.lines) for (let k = 0; k < 5; k++) for (let x = 0; x < 8; x++) dots[line * MOVIE.wide + (first + k * 2) * 8 + x] = (field[AT.dots + row * 5 + k] >> (7 - x)) & 1 ? field[AT.colours + row * 5 + k] : field[AT.paper + line]; }
  return { number: n - 2, dots, sound: field.subarray(AT.sound, AT.sound + MOVIE.samples) };
}
