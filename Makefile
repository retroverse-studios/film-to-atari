#   make           the horse as a cartridge: build/horse.bin, and with still grass: build/horse-still-grass.bin
#   make sound     the horse with hoofbeats: build/horse-gallop.bin, and files to try on a Harmony: build/harmony/
#   make page      the web page: site/ (needs ../landing-kit and pandoc for its AI statement and journal)
#   make test      plays cartridges in an emulator and checks every pixel, then tries the page in Chrome
#   make serve     look at the page at http://localhost:8604
#   make player    rebuilds the cartridge program after a change to src/film.asm or sound.asm (needs dasm)
#
# You need Node, ImageMagick, and ../picture-cart beside this folder with its packages installed.

all: build/horse.bin

build/horse.bin: tools/horse.mjs src/film.js src/player.js films/horse-in-motion.jpg
	node tools/horse.mjs

player:
	node tools/build-player.mjs

sound: all
	node tools/horse-sound.mjs
	node tools/for-harmony.mjs

page: all
	node tools/build-page.mjs
	node ../landing-kit/pages.mjs

test: test-cart test-page
test-cart: all
	node --test test/film.test.mjs test/horse.test.mjs test/sound.test.mjs
test-page: page
	node tools/test-page.mjs

serve:
	python3 -m http.server 8604 -d site

.PHONY: all player sound page test test-cart test-page serve
