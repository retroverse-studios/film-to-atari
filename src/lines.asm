; Film to Atari, steady: the program that plays a film 96 pixels wide with recorded sound and no
; flicker. One copy, in the last 2K of the cartridge. Each other 2K slice holds a picture and its sound.
;
; Like wide.asm, the two sprites make six columns of 8 pixels with gaps of 8, which is half of the
; picture. Here the other half is not left to the next TV frame but to the next line: columns
; 0, 2, 4 ... on one, and 1, 3, 5 ... on the one below. Every TV frame is the same, so nothing
; flickers. What is seen instead is fine lines, as every column has a dark line between its lit ones.
; There are 58 rows of dots where wide.asm has 116.
;
; So the sprites move 8 pixels on every line: right with an ordinary HMOVE at the start of a line,
; and left with one that ends at cycle 74 of the line before. A move that late goes 8 pixels
; further left than the number asked for, so asking for 0 gives 8. (Andrew Towers worked this out,
; in "Atari 2600 TIA Hardware Notes".)
;
; The loop counts every cycle. Nothing it reads crosses a page.

        processor 6502

VSYNC   = $40           ; the TV registers at their second address: see film.asm
VBLANK  = $41
WSYNC   = $42
NUSIZ0  = $44
NUSIZ1  = $45
COLUP0  = $46
COLUP1  = $47
COLUPF  = $48
COLUBK  = $49
CTRLPF  = $4A
PF0     = $4D
PF1     = $4E
RESP0   = $50
RESP1   = $51
AUDV0   = $59
GRP0    = $5B
GRP1    = $5C
HMP0    = $60
HMP1    = $61
HMOVE   = $6A
HMCLR   = $6B
RAMBANK = $3E
SLICE   = $3F

picture = $80           ; the slice showing, from 0
left    = $81           ; TV frames until the next one
sound   = $82           ; where this TV frame's sound is (2 bytes)
next    = $84           ; the high half of where the next one's is

ROWS    = 58            ; pairs of lines
LOT     = 131

; The first four pages start with a TV frame's sound each. After that, and in the last four, are
; tables of 58 bytes, bottom row first. C0 to C11 are the columns of the picture.
SOUND   = $F000
PAPER   = $F083
INK     = $F0BD
C0      = $F183
C1      = $F1BD
C2      = $F283
C3      = $F2BD
C4      = $F383
C5      = $F3BD
C6      = $F400
C7      = $F43A
C8      = $F474
C9      = $F4AE
C10     = $F500
C11     = $F53A

; A sample, at the same cycle as in the picture. Leaves off at cycle 13.
        MAC SAMPLE
        bit picture     ; 3: only passes the time
        lda (sound),y   ; 8
        sta AUDV0       ; 11
        dey             ; 13
        ENDM
        MAC PAIR
        sta WSYNC
        sta WSYNC
        SAMPLE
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
        lda #>SOUND     ; the low half is 0
        sta sound+1
        lda #6          ; three copies of each sprite, 32 pixels apart
        sta NUSIZ0
        sta NUSIZ1
        lda #1
        sta CTRLPF      ; mirror the playfield, which is black from the edges in to the picture
        lda #$F0
        sta PF0
        sta PF1
        lda #2
        sta VBLANK

; The 146 lines with no picture, as in wide.asm
Blank   ldy #LOT-1
        sta WSYNC
        SAMPLE
        ldx #33
.under  PAIR
        dex
        bne .under
        sta WSYNC       ; the sync starts and ends at cycle 16, so it is three lines exactly
        bit picture
        nop
        nop
        nop
        nop
        lda #2
        sta VSYNC       ; 16
        sta WSYNC
        SAMPLE
        sta WSYNC
        sta WSYNC
        bit picture
        lda (sound),y
        sta AUDV0       ; 11
        lda #0
        sta VSYNC       ; 16
        dey

        ; Which sound and which picture come next. All of it fits in one line.
        sta WSYNC
        dec left
        beq .turn
        ldx sound+1     ; the same picture: on to its next lot
        inx
        stx next
        jmp .set
.turn   lda Hold
        sta left
        lda #>SOUND
        sta next
        ldx picture
        inx
        cpx Count
        bcc .to
        ldx #0          ; after the last picture, the first
.to     stx picture
.set    sta WSYNC
        SAMPLE

        ; Player 0 to position 40 and player 1 to 56, where the odd columns are
        sta WSYNC
        lda #$20        ; 2 to the left
        sta HMP0
        lda #$10        ; 1 to the left
        sta HMP1
        sta WSYNC
        SAMPLE          ; 13
        ldx #3          ; 15
.across dex
        bne .across     ; 29
        bit picture     ; 32
        sta RESP0       ; 35
        nop
        sta RESP1       ; 40
        sta WSYNC
        sta HMOVE
        sta WSYNC
        SAMPLE
        ldx #15
.top    PAIR
        dex
        bne .top
        lda #0          ; the beam on, 38 black lines before the picture, where a TV expects it
        sta VBLANK
        ldx #19
.above  PAIR
        dex
        bne .above

        lda picture     ; 20 of the last line before the picture
        sta SLICE
        lda next
        sta sound+1
        sta HMCLR
        ldy #ROWS-1
        lda PAPER+ROWS-1
        jmp Enter

        align 256
; Two lines of picture. The numbers are the cycle each instruction ends at. The first line is the
; even columns, the second the odd ones.
Row     sta HMOVE       ; 74 of the line before: 8 to the left
        lda INK,y       ; 2
        sta COLUP0
        sta COLUP1      ; 8
        lda C0,y
        sta GRP0        ; 15
        lda C2,y
        sta GRP1        ; 22
        ldx C8,y        ; 26
        lda #$80
        sta HMP0
        sta HMP1        ; 34
        lda C4,y
        sta GRP0        ; 41
        lda C6,y
        sta GRP1        ; 48
        stx GRP0        ; 51
        lda C10,y
        sta GRP1        ; 58
        sta WSYNC
        sta HMOVE       ; 3: 8 to the right
        lda (sound),y
        sta AUDV0       ; 11
        lda C1,y
        sta GRP0        ; 18
        lda C3,y
        sta GRP1        ; 25
        ldx C9,y        ; 29
        nop
        sta HMCLR       ; 34
        lda C5,y
        sta GRP0        ; 41
        lda C7,y
        sta GRP1        ; 48
        stx GRP0        ; 51
        lda C11,y
        sta GRP1        ; 58
        lda PAPER-1,y   ; 62: for the next row
        dey             ; 64
        sta.w COLUBK    ; 68, past the end of the picture
        bpl Row         ; 71

        lda #0          ; 72
        sta COLUBK
        sta GRP0
        sta GRP1
        lda #2
        sta VBLANK
        jmp Blank

Enter   ldx #3          ; 43
.wait   dex
        bne .wait       ; 57
        nop
        nop
        bit picture     ; 64
        sta.w COLUBK    ; 68
        jmp Row         ; 71

; Written in by src/film.js
Count   .byte 1         ; how many pictures
Hold    .byte 4         ; how many TV frames each one stays

        ORG $FFFA
        .word Start, Start, Start
