"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// Collision fix (2026-12-13, user order: "Sửa lại npc đang đi xuyên
// qua nhà cửa. Kiểm tra cả hầm mỏ, đài phun nước xem có bị xuyên k").
// Root cause: NPC movement (stepToward) was straight-line and only
// refused water, so bots/vendors/police/peds/pets/thief crossed
// building footprints, fountains and the mine cave. Fix: BFS legs
// (findWalkPath, shared with client tap-to-move) + cave/furnace in
// walkableTile. Scenery trees stay walk-through by design.
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const T0 = 1700000000000;
function freshSim() {
    const sim = new index_js_1.Sim({ now: () => T0 });
    sim.newState('Test');
    const S = sim.getState();
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
    return sim;
}
const standable = (x, y) => (0, index_js_1.canStandApprox)(x, y, 0.26, 'city');
(0, node_test_1.test)('collision: cave, furnace and both fountains are solid; approaches stay open', () => {
    for (const t of [...index_js_1.FOUNTAIN_TILES, ...index_js_1.TEMPLE_FOUNTAIN_TILES, ...index_js_1.MINE_SOLID_TILES]) {
        strict_1.default.equal((0, index_js_1.walkableTile)(t.x + 0.5, t.y + 0.5), false, `tile ${t.x},${t.y} must be solid`);
        strict_1.default.equal(standable(t.x + 0.5, t.y + 0.5), false, `centre ${t.x},${t.y} must not be standable`);
    }
    // Cave-mouth apron south of the mound + west of the furnace: the
    // mining touch rule (within 2.5 of cave centre) must stay reachable.
    const c = (0, index_js_1.mineCaveCenter)();
    for (const [x, y] of [[93.5, 4.5], [92.5, 4.5], [92.5, 2.5]]) {
        strict_1.default.ok(standable(x, y), `apron ${x},${y} standable`);
        strict_1.default.ok(Math.hypot(x - c.x, y - c.y) <= 2.5, `apron ${x},${y} within mining touch range`);
    }
    // Fountain approach tiles.
    strict_1.default.ok(standable(41.5, 19.5) && standable(41.5, 22.5), 'plaza fountain N/S approach');
    strict_1.default.ok(standable(92.5, 42.5) && standable(92.5, 45.5), 'temple fountain N/S approach');
});
(0, node_test_1.test)('collision: pathfinder routes around a house, the fountain and the cave', () => {
    const cases = [
        ['house Z20 home', { x: 6.5, y: 25.5 }, { x: 6.5, y: 31.5 }],
        ['plaza fountain', { x: 39.5, y: 20.5 }, { x: 44.5, y: 19.5 }],
        ['temple fountain', { x: 90.5, y: 43.5 }, { x: 93.5, y: 45.5 }],
        ['mine cave', { x: 88.5, y: 2.5 }, { x: 93.5, y: 5.5 }],
        ['cross-city bot leg', { x: 8.5, y: 31.5 }, { x: 56.5, y: 18.5 }],
    ];
    for (const [name, from, to] of cases) {
        const legs = (0, index_js_1.findWalkPath)(from, to);
        strict_1.default.ok(legs && legs.length > 0, `${name}: route exists`);
        let anchor = from;
        for (const leg of legs) {
            strict_1.default.ok((0, index_js_1.segmentWalkable)(anchor, leg), `${name}: leg ${anchor.x},${anchor.y} -> ${leg.x},${leg.y} standable`);
            anchor = leg;
        }
        strict_1.default.ok(Math.hypot(anchor.x - to.x, anchor.y - to.y) <= 0.01, `${name}: ends at target`);
    }
});
(0, node_test_1.test)('collision: player cannot walk into a house, the cave or a fountain', () => {
    const sim = freshSim();
    // Screen-space input for ground north = (1,-1); east = (1,1).
    const tries = [
        // name, startX, startY, ix, iy — walk north into the solid
        ['house', 6.5, 31.5, 1, -1],
        ['mine cave', 93.5, 5.5, 1, -1],
        ['furnace', 92.5, 4.5, 1, -1],
        ['plaza fountain', 41.5, 22.5, 1, -1],
        ['temple fountain', 92.5, 45.5, 1, -1],
    ];
    for (const [name, sx, sy, ix, iy] of tries) {
        sim.setPos(sx, sy, 'city');
        let pos = { x: sx, y: sy };
        for (let i = 0; i < 200; i++) {
            pos = sim.movePlayer(0.05, ix, iy, false);
            strict_1.default.ok(standable(pos.x, pos.y), `${name}: player standable at ${pos.x},${pos.y}`);
        }
        strict_1.default.ok(pos.y < sy, `${name}: player advanced toward the solid`);
        strict_1.default.ok(pos.y > sy - 2.2, `${name}: player stopped at the wall, y=${pos.y}`);
    }
});
(0, node_test_1.test)('collision: 300s NPC soak — nobody inside a building/cave/fountain footprint', () => {
    const sim = freshSim();
    sim.thiefSpawn();
    const start = new Map();
    const snap0 = sim.rosterSnapshot();
    for (const k of ['bots', 'vendors', 'police', 'peds', 'pets']) {
        for (const e of snap0[k])
            start.set(k + ':' + e.id, { x: e.x, y: e.y });
    }
    let botArrivals = 0;
    let prevMoving = new Map(sim.botsRoster().map((b) => [b.id, b.moving]));
    for (let i = 0; i < 600; i++) {
        sim.worldTick(0.5);
        sim.thiefMove(0.5);
        const snap = sim.rosterSnapshot();
        for (const k of ['bots', 'vendors', 'police', 'peds', 'pets']) {
            for (const e of snap[k]) {
                strict_1.default.ok(standable(e.x, e.y), `${k} ${e.id} inside a solid at ${e.x.toFixed(2)},${e.y.toFixed(2)} t=${(i + 1) * 0.5}s`);
            }
        }
        if (snap.thief) {
            strict_1.default.ok(standable(snap.thief.x, snap.thief.y), `thief inside a solid at ${snap.thief.x},${snap.thief.y}`);
        }
        for (const b of sim.botsRoster()) {
            if (prevMoving.get(b.id) && !b.moving)
                botArrivals++;
            prevMoving.set(b.id, b.moving);
        }
    }
    // The population still lives: most entities moved, bots complete legs
    // (arrive + dwell) instead of wedging on walls forever.
    let moved = 0;
    const snap1 = sim.rosterSnapshot();
    for (const k of ['bots', 'vendors', 'police', 'peds', 'pets']) {
        for (const e of snap1[k]) {
            const s = start.get(k + ':' + e.id);
            if (Math.hypot(e.x - s.x, e.y - s.y) >= 1)
                moved++;
        }
    }
    strict_1.default.ok(moved >= 40, `at least 40 NPCs wandered >=1 tile, got ${moved}`);
    strict_1.default.ok(botArrivals >= 5, `bots complete POI legs, got ${botArrivals} arrivals`);
    // Staff + named NPCs are static by design and stay put.
    strict_1.default.ok(sim.staffRoster().length >= 30, 'staff roster intact');
});
(0, node_test_1.test)('collision: police pursuit routes around buildings and still arrests', () => {
    const sim = freshSim();
    const S = sim.getState();
    // Player just south of the Z20 home block; police patrol waypoints
    // are zone corners, pursuit must not cut through the house row.
    sim.setPos(6.5, 31.5, 'city');
    S.wanted.lvl = 2;
    S.wanted.playSec = 600;
    let arrested = false;
    for (let i = 0; i < 240 && !arrested; i++) {
        sim.policeTick(0.25);
        for (const p of sim.policeRoster()) {
            strict_1.default.ok(standable(p.x, p.y), `police ${p.id} inside a solid at ${p.x},${p.y}`);
        }
        arrested = !!S.arrestPending;
    }
    strict_1.default.ok(arrested, 'pursuing police reaches the player (arrest pending) without wall-clipping');
});
