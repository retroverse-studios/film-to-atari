; Film to Atari: the program that plays a film. There is one copy of it, in the last 2K of the
; cartridge, which is always at $F800. The pictures are plain data, one in each 2K slice, and
; the slice wanted is switched in at $F000 (3E bank switching; no extra RAM is used).
;
; A picture is 40 blocks wide and 192 lines tall, with two colours of its own on every line.
; The way of drawing it is Picture Cart's full-screen one (../picture-cart/src/full.asm), and so
; is the layout of the tables: 192 bytes each and bottom line first. src/film.js fills them in.
;
; The TV registers are written at $40 to $7F, where they appear a second time. Some versions of
; this kind of cartridge change slice on any write below $40.

        processor 6502

VSYNC   = $40
VBLANK  = $41
WSYNC   = $42
COLUPF  = $48
COLUBK  = $49
PF0     = $4D
PF1     = $4E
PF2     = $4F
RAMBANK = $3E           ; writing here switches in cartridge RAM,
SLICE   = $3F           ; and here a 2K slice of the cartridge
INTIM   = $284
TIM64T  = $296

picture = $80           ; the slice showing, from 0
left    = $81           ; TV frames until the next one

PAPER   = $F000
INK     = $F100
B0      = $F200         ; PF0, PF1 and PF2 for the left half
B1      = $F300
B2      = $F400
B3      = $F500         ; and for the right
B4      = $F600
B5      = $F700

        SEG CODE
        ORG $F800
Start
        sei
        cld
        ldx #$FF
        txs
        lda #0
        ldx #$40
.clear  sta $00,x       ; clear the TV chip and RAM
        inx
        bne .clear
        sta RAMBANK     ; these four bytes, 85 3E A9 00, are how emulators know a 3E cartridge
        lda #0
        sta SLICE
        lda Hold
        sta left

Frame
        lda #2
        sta VBLANK
        sta WSYNC
        sta VSYNC
        sta WSYNC
        sta WSYNC
        lda #0
        sta WSYNC
        sta VSYNC
        lda #43
        sta TIM64T

        dec left
        bne .same
        lda Hold
        sta left
        ldx picture
        inx
        cpx Count
        bcc .next
        ldx #0          ; after the last picture, the first
.next   stx picture
.same   lda picture
        sta SLICE

.above  lda INTIM
        bne .above
        jsr Picture
        sta WSYNC
        lda #2
        sta VBLANK
        lda #34
        sta TIM64T
.under  lda INTIM
        bne .under
        jmp Frame

        align 256
Picture
        sta WSYNC
        lda #0
        sta VBLANK
        ldy #191
        ldx INK,y
        lda PAPER,y
.line   sta WSYNC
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
        dey
        ldx INK,y       ; ready for the next line. After the last one these are not used
        lda PAPER,y
        cpy #$FF
        bne .line       ; 65
        lda #0
        sta WSYNC
        sta COLUBK
        sta PF0
        sta PF1
        sta PF2
        rts

; Written in by src/film.js
Count   .byte 1         ; how many pictures
Hold    .byte 4         ; how many TV frames each one stays

        ORG $FFFA
        .word Start, Start, Start
