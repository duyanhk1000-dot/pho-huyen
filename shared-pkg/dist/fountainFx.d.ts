/** Frames in the sheet, at 30fps = a 2s loop. */
export declare const FOUNTAIN_FRAMES = 60;
export declare const FOUNTAIN_FPS = 30;
/** One frame, px. */
export declare const FOUNTAIN_FRAME_W = 120;
export declare const FOUNTAIN_FRAME_H = 104;
/** Sheet pixel size: 8 cols x 8 rows of 120x104 frames (60 used). */
export declare const FOUNTAIN_SHEET_W = 960;
export declare const FOUNTAIN_SHEET_H = 832;
/** Frame pivot = the ground point the sprite sits on (bottom-centre). */
export declare const FOUNTAIN_ORIGIN_X = 60;
export declare const FOUNTAIN_ORIGIN_Y = 96;
/**
 * Render scale in world px (1 = frame pixels map 1:1 to world pixels).
 * 1:1 first: basin diamond 72px wide (~2.25 tiles) vs the old static base
 * 1.9 tiles (~61px); the jets rise ~72px above the ground point vs the old
 * 16px pillar — taller, as a fountain should be. Judge from the phone-width
 * probe and lower this only if it dwarfs the plaza.
 */
export declare const FOUNTAIN_SCALE = 1;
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
export declare const FOUNTAIN_ZONE = "Z12";
export declare const FOUNTAIN_LOCAL_X = 9;
export declare const FOUNTAIN_LOCAL_Y = 8;
export declare const FOUNTAIN_BLOCK_OFFSETS: ReadonlyArray<readonly [number, number]>;
/** Frame index for an elapsed time (seconds), looping 0..59. */
export declare function fountainFrameAt(elapsedSec: number): number;
export interface FountainFrameRect {
    x: number;
    y: number;
    w: number;
    h: number;
}
/**
 * Expected frame rect on the sheet's 8-column grid — the cross-check for the
 * sheet JSON (the renderer uses the JSON's own rects at runtime).
 */
export declare function fountainGridRect(frame: number): FountainFrameRect;
/**
 * Validate a parsed fountain-square.json. Returns a list of problems
 * (empty = valid). Checks: object shape, sheet size, 30fps / 60 frames,
 * every frame rect 120x104 inside the 960x832 sheet, matching the grid,
 * unrotated. The renderer refuses the sheet (falls back to the old static
 * sprite) when this is non-empty.
 */
export declare function validateFountainSheet(data: unknown): string[];
