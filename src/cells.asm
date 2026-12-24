; Film to Atari, colour cells: the program that plays a film with four colours on every pair of lines,
; on black or another colour, and recorded sound. One copy, in the last 2K. Each other 2K slice holds a picture and its sound.
;
; Inspired by MovieCart, by Lodef Mode, whose cells of 8 dots by a line each have a colour. Its
; cartridge has a processor to feed the console. Here the console fetches everything itself. A first
; version gave all twelve cells of a row their own colour too. That left time for only three of them on a
; line, so each was lit a quarter of the time.
;
; This one is wide.asm with a colour for each sprite and none behind them. Six cells fit on a
; line, and each is lit half the time. The three copies of a sprite share its colour, and the other TV
; frame has two more. So columns 0, 4 and 8 share one, and so do 1, 5 and 9, then 2, 6 and 10, then 3, 7 and 11.
; The colours change every second line.
;
; It is 96 dots by 108 lines: 28 tables of 54 bytes and four lots of 131 samples just fit in 2K.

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
RAMBANK = $3E
SLICE   = $3F

picture = $80           ; the slice showing, from 0
left    = $81           ; TV frames until the next one
sound   = $82           ; where this TV frame's sound is (2 bytes)
next    = $84           ; and the next one's
frame   = $86           ; counts TV frames: odd ones show the odd columns

ROWS    = 54            ; pairs of lines
LOT     = 131

; The sound, then tables of 54 bytes, bottom row first. K: the colours of columns 0, 1, 2 and 3. U: the first
; line of each two. L: the second. Where a table crosses a page a load is a cycle late, and the timing
; has room for it.
SOUND   = $F000
K0      = $F20C
K1      = $F242
K2      = $F278
K3      = $F2AE
U0      = $F2E4
U1      = $F31A
U2      = $F350
U3      = $F386
U4      = $F3BC
U5      = $F3F2
U6      = $F428
U7      = $F45E
U8      = $F494
U9      = $F4CA
U10     = $F500
U11     = $F536
L0      = $F56C
L1      = $F5A2
L2      = $F5D8
L3      = $F60E
L4      = $F644
L5      = $F67A
L6      = $F6B0
L7      = $F6E6
L8      = $F71C
L9      = $F752
L10     = $F788
L11     = $F7BE

; Two lines, with a sample at the start of the second. Leaves off at cycle 10 of that line.
        MAC PAIR
        sta WSYNC
        sta WSYNC
        lda (sound),y   ; 5
        sta AUDV0       ; 8
        dey             ; 10
        ENDM

; Two lines of picture. The arguments are the six columns of each line, how many NOPs, and the two colours. The
; numbers are the cycle each instruction ends at, before the NOPs.
        MAC LINES
.row    sta WSYNC
        sta COLUP0      ; 3
        lda {15},y
        sta COLUP1      ; 10
        bit picture     ; 13: only passes the time
        lda {1},y
        sta GRP0        ; 20
        lda {2},y
        sta GRP1        ; 27
        ldx {5},y       ; 31
        REPEAT {13}
        nop
        REPEND
        lda {3},y
        sta GRP0        ; 38
        lda {4},y
        sta GRP1        ; 45
        stx GRP0        ; 48
        lda {6},y
        sta GRP1        ; 55
        sta WSYNC
        lda (sound),y   ; 5
        sta AUDV0       ; 8
        lda {7},y
        sta GRP0        ; 15
        lda {8},y
        sta GRP1        ; 22
        ldx {11},y      ; 26
        lda picture     ; 29: these two only pass the time
        nop             ; 31
        REPEAT {13}
        nop
        REPEND
        lda {9},y
        sta GRP0        ; 38
        lda {10},y
        sta GRP1        ; 45
        stx GRP0        ; 48
        lda {12},y
        sta GRP1        ; 55
        lda {14}-1,y    ; 59: for the next row
        dey             ; 61
        bpl .row        ; 64
        lda #0          ; 65, or 67 with one more NOP
        sta COLUBK      ; 70 at the latest: past the end of the picture again
        sta WSYNC       ; 73. A jump first would be too late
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

; The 154 lines with no picture: 72 under it, 3 of sync and 79 above the next. They play 77
; samples, at the start of every second line, as the picture does.
Blank   ldy #LOT-1
        sta WSYNC
        lda (sound),y
        sta AUDV0
        dey
        ldx #35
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

        ; Player 0 to position 32 and player 1 to 48, or 8 further right in the odd frames
        sta WSYNC
        inc frame
        lda frame
        and #1
        tax
        lda Fine0,x
        sta HMP0
        lda Fine1,x
        sta HMP1
        sta WSYNC
        lda (sound),y
        sta AUDV0       ; 8
        dey
        ldx #3          ; 12
.across dex
        bne .across     ; 26
        lda frame       ; 29
        sta RESP0       ; 32
        nop
        sta RESP1       ; 37
        sta WSYNC
        sta HMOVE
        sta WSYNC
        lda (sound),y
        sta AUDV0
        dey
        ldx #15
.top    PAIR
        dex
        bne .top
        lda #0          ; the beam on, 42 black lines before the picture, where a TV expects it
        sta VBLANK
        ldx #21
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
        ldx Behind      ; 41
        ldy #ROWS-1     ; 43
        lda frame       ; 46
        lsr             ; 48
        bcs .odd        ; 50, or 51
        lda K0+ROWS-1   ; 54
        REPEAT 5
        nop
        REPEND
        stx COLUBK      ; 67: past the end of the picture, where the playfield covers it
        jmp Even        ; 70
.odd    lda K1+ROWS-1   ; 55
        REPEAT 5
        nop
        REPEND
        stx COLUBK      ; 68
        jmp Odd         ; 71

Black   sta GRP0
        sta GRP1
        lda #2
        sta VBLANK
        jmp Blank

Fine0   .byte $10, $90  ; 1 to the left, or 7 to the right
Fine1   .byte $00, $80  ; none, or 8 to the right

        align 256
Even    LINES U0,U2,U4,U6,U8,U10,L0,L2,L4,L6,L8,L10,1,K0,K2
        jmp Black
        align 256
Odd     LINES U1,U3,U5,U7,U9,U11,L1,L3,L5,L7,L9,L11,2,K1,K3
        jmp Black

; Written in by src/film.js
Count   .byte 1         ; how many pictures
Hold    .byte 5         ; how many TV frames each one stays
Behind  .byte 0         ; the colour between the dots

        ORG $FFFA
        .word Start, Start, Start
