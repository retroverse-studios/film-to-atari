# Film to Atari

*Old films as ordinary Atari 2600 cartridges.*

**[Watch them, or save the cartridges](https://film-to-atari.retroverse.studio/)** · **[Make one from your own clip](https://film-to-atari.retroverse.studio/make.html)**

Each frame of a film becomes a picture of 96 by 116 pixels, with two colours of its own on every pair of lines. The console's own processor draws them and plays recorded sound at the same time. The cartridge needs no extra chips. It uses 3E bank switching, a common way of fitting more than 4K on a cartridge.

| Film | Cartridge | Sound |
| --- | --- | --- |
| *The Horse in Motion*, Eadweard Muybridge, 1878 | 32K, 32K and 256K | None, hoofbeats, or part of a song |
| *Serpentine Dance*, the Lumière company, about 1899 | 512K, 17 seconds | *Daisy Bell* on a piano |
| *A Trip to the Moon*, Georges Méliès, 1902 | 512K, 15 seconds | *In the Good Old Summer Time* |
| *The Great Train Robbery*, Edwin S. Porter, 1903 | 256K, 8 seconds | *When Johnny Comes Marching Home*, and gunshots |
| *Fantasmagorie*, Émile Cohl, 1908 | 512K, 14 seconds | *Sur le Pont d'Avignon* |
| *Duck and Cover*, for the US government, 1951 | 512K, 17 seconds | The narrator, from the film |
| *Gertie the Dinosaur*, Winsor McCay, 1914 | 512K, 17 seconds | *It's a Long Way to Tipperary* |
| *Big Buck Bunny*, Blender Foundation, 2008 | 256K, 8 seconds | The film's own music |

Every film but the horse comes in the looks bold, edges, two-tone, shaded and colour cells, set up as the page for your own clip does it. That page also offers blocks, and the dancer and the moon come in it too. Each opens with the look that suits it best, which also comes steady, without flicker. Each is also a file for MovieCart. The page shows the original film beside each of them, in step.

**Your own clip.** [The page](https://film-to-atari.retroverse.studio/make.html) takes a video, shows it in eleven looks (bold, edges, two-tone, four-tone, four-tone in the clip's own colours, four colours, shaded, colour cells, blocks, fine cells, and fine cells with four tones), and adds its own sound, a piano tune or none. From any but fine cells it makes one cartridge of up to 17 seconds (8 for the three looks with four), a set of cartridges of up to 5 minutes in all, or a whole film. A whole film can be 10 minutes long. It is a MovieCart file (`.mvc`), to play in Stella or on a [MovieCart](https://github.com/lodefmode/moviecart). Fine cells, with the most colour and detail, is only for whole films. Colour cells and fine cells can have black, grey or beige between their dots. Dark scenes have their shadows lifted first, unless you say not to. The clip stays on your computer. Bold shapes in few colours come out best. The page can play your clip beside the result, in step with it.

**[The ways compared](COMPARE.md):** blocks, sharp, steady, colour cells and fine cells side by side, and why they differ.

## Building it

You need Node, ImageMagick, ffmpeg, and [Picture Cart](https://github.com/retroverse-studios/picture-cart) in a folder beside this one with its packages installed (`npm ci`).

```
make          # build/horse.bin, and build/horse-still-grass.bin
make sound    # build/horse-gallop.bin, the horse with hoofbeats
make films    # the other films, fetched the first time (-j5 makes them together)
make page     # site/, the web page (also needs ../landing-kit and pandoc)
make test     # checks every pixel in an emulator, then tries the page in Chrome
make serve    # http://localhost:8604
make player   # after a change to src/film.asm (needs dasm)
```

| Path | What it is |
| --- | --- |
| [`src/film.asm`](src/film.asm) | The program on the cartridge |
| [`src/sound.asm`](src/sound.asm) | A second one, which also plays recorded sound: the horse with hoofbeats, and blocks |
| [`src/wide.asm`](src/wide.asm) | The sharp one, 96 pixels wide with sound: the other films |
| [`src/lines.asm`](src/lines.asm) | The steady one, without flicker |
| [`src/cells.asm`](src/cells.asm) | Colour cells: the sharp one, with four colours on every two lines |
| [`src/cells.js`](src/cells.js) | The looks edges, two-tone and colour cells, and the pictures in a MovieCart file |
| [`src/blocks.js`](src/blocks.js) | The look blocks |
| [`src/moviecart.js`](src/moviecart.js) | Writes MovieCart files |
| [`src/film.js`](src/film.js) | Joins converted pictures, and sound, into a cartridge |
| [`src/sound.js`](src/sound.js) | Turns sound into the console's 16 levels, and makes the hoofbeats |
| [`tools/horse.mjs`](tools/horse.mjs) | Cuts out, converts and colours the horse |
| [`films/films.json`](films/films.json) | For each film: where it is from, which seconds, its colours and its tune |
| [`src/steady.js`](src/steady.js) | Turns film frames into pictures whose colours do not flicker |
| [`src/prepare.js`](src/prepare.js), [`src/looks.js`](src/looks.js), [`src/clip-sound.js`](src/clip-sound.js) | For your own clip: cleans up the frames, sets up the looks, and readies the sound |
| [`src/piano.js`](src/piano.js) | Plays the tunes, and the gunshots |
| [`site/`](site/), [`page/page.js`](page/page.js), [`page/make.js`](page/make.js) | The web pages, and the scripts that play the films and make one from a clip |
| [`test/`](test/), [`tools/`](tools/) | The checks, and the scripts that build things |
| [`COMPARE.md`](COMPARE.md) | How the ways of showing a film are alike and differ |
| [`METHODS.md`](METHODS.md) | What we learned, and whose published methods the looks use |
| [`JOURNAL.md`](JOURNAL.md) | What was asked, tried and decided |

## How it fits

The last 2K of the cartridge holds the program and is always there. Every other 2K slice holds one picture as plain data, and the program switches in the slice it wants. A picture can stay on screen for any number of TV frames at no cost.

## Sound

One sample of recorded sound is written to the volume control on every second line, 7,850 a second, while the picture is being drawn. To make time for it, two lines share their colours. A picture and its sound share a 2K slice. *Duck and Cover* and *Big Buck Bunny* have the films' own sound, and a clip of yours keeps its own. The other films have a piano made for this project. [How the sound is made ready](COMPARE.md#the-sound).

## Four kinds of picture

| | Pixels | On the screen |
| --- | --- | --- |
| The horse, and blocks | 40 × 192 | Fills it, in wide blocks. No flicker |
| The other films, sharp | 96 × 116 | The middle 60% of the width. Flickers |
| The other films, steady | 96 × 58 | The same size, with fine dark lines. No flicker |
| Colour cells | 96 × 108, four colours on every two lines | The same width. Flickers |

The sharp kind is drawn with the console's two sprites, three copies of each. That is only half the picture's columns, so one TV frame shows half of them and the next frame the rest, and the eye joins them. A dot is therefore seen half way between its colour and the background, and the converter chooses colours with that in mind. The web page shows the average of each two frames.

The steady kind puts half of the columns on one line and the rest on the line below. The sprites move 8 pixels to and fro on every line, once with a sideways move timed to the end of the line, a trick from Andrew Towers's notes on the hardware. Every TV frame is then the same. It needs half the dots, and a column has a dark line between each two lit ones.

A MovieCart shows five cells of 8 dots on a line, each with a colour of its own, because the processor in the cartridge hands the console its numbers ready to use. Here the console has to look each one up. Colour cells shares its colours to save time. Each of the two sprites has a colour and shows three cells, and the next TV frame has two more colours for the other six. So a line has four colours over black, and a dot is lit half of the time, as in the sharp kind.

The biggest cartridge of this kind, 512K, holds 17 seconds at 15 pictures a second. The limit is the cartridge's ROM. The console's 128 bytes of RAM never hold a picture.

There are two kinds of file:

| | Cartridge, `.bin` | MovieCart file, `.mvc` |
| --- | --- | --- |
| What is in it | Pictures, sound, and our program that plays them | Pictures and sound only |
| What plays it | The console's own processor, with our program | A program in the MovieCart, or in Stella |
| Longest | 17 seconds, in 512K | A whole film. Ten minutes is about 150 MB |
| Real console | A flash cartridge that takes 3E files | A [MovieCart](https://github.com/lodefmode/moviecart), by Lodef Mode |

We write both with programs of our own. The second follows the layout of MovieCart's files and uses none of its code.

## Credits

- [MovieCart](https://github.com/lodefmode/moviecart) by Lodef Mode plays full-length colour films with sound on an unmodified 2600, from a microSD card through a small processor in the cartridge. It came first and does far more. It inspired the looks called colour cells and fine cells. It splits its columns between two frames, and seeing how sharp that looks is why the films here do too. None of its code is used here. `src/moviecart.js` was written from the layout of its files.
- The steady picture rests on [Andrew Towers's TIA hardware notes](https://www.atarihq.com/danb/files/TIA_HW_Notes.txt). The sound filters are from Robert Bristow-Johnson's *Audio EQ Cookbook*.
- The looks use published methods: edges, John Canny's edge detector (1986) on the Sobel operator by Irwin Sobel and Gary Feldman (1968); bold, Nobuyuki Otsu's threshold (1979); two-tone, adaptive thresholding; shaded, Bryce Bayer's dither pattern (1973); colour cells and fine cells, Robert Floyd and Louis Steinberg's error diffusion (1976). The two colours of a line are found by Stuart Lloyd's method (1957), known as k-means, in Björn Ottosson's Oklab colours (2020).
- [Bad Apple for the 2600](https://atariage.com/forums/topic/226949-bad-apple-full-motion-video-on-the-2600/) showed a film on an ordinary cartridge with 3E bank switching.
- The horse is from Muybridge's *The Horse in Motion* (1878), in the public domain, from [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:The_Horse_in_Motion_high_res.jpg). The sunset colours are ours.
- *Duck and Cover* is from the [Internet Archive](https://archive.org/details/DuckandC1951), which marks it public domain.
- *Big Buck Bunny* is (c) copyright 2008, Blender Foundation / www.bigbuckbunny.org, under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). We cut out eight seconds and redrew them in the console's colours. The music is from the film, by Jan Morgenstern.
- The other five films are marked public domain on Wikimedia Commons, and [`films/films.json`](films/films.json) links to each one. Any sound added to those copies was left out.
- The piano tunes are out of copyright, and the notes come from our [Two Voices](https://two-voices.retroverse.studio/) cartridges. *Pole Ten* is from [Third Voice](https://third-voice.retroverse.studio/).
- Picture Cart converts each picture, and its [credits](https://github.com/retroverse-studios/picture-cart#credits) name the people whose work it rests on. [6502.ts](https://github.com/6502ts/6502.ts) by Christian Speckner is the emulator on the page and in the tests, and [dasm](https://dasm-assembler.github.io/) assembles the program.

## Who made this, and how

I have watched the Atari 2600 scene for years and I am not an expert on this machine. The people above are.

The code and the words here were written by generative AI models under my direction. [`AI-USE.md`](AI-USE.md) has the details.

## Licence

[MIT](LICENSE) for everything written here, except the ten seconds of *Pole Ten* in `site/carts/horse-song.bin`, which is [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), and the *Big Buck Bunny* cartridges and pictures in `site/`, which are [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). This project is not made or approved by Atari.
