"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ============================================================================
// Phone-test batch (2026-12-02) — server touch rules + any-water fishing.
// The user reported, from his phone: (2) farm plots could be sown/watered
// from far away, (4) only one position offered 🎣/💧. The fixes: plot
// actions need the player within 1.5 tiles of the plot centre, water
// actions within 1.5 tiles of ANY water tile. These tests lock the
// server-side rejections (client UI behaviour is covered by the live
// probe instead — there is no client test harness).
// Run: npm test (in packages/shared).
// ============================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const world_js_1 = require("../src/world.js");
const T0 = 1700000000000;
let fakeNow = T0;
function freshSim() {
    const sim = new index_js_1.Sim({ now: () => fakeNow });
    sim.newState('Test');
    const S = sim.getState();
    Object.assign(S.stats, {
        energy: 100, hunger: 100, thirst: 100,
        mood: 100, health: 100, hygiene: 100, stamina: 100,
    });
    S.home.type = 'owned';
    S.home.sublet = false;
    return sim;
}
function setFarmer(sim, lv) {
    const S = sim.getState();
    S.jobs.farmer = { lv, xp: 0 };
    S.skills.trongtrot = { lv, xp: 0 };
}
// Ao Sen north-shore tile (24,2) centre — walkable, adjacent to water.
const AT_WATER = [24.5, 2.5];
// Hồ Trung Tâm SOUTH shore tile (local 8,10) centre — walkable, adjacent
// to water, but the old spot model offered nothing here (all 7 Z22 spots
// sit on the north shore, ly 28–31).
const Z22_SOUTH_SHORE = [40.5, 34.5];
// ── nearWater + the spot-clustering finding ────────────────────────────────
(0, node_test_1.test)('phone-batch: nearWater is true on any shore, false away from water', () => {
    strict_1.default.equal((0, world_js_1.nearWater)(AT_WATER[0], AT_WATER[1], 1.5), true);
    strict_1.default.equal((0, world_js_1.nearWater)(Z22_SOUTH_SHORE[0], Z22_SOUTH_SHORE[1], 1.5), true);
    strict_1.default.equal((0, world_js_1.nearWater)(0, 0, 1.5), false);
    strict_1.default.equal((0, world_js_1.nearWater)(4.5, 4.5, 1.5), false, 'plot 0 is not near water');
});
(0, node_test_1.test)('phone-batch: WHY only one fishing position worked — all spots cluster on the north shore', () => {
    // The old gate (nearestFishingSpot ≤1.5) finds nothing at the Z22 south
    // shore, although the player is touching the water there. The generator
    // takes the first 7 shore tiles in top-to-bottom scan order, so every
    // spot lands in the northern band (Z01 ly 2–5, Z22 ly 28–31).
    strict_1.default.equal((0, world_js_1.nearestFishingSpot)(Z22_SOUTH_SHORE[0], Z22_SOUTH_SHORE[1], 1.5), null);
    strict_1.default.notEqual((0, world_js_1.nearestFishingSpot)(AT_WATER[0], AT_WATER[1], 1.5), null);
});
(0, node_test_1.test)('phone-batch: farm plot centres come from the shared table', () => {
    strict_1.default.equal(world_js_1.FARM_PLOT_TILES.length, 8);
    strict_1.default.deepEqual((0, world_js_1.farmPlotCentre)(0), { x: 4.5, y: 4.5 });
    strict_1.default.deepEqual((0, world_js_1.farmPlotCentre)(7), { x: 10.5, y: 7.5 });
    strict_1.default.equal((0, world_js_1.farmPlotCentre)(8), null);
    strict_1.default.equal((0, world_js_1.farmPlotCentre)(-1), null);
});
// ── Item 2: plot touch gate ────────────────────────────────────────────────
(0, node_test_1.test)('phone-batch: plant refuses from far away, works next to the plot', () => {
    const sim = freshSim();
    setFarmer(sim, 1);
    sim.addItem('hat_rau', 5);
    sim.setPos(0, 0, 'city');
    const far = sim.plant(0, 'rau');
    strict_1.default.equal(far.ok, false);
    strict_1.default.match(far.msg, /gần thửa ruộng/);
    strict_1.default.equal(sim.getState().inv['hat_rau'], 5, 'no seed consumed on refusal');
    sim.setPos(4.5, 4.5, 'city');
    const near = sim.plant(0, 'rau');
    strict_1.default.equal(near.ok, true, near.msg);
});
(0, node_test_1.test)('phone-batch: water refuses from far away, works next to the plot', () => {
    const sim = freshSim();
    setFarmer(sim, 1);
    sim.addItem('hat_rau', 5);
    // Sow next to plot 0, then fetch water at the lake, then water the plot.
    sim.setPos(4.5, 4.5, 'city');
    strict_1.default.equal(sim.plant(0, 'rau').ok, true);
    sim.setPos(AT_WATER[0], AT_WATER[1], 'city');
    strict_1.default.equal(sim.fetchWater().ok, true);
    sim.setPos(0, 0, 'city');
    const far = sim.water(0);
    strict_1.default.equal(far.ok, false);
    strict_1.default.match(far.msg, /gần thửa ruộng/);
    sim.setPos(4.5, 4.5, 'city');
    const near = sim.water(0);
    strict_1.default.equal(near.ok, true, near.msg);
});
(0, node_test_1.test)('phone-batch: harvest refuses from far away, works next to the plot', () => {
    const sim = freshSim();
    setFarmer(sim, 1);
    const S = sim.getState();
    S.farm.plots[0] = { crop: 'rau', prog: 1, water: 50 };
    sim.setPos(0, 0, 'city');
    const far = sim.harvest(0);
    strict_1.default.equal(far.ok, false);
    strict_1.default.match(far.msg, /gần thửa ruộng/);
    sim.setPos(4.5, 4.5, 'city');
    const near = sim.harvest(0);
    strict_1.default.equal(near.ok, true, near.msg);
});
(0, node_test_1.test)('phone-batch: plot gate also applies to other plots, not just plot 0', () => {
    const sim = freshSim();
    setFarmer(sim, 5); // bí needs a higher farmer level than rau
    sim.addItem('hat_bi', 5);
    // Standing at plot 0 does not let you sow plot 7.
    sim.setPos(4.5, 4.5, 'city');
    strict_1.default.equal(sim.plant(7, 'bi').ok, false);
    sim.setPos(10.5, 7.5, 'city');
    strict_1.default.equal(sim.plant(7, 'bi').ok, true);
});
// ── Item 4: any-water gate ─────────────────────────────────────────────────
(0, node_test_1.test)('phone-batch: fetchWater refuses from far away, works at any shore', () => {
    const sim = freshSim();
    sim.setPos(0, 0, 'city');
    const far = sim.fetchWater();
    strict_1.default.equal(far.ok, false);
    strict_1.default.match(far.msg, /gần mặt nước/);
    strict_1.default.equal(sim.getState().farm.water, 0, 'can stays empty on refusal');
    // North shore (old spot area) works…
    sim.setPos(AT_WATER[0], AT_WATER[1], 'city');
    strict_1.default.equal(sim.fetchWater().ok, true);
    // …and so does the Z22 south shore, where the old spot model offered nothing.
    sim.getState().farm.water = 0;
    sim.setPos(Z22_SOUTH_SHORE[0], Z22_SOUTH_SHORE[1], 'city');
    const south = sim.fetchWater();
    strict_1.default.equal(south.ok, true, south.msg);
});
(0, node_test_1.test)('phone-batch: startCast refuses from far away, works at any shore', () => {
    const sim = freshSim();
    sim.addItem('cancau', 1);
    sim.addItem('moi', 5);
    sim.setPos(0, 0, 'city');
    const far = sim.startCast();
    strict_1.default.equal(far.ok, false);
    strict_1.default.match(far.msg, /gần mặt nước/);
    strict_1.default.equal(sim.getState().inv['moi'], 5, 'no bait consumed on refusal');
    sim.setPos(Z22_SOUTH_SHORE[0], Z22_SOUTH_SHORE[1], 'city');
    const near = sim.startCast();
    strict_1.default.equal(near.ok, true, near.msg);
});
(0, node_test_1.test)('phone-batch: startCast keeps its old refusals ahead of the water check', () => {
    const sim = freshSim();
    // No rod at all: the rod message wins, not the water message.
    sim.setPos(0, 0, 'city');
    strict_1.default.equal(sim.startCast().msg, 'Bạn cần cần câu.');
    // Rod + bait but exhausted: the tired message wins.
    sim.addItem('cancau', 1);
    sim.addItem('moi', 5);
    sim.getState().stats.energy = 5;
    strict_1.default.equal(sim.startCast().msg, 'Bạn quá mệt.');
});
