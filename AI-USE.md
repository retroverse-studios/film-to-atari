# How AI is used to make Film to Atari

Some people in the Atari 2600 scene would rather not use or support things made with AI. This page is here so they can decide with the facts in front of them. It will be updated as the work goes on.

## What generative AI models did

- **Research and plan.** Looked into how films have been shown on a 2600 before, worked out what would fit on a cartridge, and wrote the plan from conversations with me.
- **Cartridge program.** Wrote the 6502 assembly in [`src/film.asm`](src/film.asm). The part that draws a picture is from Picture Cart, which was also made with AI help.
- **Code.** Wrote the program that joins pictures into a cartridge, the one that prepares the horse, and the tests.
- **Art.** Chose the sunset colours behind the horse.
- **Text.** Wrote the README, the journal and this file.

## What I did

I wanted a film on the console without an extra processor in the cartridge. I chose an ordinary cartridge over MovieCart's hardware, and saw the simple way to make it: convert the film one frame at a time with Picture Cart, which I already had, and join the frames. [`JOURNAL.md`](JOURNAL.md) records the decisions as they happen.

## What AI did not make

- The horse. Eadweard Muybridge photographed it in 1878.
- The techniques, the hardware knowledge and the tools this rests on. The [credits](README.md#credits) name them. No code comes from MovieCart.

## How the work is checked

I check the work by playing it: in Stella, in the browser once there is a page, and from a Harmony cartridge on a real Atari 2600. That is the plan for each stage of this project. I also have an UnoCart and a Wi-Fi cartridge and will test on those next. I do not review the code line by line; the automated checks below do that job.

`make test` plays the horse in an emulator (6502.ts), three times round. On every TV frame, every pixel must match the converted picture, the pictures must come in order and stay for the right time, and the frame must be exactly 262 lines, the length an NTSC television expects. Films of random dots and colours go through the same check, with a small allowance for dots changed on purpose so that emulators recognise the cartridge. Another test changes one dot and confirms the check notices. If Stella is installed, it is asked what type of cartridge the horse is.

Mistakes may remain. If you find one, please [open an issue](https://github.com/retroverse-studios/film-to-atari/issues) or send a pull request.

## The project history

Commits a model helped with carry a co-author line, from the first one on. Treat the whole project as made with AI help.

More of this kind of work is at [2600.retroverse.studio](https://2600.retroverse.studio/) and [worlds.retroverse.studio](https://worlds.retroverse.studio/), and the way of working is the subject of the book [*Design the Game, Direct the AI*](https://michael-borck.github.io/design-the-game-direct-ai/).
