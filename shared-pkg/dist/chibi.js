"use strict";
// ===========================================================================
// @hanoi-virtual/shared — Chibi skeleton + skin character renderer (pure).
//
// Port of the v3 design mockup (~/workspace/your_files/vh-chibi/
// draw_game_characters.py): ONE skeleton, 36×60 pixel grid, chibi
// (big head, full body), SIMPLE legs (no big stride), arms ATTACHED close
// to the body, NEAT face that is not square, ALL SQUARES, 2:1 isometric
// tilt (SY=0.5 — the sprite stands on a 2:1 tile, same as the game).
//
// Pure TypeScript, no DOM / canvas / pixi: it draws into a ChibiGrid
// (a cell matrix), so node --test can assert exact pixels. The client
// blits the finished grid into a cached canvas texture.
//
// Pipeline (renderChibiSprite): 36×60 design grid → downsample 2:1 to
// 18×30 (the in-world size, same footprint as the old charCanvas) → place
// at offset (1,1) in a 20×32 sprite → 1-cell black outline on the OUTER
// silhouette only (flood-fill exterior; interior holes get none).
//
// Walk frames: 0 = standing (both feet planted), 1 = left foot lifted,
// 2 = right foot lifted (pose A, the designed pose). Arms stay in pose A
// on every frame, like the old renderer (only the legs alternate).
// Front = facing the camera (fd != 3); back = back of the head, no face,
// no chest print, no apron.
// ===========================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChibiGrid = exports.CHIBI_OUTLINE = exports.CHIBI_SPRITE_H = exports.CHIBI_SPRITE_W = exports.CHIBI_GRID_H = exports.CHIBI_GRID_W = void 0;
exports.drawDesignPrint = drawDesignPrint;
exports.frameLift = frameLift;
exports.drawChibi = drawChibi;
exports.downsampleChibi = downsampleChibi;
exports.addChibiOutline = addChibiOutline;
exports.renderChibiSprite = renderChibiSprite;
const appearance_js_1 = require("./appearance.js");
exports.CHIBI_GRID_W = 36;
exports.CHIBI_GRID_H = 60;
exports.CHIBI_SPRITE_W = 20;
exports.CHIBI_SPRITE_H = 32;
exports.CHIBI_OUTLINE = '#000000';
// Design constants (from the mockup).
const EYE = '#1A1A1A';
const EYE_HI = '#FFFFFF';
const BROW = '#2B2B2B';
const BROW_GREY = '#6E6E6E';
const MOUTH = '#8C4A2B';
const MOUTH_DARK = '#5A140C';
const BLUSH = '#F2A0A0';
const TIE = '#C0392B';
const BUTTON = '#F5DE7A';
const GOLD = '#E8C84D';
const STRAW = '#E8D44D';
const STRAW_L = '#F5DE7A';
const STRAW_S = '#C9A227';
const STRAW_D = '#B8961F';
const STRAW_O = '#8A6D1B';
const STRAW_L2 = '#FFF0A0';
const VISOR = '#1A1A1A';
// ── Grid ────────────────────────────────────────────────────────────────────
class ChibiGrid {
    constructor(w = exports.CHIBI_GRID_W, h = exports.CHIBI_GRID_H) {
        this.w = w;
        this.h = h;
        this.cells = Array.from({ length: h }, () => new Array(w).fill(null));
    }
    /** Fill a rect, clipped to the grid. */
    R(x, y, w, h, c) {
        for (let yy = Math.max(0, y); yy < Math.min(this.h, y + h); yy++) {
            for (let xx = Math.max(0, x); xx < Math.min(this.w, x + w); xx++) {
                this.cells[yy][xx] = c;
            }
        }
    }
    P(x, y, c) {
        this.R(x, y, 1, 1, c);
    }
    get(x, y) {
        if (x < 0 || y < 0 || x >= this.w || y >= this.h)
            return null;
        return this.cells[y][x];
    }
    opaque(x, y) {
        return this.get(x, y) !== null;
    }
    /** Count opaque cells (silhouette size — used by tests). */
    opaqueCount() {
        let n = 0;
        for (let y = 0; y < this.h; y++)
            for (let x = 0; x < this.w; x++)
                if (this.cells[y][x])
                    n++;
        return n;
    }
}
exports.ChibiGrid = ChibiGrid;
const HAIRSTYLES = {
    short: [
        [8, 10, 20, 1, 'H'], [7, 11, 22, 1, 'H'],
        [6, 12, 10, 1, 'H'], [21, 12, 10, 1, 'H'],
        [6, 13, 8, 1, 'H'], [23, 13, 8, 1, 'H'],
        [6, 14, 6, 1, 'H'], [25, 14, 6, 1, 'H'],
        [8, 10, 5, 1, 'H2'], [7, 11, 4, 1, 'L'],
    ],
    bob: [
        [8, 10, 20, 1, 'H'], [7, 11, 22, 1, 'H'],
        [6, 12, 10, 1, 'H'], [21, 12, 10, 1, 'H'],
        [6, 13, 8, 1, 'H'], [23, 13, 8, 1, 'H'],
        [6, 14, 6, 14, 'H'], [25, 14, 2, 14, 'H'], [27, 14, 4, 14, 'D'],
        [8, 10, 5, 1, 'H2'], [7, 11, 4, 1, 'L'],
        [7, 12, 1, 6, 'L'], [8, 20, 1, 3, 'H2'],
    ],
    bun: [
        [16, 4, 5, 1, 'H'], [15, 5, 7, 1, 'H'], [15, 6, 7, 1, 'H'],
        [16, 7, 5, 1, 'H'], [16, 8, 5, 1, 'H'], [17, 9, 3, 1, 'H'],
        [16, 9, 5, 1, 'T'],
        [8, 10, 20, 1, 'H'], [7, 11, 22, 1, 'H'],
        [6, 12, 10, 1, 'H'], [21, 12, 10, 1, 'H'],
        [6, 13, 8, 1, 'H'], [23, 13, 8, 1, 'H'],
        [6, 14, 6, 3, 'H'], [25, 14, 6, 3, 'H'],
        [8, 10, 5, 1, 'H2'], [16, 5, 2, 1, 'L'],
    ],
    spiky: [
        [10, 8, 3, 3, 'H'], [14, 6, 3, 5, 'H'], [18, 7, 3, 4, 'H'],
        [22, 6, 3, 5, 'H'], [26, 8, 3, 3, 'H'],
        [8, 10, 20, 1, 'H'], [7, 11, 22, 1, 'H'],
        [6, 12, 10, 1, 'H'], [21, 12, 10, 1, 'H'],
        [6, 13, 8, 1, 'H'], [23, 13, 8, 1, 'H'],
        [6, 14, 6, 1, 'H'], [25, 14, 6, 1, 'H'],
        [14, 6, 1, 2, 'H2'], [22, 6, 1, 2, 'H2'],
    ],
    long: [
        [8, 10, 20, 1, 'H'], [7, 11, 22, 1, 'H'],
        [5, 12, 11, 1, 'H'], [21, 12, 11, 1, 'H'],
        [5, 13, 9, 1, 'H'], [23, 13, 9, 1, 'H'],
        [5, 14, 7, 22, 'H'], [25, 14, 7, 22, 'H'],
        [8, 10, 5, 1, 'H2'], [6, 14, 1, 10, 'L'],
        [26, 20, 1, 6, 'D'],
    ],
    ponytail: [
        [8, 10, 20, 1, 'H'], [7, 11, 22, 1, 'H'],
        [6, 12, 10, 1, 'H'], [21, 12, 10, 1, 'H'],
        [6, 13, 8, 1, 'H'], [23, 13, 8, 1, 'H'],
        [6, 14, 6, 1, 'H'], [25, 14, 6, 1, 'H'],
        [28, 12, 3, 9, 'H'], [29, 21, 3, 10, 'H'],
        [27, 11, 4, 1, 'T'],
        [8, 10, 5, 1, 'H2'],
    ],
    topknot: [
        [16, 3, 5, 1, 'H'], [15, 4, 7, 1, 'H'], [15, 5, 7, 1, 'H'],
        [16, 6, 5, 1, 'H'], [16, 7, 5, 1, 'H'], [17, 8, 3, 1, 'H'],
        [16, 8, 5, 1, 'T'],
        [8, 10, 20, 1, 'H'], [7, 11, 22, 1, 'H'],
        [6, 12, 10, 1, 'H'], [21, 12, 10, 1, 'H'],
        [6, 13, 8, 1, 'H'], [23, 13, 8, 1, 'H'],
        [6, 14, 6, 3, 'H'], [25, 14, 6, 3, 'H'],
        [8, 10, 5, 1, 'H2'], [16, 4, 2, 1, 'L'],
    ],
    curly: [
        [12, 7, 13, 1, 'H'], [8, 8, 21, 1, 'H'], [6, 9, 25, 1, 'H'],
        [5, 10, 27, 1, 'H'], [4, 11, 29, 1, 'H'],
        [4, 12, 12, 1, 'H'], [21, 12, 12, 1, 'H'],
        [4, 13, 10, 1, 'H'], [23, 13, 10, 1, 'H'],
        [4, 14, 8, 11, 'H'], [25, 14, 8, 11, 'H'],
        [5, 25, 7, 4, 'H'], [25, 25, 7, 4, 'H'],
        [8, 8, 5, 1, 'H2'], [5, 10, 4, 1, 'L'], [12, 7, 4, 1, 'H2'],
    ],
    sidepart: [
        [8, 10, 4, 1, 'H'], [12, 10, 17, 1, 'H'],
        [7, 11, 4, 1, 'H'], [11, 11, 18, 1, 'H'],
        [8, 12, 7, 1, 'H'], [21, 12, 10, 1, 'H'],
        [8, 13, 5, 1, 'H'], [23, 13, 8, 1, 'H'],
        [8, 14, 3, 3, 'H'], [25, 14, 6, 11, 'H'],
        [12, 10, 4, 1, 'H2'],
        [11, 10, 1, 2, 'S'],
    ],
    bald: [],
};
/** Hair styles whose hair covers the whole back of the head. */
const LONG_BACK_HAIR = ['bob', 'long', 'curly', 'ponytail'];
function drawHair(g, style, hpal, skin) {
    const m = {
        H: hpal.base, L: hpal.light, D: hpal.dark, H2: hpal.hi, T: TIE, S: skin.base,
    };
    for (const [x, y, w, h, role] of HAIRSTYLES[style])
        g.R(x, y, w, h, m[role]);
}
// ── Face ────────────────────────────────────────────────────────────────────
// Face box x11–26, y12–25. Brows y13–15, eyes y16–19, nose (18,19–20),
// mouth y22–23, blush y20–21. Every face shares the box, so faces are
// interchangeable skins on the same head joint.
function drawHeadBase(g, s) {
    g.R(15, 12, 7, 1, s.base);
    g.R(16, 12, 5, 1, s.hi);
    g.R(13, 13, 11, 1, s.base);
    g.R(11, 14, 15, 10, s.base);
    g.R(11, 14, 2, 7, s.light);
    g.R(24, 14, 2, 10, s.shadow);
    g.R(11, 24, 15, 1, s.base);
    g.R(11, 25, 15, 1, s.dark);
}
function drawFace(g, skin, f) {
    const S = skin;
    drawHeadBase(g, S);
    const bcol = f.brows === 'grey' ? BROW_GREY : BROW;
    const b = f.brows;
    if (b === 'flat' || b === 'grey') {
        g.P(14, 14, bcol);
        g.P(15, 14, bcol);
        g.P(16, 15, bcol);
        g.P(20, 15, bcol);
        g.P(21, 14, bcol);
        g.P(22, 14, bcol);
    }
    else if (b === 'raised') {
        g.P(14, 13, bcol);
        g.P(15, 13, bcol);
        g.P(16, 14, bcol);
        g.P(20, 14, bcol);
        g.P(21, 13, bcol);
        g.P(22, 13, bcol);
    }
    else if (b === 'angled') {
        g.P(14, 13, bcol);
        g.P(15, 14, bcol);
        g.P(16, 15, bcol);
        g.P(20, 15, bcol);
        g.P(21, 14, bcol);
        g.P(22, 13, bcol);
    }
    else if (b === 'thin') {
        g.P(14, 14, bcol);
        g.P(15, 14, bcol);
        g.P(21, 14, bcol);
        g.P(22, 14, bcol);
    }
    const e = f.eyes;
    if (e === 'normal' || e === 'small') {
        const h = e === 'normal' ? 3 : 2;
        g.R(14, 16, 2, h, EYE);
        g.P(14, 16, EYE_HI);
        g.R(21, 16, 2, h, EYE);
        g.P(21, 16, EYE_HI);
    }
    else if (e === 'big') {
        g.R(13, 16, 3, 4, EYE);
        g.P(13, 16, EYE_HI);
        g.R(20, 16, 3, 4, EYE);
        g.P(20, 16, EYE_HI);
    }
    else if (e === 'narrow') {
        g.R(14, 17, 2, 1, EYE);
        g.R(21, 17, 2, 1, EYE);
    }
    else if (e === 'closed') {
        g.P(14, 17, EYE);
        g.P(15, 17, EYE);
        g.P(15, 18, EYE);
        g.P(21, 17, EYE);
        g.P(22, 17, EYE);
        g.P(21, 18, EYE);
    }
    else if (e === 'half') {
        g.R(14, 17, 2, 2, EYE);
        g.P(14, 17, EYE_HI);
        g.R(21, 17, 2, 2, EYE);
        g.P(21, 17, EYE_HI);
    }
    g.P(18, 19, S.shadow);
    g.P(18, 20, S.shadow);
    const m = f.mouth;
    if (m === 'smile') {
        g.P(16, 22, MOUTH);
        g.P(17, 23, MOUTH);
        g.P(18, 23, MOUTH);
        g.P(19, 22, MOUTH);
    }
    else if (m === 'open') {
        g.R(16, 22, 4, 1, MOUTH);
        g.R(17, 23, 2, 1, MOUTH_DARK);
    }
    else if (m === 'straight') {
        g.R(16, 23, 4, 1, MOUTH);
    }
    else if (m === 'small') {
        g.P(17, 23, MOUTH);
        g.P(18, 23, MOUTH);
    }
    else if (m === 'calm') {
        g.P(17, 22, MOUTH);
        g.P(18, 22, MOUTH);
    }
    if (f.blush) {
        g.R(11, 20, 2, 2, BLUSH);
        g.R(24, 20, 2, 2, BLUSH);
    }
    if (f.wrinkle) {
        g.P(13, 20, S.shadow);
        g.P(14, 20, S.shadow);
        g.P(22, 20, S.shadow);
        g.P(23, 20, S.shadow);
    }
}
function drawGlasses(g) {
    g.R(13, 15, 4, 3, '#1A1A1A');
    g.R(20, 15, 4, 3, '#1A1A1A');
    g.R(17, 16, 3, 1, '#1A1A1A');
    g.P(13, 15, '#FFFFFF');
    g.P(20, 15, '#FFFFFF');
}
// ── Hats (drawn after the face — they sit on top of the hair) ─────────────
function drawHat(g, hat, color) {
    if (hat === 'none' || hat === null)
        return;
    if (hat === 'nonla') {
        g.R(16, 1, 4, 1, STRAW_L2);
        g.R(15, 2, 2, 1, STRAW_L2);
        g.R(17, 2, 2, 1, STRAW_L);
        g.R(19, 2, 2, 1, STRAW_S);
        g.R(13, 3, 2, 1, STRAW_L2);
        g.R(15, 3, 5, 1, STRAW);
        g.R(20, 3, 3, 1, STRAW_S);
        g.R(11, 4, 2, 1, STRAW_L);
        g.R(13, 4, 7, 1, STRAW);
        g.R(20, 4, 4, 1, STRAW_S);
        g.R(9, 5, 2, 1, STRAW_L);
        for (let x = 11; x < 23; x += 2) {
            g.R(x, 5, 1, 1, STRAW);
            g.R(x + 1, 5, 1, 1, STRAW_D);
        }
        g.R(23, 5, 3, 1, STRAW_S);
        g.R(7, 6, 3, 1, STRAW_L);
        g.R(10, 6, 13, 1, STRAW);
        g.R(23, 6, 5, 1, STRAW_S);
        g.R(5, 7, 3, 1, STRAW_L);
        for (let x = 8; x < 28; x += 2) {
            g.R(x, 7, 1, 1, STRAW);
            g.R(x + 1, 7, 1, 1, STRAW_D);
        }
        g.R(28, 7, 3, 1, STRAW_S);
        g.R(3, 8, 3, 1, STRAW_L);
        g.R(6, 8, 20, 1, STRAW);
        g.R(26, 8, 6, 1, STRAW_S);
        g.P(3, 8, STRAW_O);
        g.P(31, 8, STRAW_O);
        g.R(2, 9, 32, 1, STRAW_D);
        g.P(2, 9, STRAW_O);
        g.P(33, 9, STRAW_O);
        return;
    }
    if (hat === 'straw') {
        g.R(14, 5, 8, 1, STRAW_L);
        g.R(13, 6, 10, 1, STRAW);
        g.R(12, 7, 12, 1, STRAW);
        g.R(12, 8, 12, 1, STRAW_S);
        g.R(6, 9, 24, 1, STRAW);
        g.R(5, 10, 26, 1, STRAW_S);
        g.R(4, 11, 28, 1, STRAW_D);
        g.P(4, 11, STRAW_O);
        g.P(31, 11, STRAW_O);
        g.R(14, 7, 8, 1, '#8A6D1B');
        return;
    }
    const C = color ?? appearance_js_1.TOP_PALETTES.blue;
    if (hat === 'cap') {
        g.R(13, 7, 10, 1, C.light);
        g.R(12, 8, 12, 1, C.base);
        g.R(11, 9, 14, 1, C.base);
        g.R(11, 10, 14, 1, C.shadow);
        g.R(10, 11, 16, 1, C.dark);
        g.P(18, 8, BUTTON);
        return;
    }
    if (hat === 'beanie') {
        g.R(13, 6, 10, 1, C.light);
        g.R(12, 7, 12, 1, C.base);
        g.R(11, 8, 14, 1, C.base);
        g.R(11, 9, 14, 1, C.shadow);
        g.R(11, 10, 14, 1, C.light);
        g.R(11, 11, 14, 1, C.shadow);
        g.R(11, 12, 14, 1, C.dark);
        return;
    }
    if (hat === 'beret') {
        g.R(12, 8, 12, 1, C.light);
        g.R(10, 9, 16, 1, C.base);
        g.R(9, 10, 18, 1, C.base);
        g.R(9, 11, 18, 1, C.shadow);
        g.R(9, 12, 18, 1, C.dark);
        g.P(24, 8, C.hi);
        return;
    }
    if (hat === 'police') {
        g.R(13, 6, 10, 1, C.light);
        g.R(12, 7, 12, 1, C.base);
        g.R(11, 8, 14, 1, C.base);
        g.R(11, 9, 14, 1, C.shadow);
        g.R(10, 10, 16, 1, '#1A1A1A');
        g.R(17, 7, 2, 2, GOLD);
        return;
    }
    if (hat === 'headscarf') {
        g.R(12, 7, 12, 1, C.light);
        g.R(9, 8, 18, 1, C.base);
        g.R(7, 9, 22, 1, C.base);
        g.R(6, 10, 24, 1, C.shadow);
        g.R(6, 11, 6, 3, C.base);
        g.R(24, 11, 6, 3, C.base);
        g.R(6, 14, 4, 6, C.shadow);
        g.R(26, 14, 4, 6, C.shadow);
        g.R(26, 12, 4, 2, C.dark);
        return;
    }
    if (hat === 'helmet') {
        // Square motorbike helmet: dome + dark visor slit on the front.
        g.R(13, 5, 10, 1, C.light);
        g.R(12, 6, 12, 1, C.base);
        g.R(11, 7, 14, 1, C.base);
        g.R(11, 8, 14, 2, C.shadow);
        g.R(11, 10, 14, 1, C.dark);
        g.R(11, 11, 14, 2, C.base);
        g.R(11, 13, 14, 1, C.shadow);
        g.R(13, 12, 10, 2, VISOR);
        g.P(13, 12, '#FFFFFF');
        return;
    }
}
// ── Torso ───────────────────────────────────────────────────────────────────
// Base torso x9–27, y28–41. `front` false = back view: plain fabric, no
// placket / buttons / lapels / open front / apron (stripes wrap around,
// so they stay).
function drawTorso(g, top, front) {
    const C = appearance_js_1.TOP_PALETTES[top.color];
    const style = top.style;
    if (style === 'robe') {
        g.R(9, 28, 1, 28, C.dark);
        g.R(10, 28, 2, 28, C.light);
        g.R(12, 28, 10, 28, C.base);
        g.R(22, 28, 4, 28, C.shadow);
        g.R(26, 28, 1, 28, C.dark2);
        g.R(27, 28, 1, 28, C.dark);
        if (front) {
            g.R(11, 28, 9, 1, C.light);
            g.R(14, 28, 8, 1, C.base);
            g.R(16, 29, 4, 24, C.shadow);
            g.R(13, 40, 10, 1, '#8A6D1B');
            g.R(13, 41, 10, 1, '#6B5215');
        }
        g.R(10, 55, 17, 1, C.light);
        return;
    }
    if (style === 'coat') {
        g.R(9, 28, 1, 18, C.shadow);
        g.R(10, 28, 2, 18, C.light);
        g.R(12, 28, 4, 18, C.base);
        g.R(20, 28, 6, 18, C.base);
        g.R(26, 28, 1, 18, C.dark);
        g.R(27, 28, 1, 18, C.dark2);
        if (front) {
            g.R(16, 28, 4, 18, '#E8E8E8');
            g.R(11, 28, 9, 1, C.light);
            g.R(13, 28, 2, 2, C.shadow);
            g.R(20, 28, 2, 2, C.shadow);
            g.R(16, 32, 4, 1, '#C0392B');
            g.R(17, 31, 2, 3, '#C0392B');
        }
        g.R(10, 45, 17, 1, C.light);
        return;
    }
    g.R(9, 28, 1, 14, C.dark);
    g.R(10, 28, 2, 14, C.light);
    g.R(12, 28, 10, 14, C.base);
    g.R(22, 28, 4, 14, C.shadow);
    g.R(26, 28, 1, 14, C.dark2);
    g.R(27, 28, 1, 14, C.dark);
    g.R(11, 28, 9, 1, C.light);
    if (!front) {
        if (style === 'striped') {
            for (const y of [31, 35, 39]) {
                g.R(10, y, 17, 1, C.shadow);
                g.R(12, y, 10, 1, C.light);
            }
        }
        g.R(10, 41, 6, 1, C.light);
        g.R(16, 41, 11, 1, C.shadow);
        return;
    }
    if (style === 'baba') {
        g.R(16, 29, 2, 12, C.shadow);
        g.R(16, 30, 2, 2, BUTTON);
        g.R(16, 34, 2, 2, BUTTON);
        g.R(16, 38, 2, 2, BUTTON);
        g.R(13, 28, 2, 1, C.shadow);
        g.R(18, 28, 2, 1, C.shadow);
        g.R(16, 28, 2, 1, '#D99A5F');
        g.R(13, 33, 1, 7, C.shadow);
        g.R(21, 33, 1, 7, C.shadow);
    }
    else if (style === 'striped') {
        for (const y of [31, 35, 39]) {
            g.R(10, y, 17, 1, C.shadow);
            g.R(12, y, 10, 1, C.light);
        }
    }
    else if (style === 'jacket') {
        g.R(15, 28, 6, 14, C.shadow);
        g.R(17, 28, 2, 14, '#F0F0F0');
        g.R(13, 28, 2, 2, C.dark);
        g.R(20, 28, 2, 2, C.dark);
        g.R(12, 36, 2, 2, C.dark);
    }
    else if (style === 'blazer') {
        g.R(14, 28, 2, 4, C.dark);
        g.R(20, 28, 2, 4, C.dark);
        g.R(17, 32, 2, 1, C.dark);
        g.P(18, 35, BUTTON);
        g.R(12, 37, 3, 1, C.shadow);
    }
    else if (style === 'vest') {
        g.R(11, 28, 5, 14, C.shadow);
        g.R(20, 28, 5, 14, C.shadow);
        g.R(12, 28, 3, 14, C.light);
        g.R(21, 28, 3, 14, C.light);
        g.R(17, 28, 2, 14, C.base);
    }
    else if (style === 'tee') {
        g.R(12, 36, 3, 2, C.shadow);
    }
    g.R(10, 41, 6, 1, C.light);
    g.R(16, 41, 11, 1, C.shadow);
    if (top.apron) {
        const A = appearance_js_1.TOP_PALETTES[top.apron];
        g.R(12, 30, 12, 12, A.base);
        g.R(12, 30, 2, 12, A.light);
        g.R(22, 30, 2, 12, A.shadow);
        g.R(13, 30, 2, 1, A.dark);
        g.R(21, 30, 2, 1, A.dark);
        g.R(15, 36, 6, 1, A.dark);
    }
}
// ── UGC design print (chest) ────────────────────────────────────────────────
// The 16×16 design grid prints on the shirt front, 14×14 cells at
// x11–24, y28–41 (the whole torso front). Front view only, casual tops
// only (tee / striped / jacket / vest — never on a robe, coat, bà ba or
// blazer). '.' and palette index 0 are transparent.
const DESIGN_PRINT_STYLES = ['tee', 'striped', 'jacket', 'vest'];
const PRINT_X = 11;
const PRINT_Y = 28;
const PRINT_W = 14;
const PRINT_H = 14;
function drawDesignPrint(g, designGrid, topStyle) {
    if (!DESIGN_PRINT_STYLES.includes(topStyle))
        return;
    if (typeof designGrid !== 'string' || designGrid.length < 256)
        return;
    for (let dy = 0; dy < PRINT_H; dy++) {
        for (let dx = 0; dx < PRINT_W; dx++) {
            const sx = Math.floor((dx * 16) / PRINT_W);
            const sy = Math.floor((dy * 16) / PRINT_H);
            const ch = designGrid[sy * 16 + sx];
            if (ch === '.' || ch === undefined)
                continue;
            const idx = parseInt(ch, 16);
            if (Number.isNaN(idx) || idx <= 0 || idx >= appearance_js_1.DESIGN_PALETTE.length)
                continue;
            const col = appearance_js_1.DESIGN_PALETTE[idx];
            if (col)
                g.P(PRINT_X + dx, PRINT_Y + dy, col);
        }
    }
}
// ── Arms (pose A, attached — no gap) ────────────────────────────────────────
// Left arm BACK (short, hand y37), right arm FORWARD (long, hand y41).
// sleeves 'long' → whole arm in top colour except the hands.
function drawArms(g, top, skin) {
    const C = appearance_js_1.TOP_PALETTES[top.color];
    const longSleeve = top.sleeves === 'long';
    const S = skin;
    g.R(7, 28, 2, 3, C.light);
    g.R(9, 28, 1, 3, C.base);
    if (longSleeve) {
        g.R(7, 31, 1, 6, C.base);
        g.R(8, 31, 1, 6, C.base);
        g.R(9, 31, 1, 6, C.shadow);
        g.R(7, 37, 3, 2, S.shadow);
        g.R(7, 37, 1, 2, S.dark);
    }
    else {
        g.R(7, 31, 1, 6, S.dark);
        g.R(8, 31, 1, 6, S.light);
        g.R(9, 31, 1, 6, S.shadow);
        g.R(7, 37, 3, 2, S.shadow);
        g.R(7, 37, 1, 2, S.dark);
    }
    g.R(27, 28, 1, 3, C.base);
    g.R(28, 28, 2, 3, C.shadow);
    g.R(30, 28, 1, 3, C.dark2);
    if (longSleeve) {
        g.R(27, 31, 2, 10, C.base);
        g.R(29, 31, 1, 10, C.shadow);
        g.R(30, 31, 1, 10, C.dark2);
        g.R(27, 41, 4, 2, S.shadow);
        g.R(30, 41, 1, 2, S.dark);
    }
    else {
        g.R(27, 31, 2, 10, S.base);
        g.R(29, 31, 1, 10, S.shadow);
        g.R(30, 31, 1, 10, S.dark2);
        g.R(27, 41, 4, 2, S.shadow);
        g.R(30, 41, 1, 2, S.dark);
    }
}
function drawNeck(g, skin) {
    g.R(14, 26, 8, 1, skin.base);
    g.R(14, 27, 8, 1, skin.dark);
}
// ── Legs + shoes ────────────────────────────────────────────────────────────
// lift: 'none' (both planted, bottom y56), 'left' / 'right' (that foot
// 1 cell up, bottom y55). Soles sit 2 cells below the leg bottom.
function drawLegs(g, bottom, skin, robe, lift) {
    const P = appearance_js_1.PANT_PALETTES[bottom.color];
    const style = bottom.style;
    if (robe)
        return;
    const leftBot = lift === 'left' ? 55 : 56;
    const rightBot = lift === 'right' ? 55 : 56;
    if (style === 'skirt') {
        g.R(12, 42, 12, 3, P.base);
        g.R(12, 42, 2, 3, P.light);
        g.R(22, 42, 2, 3, P.shadow);
        g.R(11, 45, 14, 3, P.base);
        g.R(11, 45, 2, 3, P.light);
        g.R(23, 45, 2, 3, P.shadow);
        g.R(10, 48, 16, 3, P.base);
        g.R(10, 48, 2, 3, P.light);
        g.R(24, 48, 2, 3, P.shadow);
        for (const [x, bot] of [[13, leftBot], [19, rightBot]]) {
            const h = bot - 51 + 1;
            g.R(x, 51, 1, h, skin.dark);
            g.R(x + 1, 51, 1, h, skin.light);
            g.R(x + 2, 51, 1, h, skin.base);
            g.R(x + 3, 51, 1, h, skin.shadow);
            g.R(x + 4, 51, 1, h, skin.dark2);
        }
        return;
    }
    if (style === 'shorts') {
        for (const [x, bot] of [[13, leftBot], [19, rightBot]]) {
            const h = bot - 42 + 1;
            g.R(x, 42, 1, h, P.dark);
            g.R(x + 1, 42, 1, h, P.hi);
            g.R(x + 2, 42, 1, h, P.base);
            g.R(x + 3, 42, 1, h, P.shadow);
            g.R(x + 4, 42, 1, h, P.dark2);
        }
        for (const [x, bot] of [[13, leftBot], [19, rightBot]]) {
            const h = bot - 49 + 1;
            g.R(x, 49, 1, h, skin.dark);
            g.R(x + 1, 49, 1, h, skin.light);
            g.R(x + 2, 49, 1, h, skin.base);
            g.R(x + 3, 49, 1, h, skin.shadow);
            g.R(x + 4, 49, 1, h, skin.dark2);
        }
        return;
    }
    for (const [x, bot] of [[13, leftBot], [19, rightBot]]) {
        const h = bot - 42 + 1;
        g.R(x, 42, 1, h, P.dark);
        g.R(x + 1, 42, 1, h, P.hi);
        g.R(x + 2, 42, 1, h, P.base);
        g.R(x + 3, 42, 1, h, P.shadow);
        g.R(x + 4, 42, 1, h, P.dark2);
        g.R(x + 2, 46, 1, 7, P.dark);
    }
}
function drawShoes(g, shoes, lift) {
    const leftSole = (lift === 'left' ? 55 : 56) + 2;
    const rightSole = (lift === 'right' ? 55 : 56) + 2;
    if (shoes === 'sandals') {
        for (const [x, sy] of [[13, leftSole], [19, rightSole]]) {
            g.R(x - 1, sy, 7, 1, '#4A2E14');
            g.R(x + 1, sy - 1, 2, 1, '#8B5A2B');
        }
    }
    else if (shoes === 'sneakers') {
        for (const [x, sy] of [[13, leftSole], [19, rightSole]]) {
            g.R(x - 1, sy - 1, 7, 2, '#F0F0F0');
            g.R(x - 1, sy, 7, 1, '#C8C8C8');
            g.R(x + 2, sy - 1, 2, 1, '#C0392B');
        }
    }
    else if (shoes === 'boots') {
        for (const [x, sy] of [[13, leftSole], [19, rightSole]]) {
            g.R(x, sy - 4, 5, 4, '#3D2A1A');
            g.R(x, sy - 4, 1, 4, '#5A4028');
            g.R(x - 1, sy, 7, 1, '#2A1A10');
            g.R(x - 1, sy - 1, 7, 1, '#3D2A1A');
        }
    }
    else if (shoes === 'heels') {
        for (const [x, sy] of [[13, leftSole], [19, rightSole]]) {
            g.R(x - 1, sy - 1, 7, 2, '#8B2E4A');
            g.R(x + 4, sy, 2, 1, '#8B2E4A');
        }
    }
}
// ── Bags (NEW slot — drawn after the torso, before the arms) ───────────────
// Front view: backpack = two straps over the shoulders; back view: the
// pack body. Handbag / basket / shoulder bag sit at the sides and read
// the same from both sides.
function drawBag(g, bag, bagColor, front) {
    if (bag === 'none')
        return;
    const C = appearance_js_1.TOP_PALETTES[bagColor];
    if (bag === 'backpack') {
        if (front) {
            g.R(12, 29, 2, 7, C.base);
            g.R(12, 29, 1, 7, C.light);
            g.R(22, 29, 2, 7, C.base);
            g.R(23, 29, 1, 7, C.shadow);
        }
        else {
            g.R(12, 29, 12, 12, C.base);
            g.R(12, 29, 2, 12, C.light);
            g.R(22, 29, 2, 12, C.shadow);
            g.R(12, 29, 12, 2, C.dark);
            g.R(15, 34, 6, 4, C.shadow);
            g.R(12, 40, 12, 1, C.dark);
        }
        return;
    }
    if (bag === 'handbag') {
        g.R(28, 39, 1, 3, C.dark);
        g.R(31, 39, 1, 3, C.dark);
        g.R(27, 41, 6, 5, C.base);
        g.R(27, 41, 1, 5, C.light);
        g.R(32, 41, 1, 5, C.shadow);
        g.P(29, 41, C.hi);
        g.P(30, 41, C.hi);
        return;
    }
    if (bag === 'basket') {
        g.R(2, 42, 8, 2, C.base);
        g.R(2, 44, 8, 3, C.shadow);
        g.R(2, 42, 8, 1, C.light);
        g.R(3, 40, 2, 2, '#4A8B4A');
        g.R(6, 40, 2, 2, '#E87AA8');
        return;
    }
    if (bag === 'shoulder') {
        // Stepped diagonal strap, left shoulder → right hip (squares only).
        for (let i = 0; i < 6; i++)
            g.R(12 + 2 * i, 29 + i, 2, 1, C.dark);
        g.R(24, 38, 6, 6, C.base);
        g.R(24, 38, 1, 6, C.light);
        g.R(29, 38, 1, 6, C.shadow);
        g.R(24, 38, 6, 2, C.dark);
        return;
    }
}
// ── Props (distinctive details, drawn last, in/near the hands) ─────────────
// Pose A hands: left (7–9, y37–38), right (27–30, y41–42).
function drawProp(g, prop) {
    if (!prop || prop === 'none')
        return;
    if (prop === 'book') {
        g.R(28, 37, 5, 6, '#8B2E2E');
        g.R(28, 37, 1, 6, '#6B1E1E');
        g.R(29, 38, 3, 4, '#F7F3E8');
        g.R(30, 39, 1, 2, '#C0392B');
    }
    else if (prop === 'clipboard') {
        g.R(3, 34, 7, 9, '#8A8A8A');
        g.R(4, 35, 5, 7, '#F7F3E8');
        g.R(5, 36, 3, 1, '#2B2B2B');
        g.R(5, 38, 3, 1, '#2B2B2B');
        g.R(5, 40, 2, 1, '#C0392B');
    }
    else if (prop === 'rod') {
        g.R(31, 14, 1, 28, '#5D4037');
        g.R(31, 14, 1, 2, '#8B5A2B');
        g.R(30, 36, 3, 2, '#C8C8C8');
        g.R(32, 42, 1, 4, '#8A8A8A');
    }
    else if (prop === 'pho_bowl') {
        g.P(7, 32, '#C8C8C8');
        g.P(8, 34, '#C8C8C8');
        g.P(6, 33, '#C8C8C8');
        g.R(3, 36, 8, 2, '#F0F0F0');
        g.R(3, 38, 8, 2, '#E8E8E8');
        g.R(4, 36, 6, 1, '#A83A2B');
        g.R(4, 38, 2, 1, '#2E8B8B');
    }
    else if (prop === 'basket_bread') {
        g.R(2, 42, 8, 2, '#8B5A2B');
        g.R(2, 44, 8, 3, '#6B4218');
        g.R(3, 41, 2, 1, '#E8C84D');
        g.R(6, 41, 2, 1, '#D9A06E');
        g.R(3, 40, 2, 1, '#F5DE7A');
    }
    else if (prop === 'basket_veg') {
        g.R(2, 42, 8, 2, '#8B5A2B');
        g.R(2, 44, 8, 3, '#6B4218');
        g.R(3, 40, 2, 2, '#4A8B4A');
        g.R(6, 40, 2, 2, '#6BA86B');
        g.R(5, 41, 2, 1, '#E87AA8');
    }
    else if (prop === 'seed_bag') {
        g.R(3, 43, 6, 5, '#7A5A3A');
        g.R(3, 43, 1, 5, '#9A7A55');
        g.R(4, 41, 1, 2, '#4A8B4A');
        g.R(6, 40, 2, 1, '#6BA86B');
    }
    else if (prop === 'stethoscope') {
        g.R(13, 27, 1, 8, '#2B2B2B');
        g.R(22, 27, 1, 8, '#2B2B2B');
        g.R(13, 35, 10, 1, '#2B2B2B');
        g.R(17, 34, 3, 3, '#C8C8C8');
    }
    else if (prop === 'beads') {
        for (let x = 13; x < 24; x += 2)
            g.P(x, 32, '#8A6D1B');
        for (let x = 14; x < 23; x += 2)
            g.P(x, 34, '#6B5215');
        g.R(17, 35, 2, 3, '#C0392B');
    }
    else if (prop === 'box') {
        g.R(28, 37, 7, 7, '#C9A227');
        g.R(28, 37, 1, 7, '#E8D44D');
        g.R(34, 37, 1, 7, '#8A6D1B');
        g.R(31, 37, 1, 7, '#8A6D1B');
        g.R(30, 40, 3, 1, '#C0392B');
    }
    else if (prop === 'wrench') {
        g.R(29, 41, 2, 6, '#8A8A8A');
        g.R(28, 40, 4, 2, '#C8C8C8');
        g.R(29, 40, 2, 1, '#2B2B2B');
    }
    else if (prop === 'brush') {
        g.R(29, 42, 2, 5, '#8B5A2B');
        g.R(29, 40, 2, 2, '#3A6BC4');
    }
    else if (prop === 'cup') {
        g.R(28, 40, 4, 4, '#F5DE7A');
        g.R(28, 40, 1, 4, '#FFF0A0');
        g.R(29, 39, 1, 2, '#C0392B');
        g.R(29, 40, 2, 1, '#E87AA8');
    }
    else if (prop === 'shawl') {
        g.R(10, 28, 16, 2, '#5A3570');
        g.R(10, 30, 2, 4, '#5A3570');
        g.R(24, 30, 2, 4, '#5A3570');
        g.R(12, 28, 3, 1, '#B88BC4');
    }
}
function frameLift(frame) {
    if (frame === 1)
        return 'left';
    if (frame === 2)
        return 'right';
    return 'none';
}
/**
 * Draw one character on the 36×60 grid. `designGrid` is the resolved
 * 16×16 UGC grid (256 chars) — null/undefined = plain shirt.
 */
