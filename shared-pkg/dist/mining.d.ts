export type MineKind = 'ore1' | 'ore2' | 'ore3' | 'gold' | 'stone1' | 'stone2' | 'stone3' | 'wood1' | 'wood2' | 'bone';
export interface MineItemDef {
    n: string;
    ore: number;
    cash: number;
    weight: number;
}
/** Locked numbers (2026-12-11). Stone weight = same-size ore weight
 *  × 1.7 (1.0→1.7, 1.4→2.38, 1.9→3.23); gold weight = ore2 × 1.2
 *  (1.4→1.68, hauls 20% longer than a normal medium ore). */
export declare const MINE_ITEMS: Record<MineKind, MineItemDef>;
/** Shared mine stock: max ore in the ground for the whole server. */
export declare const MINE_CAP = 120;
/** Recovery: ore per REAL minute (full refill from empty = 24 min). */
export declare const MINE_RECOVER_PER_MIN = 5;
/** Minimum real ms between hauls (and startMine → first finishHaul) —
 *  a drill drop + haul takes at least a moment. */
export declare const MINE_MIN_MS = 1200;
/** Energy/stamina costs — the woodcutting/fishing precedent: a haul
 *  that hits something −2 energy −3 stamina, an empty pull −1 energy. */
export declare const MINE_ENERGY_HIT = 2;
export declare const MINE_STAMINA_HIT = 3;
export declare const MINE_ENERGY_EMPTY = 1;
/** Ore item id + value (ITEMS.quang: 'Quặng sắt', 4.000đ). */
export declare const ORE_ITEM_ID = "quang";
export declare const ORE_PRICE = 4000;
/** Smelt at the Z05 furnace: 3 ore → 1 linh kiện ('kim', 12.000đ). */
export declare const SMELT_ORE = 3;
export declare const SMELT_ENERGY = 2;
/** One item lying in the mine field. x 0..1 across the panel, y 0..1
 *  depth (0 top/shallow, 1 bottom/deep), r radius in the same 0..1
 *  x-units (small ~0.045, medium ~0.06, big ~0.08, bone 0.04). */
export interface MineFieldItem {
    kind: MineKind;
    x: number;
    y: number;
    r: number;
}
/**
 * Generate one mine field (~14–18 items). Obstacles (stone/wood/bone)
 * grow with level (≈8 at Lv 1 → ≈11 at Lv 7, +1 sometimes), ore items
 * are 6, quality shifts up with level. The TOTAL ore sum of the field
 * never exceeds stockOre: ore picks are downgraded to fit the shared
 * stock, and stockOre = 0 yields a junk-only field. Positions are
 * spread (min-separation attempts, best-effort), x in 0.06..0.94,
 * y in 0.12..0.95.
 */
export declare function genMineField(lv: number, stockOre: number, rng: () => number): MineFieldItem[];
/** Base drill pull speed (px/s) before weight/health: a more modern
 *  drill per level, 150 at Lv 1 → 210 at Lv 7. */
export declare function drillPullBase(lv: number): number;
/** Drill swing period (ms for a full swing): quicker at higher level,
 *  2400 at Lv 1 → 1800 at Lv 7. */
export declare function drillSwingMs(lv: number): number;
/** Actual haul speed (px/s): base × health% ÷ weight. Health is
 *  floored at 10% so a haul never gets stuck. */
export declare function pullSpeedPx(lv: number, kind: MineKind, health: number): number;
/** XP for a haul, on the fishing formula (5 + floor(value/12000)):
 *  ore/gold priced by ore value + cash; junk is a flat 2. */
export declare function haulXp(kind: MineKind): number;
/**
 * The shared mine stock — ONE instance for the whole server (injected
 * into every Sim via Sim.attachMineStock; a Sim without one lazily
 * gets its own full stock, which is what tests use). Recovery runs on
 * REAL time: +MINE_RECOVER_PER_MIN ore per real minute up to MINE_CAP,
 * applied lazily whenever the stock is read or taken from. The ore
 * count is fractional internally (continuous recovery); callers floor
 * it for display and take() only hands out whole ore.
 */
export declare class MineStock {
    private ore;
    private updatedAt;
    constructor(ore?: number, updatedAtMs?: number);
    /** Ore available at nowMs, after applying real-time recovery
     *  (capped at MINE_CAP; updates the internal state). A clock reading
     *  behind the last update never removes ore. */
    available(nowMs: number): number;
    /** Take up to n whole ore; returns how many were actually taken
     *  (≤ available — another player may have drained the stock). */
    take(n: number, nowMs: number): number;
    serialize(): {
        ore: number;
        updatedAt: number;
    };
    /** Tolerant load: garbage (non-object, non-finite ore) → full stock.
     *  A valid ore count with a garbage timestamp keeps the ore and
     *  restarts recovery from now. */
    static deserialize(d: unknown): MineStock;
}
