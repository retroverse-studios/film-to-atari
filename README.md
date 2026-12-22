# Film to Atari

*A film as an ordinary Atari 2600 cartridge.*

**[Watch it, or save the cartridge](https://film-to-atari.retroverse.studio/)**

Each frame of the film becomes a picture of 40 blocks by 192 lines, with two colours of its own on every line, and the console's own processor draws all of them. The cartridge needs no extra chips. It uses 3E bank switching, a common way of fitting more than 4K on a cartridge.

So far there is one film: Eadweard Muybridge's galloping horse, eleven photographs from 1878, on a loop at 12 pictures a second. It fits in 32K. Still to come: a command that turns a clip of up to about 30 seconds into a cartridge, and the same thing on the web page, in the browser.

## Building it

You need Node, ImageMagick, and [Picture Cart](https://github.com/retroverse-studios/picture-cart) in a folder beside this one with its packages installed (`npm ci`).

```
make          # build/horse.bin, and build/horse-still-grass.bin
make sound    # build/horse-gallop.bin, the horse with hoofbeats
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
| [`site/`](site/), [`page/page.js`](page/page.js) | The web page, and the script that plays the cartridge on it |
| [`test/`](test/), [`tools/`](tools/) | The checks, and the scripts that build things |
| [`JOURNAL.md`](JOURNAL.md) | What was asked, tried and decided |

## How it fits

The last 2K of the cartridge holds the program and is always there. Every other 2K slice holds one picture as plain data, and the program switches in the slice it wants. A picture can stay on screen for any number of TV frames at no cost.

## Sound

The second player gives up half the detail from top to bottom: 96 rows, each two lines tall. That leaves time to write one sample of recorded sound to the volume control every second line, 7,850 a second, while the picture is being drawn. A picture and its sound share a 2K slice. This is an experiment and is not on the web page yet.

## Credits

- [MovieCart](https://github.com/lodefmode/moviecart) by Lodef Mode plays full-length colour films with sound on an unmodified 2600, from a microSD card through a small processor in the cartridge. It came first and does far more. None of its code is used here.
- [Bad Apple for the 2600](https://atariage.com/forums/topic/226949-bad-apple-full-motion-video-on-the-2600/) showed a film on an ordinary cartridge with 3E bank switching.
- The horse is from Muybridge's *The Horse in Motion* (1878), in the public domain, from [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:The_Horse_in_Motion_high_res.jpg). The sunset colours are ours.
- Picture Cart converts each picture, and its [credits](https://github.com/retroverse-studios/picture-cart#credits) name the people whose work it rests on. [6502.ts](https://github.com/6502ts/6502.ts) by Christian Speckner is the emulator on the page and in the tests, and [dasm](https://dasm-assembler.github.io/) assembles the program.

## Who made this, and how

I have watched the Atari 2600 scene for years and I am not an expert on this machine. The people above are.

The code and the words here were written by generative AI models under my direction. [`AI-USE.md`](AI-USE.md) has the details.

## Licence

[MIT](LICENSE) for everything written here. This project is not made or approved by Atari.
