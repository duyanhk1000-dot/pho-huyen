export interface SheetSpec {
    /** Asset base name (without extension). */
    key: string;
    /** Frames in the baked sheet. */
    frames: number;
    /** Playback fps (sampled rate — reproduces the original loop duration). */
    fps: number;
    frameW: number;
    frameH: number;
    cols: number;
    sheetW: number;
    sheetH: number;
}
export declare const FISH_SPEC: SheetSpec;
export declare const BIRD_SPEC: SheetSpec;
export declare const LEAVES_SPEC: SheetSpec;
export declare const PETALS_SPEC: SheetSpec;
export declare const FOG_SPEC: SheetSpec;
/** Firework sheet is copied as-is (not sampled): 109 frames, 11 cols. */
export declare const FIREWORK_SPEC: SheetSpec;
/**
 * Leaf/petal glyph atlases (prep-leaf-glyphs.py): 8 static 28x28 glyphs
 * in one row, one glyph per falling particle. fps is unused — particles
 * pick a glyph by index, they do not play the atlas as an animation.
 */
export declare const LEAF_GLYPH_SPEC: SheetSpec;
export declare const PETAL_GLYPH_SPEC: SheetSpec;
/** Frame index for an elapsed time (seconds), looping 0..frames-1. */
export declare function ambientFrameAt(elapsedSec: number, spec: SheetSpec): number;
export interface SheetFrameRect {
    x: number;
    y: number;
    w: number;
    h: number;
}
/** Expected frame rect on the sheet's grid (cols across, row-major). */
export declare function ambientGridRect(frame: number, spec: SheetSpec): SheetFrameRect;
/**
 * Validate a parsed sheet JSON against its spec. Returns a list of
 * problems (empty = valid). Checks: object shape, sheet size, frame
 * count, every frame rect matching the grid and inside the sheet,
 * unrotated. The renderer refuses the sheet (that effect simply does
 * not draw) when this is non-empty.
 */
export declare function validateAmbientSheet(data: unknown, spec: SheetSpec): string[];
