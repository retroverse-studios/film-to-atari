#   make           the horse as a cartridge: build/horse.bin, and with still grass: build/horse-still-grass.bin
#   make test      plays cartridges in an emulator and checks every pixel
#   make player    rebuilds the cartridge program after a change to src/film.asm (needs dasm)
#
# You need Node, ImageMagick, and ../picture-cart beside this folder with its packages installed.

all: build/horse.bin

build/horse.bin: tools/horse.mjs src/film.js src/player.js films/horse-in-motion.jpg
	node tools/horse.mjs

player:
	node tools/build-player.mjs

test: all
	node --test test/film.test.mjs test/horse.test.mjs

.PHONY: all player test
