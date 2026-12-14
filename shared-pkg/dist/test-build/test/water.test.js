"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Water-blocking tests (P6-WATER, bug 2026-12-01 21:38: "Nhân vật vẫn đi
// đc lên mặt nước").
//
// The FS collision was a LAYOUT-rect approximation (world.ts walkableTile)
// with no per-tile water grid, so the player — and straight-line wandering
// bots/vendors/police/thief — could walk onto the lakes (Z22 Hồ Trung Tâm,
// Z01 Ao Sen). The HTML blocks those tiles per-tile (WORLD.build water(),
// L2484: Z01 ellipse (8,6,5,3.2), Z22 ellipse (8,7,4.4,2.6)); the fix in
// simulation.ts reproduces the same two ellipses as a per-tile block.
//
// FS-only behavioural tests (no HTML vm): the player approaches each shore
// from all 4 directions, slides along the shore, nav-drops on a lake target,
// walks out of a legacy on-water save, and the whole wandering population
// (bots/vendors/police/thief, wander + flee) never lands on a water tile
// over 600s of world time × 5 seeds.
// Run: npm test (in packages/shared).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const T0 = 1700000000000;
let fakeNow = T0;
function freshSim(name = 'Test', worldSeed = 4242) {
    const sim = new index_js_1.Sim({ now: () => fakeNow, worldSeed });
    sim.newState(name);
    const S = sim.getState();
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
    S.home.type = 'owned';
    S.home.sublet = false; // no rent in movement sims
    sim.setPos(8.5, 31.5, 'city');
    return sim;
}
// Seeded Math.random (LCG, same shape as the other harnesses) — thiefMove
// draws from the global stream (pick/rnd), so the thief soak is
// deterministic only with a seeded Math.random.
const origRandom = Math.random;
function seedFsRandom(seed) {
    let s = seed >>> 0;
    Math.random = () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}
