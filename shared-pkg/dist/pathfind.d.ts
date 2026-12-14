export interface WalkPathOptions {
    /** NPC routes keep out of the player spawn keep-clear circle (MP1). */
    avoidSpawnKeepClear?: boolean;
}
/** Nearest walkable tile centre to (x, y), searching rings out to `maxR`. */
export declare function nearestWalkable(x: number, y: number, maxR?: number, avoidSpawn?: boolean): {
    x: number;
    y: number;
} | null;
/** True when the straight segment a→b stays standable (sampled ~0.25 tiles). */
export declare function segmentWalkable(a: {
    x: number;
    y: number;
}, b: {
    x: number;
    y: number;
}, avoidSpawn?: boolean): boolean;
/**
 * Walkable legs from `from` to `to`, or null when no route exists.
 * The last leg ends at `to` when standable, otherwise at the nearest
 * walkable tile (e.g. a POI door target inside a footprint, or the
 * lake centre). A `from` inside a solid (legacy spawn/save) starts
 * from its nearest walkable tile — the caller walks out to leg one.
 */
export declare function findWalkPath(from: {
    x: number;
    y: number;
}, to: {
    x: number;
    y: number;
}, opts?: WalkPathOptions): {
    x: number;
    y: number;
}[] | null;
