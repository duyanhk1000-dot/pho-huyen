"use strict";
// ============================================================================
// @hanoi-virtual/shared — Mining minigame pure logic (2026-12-13, user
// order: both mini-games in Z05 Đồi Thông, mine cave in the corner,
// forest around; numbers locked 2026-12-11).
//
// Đào-vàng style: a drill swings at the top of the panel, tap to drop
// it, it hauls up whatever it hits. Iron ore small/medium/big = 1/2/3
// ore ('quang'); gold ore = 2 ore + 1.000đ cash and hauls 20% longer
// than a normal medium ore; junk (stone/rotten wood/bone) is useless
// and sold off cheap immediately for cash. Stone is the heavy blocker:
// its weight is the same-size ore weight × 1.7 (very sluggish haul).
// Higher level: more modern drill (faster pull, quicker swing), MORE
// rocks/obstacles in the field, better ore (big + gold) deeper more
// often. Pull speed is proportional to character health (100% normal,
// weaker by x% = slower by x%, floored at 10% so a haul never sticks).
//
// The mine is a SHARED stock (MineStock): max MINE_CAP ore for the
// whole server, recovering MINE_RECOVER_PER_MIN ore per REAL minute
// (full refill 24 real min). Real time, NOT the game clock — sleep
// jumps the game clock and 50 Sims have 50 clocks, so a game-clock cap
// would be meaningless. The server generates the field (anti-cheat);
// the client only reports which item index it hauled.
//
// Pure functions only (RNG via explicit input), following woodcut.ts.
// The server (Sim.startMine / finishHaul / refillMineField / closeMine
// / smeltOre) owns the session, the shared stock and the award.
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.MineStock = exports.SMELT_ENERGY = exports.SMELT_ORE = exports.ORE_PRICE = exports.ORE_ITEM_ID = exports.MINE_ENERGY_EMPTY = exports.MINE_STAMINA_HIT = exports.MINE_ENERGY_HIT = exports.MINE_MIN_MS = exports.MINE_RECOVER_PER_MIN = exports.MINE_CAP = exports.MINE_ITEMS = void 0;
exports.genMineField = genMineField;
exports.drillPullBase = drillPullBase;
exports.drillSwingMs = drillSwingMs;
exports.pullSpeedPx = pullSpeedPx;
exports.haulXp = haulXp;
const constants_js_1 = require("./constants.js");
/** Locked numbers (2026-12-11). Stone weight = same-size ore weight
 *  × 1.7 (1.0→1.7, 1.4→2.38, 1.9→3.23); gold weight = ore2 × 1.2
 *  (1.4→1.68, hauls 20% longer than a normal medium ore). */
exports.MINE_ITEMS = {
    ore1: { n: 'Quặng sắt nhỏ', ore: 1, cash: 0, weight: 1.0 },
    ore2: { n: 'Quặng sắt vừa', ore: 2, cash: 0, weight: 1.4 },
    ore3: { n: 'Quặng sắt to', ore: 3, cash: 0, weight: 1.9 },
    gold: { n: 'Quặng vàng', ore: 2, cash: 1000, weight: 1.68 },
    stone1: { n: 'Đá nhỏ', ore: 0, cash: 150, weight: 1.7 },
    stone2: { n: 'Đá vừa', ore: 0, cash: 300, weight: 2.38 },
    stone3: { n: 'Đá to', ore: 0, cash: 450, weight: 3.23 },
    wood1: { n: 'Gỗ mục nhỏ', ore: 0, cash: 100, weight: 0.8 },
    wood2: { n: 'Gỗ mục to', ore: 0, cash: 200, weight: 1.2 },
    bone: { n: 'Xương nhỏ', ore: 0, cash: 50, weight: 0.5 },
};
/** Shared mine stock: max ore in the ground for the whole server. */
exports.MINE_CAP = 120;
/** Recovery: ore per REAL minute (full refill from empty = 24 min). */
exports.MINE_RECOVER_PER_MIN = 5;
/** Minimum real ms between hauls (and startMine → first finishHaul) —
 *  a drill drop + haul takes at least a moment. */
exports.MINE_MIN_MS = 1200;
/** Energy/stamina costs — the woodcutting/fishing precedent: a haul
 *  that hits something −2 energy −3 stamina, an empty pull −1 energy. */
