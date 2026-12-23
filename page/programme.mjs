import fs from 'node:fs';

// What the page says about each film. tools/build-page.mjs adds the size and
// writes page/programme.json.
// A film other than the horse comes in every look that a visitor can choose for a clip, and in no other.
export const PROGRAMME = [
  { id: 'horse', title: 'The Horse in Motion', year: 1878, by: 'Eadweard Muybridge', versions: [
    { id: 'horse', name: 'Silent', about: 'Eleven photographs, one full stride. No sound.' },
    { id: 'horse-gallop', name: 'Hoofbeats', about: 'The same stride, with a hoofbeat as each foot lands.' },
    { id: 'horse-song', name: 'Song', about: 'Ten seconds of Pole Ten, the song of our game Last Spur.' } ] },
  { id: 'dance', title: 'Serpentine Dance', year: 'about 1899', by: 'the Lumière company', about: 'A dancer whirls lengths of silk on long sticks. The prints were coloured by hand, a frame at a time.' },
  { id: 'moon', title: 'A Trip to the Moon', year: 1902, by: 'Georges Méliès', about: 'The Moon comes closer, and the rocket lands in its eye.' },
  { id: 'train', title: 'The Great Train Robbery', year: 1903, by: 'Edwin S. Porter', about: 'The last shot, in which the outlaw fires at the audience. Shortened.' },
  { id: 'fantasmagorie', title: 'Fantasmagorie', year: 1908, by: 'Émile Cohl', about: 'One of the first drawn cartoons. A bottle becomes a flower, and the flower becomes an elephant.' },
  { id: 'gertie', title: 'Gertie the Dinosaur', year: 1914, by: 'Winsor McCay', about: 'Gertie dances, in McCay’s own drawings.' },
  { id: 'duck', title: 'Duck and Cover', year: 1951, by: 'Archer Productions, for the US government', about: 'Bert the Turtle stays in his shell while the narrator asks him to come out. This one has the film’s own speech.' },
  { id: 'bunny', title: 'Big Buck Bunny', year: 2008, by: 'the Blender Foundation', about: 'The rabbit stops to smell the flowers. Eight seconds, with its music by Jan Morgenstern, redrawn by us. (c) copyright 2008, Blender Foundation / www.bigbuckbunny.org, under CC BY 3.0.' },
];
// What each version is, for the line under the buttons
const IN = (ink) => `${ink[0].toLowerCase()}${ink.slice(1)}`, WHAT = {
  bold: ['Bold', (ink) => `Two colours and big shapes, ${IN(ink)}.`],
  edges: ['Edges', (ink) => `Only the outlines, ${IN(ink)}.`],
  'two-tone': ['Two-tone', () => 'The film’s own light and dark colour on each pair of lines.'],
  shaded: ['Shaded', (ink) => `One colour, with dots for the tones between, ${IN(ink)}.`],
  cells: ['Colour cells', () => 'Four colours on each pair of lines, shared out among blocks of 8 dots. The idea is from MovieCart, but this runs on an ordinary cartridge.'],
  blocks: ['Blocks', () => 'The console’s own wide blocks, 40 on a line, as the horse is made of. They fill the whole screen, with no flicker.'],
};
const FILMS = JSON.parse(fs.readFileSync('films/films.json', 'utf8'));
for (const p of PROGRAMME) {
  const f = FILMS.find((q) => q.id === p.id); if (!f) continue; const say = (k) => WHAT[k][1](f.ink), about = p.about;
  p.versions = [
    { id: p.id, name: WHAT[f.how][0], about, what: say(f.how) },
    { id: p.id + '-steady', name: WHAT[f.how][0] + ', steady', about, what: say(f.how) + ' Steady means no flicker. You see fine dark lines instead, and half the dots.' },
    ...Object.keys(WHAT).filter((k) => k !== f.how && (k !== 'blocks' || f.blocks)).map((k) => ({ id: `${p.id}-${k}`, name: WHAT[k][0], about, what: say(k) })),
    { id: p.id + '-moviecart', name: 'Fine cells', movie: true, about, what: 'A colour for every 8 dots, 96 lines and 30 pictures a second. Our own look, inspired by MovieCart. It is saved as a MovieCart file, which plays in Stella or on a MovieCart, not from an ordinary cartridge. The emulator on this page cannot play it, so the page draws it from the file.' },
  ];
}
