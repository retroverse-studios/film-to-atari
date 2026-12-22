# Journal

What was asked, what came back, what was turned down and why, in the order it happened. Newest at the bottom. "The model" is the generative AI model in the session. This is the raw material for a `MAKING-OF.md` later.

The full record of each session is kept on Michael's machine in `journal-raw/`, which is not in git.

## Before this repo, 2026-12-22

The idea came up while making [2600 Goggles](https://github.com/retroverse-studios/2600-goggles), and its journal has the conversation. Michael first chose to build on MovieCart, then learned that it needs hardware of its own. The model should have said so before he chose. He settled on an ordinary cartridge, with the film converted one frame at a time by Picture Cart.

## 2026-12-22, session 1: the horse

Michael asked for the project to be set up and for the galloping horse to play on a loop as an ordinary cartridge, tested in the emulator.

**What was made.** One player program in the last 2K and one picture in each 2K slice, in Picture Cart's own table layout, so its packing code could be used as it is. Eleven pictures and the program need 24K; the file is 32K, the next standard size. The emulator checks passed the first time.

**3E, not 3F.** Neither the player nor the pictures need the extra RAM that 3E offers. But the emulator we use on web pages recognises 3E at 32K and takes 3F only at 8K, and other 3E games of ours are already in use. The program writes to the TV chip at its second address, so that a cartridge or emulator that treats 3E like 3F should not change slice by accident. That has not been tried.

**Speed.** Five TV frames a picture, 12 pictures a second, close to the speed on the 2600 Goggles page.

**Steady colours.** For the horse this was already solved: the sky and grass are painted in the same bands on every picture. A real film will still need it.

**Still grass.** Michael tried the horse: "That looks good." He asked for a version with the grass lines held still, to compare. In the third picture all four feet are off the ground, so its grass has no legs in it. Every picture gets that grass, with its own legs drawn on top. A few specks near the feet still change. He chose the moving grass: it feels like a shadow, and the still grass feels sharper. The still version stays in the build as a comparison.

**The model's mistakes**

- The old plate has marks that came out as streaks in the sky and would have flashed. The model's first rule for removing them also removed the rider's head from the ninth picture, where it is not joined to the body. It showed when the pictures were looked at; the automatic checks compare the screen with the pictures and could not have caught it. The rule now takes only flat marks, five lines tall at most.

- On the web page the horse first sat three lines too low, with black bars above and below. The emulator keeps its own shape of screen and the box around it was a different one. The page test and a screenshot both showed it.

**The page.** Michael asked whether the project needed a landing page, and had already pointed film-to-atari.retroverse.studio at GitHub Pages. The model suggested a small one that plays the real cartridge, with room for the clip converter later. He said yes to the page, the public repo and a link from 2600 Goggles. The sky and grass on the page use the film's own colours on the film's own lines, so they carry on past the edges of the screen.

**Next.** Find the biggest file the Harmony and the UnoCart take, then the command that turns a clip into a cartridge.

## 2026-12-22, later: sound

Michael asked about sound: from Song to Atari, an AtariVox, or MovieCart's hardware? He had been talking it over in another session and brought the notes here. None of that hardware is needed. He wants to make a silent movie, and had an idea for finding the time: give up some detail in each picture and let the movement fill it in.

**It works, in the emulator.** With 96 rows of two lines each, there is time for a sample of recorded sound on every second line, 7,850 a second. The other session's notes had called this the hard one that might not work. The colours change once a row, and the sample goes where they were. The samples have to be evenly spaced through the lines with no picture as well, or the 60 frames a second would be heard as a hum, so the program counts out every line and uses no timer. The horse looks much the same at half the detail.

**To compare:** the horse in full detail, the horse in 96 rows with hoofbeats, and a ten-second one with part of *Pole Ten*, the Last Spur song, to show a real recording. The song version stays on Michael's machine: the songs have a licence of their own.

**What it costs.** A picture and its sound fill a 2K slice, so 512K holds about 21 seconds at 12 pictures a second, or 25 at 10.

**Films.** Looked at early films for the first real one. The Serpentine Dance films suit the console best: one bright moving shape on a dark ground. Not chosen yet.
