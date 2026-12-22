; Film to Atari, sharp: the program that plays a film 96 pixels wide with recorded sound.
; One copy, in the last 2K of the cartridge. Each other 2K slice holds a picture and its sound.
;
; A picture is 96 pixels by 116 lines in the middle of the screen, and it flickers. The two
; sprites, three copies of each, make six columns of 8 pixels with gaps of 8. One TV frame shows
; columns 0, 2, 4 ... and the next stands 8 pixels to the right and shows 1, 3, 5 ... This is
; Picture Cart's wide picture (../picture-cart/src/wide.asm, which has the timing worked out).
; MovieCart splits its columns between frames too, and showed how good a film can look that way.
; The two colours change every second line, and that leaves time for a sample of sound: see
; sound.asm for how the sound keeps its beat.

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

ROWS    = 58            ; pairs of lines
LOT     = 131

; The sound, then tables of 58 bytes, bottom row first. U: the first line of each two. L: the
; second. Where a table crosses a page a load is a cycle late, and the timing has room for it.
SOUND   = $F000
PAPER   = $F20C
INK     = $F246
U0      = $F280
U1      = $F2BA
U2      = $F2F4
U3      = $F32E
U4      = $F368
U5      = $F3A2
U6      = $F3DC
U7      = $F416
U8      = $F450
U9      = $F48A
U10     = $F4C4
U11     = $F4FE
L0      = $F538
L1      = $F572
L2      = $F5AC
L3      = $F5E6
L4      = $F620
L5      = $F65A
L6      = $F694
L7      = $F6CE
L8      = $F708
L9      = $F742
L10     = $F77C
L11     = $F7B6

; Two lines, with a sample at the start of the second. Leaves off at cycle 10 of that line.
        MAC PAIR
        sta WSYNC
        sta WSYNC
        lda (sound),y   ; 5
        sta AUDV0       ; 8
        dey             ; 10
        ENDM

; Two lines of picture. The arguments are the six columns of each line, then how many NOPs. The
; numbers are the cycle each instruction ends at, before the NOPs.
        MAC LINES
.row    sta WSYNC
        sta COLUBK      ; 3
        lda INK,y
        sta COLUP0      ; 10
        sta COLUP1      ; 13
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
        lda PAPER-1,y   ; 59: for the next row
        dey             ; 61
        bpl .row        ; 64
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

; The 146 lines with no picture: 68 under it, 3 of sync and 75 above the next. They play 73
; samples, at the start of every second line, as the picture does.
Blank   ldy #LOT-1
        sta WSYNC
        lda (sound),y
        sta AUDV0
        dey
        ldx #33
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
        lda #0          ; the beam on, 38 black lines before the picture, where a TV expects it
        sta VBLANK
        ldx #19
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
        lda frame
        lsr
        lda PAPER+ROWS-1
        bcs .odd
        jmp Even
.odd    jmp Odd

Black   lda #0
        sta WSYNC
        sta COLUBK
        sta GRP0
        sta GRP1
        lda #2
        sta VBLANK
        jmp Blank

Fine0   .byte $10, $90  ; 1 to the left, or 7 to the right
Fine1   .byte $00, $80  ; none, or 8 to the right

        align 256
Even    LINES U0,U2,U4,U6,U8,U10,L0,L2,L4,L6,L8,L10,1
        jmp Black
        align 256
Odd     LINES U1,U3,U5,U7,U9,U11,L1,L3,L5,L7,L9,L11,2
        jmp Black

; Written in by src/film.js
Count   .byte 1         ; how many pictures
Hold    .byte 5         ; how many TV frames each one stays

        ORG $FFFA
        .word Start, Start, Start
