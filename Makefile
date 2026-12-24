#   make           the horse as a cartridge: build/horse.bin, and with still grass: build/horse-still-grass.bin
#   make sound     the horse with hoofbeats: build/horse-gallop.bin, and files to try on a Harmony: build/harmony/
#   make films     the horse with a song, and the seven other films: build/<name>.bin (needs ffmpeg and ../third-voice)
#   make page      the web page: site/ (needs ../landing-kit and pandoc for its AI statement and journal)
#   make test      plays cartridges in an emulator and checks every pixel, then tries the page in Chrome
#   make serve     look at the page at http://localhost:8604
#   make player    rebuilds the cartridge program after a change to src/film.asm, sound.asm, wide.asm, lines.asm or cells.asm (needs dasm)
#
# You need Node, ImageMagick, ffmpeg, and ../picture-cart beside this folder with its packages installed.

all: build/horse.bin

build/horse.bin: tools/horse.mjs src/film.js src/player.js films/horse-in-motion.jpg
	node tools/horse.mjs

player:
	node tools/build-player.mjs

sound: all build/dance.bin
	node tools/horse-sound.mjs
	node tools/for-harmony.mjs

# Each at the same time as the others with make -j
FILMS = dance moon train fantasmagorie gertie duck bunny
films: all $(FILMS:%=build/%.bin) build/horse-song.bin
$(FILMS:%=build/%.bin): build/%.bin: films/films.json tools/make-films.mjs tools/save.mjs tools/film.mjs src/steady.js src/looks.js src/cells.js src/prepare.js src/piano.js src/sound.js src/film.js src/player.js
	node tools/make-films.mjs $*
build/horse-song.bin: tools/horse-sound.mjs tools/save.mjs src/sound.js src/film.js src/player.js
	node tools/horse-sound.mjs ../third-voice/songs/last-spur/pole-ten.mp3 12 10.1

page: films
	node tools/build-page.mjs
	node ../landing-kit/pages.mjs

test: test-cart test-page
test-cart: films
	node --test test/film.test.mjs test/horse.test.mjs test/sound.test.mjs test/wide.test.mjs test/lift.test.mjs test/whole.test.mjs
test-page: page
	node tools/test-page.mjs
	node tools/test-make.mjs

serve:
	python3 -m http.server 8604 -d site

.PHONY: all player sound films page test test-cart test-page serve
