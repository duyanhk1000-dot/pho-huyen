"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ============================================================================
// Farm dry rule (P-FARMDRY, user decision 2026-12-03): water <30 → half
// growth + one notification per dry episode; water 0 → no growth, crop
// does NOT die; watering resumes growth. Rain still counts as watering
// (2026-11-30 decision): full growth, meter frozen. Run: npm test (in
// packages/shared).
// ============================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const world_js_1 = require("../src/world.js");
const T0 = 1700000000000;
let fakeNow = T0;
const origRandom = Math.random;
function lcg(seed) {
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
    };
}
function seedFsRandom(seed) {
    Math.random = lcg(seed);
}
function restoreRandom() {
    Math.random = origRandom;
}
function resetClock() {
    fakeNow = T0;
}
function freshSim() {
    const notes = [];
    const sim = new index_js_1.Sim({ now: () => fakeNow });
    sim.setCallbacks({ onNote: (msg, kind) => notes.push({ msg, kind }) });
    sim.newState('Test');
    const S = sim.getState();
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
    S.home.type = 'owned';
    S.home.sublet = false; // no rent in farm sims
    return { sim, notes };
}
function setLvFs(sim, job, skill, lv) {
    const S = sim.getState();
    S.jobs[job] = { lv, xp: 0 };
    S.skills[skill] = { lv, xp: 0 };
}
function atPlot(sim, i) {
    const t = world_js_1.FARM_PLOT_TILES[i];
    sim.setPos(t.x + 0.5, t.y + 0.5, 'city');
}
function atWater(sim) {
    sim.setPos(24.5, 2.5, 'city');
}
// Force sun (no rain) for a long stretch so the dry rules are isolated.
function forceSun(sim) {
    const S = sim.getState();
    S.weather = 'sun';
    S.wxNext = S.clock + 100000;
}
function forceRain(sim) {
    const S = sim.getState();
    S.weather = 'rain';
    S.wxNext = S.clock + 100000;
}
// Sow a crop on plot 0 and water it to 100. Returns the state.
function sowAndWater(sim, crop, seed, lv) {
    const S = sim.getState();
    sim.addItem(seed, 5);
    setLvFs(sim, 'farmer', 'trongtrot', lv);
    atPlot(sim, 0);
    strict_1.default.equal(sim.plant(0, crop).ok, true);
    atWater(sim);
    strict_1.default.equal(sim.fetchWater().ok, true);
    atPlot(sim, 0);
    strict_1.default.equal(sim.water(0).ok, true);
    strict_1.default.equal(S.farm.plots[0].water, 100);
    return S;
}
function dryNotes(notes) {
    return notes.filter((n) => n.msg.includes('sắp khô'));
}
(0, node_test_1.test)('farm dry: full speed at water >= 30', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    try {
        const S = sowAndWater(sim, 'rau', 'hat_rau', 1);
        forceSun(sim);
        // 5 game-hours: water 100 → 30, prog 0 → 5/6 at FULL speed.
        sim.tick(5 * 60);
        const p = S.farm.plots[0];
        strict_1.default.ok(Math.abs(p.prog - 5 / 6) < 1e-9, `prog ${p.prog} != 5/6 at full speed`);
        strict_1.default.equal(p.water, 30, `water ${p.water} != 30 after 5h drain`);
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('farm dry: half speed below 30 + notification once per crossing', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim, notes } = freshSim();
    try {
        const S = sowAndWater(sim, 'rau', 'hat_rau', 1);
        forceSun(sim);
        sim.tick(5 * 60); // water 100 → 30, prog 5/6
        strict_1.default.equal(dryNotes(notes).length, 0, 'no notification at exactly 30');
        // 1 more game-hour: water 30 → 16, all of it below 30 → half speed:
        // prog gains 0.5/6, not 1/6.
        sim.tick(60);
        const p = S.farm.plots[0];
        strict_1.default.ok(Math.abs(p.prog - (5 / 6 + 0.5 / 6)) < 1e-9, `prog ${p.prog} != 5.5/6 at half speed`);
        strict_1.default.equal(p.water, 16, `water ${p.water} != 16`);
        const ns = dryNotes(notes);
        strict_1.default.equal(ns.length, 1, `expected exactly 1 dry notification, got ${ns.length}`);
        strict_1.default.equal(ns[0].kind, 'warn');
        strict_1.default.ok(ns[0].msg.includes('thửa 1'), 'notification names the plot');
        strict_1.default.ok(ns[0].msg.includes('một nửa'), 'notification says half speed');
        // 30 more dry minutes: water 16 → 9, prog +0.25/6, NO repeat notification.
        sim.tick(30);
        strict_1.default.equal(dryNotes(notes).length, 1, 'notification must not repeat while still dry');
        strict_1.default.ok(Math.abs(S.farm.plots[0].prog - (5 / 6 + 0.5 / 6 + 0.25 / 6)) < 1e-9, 'half speed continues below 30');
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('farm dry: water 0 freezes prog, crop does NOT die, watering resumes growth', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim, notes } = freshSim();
    try {
        const S = sowAndWater(sim, 'bi', 'hat_bi', 5);
        forceSun(sim);
        // 8 game-hours: 5h full (water 100→30) + 30/14≈2.14h half (30→0) +
        // ~0.86h at 0. prog = (5 + 2.14/2)/24 ≈ 0.2530.
        sim.tick(8 * 60);
        const p = S.farm.plots[0];
        strict_1.default.equal(p.water, 0);
        const frozenProg = p.prog;
        strict_1.default.ok(Math.abs(frozenProg - (5 + (30 / 14) / 2) / 24) < 1e-9, `prog ${frozenProg} != expected half-speed value`);
        strict_1.default.equal(p.crop, 'bi', 'crop must NOT die at water 0');
        strict_1.default.equal(dryNotes(notes).length, 1, 'exactly one dry notification');
        sim.tick(3 * 60); // 3 more hours bone dry
        strict_1.default.equal(S.farm.plots[0].prog, frozenProg, 'prog must freeze at water 0');
        strict_1.default.equal(S.farm.plots[0].crop, 'bi', 'crop still alive after 3 dry hours');
        strict_1.default.equal(dryNotes(notes).length, 1, 'no repeat notification at water 0');
        // Water again: growth resumes immediately (water 100 → full speed).
        atWater(sim);
        strict_1.default.equal(sim.fetchWater().ok, true);
        atPlot(sim, 0);
        strict_1.default.equal(sim.water(0).ok, true);
        strict_1.default.equal(S.farm.plots[0].water, 100);
        const progBefore = S.farm.plots[0].prog;
        sim.tick(60); // 1 game-hour at full speed
        strict_1.default.ok(Math.abs(S.farm.plots[0].prog - (progBefore + 1 / 24)) < 1e-9, 'growth resumes at full speed after watering');
        // No second notification while the plot stays above 30.
        strict_1.default.equal(dryNotes(notes).length, 1, 'no new notification after re-watering');
        // Drain below 30 again: the latch re-arms and notifies a second time.
        sim.tick(6 * 60); // water 86 → 2 (crosses 30 after ~4h)
        strict_1.default.equal(dryNotes(notes).length, 2, 'notification must fire again on the next dry episode');
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('farm dry: notification fires once for a plot loaded already below 30', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim, notes } = freshSim();
    try {
        const S = sim.getState();
        sim.addItem('hat_rau', 5);
        setLvFs(sim, 'farmer', 'trongtrot', 1);
        atPlot(sim, 0);
        strict_1.default.equal(sim.plant(0, 'rau').ok, true);
        // Simulate a pre-change save / mid-dry load: water already 20.
        S.farm.plots[0].water = 20;
        forceSun(sim);
        sim.tick(60);
        strict_1.default.equal(dryNotes(notes).length, 1, 'loaded-below-30 plot notifies once on first tick');
        sim.tick(60);
        strict_1.default.equal(dryNotes(notes).length, 1, 'no repeat while still dry');
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('farm dry: rain unchanged — meter frozen, full growth, no dry spam', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim, notes } = freshSim();
    try {
        const S = sowAndWater(sim, 'bi', 'hat_bi', 5);
        // Drain to 16 in the sun first (notification fires once).
        forceSun(sim);
        sim.tick(6 * 60); // water 100 → 16, prog (5 + 0.5)/24
        strict_1.default.equal(dryNotes(notes).length, 1);
        const progBefore = S.farm.plots[0].prog;
        const waterBefore = S.farm.plots[0].water;
        // Rain for 2 game-hours: meter frozen, FULL growth despite water < 30.
        forceRain(sim);
        sim.tick(2 * 60);
        const p = S.farm.plots[0];
        strict_1.default.equal(p.water, waterBefore, 'water meter must be FROZEN in rain');
        strict_1.default.ok(Math.abs(p.prog - (progBefore + 2 / 24)) < 1e-9, 'crops must keep growing at FULL speed in rain');
        strict_1.default.equal(dryNotes(notes).length, 1, 'no extra notification during rain');
        // Rain at water 0 still grows (2026-11-30 decision: rain counts as
        // watering) — the dry stop applies only to the non-rain branch.
        p.water = 0;
        const progAtZero = p.prog;
        sim.tick(60);
        strict_1.default.ok(S.farm.plots[0].prog > progAtZero, 'rain still grows a water-0 crop');
        strict_1.default.equal(S.farm.plots[0].water, 0, 'meter stays frozen at 0 in rain');
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('farm dry: long single tick integrates across the 30/0 thresholds', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    try {
        const S = sowAndWater(sim, 'rau', 'hat_rau', 1);
        forceSun(sim);
        // One 8h tick: 5h full (100→30) + ~2.14h half (30→0) + ~0.86h stopped.
        // rau: (5 + 2.14/2)/6 = 6.07/6 → ripe (capped at 1).
        sim.tick(8 * 60);
        strict_1.default.equal(S.farm.plots[0].prog, 1, 'rau must ripen in one long tick');
        strict_1.default.equal(S.farm.plots[0].water, 0);
    }
    finally {
        restoreRandom();
    }
    // Same shape on bi (24h): (5 + (30/14)/2)/24 ≈ 0.2530 — matches
    // per-minute ticks (compare with the freeze test above).
    seedFsRandom(1001);
    resetClock();
    const { sim: sim2 } = freshSim();
    try {
        const S = sim2.getState();
        sim2.addItem('hat_bi', 5);
        setLvFs(sim2, 'farmer', 'trongtrot', 5);
        atPlot(sim2, 0);
        strict_1.default.equal(sim2.plant(0, 'bi').ok, true);
        atWater(sim2);
        strict_1.default.equal(sim2.fetchWater().ok, true);
        atPlot(sim2, 0);
        strict_1.default.equal(sim2.water(0).ok, true);
        forceSun(sim2);
        sim2.tick(8 * 60);
        strict_1.default.ok(Math.abs(S.farm.plots[0].prog - (5 + (30 / 14) / 2) / 24) < 1e-9, `bi prog ${S.farm.plots[0].prog} != integrated value`);
    }
    finally {
        restoreRandom();
    }
});
