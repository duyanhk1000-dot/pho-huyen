"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// AFK freeze (user decision 2026-12-03): while the player is away (tab
// hidden, or no gameplay input for ~5 min) ONLY the survival decay
// freezes — hunger/thirst/energy/hygiene/mood/health stop draining and
// faint() cannot fire, so a phone left locked in a pocket no longer
// bleeds 50k per faint. The world keeps running: farm prog advances,
// water drains, rent/day rollover are untouched. Decay resumes the
// moment the player comes back. The away flag is runtime-only (never
// serialized). Run: npm test (in packages/shared).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const world_js_1 = require("../src/world.js");
const T0 = 1700000000000;
let fakeNow = T0;
function freshSim() {
    const notes = [];
    const sim = new index_js_1.Sim({ now: () => fakeNow });
    sim.setCallbacks({ onNote: (msg, kind) => notes.push({ msg, kind }) });
    sim.newState('Test');
    const S = sim.getState();
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
    S.home.type = 'owned';
    S.home.sublet = false; // no rent in afk sims
    return { sim, notes };
}
function setStats80(sim) {
    Object.assign(sim.getState().stats, { energy: 80, hunger: 80, thirst: 80, mood: 80, health: 80, hygiene: 80, stamina: 80 });
}
function atPlot(sim, i) {
    const t = world_js_1.FARM_PLOT_TILES[i];
    sim.setPos(t.x + 0.5, t.y + 0.5, 'city');
}
function atWater(sim) {
    sim.setPos(24.5, 2.5, 'city');
}
function forceSun(sim) {
    const S = sim.getState();
    S.weather = 'sun';
    S.wxNext = S.clock + 100000;
}
// Sow rau on plot 0 and water it to 100 (same shape as farmDry.test.ts).
function sowAndWater(sim) {
    const S = sim.getState();
    sim.addItem('hat_rau', 5);
    S.jobs.farmer = { lv: 1, xp: 0 };
    S.skills.trongtrot = { lv: 1, xp: 0 };
    atPlot(sim, 0);
    strict_1.default.equal(sim.plant(0, 'rau').ok, true);
    atWater(sim);
    strict_1.default.equal(sim.fetchWater().ok, true);
    atPlot(sim, 0);
    strict_1.default.equal(sim.water(0).ok, true);
    strict_1.default.equal(S.farm.plots[0].water, 100);
    return S;
}
function medicalFees(sim) {
    const S = sim.getState();
    return (S.ledger ?? []).filter((e) => e.type === 'medical').reduce((a, e) => a + e.gross, 0);
}
(0, node_test_1.test)('afk: stats do not decay while away', () => {
    const { sim } = freshSim();
    setStats80(sim);
    forceSun(sim);
    strict_1.default.equal(sim.setAway(true).ok, true);
    strict_1.default.equal(sim.away(), true);
    // 6 game-hours of ticking while away.
    for (let i = 0; i < 6; i++)
        sim.tick(60);
    const s = sim.getState().stats;
    strict_1.default.deepEqual({ hunger: s.hunger, thirst: s.thirst, energy: s.energy, hygiene: s.hygiene, mood: s.mood, health: s.health }, { hunger: 80, thirst: 80, energy: 80, hygiene: 80, mood: 80, health: 80 }, 'every survival stat must be frozen while away');
});
(0, node_test_1.test)('afk: farm prog still advances while away (water keeps draining)', () => {
    const { sim } = freshSim();
    setStats80(sim);
    forceSun(sim);
    const S = sowAndWater(sim);
    strict_1.default.equal(sim.setAway(true).ok, true);
    sim.tick(60); // 1 game-hour, water 100
    strict_1.default.ok(S.farm.plots[0].prog > 0.05, 'crop must keep growing while away, prog=' + S.farm.plots[0].prog);
    strict_1.default.ok(S.farm.plots[0].water < 100, 'water must keep draining while away, water=' + S.farm.plots[0].water);
    strict_1.default.equal(sim.getState().stats.hunger, 80, 'stats stay frozen in the same tick');
});
(0, node_test_1.test)('afk: faint does not fire while away, fires again when back', () => {
    const { sim, notes } = freshSim();
    const S = sim.getState();
    forceSun(sim);
    // One tick from health 0.5 with hunger/thirst at 0 would faint.
    Object.assign(S.stats, { hunger: 0, thirst: 0, energy: 10, health: 0.5 });
    strict_1.default.equal(sim.setAway(true).ok, true);
    sim.tick(60);
    strict_1.default.equal(medicalFees(sim), 0, 'no medical fee while away');
    strict_1.default.equal(S.cash, 500000, 'cash untouched while away');
    strict_1.default.equal(S.stats.health, 0.5, 'health frozen while away');
    strict_1.default.equal(notes.some((n) => n.msg.includes('ngất')), false, 'no faint note while away');
    // Back: the very next tick faints (50k fee, stats reset to 55/55/45/50).
    strict_1.default.equal(sim.setAway(false).ok, true);
    strict_1.default.equal(sim.away(), false);
    sim.tick(60);
    strict_1.default.equal(medicalFees(sim), 50000, 'faint charges 50k once back');
    strict_1.default.equal(S.cash, 450000);
    strict_1.default.deepEqual({ hunger: S.stats.hunger, thirst: S.stats.thirst, health: S.stats.health, energy: S.stats.energy }, { hunger: 55, thirst: 55, health: 45, energy: 50 });
    strict_1.default.equal(notes.some((n) => n.msg.includes('ngất')), true, 'faint note fires once back');
});
(0, node_test_1.test)('afk: decay resumes on back', () => {
    const { sim } = freshSim();
    setStats80(sim);
    forceSun(sim);
    strict_1.default.equal(sim.setAway(true).ok, true);
    sim.tick(60);
    strict_1.default.equal(sim.getState().stats.hunger, 80, 'frozen while away');
    strict_1.default.equal(sim.setAway(false).ok, true);
    sim.tick(60);
    const s = sim.getState().stats;
    strict_1.default.ok(s.hunger < 80, 'hunger drains again once back, hunger=' + s.hunger);
    strict_1.default.ok(s.thirst < 80, 'thirst drains again once back');
    strict_1.default.ok(s.energy < 80, 'energy drains again once back');
});
(0, node_test_1.test)('afk: stamina does not move while away', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    S.stats.stamina = 50;
    strict_1.default.equal(sim.setAway(true).ok, true);
    sim.stamina(60, true); // running a full minute while away
    strict_1.default.equal(S.stats.stamina, 50, 'running while away must not drain stamina');
    strict_1.default.equal(sim.setAway(false).ok, true);
    sim.stamina(60, true);
    strict_1.default.equal(S.stats.stamina, 0, 'running while back drains stamina to 0');
});
(0, node_test_1.test)('afk: the away flag is runtime-only, never serialized', () => {
    const { sim } = freshSim();
    strict_1.default.equal(sim.setAway(true).ok, true);
    const parsed = JSON.parse(sim.serialize());
    strict_1.default.equal(parsed.away, undefined, 'no away key in the save JSON');
    strict_1.default.equal(parsed.awayFlag, undefined, 'no awayFlag key in the save JSON');
});
