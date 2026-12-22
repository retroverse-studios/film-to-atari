// What the page says about each film. tools/build-page.mjs adds the size and the colours beside
// the screen, and writes page/programme.json.
const commons = (name) => 'https://commons.wikimedia.org/wiki/File:' + name;
export const PROGRAMME = [
  { id: 'horse', title: 'The Horse in Motion', year: 1878, by: 'Eadweard Muybridge', from: commons('The_Horse_in_Motion_high_res.jpg'), versions: [
    { id: 'horse', name: 'Silent', about: 'Eleven photographs, one full stride, in 192 lines. No sound.' },
    { id: 'horse-gallop', name: 'Hoofbeats', about: 'The same stride in 96 rows, with a hoofbeat as each foot lands.' },
    { id: 'horse-song', name: 'Song', about: 'Ten seconds of Pole Ten, the song of our game Last Spur.' } ] },
  { id: 'dance', title: 'Serpentine Dance', year: 'about 1899', by: 'the Lumière company', from: commons('Loie_Fuller_-_Vue_Lumi%C3%A8re_No_76_-_Serpentine_Dance_-_1896.ogv'), about: 'The prints were coloured by hand, a frame at a time. These are the film’s own colours, as near as the console has them.' },
  { id: 'moon', title: 'A Trip to the Moon', year: 1902, by: 'Georges Méliès', from: commons('Le_Voyage_dans_la_Lune_(Georges_M%C3%A9li%C3%A8s,_1902).ogv'), about: 'The Moon comes closer, and the rocket lands in its eye. The film is black and white: the blue and yellow are ours.' },
  { id: 'train', title: 'The Great Train Robbery', year: 1903, by: 'Edwin S. Porter', from: commons('Edwin_Stanton_Porter_The_Great_Train_Robbery_(1903)_-_Final_Scene.webm'), about: 'The last shot, in which the outlaw fires at the audience. Shortened, and the colours are ours.' },
  { id: 'fantasmagorie', title: 'Fantasmagorie', year: 1908, by: 'Émile Cohl', from: commons('Fantasmagorie1908FirstCartoonEver-swh448fld1g.ogv'), about: 'One of the first drawn cartoons. A bottle becomes a flower, and the flower becomes an elephant.' },
  { id: 'gertie', title: 'Gertie the Dinosaur', year: 1914, by: 'Winsor McCay', from: commons('Gertie_the_Dinosaur.ogv'), about: 'Gertie dances. McCay drew in thin black lines, too thin for the console, so here the drawing is filled in.' },
];
