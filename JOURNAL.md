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

## 2026-12-22, later still: five films and three horses

Michael asked for all of the films to go on the page, and for the horse three ways: silent, with hoofbeats and with a song. So the song version is now public after all, under the song's own licence.

**Steady colours.** Each row's two colours start from the last picture's and change only when they have to. The Serpentine Dance keeps its hand-painted colours. The others were black and white, and the colours are the model's.

**Gertie was the hard one.** McCay's thin lines vanish in 40 blocks. Filling in her outline from the front gave a green bottle, and from the side a green hill. Drawing the lines thicker lost her among the rocks. What works is a close view of her dance, filled in, with the lines of her arms and feet left open. In 76 of the 240 drawings the outline has gaps that let the sky in, so those show the drawing before.

**Music.** Michael offered two ways: Canturía, his own music tool, if it can do instrumentals, or public domain music. The model had already started on the second. A small program plays five tunes from the days of the films, or older, on a piano that is slightly out of tune, stretched so that each one ends with its film. Canturía is still open for another day.

**The model's mistakes**

- Two tools that needed each other would not start, and six new cartridge tests failed because the emulator has to be told the type of a cartridge over 32K. The cartridges were right.
- On the page, the caption under the chosen film was pale grey on white.

**Not known yet.** The tests show that the right samples arrive at the right time. They cannot say whether it sounds good.

## 2026-12-22, evening: sharper films

Michael looked at the films: "The resolution of the image is very poor", beside another demo he had seen, and "very abstract". He was not sure of the name. The closest in our credits is MovieCart, by Lodef Mode, so that was the comparison.

**First try: more lines.** Counting cycles again showed that the dots can change on all 192 lines and still leave time for the sound. It worked and hardly looked better. The height had never been the problem. The 40 blocks across were.

**Second try: 96 pixels.** MovieCart draws half its columns in one TV frame and half in the next. Picture Cart already had a picture like that, without sound. Drawn 116 lines tall, with two lines sharing their colours, a picture and its sound still fit in 2K. The Moon has a face again, the outlaw has a moustache, and Gertie is McCay's own drawing instead of a green shape. The program that filled her in is gone.

**What it costs.** The picture is the middle 60% of the screen's width, and it flickers. The horse stays as it was: a black shape on a bright sky would flicker badly.

**On the page.** The emulator's afterglow keeps the brighter of two frames, which gave stripes. It now shows the average of the last two, which is what an eye sees. How the flicker looks on a real television is for Michael to say.

**The model's mistake.** It chose 40 blocks for the first films without comparing the two kinds of picture side by side, and presented the result as the console's limit.

## 2026-12-22, night: ideas, hardware and a talking turtle

Michael had more ideas: show only the edges, make the picture two-tone, clean the film before converting it, use every second frame, and let the player choose between flicker and scanlines. He asked for a film with speech.

**Trying the treatments.** Edges suit drawings and lose live action. Two-tone and removing grain help the outlaw and the Moon. The films on the page have not been remade yet.

**Speech.** The demo is 17 seconds of *Duck and Cover* (1951), made for the US government, in which the narrator asks Bert the Turtle to come out. A speech recogniser was given the console's 16-level sound and wrote down nearly the same words as from the film.

**Bert needed Michael's preprocessing.** Converted as it was, the shell sank into a grey background. The film is now evened out first (slow changes of light are taken away) and then made two-tone at a fixed brightness. The model's first try at hiding stray marks also cut rows out of the shell.

**Real consoles.** He has an original console, an Atari 2600+, a Flashback 2, a Harmony, a PlusCart and an UnoCart. `make sound` now writes the dancer in six sizes, to find the biggest file each cartridge takes.

**What works.** Michael saw the trend: the outlaw, Gertie and Bert come out best, each a bold shape in few colours. So the Moon lost its grain and became yellow on black, Gertie became green lines on black, and *Fantasmagorie* got thinner lines. He found the Serpentine Dance hard to read, "just like a swirl". The original is a dancer hidden in whirling silk. It is shown closer now, and the page shows a frame of each film beside the same frame on the Atari. Bert is on the page.

