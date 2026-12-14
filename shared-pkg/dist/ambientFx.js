"use strict";
// ============================================================================
// Ambient sprite sheets — frame math + validation (PixelFX, pre-rendered).
// Same pattern as fountainFx.ts: the sheets are baked once by
// ~/workspace/phone-check/prep-ambient-sheets.py (sampled/cleaned from the
// pixelfx trial renders) and bundled as client assets; the renderer only
// swaps already-built frame textures. Never run pixelfx code live.
//
// Playback fps is the SAMPLED rate (the raw renders are 30fps; sampling
// every Nth frame stretches the loop back to its original duration):
//   fish 144f/4.8s -> 36f @ 7.5fps | bird 72f/2.4s -> 24f @ 10fps
//   leaves/petals 300f/10s -> 30f @ 3fps | fog 360f/12s -> 30f @ 2.5fps
//   firework 109f native @ 30fps
// (Torch flames were removed 2026-12-04 on the user's order — he does not
// want flames on the lamp posts. The torch-flame sheet is NOT bundled
// any more; the source sheets stay in ~/workspace/your_files/
// pixelfx-thu-hieu-ung/.)
//
// Pure module: no PIXI, no DOM — the shared test suite imports it directly.
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.PETAL_GLYPH_SPEC = exports.LEAF_GLYPH_SPEC = exports.FIREWORK_SPEC = exports.FOG_SPEC = exports.PETALS_SPEC = exports.LEAVES_SPEC = exports.BIRD_SPEC = exports.FISH_SPEC = void 0;
exports.ambientFrameAt = ambientFrameAt;
exports.ambientGridRect = ambientGridRect;
exports.validateAmbientSheet = validateAmbientSheet;
exports.FISH_SPEC = {
    key: 'fish-school-ambient',
    frames: 36,
    fps: 7.5,
    frameW: 136,
    frameH: 80,
    cols: 6,
    sheetW: 816,
    sheetH: 480,
};
exports.BIRD_SPEC = {
    key: 'bird-ambient',
    frames: 24,
    fps: 10,
    frameW: 112,
    frameH: 80,
    cols: 6,
    sheetW: 672,
    sheetH: 320,
};
exports.LEAVES_SPEC = {
    key: 'leaves-ambient',
    frames: 30,
    fps: 3,
    frameW: 320,
    frameH: 155,
    cols: 6,
    sheetW: 1920,
    sheetH: 775,
};
exports.PETALS_SPEC = {
    key: 'petals-ambient',
    frames: 30,
    fps: 3,
    frameW: 320,
    frameH: 155,
    cols: 6,
    sheetW: 1920,
    sheetH: 775,
};
exports.FOG_SPEC = {
    key: 'fog-ambient',
    frames: 30,
    fps: 2.5,
    frameW: 320,
    frameH: 180,
    cols: 6,
    sheetW: 1920,
    sheetH: 900,
};
/** Firework sheet is copied as-is (not sampled): 109 frames, 11 cols. */
exports.FIREWORK_SPEC = {
    key: 'firework-burst',
    frames: 109,
    fps: 30,
    frameW: 240,
    frameH: 248,
    cols: 11,
    sheetW: 2640,
    sheetH: 2480,
};
/**
 * Leaf/petal glyph atlases (prep-leaf-glyphs.py): 8 static 28x28 glyphs
 * in one row, one glyph per falling particle. fps is unused — particles
 * pick a glyph by index, they do not play the atlas as an animation.
 */
exports.LEAF_GLYPH_SPEC = {
    key: 'leaves-glyphs',
    frames: 8,
    fps: 1,
    frameW: 28,
    frameH: 28,
    cols: 8,
    sheetW: 224,
    sheetH: 28,
};
exports.PETAL_GLYPH_SPEC = {
    key: 'petals-glyphs',
    frames: 8,
    fps: 1,
    frameW: 28,
    frameH: 28,
    cols: 8,
    sheetW: 224,
    sheetH: 28,
};
/** Frame index for an elapsed time (seconds), looping 0..frames-1. */
function ambientFrameAt(elapsedSec, spec) {
    const t = Number.isFinite(elapsedSec) ? Math.max(0, elapsedSec) : 0;
    return Math.floor(t * spec.fps) % spec.frames;
}
/** Expected frame rect on the sheet's grid (cols across, row-major). */
function ambientGridRect(frame, spec) {
    const i = ((Math.floor(frame) % spec.frames) + spec.frames) % spec.frames;
    return {
        x: (i % spec.cols) * spec.frameW,
        y: Math.floor(i / spec.cols) * spec.frameH,
        w: spec.frameW,
        h: spec.frameH,
    };
}
/**
 * Validate a parsed sheet JSON against its spec. Returns a list of
 * problems (empty = valid). Checks: object shape, sheet size, frame
 * count, every frame rect matching the grid and inside the sheet,
 * unrotated. The renderer refuses the sheet (that effect simply does
 * not draw) when this is non-empty.
 */
function validateAmbientSheet(data, spec) {
    const errors = [];
    if (!data || typeof data !== 'object')
        return ['sheet is not an object'];
    const d = data;
    const size = d.meta?.size;
    if (size?.w !== spec.sheetW || size?.h !== spec.sheetH) {
        errors.push(`meta.size is ${size?.w}x${size?.h}, expected ${spec.sheetW}x${spec.sheetH}`);
    }
    if (!Array.isArray(d.frames)) {
        errors.push('frames is not an array');
        return errors;
    }
    if (d.frames.length !== spec.frames) {
        errors.push(`frames has ${d.frames.length} entries, expected ${spec.frames}`);
        return errors;
    }
    for (let i = 0; i < d.frames.length; i++) {
        const f = d.frames[i];
        const r = f?.frame;
        const want = ambientGridRect(i, spec);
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
            r.x + r.w > spec.sheetW ||
            r.y + r.h > spec.sheetH) {
            errors.push(`frame ${i} rect is outside the sheet bounds`);
        }
        if (f.rotated)
            errors.push(`frame ${i} is rotated`);
    }
    return errors;
}
//# sourceMappingURL=ambientFx.js.map