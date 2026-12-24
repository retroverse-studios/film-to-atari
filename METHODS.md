# What we learned, and whose methods these are

What works when a film goes onto an Atari 2600, and the people whose published work the looks are built on.

## What we learned

We wanted to get closer to MovieCart. It sends the console about 150K a second from its card. An ordinary cartridge runs out at 512K, so these films use about 30K a second and last 17 seconds at most.

Bold shapes in few colours work best: the turtle, the dinosaur, the outlaw, the horse. Grain and fine shading get lost, so most of the work is preparing a film before it is converted.

The page for [your own clips](https://film-to-atari.retroverse.studio/make.html) comes from that. It shows your clip in eleven looks, because no one look suits every film.

A look is one choice and what to make from it is another: one cartridge, a set of cartridges for a longer clip, or a whole film of up to 10 minutes. A whole film is a MovieCart file. It plays in Stella, or on a MovieCart, but not from an ordinary cartridge.

## Whose methods these are

The looks rest on work that other people published. The program is ours, and the ideas in it are theirs.

- **Finding edges.** John Canny's edge detector (1986), which starts from the Sobel operator by Irwin Sobel and Gary Feldman (1968). Edges uses both.
- **Parting light from dark.** Nobuyuki Otsu's method (1979), in Bold. Two-tone compares each dot with what is around it, which is known as adaptive thresholding.
- **Dots for the tones between.** Robert Floyd and Louis Steinberg's error diffusion (1976), in Colour cells and Fine cells. Bryce Bayer's pattern (1973), in Shaded.
- **Choosing two colours for a line.** Stuart Lloyd's method (1957), better known as k-means, comparing colours in Björn Ottosson's Oklab (2020).
- **Four from two.** Showing two pictures in turn so that the eye adds them up is an old trick on this console, often called flicker blending. The three looks with four tones or colours use it. K-means picks the colours for Four colours.
- **A colour for every 8 dots.** Lodef Mode's MovieCart, which inspired Colour cells and Fine cells.
- **Moving the sprites on every line.** [Andrew Towers's notes](https://www.atarihq.com/danb/files/TIA_HW_Notes.txt) on the console's video chip.
- **Sound.** The filters are from Robert Bristow-Johnson's *Audio EQ Cookbook*. Setting the volume thousands of times a second to play a recording is an old trick on this console.