## 2026-12-22: finished

Michael called it done: "shame we couldn't get closer to MovieCart but we tried."

**How far it got.** MovieCart sends about 150K a second from a memory card, through a processor of its own. An ordinary cartridge holds 512K in all, so these films use about 30K a second and stop at 17 seconds.

**Left undone.** A converter for other people's clips, a version without flicker, and finding the biggest file each of his cartridges takes.

**Where it leads.** His idea for a separate project: a movie maker for the 2600. Animation can hold and repeat its drawings, so the same space might tell a story of several minutes.

## 2026-12-22: open again, for your own clips and no flicker

Michael came back with two of the three things left undone: "add a convertor for people own clips and a version without flicker".

**No flicker.** His earlier idea of offering scanlines as a choice turned out to be the way. Half of the columns go on one line and half on the line below, so every TV frame is the same. The sprites have to jump 8 pixels on every line, which the hardware notes show how to do. The picture keeps its width and has half the dots.

**Your own clips.** He had asked whether people should try a few looks before they settle on one, or whether we should decide. The page does the first with our own style as the choices: bold, lines, shaded and colour, each shown on three moments of the clip. The looks set themselves up from the clip. They were tried on all six films with nothing set by hand. In the first try, bold was upset by Gertie's changing light, lines broke up, and black and white films came out brown and green.

**What it cannot do.** It opens what the browser can play. The old copy of *Duck and Cover* used for this project is an MP4 that Chrome will not show, and the page says so.

**Two faults found by looking at the page.** On a phone the steady picture had some lines twice as thick as others. And a sharp film on Pause lost half of its columns when the window changed size, which had been so since the sharp films went up. Both are fixed, and there is a check for each.

## 2026-12-22: three more looks, MovieCart files and a rabbit

Michael asked why MovieCart's quality is out of reach on an ordinary cartridge. After the answer he asked for MovieCart files as an option, if they play in Stella, and for three more looks: edges, two-tone and "miniMovieCart". He brought a Python test and then a JavaScript version of them from another session.

**What was taken from the other session.** The three looks. The JavaScript was close to what this project needed, so its method was kept and made to give dots and colour numbers in place of a finished picture. Tried on six films with nothing set by hand, edges kept whole outlines where our own lines look broke up. Its notes also describe a picture house that converts ordinary video as it plays. That suits our other project, the All-Day Picture House, and was left for it.

**Mini MovieCart does fit, at a price.** Those notes say that a colour for every 8 dots cannot be done on an ordinary cartridge. All of them on every line cannot. Three of twelve can, so the cells take turns, and each is lit a quarter of the time. The picture is dark and flickers more than the others.

**MovieCart files.** Our own writer, from the layout of the files, as MovieCart's code has a licence that this project's could not carry. Its picture is half the width of the screen and the full height, so the page offers a tall shape and a wide one.

**Big Buck Bunny.** Michael asked for it. It is the first film here that is not old. Its licence allows this with a credit, which is on the page. The scene was picked by trying four parts of the film in every look.

**The model's mistakes.** The page showed a new film before its Save button was ready, which a test caught. On a phone the MovieCart film ran off the side, which a picture of the page showed.

**A look is an artistic choice.** Michael watched the one-minute bunny in the MovieCart format: "That look watchable, music and sound." He asked whether that should now be the plan. The answer was to keep both, and he then set out how: "I see the 'encoding' almost as a artistic choice, so offer choice including MovieCart." He leans towards Mini MovieCart, since it needs no new hardware.

**So the page has two choices.** The look, and what to make from it: one cartridge, a set of cartridges, or the whole film. A cartridge file stops at 512K, in Stella as well, so a whole film in any look is saved as a MovieCart file. The whole of *Big Buck Bunny*, nearly ten minutes, took two minutes to convert in the browser and came to 140 MB.

