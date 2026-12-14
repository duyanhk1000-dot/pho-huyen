"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Fishing redesign (2026-12-03, user spec; rates revised 2026-12-04) —
// server/shared side.
//
// New fish (cadiec lv2, catram lv4, cahoi lv6), level-first pool
// (pickFishLevel + pickFishInLevel, two rnd() draws: level first, fish
// second), gold-zone 50/50 (pickGoldLevel: 50% own / 50% lv+1, lv7 always
// own), lv8+ clamp to the lv7 rule, and startCast returning the canonical
// jobLv('fisher'). Run: npm test (in packages/shared).
// ============================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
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
function freshSim() {
    const notes = [];
    const sim = new index_js_1.Sim({ now: () => fakeNow });
    sim.setCallbacks({ onNote: (msg, kind) => notes.push({ msg, kind }) });
    sim.newState('Test');
    return { sim, notes };
}
function setFisherLv(sim, lv) {
    const S = sim.getState();
    S.jobs.fisher = { lv, xp: 0 };
    S.skills.cauca = { lv, xp: 0 };
}
function topStats(sim) {
    const S = sim.getState();
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
}
/** One full cast at the Ao Sen shore; resets the fisher level afterwards
 * (XP from the catch must not move the level mid-measurement, same trick
 * as the p2 fishHour harness). Returns the caught fish id (null on miss). */
