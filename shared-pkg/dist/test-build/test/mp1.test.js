"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// MP1 harness — shared world: spread-out spawn, keep-clear, movement
// validation.
//
// What is tested HEADLESSLY here (shared package, no server): the pure
// pieces the room relies on — findFreeSpawn (ring search, separation,
// fallback), the spawn rule end-to-end on two fresh Sims (distinct
// spawns, both able to move immediately), the movement-validation
// helpers (checkMoveStep / clampTapTarget), and the spawn keep-clear
// rules (NPC idle points, bot/vendor/thief wander targets, live
// positions over 300 world ticks).
//
// What is NOT testable here (server package): the room's presence map
// (schema `players`), welcome sessionId/spawn, the live 3-client smoke
// (all see each other, no snap-back) — those are covered by the live
// smoke test (packages/server/smoke-mp1.mjs) with real colyseus.js
// clients. Run: npm test (in packages/shared).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const T0 = 1700000000000;
let fakeNow = T0;
function freshSim(name = 'Test') {
    const sim = new index_js_1.Sim({ now: () => fakeNow });
    sim.newState(name);
    return sim;
}
function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
}
/** All ring 0..r candidate tiles (the spiral's full search area). */
function allRingTiles(maxRing) {
    const out = [];
    for (let r = 0; r <= maxRing; r++) {
        for (let dx = -r; dx <= r; dx++) {
            for (let dy = -r; dy <= r; dy++) {
                if (Math.max(Math.abs(dx), Math.abs(dy)) === r) {
                    out.push({ x: index_js_1.SPAWN_CENTRE.x + dx, y: index_js_1.SPAWN_CENTRE.y + dy });
                }
            }
        }
    }
    return out;
}
// ── findFreeSpawn ───────────────────────────────────────────────────────────
(0, node_test_1.test)('MP1 spawn: empty occupied list -> exactly the centre (8.5, 31.5)', () => {
    const s = (0, index_js_1.findFreeSpawn)([]);
    strict_1.default.deepEqual(s, { x: 8.5, y: 31.5 });
});
(0, node_test_1.test)('MP1 spawn: centre occupied -> a different walkable tile >= 1.0 away', () => {
    const s = (0, index_js_1.findFreeSpawn)([{ x: 8.5, y: 31.5 }]);
    strict_1.default.ok(dist(s, index_js_1.SPAWN_CENTRE) >= index_js_1.SPAWN_MIN_SEP, `spawn ${JSON.stringify(s)} too close to centre`);
    strict_1.default.notDeepEqual(s, index_js_1.SPAWN_CENTRE);
    strict_1.default.ok((0, index_js_1.canStandApprox)(s.x, s.y, 0.26, 'city'), `spawn ${JSON.stringify(s)} not walkable`);
});
(0, node_test_1.test)('MP1 spawn: centre + all 8 ring-1 tiles occupied -> a ring-2 tile', () => {
    const occupied = allRingTiles(1);
    strict_1.default.equal(occupied.length, 9);
    const s = (0, index_js_1.findFreeSpawn)(occupied);
    const cheb = Math.max(Math.abs(s.x - index_js_1.SPAWN_CENTRE.x), Math.abs(s.y - index_js_1.SPAWN_CENTRE.y));
    strict_1.default.equal(cheb, 2, `expected a ring-2 tile, got ${JSON.stringify(s)} (cheb ${cheb})`);
    for (const o of occupied) {
        strict_1.default.ok(dist(s, o) >= index_js_1.SPAWN_MIN_SEP, `spawn ${JSON.stringify(s)} too close to ${JSON.stringify(o)}`);
    }
    strict_1.default.ok((0, index_js_1.canStandApprox)(s.x, s.y, 0.26, 'city'));
});
(0, node_test_1.test)('MP1 spawn: 20 sequential allocations -> 20 distinct walkable positions, pairwise >= 1.0 apart', () => {
    const occupied = [];
    const got = [];
    for (let i = 0; i < 20; i++) {
        const s = (0, index_js_1.findFreeSpawn)(occupied, { startIndex: occupied.length });
        strict_1.default.ok((0, index_js_1.canStandApprox)(s.x, s.y, 0.26, 'city'), `allocation ${i} ${JSON.stringify(s)} not walkable`);
        for (const o of occupied) {
            strict_1.default.ok(dist(s, o) >= index_js_1.SPAWN_MIN_SEP, `allocation ${i} ${JSON.stringify(s)} too close to ${JSON.stringify(o)}`);
        }
        strict_1.default.ok(s.x >= 0.5 && s.x <= 15.5 && s.y >= 24.5 && s.y <= 35.5, `allocation ${i} left Z20: ${JSON.stringify(s)}`);
        occupied.push(s);
        got.push(s);
    }
    const keys = new Set(got.map((p) => `${p.x},${p.y}`));
    strict_1.default.equal(keys.size, 20, 'allocations must be distinct');
    for (let i = 0; i < got.length; i++) {
        for (let j = i + 1; j < got.length; j++) {
            strict_1.default.ok(dist(got[i], got[j]) >= index_js_1.SPAWN_MIN_SEP, `pair ${i}/${j} too close`);
        }
    }
    // The first allocation is the centre itself (single-player behaviour).
    strict_1.default.deepEqual(got[0], { x: 8.5, y: 31.5 });
});
(0, node_test_1.test)('MP1 spawn: fully occupied rings -> fallback returns a position, never throws', () => {
    const occupied = allRingTiles(index_js_1.SPAWN_MAX_RING);
    strict_1.default.ok(occupied.length > 100);
    let s;
    strict_1.default.doesNotThrow(() => { s = (0, index_js_1.findFreeSpawn)(occupied); });
    strict_1.default.ok(s, 'fallback must return a position');
    strict_1.default.ok(typeof s.x === 'number' && typeof s.y === 'number');
    strict_1.default.ok(s.x >= 0.5 && s.x <= 15.5 && s.y >= 24.5 && s.y <= 35.5, `fallback left Z20: ${JSON.stringify(s)}`);
});
(0, node_test_1.test)('MP1 spawn: a fresh sim\'s own roster never blocks its own spawn', () => {
    const sim = freshSim('Solo');
    const snap = sim.rosterSnapshot();
    const occupied = [];
    for (const b of snap.bots)
        occupied.push({ x: b.x, y: b.y });
    for (const v of snap.vendors)
        occupied.push({ x: v.x, y: v.y });
    for (const n of snap.npcs)
        occupied.push({ x: n.x, y: n.y });
    if (snap.thief)
        occupied.push({ x: snap.thief.x, y: snap.thief.y });
    const s = (0, index_js_1.findFreeSpawn)(occupied);
    strict_1.default.ok((0, index_js_1.canStandApprox)(s.x, s.y, 0.26, 'city'));
    for (const o of occupied) {
        strict_1.default.ok(dist(s, o) >= index_js_1.SPAWN_MIN_SEP, `spawn too close to roster entity ${JSON.stringify(o)}`);
    }
});
// ── Spawn test (user-specified): two fresh Sims, distinct spawns, both move ─
(0, node_test_1.test)('MP1 spawn test: two fresh Sims joined in sequence get distinct spawns and BOTH can move immediately', () => {
    // Player A joins first (empty room): the centre.
    const simA = freshSim('An');
    const spawnA = (0, index_js_1.findFreeSpawn)([]);
    strict_1.default.deepEqual(spawnA, { x: 8.5, y: 31.5 });
    simA.setPos(spawnA.x, spawnA.y, 'city');
    strict_1.default.ok((0, index_js_1.canStandApprox)(spawnA.x, spawnA.y, 0.26, 'city'), 'A spawn tile must be walkable');
    // Player B joins second: occupied = A's position + B's own roster.
    const simB = freshSim('Binh');
    const snapB = simB.rosterSnapshot();
    const occupied = [{ x: spawnA.x, y: spawnA.y }];
    for (const b of snapB.bots)
        occupied.push({ x: b.x, y: b.y });
    for (const v of snapB.vendors)
        occupied.push({ x: v.x, y: v.y });
    for (const p of snapB.police)
        occupied.push({ x: p.x, y: p.y });
    for (const n of snapB.npcs)
        occupied.push({ x: n.x, y: n.y });
    if (snapB.thief)
        occupied.push({ x: snapB.thief.x, y: snapB.thief.y });
    const spawnB = (0, index_js_1.findFreeSpawn)(occupied, { startIndex: occupied.length });
    simB.setPos(spawnB.x, spawnB.y, 'city');
    strict_1.default.ok((0, index_js_1.canStandApprox)(spawnB.x, spawnB.y, 0.26, 'city'), 'B spawn tile must be walkable');
    strict_1.default.ok(dist(spawnA, spawnB) >= index_js_1.SPAWN_MIN_SEP, `spawns overlap: A ${JSON.stringify(spawnA)} B ${JSON.stringify(spawnB)}`);
    strict_1.default.notDeepEqual(spawnA, spawnB);
    // Both can move immediately from their spawn (the §0.2 freeze check).
    const movedA = simA.movePlayer(0.1, 1, 0, false);
    const movedB = simB.movePlayer(0.1, 1, 0, false);
    const dA = Math.hypot(movedA.x - spawnA.x, movedA.y - spawnA.y);
    const dB = Math.hypot(movedB.x - spawnB.x, movedB.y - spawnB.y);
    strict_1.default.ok(dA > 0, `A did not move from spawn ${JSON.stringify(spawnA)}`);
    strict_1.default.ok(dB > 0, `B did not move from spawn ${JSON.stringify(spawnB)}`);
});
// ── Keep-clear ──────────────────────────────────────────────────────────────
(0, node_test_1.test)('MP1 keep-clear: no NPC idle point is within 2 tiles of the spawn centre', () => {
    const sim = freshSim('NpcCheck');
    for (const n of sim.npcPositions()) {
        const d = dist(n, index_js_1.SPAWN_CENTRE);
        strict_1.default.ok(d >= index_js_1.SPAWN_KEEP_CLEAR, `NPC ${n.id} (${n.name}) stands at (${n.x}, ${n.y}), ${d.toFixed(2)} tiles from spawn`);
    }
    // Cô Lan specifically: the HTML spot (+2.5 right of the door) was 0.71
    // tiles from the spawn; the MP1 mirrored spot must clear 2 tiles.
    const lan = sim.npcPositions().find((n) => n.id === 'lan');
    strict_1.default.ok(lan, 'Cô Lan must exist');
    strict_1.default.ok(dist(lan, index_js_1.SPAWN_CENTRE) >= index_js_1.SPAWN_KEEP_CLEAR);
});
(0, node_test_1.test)('MP1 keep-clear: bots/vendors never target or stand within 2 tiles of the spawn centre over 300 world ticks', () => {
    const sim = freshSim('Wander');
    sim.setPos(8.5, 31.5, 'city');
    const bots = sim.bots;
    const vendors = sim.vendors;
    strict_1.default.ok(bots.length > 0, 'expected bots in the roster');
    strict_1.default.ok(vendors.length > 0, 'expected vendors in the roster');
    for (let t = 0; t < 300; t++) {
        sim.worldTick(1);
        for (const b of bots) {
            strict_1.default.ok(!(0, index_js_1.nearSpawnKeepClear)(b.x, b.y), `bot at (${b.x.toFixed(2)}, ${b.y.toFixed(2)}) inside keep-clear at tick ${t}`);
            strict_1.default.ok(!(0, index_js_1.nearSpawnKeepClear)(b.tx, b.ty), `bot target (${b.tx.toFixed(2)}, ${b.ty.toFixed(2)}) inside keep-clear at tick ${t}`);
        }
        for (const v of vendors) {
            strict_1.default.ok(!(0, index_js_1.nearSpawnKeepClear)(v.x, v.y), `vendor at (${v.x.toFixed(2)}, ${v.y.toFixed(2)}) inside keep-clear at tick ${t}`);
            strict_1.default.ok(!(0, index_js_1.nearSpawnKeepClear)(v.tx, v.ty), `vendor target (${v.tx.toFixed(2)}, ${v.ty.toFixed(2)}) inside keep-clear at tick ${t}`);
        }
    }
});
(0, node_test_1.test)('MP1 keep-clear: thief wander targets never fall inside the keep-clear circle', () => {
    const sim = freshSim('Thief');
    sim.setPos(8.5, 31.5, 'city');
    const st = sim.getState();
    strict_1.default.ok(st && st.thief, 'expected a thief in the sim');
    for (let t = 0; t < 300; t++) {
        sim.thiefMove(1);
        const th = sim.getState().thief;
        if (th.mode === 'wander') {
            strict_1.default.ok(!(0, index_js_1.nearSpawnKeepClear)(th.x, th.y), `thief at (${th.x.toFixed(2)}, ${th.y.toFixed(2)}) inside keep-clear at tick ${t}`);
        }
        const tgt = sim.thiefTarget;
        if (tgt) {
            strict_1.default.ok(!(0, index_js_1.nearSpawnKeepClear)(tgt.x, tgt.y), `thief target (${tgt.x.toFixed(2)}, ${tgt.y.toFixed(2)}) inside keep-clear at tick ${t}`);
        }
    }
});
// ── Movement validation ─────────────────────────────────────────────────────
(0, node_test_1.test)('MP1 movement: legal steps pass, tampered steps are rejected', () => {
    const prev = { x: 8.5, y: 31.5 };
    // One legal walk tick: 3.0 tiles/s * 0.1s = 0.30 tiles (max 0.80 with tolerance).
    strict_1.default.equal((0, index_js_1.maxMoveStep)(1, false, 0.1), 3.0 * 0.1 + index_js_1.MOVE_SPEED_TOLERANCE);
    strict_1.default.ok((0, index_js_1.checkMoveStep)(prev, { x: 8.8, y: 31.5 }, 1, false, 0.1).ok, 'a 0.3-tile step must pass');
    strict_1.default.ok((0, index_js_1.checkMoveStep)(prev, { x: 9.3, y: 31.5 }, 1, false, 0.1).ok, 'a 0.8-tile step (tolerance edge) must pass');
    const bad = (0, index_js_1.checkMoveStep)(prev, { x: 13.5, y: 31.5 }, 1, false, 0.1);
    strict_1.default.ok(!bad.ok, 'a 5-tile step in 0.1s must be rejected');
    strict_1.default.ok(bad.dist > bad.max);
    // Running is faster but still bounded: 3.0*1.5*0.1+0.5 = 0.95.
    strict_1.default.equal((0, index_js_1.maxMoveStep)(1, true, 0.1), 3.0 * 1.5 * 0.1 + index_js_1.MOVE_SPEED_TOLERANCE);
    strict_1.default.ok(!(0, index_js_1.checkMoveStep)(prev, { x: 9.6, y: 31.5 }, 1, true, 0.1).ok, 'a 1.1-tile run step must be rejected');
    // A vehicle speed multiplier raises the legal maximum (same value the
    // Sim's movePlayer uses, so the check can never be stricter than the move).
    strict_1.default.ok((0, index_js_1.checkMoveStep)(prev, { x: 9.6, y: 31.5 }, 2, false, 0.1).ok, 'a 1.1-tile step at speedMul 2 must pass');
});
(0, node_test_1.test)('MP1 movement: tap-to-move targets are clamped to the map and to 30 tiles', () => {
    const px = 8.5, py = 31.5;
    // A tap across the map is clamped to 30 tiles from the player.
    const far = (0, index_js_1.clampTapTarget)(px, py, 70, 40);
    strict_1.default.ok(dist({ x: px, y: py }, far) <= index_js_1.MOVE_MAX_TAP_DIST + 1e-9, `far tap not clamped: ${JSON.stringify(far)}`);
    strict_1.default.ok(dist({ x: px, y: py }, far) > 29, 'far tap should clamp TO 30 tiles, not to the player');
    // Out-of-bounds taps are clamped inside the map.
    const oob = (0, index_js_1.clampTapTarget)(px, py, -50, 500);
    strict_1.default.ok(oob.x >= 1 && oob.x <= 80 - 2 && oob.y >= 1 && oob.y <= 48 - 2, `oob tap not clamped: ${JSON.stringify(oob)}`);
    // A nearby tap is untouched.
    const near = (0, index_js_1.clampTapTarget)(px, py, 10, 30);
    strict_1.default.deepEqual(near, { x: 10, y: 30 });
});