**Two looks went.** He said one could go where two were alike. Edges replaced lines, and two-tone replaced colour.

**The old films in the new looks.** Michael assumed the films on the front page had been made again with the new methods. Only the rabbit had. The six others now come in edges, two-tone and Mini MovieCart too, beside the versions set by hand. In two-tone the dancer he had found "just like a swirl" is a clear shape.

**Credits for methods.** He asked whose edge detector it was. It is John Canny's. The names were in the README and not on the front page, and some were missing from both: Sobel and Feldman, Bayer, and Lloyd. They are in both places now.

**Where it arrived.** Michael found two-tone with sound "very watchable" and Mini MovieCart "not bad for 6507 for colour", with MovieCart there for anyone who wants the best picture. "Happy where we have arrived." At his request the page now says at the start how long a clip can be and keep its sound.

**Written down for others.** Michael asked where Mini MovieCart came from, and then for the differences and likenesses to be set out where anyone can find them. `COMPARE.md` does that, and is a page of the site.

**A new name.** Mini MovieCart is now called colour cells. Michael chose it, so that nobody takes it for a MovieCart product, and asked that MovieCart still be named as the inspiration. The files that ended in `-mini` now end in `-cells`.

**The originals, beside the copies.** Michael asked for three things on the front page: a MovieCart version of each film, the horse's own photograph to compare, and to know what "Our pick" was. The name told nobody anything. It meant settings chosen for that one film, so it is now "Tuned for this film", and a line under the buttons says what was chosen. He then asked for the film itself beside the Atari's in place of a still, as in the demo from the other session. The model first timed the film by the emulator's reported speed, and a test found it up to a second out. It now counts the TV frames the emulator has made, and keeps within about a tenth of a second.

**Fine colour cells.** The other session drew two kinds. Fine is MovieCart's layout, 192 lines, and no ordinary cartridge can feed it. It is the MovieCart look here, so it did not get a button of its own.

**An audit, and the clip beside the cartridge.** Michael asked for the site to be audited, and for the film beside the Atari's on the page for your own clips too. That page now shows the visitor's clip next to what was made from it, cut and zoomed the same way and in step. A big clip can take a while to find its place, so it aims ahead by what the last search took.

An accessibility checker found one table that a keyboard could not scroll. Reading the code found more. A clip dropped outside the box made the browser leave the page. A long conversion was slowed down in a tab out of sight, gave no idea of the time left, and could be lost by closing the tab. A visitor with no clip had nothing to try, so there is now a button for Bert the Turtle.

**A shorter front page.** Michael agreed to move what we learned and the list of methods to a page of their own, `METHODS.md`. The front page keeps a short credit and a link.

**The stills go.** The model suggested a slider over the two still pictures on the front page. Michael asked whether the stills were needed at all, now that the film can play beside the Atari's. They were not. The film is now beside it from the start, with a button to hide it.

**Fine colour cells, settled.** Michael wanted to be sure that the cartridge uses the best method the 6507 can run, whatever it is called. The model compared the demo's code with ours. Both of the demo's versions were one routine with two settings, and ours is the fine one, over black. It makes Colour cells and the MovieCart look alike, at different sizes. `COMPARE.md` now says so.

**Colour cells, done again.** Michael came back to it. His aim was never what fits a cartridge file. It was the best picture the 6507 can make of a film by itself. He asked for options to be compared, and then to keep every look and improve this one. Counting the processor's time showed where the old version lost out: a colour for every block left time for only three blocks on a line. Sharing one colour among a sprite's three blocks costs no more time than the sharp player already takes. It gives four colours on a line and twice the light.

The model drew the options from the same frames before writing the program. Four colours came out far closer to MovieCart than the old version did. The first way of choosing them turned the rabbit's belly yellow, as it shared a colour with a flower. Now most of the blocks that share a colour win, and one odd block does not tint the rest. The new pictures and their sound still fit 2K, after leaving out four lines at the top and four at the bottom.

