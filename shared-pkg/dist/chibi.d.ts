import { type Appearance } from './appearance.js';
export declare const CHIBI_GRID_W = 36;
export declare const CHIBI_GRID_H = 60;
export declare const CHIBI_SPRITE_W = 20;
export declare const CHIBI_SPRITE_H = 32;
export declare const CHIBI_OUTLINE = "#000000";
export declare class ChibiGrid {
    readonly w: number;
    readonly h: number;
    private cells;
    constructor(w?: number, h?: number);
    /** Fill a rect, clipped to the grid. */
    R(x: number, y: number, w: number, h: number, c: string): void;
    P(x: number, y: number, c: string): void;
    get(x: number, y: number): string | null;
    opaque(x: number, y: number): boolean;
    /** Count opaque cells (silhouette size — used by tests). */
    opaqueCount(): number;
}
export declare function drawDesignPrint(g: ChibiGrid, designGrid: string, topStyle: Appearance['top']['style']): void;
export type ChibiLift = 'none' | 'left' | 'right';
export declare function frameLift(frame: number): ChibiLift;
/**
 * Draw one character on the 36×60 grid. `designGrid` is the resolved
 * 16×16 UGC grid (256 chars) — null/undefined = plain shirt.
 */
export declare function drawChibi(g: ChibiGrid, appearance: Appearance, frame: number, front: boolean, designGrid?: string | null): void;
/**
 * 36×60 → 18×30. Each dest cell takes the first opaque source cell in
 * its 2×2 block (top-left, top-right, bottom-left, bottom-right), so
 * 1-cell details (eye highlights, wrinkles) survive the shrink instead
 * of being dropped by a blind top-left sample.
 */
export declare function downsampleChibi(src: ChibiGrid): ChibiGrid;
/**
 * 1-cell black outline on the OUTER silhouette only. Flood-fill the
 * exterior background from the border, then paint every exterior
 * transparent cell that touches (4-neighbourhood) an opaque cell.
 * Interior holes (e.g. the gap between the legs) are never reached, so
 * they get no outline — never internal details (face, folds, buttons).
 */
export declare function addChibiOutline(g: ChibiGrid, color?: string): number;
/**
 * Full pipeline: draw the 36×60 character, downsample to 18×30, place
 * at (1,1) in a 20×32 sprite and outline the silhouette. The client
 * blits the returned grid 1:1 into its cached texture — the sprite's
 * feet sit at the same line as the old 18×30 charCanvas (see renderer).
 */
export declare function renderChibiSprite(appearance: Appearance, frame: number, front: boolean, designGrid?: string | null): ChibiGrid;
