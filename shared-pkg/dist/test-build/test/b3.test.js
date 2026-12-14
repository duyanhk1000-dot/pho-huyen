"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Part B fix B3 (G-5.1/G-5.2 + owned-pet follow, audit §5.7/§5.9/§5.11).
// HTML reference: virtual-hanoi-3034e973.html — staff spawnEntities
// L2603-2606 (STAFF_TYPES L2407, POIDEF `who`), pet spawn L2614-2619
// (PET_HOME, species i%2, 6 colours, wander radii 5.5/4), pet update
// L2714-2745 (wild wander, owned follow/home, hunger-0 standstill),
// staff/pet labels drawOverlay L3372/L3374 (<4 tiles, staff #ffe9a0).
// These tests prove the roster is back: 34 staff at POI doors with
// POIDEF names + seeded looks, never moving; 6 wild pets with their
// HTML species/colour wandering inside their radii; adopted pets in the
// snapshot following the player (or staying home), starving pets
// standing still; staff label colour yellow.
// Run: npm test (in packages/shared).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const clothes_js_1 = require("../src/clothes.js");
const bubble_js_1 = require("../src/bubble.js");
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
(0, node_test_1.test)('b3: labelFillFor — staff names are #ffe9a0 (HTML drawOverlay L3368-3369)', () => {
    strict_1.default.equal((0, bubble_js_1.labelFillFor)('staff'), bubble_js_1.LABEL_STAFF);
    strict_1.default.equal(bubble_js_1.LABEL_STAFF, 0xffe9a0);
    strict_1.default.equal((0, bubble_js_1.labelFillFor)('staff', { selected: true }), 0xffe066, 'tap-selected still wins');
});
(0, node_test_1.test)('b3: rosterSnapshot carries 34 staff (39 STAFF_TYPES POIs - 3 NPC - gym/black unwalkable)', () => {
    const sim = freshSim();
    const snap = sim.rosterSnapshot();
    const staffPois = world_js_2.POI_LIST.filter((p) => world_js_2.STAFF_TYPES.has(p.type));
    strict_1.default.equal(staffPois.length, 39, 'HTML STAFF_TYPES covers 39 POIs in this map');
    strict_1.default.equal(snap.staff.length, 34, 'snapshot must carry 34 staff, got ' + snap.staff.length);
    strict_1.default.ok(snap.staff.every((s) => s.kind === 'staff'));
    // No staff at an NPC POI (that POI's attendant IS the named NPC).
    const npcKeys = new Set(Object.values(world_js_2.NPC_POI));
    strict_1.default.ok(!snap.staff.some((s) => npcKeys.has(s.id.replace('staff:', ''))), 'no staff where an NPC stands');
    // gym + black are the two unwalkable skips (bottom map row, FS margin).
    strict_1.default.ok(!snap.staff.some((s) => s.id === 'staff:gym'), 'gym staff skipped (no walkable door side)');
    strict_1.default.ok(!snap.staff.some((s) => s.id === 'staff:black'), 'black staff skipped (no walkable door side)');
    // Every staff member: POIDEF `who` name, door-side walkable spot, valid look.
    for (const s of snap.staff) {
        const poiKey = s.id.replace('staff:', '');
        const poi = world_js_2.POI_LIST.find((p) => p.key === poiKey);
        strict_1.default.equal(s.label, world_js_2.POIDEF[poi.type].who, `staff ${s.id} must be named ${world_js_2.POIDEF[poi.type].who}`);
        strict_1.default.ok((0, world_js_2.walkableTile)(s.x, s.y), `staff ${s.id} must stand on a walkable tile (${s.x}, ${s.y})`);
        strict_1.default.ok(!(0, world_js_2.isWaterTile)(s.x, s.y), `staff ${s.id} must not stand on water`);
        strict_1.default.ok(s.x >= 0 && s.x < world_js_2.MW && s.y >= 0 && s.y < world_js_2.MH);
        strict_1.default.ok(Math.abs(s.y - (poi.ty + 0.5)) < 1e-9, `staff ${s.id} must stand on the door row`);
        strict_1.default.ok(Math.abs(Math.abs(s.x - (poi.tx + 0.5)) - 1) < 1e-9, `staff ${s.id} must stand 1 tile beside the door`);
        strict_1.default.ok(s.look, `staff ${s.id} must carry a look`);
        strict_1.default.ok(clothes_js_1.CLOTHES[s.look.top], `staff ${s.id} top must be a known cloth id`);
        strict_1.default.ok(clothes_js_1.CLOTHES[s.look.bottom], `staff ${s.id} bottom must be a known cloth id`);
        strict_1.default.equal(s.fd, 0, `staff ${s.id} faces front (HTML fd:true)`);
    }
    // Distinct looks (seeded, not one default face for everyone).
    const keys = new Set(snap.staff.map((s) => [s.look.skin, s.look.hair, s.look.top, s.look.bottom].join('|')));
    strict_1.default.ok(keys.size >= 25, `at least 25 distinct staff looks, got ${keys.size}`);
});
(0, node_test_1.test)('b3: staff deterministic across restarts, never move under ticks', () => {
    const a = freshSim();
    const b = freshSim();
    strict_1.default.deepEqual(a.staffRoster().map((s) => [s.id, s.x, s.y, s.look, s.fl]), b.staffRoster().map((s) => [s.id, s.x, s.y, s.look, s.fl]), 'two fresh Sims must spawn identical staff rosters');
    const before = a.rosterSnapshot().staff.map((s) => [s.id, s.x, s.y]);
    for (let i = 0; i < 120; i++)
        a.worldTick(1);
    const after = a.rosterSnapshot().staff.map((s) => [s.id, s.x, s.y]);
    strict_1.default.deepEqual(after, before, 'staff stand at the door (HTML WORLD.update only animates them)');
    strict_1.default.equal(a.rosterSnapshot().staff.length, 34, 'no staff member may vanish after ticks');
});
(0, node_test_1.test)('b3: rosterSnapshot pets carry HTML species + colour, live positions near home', () => {
    const sim = freshSim();
    const snap = sim.rosterSnapshot();
    strict_1.default.equal(snap.pets.length, 6, 'snapshot must carry the 6 wild pets');
    for (const orig of world_js_1.PET_ORIGINALS) {
        const p = snap.pets.find((e) => e.id === orig.id);
        strict_1.default.ok(p, `pet ${orig.id} (${orig.name}) must be in the snapshot`);
        strict_1.default.equal(p.kind, 'pet');
        strict_1.default.equal(p.label, orig.name);
        strict_1.default.equal(p.species, orig.species, `${orig.name} species must be ${orig.species} (HTML i%2)`);
        strict_1.default.equal(p.petCol, orig.col, `${orig.name} colour must be ${orig.col}`);
        const o = (0, world_js_2.zoneOrigin)(orig.zoneId);
        const hx = o.x + 8.5, hy = o.y + 6.5;
        const d = Math.hypot(p.x - hx, p.y - hy);
        strict_1.default.ok(d <= 5.5, `${orig.name} must spawn within 5.5 tiles of its home centre, got ${d.toFixed(2)}`);
        strict_1.default.ok((0, world_js_2.walkableTile)(p.x, p.y), `${orig.name} must spawn on a walkable tile`);
    }
    // Species alternate cat/dog, colours are the 6 HTML colours.
    strict_1.default.deepEqual(snap.pets.map((p) => p.species), ['cat', 'dog', 'cat', 'dog', 'cat', 'dog']);
    strict_1.default.deepEqual(snap.pets.map((p) => p.petCol), ['#d9a35b', '#e8e0d2', '#2b2a33', '#e6b6c0', '#6b4a35', '#bfa27a']);
});
(0, node_test_1.test)('b3: wild pets wander inside their HTML radii over a 300s soak, never on water', () => {
    const sim = freshSim();
    const spawn = new Map(sim.wildPets().map((p) => [p.id, { x: p.x, y: p.y }]));
    for (let i = 0; i < 600; i++) {
        sim.worldTick(0.5);
        for (const p of sim.wildPets()) {
            strict_1.default.ok(!(0, world_js_2.isWaterTile)(p.x, p.y), `pet ${p.id} on water after ${(i + 1) * 0.5}s at (${p.x.toFixed(2)}, ${p.y.toFixed(2)})`);
            strict_1.default.ok(p.x >= 0 && p.x < world_js_2.MW && p.y >= 0 && p.y < world_js_2.MH, `pet ${p.id} out of bounds`);
            // HTML randWalkTile picks in a SQUARE around the home centre
            // (L2588) — radius 5 at spawn, radius wr per wander pick — so the
            // position stays within max(wr,5)*√2 of it (corner) and each walk
            // target inside the ±max(wr,5) square (Chebyshev).
            const lim = Math.max(p.wr, 5);
            const d = Math.hypot(p.x - p.homeX, p.y - p.homeY);
            strict_1.default.ok(d <= lim * Math.SQRT2 + 0.01, `pet ${p.id} must stay within ${lim}*√2=${(lim * Math.SQRT2).toFixed(2)} of home, got ${d.toFixed(2)}`);
            strict_1.default.ok(Math.abs(p.tx - p.homeX) <= lim + 0.01 && Math.abs(p.ty - p.homeY) <= lim + 0.01, `pet ${p.id} walk target must be inside the ±${lim} square around home`);
        }
    }
    let moved = 0;
    for (const p of sim.wildPets()) {
        const s = spawn.get(p.id);
        if (Math.hypot(p.x - s.x, p.y - s.y) >= 1)
            moved++;
    }
    strict_1.default.ok(moved >= 5, `at least 5 of 6 pets must have wandered >=1 tile in 300s, got ${moved}`);
    // Snapshot positions are live (not the home centre) after the soak.
    const snap = sim.rosterSnapshot();
    strict_1.default.ok(snap.pets.every((e) => {
        const w = sim.wildPets().find((p) => p.id === e.id);
        return Math.abs(e.x - w.x) < 1e-9 && Math.abs(e.y - w.y) < 1e-9;
    }), 'snapshot pet x/y must be the live positions');
});
(0, node_test_1.test)('b3: adopted pet appears in the snapshot and follows the player (HTML L2732-2743)', () => {
    const sim = freshSim();
    const S = sim.getState();
    // Befriend Mướp to adoption level, then adopt in follow mode.
    sim.petAff('pet0').v = 80;
    const r = sim.adoptPet('pet0', 'follow');
    strict_1.default.ok(r.ok, 'adoptPet must succeed at 80 affection: ' + r.msg);
    strict_1.default.equal(sim.wildPets().length, 5, 'the adopted pet leaves the wild roster');
    strict_1.default.equal(sim.ownedPets().length, 1, 'one owned pet');
    let snap = sim.rosterSnapshot();
    strict_1.default.equal(snap.pets.length, 6, 'snapshot still carries 6 pets (5 wild + 1 owned)');
    const owned = snap.pets.find((e) => e.id === 'pet0');
    strict_1.default.ok(owned, 'the adopted pet must be in the snapshot');
    strict_1.default.equal(owned.species, 'cat');
    strict_1.default.equal(owned.petCol, '#d9a35b');
    // Walk the player far away: the pet re-paths and closes the distance.
    sim.setPos(60, 10, 'city');
    const d0 = Math.hypot(owned.x - 60, owned.y - 10);
    strict_1.default.ok(d0 > 10, 'the pet starts far from the player after the teleport, got ' + d0.toFixed(1));
    for (let i = 0; i < 60; i++)
        sim.worldTick(0.5);
    snap = sim.rosterSnapshot();
    const after = snap.pets.find((e) => e.id === 'pet0');
    const d1 = Math.hypot(after.x - 60, after.y - 10);
    strict_1.default.ok(d1 < d0, `the pet must close on the player (${d0.toFixed(1)} -> ${d1.toFixed(1)})`);
    strict_1.default.ok(d1 <= 2.3, `after 30s at 3.2 tiles/s the pet must be beside the player, got ${d1.toFixed(2)}`);
    // Keep walking: the pet stays glued (never drifts past 2.2 + one tick).
    sim.setPos(20, 40, 'city');
    for (let i = 0; i < 60; i++)
        sim.worldTick(0.5);
    snap = sim.rosterSnapshot();
    const glued = snap.pets.find((e) => e.id === 'pet0');
    strict_1.default.ok(Math.hypot(glued.x - 20, glued.y - 40) <= 3.5, 'the pet must keep up with a moved player, got ' + Math.hypot(glued.x - 20, glued.y - 40).toFixed(2));
});
(0, node_test_1.test)('b3: starving owned pet stands still (HTML: hunger 0 -> no follow)', () => {
    const sim = freshSim();
    sim.petAff('pet1').v = 80;
    strict_1.default.ok(sim.adoptPet('pet1', 'follow').ok);
    sim.setPos(60, 10, 'city');
    for (let i = 0; i < 10; i++)
        sim.worldTick(0.5); // let it teleport + start following
    const S = sim.getState();
    S.petAff['pet1'].hunger = 0;
    const before = sim.ownedPets()[0];
    for (let i = 0; i < 60; i++)
        sim.worldTick(0.5);
    const after = sim.ownedPets()[0];
    strict_1.default.ok(Math.hypot(after.x - before.x, after.y - before.y) < 1e-9, 'a starving pet must not move while hunger is 0');
    strict_1.default.equal(after.moving, false);
});
(0, node_test_1.test)('b3: home-mode owned pet teleports to the room door and wanders near home', () => {
    const sim = freshSim();
    sim.petAff('pet2').v = 80;
    strict_1.default.ok(sim.adoptPet('pet2', 'home').ok);
    sim.setPos(60, 10, 'city');
    for (let i = 0; i < 10; i++)
        sim.worldTick(0.5);
    const snap = sim.rosterSnapshot();
    const pet = snap.pets.find((e) => e.id === 'pet2');
    const home = world_js_2.POI_LIST.find((p) => p.key === 'home');
    const d = Math.hypot(pet.x - home.x, pet.y - (home.y + 1));
    strict_1.default.ok(d <= 3, `a home-mode pet must stay near the room door, got ${d.toFixed(2)} from it`);
    // It never follows the player across the map.
    strict_1.default.ok(Math.hypot(pet.x - 60, pet.y - 10) > 20, 'a home-mode pet must not follow the player');
});
(0, node_test_1.test)('b3: staff/pet draws never shift the pinned world stream (bots chat on tick 6)', () => {
    // B2 pins this: chatT starts at 6, the 6th one-second worldTick fires
    // exactly one bot bubble with sayT=5. Staff looks + pet wander draw
    // from the separate pet stream, so this must still hold.
    const sim = freshSim();
    for (let i = 0; i < 6; i++)
        sim.worldTick(1);
    const snap = sim.rosterSnapshot();
    const talking = snap.bots.filter((b) => b.say && (b.sayT ?? 0) > 0);
    strict_1.default.equal(talking.length, 1, 'exactly one bot talks per chatTick');
    strict_1.default.equal(talking[0].sayT, 5);
    // And the ped/traffic rosters are bit-identical to a sim that never
    // had staff/pets — implied by the peds/traffic determinism tests, but
    // pin the counts here too.
    strict_1.default.equal(snap.peds.length, 46);
    strict_1.default.equal(sim.trafficRoster().length, 40);
    // B12 (D1): after six 1 s ticks in rush (07:00) tcount has ramped
    // 16 -> 22 (one step per tick), so the snapshot carries 22, not 40.
    strict_1.default.equal(sim.trafficCount(), 22);
    strict_1.default.equal(snap.traffic.length, 22);
});