exports.MINE_ENERGY_HIT = 2;
exports.MINE_STAMINA_HIT = 3;
exports.MINE_ENERGY_EMPTY = 1;
/** Ore item id + value (ITEMS.quang: 'Quặng sắt', 4.000đ). */
exports.ORE_ITEM_ID = 'quang';
exports.ORE_PRICE = 4000;
/** Smelt at the Z05 furnace: 3 ore → 1 linh kiện ('kim', 12.000đ). */
exports.SMELT_ORE = 3;
exports.SMELT_ENERGY = 2;
const KIND_RADIUS = {
    ore1: 0.045, ore2: 0.06, ore3: 0.08, gold: 0.06,
    stone1: 0.045, stone2: 0.06, stone3: 0.08,
    wood1: 0.045, wood2: 0.06, bone: 0.04,
};
const JUNK_KINDS = [
    { kind: 'stone1', w: 0.30 },
    { kind: 'stone2', w: 0.20 },
    { kind: 'stone3', w: 0.10 },
    { kind: 'wood1', w: 0.18 },
    { kind: 'wood2', w: 0.10 },
    { kind: 'bone', w: 0.12 },
];
function pickJunk(rng) {
    let x = rng();
    for (const j of JUNK_KINDS) {
        x -= j.w;
        if (x <= 0)
            return j.kind;
    }
    return 'bone';
}
/** Ore quality weights by level: Lv 1 mostly ore1 with some ore2 and
 *  rare gold; Lv 7 ore2/ore3/gold common. Linear in (lv−1)/6. */
function pickOreKind(lv, rng) {
    const t = ((0, constants_js_1.clamp)(lv, 1, 7) - 1) / 6;
    const w1 = 0.70 - 0.55 * t; // 0.70 → 0.15
    const w2 = 0.25 + 0.10 * t; // 0.25 → 0.35
    const w3 = 0.03 + 0.27 * t; // 0.03 → 0.30
    // gold takes the rest: 0.02 → 0.20
    const x = rng();
    if (x < w1)
        return 'ore1';
    if (x < w1 + w2)
        return 'ore2';
    if (x < w1 + w2 + w3)
        return 'ore3';
    return 'gold';
}
/** Depth band for a kind: gold + big ore sit deep (y > 0.6), junk is
 *  biased shallow so it blocks the drill on the way down. */
