; Film to Atari, mini: the program that plays a film with a colour of its own for every 8 dots, and
; recorded sound. One copy, in the last 2K. Each other 2K slice holds a picture and its sound.
;
; A smaller relation of MovieCart, by Lodef Mode, whose cells of 8 dots by a line each have a colour. Its
; cartridge has a processor to feed the console. Here the console fetches everything itself, and
; there is time for three cells on a line: 12 columns take four goes. One TV frame shows columns
; 0, 4 and 8 on one line and 1, 5 and 9 on the next. The other shows 2, 6 and 10, then 3, 7 and 11.
; So a cell is lit a quarter of the time. The picture is darker than the others, and it flickers.
;
; It is 96 dots by 58 rows of two lines, on black. The first sprite, in two copies 64 pixels
; apart, is the first and third cell of a line and the second sprite is the one between. They
; move 8 pixels to and fro on every line, as in lines.asm, which has the story of the two HMOVEs.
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
frame   = $85           ; counts TV frames

ROWS    = 58            ; pairs of lines
LOT     = 131

; The first four pages start with a TV frame's sound each. After that, and in the last four, are tables
; of 58 bytes, bottom row first. D: the dots of each column. K: their colours.
SOUND   = $F000
D0      = $F083
D1      = $F0BD
D2      = $F183
D3      = $F1BD
D4      = $F283
D5      = $F2BD
D6      = $F383
D7      = $F3BD
D8      = $F400
D9      = $F43A
D10     = $F474
D11     = $F4AE
K0      = $F500
K1      = $F53A
K2      = $F574
K3      = $F5AE
K4      = $F600
K5      = $F63A
K6      = $F674
K7      = $F6AE
K8      = $F700
K9      = $F73A
K10     = $F774
K11     = $F7AE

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
        lda #4          ; two copies of the first sprite, 64 pixels apart, and one of the second
        sta NUSIZ0
        lda #0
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

        ; Player 0 to position 40 and player 1 to 72
        sta WSYNC
        lda #$20        ; 2 to the left
        sta HMP0
        lda #0
        sta HMP1
        sta WSYNC
        SAMPLE          ; 13
        ldx #3          ; 15
.across dex
        bne .across     ; 29
        bit picture     ; 32
        sta RESP0       ; 35
        nop
        nop
        bit picture     ; 42
        sta RESP1       ; 45
        sta WSYNC
        sta HMOVE
        sta WSYNC
        SAMPLE
        inc frame       ; 18: every other frame both go 16 further right, 8 at a time
        lda frame
        and #1
        tax
        lda Shift,x
        sta HMP0
        sta HMP1        ; 35
        sta WSYNC
        sta HMOVE
        sta WSYNC
        SAMPLE
        sta WSYNC
        sta HMOVE
        sta WSYNC
        SAMPLE
        ldx #13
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
        ldy #ROWS-1     ; 34
        lda frame
        lsr
        bcs .odd        ; 41, or 42 if it goes
        ldx #4
.wait0  dex
        bne .wait0      ; 62
        nop
        nop
        nop
        jmp Even        ; 71
.odd    ldx #4
.wait1  dex
        bne .wait1      ; 63
        nop
        bit picture
        jmp Odd         ; 71

Black   lda #0
        sta GRP0
        sta GRP1
        lda #2
        sta VBLANK
        jmp Blank

Shift   .byte 0, $80

        align 256
Even    sta HMOVE       ; 74 of the line before: 8 to the left
        lda D0,y
        sta GRP0        ; 5
        lda K0,y
        sta COLUP0      ; 12
        lda D4,y
        sta GRP1        ; 19
        lda K4,y
        sta COLUP1      ; 26
        lda #$80
        sta HMP0
        sta HMP1        ; 34
        lda D8,y
        ldx K8,y    ; 42
        nop
        sta GRP0        ; 47: between the two copies of the first sprite
        stx COLUP0      ; 50
        sta WSYNC
        sta HMOVE       ; 3: 8 to the right
        lda (sound),y
        sta AUDV0       ; 11
        lda D1,y
        sta GRP0        ; 18
        lda K1,y
        sta COLUP0      ; 25
        lda D5,y
        sta GRP1        ; 32
        lda K5,y
        sta COLUP1      ; 39
        sta HMCLR       ; 42
        lda D9,y
        ldx K9,y    ; 50
        sta GRP0        ; 53
        stx COLUP0      ; 56
        nop
        nop
        nop
        nop             ; 64
        dey
        nop             ; 68
        bpl Even        ; 71
        jmp Black

        align 256
Odd     sta HMOVE       ; 74 of the line before: 8 to the left
        lda D2,y
        sta GRP0        ; 5
        lda K2,y
        sta COLUP0      ; 12
        lda D6,y
        sta GRP1        ; 19
        lda K6,y
        sta COLUP1      ; 26
        lda #$80
        sta HMP0
        sta HMP1        ; 34
        lda D10,y
        ldx K10,y    ; 42
        nop
        sta GRP0        ; 47: between the two copies of the first sprite
        stx COLUP0      ; 50
        sta WSYNC
        sta HMOVE       ; 3: 8 to the right
        lda (sound),y
        sta AUDV0       ; 11
        lda D3,y
        sta GRP0        ; 18
        lda K3,y
        sta COLUP0      ; 25
        lda D7,y
        sta GRP1        ; 32
        lda K7,y
        sta COLUP1      ; 39
        sta HMCLR       ; 42
        lda D11,y
        ldx K11,y    ; 50
        sta GRP0        ; 53
        stx COLUP0      ; 56
        nop
        nop
        nop
        nop             ; 64
        dey
        nop             ; 68
        bpl Odd         ; 71
        jmp Black

; Written in by src/film.js
Count   .byte 1         ; how many pictures
Hold    .byte 4         ; how many TV frames each one stays

        ORG $FFFA
        .word Start, Start, Start