**Nothing a visitor cannot have.** The front page films had a version called "Tuned for this film", with settings made by hand. Michael asked what it meant, and then saw the fault in it: someone who brings their own clip has no such choice. "Would rather only see options that a user of the page" can use. So those versions are gone. Each film now comes in the looks from the page for your own clips, made by the same program with the same settings. The model compared the two, and the page's own Bold was already as good.

**Tint.** Michael asked for a tint. Two-tone, Colour cells and MovieCart keep a clip's colours, so a black and white clip came out grey. It can now be amber, blue, green or rose, as old films were often dyed.

**The sound, written down.** Michael checked that a film with its own sound plays as a recording. It does, and so does the piano. `COMPARE.md` now says where each film's sound comes from and how it is made ready.

**Blocks again.** The first films were in 40 wide blocks, before the sharper pictures. Michael asked if they were worth bringing back to compare, and pointed to Picture House, which has them. The model drew the same frame of all seven films and advised the comparison page only, as most clips look worse in blocks. Michael wanted both: "If the user want block, let them have blocks." So it is the seventh look for your own clip. It needed no new program for the console, as the one with the hoofbeats already draws it with sound. Black and white clips first came out with bands of green and brown, so a clip in greys now keeps to greys. At first no film on the front page had it. Then Michael asked for the dancer and the moon, the two that suit it best.

**Fine cells.** The look we called MovieCart is our own program, so Michael asked for another name, with MovieCart credited as the inspiration. It is now Fine cells. A film saved for that cartridge is still called a MovieCart file, because that is what it is.

**Four tones and four colours.** Michael wondered what four-tone would look like, and if he was mixing up tones and colours. They are two things, so a trial for Picture House had both beside Two-tone, and he liked them all. He asked for them here, as this is the place to explore, while Picture House and Switchbox show the ones he thinks best. The first trial was only a drawing. For a real cartridge, two pictures are shown in turn and the eye adds them up. They come out dimmer than in the trial, flicker more, and last half as long. The trial went on to eight tones and eight colours. Michael stopped there: a cartridge would need three pictures in turn, and it began to feel like styling for a modern screen and not something the console's TIA chip would show.

**Another colour behind the dots.** Michael also asked if the black between the dots was a choice, and if grey or beige might look better. It was our choice. The page now offers both. The cartridge program had one line's end in which to change the colour out of sight, and the first try was a cycle too late, which gave every second TV frame a line too many. The tests caught it. Light backgrounds make a pale picture.

**Dark scenes.** Picture House had a program that lifts the shadows of dark scenes. Michael asked for it here, and set a rule: all work on the pictures belongs in this project, and Picture House only shows the result. So the program moved here and Picture House borrows it. The page gets a clip one picture at a time, so there the lift holds two and a half seconds of pictures to see what is coming. A test checks that this gives the same pictures as measuring the whole film first.

**Fine cells with four tones.** Michael wants Picture House down to the original film, two looks for a plain cartridge and two that need a MovieCart. Only Fine cells needed one, so this is a second: two pictures of cells in turn, each block with a bright colour and a dimmer one. In a trial on four films it had much less speckle than Fine cells. It was judged from drawings of what the eye would add up, which do not show the flicker.

**Questions from a newcomer.** Michael asked what the 17 seconds depends on, whether it was ROM, RAM or bank switching, and what a MovieCart file is. He guessed others would ask the same, so the answers are now on the front page and at the top of the comparison. Looking up flash cartridges for it showed that some stop at 32K, so a full 512K film will not run on all of them. Which of his own can take one is still to be tried.

**The idea, in Michael's words.** It is a proof of concept: pretend it is 1977, and all you have is an Atari and a television that only works on the game channel. This is how the movie would look. The front page now says so before it explains the files.