function depthFor(kind, rng) {
    if (kind === 'gold' || kind === 'ore3')
        return 0.62 + rng() * 0.33;
    if (kind === 'ore2')
        return 0.35 + rng() * 0.55;
    if (kind === 'ore1')
        return 0.15 + rng() * 0.70;
    return 0.12 + Math.pow(rng(), 1.5) * 0.80;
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
function genMineField(lv, stockOre, rng) {
    const c = (0, constants_js_1.clamp)(lv, 1, 7);
    const budget = Math.max(0, Math.floor(stockOre));
    const obstacles = 8 + Math.round((c - 1) * 0.5) + (rng() < 0.3 ? 1 : 0);
    const oreSlots = 6;
    const kinds = [];
    // Ore slots first, spending the shared-stock budget. Reserve 1 ore
    // for each remaining slot so a big early pick cannot starve the rest
    // of the field; downgrade a pick that does not fit what is left.
    let left = budget;
    for (let i = 0; i < oreSlots; i++) {
        if (left <= 0) {
            kinds.push(pickJunk(rng));
            continue;
        }
        let kind = pickOreKind(c, rng);
        const slotsAfter = oreSlots - i - 1;
        const allow = Math.max(1, left - slotsAfter);
        if (exports.MINE_ITEMS[kind].ore > allow) {
            kind = allow >= 2 ? 'ore2' : 'ore1';
        }
        left -= exports.MINE_ITEMS[kind].ore;
        kinds.push(kind);
    }
    for (let i = 0; i < obstacles; i++)
        kinds.push(pickJunk(rng));
    // Place with min separation: try a few spots per item, keep the one
    // farthest from everything already placed.
    const field = [];
    for (const kind of kinds) {
        const r = KIND_RADIUS[kind];
        let best = null;
        let bestD = -1;
        for (let a = 0; a < 14; a++) {
            const cand = {
                kind,
                x: 0.06 + rng() * 0.88,
                y: (0, constants_js_1.clamp)(depthFor(kind, rng), 0.12, 0.95),
                r,
            };
            let d = Infinity;
            for (const p of field)
                d = Math.min(d, Math.hypot(cand.x - p.x, cand.y - p.y));
            if (d > bestD) {
                bestD = d;
                best = cand;
            }
            if (d >= 0.10)
                break;
        }
        field.push(best);
    }
    return field;
}
/** Base drill pull speed (px/s) before weight/health: a more modern
 *  drill per level, 150 at Lv 1 → 210 at Lv 7. */
function drillPullBase(lv) {
    return 150 + 10 * ((0, constants_js_1.clamp)(lv, 1, 7) - 1);
}
/** Drill swing period (ms for a full swing): quicker at higher level,
 *  2400 at Lv 1 → 1800 at Lv 7. */
function drillSwingMs(lv) {
    return 2400 - 100 * ((0, constants_js_1.clamp)(lv, 1, 7) - 1);
}
/** Actual haul speed (px/s): base × health% ÷ weight. Health is
 *  floored at 10% so a haul never gets stuck. */
function pullSpeedPx(lv, kind, health) {
    return (drillPullBase(lv) * (0, constants_js_1.clamp)(health, 10, 100)) / 100 / exports.MINE_ITEMS[kind].weight;
}
/** XP for a haul, on the fishing formula (5 + floor(value/12000)):
 *  ore/gold priced by ore value + cash; junk is a flat 2. */
function haulXp(kind) {
    const d = exports.MINE_ITEMS[kind];
    if (d.ore <= 0)
        return 2;
    return 5 + Math.floor((d.ore * exports.ORE_PRICE + d.cash) / 12000);
}
/**
 * The shared mine stock — ONE instance for the whole server (injected
 * into every Sim via Sim.attachMineStock; a Sim without one lazily
 * gets its own full stock, which is what tests use). Recovery runs on
 * REAL time: +MINE_RECOVER_PER_MIN ore per real minute up to MINE_CAP,
 * applied lazily whenever the stock is read or taken from. The ore
 * count is fractional internally (continuous recovery); callers floor
 * it for display and take() only hands out whole ore.
 */
class MineStock {
    constructor(ore = exports.MINE_CAP, updatedAtMs = Date.now()) {
        this.ore = (0, constants_js_1.clamp)(Number.isFinite(ore) ? ore : exports.MINE_CAP, 0, exports.MINE_CAP);
        this.updatedAt = Number.isFinite(updatedAtMs) ? updatedAtMs : Date.now();
    }
    /** Ore available at nowMs, after applying real-time recovery
     *  (capped at MINE_CAP; updates the internal state). A clock reading
     *  behind the last update never removes ore. */
    available(nowMs) {
        if (Number.isFinite(nowMs) && nowMs > this.updatedAt) {
            const mins = (nowMs - this.updatedAt) / 60000;
            this.ore = Math.min(exports.MINE_CAP, this.ore + mins * exports.MINE_RECOVER_PER_MIN);
            this.updatedAt = nowMs;
        }
        return this.ore;
    }
    /** Take up to n whole ore; returns how many were actually taken
     *  (≤ available — another player may have drained the stock). */
    take(n, nowMs) {
        const avail = this.available(nowMs);
        const taken = Math.max(0, Math.min(Math.floor(n), Math.floor(avail)));
        this.ore -= taken;
        return taken;
    }
    serialize() {
        return { ore: this.ore, updatedAt: this.updatedAt };
    }
    /** Tolerant load: garbage (non-object, non-finite ore) → full stock.
     *  A valid ore count with a garbage timestamp keeps the ore and
     *  restarts recovery from now. */
    static deserialize(d) {
        if (d && typeof d === 'object') {
            const o = d;
            if (typeof o.ore === 'number' && Number.isFinite(o.ore)) {
                const at = typeof o.updatedAt === 'number' && Number.isFinite(o.updatedAt)
                    ? o.updatedAt
                    : Date.now();
                return new MineStock(o.ore, at);
            }
        }
        return new MineStock(exports.MINE_CAP, Date.now());
    }
}
exports.MineStock = MineStock;
//# sourceMappingURL=mining.js.map