function drawChibi(g, appearance, frame, front, designGrid) {
    const skin = appearance_js_1.SKIN_PALETTES[appearance.skin];
    const hpal = appearance_js_1.HAIR_PALETTES[appearance.hairColor];
    const lift = frameLift(frame);
    const robe = appearance.top.style === 'robe';
    drawLegs(g, appearance.bottom, skin, robe, lift);
    drawTorso(g, appearance.top, front);
    if (front && designGrid)
        drawDesignPrint(g, designGrid, appearance.top.style);
    drawBag(g, appearance.bag, appearance.bagColor, front);
    drawArms(g, appearance.top, skin);
    drawNeck(g, skin);
    if (front) {
        drawHair(g, appearance.hair, hpal, skin);
        drawFace(g, skin, appearance.face);
        if (appearance.glasses)
            drawGlasses(g);
    }
    else {
        // Back of the head: long hair covers it, short hair caps it, bald is
        // bare skin. No face, no glasses, no chest print, no apron.
        if (LONG_BACK_HAIR.includes(appearance.hair)) {
            g.R(11, 12, 15, 14, hpal.base);
            drawHair(g, appearance.hair, hpal, skin);
        }
        else if (appearance.hair === 'bald') {
            drawHeadBase(g, skin);
        }
        else {
            drawHeadBase(g, skin);
            drawHair(g, appearance.hair, hpal, skin);
        }
    }
    drawHat(g, appearance.hat, appearance.hat === 'none' ? null : appearance_js_1.TOP_PALETTES[appearance.hatColor]);
    drawProp(g, appearance.prop);
    drawShoes(g, appearance.shoes, lift);
}
// ── Downsample + outline ────────────────────────────────────────────────────
/**
 * 36×60 → 18×30. Each dest cell takes the first opaque source cell in
 * its 2×2 block (top-left, top-right, bottom-left, bottom-right), so
 * 1-cell details (eye highlights, wrinkles) survive the shrink instead
 * of being dropped by a blind top-left sample.
 */