function oneCast(sim, lv, hit, gold) {
    topStats(sim);
    const st = sim.startCast();
    strict_1.default.equal(st.ok, true, st.msg);
    fakeNow += 5500;
    const r = sim.finishCast(st.id, hit, gold);
    strict_1.default.equal(r.ok, true, r.msg);
    setFisherLv(sim, lv);
    return r.fish;
}
/** N hit-casts at a fixed level; returns the fish histogram. */
function castHistogram(sim, lv, n, gold) {
    const fish = {};
    for (let i = 0; i < n; i++) {
        const f = oneCast(sim, lv, true, gold);
        strict_1.default.ok(f, 'hit cast must catch a fish');
        fish[f] = (fish[f] || 0) + 1;
    }
    return fish;
}
function share(hist, id) {
    const tot = Object.values(hist).reduce((s, v) => s + v, 0);
    return (hist[id] || 0) / tot;
}
// ── 1. New fish data ────────────────────────────────────────────────────────
(0, node_test_1.test)('fishing-redesign: new fish exist with the approved level/price/weight', () => {
    const byId = new Map(index_js_1.FISHES.map((f) => [f.id, f]));
    strict_1.default.deepEqual(byId.get('cadiec'), { id: 'cadiec', lvl: 2, w: 40 });
    strict_1.default.deepEqual(byId.get('catram'), { id: 'catram', lvl: 4, w: 20 });
    strict_1.default.deepEqual(byId.get('cahoi'), { id: 'cahoi', lvl: 6, w: 10 });
    strict_1.default.equal(index_js_1.FISHES.length, 8);
    strict_1.default.equal(index_js_1.ITEMS.cadiec.p, 7000);
    strict_1.default.equal(index_js_1.ITEMS.catram.p, 10500);
    strict_1.default.equal(index_js_1.ITEMS.cahoi.p, 16500);
    strict_1.default.equal(index_js_1.ITEMS.cadiec.n, 'Cá diếc');
    strict_1.default.equal(index_js_1.ITEMS.catram.n, 'Cá trắm');
    strict_1.default.equal(index_js_1.ITEMS.cahoi.n, 'Cá hồi');
    // Unlock map: every fish level shows in the fisher job card.
    strict_1.default.equal(index_js_1.JOBS.fisher.unlock[2], 'Cá diếc');
    strict_1.default.equal(index_js_1.JOBS.fisher.unlock[4], 'Cá trắm');
    strict_1.default.equal(index_js_1.JOBS.fisher.unlock[6], 'Cá hồi');
    // Market tabs: the 3 new fish are in BOTH nauan and cauca (a tab is a view).
    for (const id of ['cadiec', 'catram', 'cahoi']) {
        strict_1.default.ok(index_js_1.MK_PROF.nauan.includes(id), id + ' missing from nauan tab');
        strict_1.default.ok(index_js_1.MK_PROF.cauca.includes(id), id + ' missing from cauca tab');
    }
    // Sell-only: no cooking recipe uses them (recipes.ts untouched).
    // (Asserted structurally: FISHES ids other than caro/cachep/caloc are
    // not recipe inputs — see the recipes test in p2; here just the prices.)
});
(0, node_test_1.test)('fishing-redesign: petCheapestFish picks the new fish up automatically', () => {
    const { sim } = freshSim();
    sim.addItem('catram', 1);
    sim.addItem('cahoi', 1);
    // Cheapest by price among the bag: catram 10.5k < cahoi 16.5k.
    strict_1.default.equal(sim.petCheapestFish(), 'catram');
    sim.addItem('cadiec', 1);
    strict_1.default.equal(sim.petCheapestFish(), 'cadiec');
});
// ── 2. Level-pick helper: deterministic boundaries ──────────────────────────
(0, node_test_1.test)('fishing-redesign: pickFishLevel boundaries (edges + mid levels + clamp)', () => {
    const at = (v) => () => v;
    // lv1: own 95%, lv2 5% (no lower levels — the 55% folds into own).
    strict_1.default.equal((0, index_js_1.pickFishLevel)(1, at(0)), 1);
    strict_1.default.equal((0, index_js_1.pickFishLevel)(1, at(0.949)), 1);
    strict_1.default.equal((0, index_js_1.pickFishLevel)(1, at(0.951)), 2);
    strict_1.default.equal((0, index_js_1.pickFishLevel)(1, at(0.999)), 2);
    // lv7: own 45%, lower 55% split by total w (tot 200: lv1 90, lv2 40,
    // lv3 25, lv4 20, lv5 15, lv6 10) — slices [0.45,0.6975) lv1,
    // [0.6975,0.8075) lv2, [0.8075,0.87625) lv3, [0.87625,0.93125) lv4,
    // [0.93125,0.9725) lv5, [0.9725,1) lv6.
    strict_1.default.equal((0, index_js_1.pickFishLevel)(7, at(0)), 7);
    strict_1.default.equal((0, index_js_1.pickFishLevel)(7, at(0.449)), 7);
    strict_1.default.equal((0, index_js_1.pickFishLevel)(7, at(0.5)), 1);
    strict_1.default.equal((0, index_js_1.pickFishLevel)(7, at(0.69)), 1);
    strict_1.default.equal((0, index_js_1.pickFishLevel)(7, at(0.75)), 2);
    strict_1.default.equal((0, index_js_1.pickFishLevel)(7, at(0.8)), 2);
    strict_1.default.equal((0, index_js_1.pickFishLevel)(7, at(0.84)), 3);
    strict_1.default.equal((0, index_js_1.pickFishLevel)(7, at(0.9)), 4);
    strict_1.default.equal((0, index_js_1.pickFishLevel)(7, at(0.95)), 5);
    strict_1.default.equal((0, index_js_1.pickFishLevel)(7, at(0.98)), 6);
    strict_1.default.equal((0, index_js_1.pickFishLevel)(7, at(0.999)), 6);
    // Mid level lv4: own 40%, lv+1 5%, lower 55% split lv1/lv2/lv3 by w
    // 90/40/25 (tot 155) — slices [0.45,0.7694) lv1, [0.7694,0.9113) lv2,
    // [0.9113,1) lv3.
    strict_1.default.equal((0, index_js_1.pickFishLevel)(4, at(0)), 4);
    strict_1.default.equal((0, index_js_1.pickFishLevel)(4, at(0.399)), 4);
    strict_1.default.equal((0, index_js_1.pickFishLevel)(4, at(0.41)), 5);
    strict_1.default.equal((0, index_js_1.pickFishLevel)(4, at(0.449)), 5);
    strict_1.default.equal((0, index_js_1.pickFishLevel)(4, at(0.5)), 1);
    strict_1.default.equal((0, index_js_1.pickFishLevel)(4, at(0.76)), 1);
    strict_1.default.equal((0, index_js_1.pickFishLevel)(4, at(0.8)), 2);
    strict_1.default.equal((0, index_js_1.pickFishLevel)(4, at(0.9)), 2);
    strict_1.default.equal((0, index_js_1.pickFishLevel)(4, at(0.95)), 3);
    strict_1.default.equal((0, index_js_1.pickFishLevel)(4, at(0.999)), 3);
    // Clamp: lv8+ fishes the lv7 rule, lv0 the lv1 rule.
    strict_1.default.equal((0, index_js_1.pickFishLevel)(8, at(0)), 7);
    strict_1.default.equal((0, index_js_1.pickFishLevel)(10, at(0.95)), 5);
    strict_1.default.equal((0, index_js_1.pickFishLevel)(0, at(0.95)), 2);
});
(0, node_test_1.test)('fishing-redesign: pickGoldLevel boundaries (50/50, lv7 always own)', () => {
    const at = (v) => () => v;
    strict_1.default.equal((0, index_js_1.pickGoldLevel)(1, at(0)), 1);
    strict_1.default.equal((0, index_js_1.pickGoldLevel)(1, at(0.499)), 1);
    strict_1.default.equal((0, index_js_1.pickGoldLevel)(1, at(0.5)), 2);
    strict_1.default.equal((0, index_js_1.pickGoldLevel)(1, at(0.999)), 2);
    strict_1.default.equal((0, index_js_1.pickGoldLevel)(4, at(0.25)), 4);
    strict_1.default.equal((0, index_js_1.pickGoldLevel)(4, at(0.75)), 5);
    // lv7 has no +1: always own (cavang).
    strict_1.default.equal((0, index_js_1.pickGoldLevel)(7, at(0)), 7);
    strict_1.default.equal((0, index_js_1.pickGoldLevel)(7, at(0.999)), 7);
    // Clamp: lv8+ → lv7 rule, lv0 → lv1 rule.
    strict_1.default.equal((0, index_js_1.pickGoldLevel)(8, at(0.999)), 7);
    strict_1.default.equal((0, index_js_1.pickGoldLevel)(0, at(0.75)), 2);
});
(0, node_test_1.test)('fishing-redesign: pickFishInLevel weights (lv1 caro:cachep = 2:1)', () => {
    const at = (v) => () => v;
    // lv1 pool tot = 90; boundary at 60/90 = 2/3.
    strict_1.default.equal((0, index_js_1.pickFishInLevel)(1, at(0)).id, 'caro');
    strict_1.default.equal((0, index_js_1.pickFishInLevel)(1, at(0.66)).id, 'caro');
    strict_1.default.equal((0, index_js_1.pickFishInLevel)(1, at(0.67)).id, 'cachep');
    strict_1.default.equal((0, index_js_1.pickFishInLevel)(1, at(0.999)).id, 'cachep');
    // Single-fish levels are deterministic whatever the draw.
    strict_1.default.equal((0, index_js_1.pickFishInLevel)(2, at(0)).id, 'cadiec');
    strict_1.default.equal((0, index_js_1.pickFishInLevel)(2, at(0.999)).id, 'cadiec');
    strict_1.default.equal((0, index_js_1.pickFishInLevel)(6, at(0.5)).id, 'cahoi');
    strict_1.default.equal((0, index_js_1.pickFishInLevel)(7, at(0.5)).id, 'cavang');
});
// ── 3. Pool rates through the real Sim (seeded RNG, statistical) ───────────
(0, node_test_1.test)('fishing-redesign: lv1 pool ≈ 63.3% caro / 31.7% cachep / 5% cadiec', () => {
    seedFsRandom(12345);
    fakeNow = T0;
    try {
        const { sim } = freshSim();
        sim.addItem('cancau', 100);
        sim.addItem('moi', 5000);
        sim.setPos(24.5, 2.5, 'city');
        setFisherLv(sim, 1);
        const hist = castHistogram(sim, 1, 3000);
        strict_1.default.deepEqual(Object.keys(hist).sort(), ['cachep', 'cadiec', 'caro']);
        const caro = share(hist, 'caro');
        const cachep = share(hist, 'cachep');
        const cadiec = share(hist, 'cadiec');
        strict_1.default.ok(caro > 0.6 && caro < 0.67, `caro share ${caro} (design 0.633)`);
        strict_1.default.ok(cachep > 0.28 && cachep < 0.35, `cachep share ${cachep} (design 0.317)`);
        strict_1.default.ok(cadiec > 0.03 && cadiec < 0.08, `cadiec share ${cadiec} (design 0.05)`);
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('fishing-redesign: lv7 pool ≈ 45% cavang + lower 55% by w, all 8 fish', () => {
    seedFsRandom(777);
    fakeNow = T0;
    try {
        const { sim } = freshSim();
        sim.addItem('cancau', 100);
        sim.addItem('moi', 5000);
        sim.setPos(24.5, 2.5, 'city');
        setFisherLv(sim, 7);
        const hist = castHistogram(sim, 7, 3000);
        strict_1.default.deepEqual(Object.keys(hist).sort(), ['cachep', 'cadiec', 'cahoi', 'caloc', 'caro', 'catram', 'catre', 'cavang']);
        // Design: cavang 0.45; lv1 0.2475 (caro 0.165, cachep 0.0825);
        // cadiec 0.11, catre 0.06875, catram 0.055, caloc 0.04125, cahoi 0.0275.
        const checks = [
            ['cavang', 0.45, 0.42, 0.48],
            ['caro', 0.165, 0.14, 0.19],
            ['cachep', 0.0825, 0.065, 0.10],
            ['cadiec', 0.11, 0.09, 0.13],
            ['catre', 0.06875, 0.05, 0.085],
            ['catram', 0.055, 0.04, 0.07],
            ['caloc', 0.04125, 0.03, 0.055],
            ['cahoi', 0.0275, 0.015, 0.04],
        ];
        for (const [id, design, lo, hi] of checks) {
            const s = share(hist, id);
            strict_1.default.ok(s > lo && s < hi, `${id} share ${s} (design ${design})`);
        }
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('fishing-redesign: lv4 pool ≈ 40% own / 5% lv5 / 55% lower by w', () => {
    seedFsRandom(999);
    fakeNow = T0;
    try {
        const { sim } = freshSim();
        sim.addItem('cancau', 100);
        sim.addItem('moi', 5000);
        sim.setPos(24.5, 2.5, 'city');
        setFisherLv(sim, 4);
        const hist = castHistogram(sim, 4, 3000);
        strict_1.default.deepEqual(Object.keys(hist).sort(), ['cachep', 'cadiec', 'caloc', 'caro', 'catram', 'catre']);
        // Design: catram 0.40, caloc 0.05; lower 55% over lv1/lv2/lv3 (w
        // 90/40/25, tot 155): lv1 slice 0.3194 → caro 0.2129, cachep 0.1065;
        // cadiec 0.1419, catre 0.0887.
        const checks = [
            ['catram', 0.4, 0.37, 0.43],
            ['caloc', 0.05, 0.035, 0.065],
            ['caro', 0.2129, 0.19, 0.24],
            ['cachep', 0.1065, 0.09, 0.125],
            ['cadiec', 0.1419, 0.12, 0.165],
            ['catre', 0.0887, 0.07, 0.11],
        ];
        for (const [id, design, lo, hi] of checks) {
            const s = share(hist, id);
            strict_1.default.ok(s > lo && s < hi, `${id} share ${s} (design ${design})`);
        }
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('fishing-redesign: lv8+ clamps to the lv7 rule (all 8 fish, 45% cavang)', () => {
    seedFsRandom(4242);
    fakeNow = T0;
    try {
        const { sim } = freshSim();
        sim.addItem('cancau', 100);
        sim.addItem('moi', 5000);
        sim.setPos(24.5, 2.5, 'city');
        setFisherLv(sim, 10);
        const hist = castHistogram(sim, 10, 1000);
        strict_1.default.deepEqual(Object.keys(hist).sort(), ['cachep', 'cadiec', 'cahoi', 'caloc', 'caro', 'catram', 'catre', 'cavang']);
        const cavang = share(hist, 'cavang');
        strict_1.default.ok(cavang > 0.4 && cavang < 0.5, `cavang share ${cavang} (design 0.45)`);
    }
    finally {
        restoreRandom();
    }
});
// ── 4. Gold ─────────────────────────────────────────────────────────────────
(0, node_test_1.test)('fishing-redesign: gold hit is 50% own level / 50% one level up', () => {
    seedFsRandom(31337);
    fakeNow = T0;
    try {
        const { sim } = freshSim();
        sim.addItem('cancau', 100);
        sim.addItem('moi', 5000);
        sim.setPos(24.5, 2.5, 'city');
        // lv1 gold: ~50% lv2 cadiec, ~50% lv1 (caro 2/3, cachep 1/3 of it).
        setFisherLv(sim, 1);
        const h1 = castHistogram(sim, 1, 1000, true);
        strict_1.default.deepEqual(Object.keys(h1).sort(), ['cachep', 'cadiec', 'caro']);
        strict_1.default.ok(share(h1, 'cadiec') > 0.45 && share(h1, 'cadiec') < 0.55, `lv1 gold cadiec ${share(h1, 'cadiec')} (design 0.50)`);
        strict_1.default.ok(share(h1, 'caro') > 0.28 && share(h1, 'caro') < 0.39, `lv1 gold caro ${share(h1, 'caro')} (design 0.333)`);
        strict_1.default.ok(share(h1, 'cachep') > 0.12 && share(h1, 'cachep') < 0.22, `lv1 gold cachep ${share(h1, 'cachep')} (design 0.167)`);
        // lv2 gold: ~50% cadiec / ~50% catre. lv3 gold: ~50% catre / ~50% catram.
        setFisherLv(sim, 2);
        const h2 = castHistogram(sim, 2, 1000, true);
        strict_1.default.deepEqual(Object.keys(h2).sort(), ['cadiec', 'catre']);
        strict_1.default.ok(share(h2, 'cadiec') > 0.45 && share(h2, 'cadiec') < 0.55, `lv2 gold cadiec ${share(h2, 'cadiec')} (design 0.50)`);
        strict_1.default.ok(share(h2, 'catre') > 0.45 && share(h2, 'catre') < 0.55, `lv2 gold catre ${share(h2, 'catre')} (design 0.50)`);
        setFisherLv(sim, 3);
        const h3 = castHistogram(sim, 3, 1000, true);
        strict_1.default.deepEqual(Object.keys(h3).sort(), ['catram', 'catre']);
        strict_1.default.ok(share(h3, 'catre') > 0.45 && share(h3, 'catre') < 0.55, `lv3 gold catre ${share(h3, 'catre')} (design 0.50)`);
        strict_1.default.ok(share(h3, 'catram') > 0.45 && share(h3, 'catram') < 0.55, `lv3 gold catram ${share(h3, 'catram')} (design 0.50)`);
        // lv6 gold: ~50% cahoi / ~50% cavang. lv7 gold: always cavang.
        setFisherLv(sim, 6);
        const h6 = castHistogram(sim, 6, 1000, true);
        strict_1.default.deepEqual(Object.keys(h6).sort(), ['cahoi', 'cavang']);
        strict_1.default.ok(share(h6, 'cahoi') > 0.45 && share(h6, 'cahoi') < 0.55, `lv6 gold cahoi ${share(h6, 'cahoi')} (design 0.50)`);
        strict_1.default.ok(share(h6, 'cavang') > 0.45 && share(h6, 'cavang') < 0.55, `lv6 gold cavang ${share(h6, 'cavang')} (design 0.50)`);
        setFisherLv(sim, 7);
        strict_1.default.deepEqual(castHistogram(sim, 7, 30, true), { cavang: 30 });
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('fishing-redesign: gold is ignored on a miss; gold=false behaves normally', () => {
    seedFsRandom(555);
    fakeNow = T0;
    try {
        const { sim } = freshSim();
        const S = sim.getState();
        sim.addItem('cancau', 10);
        sim.addItem('moi', 500);
        sim.setPos(24.5, 2.5, 'city');
        setFisherLv(sim, 1);
        // Miss + gold → no fish, only −1 energy.
        topStats(sim);
        const e0 = S.stats.energy;
        const miss = oneCast(sim, 1, false, true);
        strict_1.default.equal(miss, null);
        strict_1.default.equal(S.stats.energy, e0 - 1);
        // Gold=false → normal pool (over 200 casts the lv2 share shows up).
        const hist = castHistogram(sim, 1, 200, false);
        strict_1.default.ok((hist.cadiec || 0) > 0, 'gold=false must still draw the normal pool');
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('fishing-redesign: protocol accepts finishCast with and without gold', () => {
    const def = index_js_1.ACTION_DEFS.finishCast;
    const noGold = (0, index_js_1.cleanArgs)(def, { id: 'c_1', hit: true });
    strict_1.default.equal(noGold.ok, true);
    if (noGold.ok)
        strict_1.default.deepEqual(noGold.args, ['c_1', true, undefined]);
    const withGold = (0, index_js_1.cleanArgs)(def, { id: 'c_1', hit: true, gold: true });
    strict_1.default.equal(withGold.ok, true);
    if (withGold.ok)
        strict_1.default.deepEqual(withGold.args, ['c_1', true, true]);
    const badGold = (0, index_js_1.cleanArgs)(def, { id: 'c_1', hit: true, gold: 'yes' });
    strict_1.default.equal(badGold.ok, false);
    const missing = (0, index_js_1.cleanArgs)(def, { hit: true });
    strict_1.default.equal(missing.ok, false);
});
// ── 5. Unchanged paths: miss / too-fast / rod break ─────────────────────────
(0, node_test_1.test)('fishing-redesign: miss costs 1 energy and catches nothing', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    sim.addItem('cancau', 1);
    sim.addItem('moi', 5);
    sim.setPos(24.5, 2.5, 'city');
    setFisherLv(sim, 1);
    topStats(sim);
    const e0 = S.stats.energy;
    const f = oneCast(sim, 1, false);
    strict_1.default.equal(f, null);
    strict_1.default.equal(S.stats.energy, e0 - 1);
});
(0, node_test_1.test)('fishing-redesign: finishing before 1.8s is still refused', () => {
    const { sim } = freshSim();
    sim.addItem('cancau', 1);
    sim.addItem('moi', 5);
    sim.setPos(24.5, 2.5, 'city');
    fakeNow = T0;
    const st = sim.startCast();
    strict_1.default.equal(st.ok, true);
    fakeNow = T0 + 1000;
    const r = sim.finishCast(st.id, true);
    strict_1.default.equal(r.ok, false);
    strict_1.default.equal(r.msg, 'Câu quá nhanh, cá chưa kịp cắn.');
});
(0, node_test_1.test)('fishing-redesign: rod break still resolves the cast (fish caught, rod gone)', () => {
    const { sim, notes } = freshSim();
    sim.addItem('cancau', 1);
    sim.addItem('moi', 5);
    sim.setPos(24.5, 2.5, 'city');
    setFisherLv(sim, 1);
    topStats(sim);
    fakeNow = T0;
    const st = sim.startCast();
    strict_1.default.equal(st.ok, true);
    fakeNow = T0 + 5500;
    // Force the break draw: rnd() = 0 < 1/200. The level draw (0 → own
    // level) and fish draw (0 → first fish in level) follow from the stub.
    Math.random = () => 0;
    try {
        const r = sim.finishCast(st.id, true);
        strict_1.default.equal(r.ok, true, r.msg);
        strict_1.default.equal(r.fish, 'caro');
    }
    finally {
        restoreRandom();
    }
    strict_1.default.equal(sim.has('cancau', 1), false, 'rod must be gone after the break');
    strict_1.default.ok(notes.some((n) => n.msg.includes('gãy')), 'break note expected');
});
// ── 6. Canonical level: jobLv('fisher') vs skillLv('cauca') ─────────────────
// grantXp('fisher', x) gives x XP to the job but only 0.7x to the cauca
// skill (same xpNeed curve), so the two levels DIVERGE: the job runs ahead.
// The canonical fisher level is jobLv('fisher'); startCast returns it so
// the client's zone/needle/gold and the server pool agree on one number.
(0, node_test_1.test)('fishing-redesign: jobLv runs ahead of skillLv after identical grants', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    S.jobs.fisher = { lv: 1, xp: 0 };
    S.skills.cauca = { lv: 1, xp: 0 };
    for (let i = 0; i < 20; i++)
        sim.grantXp('fisher', 6, 'x:div' + i);
    // Measured 2026-12-03: job lv2 xp7, skill still lv1 xp38.
    strict_1.default.equal(sim.jobLv('fisher'), 2);
    strict_1.default.equal(sim.skillLv('cauca'), 1);
    strict_1.default.deepEqual(S.jobs.fisher, { lv: 2, xp: 7 });
    strict_1.default.deepEqual(S.skills.cauca, { lv: 1, xp: 38 });
    // 100 typical lv1 catches (+5 XP each): job lv3, skill lv2 — a full level apart.
    const sim2 = freshSim().sim;
    const S2 = sim2.getState();
    S2.jobs.fisher = { lv: 1, xp: 0 };
    S2.skills.cauca = { lv: 1, xp: 0 };
    for (let i = 0; i < 100; i++)
        sim2.grantXp('fisher', 5, 'x:c' + i);
    strict_1.default.equal(sim2.jobLv('fisher'), 3);
    strict_1.default.equal(sim2.skillLv('cauca'), 2);
});
(0, node_test_1.test)('fishing-redesign: startCast returns jobLv, not skillLv', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    sim.addItem('cancau', 1);
    sim.addItem('moi', 5);
    sim.setPos(24.5, 2.5, 'city');
    // Deliberately divergent: job 5, skill 1.
    S.jobs.fisher = { lv: 5, xp: 0 };
    S.skills.cauca = { lv: 1, xp: 0 };
    const st = sim.startCast();
    strict_1.default.equal(st.ok, true, st.msg);
    strict_1.default.equal(st.lv, 5);
});
