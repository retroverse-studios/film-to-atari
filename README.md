# Film to Atari

*Old films as ordinary Atari 2600 cartridges.*

**[Watch them, or save the cartridges](https://film-to-atari.retroverse.studio/)**

Each frame of a film becomes a picture of 40 blocks by 96 rows, with two colours of its own on every row. The console's own processor draws them and plays recorded sound at the same time. The cartridge needs no extra chips. It uses 3E bank switching, a common way of fitting more than 4K on a cartridge.

| Film | Cartridge | Sound |
| --- | --- | --- |
| *The Horse in Motion*, Eadweard Muybridge, 1878 | 32K, 32K and 256K | None (in 192 lines), hoofbeats, or part of a song |
| *Serpentine Dance*, the Lumière company, about 1899 | 512K, 20 seconds | *Daisy Bell* on a piano |
| *A Trip to the Moon*, Georges Méliès, 1902 | 512K, 15 seconds | *In the Good Old Summer Time* |
| *The Great Train Robbery*, Edwin S. Porter, 1903 | 256K, 8 seconds | *When Johnny Comes Marching Home*, and gunshots |
| *Fantasmagorie*, Émile Cohl, 1908 | 512K, 15 seconds | *Sur le Pont d'Avignon* |
| *Gertie the Dinosaur*, Winsor McCay, 1914 | 512K, 20 seconds | *It's a Long Way to Tipperary* |

Still to come: a command that turns a clip of up to about 20 seconds into a cartridge, and the same thing on the web page, in the browser.

## Building it

You need Node, ImageMagick, ffmpeg, and [Picture Cart](https://github.com/retroverse-studios/picture-cart) in a folder beside this one with its packages installed (`npm ci`).

```
make          # build/horse.bin, and build/horse-still-grass.bin
make sound    # build/horse-gallop.bin, the horse with hoofbeats
make films    # the other films, fetched from Wikimedia Commons the first time (-j5 makes them together)
make page     # site/, the web page (also needs ../landing-kit and pandoc)
make test     # checks every pixel in an emulator, then tries the page in Chrome
make serve    # http://localhost:8604
make player   # after a change to src/film.asm (needs dasm)
```

| Path | What it is |
| --- | --- |
| [`src/film.asm`](src/film.asm) | The program on the cartridge |
| [`src/sound.asm`](src/sound.asm) | A second one, which plays recorded sound under a picture of 96 rows |
| [`src/film.js`](src/film.js) | Joins converted pictures, and sound, into a cartridge |
| [`src/sound.js`](src/sound.js) | Turns sound into the console's 16 levels, and makes the hoofbeats |
| [`tools/horse.mjs`](tools/horse.mjs) | Cuts out, converts and colours the horse |
| [`films/films.json`](films/films.json) | For each film: where it is from, which seconds, its colours and its tune |
| [`src/steady.js`](src/steady.js) | Turns film frames into pictures whose colours do not flicker |
| [`src/fill.js`](src/fill.js) | Fills in a creature drawn as an outline: Gertie |
| [`src/piano.js`](src/piano.js) | Plays the tunes, and the gunshots |
| [`site/`](site/), [`page/page.js`](page/page.js) | The web page, and the script that plays the cartridge on it |
| [`test/`](test/), [`tools/`](tools/) | The checks, and the scripts that build things |
| [`JOURNAL.md`](JOURNAL.md) | What was asked, tried and decided |

## How it fits

The last 2K of the cartridge holds the program and is always there. Every other 2K slice holds one picture as plain data, and the program switches in the slice it wants. A picture can stay on screen for any number of TV frames at no cost.

## Sound

The second player gives up half the detail from top to bottom: 96 rows, each two lines tall. That leaves time to write one sample of recorded sound to the volume control every second line, 7,850 a second, while the picture is being drawn. A picture and its sound share a 2K slice, so the biggest cartridge of this kind, 512K, holds about 20 seconds.

## Credits

- [MovieCart](https://github.com/lodefmode/moviecart) by Lodef Mode plays full-length colour films with sound on an unmodified 2600, from a microSD card through a small processor in the cartridge. It came first and does far more. None of its code is used here.
- [Bad Apple for the 2600](https://atariage.com/forums/topic/226949-bad-apple-full-motion-video-on-the-2600/) showed a film on an ordinary cartridge with 3E bank switching.
- The horse is from Muybridge's *The Horse in Motion* (1878), in the public domain, from [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:The_Horse_in_Motion_high_res.jpg). The sunset colours are ours.
- The other five films are marked public domain on Wikimedia Commons, and [`films/films.json`](films/films.json) links to each one. Any sound added to those copies was left out.
- The piano tunes are out of copyright, and the notes come from our [Two Voices](https://two-voices.retroverse.studio/) cartridges. *Pole Ten* is from [Third Voice](https://third-voice.retroverse.studio/).
- Picture Cart converts each picture, and its [credits](https://github.com/retroverse-studios/picture-cart#credits) name the people whose work it rests on. [6502.ts](https://github.com/6502ts/6502.ts) by Christian Speckner is the emulator on the page and in the tests, and [dasm](https://dasm-assembler.github.io/) assembles the program.

## Who made this, and how

I have watched the Atari 2600 scene for years and I am not an expert on this machine. The people above are.

The code and the words here were written by generative AI models under my direction. [`AI-USE.md`](AI-USE.md) has the details.

## Licence

[MIT](LICENSE) for everything written here, except the ten seconds of *Pole Ten* in `site/carts/horse-song.bin`, which is [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). This project is not made or approved by Atari.
