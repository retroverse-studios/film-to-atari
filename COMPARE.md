# Film on a 2600, compared

There are several ways to show a film on an Atari 2600, and this project uses most of them. This page says how they are alike, how they differ, and what each one costs. New to all this? Start with [the questions a newcomer asks](#questions-a-newcomer-asks).

## Questions a newcomer asks

**What are ROM and RAM?** ROM is the cartridge. It is like a printed book: the console can read it and not write in it. The pictures, the sound and the program that plays them are there. RAM is the console's scratchpad, for things like a score. It has 128 bytes, less than a tenth of one of our pictures. So a film is read straight from ROM, and never goes into RAM.

**Why does a cartridge last only 17 seconds?** A picture and its sound take 2K, and we show 15 a second. That is 30K a second, and the biggest cartridge we can make is 512K. The looks with four tones or four colours need two pictures at a time, so they last 8 seconds.

**Is 512K not a lot?** For a game it is. A plain 2600 cartridge is 4K, as the console cannot see more than that at once. Bigger ones use bank switching: the program swaps another piece of the ROM into view when it is wanted. The pieces do not have to follow one another. Ours use a kind called 3E, and 512K is the most it can hold.

**What is a MovieCart file?** A film in the layout that Lodef Mode's MovieCart reads. Its name ends in `.mvc`. It has pictures and sound but no program, as an MP3 has music but no player. The player is in the MovieCart, or in Stella. A second takes about 240K, so 512K would last two seconds, and ten minutes takes about 150 MB.

**Do you use MovieCart's code?** No. Our own program writes the files, and follows his layout so that they play. When you watch one, it is his cartridge, or Stella, that plays it.

**Do I need a MovieCart?** In an emulator, no. Stella plays both kinds of file. On a real console, it depends on what you want to watch:

- **A few seconds:** a flash cartridge will do, if it takes 3E files of that size. Many do not take 512K, and some stop at 32K, which is about one second. Check yours first.
- **A whole film, or our best picture:** you need a MovieCart. An ordinary cartridge fails here twice over. It has no room: ten minutes at our 30K a second would be about 18 MB, some 35 times the biggest cartridge. And it is too slow: the 6507 has to look up every number itself, about ten for each line, and Fine cells needs more than that. A MovieCart has a memory card for the room, and a processor of its own that hands the 6507 each number ready to use.

The console itself is not changed in either case. Its own TIA draws every line.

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
| ![The rabbit in wide grey blocks under a blue sky](site/img/bunny-blocks.png) | **Blocks.** The console's own way to draw a background: 40 wide blocks on a line, with two colours |
| ![The rabbit in light and dark bands of colour](site/img/bunny.png) | **Two-tone, sharp.** One light and one dark colour on each pair of lines |
| ![The same with fine dark lines](site/img/bunny-steady.png) | **Two-tone, steady.** The same colours, with no flicker |
| ![Only the outlines of the rabbit](site/img/bunny-edges.png) | **Edges, sharp.** Only the outlines |
| ![The rabbit in dots of a few colours](site/img/bunny-cells.png) | **Colour cells.** Four colours on each pair of lines, shared among blocks of 8 dots |
| ![The rabbit in finer, brighter dots of many colours](site/img/bunny-moviecart-tall.png) | **Fine cells, in a MovieCart file.** A colour for every 8 dots, with more lines |

## A look and a player are two things

A **look** is how a frame is turned into dots and colours: bold, edges, two-tone or shaded. A **player** is the program that puts them on the screen. The first four players below run on an ordinary cartridge. Blocks is a look and a player in one, and so is colour cells. Fine cells is for a MovieCart, which brings its own hardware.

<div class="across" tabindex="0" role="region" aria-label="The five ways compared">

| What | Blocks | Sharp | Steady | Colour cells | Fine cells, on a MovieCart |
| --- | --- | --- | --- | --- | --- |
| Extra chip in the cartridge | No | No | No | No | Yes |
| Who fetches the numbers | The 6507 | The 6507 | The 6507 | The 6507 | The cartridge's processor |
| Dots | 40 × 192, each four times as wide | 96 × 116 | 96 × 58 | 96 × 108 | 80 × 192 |
| Colours | Two on each pair of lines | Two on each pair of lines | Two on each pair of lines | Four on each pair of lines, on black | One for every 8 dots of a line |
| Blocks of 8 dots drawn on a line | The whole line | 6 of 12 | 6 of 12 | 6 of 12 | 5 of 10 |
| Each dot is lit | In every frame | In every other TV frame | In every frame, on one line of two | In every other TV frame | In every other frame |
| Flicker | None | Some | None | Some | Some |
| New pictures a second | 15 | 15 | 15 | 15 | Up to 30 in our files |
| Sound samples a second | About 7,850 | About 7,850 | About 7,850 | About 7,850 | About 15,700 |
| Longest | 17 seconds | 17 seconds in 512K | 17 seconds | 17 seconds | A full-length film |
| File | `.bin` | `.bin` | `.bin` | `.bin` | `.mvc` |

</div>

The horse is in blocks too. Its colours were chosen by hand, and its silent version has a colour change on every line.

## What blocks shows

The TIA has a background of 40 wide blocks, called the playfield, and most games of the time drew their walls and mazes with it. It fills the screen and it does not flicker, as every TV frame is the same. But 40 blocks is less than half of the 96 dots that the sprites give. Thin lines are lost, and so are most faces. A big simple shape, such as the moon or the dancer, still reads well.

That is why the other looks use the sprites. They give up the edges of the screen, and most of them flicker, to get finer dots. You can choose blocks for [your own clip](https://film-to-atari.retroverse.studio/make.html). On the front page, the dancer and the moon come in it too, and the horse is made of it. A clip in black and white keeps to greys, or to the tint you choose.

## What they share

- All but blocks draw half of the picture at a time and leave your eye to join the parts.
- They play a recording by setting the TIA's volume thousands of times a second. It has 16 levels.
- They can carry a clip's own sound, speech included.

## The sound

All the sound here is a recording. None of it uses the TIA's own tones and noises. The recording is a long row of volumes, each from 0 to 15. The 6507 sets the TIA's volume to the next one on every second line, about 7,850 times a second, while it draws the picture. A MovieCart file has one for every line, about 15,700 a second, so it is clearer.

### Where each sound comes from

| Film | Sound |
| --- | --- |
| *Duck and Cover* | The film's own, with the narrator speaking |
| *Big Buck Bunny* | The film's own music, by Jan Morgenstern |
| The five early films | A piano, made for this project from the notes of old songs. Any sound on the copies we used was left out |
| *The Horse in Motion* | None, hoofbeats made by our program, or our song *Pole Ten* |
| Your own clip | The clip's own, or a piano tune, or none |

The piano is worked out as an ordinary recording first and then goes the same way as the rest.

### How a recording is made ready

1. The low rumble is taken out, and the high sounds are lifted so that words stay clear. This step is for sound from a film or a clip.
2. It is cut down to 7,850 samples a second, or 15,720 for a MovieCart file. Anything too high for that rate goes first, or it would whistle.
3. Quiet parts are made louder, as 16 levels leave little room for them.
4. Each sample is rounded to one of the 16 levels. What the rounding got wrong is taken off the next sample, which turns a harsh error into a faint hiss.

A clip with no sound gives a silent film. So does one over 20 minutes or 600 MB, which is too big for the page to read its sound. The page says so, and a piano tune still works. The code is in [`src/clip-sound.js`](src/clip-sound.js), [`src/sound.js`](src/sound.js) and [`src/piano.js`](src/piano.js).

## Why MovieCart looks better

MovieCart, by Lodef Mode, has a processor and a memory card in the cartridge. It writes each number straight into the program the 6507 is running, just before it is needed. The 6507 no longer has to look anything up, which saves 2 ticks on every number. On one line it hands over 12 numbers, which is more than the 6507 could fetch alone.

The card also has room for them. MovieCart uses about 150K a second, and the file takes 240K, as part of it is empty. Even the 150K would fill our biggest cartridge in about three and a half seconds.

## Where colour cells came from

MovieCart inspired it. A colour for every 8 dots is Lodef Mode's idea, and this is a smaller version that an ordinary cartridge can manage, with fewer lines so that it needs less data. The program is our own. We first called it Mini MovieCart, and changed the name because it is not a MovieCart product.

The 6507 has no time to fetch a dot pattern and a colour for all 12 blocks on every line. It can draw 6 blocks on a line, and the other 6 in the next TV frame. So blocks share. The TIA's two sprites have a colour each, and a sprite shows three blocks on a line. Two sprites and two TV frames make four colours. Blocks 1, 5 and 9 share the first, blocks 2, 6 and 10 the next, and so on. The colours change on every second line.

### The first version

At first every block had a colour of its own. The 6507 could then draw only three blocks on a line, so each was lit a quarter of the time. The picture was dark, with stripes, and flickered more. Sharing the colours made it twice as bright, with nearly twice the lines, in the same space on the cartridge. The cost is that a small patch of colour can be lost if the blocks that share with it need another.

### Where the method came from

The routine began in a web page demo from another session with a generative AI model. The demo had two versions of one method, "Colour cells" and "Fine colour cells". It was a simulation, with no program for the console. Fine cells is the fine version with its contrast and detail adjusted. We called it MovieCart until December 2026, and changed the name because the look is our own: `cells()` in [`src/cells.js`](src/cells.js). For the cartridge, `sharedCells()` in the same file prepares the light and shade the same way and then chooses the four colours. MovieCart's own encoder is not used.

## Four tones from two

The console gives a line of dots two colours: the dots' own, and the one behind them. Three looks show two such pictures in turn, both with the same colour behind. A dot can be lit in both, in the brighter, in the dimmer, or in neither. Your eye adds the two up, so it sees four steps.

- **Four-tone** has four shades of one colour.
- **Four-tone, own colours** starts where two-tone does, then parts the dark and the light once more. Each pair of lines has its own colours from the clip.
- **Four colours** has four for the whole picture. The console has to add them up from three, so what you see is the nearest set that works, not always the clip's exact colours.

They need no new cartridge program: the sharp one plays them, two TV frames for each picture. There are two costs. Everything comes round 15 times a second, not 30, so they flicker more. And they take twice the room, so one cartridge holds 8 seconds. The two pictures change places on every other row, so the flicker is fine lines and not the whole screen.

Fine cells can have four tones too, in a MovieCart file. Each block of 8 dots has a bright colour and one with half its light, shown in two pictures in turn. Far fewer dots are needed for the tones between, so skies and faces are smoother. It has 15 pictures a second, not 30, and flickers more on a television.

## The colour behind the dots

Colour cells and Fine cells draw on black. It is a choice, as the console can put any of its colours there, and the page also offers dark grey, grey and beige. On those, each block is drawn in light dots or in dark ones, whichever stands out more. Black gives the most contrast. A dot is lit half of the time, so on a light background nothing can get very dark, and pictures look pale. The black edges of the screen stay black.

## Dark scenes

Night scenes come out as a few dots on black. So before a clip goes to any look, the shadows of its dark scenes are lifted. "Lift dark scenes" on the page turns this off. Picture House uses the same program, [`src/lift.js`](src/lift.js). The films on the front page were made without it.

1. **Find the dark.** Each picture is made small, and its middle light is taken: half the picture is darker than that, half is lighter. On a scale of 0 to 255, a scene under 48 counts as dark, and one at 14 or less gets the whole lift. In between it gets a part of it.
2. **Go by the scene.** The film is split where the picture changes at once, and the light is averaged over about five seconds inside each scene. Without that the picture would pump.
3. **Lift the shadows.** A gamma curve brightens the dark parts and leaves the brightest as they are. A dark scene whose brightest parts are dim too is also made up to half as bright again. More contrast would not help: a night scene nearly always has a lamp or a face in it, so it already runs from black to white.
4. **Keep the grain down.** In the shadows a dot is mostly the average of its neighbours, or film grain would be lifted into speckle. A black and white film stays grey.
5. **Suit the look.** `STRENGTH` sets how much each look gets. Edges gets the most. Shaded, Colour cells and Fine cells get the least, as they speckle soonest.

Scenes that are not dark are left exactly as they were, and black borders are not counted. The lift cannot find detail that the film does not have. If the dark is meant, as behind a dancer on a black stage, turn it off.

## Flicker or no flicker

| Look | Sharp, flickers | Steady, no flicker |
| --- | --- | --- |
| Blocks | No | Yes, always |
| Bold, edges, two-tone, shaded | Yes | Yes |
| Four-tone, both kinds, and four colours | Yes, more than the others | No |
| Colour cells | Yes | No |
| Fine cells, and any look saved as a whole film | Yes | No |

You choose on the page for your own clip. A MovieCart always shows half of its dots in one TV frame and half in the next, so a whole film flickers whichever look it has.

## The MovieCart files on the front page

Each film but the horse can also be saved as a MovieCart file. Those have 96 lines, so that they show the same wide part of the frame as the cartridges. MovieCart can show 192, as in the tall picture above, and the page for your own clip offers both shapes. The emulator on the pages does not know these files, so the pages draw them from the file's own bytes.

## Which to choose

- **To run on the console with no extra chip:** sharp, steady or colour cells. Two-tone suits most films, and edges suits drawings.
- **If flicker bothers you:** steady, with any look but colour cells. Or blocks, for big simple shapes that fill the screen.
- **For the most colours on an ordinary cartridge:** colour cells.
- **For a whole film, or the best picture:** Fine cells. It needs Stella or a MovieCart.

Any look can be saved as a whole film. The file is then a MovieCart file, as an ordinary cartridge file stops at 512K. [Try them on your own clip](https://film-to-atari.retroverse.studio/make.html).

## Where to read more

- The players: [`src/wide.asm`](src/wide.asm) is sharp, [`src/lines.asm`](src/lines.asm) steady, [`src/cells.asm`](src/cells.asm) colour cells and [`src/sound.asm`](src/sound.asm) blocks. Every tick is counted in the comments.
- The looks: [`src/looks.js`](src/looks.js), [`src/steady.js`](src/steady.js), [`src/cells.js`](src/cells.js) and [`src/blocks.js`](src/blocks.js).
- The layout of a MovieCart file: [`src/moviecart.js`](src/moviecart.js).
- [MovieCart](https://github.com/lodefmode/moviecart) itself, and [whose methods the looks use](METHODS.md).