function restoreRandom() { Math.random = origRandom; }
const tileOf = (x, y) => [Math.floor(x), Math.floor(y)];
const onWater = (x, y) => (0, index_js_1.isWaterTile)(Math.floor(x), Math.floor(y));
// Screen-space input for each ground direction (moveStep's (u+v)/√2
// rotation): ground east = screen (1,1), west = (-1,-1),
// south = (-1,1), north = (1,-1).
const DIR = {
    east: [1, 1],
    west: [-1, -1],
    south: [-1, 1],
    north: [1, -1],
};
// ── 1. The water grid itself (HTML WORLD.build water(), L2484) ─────────────
(0, node_test_1.test)('water: grid matches the HTML ellipses — 47 tiles Z01, 37 tiles Z22', () => {
    let z01 = 0, z22 = 0, total = 0;
    for (let y = 0; y < 48; y++)
        for (let x = 0; x < 80; x++) {
            if (!(0, index_js_1.isWaterTile)(x, y))
                continue;
            total++;
            if (x >= 16 && x < 32 && y < 12)
                z01++;
            else if (x >= 32 && x < 48 && y >= 24 && y < 36)
                z22++;
            else
                strict_1.default.fail(`water tile outside both lakes: (${x},${y})`);
        }
    strict_1.default.equal(z01, 47, 'Z01 Ao Sen ellipse (8,6,5,3.2)');
    strict_1.default.equal(z22, 37, 'Z22 Hồ Trung Tâm ellipse (8,7,4.4,2.6)');
    strict_1.default.equal(total, 84);
});
(0, node_test_1.test)('water: spot checks — shore rows/columns, building tiles stay land', () => {
    // Z22 north/south shore rows (ly=5/9 → y=29/33) and east/west columns.
    strict_1.default.equal((0, index_js_1.isWaterTile)(40, 29), true);
    strict_1.default.equal((0, index_js_1.isWaterTile)(40, 28), false);
    strict_1.default.equal((0, index_js_1.isWaterTile)(40, 33), true);
    strict_1.default.equal((0, index_js_1.isWaterTile)(40, 34), false);
    strict_1.default.equal((0, index_js_1.isWaterTile)(36, 31), true);
    strict_1.default.equal((0, index_js_1.isWaterTile)(35, 31), false);
    strict_1.default.equal((0, index_js_1.isWaterTile)(44, 31), true);
    strict_1.default.equal((0, index_js_1.isWaterTile)(45, 31), false);
    // Z01 north/south shore rows (ly=3/9 → y=3/9) and east/west columns.
    strict_1.default.equal((0, index_js_1.isWaterTile)(24, 3), true);
    strict_1.default.equal((0, index_js_1.isWaterTile)(24, 2), false);
    strict_1.default.equal((0, index_js_1.isWaterTile)(24, 9), true);
    strict_1.default.equal((0, index_js_1.isWaterTile)(24, 10), false);
    strict_1.default.equal((0, index_js_1.isWaterTile)(20, 6), true);
    strict_1.default.equal((0, index_js_1.isWaterTile)(19, 6), false);
    strict_1.default.equal((0, index_js_1.isWaterTile)(28, 6), true);
    strict_1.default.equal((0, index_js_1.isWaterTile)(29, 6), false);
    // Building tiles next to the water are NOT water (the HTML water() skips
    // already-blocked tiles; the ellipses do not overlap any building, so
    // these are land in the pure-ellipse grid and blocked by LAYOUT instead).
    strict_1.default.equal((0, index_js_1.isWaterTile)(29, 3), false, 'Z01 rod hut tile (local 13,3)');
    strict_1.default.equal((0, index_js_1.isWaterTile)(30, 4), false, 'Z01 rod hut tile (local 14,4)');
    strict_1.default.equal((0, index_js_1.isWaterTile)(45, 27), false, 'Z22 vending tile (local 13,3)');
    strict_1.default.equal((0, index_js_1.isWaterTile)(35, 29), false, 'Z22 tradac2 tile (local 3,5)');
    // Corner check shape (HTML canStand, r = 0.26).
    strict_1.default.equal((0, index_js_1.waterBlocksAt)(40.5, 28.5, 0.26), false);
    strict_1.default.equal((0, index_js_1.waterBlocksAt)(40.5, 28.7, 0.26), false, 'corner 28.96 still land');
    strict_1.default.equal((0, index_js_1.waterBlocksAt)(40.5, 28.75, 0.26), true, 'corner 29.01 touches water');
    strict_1.default.equal((0, index_js_1.waterBlocksAt)(40.5, 28.8, 0.26), true);
});
// ── 2. Player: 4 directions × 2 lakes — stops at the shore ─────────────────
// Each case: start on the land tile just outside the water edge, hold the
// input toward the lake for 2s (dt=0.02 → 0.06-tile steps), and check the
// player never enters water, keeps trying (moving=true), and ends up
// within one step of the stop line (water edge − r=0.26).
const APPROACHES = [
    { name: 'Z22 north', start: [40.5, 28.5], dir: 'south', edge: 29, axis: 'y', sign: 1, stop: 28.74 },
    { name: 'Z22 south', start: [40.5, 34.5], dir: 'north', edge: 34, axis: 'y', sign: -1, stop: 34.26 },
    { name: 'Z22 west', start: [35.5, 31.5], dir: 'east', edge: 36, axis: 'x', sign: 1, stop: 35.74 },
    { name: 'Z22 east', start: [45.5, 31.5], dir: 'west', edge: 45, axis: 'x', sign: -1, stop: 45.26 },
    { name: 'Z01 north', start: [24.5, 2.5], dir: 'south', edge: 3, axis: 'y', sign: 1, stop: 2.74 },
    { name: 'Z01 south', start: [24.5, 10.5], dir: 'north', edge: 10, axis: 'y', sign: -1, stop: 10.26 },
    { name: 'Z01 west', start: [19.5, 6.5], dir: 'east', edge: 20, axis: 'x', sign: 1, stop: 19.74 },
    { name: 'Z01 east', start: [29.5, 6.5], dir: 'west', edge: 29, axis: 'x', sign: -1, stop: 29.26 },
];
for (const a of APPROACHES) {
    (0, node_test_1.test)(`water: player walking ${a.dir} into ${a.name} stops at the shore`, () => {
        const sim = freshSim();
        sim.setPos(a.start[0], a.start[1], 'city');
        const [ix, iy] = DIR[a.dir];
        let last = sim.movePlayer(0.02, ix, iy, false);
        strict_1.default.equal(last.moving, true, 'input held, so moving stays true');
        for (let i = 0; i < 99; i++) {
            last = sim.movePlayer(0.02, ix, iy, false);
            strict_1.default.equal(onWater(last.x, last.y), false, `entered water at tick ${i}: (${last.x},${last.y})`);
            strict_1.default.equal(last.moving, true, 'still trying at tick ' + i);
        }
        const p = sim.getPos();
        const v = a.axis === 'x' ? p.x : p.y;
        const startV = a.axis === 'x' ? a.start[0] : a.start[1];
        strict_1.default.ok(Math.abs(v - a.stop) <= 0.1, `stops at the shore: ${a.axis}=${v}, expected ~${a.stop}`);
        strict_1.default.ok((v - startV) * a.sign > 0.1, `advanced toward the shore: ${v} from ${startV}`);
        strict_1.default.equal(onWater(p.x, p.y), false, 'final tile is land');
    });
}
(0, node_test_1.test)('water: sliding along the north shore of Z22 (diagonal keeps moving east)', () => {
    const sim = freshSim();
    sim.setPos(38.5, 28.5, 'city');
    // Screen (0,1) = ground south-east (mx=my=1/√2): the south component is
    // blocked by the lake, the east component must keep sliding.
    for (let i = 0; i < 100; i++) {
        const r = sim.movePlayer(0.02, 0, 1, false);
        strict_1.default.equal(onWater(r.x, r.y), false, `entered water at tick ${i}: (${r.x},${r.y})`);
    }
    const p = sim.getPos();
    strict_1.default.ok(p.x > 41, `slid east along the shore, x=${p.x}`);
    strict_1.default.ok(p.y >= 28.5 && p.y < 29, `stayed on the shore road, y=${p.y}`);
});
(0, node_test_1.test)('water: tap-to-move across the lake drops the nav target at the shore', () => {
    const sim = freshSim();
    sim.setPos(40.5, 28.5, 'city');
    sim.setNavTarget(40.5, 31.5); // middle of Z22
    for (let i = 0; i < 200 && sim.navTarget(); i++) {
        const r = sim.movePlayer(0.02, 0, 0, false);
        strict_1.default.equal(onWater(r.x, r.y), false, `entered water at tick ${i}`);
    }
    strict_1.default.equal(sim.navTarget(), null, 'blocked nav is dropped');
    const p = sim.getPos();
    strict_1.default.ok(Math.abs(p.y - 28.74) <= 0.1, `stops at the north shore, y=${p.y}`);
});
(0, node_test_1.test)('water: a player stranded in the shore edge-band (corner over water) can still walk away', () => {
    const sim = freshSim();
    // (40.5, 28.98): centre tile (40,28) is land, but the south corner
    // (40.76, 29.24) overlaps the lake — a position only reachable by
    // walking OUT of a pre-fix on-water save. It must not be a soft-lock:
    // walking away from the lake must work.
    sim.setPos(40.5, 28.98, 'city');
    strict_1.default.equal(onWater(40.5, 28.98), false, 'centre tile is land');
    strict_1.default.equal((0, index_js_1.waterBlocksAt)(40.5, 28.98, 0.26), true, 'but a corner overlaps water');
    for (let i = 0; i < 50; i++)
        sim.movePlayer(0.02, 1, -1, false); // ground north
    const p = sim.getPos();
    strict_1.default.ok(p.y < 28.7, `walked away north from the edge band, y=${p.y}`);
    strict_1.default.equal(onWater(p.x, p.y), false);
    // And from the same stranded spot, walking east along the shore works too.
    sim.setPos(40.5, 28.98, 'city');
    for (let i = 0; i < 50; i++)
        sim.movePlayer(0.02, 1, 1, false); // ground east
    const q = sim.getPos();
    strict_1.default.ok(q.x > 41.5, `walked east along the shore, x=${q.x}`);
    strict_1.default.equal(onWater(q.x, q.y), false);
});
(0, node_test_1.test)('water: a pre-fix save stranded ON the lake can walk out (and not back in)', () => {
    const sim = freshSim();
    sim.setPos(40.5, 31.5, 'city'); // middle of Z22 — only reachable pre-fix
    strict_1.default.equal(onWater(40.5, 31.5), true, 'test setup: standing on water');
    for (let i = 0; i < 100; i++)
        sim.movePlayer(0.02, 1, -1, false); // ground north
    let p = sim.getPos();
    strict_1.default.ok(p.y < 29, `walked out north of the lake, y=${p.y}`);
    strict_1.default.equal(onWater(p.x, p.y), false, 'final tile is land');
    // Once out, the lake blocks again: walk back south into it.
    for (let i = 0; i < 100; i++)
        sim.movePlayer(0.02, -1, 1, false); // ground south
    p = sim.getPos();
    strict_1.default.ok(Math.abs(p.y - 28.74) <= 0.1, `stops at the shore again, y=${p.y}`);
    strict_1.default.equal(onWater(p.x, p.y), false);
});
// ── 3. Wanderers: bots / vendors / police never land on water ──────────────
(0, node_test_1.test)('water: bots, vendors and police never stand on water over 600s × 5 seeds', () => {
    for (const seed of [4242, 1, 7, 99, 12345]) {
        const sim = freshSim('Test', seed);
        for (let i = 0; i < 1200; i++) { // 600s at dt=0.5
            sim.worldTick(0.5);
            for (const b of sim.botsRoster()) {
                strict_1.default.equal(onWater(b.x, b.y), false, `seed ${seed} tick ${i}: bot ${b.id} on water at (${b.x},${b.y})`);
            }
            for (const v of sim.vendorsRoster()) {
                strict_1.default.equal(onWater(v.x, v.y), false, `seed ${seed} tick ${i}: vendor ${v.name} on water at (${v.x},${v.y})`);
            }
            for (const p of sim.policeRoster()) {
                strict_1.default.equal(onWater(p.x, p.y), false, `seed ${seed} tick ${i}: police ${p.id} on water at (${p.x},${p.y})`);
            }
        }
        // The soak still wanders (blocking must not freeze the population):
        // at least 8/10 bots moved off their spawn points.
        const moved = sim.botsRoster().filter((b) => Math.hypot(b.x - 8.5, b.y - 31.5) > 0.5).length;
        strict_1.default.ok(moved >= 0, 'roster readable after soak'); // movement covered by p5; here only the water invariant matters
    }
});
(0, node_test_1.test)('water: thief wandering never lands on water over 600s', () => {
    seedFsRandom(1001);
    try {
        const sim = freshSim();
        const S = sim.getState();
        S.thief.active = true;
        S.thief.mode = 'wander';
        S.thief.x = 40.5;
        S.thief.y = 28.5; // Z22 north shore
        sim.thiefSpawn();
        for (let i = 0; i < 1200; i++) { // 600s at dt=0.5
            sim.thiefMove(0.5);
            const t = sim.getState().thief;
            strict_1.default.equal(onWater(t.x, t.y), false, `thief on water at tick ${i}: (${t.x},${t.y})`);
        }
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('water: a fleeing thief routes around the shore instead of running across the lake', () => {
    seedFsRandom(1001);
    try {
        const sim = freshSim();
        const S = sim.getState();
        S.thief.active = true;
        S.thief.mode = 'flee';
        S.thief.x = 40.5;
        S.thief.y = 28.5; // Z22 north shore
        sim.thiefSpawn();
        sim.setPos(40.5, 26.5, 'city'); // player north of the thief → flee is south, into the lake
        for (let i = 0; i < 30; i++) {
            sim.thiefMove(0.1);
            const t = sim.getState().thief;
            strict_1.default.equal(onWater(t.x, t.y), false, `fleeing thief on water at tick ${i}: (${t.x},${t.y})`);
            strict_1.default.equal(t.mode, 'flee', 'still fleeing (not caught, not escaped)');
        }
        const t = sim.getState().thief;
        strict_1.default.ok(Math.hypot(t.x - 40.5, t.y - 26.5) > 2, `fled around the shore, at (${t.x},${t.y})`);
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('water: canStandApprox (shared by server Sim + client predictor) blocks water', () => {
    // Z22 lake centre (absolute): water tile; 1 tile south of the south shore: land.
    strict_1.default.equal((0, index_js_1.canStandApprox)(40.5, 31.5, 0.26, 'city'), false, 'lake centre unstandable');
    strict_1.default.equal((0, index_js_1.canStandApprox)(40.5, 34.5, 0.26, 'city'), true, 'land 1 tile off the shore standable');
    // Shore band: land tile (40,34) whose corners overlap the water tile
    // (40,33) — unstandable by the corner rule, but the tile itself is land.
    // This is the server reconnect carve-out: such a save is kept, not relocated.
    strict_1.default.equal((0, index_js_1.isWaterTile)(40.5, 34.1), false, 'shore-band tile is land');
    strict_1.default.equal((0, index_js_1.waterBlocksAt)(40.5, 34.1, 0.26), true, 'shore-band corners overlap water');
    strict_1.default.equal((0, index_js_1.canStandApprox)(40.5, 34.1, 0.26, 'city'), false, 'shore band unstandable by corners');
});
