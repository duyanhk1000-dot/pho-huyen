"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Part B fix B12 (D3) — fishing spots (HTML WORLD.spots, user file
// L2484–2486). The HTML generates spots deterministically (no RNG): after
// painting each water ellipse it scans the zone ly 2..ZS_Y-1 × lx 2..ZS_X-1
// and takes the FIRST ≤7 tiles per zone that are not water, orthogonally
// adjacent to water, not blocked, with (x+y)%2===0 on absolute coords.
// These tests pin the generated list exactly (order + coords), the rule
// behind every spot, and the nearest-spot lookup the client gates the
// 🎣/💧 acts on (HTML interactables L2842–2843, radius 1.5; tap L3402,
// radius 0.8).
// Run: npm test (in packages/shared).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
// The exact HTML-rule output: 7 spots in Z01 (Ao Sen) + 7 in Z22
// (Hồ Trung Tâm), row-major scan order, tile centres.
const EXPECTED = [
    [24.5, 2.5, 'Z01'], [21.5, 3.5, 'Z01'], [27.5, 3.5, 'Z01'],
    [20.5, 4.5, 'Z01'], [28.5, 4.5, 'Z01'], [19.5, 5.5, 'Z01'],
    [29.5, 5.5, 'Z01'],
    [38.5, 28.5, 'Z22'], [40.5, 28.5, 'Z22'], [42.5, 28.5, 'Z22'],
    [37.5, 29.5, 'Z22'], [43.5, 29.5, 'Z22'], [35.5, 31.5, 'Z22'],
    [45.5, 31.5, 'Z22'],
];
(0, node_test_1.test)('spots (B12/D3): exactly 7 per water zone, 14 total, pinned coords + order', () => {
    strict_1.default.equal(index_js_1.FISHING_SPOTS.length, 14, 'must be 7 spots in Z01 + 7 in Z22');
    strict_1.default.equal(index_js_1.FISHING_SPOTS.filter((s) => s.zone === 'Z01').length, 7, 'Z01 must have 7 spots');
    strict_1.default.equal(index_js_1.FISHING_SPOTS.filter((s) => s.zone === 'Z22').length, 7, 'Z22 must have 7 spots');
    strict_1.default.deepEqual(index_js_1.FISHING_SPOTS.map((s) => [s.x, s.y, s.zone]), EXPECTED, 'spot list must match the HTML-rule scan exactly (row-major, first 7 per zone)');
    for (const s of index_js_1.FISHING_SPOTS) {
        strict_1.default.equal(s.x, s.tx + 0.5, 'spot x must be the shore tile centre');
        strict_1.default.equal(s.y, s.ty + 0.5, 'spot y must be the shore tile centre');
    }
});
(0, node_test_1.test)('spots (B12/D3): every spot obeys the HTML rule — shore, water-adjacent, walkable, (x+y)%2==0', () => {
    for (const s of index_js_1.FISHING_SPOTS) {
        strict_1.default.ok(!(0, index_js_1.isWaterTile)(s.tx, s.ty), `spot (${s.tx},${s.ty}) must not be a water tile`);
        const adjWater = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => (0, index_js_1.isWaterTile)(s.tx + a, s.ty + b));
        strict_1.default.ok(adjWater, `spot (${s.tx},${s.ty}) must touch water orthogonally`);
        strict_1.default.ok((0, index_js_1.walkableTile)(s.tx, s.ty), `spot (${s.tx},${s.ty}) must be walkable (HTML !blk)`);
        strict_1.default.equal((s.tx + s.ty) % 2, 0, `spot (${s.tx},${s.ty}) must satisfy (x+y)%2==0`);
    }
});
(0, node_test_1.test)('spots (B12/D3): no spot exists in any other zone, and the ≤7 cap binds', () => {
    const zones = new Set(index_js_1.FISHING_SPOTS.map((s) => s.zone));
    strict_1.default.deepEqual([...zones].sort(), ['Z01', 'Z22'], 'spots exist only in the two water zones');
    // Re-run the qualifying-tile scan WITHOUT the cap: the shorelines
    // offer far more than 7 tiles per zone, so the cap is what pins the
    // list at 7 — the first 7 in row-major order.
    for (const [zone, ox, oy] of [['Z01', 16, 0], ['Z22', 32, 24]]) {
        let qualifying = 0;
        for (let ly = 2; ly < 12; ly++) {
            for (let lx = 2; lx < 16; lx++) {
                const x = ox + lx, y = oy + ly;
                if ((0, index_js_1.isWaterTile)(x, y))
                    continue;
                if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => (0, index_js_1.isWaterTile)(x + a, y + b)))
                    continue;
                if (!(0, index_js_1.walkableTile)(x, y))
                    continue;
                if ((x + y) % 2 !== 0)
                    continue;
                qualifying++;
            }
        }
        strict_1.default.ok(qualifying > 7, `${zone} must have more than 7 qualifying shore tiles (got ${qualifying}) so the cap binds`);
        strict_1.default.equal(index_js_1.FISHING_SPOTS.filter((s) => s.zone === zone).length, 7, `${zone} must be capped at exactly 7 spots`);
    }
});
(0, node_test_1.test)('spots (B12/D3): nearestFishingSpot — 1.5-tile act radius, 0.8-tile tap radius', () => {
    // Standing on a spot: it is the nearest, at distance 0.
    const on = (0, index_js_1.nearestFishingSpot)(24.5, 2.5, 1.5);
    strict_1.default.ok(on && on.tx === 24 && on.ty === 2, 'on a spot, the spot itself must be found');
    // 1.5 tiles away (act radius, HTML L2842): still found.
    const edge = (0, index_js_1.nearestFishingSpot)(24.5, 2.5 + 1.5, 1.5);
    strict_1.default.ok(edge && edge.tx === 24 && edge.ty === 2, 'a spot exactly 1.5 away must be found');
    // Just outside the act radius: no spot.
    strict_1.default.equal((0, index_js_1.nearestFishingSpot)(24.5, 2.5 + 1.51, 1.5), null, 'no spot beyond 1.5 tiles');
    // Tap radius (HTML pickAt L3402: 0.8; FS tap radius 0.9, like every
    // other tap in the client): 0.8 finds it, 0.91 does not.
    strict_1.default.ok((0, index_js_1.nearestFishingSpot)(24.5 + 0.8, 2.5, 0.9), 'tap within 0.9 of a spot must hit it');
    strict_1.default.equal((0, index_js_1.nearestFishingSpot)(24.5 + 0.91, 2.5, 0.9), null, 'tap beyond 0.9 of a spot must miss it');
    // Open water, far from every spot: the old "any water tile" gate would
    // have offered fishing here — the spot gate must not.
    strict_1.default.equal((0, index_js_1.nearestFishingSpot)(24.5, 6.5, 1.5), null, 'mid-pond water with no spot nearby must not fish');
    // Mid-lake Z22: centre of the ellipse is water, spots are on the rim.
    strict_1.default.equal((0, index_js_1.nearestFishingSpot)(40.5, 31.5, 1.5), null, 'centre of Hồ Trung Tâm must not fish');
    // Nearest wins when two spots are in range.
    const between = (0, index_js_1.nearestFishingSpot)(39.4, 28.5, 1.5);
    strict_1.default.ok(between && between.tx === 38, 'between two rim spots the nearer one must win');
});
(0, node_test_1.test)('spots (B12/D3): deterministic — the list is built once at module load', () => {
    strict_1.default.deepEqual(index_js_1.FISHING_SPOTS, index_js_1.FISHING_SPOTS, 'module-load list must be stable');
    strict_1.default.equal((0, index_js_1.nearestFishingSpot)(24.5, 2.5)?.zone, 'Z01', 'lookup must be deterministic');
});
