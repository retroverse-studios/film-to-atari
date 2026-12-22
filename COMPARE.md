# Film on a 2600, compared

There are several ways to show a film on an Atari 2600, and this project uses most of them. This page says how they are alike, how they differ, and what each one costs.

## The machine

The console has two chips that matter here.

- **The 6507** is the processor, a cheaper version of the 6502. It runs at about 1.19 MHz.
- **The TIA**, the Television Interface Adaptor, makes the picture and the sound. It has no memory for a picture. It knows only what to draw on the line the TV's beam is on now.

So the program has to keep up with the beam. While the beam crosses the screen once, the 6507 gets 76 ticks of its clock. Fetching a number from the cartridge and handing it to the TIA takes about 7 of them. That is ten or so numbers a line for everything: dots, colours and sound.

A sprite is 8 dots wide and has one colour at a time. All the films here but the horse are built from the TIA's two sprites, each shown up to three times on a line.

## The same frame, each way

| | |
| --- | --- |
| ![The rabbit in the film](site/img/bunny-film.jpg) | **The film.** *Big Buck Bunny* |
| ![The rabbit in light and dark bands of colour](site/img/bunny.png) | **Two-tone, sharp.** One light and one dark colour on each pair of lines |
| ![The same with fine dark lines](site/img/bunny-steady.png) | **Two-tone, steady.** The same colours, with no flicker |
| ![Only the outlines of the rabbit](site/img/bunny-edges.png) | **Edges, sharp.** Only the outlines |
| ![The rabbit in dim dots of many colours](site/img/bunny-mini.png) | **Mini MovieCart.** A colour for every 8 dots |
| ![The rabbit in finer, brighter dots of many colours](site/img/bunny-moviecart.png) | **MovieCart.** A colour for every 8 dots, with far more lines |

## A look and a player are two things

A **look** is how a frame is turned into dots and colours: bold, edges, two-tone or shaded. A **player** is the program that puts them on the screen. The first three players below run on an ordinary cartridge. MovieCart brings its own hardware.

| | Sharp | Steady | Mini MovieCart | MovieCart |
| --- | --- | --- | --- | --- |
| Extra chip in the cartridge | No | No | No | Yes |
| Who fetches the numbers | The 6507 | The 6507 | The 6507 | The cartridge's processor |
| Dots | 96 × 116 | 96 × 58 | 96 × 58 | 80 × 192 |
| Colours | Two on each pair of lines | Two on each pair of lines | One for every 8 dots of a row, on black | One for every 8 dots of a line |
| Blocks of 8 dots drawn on a line | 6 of 12 | 6 of 12 | 3 of 12 | 5 of 10 |
| Each dot is lit | In every other TV frame | In every frame, on one line of two | In every other frame, on one line of two | In every other frame |
| Flicker | Some | None | The most | Some |
| New pictures a second | 15 | 15 | 15 | Up to 30 in our files |
| Sound samples a second | About 7,850 | About 7,850 | About 7,850 | About 15,700 |
| Longest | 17 seconds in 512K | 17 seconds | 17 seconds | A full-length film |
| File | `.bin` | `.bin` | `.bin` | `.mvc` |

The horse has a player of its own, with 40 × 192 wide blocks that fill the screen.

## What they share

- They draw half or a quarter of the picture at a time and leave your eye to join the parts.
- They play a recording by setting the TIA's volume thousands of times a second. It has 16 levels.
- They can carry a clip's own sound, speech included.

## Why MovieCart looks better

MovieCart, by Lodef Mode, has a processor and a memory card in the cartridge. It writes each number straight into the program the 6507 is running, just before it is needed. The 6507 no longer has to look anything up, which saves 2 ticks on every number. On one line it hands over 12 numbers, which is more than the 6507 could fetch alone.

The card also has room for them. MovieCart uses about 150K a second. That would fill our biggest cartridge in about three and a half seconds.

## Where Mini MovieCart came from

It is not an earlier version of MovieCart, and Lodef Mode did not make it. The name and the idea came up while this project was being planned: MovieCart's way with colour, with fewer lines so that it needs less data.

The 6507 has time for three coloured blocks on a line, and the picture is 12 blocks wide. So the blocks take turns, over two lines and two TV frames. That is why it is darker and flickers more. A colour for every 8 dots is MovieCart's idea.

## Which to choose

- **To run on the console with no extra chip:** sharp, steady or Mini MovieCart. Two-tone suits most films, and edges suits drawings.
- **If flicker bothers you:** steady.
- **For colour on an ordinary cartridge:** Mini MovieCart.
- **For a whole film, or the best picture:** MovieCart's own look. It needs Stella or a MovieCart.

Any look can be saved as a whole film. The file is then a MovieCart file, as an ordinary cartridge file stops at 512K. [Try them on your own clip](https://film-to-atari.retroverse.studio/make.html).

## Where to read more

- The players: [`src/wide.asm`](src/wide.asm) is sharp, [`src/lines.asm`](src/lines.asm) steady and [`src/mini.asm`](src/mini.asm) Mini MovieCart. Every tick is counted in the comments.
- The looks: [`src/looks.js`](src/looks.js), [`src/steady.js`](src/steady.js) and [`src/cells.js`](src/cells.js).
- The layout of a MovieCart file: [`src/moviecart.js`](src/moviecart.js).
- [MovieCart](https://github.com/lodefmode/moviecart) itself, and [whose methods the looks use](https://film-to-atari.retroverse.studio/#methods).
