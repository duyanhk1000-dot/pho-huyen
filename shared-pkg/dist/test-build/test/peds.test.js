"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Phase 7 — the 46 generic pedestrians (HTML WORLD.peds, spawnEntities L2610).
// Before the fix the sim spawned NO pedestrians at all (resetWorld built
// 10 bots + 2 vendors + 5 police + wild pets, npcPositions only the 4 named
// NPCs) — ~21 entities over 20 zones, about 1 per zone, so the streets
// felt empty vs the HTML. These tests prove the roster is back: exactly
// 46 peds with distinct seeded looks, HTML speeds (1.1–1.8 tiles/s),
// walkable non-water spawns, deterministic across restarts, stable looks
// under ticks, wandering that never puts a ped on water, and the thief's
// pickpocket victim pick drawing from the LIVE ped roster (HTML
// thiefTryCrime L1667-1668: peds within 12 tiles, fallback all peds).
// Run: npm test (in packages/shared).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const clothes_js_1 = require("../src/clothes.js");
const simulation_js_1 = require("../src/simulation.js");
const world_js_1 = require("../src/world.js");
const world_js_2 = require("../src/world.js");
const T0 = 1700000000000;
function freshSim() {
    const sim = new index_js_1.Sim({ now: () => T0 });
    sim.newState('Test');
    const S = sim.getState();
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
    return sim;
}
function lookKey(l) {
    return [l.skin, l.hair, l.top, l.bottom].join('|');
}
(0, node_test_1.test)('peds: rosterSnapshot carries exactly 46 peds with distinct valid looks', () => {
    const sim = freshSim();
    const snap = sim.rosterSnapshot();
    strict_1.default.equal(simulation_js_1.PED_COUNT, 46, 'PED_COUNT must be the HTML 46');
    strict_1.default.equal(snap.peds.length, 46, 'snapshot must carry 46 peds');
    strict_1.default.deepEqual(snap.peds.map((p) => p.id), Array.from({ length: 46 }, (_, i) => 'p' + i));
    strict_1.default.ok(snap.peds.every((p) => p.kind === 'ped'), 'peds must be kind ped, not npc');
    strict_1.default.ok(snap.npcs.every((n) => n.kind === 'npc'), 'named NPCs stay kind npc');
    strict_1.default.ok(!snap.peds.some((p) => p.label), 'peds carry no floating name label');
    const keys = new Set();
    for (const p of snap.peds) {
        strict_1.default.ok(p.look, 'ped ' + p.id + ' must carry a look');
        strict_1.default.ok(clothes_js_1.CLOTHES[p.look.top], 'ped ' + p.id + ' top must be a known cloth id, got ' + p.look.top);
        strict_1.default.ok(clothes_js_1.CLOTHES[p.look.bottom], 'ped ' + p.id + ' bottom must be a known cloth id, got ' + p.look.bottom);
        const skin = Number(p.look.skin), hair = Number(p.look.hair);
        strict_1.default.ok(Number.isInteger(skin) && skin >= 0 && skin < 6, 'ped ' + p.id + ' skin 0..5');
        strict_1.default.ok(Number.isInteger(hair) && hair >= 0 && hair < 6, 'ped ' + p.id + ' hair 0..5');
        keys.add(lookKey(p.look));
    }
    strict_1.default.ok(keys.size >= 40, `at least 40 distinct looks among 46 peds, got ${keys.size}`);
});
(0, node_test_1.test)('peds: HTML speeds 1.1-1.8, walkable non-water spawns, clear of the spawn point', () => {
    const sim = freshSim();
    const roster = sim.pedsRoster();
    strict_1.default.equal(roster.length, 46);
    for (const p of roster) {
        strict_1.default.ok(p.speed >= 1.1 && p.speed <= 1.8, `ped ${p.id} speed ${p.speed} must be in [1.1, 1.8]`);
        strict_1.default.ok(p.x >= 0 && p.x < world_js_2.MW && p.y >= 0 && p.y < world_js_2.MH, `ped ${p.id} inside the ${world_js_2.MW}x${world_js_2.MH} world`);
        strict_1.default.ok((0, world_js_2.walkableTile)(p.x, p.y), `ped ${p.id} must spawn on a walkable tile (${p.x}, ${p.y})`);
        strict_1.default.ok(!(0, world_js_2.isWaterTile)(p.x, p.y), `ped ${p.id} must not spawn on water`);
        strict_1.default.ok(!(0, world_js_2.nearSpawnKeepClear)(p.x, p.y), `ped ${p.id} must not spawn on the player spawn point`);
        strict_1.default.equal(p.homeX, p.x, `ped ${p.id} home is its spawn tile`);
        strict_1.default.equal(p.homeY, p.y, `ped ${p.id} home is its spawn tile`);
    }
    // Spread check: peds cover the city, not one clump — at least 15 zones hold one.
    const zones = new Set(roster.map((p) => sim.zoneAt(p.x, p.y)));
    strict_1.default.ok(zones.size >= 15, `peds must spread over >=15 zones, got ${zones.size}`);
});
(0, node_test_1.test)('peds: deterministic across restarts, looks stable under ticks', () => {
    const a = freshSim();
    const b = freshSim();
    strict_1.default.deepEqual(a.pedsRoster().map((p) => [p.id, p.x, p.y, p.look, p.speed]), b.pedsRoster().map((p) => [p.id, p.x, p.y, p.look, p.speed]), 'two fresh Sims must spawn identical ped rosters');
    const before = a.rosterSnapshot().peds.map((p) => lookKey(p.look));
    for (let i = 0; i < 120; i++)
        a.worldTick(1);
    const after = a.rosterSnapshot().peds.map((p) => lookKey(p.look));
    strict_1.default.deepEqual(after, before, 'looks must not change after 120s of world ticks');
    strict_1.default.equal(a.rosterSnapshot().peds.length, 46, 'no ped may vanish after ticks');
});
(0, node_test_1.test)('peds: 300s soak — never on water, never out of bounds, most of them wander', () => {
    const sim = freshSim();
    const spawn = new Map(sim.pedsRoster().map((p) => [p.id, { x: p.x, y: p.y }]));
    for (let i = 0; i < 600; i++) {
        sim.worldTick(0.5);
        for (const p of sim.pedsRoster()) {
            strict_1.default.ok(!(0, world_js_2.isWaterTile)(p.x, p.y), `ped ${p.id} on water after ${(i + 1) * 0.5}s at (${p.x.toFixed(2)}, ${p.y.toFixed(2)})`);
            strict_1.default.ok(p.x >= 0 && p.x < world_js_2.MW && p.y >= 0 && p.y < world_js_2.MH, `ped ${p.id} out of bounds after ${(i + 1) * 0.5}s`);
        }
    }
    let moved = 0;
    for (const p of sim.pedsRoster()) {
        const s = spawn.get(p.id);
        if (Math.hypot(p.x - s.x, p.y - s.y) >= 1)
            moved++;
    }
    strict_1.default.ok(moved >= 30, `at least 30 of 46 peds must have wandered >=1 tile in 300s, got ${moved}`);
});
(0, node_test_1.test)('peds: deep night 00:00-02:00 shows only 3 of 46 (user order 2026-12-04)', () => {
    // Pure rule: the window is 00:00–02:00 game time, boundaries inclusive
    // at 00:00, exclusive at 02:00 — it sits INSIDE the 22:00–04:00
    // window, so the stricter cap (3) wins in the overlap.
    strict_1.default.equal((0, world_js_1.isDeepNightHour)(23.99), false);
    strict_1.default.equal((0, world_js_1.isDeepNightHour)(0), true);
    strict_1.default.equal((0, world_js_1.isDeepNightHour)(1.5), true);
    strict_1.default.equal((0, world_js_1.isDeepNightHour)(1.99), true);
    strict_1.default.equal((0, world_js_1.isDeepNightHour)(2), false);
    strict_1.default.equal((0, world_js_1.isDeepNightHour)(12), false);
    strict_1.default.equal(simulation_js_1.DEEP_NIGHT_PED_COUNT, 3, '3 of 46 (~7%) stay out in the deep night');
    strict_1.default.equal((0, simulation_js_1.activePedCount)(0), 3);
    strict_1.default.equal((0, simulation_js_1.activePedCount)(1), 3);
    strict_1.default.equal((0, simulation_js_1.activePedCount)(2), 12, '02:00 falls back to the late-night 12');
    strict_1.default.equal((0, simulation_js_1.activePedCount)(3), 12);
    strict_1.default.equal((0, simulation_js_1.activePedCount)(22), 12);
    strict_1.default.equal((0, simulation_js_1.activePedCount)(4), 46);
    // The roster the client draws follows the clock: 3 at 01:00 (the
    // first 3 — stable ids p0..p2), 12 at 02:00. The live server roster
    // still holds all 46 (pickpocket pool untouched).
    const sim = freshSim();
    const S = sim.getState();
    S.clock = 1 * 60; // 01:00 day 1
    const deep = sim.rosterSnapshot().peds;
    strict_1.default.equal(deep.length, 3, '01:00 deep night: only 3 visible');
    strict_1.default.deepEqual(deep.map((p) => p.id), ['p0', 'p1', 'p2']);
    strict_1.default.equal(sim.pedsRoster().length, 46, 'live roster still 46 at 01:00');
    S.clock = 2 * 60; // 02:00 — deep night over, late night still on
    strict_1.default.equal(sim.rosterSnapshot().peds.length, 12, '02:00: back to late-night 12');
    S.clock = 0; // 00:00 — deep night starts
    strict_1.default.equal(sim.rosterSnapshot().peds.length, 3, '00:00: deep night, 3');
});
(0, node_test_1.test)('peds: thief pickpocket victim is a LIVE ped (HTML L1667-1668)', () => {
    const sim = freshSim();
    const S = sim.getState();
    // Park the thief on a ped in a NON-safe zone (the thief never steals in
    // a safe zone) and call the crime directly, like the P3 identity tests.
    const roster = sim.pedsRoster();
    const victimZone = roster.find((p) => {
        const zt = (world_js_2.ZONES.find((z) => z.id === sim.zoneAt(p.x, p.y)) || {}).type;
        return !world_js_2.ZONE_SAFE.has(zt);
    });
    strict_1.default.ok(victimZone, 'at least one ped must stand in a non-safe zone');
    sim.thiefSpawn();
    S.thief.x = victimZone.x;
    S.thief.y = victimZone.y;
    // Player far away so discovery never fires (only the victim pick matters).
    sim.setPos(world_js_2.SPAWN_CENTRE.x, world_js_2.SPAWN_CENTRE.y, 'city');
    const before = S.thief.attempts.pickpocket || 0;
    sim.thiefTryCrime('pickpocket');
    sim.thiefTryCrime('pickpocket');
    sim.thiefTryCrime('pickpocket');
    strict_1.default.equal(S.thief.attempts.pickpocket, before + 3, 'each call must count one attempt');
    // A live ped must carry the victim bubble — success says 'Ủa? Ví tôi đâu
    // rồi?', failure says 'Có trộm! Công an ơi!' (HTML L1673/L1677).
    const bubbled = sim.pedsRoster().filter((p) => p.sayT > 0);
    strict_1.default.ok(bubbled.length >= 1, 'at least one live ped must carry the victim say bubble');
    strict_1.default.ok(bubbled.every((p) => p.say === 'Ủa? Ví tôi đâu rồi?' || p.say === 'Có trộm! Công an ơi!'), 'victim bubble must be one of the two HTML lines, got ' + JSON.stringify(bubbled.map((p) => p.say)));
});
(0, node_test_1.test)('peds: late night 22:00-04:00 shows only 12 of 46 (user order 2026-12-04)', () => {
    // Pure rule: the window is 22:00–04:00 game time, boundaries inclusive
    // at 22:00, exclusive at 04:00.
    strict_1.default.equal((0, simulation_js_1.isLateNightHour)(21.99), false);
    strict_1.default.equal((0, simulation_js_1.isLateNightHour)(22), true);
    strict_1.default.equal((0, simulation_js_1.isLateNightHour)(23.5), true);
    strict_1.default.equal((0, simulation_js_1.isLateNightHour)(0), true);
    strict_1.default.equal((0, simulation_js_1.isLateNightHour)(3.99), true);
    strict_1.default.equal((0, simulation_js_1.isLateNightHour)(4), false);
    strict_1.default.equal((0, simulation_js_1.isLateNightHour)(12), false);
    strict_1.default.equal(simulation_js_1.LATE_NIGHT_PED_COUNT, 12, '12 of 46 (~26%) stay out late at night');
    strict_1.default.equal((0, simulation_js_1.activePedCount)(12), 46);
    strict_1.default.equal((0, simulation_js_1.activePedCount)(22), 12);
    strict_1.default.equal((0, simulation_js_1.activePedCount)(3), 12);
    // The roster the client draws follows the clock: 46 by day, 12 late
    // at night (the first 12 — stable ids p0..p11). The live server roster
    // still holds all 46 (pickpocket pool untouched).
    const sim = freshSim();
    const S = sim.getState();
    strict_1.default.equal(sim.rosterSnapshot().peds.length, 46, '07:00 daytime: all 46');
    S.clock = 23 * 60; // 23:00 day 1
    const night = sim.rosterSnapshot().peds;
    strict_1.default.equal(night.length, 12, '23:00 late night: only 12 visible');
    strict_1.default.deepEqual(night.map((p) => p.id), Array.from({ length: 12 }, (_, i) => 'p' + i));
    strict_1.default.equal(sim.pedsRoster().length, 46, 'live roster still 46 at night');
    S.clock = 12 * 60; // noon — back to full streets
    strict_1.default.equal(sim.rosterSnapshot().peds.length, 46, '12:00 daytime: all 46 again');
    S.clock = 4 * 60; // 04:00 — window just ended
    strict_1.default.equal(sim.rosterSnapshot().peds.length, 46, '04:00: window over, all 46');
    S.clock = 3 * 60 + 59; // 03:59 — still late night
    strict_1.default.equal(sim.rosterSnapshot().peds.length, 12, '03:59: still late night, 12');
});
