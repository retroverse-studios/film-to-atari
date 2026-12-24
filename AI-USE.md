# How AI is used to make Film to Atari

Some people in the Atari 2600 scene would rather not use or support things made with AI. This page is here so they can decide with the facts in front of them. It will be updated as the work goes on.

## What generative AI models did

- **Research and plan.** Looked into how films have been shown on a 2600 before, worked out what would fit on a cartridge, and wrote the plan from conversations with me.
- **Cartridge program.** Wrote the 6502 assembly in [`src/film.asm`](src/film.asm). The part that draws a picture is from Picture Cart, which was also made with AI help. Wrote a second program, [`src/sound.asm`](src/sound.asm), that plays recorded sound as it draws, and a third, [`src/wide.asm`](src/wide.asm), that does so with a sharper picture. A fourth, [`src/lines.asm`](src/lines.asm), shows that picture without flicker, and a fifth, [`src/cells.asm`](src/cells.asm), puts four colours on every two lines, on black or another colour.
- **Code.** Wrote the program that joins pictures into a cartridge, the ones that prepare the films, the web page, the page that makes a cartridge from a visitor's clip, the program that writes MovieCart files, and the tests. The looks edges, two-tone and colour cells began in another session I ran with a generative AI model, which wrote them in Python and then JavaScript. The three looks with four tones or colours were written here, after a trial for Picture House. The program that lifts dark scenes was written for Picture House and moved here. Blocks uses the converter from Picture Cart.
- **Films.** Looked for early films in the public domain, checked the licence of *Big Buck Bunny*, and chose the scenes and how to simplify them.
- **Art.** Chose the sunset colours behind the horse, and the colours of the Moon, the outlaw, Gertie and Bert. The colours of the Serpentine Dance are the film's own. Designed the page and its icon.
- **Sound.** Wrote the program that makes the hoofbeats, the gunshots and the piano, and chose the tunes. The song behind one version of the horse, *Pole Ten*, was made with a generative AI music model for our game Last Spur.
- **Text.** Wrote the page's words, the README, the journal and this file.

## What I did

I wanted a film on the console without an extra processor in the cartridge. I chose an ordinary cartridge over MovieCart's hardware, and saw the simple way to make it: convert the film one frame at a time with Picture Cart, which I already had, and join the frames. When we came to sound, I suggested giving up some detail in each picture to make time for it, since the movement fills in the rest. I watched the horse with moving grass and with still grass, and picked the moving one. I asked for all of the films it found to be on the page, and for the horse three ways: silent, with hoofbeats and with a song. The first versions were 40 blocks wide. I said they were very poor beside MovieCart's and too abstract, and the films were made again in 96 pixels. Then I suggested preparing the films first: edges only, two colours only, less grain, and thinner lines for *Fantasmagorie*. I suggested letting people choose between flicker and lines, and asked whether they should try a few looks and pick one, or have us decide. The page for your own clips came from those two ideas. I asked for the looks edges, two-tone and colour cells, for MovieCart files, and for *Big Buck Bunny*. I see the way a film is encoded as an artistic choice, so I asked for the look to be one choice and the kind of file another, with a long clip split over several cartridges. [`JOURNAL.md`](JOURNAL.md) records the decisions as they happen.

## What AI did not make

- The films. Eadweard Muybridge, the Lumière company, Georges Méliès, Edwin S. Porter, Émile Cohl, Winsor McCay and Archer Productions made them between 1878 and 1951. The Blender Foundation made *Big Buck Bunny* in 2008, with music by Jan Morgenstern. The speech in *Duck and Cover* is the film's own.
- The tunes the piano plays. They are old songs, out of copyright.
- The techniques, the hardware knowledge and the tools this rests on. The [credits](https://film-to-atari.retroverse.studio/#before) name them. No code comes from MovieCart, whose file layout we write to.

## How the work is checked

I check the work by playing it: in Stella, in the browser, and from a Harmony cartridge on a real Atari 2600. That is the plan for each stage of this project. I also have an UnoCart and a Wi-Fi cartridge and will test on those next. I do not review the code line by line; the automated checks below do that job.

`make test` plays the horse in an emulator (6502.ts), three times round. On every TV frame, every pixel must match the converted picture, the pictures must come in order and stay for the right time, and the frame must be exactly 262 lines, the length an NTSC television expects. Films of random dots and colours go through the same check, with a small allowance for dots changed on purpose so that emulators recognise the cartridge. For films with sound, every sample that reaches the sound chip must be the right one and arrive exactly two lines after the last. Every cartridge with sound on the web page is played from start to end this way. Another test changes one dot and confirms the check notices. If Stella is installed, it is asked what type of cartridge the horse is.

It then opens the page in Chrome with no window, at desk and phone sizes. It checks that the horse on the screen is showing the film's own pictures and that Pause and Play work. It chooses each of the other films, checks its pictures, and compares what goes to the loudspeaker with the film's own sound. It makes cartridges from four short test clips, one of them split over two cartridges, on the page for your own clips, saves them as a visitor would, and plays the saved files in the emulator, where every pixel and sample must be right. It also saves three whole films as MovieCart files and reads them back, dot by dot. The emulator in the tests cannot play those files. Two made on the page, one in MovieCart's look and one in two-tone, were also played, outside `make test`, by a copy of the MovieCart part of Stella joined to that emulator: 36 TV frames and 1,000 samples in a row of each were exactly those in the file. It also checks that every inside link is there, and that the page asks no other site for anything. It also checks that a clip shown beside its cartridge is at the same moment, by where a ball is in each picture.

Mistakes may remain. If you find one, please [open an issue](https://github.com/retroverse-studios/film-to-atari/issues) or send a pull request.

## The project history

Commits a model helped with carry a co-author line, from the first one on. Treat the whole project as made with AI help.

More of this kind of work is at [2600.retroverse.studio](https://2600.retroverse.studio/) and [worlds.retroverse.studio](https://worlds.retroverse.studio/), and the way of working is the subject of the book [*Design the Game, Direct the AI*](https://michael-borck.github.io/design-the-game-direct-ai/).
