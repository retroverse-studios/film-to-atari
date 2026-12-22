; Film to Atari, with recorded sound: the program that plays a film and its sound together.
; Like src/film.asm, there is one copy, in the last 2K of the cartridge, and each 2K slice
; holds a picture. Here the slice also holds the sound that goes with the picture.
;
; A picture is 40 blocks wide and 192 lines tall, each line with dots of its own. The two colours
; change every second line: these 96 pairs of lines are called rows here.
; Drawing two lines leaves time for one sample of sound: a number from 0 to 15 written straight to
; the volume. A TV frame is 262 lines, so it plays 131 samples, 7,860 a second, and every one
; has to be exactly two lines after the last, or the picture's 60 frames a second can be heard
; as a hum. So nothing here waits on a timer. The lines with no picture are counted out too.
;
; The sound comes in lots of 131, one for each TV frame the picture stays. A lot is stored in the
; order Y counts through it: the picture's 96 samples backwards, then the other 35 backwards.

        processor 6502

VSYNC   = $40           ; the TV registers at their second address: see film.asm
VBLANK  = $41
WSYNC   = $42
COLUPF  = $48
COLUBK  = $49
PF0     = $4D
PF1     = $4E
PF2     = $4F
AUDV0   = $59
RAMBANK = $3E
SLICE   = $3F

picture = $80           ; the slice showing, from 0
left    = $81           ; TV frames until the next one
sound   = $82           ; where this TV frame's sound is (2 bytes)
next    = $84           ; and the next one's

ROWS    = 96
LOT     = 131

; 96 bytes each, bottom row first. Some cross a page, which makes a load a cycle late. The dots
; have room for that; a sample may come one cycle in 152 late, which is far too little to hear.
PAPER   = $F000
INK     = $F060
B0      = $F0C0         ; B: the first line of a row
B1      = $F120
B2      = $F180
B3      = $F1E0
B4      = $F240
B5      = $F2A0
C0      = $F300         ; C: the second
C1      = $F360
C2      = $F3C0
C3      = $F420
C4      = $F480
C5      = $F4E0
SOUND   = $F540

; Two lines, with a sample at the start of the second. Leaves off at cycle 10 of that line.
        MAC PAIR
        sta WSYNC
        sta WSYNC
        lda (sound),y   ; 5
        sta AUDV0       ; 8
        dey             ; 10
        ENDM

        SEG CODE
        ORG $F800
Start
        sei
        cld
        ldx #$FF
        txs
        lda #0
        ldx #$40
.clear  sta $00,x
        inx
        bne .clear
        sta RAMBANK     ; 85 3E A9 00: how emulators know a 3E cartridge
        lda #0
        sta SLICE       ; AUDC0 is 0, so the volume is all there is to the sound
        lda Hold
        sta left
        lda #<SOUND
        sta sound
        lda #>SOUND
        sta sound+1
        lda #2
        sta VBLANK

; The 70 lines with no picture: 30 under it, 3 of sync and 37 above the next. They play 35
; samples, at the start of every second line, as the picture does.
Blank   ldy #LOT-1
        sta WSYNC
        lda (sound),y
        sta AUDV0
        dey
        ldx #14
.under  PAIR
        dex
        bne .under
        sta WSYNC       ; the sync starts and ends at cycle 13, so it is three lines exactly
        nop
        nop
        nop
        nop
        lda #2
        sta VSYNC       ; 13
        sta WSYNC
        lda (sound),y
        sta AUDV0
        dey
        sta WSYNC
        sta WSYNC
        lda (sound),y
        sta AUDV0       ; 8
        lda #0
        sta VSYNC       ; 13
        dey

        ; Which sound and which picture come next. All of it fits in one line.
        sta WSYNC
        dec left
        beq .turn
        lda sound       ; the same picture: on to its next lot
        clc
        adc #LOT
        sta next
        lda sound+1
        adc #0
        sta next+1
        jmp .set
.turn   lda Hold
        sta left
        lda #<SOUND
        sta next
        lda #>SOUND
        sta next+1
        ldx picture
        inx
        cpx Count
        bcc .to
        ldx #0          ; after the last picture, the first
.to     stx picture     ; 45
.set    sta WSYNC
        lda (sound),y
        sta AUDV0
        dey
        ldx #17
.above  PAIR
        dex
        bne .above

        lda picture     ; at 14 in the last line before the picture
        sta SLICE
        lda next
        sta sound
        lda next+1
        sta sound+1
        lda #0
        sta VBLANK      ; 37
        ldy #ROWS-1
        ldx INK,y
        lda PAPER,y     ; 47
        jmp Row

        align 256
Row     sta WSYNC
        sta COLUBK      ; 3
        stx COLUPF      ; 6
        lda B0,y
        sta PF0         ; 13
        lda B1,y
        sta PF1         ; 20
        lda B2,y
        sta PF2         ; 27
        lda B3,y
        sta PF0         ; 34: the left PF0 has gone by at 28
        lda B4,y
        sta PF1         ; 41: PF1 at 39
        nop
        lda B5,y
        sta PF2         ; 50: PF2 at 49, and it comes round at 65
        sta WSYNC
        lda (sound),y   ; 5
        sta AUDV0       ; 8
        lda C0,y
        sta PF0         ; 15
        lda C1,y
        sta PF1         ; 22
        lda C2,y
        sta PF2         ; 29
        lda C3,y
        sta PF0         ; 36
        lda C4,y
        sta PF1         ; 43
        lda C5,y
        sta PF2         ; 50
        dey
        ldx INK,y       ; ready for the next row. After the last one these are not used
        lda PAPER,y
        cpy #$FF
        bne Row         ; 65
        lda #0
        sta WSYNC
        sta COLUBK
        sta PF0
        sta PF1
        sta PF2
        lda #2
        sta VBLANK
        jmp Blank

; Written in by src/film.js
Count   .byte 1         ; how many pictures
Hold    .byte 5         ; how many TV frames each one stays

        ORG $FFFA
        .word Start, Start, Start
