"use strict";
// ============================================================================
// @hanoi-virtual/shared — Woodcutting minigame pure logic (2026-12-10,
// user order "Tạo khu rừng và game nhỏ của chặt gỗ đi").
//
// The mini-game (prototype artifact `mini-game-chat-go` v2): the axe is
// fixed at top centre, a log slides left-right, tap to drop the axe. Hit
// the blue mark in the middle of the log = 1 wood; hit the gold centre
// mark (from Lv 3) = 2 wood; outside the blue mark = miss. Each tree
// takes CHOP_PER_TREE successful chops, then becomes a stump and regrows
// after REGROW_GAME_MIN game-minutes (1 game day).
//
// Pure functions only (no DOM, no RNG inside except via explicit inputs),
// following the shiftGames.ts pattern. The server (Sim.startChop /
// finishChop) owns the session, the tree state and the wood/XP award —
// the client only plays and reports (hit, perfect); the server recomputes
// the wood from those flags + its own level, never trusting a client
// wood count.
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.WOOD_PRICE = exports.WOOD_ITEM_ID = exports.CHOP_STAMINA_HIT = exports.CHOP_ENERGY_HIT = exports.CHOP_ENERGY_MISS = exports.CHOP_MIN_MS = exports.REGROW_GAME_MIN = exports.CHOP_PER_TREE = void 0;
exports.chopZoneHalf = chopZoneHalf;
exports.chopResult = chopResult;
exports.chopWood = chopWood;
exports.chopXp = chopXp;
const constants_js_1 = require("./constants.js");
/** Successful chops needed to fell one tree. */
exports.CHOP_PER_TREE = 3;
/** Regrow time for a felled tree, in game-minutes on S.clock (1 game day). */
exports.REGROW_GAME_MIN = 1440;
/** Minimum real time (ms) between startChop and finishChop — an axe drop
 *  takes at least a moment of aiming. Mirrors finishCast's 1800 ms floor
 *  (a cast waits for a bite); a chop is quicker, so 500 ms. */
exports.CHOP_MIN_MS = 500;
/** Energy/stamina costs — the fishing precedent (finishCast): miss −1
 *  energy, hit −2 energy and −3 stamina. */
exports.CHOP_ENERGY_MISS = 1;
exports.CHOP_ENERGY_HIT = 2;
exports.CHOP_STAMINA_HIT = 3;
/** Wood item id + value (ITEMS.go: 'Gỗ tấm', 9.000đ — price NOT changed). */
exports.WOOD_ITEM_ID = 'go';
exports.WOOD_PRICE = 9000;
const CHOP_ZONES = [
    { blue: 0.18, gold: 0 }, // Lv 1
    { blue: 0.20, gold: 0 }, // Lv 2
    { blue: 0.22, gold: 0.07 }, // Lv 3 — gold centre appears (2 wood)
    { blue: 0.24, gold: 0.08 }, // Lv 4
    { blue: 0.26, gold: 0.09 }, // Lv 5 — blue widens again
    { blue: 0.28, gold: 0.10 }, // Lv 6
    { blue: 0.30, gold: 0.11 }, // Lv 7+
];
function chopZoneHalf(lv) {
    const c = (0, constants_js_1.clamp)(lv, 1, 7);
    return { ...CHOP_ZONES[c - 1] };
}
/** Outcome of one axe drop. `offset` = |logCenter − axeCenter| in the
 *  same 0..1 units as chopZoneHalf. hit = inside the blue mark; perfect =
 *  Lv 3+ and inside the gold centre mark; wood = 2 on perfect, 1 on a
 *  plain hit, 0 on a miss. */
function chopResult(offset, lv) {
    const z = chopZoneHalf(lv);
    const off = Math.abs(offset);
    const hit = off <= z.blue;
    const perfect = hit && lv >= 3 && z.gold > 0 && off <= z.gold;
    return { hit, perfect, wood: perfect ? 2 : hit ? 1 : 0 };
}
/** Server-side wood for a finished chop, from the client-reported flags
 *  and the SERVER's own level — the client never sends a wood count.
 *  Anti-cheat: a perfect claimed below Lv 3 is demoted to a normal hit
 *  (1 wood), never 2. A miss is always 0, whatever `perfect` says. */
function chopWood(hit, perfect, lv) {
    if (!hit)
        return 0;
    return perfect && lv >= 3 ? 2 : 1;
}
/** XP for a hit, on the fishing formula grantXp('fisher',
 *  5 + floor(price/12000)): the wood value is priced the same way —
 *  1 wood (9.000đ) → 5 XP, a perfect 2-wood hit (18.000đ) → 6 XP.
 *  Misses grant no XP (same as fishing). */
function chopXp(wood) {
    return 5 + Math.floor((wood * exports.WOOD_PRICE) / 12000);
}
//# sourceMappingURL=woodcut.js.map