function downsampleChibi(src) {
    const out = new ChibiGrid(18, 30);
    for (let dy = 0; dy < 30; dy++) {
        for (let dx = 0; dx < 18; dx++) {
            const c = src.get(2 * dx, 2 * dy) ??
                src.get(2 * dx + 1, 2 * dy) ??
                src.get(2 * dx, 2 * dy + 1) ??
                src.get(2 * dx + 1, 2 * dy + 1);
            if (c)
                out.P(dx, dy, c);
        }
    }
    return out;
}
/**
 * 1-cell black outline on the OUTER silhouette only. Flood-fill the
 * exterior background from the border, then paint every exterior
 * transparent cell that touches (4-neighbourhood) an opaque cell.
 * Interior holes (e.g. the gap between the legs) are never reached, so
 * they get no outline — never internal details (face, folds, buttons).
 */
function addChibiOutline(g, color = exports.CHIBI_OUTLINE) {
    const { w, h } = g;
    // Snapshot the silhouette FIRST: the paint loop below must test
    // against the original pixels, or freshly painted outline cells
    // would read as "silhouette" and the ring would bleed outward.
    const opaque = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => g.opaque(x, y)));
    const exterior = Array.from({ length: h }, () => new Array(w).fill(false));
    const queue = [];
    const push = (x, y) => {
        if (x < 0 || y < 0 || x >= w || y >= h)
            return;
        if (opaque[y][x] || exterior[y][x])
            return;
        exterior[y][x] = true;
        queue.push([x, y]);
    };
    for (let x = 0; x < w; x++) {
        push(x, 0);
        push(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
        push(0, y);
        push(w - 1, y);
    }
    while (queue.length > 0) {
        const [x, y] = queue.pop();
        push(x - 1, y);
        push(x + 1, y);
        push(x, y - 1);
        push(x, y + 1);
    }
    let n = 0;
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            if (!exterior[y][x] || opaque[y][x])
                continue;
            const touches = (x > 0 && opaque[y][x - 1]) || (x + 1 < w && opaque[y][x + 1]) ||
                (y > 0 && opaque[y - 1][x]) || (y + 1 < h && opaque[y + 1][x]);
            if (touches) {
                g.P(x, y, color);
                n++;
            }
        }
    }
    return n;
}
/**
 * Full pipeline: draw the 36×60 character, downsample to 18×30, place
 * at (1,1) in a 20×32 sprite and outline the silhouette. The client
 * blits the returned grid 1:1 into its cached texture — the sprite's
 * feet sit at the same line as the old 18×30 charCanvas (see renderer).
 */
function renderChibiSprite(appearance, frame, front, designGrid) {
    const g = new ChibiGrid(exports.CHIBI_GRID_W, exports.CHIBI_GRID_H);
    drawChibi(g, appearance, frame, front, designGrid);
    const small = downsampleChibi(g);
    const sprite = new ChibiGrid(exports.CHIBI_SPRITE_W, exports.CHIBI_SPRITE_H);
    for (let y = 0; y < 30; y++) {
        for (let x = 0; x < 18; x++) {
            const c = small.get(x, y);
            if (c)
                sprite.P(x + 1, y + 1, c);
        }
    }
    addChibiOutline(sprite);
    return sprite;
}
//# sourceMappingURL=chibi.js.map