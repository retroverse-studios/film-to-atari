// What the page says about each film. tools/build-page.mjs adds the size and
// writes page/programme.json.
// A film other than the horse comes as we set it up, sharp and steady, and in three looks with nothing
// set by hand. bare: what to say about those, where the colours are not the ones in `about`
export const PROGRAMME = [
  { id: 'horse', title: 'The Horse in Motion', year: 1878, by: 'Eadweard Muybridge', versions: [
    { id: 'horse', name: 'Silent', about: 'Eleven photographs, one full stride. No sound.' },
    { id: 'horse-gallop', name: 'Hoofbeats', about: 'The same stride, with a hoofbeat as each foot lands.' },
    { id: 'horse-song', name: 'Song', about: 'Ten seconds of Pole Ten, the song of our game Last Spur.' } ] },
  { id: 'dance', title: 'Serpentine Dance', year: 'about 1899', by: 'the Lumière company', bare: 'A dancer whirls lengths of silk on long sticks. The prints were coloured by hand, a frame at a time.', about: 'A dancer whirls lengths of silk on long sticks. The prints were coloured by hand, a frame at a time, and these are the film’s own colours, as near as the console has them.' },
  { id: 'moon', title: 'A Trip to the Moon', year: 1902, by: 'Georges Méliès', bare: 'The Moon comes closer, and the rocket lands in its eye.', about: 'The Moon comes closer, and the rocket lands in its eye. The film is black and white: the yellow is ours.' },
  { id: 'train', title: 'The Great Train Robbery', year: 1903, by: 'Edwin S. Porter', bare: 'The last shot, in which the outlaw fires at the audience. Shortened.', about: 'The last shot, in which the outlaw fires at the audience. Shortened, and the colour is ours.' },
  { id: 'fantasmagorie', title: 'Fantasmagorie', year: 1908, by: 'Émile Cohl', about: 'One of the first drawn cartoons. A bottle becomes a flower, and the flower becomes an elephant.' },
  { id: 'gertie', title: 'Gertie the Dinosaur', year: 1914, by: 'Winsor McCay', bare: 'Gertie dances, in McCay’s own drawings.', about: 'Gertie dances. These are McCay’s own lines, turned from black on white to green on black.' },
  { id: 'duck', title: 'Duck and Cover', year: 1951, by: 'Archer Productions, for the US government', about: 'Bert the Turtle stays in his shell while the narrator asks him to come out. This one has the film’s own speech.' },
  { id: 'bunny', title: 'Big Buck Bunny', year: 2008, by: 'the Blender Foundation', own: 'two-tone', about: 'The rabbit stops to smell the flowers. Eight seconds, in the film’s own colours and with its music by Jan Morgenstern, redrawn by us. (c) copyright 2008, Blender Foundation / www.bigbuckbunny.org, under CC BY 3.0.' },
];
for (const p of PROGRAMME) p.versions ??= [{ id: p.id, name: p.own ? 'Two-tone' : 'Our pick', about: p.about }, { id: p.id + '-steady', name: (p.own ? 'Two-tone' : 'Our pick') + ', steady', about: p.about }, ...[['edges', 'Edges'], ['two-tone', 'Two-tone'], ['mini', 'Mini MovieCart']].filter(([k]) => k !== p.own).map(([k, name]) => ({ id: `${p.id}-${k}`, name, about: p.bare ?? p.about }))];
