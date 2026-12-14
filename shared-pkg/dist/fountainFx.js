"use strict";
// ============================================================================
// Animated plaza fountain — PixelFX sprite sheet, PRE-RENDERED.
// Never run the pixelfx code live in the game (CPU cost): the sheet
// (fountain-square.png + fountain-square.json, 60 frames) is drawn once by
// `node tools/render.mjs water/fountain-square --sheet` in the pixelfx trial
// repo and bundled here as client assets; the renderer only swaps the
// already-built frame textures.
//
// The effect was custom-built for this game: the basin is a rounded-square
// diamond whose edges run along the tile axes, SY = 0.5 matching the game's
// 2:1 projection proj(wx,wy) = [(wx-wy)*16, (wx+wy)*8] (renderer.ts:7).
// Do NOT change the geometry here — re-render the sheet instead.
//
// Pure module: no PIXI, no DOM, no asset imports — the shared test suite
// imports it directly (see packages/shared/test/fountain.test.ts).
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.FOUNTAIN_BLOCK_OFFSETS = exports.FOUNTAIN_LOCAL_Y = exports.FOUNTAIN_LOCAL_X = exports.FOUNTAIN_ZONE = exports.FOUNTAIN_SCALE = exports.FOUNTAIN_ORIGIN_Y = exports.FOUNTAIN_ORIGIN_X = exports.FOUNTAIN_SHEET_H = exports.FOUNTAIN_SHEET_W = exports.FOUNTAIN_FRAME_H = exports.FOUNTAIN_FRAME_W = exports.FOUNTAIN_FPS = exports.FOUNTAIN_FRAMES = void 0;
exports.fountainFrameAt = fountainFrameAt;
exports.fountainGridRect = fountainGridRect;
exports.validateFountainSheet = validateFountainSheet;
/** Frames in the sheet, at 30fps = a 2s loop. */
exports.FOUNTAIN_FRAMES = 60;
exports.FOUNTAIN_FPS = 30;
/** One frame, px. */
exports.FOUNTAIN_FRAME_W = 120;
exports.FOUNTAIN_FRAME_H = 104;
/** Sheet pixel size: 8 cols x 8 rows of 120x104 frames (60 used). */
exports.FOUNTAIN_SHEET_W = 960;
exports.FOUNTAIN_SHEET_H = 832;
/** Frame pivot = the ground point the sprite sits on (bottom-centre). */
exports.FOUNTAIN_ORIGIN_X = 60;
exports.FOUNTAIN_ORIGIN_Y = 96;
/**
 * Render scale in world px (1 = frame pixels map 1:1 to world pixels).
 * 1:1 first: basin diamond 72px wide (~2.25 tiles) vs the old static base
 * 1.9 tiles (~61px); the jets rise ~72px above the ground point vs the old
 * 16px pillar — taller, as a fountain should be. Judge from the phone-width
 * probe and lower this only if it dwarfs the plaza.
 */
exports.FOUNTAIN_SCALE = 1;
/**
 * Placement — MOVED 2026-12-04 (user order, phone screenshot day 2 02:36):
 * the fountain was drawn OVER a person standing at its base, so it moves
 * to the middle of the plaza: toward 7 o'clock (screen down-left = +wy)
 * 2 tiles and toward 4 o'clock (screen down-right = +wx) 1 tile, from Z12
 * local (8,6) -> (9,8), i.e. world (40,18) -> (41,20). (Zone ids encode
 * row/col as Z{row}{col}, so Z12 is array index 7, origin (32,12) — NOT
 * (40,30); (40,30) is the Z22 lake. The renderer places the prop with
 * zt('Z12', 9, 8), which already uses the right origin.) The prop blocks
 * its own tile plus the 3 neighbours (a 2x2 footprint); the depth key
 * stays x+y+2. Side effect of the move: the old spot (40.5,18.5) is the
 * Z12 map-travel target, so it is walkable again — the known Z12 travel
 * bug may be fixed by this move (probe to confirm).
 */
exports.FOUNTAIN_ZONE = 'Z12';
exports.FOUNTAIN_LOCAL_X = 9;
exports.FOUNTAIN_LOCAL_Y = 8;
exports.FOUNTAIN_BLOCK_OFFSETS = [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
];
/** Frame index for an elapsed time (seconds), looping 0..59. */
function fountainFrameAt(elapsedSec) {
    const t = Number.isFinite(elapsedSec) ? Math.max(0, elapsedSec) : 0;
    return Math.floor(t * exports.FOUNTAIN_FPS) % exports.FOUNTAIN_FRAMES;
}
/**
 * Expected frame rect on the sheet's 8-column grid — the cross-check for the
 * sheet JSON (the renderer uses the JSON's own rects at runtime).
 */
function fountainGridRect(frame) {
    const i = ((Math.floor(frame) % exports.FOUNTAIN_FRAMES) + exports.FOUNTAIN_FRAMES) % exports.FOUNTAIN_FRAMES;
    return {
        x: (i % 8) * exports.FOUNTAIN_FRAME_W,
        y: Math.floor(i / 8) * exports.FOUNTAIN_FRAME_H,
        w: exports.FOUNTAIN_FRAME_W,
        h: exports.FOUNTAIN_FRAME_H,
    };
}
/**
 * Validate a parsed fountain-square.json. Returns a list of problems
 * (empty = valid). Checks: object shape, sheet size, 30fps / 60 frames,
 * every frame rect 120x104 inside the 960x832 sheet, matching the grid,
 * unrotated. The renderer refuses the sheet (falls back to the old static
 * sprite) when this is non-empty.
 */
function validateFountainSheet(data) {
    const errors = [];
    if (!data || typeof data !== 'object')
        return ['sheet is not an object'];
    const d = data;
    const size = d.meta?.size;
    if (size?.w !== exports.FOUNTAIN_SHEET_W || size?.h !== exports.FOUNTAIN_SHEET_H) {
        errors.push(`meta.size is ${size?.w}x${size?.h}, expected ${exports.FOUNTAIN_SHEET_W}x${exports.FOUNTAIN_SHEET_H}`);
    }
    const px = d.meta?.pixelfx;
    if (px?.fps !== exports.FOUNTAIN_FPS) {
        errors.push(`meta.pixelfx.fps is ${px?.fps}, expected ${exports.FOUNTAIN_FPS}`);
    }
    if (px?.frames !== exports.FOUNTAIN_FRAMES) {
        errors.push(`meta.pixelfx.frames is ${px?.frames}, expected ${exports.FOUNTAIN_FRAMES}`);
    }
    if (!Array.isArray(d.frames)) {
        errors.push('frames is not an array');
        return errors;
    }
    if (d.frames.length !== exports.FOUNTAIN_FRAMES) {
        errors.push(`frames has ${d.frames.length} entries, expected ${exports.FOUNTAIN_FRAMES}`);
        return errors;
    }
    for (let i = 0; i < d.frames.length; i++) {
        const f = d.frames[i];
        const r = f?.frame;
        const want = fountainGridRect(i);
        if (r?.x !== want.x ||
            r?.y !== want.y ||
            r?.w !== want.w ||
            r?.h !== want.h) {
            errors.push(`frame ${i} rect is ${r?.x},${r?.y} ${r?.w}x${r?.h}, expected ${want.x},${want.y} ${want.w}x${want.h}`);
            continue;
        }
        if (typeof r.x !== 'number' ||
            typeof r.y !== 'number' ||
            r.x < 0 ||
            r.y < 0 ||
            r.x + r.w > exports.FOUNTAIN_SHEET_W ||
            r.y + r.h > exports.FOUNTAIN_SHEET_H) {
            errors.push(`frame ${i} rect is outside the sheet bounds`);
        }
        if (f.rotated)
            errors.push(`frame ${i} is rotated`);
    }
    return errors;
}
//# sourceMappingURL=fountainFx.js.map