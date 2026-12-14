"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ============================================================================
// P2 harness — production systems (farm, fishing, cooking, crafting, jobs,
// shipper, gym). Drives the real Sim class and proves, against the HTML game
// (loaded in a vm with the same seeded RNG + the same fake clock), that P2
// logic is identical where a number is locked — and that the income bands
// hold (lv1 0.6–1.5M/h, top-end 2–3.5M/h). Run: npm test (in packages/shared).
//
// Method note: the economy bots replicate the HTML harnesses exactly —
//   grindHour: vh-p1-harness.js (worker 30s / waiter 50s / cashier 40s,
//     perfect play, rest/sleep energy management, food imputed at base price)
//   farmHour:  vh-synca-harness.js (360 steps x tick(10) = 1 real hour,
//     8 plots, water when dry + fetchWater, sell bulk at 0.7, seed cost
//     imputed net of the 30% seed-saving returns)
//   fishHour:  vh-synca-harness.js D7 (5.5s cast pace, 60% hit rate)
// The HTML harnesses' `fresh()` reseeds to 1001 before newState, so the
// per-bot reseeds (424242 / 555002 / 987654321) are dead code there — the
// effective seed is 1001 everywhere. This file mirrors that shape.
// ============================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const fs = __importStar(require("node:fs"));
const vm = __importStar(require("node:vm"));
const index_js_1 = require("../src/index.js");
const jobs_js_1 = require("../src/jobs.js");
const items_js_1 = require("../src/items.js");
const constants_js_1 = require("../src/constants.js");
const world_js_1 = require("../src/world.js");
const HTML_PATH = '/home/hatch/workspace/user/files/virtual-hanoi-3034e973.html';
// ── Seeded RNG (LCG, same as the HTML harnesses) ────────────────────────────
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
// ── HTML game loader (stub DOM + vm, copied from p1.test.ts) ────────────────
// P2 change: the clock is MUTABLE — the sandbox exposes __setNow/__now so
// the harness can advance the fake clock between startShift/finishShift
// (the anti-cheat minimums need real elapsed seconds), exactly like the
// HTML harnesses' __setNow. The FS side gets the same clock via the Sim
// constructor's `now` provider.
function makeText(t) {
    return {
        nodeType: 3, tagName: '#text', __text: String(t), children: [], style: {}, dataset: {},
        toString() { return '[object Text]'; },
    };
}
function makeClassList() {
    const set = new Set();
    const ops = [];
    return {
        add(c) { set.add(c); ops.push(['add', c]); },
        remove(c) { set.delete(c); ops.push(['remove', c]); },
        toggle(c, f) { if (f === undefined)
            f = !set.has(c); if (f)
            set.add(c);
        else
            set.delete(c); ops.push(['toggle', c, f]); return f; },
        contains(c) { return set.has(c); },
        __ops: ops, __set: set,
    };
}
function makeEl(tag) {
    const el = {
        nodeType: 1,
        tagName: (tag || 'DIV').toUpperCase(), style: {}, dataset: {}, children: [],
        classList: makeClassList(),
        textContent: '', className: '', innerHTML: '', value: '', scrollTop: 0,
        offsetWidth: 100, offsetHeight: 100, __replaceCount: 0, __listeners: {},
        get firstChild() { return el.children[0] || null; },
        appendChild(c) { el.children.push(c); return c; },
        append(...cs) { for (const c of cs) {
            if (c == null || c === false)
                continue;
            el.children.push(c && c.nodeType ? c : makeText(c));
        } return el; },
        replaceChildren(...cs) { el.__replaceCount++; el.children = []; for (const c of cs) {
            if (c == null || c === false)
                continue;
            el.children.push(c && c.nodeType ? c : makeText(c));
        } },
        remove() { },
        addEventListener(ev, fn) { (el.__listeners[ev] = el.__listeners[ev] || []).push(fn); },
        removeEventListener() { },
        setAttribute() { }, getAttribute() { return null; },
        querySelector() { return makeEl(); }, querySelectorAll() { return []; },
        getContext() {
            return new Proxy({}, {
                get: (_t, k) => {
                    if (k === 'canvas')
                        return el;
                    if (k === 'getImageData')
                        return (_x, _y, w, h) => ({ data: new Uint8Array(w * h * 4), width: w, height: h });
                    if (k === 'createImageData')
                        return (w, h) => ({ data: new Uint8Array(w * h * 4), width: w, height: h });
                    if (k === 'measureText')
                        return () => ({ width: 10 });
                    if (k === 'createLinearGradient' || k === 'createRadialGradient')
                        return () => ({ addColorStop() { } });
                    if (k === 'createPattern')
                        return () => ({});
                    return (() => { });
                },
                set: () => true,
            });
        },
        focus() { }, blur() { },
        click() { const f = (el.__listeners.click || [])[0]; if (f)
            f({ target: el, preventDefault() { }, stopPropagation() { } }); },
        getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 100 }; },
        toString() { return '[object HTMLDivElement]'; },
    };
    return el;
}
function loadHtmlGame(htmlPath) {
    const html = fs.readFileSync(htmlPath, 'utf8');
    const m = html.match(/<script>([\s\S]*)<\/script>/);
    if (!m)
        throw new Error('NO SCRIPT BLOCK in ' + htmlPath);
    let vNow = 1700000000000;
    let seed = 123456789;
    // NB: srnd MUST close over the outer `seed` (like the HTML harnesses) so
    // __reseed actually resets the sequence.
    const srnd = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
    };
    const timers = [];
    let timerSeq = 0;
    const listeners = {};
    const seededMath = {};
    for (const k of Object.getOwnPropertyNames(Math))
        seededMath[k] = Math[k];
    seededMath.random = srnd;
    const registry = new Map();
    function regEl(key) { if (!registry.has(key))
        registry.set(key, makeEl('div')); return registry.get(key); }
    const body = makeEl('body');
    const head = makeEl('head');
    const ls = new Map();
    const sandbox = {
        console, Math: seededMath, JSON, Object, Array, String, Number, Boolean, RegExp, Error, Map, Set, Promise,
        Date: { now: () => vNow, parse: Date.parse, UTC: Date.UTC },
        performance: { now: () => vNow },
        setTimeout: (fn, ms) => { const t = { id: ++timerSeq, fn, due: vNow + (ms || 0), ms: ms || 0, repeat: false }; timers.push(t); return t.id; },
        clearTimeout: (id) => { const i = timers.findIndex(t => t.id === id); if (i >= 0)
            timers.splice(i, 1); },
        setInterval: (fn, ms) => { const t = { id: ++timerSeq, fn, due: vNow + (ms || 0), ms: ms || 0, repeat: true }; timers.push(t); return t.id; },
        clearInterval: (id) => { const i = timers.findIndex(t => t.id === id); if (i >= 0)
            timers.splice(i, 1); },
        requestAnimationFrame: () => 0,
        addEventListener: (ev, fn) => { (listeners[ev] = listeners[ev] || []).push(fn); },
        removeEventListener: () => { },
        localStorage: {
            getItem: (k) => (ls.has(k) ? ls.get(k) : null),
            setItem: (k, v) => { ls.set(k, String(v)); },
            removeItem: (k) => { ls.delete(k); },
        },
        navigator: { userAgent: 'node-harness' },
        innerWidth: 390, innerHeight: 844, devicePixelRatio: 2,
        location: { href: '', search: '' },
        AudioContext: undefined,
    };
    sandbox.window = sandbox;
    sandbox.self = sandbox;
    sandbox.globalThis = sandbox;
    sandbox.document = {
        createElement: (t) => makeEl(t),
        createTextNode: (t) => makeText(t),
        querySelector: (s) => regEl(String(s)),
        querySelectorAll: () => [],
        getElementById: (id) => regEl('#' + id),
        body, head,
        addEventListener: (ev, fn) => { (listeners['doc:' + ev] = listeners['doc:' + ev] || []).push(fn); },
        hidden: false, title: '',
    };
    sandbox.__reseed = (s) => { seed = s >>> 0; };
    sandbox.__setNow = (ms) => { vNow = ms; };
    sandbox.__now = () => vNow;
    vm.createContext(sandbox);
    vm.runInContext(m[1], sandbox, { filename: 'virtual-hanoi.js' });
    // P4 landed: the FS mkHour/eventDaily are real now, so the HTML versions
    // run un-stubbed too — both sides draw the same RNG in the same order and
    // the streams stay aligned (market/auction identity is verified in P4).
    return sandbox;
}
// Run driver code INSIDE the vm (same global lexical scope as SRV/WORLD).
// Wrapped in a block so the driver's `const S = SRV.S()` shadows the HTML's
// own top-level `S` instead of colliding with it.
function runHtml(ctx, code) {
    return vm.runInContext('{\n' + code + '\n;__out;\n}', ctx, { filename: 'driver.js' });
}
// ── Projection: the P1 slice + the P2 systems ───────────────────────────────
// Excludes RNG-only keys (uid strings, savedAt) and P4 systems (market
// listings, biz candidates). Order/contract ids are uid() strings — stripped
// (the content is what must match). Farm prog/water are floats — rounded to
// 6dp so float noise cannot fail the comparison.
const PROJ_FN = `
// Drop {lv:1,xp:0} job/skill entries: lvObj() creates them lazily on READ,
// and the HTML's genOrders reads jobLv('shipper') at newState. They mean
// "never played" on both sides.
function __stripEmpty(o) {
  const out = {};
  for (const k in o) { if (!(o[k].lv === 1 && o[k].xp === 0)) out[k] = o[k]; }
  return out;
}
function __r6(v) { return Math.round(v * 1e6) / 1e6; }
// House numbers are display-only and re-randomised on every HTML page load
// (ri(2,98) at WORLD.build); the FS uses a fixed-seed mulberry instead.
// Normalise them out of the name comparison — the rest of the name must match.
function __houseName(n) { return n.replace(/Nhà số \\d+ /, 'Nhà số # '); }
function __proj(S) {
  return {
    cash: S.cash, bank: S.bank, till: S.till, ver: S.ver,
    clock: S.clock, day: SRV.day(),
    stats: JSON.parse(JSON.stringify(S.stats)),
    skills: __stripEmpty(JSON.parse(JSON.stringify(S.skills))),
    jobs: __stripEmpty(JSON.parse(JSON.stringify(S.jobs))),
    charXp: S.charXp,
    qi: S.qi.map(q => ({ id: q.id, key: q.key, state: q.state, p: q.p, daily: !!q.daily })),
    cnt: JSON.parse(JSON.stringify(S.cnt)),
    econ: JSON.parse(JSON.stringify(S.econ)),
    inv: JSON.parse(JSON.stringify(S.inv)),
    demand: JSON.parse(JSON.stringify(S.demand)),
    ledger: S.ledger.map(e => ({ t: e.t, from: e.from, to: e.to, gross: e.gross, tax: e.tax, net: e.net, type: e.type, ref: e.ref, idem: e.idem })),
    farm: { water: S.farm.water, plots: S.farm.plots.map(p => ({ crop: p.crop, prog: __r6(p.prog), water: __r6(p.water) })) },
    ship: { active: !!S.ship.active, orders: S.ship.orders.map(o => ({ from: o.from, to: o.to, fromName: __houseName(o.fromName), toName: __houseName(o.toName), dist: o.dist, fee: o.fee, tip: o.tip, rush: o.rush, limit: o.limit, state: o.state, expires: o.expires, t0: o.t0 })) },
    postings: S.postings.map(p => ({ employer: p.employer, job: p.job, wage: p.wage, shifts: p.shifts, minLv: p.minLv })),
    contracts: S.contracts.map(c => ({ employer: c.employer, job: c.job, wage: c.wage, left: c.left, total: c.total, status: c.status, day: c.day })),
    session: S.session ? { kind: S.session.kind, day: S.session.day } : null,
    pos: { x: SRV.pos.x, y: SRV.pos.y, scene: SRV.pos.scene }, // LIVE pos (HTML SRV.pos; S.pos is only the saved snapshot)
    weather: S.weather, flood: S.flood,
  };
}
`;
function stripEmpty(o) {
    const out = {};
    for (const k in o) {
        if (!(o[k].lv === 1 && o[k].xp === 0))
            out[k] = o[k];
    }
    return out;
}
const r6 = (v) => Math.round(v * 1e6) / 1e6;
const houseName = (n) => n.replace(/Nhà số \d+ /, 'Nhà số # ');
function fsProj(sim) {
    const S = sim.getState();
    return {
        cash: S.cash, bank: S.bank, till: S.till, ver: S.ver,
        clock: S.clock, day: sim.day(),
        stats: JSON.parse(JSON.stringify(S.stats)),
        skills: stripEmpty(JSON.parse(JSON.stringify(S.skills))),
        jobs: stripEmpty(JSON.parse(JSON.stringify(S.jobs))),
        charXp: S.charXp,
        qi: S.qi.map(q => ({ id: q.id, key: q.key, state: q.state, p: q.p, daily: !!q.daily })),
        cnt: JSON.parse(JSON.stringify(S.cnt)),
        econ: JSON.parse(JSON.stringify(S.econ)),
        inv: JSON.parse(JSON.stringify(S.inv)),
        demand: JSON.parse(JSON.stringify(S.demand)),
        ledger: S.ledger.map(e => ({ t: e.t, from: e.from, to: e.to, gross: e.gross, tax: e.tax, net: e.net, type: e.type, ref: e.ref, idem: e.idem })),
        farm: { water: S.farm.water, plots: S.farm.plots.map(p => ({ crop: p.crop, prog: r6(p.prog), water: r6(p.water) })) },
        ship: { active: !!S.ship.active, orders: S.ship.orders.map(o => ({ from: o.from, to: o.to, fromName: houseName(o.fromName), toName: houseName(o.toName), dist: o.dist, fee: o.fee, tip: o.tip, rush: o.rush, limit: o.limit, state: o.state, expires: o.expires, t0: o.t0 })) },
        postings: S.postings.map(p => ({ employer: p.employer, job: p.job, wage: p.wage, shifts: p.shifts, minLv: p.minLv })),
        contracts: S.contracts.map(c => ({ employer: c.employer, job: c.job, wage: c.wage, left: c.left, total: c.total, status: c.status, day: c.day })),
        session: S.session ? { kind: S.session.kind, day: S.session.day } : null,
        pos: { ...sim.getPos() }, // LIVE pos (HTML SRV.pos; S.pos is only the saved snapshot)
        weather: S.weather, flood: S.flood,
    };
}
// ── Helpers ─────────────────────────────────────────────────────────────────
// Fake wall clock shared by the FS sim and the HTML vm (both read it).
const T0 = 1700000000000;
let fakeNow = T0;
function resetClock() { fakeNow = T0; }
function freshSim(name = 'Test') {
    const notes = [];
    const sim = new index_js_1.Sim({ now: () => fakeNow });
    sim.setCallbacks({ onNote: (msg, kind) => notes.push({ msg, kind }) });
    sim.newState(name);
    const S = sim.getState();
    fullStatsFs(S);
    S.home.type = 'owned';
    S.home.sublet = false; // no rent in economy sims
    return { sim, notes };
}
function fullStatsFs(S) {
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
}
function setLvFs(sim, job, skill, lv) {
    const S = sim.getState();
    if (job)
        S.jobs[job] = { lv, xp: 0 };
    if (skill)
        S.skills[skill] = { lv, xp: 0 };
}
// Phone-test batch (2026-12-02): plot/water actions now require standing
// next to the plot / water (server touch rule). The harness teleports the
// sim like the shipper tests do (setPos is harness-only); the HTML twin
// drivers get the identical teleports so the identity `pos` still matches.
// AT_WATER is the Ao Sen north-shore tile (24,2) centre — walkable and
// adjacent to water, so nearWater(24.5, 2.5, 1.5) is true.
const AT_WATER = [24.5, 2.5];
function atPlot(sim, i) {
    const t = world_js_1.FARM_PLOT_TILES[i];
    sim.setPos(t.x + 0.5, t.y + 0.5, 'city');
}
function atWater(sim) {
    sim.setPos(AT_WATER[0], AT_WATER[1], 'city');
}
function assertReconciles(sim) {
    const r = sim.reconcile();
    for (const k of Object.keys(r))
        strict_1.default.equal(r[k].ok, true, `reconcile ${k}: ledger ${r[k].ledger} != balance ${r[k].balance}`);
}
// Identity comparison helper: run the same driver on both sides and compare
// projections (JSON round-trip for both realms' objects — drops undefined
// keys like an untaken order's t0 on both sides).
function assertIdentity(fsP, htmlP) {
    const fsN = JSON.parse(JSON.stringify(fsP));
    const htmlN = JSON.parse(JSON.stringify(htmlP));
    // Fishing tuning C10 (user order 2026-12-04): fish ref prices were cut
    // ~60% (caro 6000→3000 … cavang 62000→21000; bait 800→500), a deliberate
    // divergence from the HTML. Normalize fish-sale proceeds out of the
    // identity comparison: drop fish ledger entries and re-base cash + the
    // matching econ totals by their net on each side. (FS-side fish economics
    // are asserted in fishing-redesign.test.ts + the fish-hour tests.)
    const FISH = new Set(['caro', 'cachep', 'cadiec', 'catre', 'catram', 'caloc', 'cahoi', 'cavang']);
    for (const n of [fsN, htmlN]) {
        const byType = {};
        let fishCash = 0;
        n.ledger = (n.ledger || []).filter((e) => {
            if (!FISH.has(e.ref))
                return true;
            if (e.to === 'cash')
                fishCash += e.net || 0;
            if (e.type)
                byType[e.type] = (byType[e.type] || 0) + (e.net || 0);
            return false;
        });
        n.cash -= fishCash;
        for (const [t, v] of Object.entries(byType)) {
            if (n.econ?.src && typeof n.econ.src[t] === 'number')
                n.econ.src[t] -= v;
            if (n.econ?.snk && typeof n.econ.snk[t] === 'number')
                n.econ.snk[t] -= v;
        }
    }
    // Deliberate divergence (user order 2026-12-04 21:15): the FS weather
    // follows the user's per-season rain rates (summer 20%, autumn 15%,
    // spring 30%, rainy season 60%) while the HTML keeps its Markov chain
    // (~18% rain in every season). The weather value, the flood level it
    // produced, and the firework flag are FS-only (weather/flood are asserted
    // FS-side in ambient.test.ts + season-flood.test.ts); normalize them out
    // of the identity comparison, plus the 3-day flood streak counters
    // (flags.rainStreak / flags.rainMin — the HTML has no 3-day flood rule).
    fsN.weather = htmlN.weather = 'sun';
    fsN.flood = htmlN.flood = 0;
    if (fsN.flags) {
        delete fsN.flags.fw;
        delete fsN.flags.rainStreak;
        delete fsN.flags.rainMin;
    }
    if (htmlN.flags) {
        delete htmlN.flags.fw;
        delete htmlN.flags.rainStreak;
        delete htmlN.flags.rainMin;
    }
    strict_1.default.deepEqual(fsN, htmlN);
}
// ── 1. genOrders identity (real WORLD.build in the vm) ──────────────────────
(0, node_test_1.test)('identity: genOrders at newState matches the HTML exactly', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + `
      WORLD.build();
      __reseed(1001); __setNow(${T0});
      SRV.newState('Test');
      const S = SRV.S();
      Object.assign(S.stats, {energy:100, hunger:100, thirst:100, mood:100, health:100, hygiene:100, stamina:100});
      S.home.type = 'owned'; S.home.sublet = false;
      __out = __proj(S);
    `);
        assertIdentity(fsP, htmlP);
        // Sanity: 4 available orders, all dist in [14, 60] at shipper lv1.
        const S = sim.getState();
        strict_1.default.equal(S.ship.orders.length, 4);
        for (const o of S.ship.orders) {
            strict_1.default.equal(o.state, 'avail');
            strict_1.default.ok(o.dist >= 14 && o.dist <= 60, `dist ${o.dist} out of [14,60]`);
            strict_1.default.ok(o.fee > 0 && o.limit > 0);
            strict_1.default.equal(o.expires, T0 + 9 * 60000);
        }
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('identity: genPostings at newState matches the HTML exactly', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + `
      WORLD.build();
      __reseed(1001); __setNow(${T0});
      SRV.newState('Test');
      const S = SRV.S();
      Object.assign(S.stats, {energy:100, hunger:100, thirst:100, mood:100, health:100, hygiene:100, stamina:100});
      S.home.type = 'owned'; S.home.sublet = false;
      __out = __proj(S);
    `);
        assertIdentity(fsP, htmlP);
        const S = sim.getState();
        strict_1.default.equal(S.postings.length, 4);
        for (const p of S.postings) {
            strict_1.default.ok(p.wage >= 8000 && p.wage <= 14000 && p.wage % 1000 === 0);
            strict_1.default.equal(p.shifts, 3);
            strict_1.default.ok(p.job === 'waiter' ? p.minLv === 1 : p.minLv >= 1 && p.minLv <= 2);
        }
    }
    finally {
        restoreRandom();
    }
});
// ── 2. Scripted P2 scenario identity ────────────────────────────────────────
// One run through every P2 system, same seed + same fake clock on both sides.
// The scenario reseeds AFTER newState (seedMarket/genCands are P4 — the HTML
// consumes RNG there, the FS stub does not — so the streams are re-aligned
// after newState, whose state is already proven identical above).
(0, node_test_1.test)('identity: scripted P2 scenario (farm/craft/cook/shift/ship/rest/ex) matches HTML', () => {
    // FS side
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(777001);
    const S = sim.getState();
    sim.addItem('hat_rau', 10);
    sim.addItem('hat_bi', 10);
    sim.addItem('go', 10);
    sim.addItem('vai', 10);
    sim.addItem('kim', 10);
    sim.addItem('caro', 10);
    sim.addItem('cachep', 10);
    sim.addItem('rau', 10);
    sim.addItem('dua', 10);
    sim.addItem('cachua', 10);
    sim.addItem('cancau', 3);
    sim.addItem('moi', 10);
    sim.addItem('banhmi', 20);
    sim.addItem('tradac', 20);
    setLvFs(sim, 'farmer', 'trongtrot', 5);
    setLvFs(sim, 'worker', 'congnhan', 1);
    setLvFs(sim, 'nauan', 'nauan', 1);
    setLvFs(sim, 'fisher', 'cauca', 1);
    setLvFs(sim, 'cashier', 'cashier', 1);
    setLvFs(sim, 'shipper', 'giaohang', 1);
    // farm: plant rau + bi, water, grow, harvest (can starts empty — fetch first)
    atPlot(sim, 0);
    strict_1.default.equal(sim.plant(0, 'rau').ok, true);
    atPlot(sim, 1);
    strict_1.default.equal(sim.plant(1, 'bi').ok, true);
    atWater(sim);
    strict_1.default.equal(sim.fetchWater().ok, true);
    atPlot(sim, 0);
    strict_1.default.equal(sim.water(0).ok, true);
    atPlot(sim, 1);
    strict_1.default.equal(sim.water(1).ok, true);
    sim.tick(5 * 60); // 5 game-hours: water 100 → 30 (still full speed)
    // P-FARMDRY (2026-12-03): below water 30 the FS grows at half speed
    // (deliberate user-ordered deviation from HTML), so the identity
    // driver re-waters here to keep both sides in the full-speed zone.
    atPlot(sim, 0);
    strict_1.default.equal(sim.water(0).ok, true);
    atPlot(sim, 1);
    strict_1.default.equal(sim.water(1).ok, true);
    sim.tick(1 * 60); // 1 more game-hour: rau ripe (grow 6), bi not yet
    atPlot(sim, 0);
    const hRau = sim.harvest(0);
    strict_1.default.equal(hRau.ok, true);
    // craft + cook + bait
    strict_1.default.equal(sim.craft('ban').ok, true);
    strict_1.default.equal(sim.cook('comcakho').ok, true);
    strict_1.default.equal(sim.craftBait().ok, true);
    // Fishing is NOT part of this identity scenario any more: the
    // 2026-12-03 redesign (new fish, level-first pool, two draws) breaks
    // HTML identity by design — fishing is covered by
    // fishing-redesign.test.ts instead.
    // shift: cashier, 40s, perfect
    const sh = sim.startShift('cashier');
    strict_1.default.equal(sh.ok, true);
    fakeNow += 40000;
    const fsh = sim.finishShift(sh.inst.id, { correct: 5 });
    strict_1.default.equal(fsh.ok, true);
    // shipper: take first order, walk it, deliver on time
    const order = S.ship.orders[0];
    strict_1.default.equal(sim.takeOrder(order.id).ok, true);
    // teleport to the pickup / drop points via setPos (harness only)
    const a = (0, world_js_1.poiPos)(order.from), b = (0, world_js_1.poiPos)(order.to);
    sim.setPos(a.x, a.y, 'city');
    strict_1.default.equal(sim.pickup().ok, true);
    fakeNow += 30000; // 30s: past minT (dist/(3*2.4) <= 60/7.2 = 8.3s), within limit
    sim.setPos(b.x, b.y, 'city');
    const dl = sim.deliver();
    strict_1.default.equal(dl.ok, true, dl.msg);
    // rest + exercise
    S.stats.energy = 5;
    strict_1.default.equal(sim.rest().ok, true);
    S.stats.energy = 50;
    S.stats.hunger = 50;
    const ex = sim.exerciseStart();
    strict_1.default.equal(ex.ok, true);
    fakeNow += 10000;
    strict_1.default.equal(sim.exerciseFinish(ex.id, 0.8).ok, true);
    assertReconciles(sim);
    const fsP = fsProj(sim);
    // HTML side — same seed, same clock, same script
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + `
      WORLD.build();
      __reseed(1001); __setNow(${T0});
      SRV.newState('Test');
      const S = SRV.S();
      Object.assign(S.stats, {energy:100, hunger:100, thirst:100, mood:100, health:100, hygiene:100, stamina:100});
      S.home.type = 'owned'; S.home.sublet = false;
      __reseed(777001);
      SRV.addItem('hat_rau', 10); SRV.addItem('hat_bi', 10);
      SRV.addItem('go', 10); SRV.addItem('vai', 10); SRV.addItem('kim', 10);
      SRV.addItem('caro', 10); SRV.addItem('cachep', 10);
      SRV.addItem('rau', 10); SRV.addItem('dua', 10); SRV.addItem('cachua', 10);
      SRV.addItem('cancau', 3); SRV.addItem('moi', 10);
      SRV.addItem('banhmi', 20); SRV.addItem('tradac', 20);
      S.jobs.farmer = {lv:5, xp:0}; S.skills.trongtrot = {lv:5, xp:0};
      S.jobs.worker = {lv:1, xp:0}; S.skills.congnhan = {lv:1, xp:0};
      S.skills.nauan = {lv:1, xp:0};
      S.jobs.fisher = {lv:1, xp:0}; S.skills.cauca = {lv:1, xp:0};
      S.jobs.cashier = {lv:1, xp:0}; S.skills.cashier = {lv:1, xp:0};
      S.jobs.shipper = {lv:1, xp:0}; S.skills.giaohang = {lv:1, xp:0};
      SRV.setPos(4.5, 4.5, 'city');
      const r1 = SRV.plant(0, 'rau'); if (!r1.ok) throw new Error('plant rau: ' + r1.msg);
      SRV.setPos(6.5, 4.5, 'city');
      const r2 = SRV.plant(1, 'bi'); if (!r2.ok) throw new Error('plant bi: ' + r2.msg);
      SRV.setPos(24.5, 2.5, 'city');
      const r0 = SRV.fetchWater(); if (!r0.ok) throw new Error('fetchWater: ' + r0.msg);
      SRV.setPos(4.5, 4.5, 'city');
      const r3 = SRV.water(0); if (!r3.ok) throw new Error('water 0: ' + r3.msg);
      SRV.setPos(6.5, 4.5, 'city');
      const r4 = SRV.water(1); if (!r4.ok) throw new Error('water 1: ' + r4.msg);
      SRV.tick(5 * 60);
      // P-FARMDRY (2026-12-03): mirror of the FS driver — re-water at 5h
      // so both sides stay in the full-speed zone (see FS side comment).
      SRV.setPos(4.5, 4.5, 'city');
      const r5 = SRV.water(0); if (!r5.ok) throw new Error('water 0 again: ' + r5.msg);
      SRV.setPos(6.5, 4.5, 'city');
      const r6 = SRV.water(1); if (!r6.ok) throw new Error('water 1 again: ' + r6.msg);
      SRV.tick(1 * 60);
      SRV.setPos(4.5, 4.5, 'city');
      const hRau = SRV.harvest(0); if (!hRau.ok) throw new Error('harvest: ' + hRau.msg);
      const c1 = SRV.craft('ban'); if (!c1.ok) throw new Error('craft: ' + c1.msg);
      const c2 = SRV.cook('comcakho'); if (!c2.ok) throw new Error('cook: ' + c2.msg);
      const c3 = SRV.craftBait(); if (!c3.ok) throw new Error('bait: ' + c3.msg);
      const sh = SRV.startShift('cashier'); if (!sh.ok) throw new Error('shift: ' + sh.msg);
      __setNow(__now() + 40000);
      const fsh = SRV.finishShift(sh.inst.id, {correct: 5}); if (!fsh.ok) throw new Error('finishShift: ' + fsh.msg);
      const order = S.ship.orders[0];
      const tk = SRV.takeOrder(order.id); if (!tk.ok) throw new Error('takeOrder: ' + tk.msg);
      const a = WORLD.poiPos(order.from), b = WORLD.poiPos(order.to);
      SRV.setPos(a.x, a.y, 'city');
      const pk = SRV.pickup(); if (!pk.ok) throw new Error('pickup: ' + pk.msg);
      __setNow(__now() + 30000);
      SRV.setPos(b.x, b.y, 'city');
      const dl = SRV.deliver(); if (!dl.ok) throw new Error('deliver: ' + dl.msg);
      S.stats.energy = 5;
      const rs = SRV.rest(); if (!rs.ok) throw new Error('rest: ' + rs.msg);
      S.stats.energy = 50; S.stats.hunger = 50;
      const ex = SRV.exerciseStart(); if (!ex.ok) throw new Error('exStart: ' + ex.msg);
      __setNow(__now() + 10000);
      const ef = SRV.exerciseFinish(ex.id, 0.8); if (!ef.ok) throw new Error('exFinish: ' + ef.msg);
      __out = __proj(S);
    `);
        assertIdentity(fsP, htmlP);
    }
    finally {
        restoreRandom();
    }
});
// ── 3. Rain-freeze identity ──────────────────────────────────────────────────
(0, node_test_1.test)('identity: farm rain-freeze (meter frozen, crops grow, watering fills 100)', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(424242);
    const S = sim.getState();
    sim.addItem('hat_rau', 5);
    setLvFs(sim, 'farmer', 'trongtrot', 1);
    atPlot(sim, 0);
    strict_1.default.equal(sim.plant(0, 'rau').ok, true);
    atWater(sim);
    strict_1.default.equal(sim.fetchWater().ok, true);
    atPlot(sim, 0);
    strict_1.default.equal(sim.water(0).ok, true);
    const waterBefore = S.farm.plots[0].water;
    const progBefore = S.farm.plots[0].prog;
    // force rain (same trick as the HTML harnesses: wxNext far ahead)
    S.weather = 'rain';
    S.wxNext = S.clock + 100000;
    sim.tick(60); // 1 game-hour in the rain
    const pRain = S.farm.plots[0];
    strict_1.default.ok(pRain.prog > progBefore, 'crops must keep growing in rain');
    strict_1.default.equal(pRain.water, waterBefore, 'water meter must be FROZEN in rain');
    // manual watering during rain still fills to 100
    pRain.water = 40;
    atPlot(sim, 0);
    strict_1.default.equal(sim.water(0).ok, true);
    strict_1.default.equal(S.farm.plots[0].water, 100);
    // sun again: the meter drains
    S.weather = 'sun';
    S.wxNext = S.clock + 100000;
    sim.tick(60);
    strict_1.default.ok(S.farm.plots[0].water < 100, 'meter must drain when dry');
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + `
      WORLD.build();
      __reseed(1001); __setNow(${T0});
      SRV.newState('Test');
      const S = SRV.S();
      Object.assign(S.stats, {energy:100, hunger:100, thirst:100, mood:100, health:100, hygiene:100, stamina:100});
      S.home.type = 'owned'; S.home.sublet = false;
      __reseed(424242);
      SRV.addItem('hat_rau', 5);
      S.jobs.farmer = {lv:1, xp:0}; S.skills.trongtrot = {lv:1, xp:0};
      SRV.setPos(4.5, 4.5, 'city');
      const p1 = SRV.plant(0, 'rau'); if (!p1.ok) throw new Error('plant: ' + p1.msg);
      SRV.setPos(24.5, 2.5, 'city');
      const f0 = SRV.fetchWater(); if (!f0.ok) throw new Error('fetchWater: ' + f0.msg);
      SRV.setPos(4.5, 4.5, 'city');
      const w1 = SRV.water(0); if (!w1.ok) throw new Error('water: ' + w1.msg);
      const waterBefore = S.farm.plots[0].water, progBefore = S.farm.plots[0].prog;
      S.weather = 'rain'; S.wxNext = S.clock + 100000;
      SRV.tick(60);
      const pRain = S.farm.plots[0];
      if (!(pRain.prog > progBefore)) throw new Error('crops did not grow in rain');
      if (pRain.water !== waterBefore) throw new Error('meter not frozen: ' + pRain.water + ' vs ' + waterBefore);
      pRain.water = 40;
      SRV.setPos(4.5, 4.5, 'city');
      const w2 = SRV.water(0); if (!w2.ok) throw new Error('water in rain: ' + w2.msg);
      if (S.farm.plots[0].water !== 100) throw new Error('watering in rain did not fill 100');
      S.weather = 'sun'; S.wxNext = S.clock + 100000;
      SRV.tick(60);
      if (!(S.farm.plots[0].water < 100)) throw new Error('meter did not drain when dry');
      __out = __proj(S);
    `);
        assertIdentity(fsP, htmlP);
    }
    finally {
        restoreRandom();
    }
});
// ── 4. Income bands — shift grinds (vh-p1-harness grindHour, exact) ────────
// Perfect play, rest/sleep energy management, food from stock imputed at
// base price. Runs on BOTH sides; the results must match exactly (the P4
// stubs above keep the RNG streams aligned through sleeps/day boundaries)
// and the FS net must sit inside the locked bands.
const MAT_SALE = { go: 6300, vai: 7000, kim: 8400 }; // 0.7 x ref, demand=1
function grindHourFs(sim, job, res, cycleSec, lv) {
    const S = sim.getState();
    setLvFs(sim, job, jobs_js_1.JOBS[job].skill, lv);
    fullStatsFs(S);
    sim.addItem('banhmi', 200);
    sim.addItem('tradac', 200);
    const cash0 = S.cash;
    let t = 0, shifts = 0, gross = 0, sleeps = 0, rests = 0, food = 0, drinks = 0, refused = '';
    let dropGo = 0, dropVai = 0, dropKim = 0;
    const T0 = fakeNow;
    while (t < 3600) {
        if (S.stats.hunger < 25 && sim.has('banhmi', 1)) {
            sim.useItem('banhmi');
            food++;
            t += 1;
            fakeNow = T0 + t * 1000;
            continue;
        }
        if (S.stats.thirst < 25 && sim.has('tradac', 1)) {
            sim.useItem('tradac');
            drinks++;
            t += 1;
            fakeNow = T0 + t * 1000;
            continue;
        }
        if (S.stats.energy < 8) {
            const rr = sim.rest();
            if (rr.ok) {
                rests++;
                t += 1;
                fakeNow = T0 + t * 1000;
                continue;
            }
            const sr = sim.sleep();
            if (sr.ok) {
                sleeps++;
                t += 3;
                fakeNow = T0 + t * 1000;
                continue;
            }
            refused = 'energy-blocked: ' + sr.msg;
            break;
        }
        const st = sim.startShift(job);
        if (!st.ok) {
            refused = 'start: ' + st.msg;
            break;
        }
        const invBefore = { go: S.inv.go || 0, vai: S.inv.vai || 0, kim: S.inv.kim || 0 };
        fakeNow = T0 + (t + cycleSec) * 1000;
        t += cycleSec;
        const r = sim.finishShift(st.inst.id, res);
        if (!r.ok) {
            refused = 'finish: ' + r.msg;
            break;
        }
        shifts++;
        gross += (r.pay || 0);
        dropGo += (S.inv.go || 0) - invBefore.go;
        dropVai += (S.inv.vai || 0) - invBefore.vai;
        dropKim += (S.inv.kim || 0) - invBefore.kim;
        setLvFs(sim, job, jobs_js_1.JOBS[job].skill, lv); // freeze level: isolate the rate
    }
    const dropValue = dropGo * MAT_SALE.go + dropVai * MAT_SALE.vai + dropKim * MAT_SALE.kim;
    const foodCost = food * 15000 + drinks * 5000;
    return {
        shifts, grossPay: gross, dropValue, grossPlusDrops: gross + dropValue,
        netCash: (S.cash - cash0) - foodCost, foodEaten: food, drinks,
        sleeps, rests, refused, clockMin: S.clock,
    };
}
// The same bot, as a vm driver string (runs inside the HTML realm).
const GRIND_FN = `
function __grindHour(job, res, cycleSec, lv){
  const S = SRV.S();
  S.jobs[job] = {lv: lv, xp: 0}; S.skills[JOBS[job].skill] = {lv: lv, xp: 0};
  Object.assign(S.stats, {energy:100, hunger:100, thirst:100, mood:100, health:100, hygiene:100, stamina:100});
  SRV.addItem('banhmi', 200); SRV.addItem('tradac', 200);
  const cash0 = S.cash;
  let t = 0, shifts = 0, gross = 0, sleeps = 0, rests = 0, food = 0, drinks = 0, refused = '';
  let dropGo = 0, dropVai = 0, dropKim = 0;
  const T0 = __now();
  while (t < 3600) {
    if (S.stats.hunger < 25 && SRV.has('banhmi', 1)) { SRV.useItem('banhmi'); food++; t += 1; __setNow(T0 + t*1000); continue; }
    if (S.stats.thirst < 25 && SRV.has('tradac', 1)) { SRV.useItem('tradac'); drinks++; t += 1; __setNow(T0 + t*1000); continue; }
    if (S.stats.energy < 8) {
      const rr = SRV.rest();
      if (rr.ok) { rests++; t += 1; __setNow(T0 + t*1000); continue; }
      const sr = SRV.sleep();
      if (sr.ok) { sleeps++; t += 3; __setNow(T0 + t*1000); continue; }
      refused = 'energy-blocked: ' + sr.msg; break;
    }
    const st = SRV.startShift(job);
    if (!st.ok) { refused = 'start: ' + st.msg; break; }
    const invBefore = {go: S.inv.go||0, vai: S.inv.vai||0, kim: S.inv.kim||0};
    __setNow(T0 + (t + cycleSec)*1000); t += cycleSec;
    const r = SRV.finishShift(st.inst.id, res);
    if (!r.ok) { refused = 'finish: ' + r.msg; break; }
    shifts++; gross += (r.pay || 0);
    dropGo += (S.inv.go||0) - invBefore.go; dropVai += (S.inv.vai||0) - invBefore.vai; dropKim += (S.inv.kim||0) - invBefore.kim;
    S.jobs[job] = {lv: lv, xp: 0}; S.skills[JOBS[job].skill] = {lv: lv, xp: 0};
  }
  const dropValue = dropGo*6300 + dropVai*7000 + dropKim*8400;
  const foodCost = food*15000 + drinks*5000;
  return {shifts: shifts, grossPay: gross, dropValue: dropValue, grossPlusDrops: gross + dropValue,
    netCash: (S.cash - cash0) - foodCost, foodEaten: food, drinks: drinks,
    sleeps: sleeps, rests: rests, refused: refused, clockMin: S.clock};
}
`;
function grindBoth(job, res, cycleSec, lv) {
    seedFsRandom(424242);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(1001); // fresh() reseeds to 1001 in the HTML harness — mirror it
    const fsR = grindHourFs(sim, job, res, cycleSec, lv);
    let htmlR;
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        htmlR = runHtml(ctx, PROJ_FN + GRIND_FN + `
      WORLD.build();
      __reseed(424242); __setNow(${T0});
      SRV.newState('Test');
      const S = SRV.S();
      Object.assign(S.stats, {energy:100, hunger:100, thirst:100, mood:100, health:100, hygiene:100, stamina:100});
      S.home.type = 'owned'; S.home.sublet = false;
      __reseed(1001);
      __out = __grindHour('${job}', ${JSON.stringify(res)}, ${cycleSec}, ${lv});
    `);
    }
    finally {
        restoreRandom();
    }
    return { fs: fsR, html: JSON.parse(JSON.stringify(htmlR)) };
}
(0, node_test_1.test)('income band: worker lv1 inside 0.6–1.5M/h', () => {
    const { fs, html } = grindBoth('worker', { correct: 12 }, 30, 1);
    strict_1.default.deepEqual(fs, html);
    strict_1.default.equal(fs.refused, '', 'grind must not refuse: ' + fs.refused);
    strict_1.default.ok(fs.grossPlusDrops >= 600000 && fs.grossPlusDrops <= 1500000, `worker lv1 gross ${fs.grossPlusDrops} (net ${fs.netCash}) outside [0.6M, 1.5M]`);
});
(0, node_test_1.test)('income band: waiter lv1 inside 0.6–1.5M/h', () => {
    const { fs, html } = grindBoth('waiter', { served: 7, tips: 2800 }, 50, 1);
    strict_1.default.deepEqual(fs, html);
    strict_1.default.equal(fs.refused, '', 'grind must not refuse: ' + fs.refused);
    strict_1.default.ok(fs.grossPlusDrops >= 600000 && fs.grossPlusDrops <= 1500000, `waiter lv1 gross ${fs.grossPlusDrops} (net ${fs.netCash}) outside [0.6M, 1.5M]`);
});
(0, node_test_1.test)('income band: cashier lv1 inside 0.6–1.5M/h', () => {
    const { fs, html } = grindBoth('cashier', { correct: 5 }, 40, 1);
    strict_1.default.deepEqual(fs, html);
    strict_1.default.equal(fs.refused, '', 'grind must not refuse: ' + fs.refused);
    strict_1.default.ok(fs.grossPlusDrops >= 600000 && fs.grossPlusDrops <= 1500000, `cashier lv1 gross ${fs.grossPlusDrops} (net ${fs.netCash}) outside [0.6M, 1.5M]`);
});
(0, node_test_1.test)('income band: cashier lv10 inside 2–3.5M/h', () => {
    const { fs, html } = grindBoth('cashier', { correct: 5 }, 40, 10);
    strict_1.default.deepEqual(fs, html);
    strict_1.default.equal(fs.refused, '', 'grind must not refuse: ' + fs.refused);
    strict_1.default.ok(fs.grossPlusDrops >= 2000000 && fs.grossPlusDrops <= 3500000, `cashier lv10 gross ${fs.grossPlusDrops} (net ${fs.netCash}) outside [2M, 3.5M]`);
});
function farmHoursFs(sim, crop, hours) {
    const S = sim.getState();
    const c = jobs_js_1.CROPS[crop];
    setLvFs(sim, 'farmer', 'trongtrot', c.lvl);
    sim.addItem(c.seed, 5000);
    let seedsUsed = 0, seedsReturned = 0, harvested = 0, revenue = 0, waters = 0, fetches = 0;
    const T0 = fakeNow;
    for (let step = 0; step < 360 * hours; step++) {
        fakeNow = T0 + (step + 1) * 10000;
        sim.tick(10); // 10 real sec = 10 game-min
        for (let i = 0; i < 8; i++) {
            setLvFs(sim, 'farmer', 'trongtrot', c.lvl); // freeze levels: isolate the rate
            const p = S.farm.plots[i];
            if (!p.crop) {
                atPlot(sim, i);
                const r = sim.plant(i, crop);
                if (r.ok)
                    seedsUsed++;
                continue;
            }
            if (p.prog >= 1) {
                const before = S.inv[crop] || 0, seedsBefore = S.inv[c.seed] || 0;
                atPlot(sim, i);
                const r = sim.harvest(i);
                if (r.ok) {
                    harvested += (S.inv[crop] || 0) - before;
                    seedsReturned += (S.inv[c.seed] || 0) - seedsBefore;
                }
                continue;
            }
            if (p.water <= 0 && S.weather !== 'rain') {
                if ((S.farm.water || 0) < 1) {
                    atWater(sim);
                    sim.fetchWater();
                    fetches++;
                }
                atPlot(sim, i);
                const r = sim.water(i);
                if (r.ok)
                    waters++;
            }
        }
        const q = S.inv[crop] || 0;
        if (q > 0) {
            const c0 = S.cash;
            const r = sim.sellNPC(crop, q, .7);
            if (r.ok)
                revenue += S.cash - c0;
        }
        fullStatsFs(S);
    }
    const seedCostGross = seedsUsed * items_js_1.ITEMS[c.seed].p;
    const seedCostNet = (seedsUsed - seedsReturned) * items_js_1.ITEMS[c.seed].p;
    return {
        crop, seedsUsed, seedsReturned, harvested, revenue, seedCostGross, seedCostNet,
        netPerHourTrue: (revenue - seedCostNet) / hours, waters, fetches,
        demandEnd: Math.round((S.demand[crop] || 1) * 100) / 100,
    };
}
const FARM_FN = `
function __farmHours(crop, hours){
  const S = SRV.S();
  const c = CROPS[crop];
  S.jobs.farmer = {lv: c.lvl, xp: 0}; S.skills.trongtrot = {lv: c.lvl, xp: 0};
  SRV.addItem(c.seed, 5000);
  let seedsUsed = 0, seedsReturned = 0, harvested = 0, revenue = 0, waters = 0, fetches = 0;
  const T0 = __now();
  for (let step = 0; step < 360 * hours; step++) {
    __setNow(T0 + (step + 1) * 10000);
    SRV.tick(10);
    for (let i = 0; i < 8; i++) {
      S.jobs.farmer = {lv: c.lvl, xp: 0}; S.skills.trongtrot = {lv: c.lvl, xp: 0};
      const p = S.farm.plots[i];
      const __px = [4.5,6.5,8.5,10.5,4.5,6.5,8.5,10.5][i], __py = i < 4 ? 4.5 : 7.5;
      if (!p.crop) { SRV.setPos(__px, __py, 'city'); const r = SRV.plant(i, crop); if (r.ok) seedsUsed++; continue; }
      if (p.prog >= 1) {
        const before = S.inv[crop] || 0, seedsBefore = S.inv[c.seed] || 0;
        SRV.setPos(__px, __py, 'city');
        const r = SRV.harvest(i);
        if (r.ok) { harvested += (S.inv[crop] || 0) - before; seedsReturned += (S.inv[c.seed] || 0) - seedsBefore; }
        continue;
      }
      if (p.water <= 0 && S.weather !== 'rain') {
        if ((S.farm.water||0) < 1) { SRV.setPos(24.5, 2.5, 'city'); SRV.fetchWater(); fetches++; }
        SRV.setPos(__px, __py, 'city');
        const r = SRV.water(i); if (r.ok) waters++;
      }
    }
    const q = S.inv[crop] || 0;
    if (q > 0) { const c0 = S.cash; const r = SRV.sellNPC(crop, q, .7); if (r.ok) revenue += S.cash - c0; }
    Object.assign(S.stats, {energy:100, hunger:100, thirst:100, mood:100, health:100, hygiene:100, stamina:100});
  }
  const seedCostGross = seedsUsed * ITEMS[c.seed].p;
  const seedCostNet = (seedsUsed - seedsReturned) * ITEMS[c.seed].p;
  return {crop: crop, seedsUsed: seedsUsed, seedsReturned: seedsReturned, harvested: harvested,
    revenue: revenue, seedCostGross: seedCostGross, seedCostNet: seedCostNet,
    netPerHourTrue: (revenue - seedCostNet) / hours, waters: waters, fetches: fetches,
    demandEnd: Math.round((S.demand[crop] || 1) * 100) / 100};
}
`;
(0, node_test_1.test)('farm 8h steady state: bí at 95k inside the top-end band', () => {
    seedFsRandom(555000 + 'bi'.length);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(1001);
    const fsR = farmHoursFs(sim, 'bi', 8);
    let htmlR;
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        htmlR = runHtml(ctx, PROJ_FN + FARM_FN + `
      WORLD.build();
      __reseed(555002); __setNow(${T0});
      SRV.newState('Test');
      const S = SRV.S();
      Object.assign(S.stats, {energy:100, hunger:100, thirst:100, mood:100, health:100, hygiene:100, stamina:100});
      S.home.type = 'owned'; S.home.sublet = false;
      __reseed(1001);
      __out = __farmHours('bi', 8);
    `);
    }
    finally {
        restoreRandom();
    }
    const htmlN = JSON.parse(JSON.stringify(htmlR));
    // P-FARMDRY (2026-12-03): the FS deliberately grows slower than HTML
    // when a plot dries below 30 (half speed) — the lazy bot waters only
    // at 0, so FS harvests less than HTML by design. The locked criterion
    // is the income BAND (user 2026-11-30: bands, not vs-before), not
    // parity: FS net/h must stay in [2M, 3.5M] (asserted below) and within
    // 80% of HTML (measured cost of dry farming: FS 2,717,750 vs HTML
    // 3,132,875/h ≈ 87%; harvested 394 vs 437). FS must never beat HTML
    // here — the dry rule can only slow farming, never speed it up.
    strict_1.default.ok(fsR.netPerHourTrue >= 0.8 * htmlN.netPerHourTrue, `farm net/h ${fsR.netPerHourTrue} below 80% of HTML ${htmlN.netPerHourTrue} — dry rule costing more than intended?`);
    strict_1.default.ok(fsR.harvested <= htmlN.harvested, `FS harvested ${fsR.harvested} > HTML ${htmlN.harvested} — dry rule must not make farming FASTER`);
    // Seed saving ~29.5% (max 1/harvest, correct type): returned/used ≈ 0.3.
    const saveRate = fsR.seedsReturned / fsR.seedsUsed;
    strict_1.default.ok(saveRate > 0.2 && saveRate < 0.4, `seed-saving rate ${saveRate} outside [0.2, 0.4]`);
    strict_1.default.ok(fsR.netPerHourTrue >= 2000000 && fsR.netPerHourTrue <= 3500000, `bí 8h net/h ${fsR.netPerHourTrue} outside top-end band [2M, 3.5M] (syncb audit: 2,638,188/h)`);
});
function fishHourFs(sim, useCraft, hits) {
    const S = sim.getState();
    setLvFs(sim, 'fisher', 'cauca', 1);
    fullStatsFs(S);
    sim.addItem('cancau', 10);
    sim.addItem('banhmi', 200);
    sim.addItem('tradac', 200);
    let baitBought = 0, baitCrafted = 0, caroEaten = 0;
    if (useCraft) {
        sim.addItem('moi', 10);
        baitBought = 10;
    }
    else
        sim.addItem('moi', 1000);
    const cash0 = S.cash;
    const rod0 = S.inv['cancau'] || 0;
    let t = 0, casts = 0, hitsN = 0;
    const fish = {};
    let sleeps = 0, rests = 0, food = 0, drinks = 0, refused = '';
    const T0 = fakeNow;
    // Phone-test batch: casts need the player near water (server touch
    // rule) — the harness stands at the Ao Sen shore for the whole hour.
    sim.setPos(24.5, 2.5, 'city');
    while (t < 3600) {
        if (S.stats.hunger < 25 && sim.has('banhmi', 1)) {
            sim.useItem('banhmi');
            food++;
            t += 1;
            fakeNow = T0 + t * 1000;
            continue;
        }
        if (S.stats.thirst < 25 && sim.has('tradac', 1)) {
            sim.useItem('tradac');
            drinks++;
            t += 1;
            fakeNow = T0 + t * 1000;
            continue;
        }
        if (S.stats.energy < 8) {
            const rr = sim.rest();
            if (rr.ok) {
                rests++;
                t += 1;
                fakeNow = T0 + t * 1000;
                continue;
            }
            const sr = sim.sleep();
            if (sr.ok) {
                sleeps++;
                t += 3;
                fakeNow = T0 + t * 1000;
                continue;
            }
            refused = 'energy-blocked: ' + sr.msg;
            break;
        }
        if (!sim.has('cancau', 1)) {
            refused = 'no rod left';
            break;
        }
        if (useCraft && !sim.has('moi', 1)) {
            // Craft is a no-cash FALLBACK, not self-sustaining (synca audit:
            // caro burn 0.5/cast > catch ~0.43/cast) — when out of caro, buy.
            if (sim.has('caro', 1)) {
                const cr = sim.craftBait();
                if (!cr.ok) {
                    refused = 'craftBait: ' + cr.msg;
                    break;
                }
                baitCrafted += 2;
                caroEaten += 1;
            }
            else {
                sim.addItem('moi', 10);
                baitBought += 10;
            }
        }
        const st = sim.startCast();
        if (!st.ok) {
            refused = 'startCast: ' + st.msg;
            break;
        }
        fakeNow = T0 + (t + 5.5) * 1000;
        t += 5.5;
        const hit = hits[casts] ?? false;
        const r = sim.finishCast(st.id, hit);
        if (!r.ok) {
            refused = 'finishCast: ' + r.msg;
            break;
        }
        casts++;
        if (hit && r.fish) {
            hitsN++;
            const f = r.fish;
            fish[f] = (fish[f] || 0) + 1;
        }
        setLvFs(sim, 'fisher', 'cauca', 1);
    }
    let sold = 0;
    for (const k of Object.keys(fish)) {
        while (sim.has(k, 1)) {
            const r = sim.sellNPC(k, 1, 0.7);
            if (!r.ok)
                break;
            sold++;
        }
    }
    const revenue = S.cash - cash0;
    const foodCost = food * 15000 + drinks * 5000;
    const baitCost = useCraft ? baitBought * 500 : (1000 - (S.inv['moi'] || 0)) * 500;
    const rodsLost = rod0 - (S.inv['cancau'] || 0);
    return {
        casts, hits: hitsN, fish, sold, revenue,
        baitBought, baitCrafted, caroEatenForBait: caroEaten,
        baitCost, rodsLost, net: revenue - baitCost - rodsLost * 80000 - foodCost,
        refused,
    };
}
// Fishing redesign (2026-12-03): the FS pool (new fish + level-first
// draws) intentionally diverges from the HTML pool, so the fish-hour
// identity comparison is gone — these tests assert FS-only economics
// (net, no refusals) plus the new lv1 pool composition. The HTML driver
// (old FISH_FN) was deleted with it.
function fishHourOnly(useCraft) {
    const hits = [];
    const hrng = lcg(987654321);
    for (let i = 0; i < 800; i++)
        hits.push(hrng() < 0.6);
    seedFsRandom(987654321);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(1001);
    try {
        return fishHourFs(sim, useCraft, hits);
    }
    finally {
        restoreRandom();
    }
}
/** Lv1 pool composition: only lv1 fish + lv2 cadiec; caro:cachep ≈ 2:1.
 * Rates revised 2026-12-04: own 95% (caro 0.633, cachep 0.317) / lv2 5%. */
function assertLv1Pool(fs) {
    strict_1.default.deepEqual(Object.keys(fs.fish).sort(), ['cachep', 'cadiec', 'caro']);
    const tot = fs.hits;
    const caro = (fs.fish.caro || 0) / tot;
    const cachep = (fs.fish.cachep || 0) / tot;
    const cadiec = (fs.fish.cadiec || 0) / tot;
    strict_1.default.ok(caro > 0.57 && caro < 0.7, `caro share ${caro} (design 0.633)`);
    strict_1.default.ok(cachep > 0.26 && cachep < 0.38, `cachep share ${cachep} (design 0.317)`);
    strict_1.default.ok(cadiec > 0.02 && cadiec < 0.09, `cadiec share ${cadiec} (design 0.05)`);
}
(0, node_test_1.test)('fishing hour: buy-bait path, net positive (FS-only, redesign pool)', () => {
    const fs = fishHourOnly(false);
    strict_1.default.equal(fs.refused, '', 'fish hour must not refuse: ' + fs.refused);
    strict_1.default.ok(fs.casts > 500, `expected >500 casts, got ${fs.casts}`);
    strict_1.default.ok(fs.net > 0, `fishing net ${fs.net} should be positive`);
    assertLv1Pool(fs);
});
(0, node_test_1.test)('fishing hour: craft-bait path (FS-only, redesign pool)', () => {
    const fs = fishHourOnly(true);
    strict_1.default.equal(fs.refused, '', 'fish hour must not refuse: ' + fs.refused);
    strict_1.default.ok(fs.baitCrafted > 0, 'craft-bait path must actually craft bait');
    assertLv1Pool(fs);
});
// ── 7. Seed saving rate ─────────────────────────────────────────────────────
(0, node_test_1.test)('seed saving: ~30% of harvests return 1 seed of the same type', () => {
    seedFsRandom(31337);
    resetClock();
    const { sim } = freshSim();
    const S = sim.getState();
    setLvFs(sim, 'farmer', 'trongtrot', 1);
    sim.addItem('hat_rau', 1000);
    // Phone-test batch: harvest needs the player next to the plot.
    sim.setPos(4.5, 4.5, 'city');
    let harvests = 0, kept = 0;
    for (let n = 0; n < 400; n++) {
        fullStatsFs(S);
        S.farm.plots[0] = { crop: 'rau', prog: 1, water: 50 };
        const seedsBefore = S.inv['hat_rau'] || 0;
        const r = sim.harvest(0);
        strict_1.default.equal(r.ok, true, r.msg);
        harvests++;
        if ((S.inv['hat_rau'] || 0) > seedsBefore)
            kept++;
        // replant cost is not counted here — the seed count is measured directly
        sim.addItem('hat_rau', 1); // keep the seed stock topped up for the loop
    }
    const rate = kept / harvests;
    strict_1.default.ok(rate > 0.2 && rate < 0.4, `seed-saving rate ${rate} outside [0.2, 0.4] (design 0.30)`);
    restoreRandom();
});
// ── 8. Stat-0 gates ─────────────────────────────────────────────────────────
(0, node_test_1.test)('stat-0 gates: energy 0 blocks starting shifts/fishing/craft/cook/gym/farm', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    S.stats.energy = 0;
    strict_1.default.equal(sim.startShift('worker').ok, false);
    strict_1.default.equal(sim.startShift('worker').msg, constants_js_1.STAT0_MSG.energy);
    strict_1.default.equal(sim.startCast().ok, false);
    strict_1.default.equal(sim.cook('comcakho').ok, false);
    strict_1.default.equal(sim.craft('ban').ok, false);
    strict_1.default.equal(sim.exerciseStart().ok, false);
    strict_1.default.equal(sim.plant(0, 'rau').ok, false);
    strict_1.default.equal(sim.water(0).ok, false);
    strict_1.default.equal(sim.harvest(0).ok, false);
    strict_1.default.equal(sim.takeOrder(S.ship.orders[0].id).ok, false);
    strict_1.default.equal(sim.takeOrder(S.ship.orders[0].id).msg, constants_js_1.STAT0_MSG.energy);
});
(0, node_test_1.test)('stat-0 gates: hunger 0 blocks shifts/fishing/craft/cook, farm at half yield', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    S.stats.hunger = 0;
    strict_1.default.equal(sim.startShift('worker').ok, false);
    strict_1.default.equal(sim.startShift('worker').msg, constants_js_1.STAT0_MSG.hunger);
    strict_1.default.equal(sim.startCast().ok, false);
    strict_1.default.equal(sim.cook('comcakho').ok, false);
    strict_1.default.equal(sim.craft('ban').ok, false);
    // farm at half yield: rau yields 3–5, halved to 1–2 (max 1, floor(q/2))
    seedFsRandom(999);
    setLvFs(sim, 'farmer', 'trongtrot', 1);
    sim.addItem('hat_rau', 5);
    S.stats.energy = 100;
    S.farm.plots[0] = { crop: 'rau', prog: 1, water: 50 };
    const before = S.inv['rau'] || 0;
    // Phone-test batch: harvest needs the player next to the plot.
    sim.setPos(4.5, 4.5, 'city');
    const r = sim.harvest(0);
    strict_1.default.equal(r.ok, true, r.msg);
    const q = (S.inv['rau'] || 0) - before;
    strict_1.default.ok(q >= 1 && q <= 2, `half yield should be 1–2, got ${q}`);
    strict_1.default.ok(r.msg.includes('một nửa'), 'harvest msg must note the half yield: ' + r.msg);
    restoreRandom();
});
(0, node_test_1.test)('stat-0 gates: low-stat thresholds (energy<8/6/15/16, hunger<12)', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    // energy 7: shift + takeOrder refuse with the tired message
    S.stats.energy = 7;
    strict_1.default.equal(sim.startShift('worker').msg, 'Bạn quá mệt để làm việc.');
    strict_1.default.equal(sim.takeOrder(S.ship.orders[0].id).msg, 'Bạn quá mệt để giao hàng.');
    // energy 5: cast refuses (needs >=6) — rod + bait in stock so the gate hit is energy
    S.stats.energy = 5;
    sim.addItem('cancau', 1);
    sim.addItem('moi', 5);
    strict_1.default.equal(sim.startCast().msg, 'Bạn quá mệt.');
    // energy 14: gym refuses (needs >=15)
    S.stats.energy = 14;
    strict_1.default.equal(sim.exerciseStart().msg, 'Bạn quá mệt để tập.');
    // energy 15: craft/cook refuse (need >=16)
    S.stats.energy = 15;
    strict_1.default.equal(sim.craft('ban').msg, 'Bạn quá mệt.');
    strict_1.default.equal(sim.cook('comcakho').msg, 'Bạn quá mệt.');
    // hunger 11: gym refuses (needs >=12)
    S.stats.energy = 100;
    S.stats.hunger = 11;
    strict_1.default.equal(sim.exerciseStart().msg, 'Đói quá, ăn gì đã rồi hãy tập.');
    // energy 0 does NOT force sleep: the player can still eat/move/sleep
    S.stats.energy = 0;
    S.stats.hunger = 50;
    sim.addItem('banhmi', 1);
    strict_1.default.equal(sim.useItem('banhmi').ok, true);
    strict_1.default.equal(sim.sleep().ok, true);
    strict_1.default.equal(S.stats.energy, 100);
});
// ── 9. Shipper anti-exploit ─────────────────────────────────────────────────
(0, node_test_1.test)('shipper anti-exploit: too-fast delivery refused, order stays active', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    const S = sim.getState();
    const order = S.ship.orders[0];
    strict_1.default.equal(sim.takeOrder(order.id).ok, true);
    const a = (0, world_js_1.poiPos)(order.from), b = (0, world_js_1.poiPos)(order.to);
    sim.setPos(a.x, a.y, 'city');
    strict_1.default.equal(sim.pickup().ok, true);
    // deliver immediately: el (0s) < minT = dist/(3*2.4) — refused
    sim.setPos(b.x, b.y, 'city');
    const cash0 = S.cash;
    const dl = sim.deliver();
    strict_1.default.equal(dl.ok, false);
    strict_1.default.ok(dl.msg.includes('nhanh bất thường'), 'msg must flag the too-fast delivery: ' + dl.msg);
    strict_1.default.equal(S.cash, cash0, 'no pay on a refused delivery');
    strict_1.default.equal(S.ship.active, order.id, 'order must stay active after refusal');
    strict_1.default.equal(sim.activeOrder().state, 'toDrop');
    restoreRandom();
});
(0, node_test_1.test)('shipper: order timeout fails the order (fake clock + tick)', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    const S = sim.getState();
    const order = S.ship.orders[0];
    strict_1.default.equal(sim.takeOrder(order.id).ok, true);
    // advance past the limit (limit is seconds; tick checks now()-t0 > limit*1000)
    fakeNow += (order.limit + 5) * 1000;
    sim.tick(1);
    strict_1.default.equal(S.ship.active, null, 'timed-out order must clear the active slot');
    strict_1.default.equal(S.ship.orders.find(o => o.id === order.id), undefined, 'timed-out order must be removed');
    // genOrders refills to 4 available orders
    strict_1.default.equal(S.ship.orders.filter(o => o.state === 'avail').length, 4);
    restoreRandom();
});
(0, node_test_1.test)('shipper: available orders expire after 9 minutes and regenerate', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    const S = sim.getState();
    const firstIds = S.ship.orders.map(o => o.id);
    fakeNow += 9 * 60000 + 1000;
    sim.tick(1); // daily() is not involved; genOrders is called from tick's hourly? No — call it via daily path: use a day rollover instead
    // NOTE: genOrders runs on newState/daily/deliver/failOrder. A plain tick does
    // NOT prune avail orders (HTML genOrders is only called from those paths),
    // so the orders are still there — the pruning happens at the next genOrders.
    // Force it the way the game does: take+fail one order, which regenerates.
    strict_1.default.equal(S.ship.orders.length, 4);
    sim.takeOrder(firstIds[0]);
    sim.failOrder('test');
    const after = S.ship.orders.filter(o => o.state === 'avail');
    strict_1.default.equal(after.length, 4, 'genOrders must refill to 4 avail');
    strict_1.default.ok(after.every(o => o.expires > fakeNow), 'refilled orders must have fresh deadlines');
    restoreRandom();
});
(0, node_test_1.test)('shipper: takeOrder adds the walk to the pickup into the limit', () => {
    // Shipper time fix (user order 2026-12-05 "thời gian shipper đang ít
    // quá"): the genOrders limit counts only the pickup→drop-off leg, so a
    // far pickup was impossible on foot. takeOrder must add the player's
    // walk to the pickup (same Manhattan metric, same walkSpeed × 0.9), so
    // the limit is sufficient to walk both legs at full walk speed.
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    const S = sim.getState();
    const order = S.ship.orders[0];
    const a = (0, world_js_1.poiPos)(order.from);
    const limit0 = order.limit; // genOrders limit (delivery leg + 26s only)
    // Player FAR from the pickup: NW corner (0.5, 0.5).
    sim.setPos(0.5, 0.5, 'city');
    const d0 = Math.abs(a.x - 0.5) + Math.abs(a.y - 0.5);
    strict_1.default.equal(sim.takeOrder(order.id).ok, true);
    const expectFar = Math.round(order.dist / (constants_js_1.CFG.walkSpeed * 0.9) * (order.rush ? 0.7 : 1) + d0 / (constants_js_1.CFG.walkSpeed * 0.9) + 26);
    strict_1.default.equal(order.limit, expectFar, 'limit must be delivery leg + pickup walk + 26s');
    strict_1.default.ok(order.limit > limit0, `far pickup must lengthen the limit (${limit0}s → ${order.limit}s, d0=${d0} tiles)`);
    // The limit must be sufficient to walk both legs at FULL walk speed
    // (the limit budgets them at walkSpeed × 0.9, i.e. ~11% more time).
    const walkTime = d0 / constants_js_1.CFG.walkSpeed + order.dist / constants_js_1.CFG.walkSpeed;
    strict_1.default.ok(walkTime <= order.limit, `walk time ${walkTime.toFixed(1)}s must fit in limit ${order.limit}s`);
    // End-to-end: walk both legs at full walk speed and deliver on time.
    fakeNow += Math.ceil(d0 / constants_js_1.CFG.walkSpeed) * 1000;
    sim.setPos(a.x, a.y, 'city');
    strict_1.default.equal(sim.pickup().ok, true);
    fakeNow += Math.ceil(order.dist / constants_js_1.CFG.walkSpeed) * 1000;
    const b = (0, world_js_1.poiPos)(order.to);
    sim.setPos(b.x, b.y, 'city');
    const dl = sim.deliver();
    strict_1.default.equal(dl.ok, true, dl.msg);
    strict_1.default.ok(dl.pay > 0, 'a completed far delivery must pay');
    restoreRandom();
});
(0, node_test_1.test)('shipper: takeOrder from the pickup leaves the limit unchanged', () => {
    // Same seed as the far-pickup test, so order[0] is the identical order.
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    const S = sim.getState();
    const order = S.ship.orders[0];
    const a = (0, world_js_1.poiPos)(order.from);
    const limit0 = order.limit;
    sim.setPos(a.x, a.y, 'city'); // standing at the pickup: d0 = 0
    strict_1.default.equal(sim.takeOrder(order.id).ok, true);
    strict_1.default.equal(order.limit, limit0, 'standing at the pickup must not lengthen the limit');
    restoreRandom();
});
// ── 10. buyPrice / sellNPC ──────────────────────────────────────────────────
(0, node_test_1.test)('buyPrice: bait sells for 0; flippables capped at 0.45x; fame/buff stack MAX', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    strict_1.default.equal(sim.buyPrice('moi', 0.7), 0, 'bait is a no-cash fallback');
    // motorbike ref 4.5M (x5: 22.5M): 0.7x would be 15.75M, capped at 0.45x
    const capped = sim.buyPrice('xemay', 0.7);
    const expectCap = Math.max(500, Math.round(items_js_1.ITEMS['xemay'].p * 0.45 * 1 / 500) * 500);
    strict_1.default.equal(capped, expectCap);
    strict_1.default.ok(capped < Math.round(items_js_1.ITEMS['xemay'].p * 0.7 / 500) * 500, 'cap must bind');
    // bí ref 95,000 at 0.7x = 66,500. Fame 150 -> sell perk 6%: 70,490 -> 70,500.
    strict_1.default.equal(sim.buyPrice('bi', 0.7), 66500);
    S.fame = 150;
    strict_1.default.equal(sim.buyPrice('bi', 0.7), 70500);
    // buff sellup 15% beats fame 6% (MAX, never added): 66,500*1.15 = 76,475 -> 76,500
    // (base must be .15: the P4 buffStrength fix reads S.buff.base per the
    // HTML — the old hardcoded version ignored base, so base: 0 used to pass).
    S.buff = { type: 'sellup', base: .15, dayStart: sim.day() };
    strict_1.default.equal(sim.buyPrice('bi', 0.7), 76500);
    // buff decayed past 7 days -> back to the fame perk
    S.buff.dayStart = sim.day() - 7;
    strict_1.default.equal(sim.buyPrice('bi', 0.7), 70500);
});
(0, node_test_1.test)('sellNPC: takes the item, bumps demand down, pays, logs the event', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    sim.addItem('rau', 10);
    const cash0 = S.cash;
    const r = sim.sellNPC('rau', 10, 0.7);
    strict_1.default.equal(r.ok, true, r.msg);
    strict_1.default.equal(S.inv['rau'] || 0, 0);
    strict_1.default.equal(S.cash - cash0, 40000); // 10 x 4000 (rau ref 6000 at 0.7x, demand 1, no fame/buff)
    strict_1.default.ok((S.demand['rau'] || 1) < 1, 'demand must decay after a sale');
    strict_1.default.equal(S.cnt.sell, 10);
    strict_1.default.equal(sim.sellNPC('rau', 1, 0.7).ok, false, 'cannot sell what you do not have');
    assertReconciles(sim);
});
(0, node_test_1.test)('identity: buyPrice/sellNPC sequence matches the HTML', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(555);
    const S = sim.getState();
    sim.addItem('rau', 20);
    sim.addItem('caro', 5);
    sim.addItem('xemay', 1);
    S.fame = 60;
    sim.sellNPC('rau', 10, 0.7);
    sim.sellNPC('caro', 5, 0.7);
    sim.sellNPC('xemay', 1, 0.7);
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + `
      WORLD.build();
      __reseed(1001); __setNow(${T0});
      SRV.newState('Test');
      const S = SRV.S();
      Object.assign(S.stats, {energy:100, hunger:100, thirst:100, mood:100, health:100, hygiene:100, stamina:100});
      S.home.type = 'owned'; S.home.sublet = false;
      __reseed(555);
      SRV.addItem('rau', 20); SRV.addItem('caro', 5); SRV.addItem('xemay', 1);
      S.fame = 60;
      SRV.sellNPC('rau', 10, 0.7);
      SRV.sellNPC('caro', 5, 0.7);
      SRV.sellNPC('xemay', 1, 0.7);
      __out = __proj(S);
    `);
        assertIdentity(fsP, htmlP);
    }
    finally {
        restoreRandom();
    }
});
// ── 11. Postings / contracts ────────────────────────────────────────────────
(0, node_test_1.test)('acceptPosting: contract created, posting removed, contract wage paid on shift', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    const S = sim.getState();
    const p = S.postings.find(x => x.job === 'waiter');
    strict_1.default.ok(p, 'a waiter posting must exist');
    const r = sim.acceptPosting(p.id);
    strict_1.default.equal(r.ok, true, r.msg);
    strict_1.default.equal(S.postings.find(x => x.id === p.id), undefined, 'posting must be removed');
    strict_1.default.equal(S.contracts.length, 1);
    strict_1.default.equal(S.contracts[0].status, 'active');
    strict_1.default.equal(S.contracts[0].left, 3);
    strict_1.default.equal(S.contracts[0].wage, p.wage);
    // a shift on the contracted job pays the contract wage on top
    setLvFs(sim, 'waiter', 'phucvu', 1);
    fullStatsFs(S);
    const cash0 = S.cash;
    const st = sim.startShift('waiter');
    strict_1.default.equal(st.ok, true);
    fakeNow += 50000;
    const f = sim.finishShift(st.inst.id, { served: 7, tips: 2800 });
    strict_1.default.equal(f.ok, true, f.msg);
    const contract = S.contracts[0];
    strict_1.default.equal(contract.left, 2, 'one contract shift must be consumed');
    strict_1.default.ok(S.cash - cash0 > (f.pay || 0), 'cash must include the contract wage');
    restoreRandom();
});
(0, node_test_1.test)('acceptPosting: refusals — same job, two-contract cap, minLv', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    // Deterministic postings: genPostings draws jobs/minLv from unseeded
    // Math.random, so a find() for a waiter or a minLv-2 cashier posting
    // can come up empty and the test flakes (1/16 no waiter at all).
    // The rules under test only read posting fields, so fix the rows.
    S.postings = [
        { id: 'p_w1', employer: 'Phở Gánh Bà Hoa', job: 'waiter', wage: 10000, shifts: 3, minLv: 1 },
        { id: 'p_w2', employer: 'Bún Chả Ông Bảy', job: 'waiter', wage: 11000, shifts: 3, minLv: 1 },
        { id: 'p_c1', employer: 'Siêu thị Sao Vàng', job: 'cashier', wage: 12000, shifts: 3, minLv: 1 },
        { id: 'p_c2', employer: 'Cà phê Phố Gốm', job: 'cashier', wage: 13000, shifts: 3, minLv: 2 },
    ];
    // same-job refusal
    strict_1.default.equal(sim.acceptPosting('p_w1').ok, true);
    strict_1.default.equal(sim.acceptPosting('p_w2').ok, false, 'second contract in the same job must be refused');
    // two-contract cap: take a cashier posting too, then a third must fail
    strict_1.default.equal(sim.acceptPosting('p_c1').ok, true);
    strict_1.default.equal(sim.acceptPosting('p_c2').ok, false, 'third contract must hit the 2-contract cap');
    // minLv refusal: a cashier posting with minLv 2 at cashier lv1
    const { sim: sim2 } = freshSim();
    const S2 = sim2.getState();
    S2.postings = [
        { id: 'p_hard', employer: 'Cà phê Phố Gốm', job: 'cashier', wage: 13000, shifts: 3, minLv: 2 },
    ];
    setLvFs(sim2, 'cashier', 'cashier', 1);
    const r = sim2.acceptPosting('p_hard');
    strict_1.default.equal(r.ok, false);
    strict_1.default.ok(r.msg.includes('Cần cấp nghề 2'), 'msg must name the required level: ' + r.msg);
});
// ── Phase 11: postingsSnapshot (notice board query) ────────────────────────
(0, node_test_1.test)('postingsSnapshot: 4 postings with job name/emoji; shrinks after acceptPosting', () => {
    const { sim } = freshSim();
    const rows = sim.postingsSnapshot();
    strict_1.default.equal(rows.length, 4, 'genPostings makes 4 postings');
    for (const r of rows) {
        strict_1.default.ok(typeof r.id === 'string' && r.id.length > 0);
        strict_1.default.ok(typeof r.employer === 'string' && r.employer.length > 0);
        strict_1.default.ok(r.job === 'waiter' || r.job === 'cashier');
        strict_1.default.ok(typeof r.jobName === 'string' && r.jobName.length > 0, 'jobName must be enriched, not the raw job key');
        strict_1.default.ok(typeof r.jobEmoji === 'string' && r.jobEmoji.length > 0);
        strict_1.default.ok(r.wage > 0 && r.shifts === 3 && r.minLv >= 1);
    }
    // Accepting one posting removes it from the snapshot (panel re-query).
    // rows[0] can be a minLv-2 cashier posting (genPostings draws from
    // unseeded Math.random) — raise cashier lv so the accept cannot be
    // refused by the level gate; this test is about the snapshot, not minLv.
    setLvFs(sim, 'cashier', 'cashier', 10);
    const r = sim.acceptPosting(rows[0].id);
    strict_1.default.equal(r.ok, true, r.msg);
    strict_1.default.equal(sim.postingsSnapshot().length, 3);
    strict_1.default.equal(sim.postingsSnapshot().find((x) => x.id === rows[0].id), undefined);
});
// ── 12. Rest ────────────────────────────────────────────────────────────────
(0, node_test_1.test)('rest: +energy/+stamina/+mood, 5-min real cooldown', () => {
    resetClock();
    const { sim } = freshSim();
    const S = sim.getState();
    S.stats.energy = 50;
    S.stats.stamina = 50;
    S.stats.mood = 50;
    strict_1.default.equal(sim.rest().ok, true);
    strict_1.default.equal(S.stats.energy, 54);
    strict_1.default.equal(S.stats.stamina, 85);
    strict_1.default.equal(S.stats.mood, 53);
    strict_1.default.equal(sim.rest().ok, false, 'second rest inside 5 min must be refused');
    fakeNow += 300001;
    strict_1.default.equal(sim.rest().ok, true, 'rest must be available again after 5 min');
});
// ── 13. Exercise ────────────────────────────────────────────────────────────
(0, node_test_1.test)('exercise: morning x1.3, mates bonus, gates', () => {
    resetClock();
    const { sim } = freshSim();
    const S = sim.getState();
    // morning (07:00 at newState), no mates: health +round(7*0.8*1.3)=7, mood +round(8*0.8*1.3)=8
    S.stats.health = 50;
    S.stats.mood = 50;
    const ex = sim.exerciseStart();
    strict_1.default.equal(ex.ok, true);
    fakeNow += 10000;
    const r = sim.exerciseFinish(ex.id, 0.8);
    strict_1.default.equal(r.ok, true, r.msg);
    strict_1.default.equal(S.stats.health, 57);
    strict_1.default.equal(S.stats.mood, 58);
    // mates: 2 bots within 10 tiles -> mul = 1.3 * 1.16; mood also +4 for mates>=2
    S.stats.health = 50;
    S.stats.mood = 50;
    sim.setPos(40, 24, 'city');
    sim.setNearbyBots([{ x: 41, y: 24 }, { x: 39, y: 25 }, { x: 60, y: 40 }]); // 2 near, 1 far
    const ex2 = sim.exerciseStart();
    strict_1.default.equal(ex2.ok, true);
    fakeNow += 10000;
    const r2 = sim.exerciseFinish(ex2.id, 0.8);
    strict_1.default.equal(r2.ok, true, r2.msg);
    strict_1.default.equal(S.stats.health, 50 + Math.round(7 * 0.8 * 1.3 * 1.16));
    strict_1.default.equal(S.stats.mood, 50 + Math.round((8 * 0.8 + 4) * 1.3 * 1.16));
    // too fast: el < 8s refused
    const ex3 = sim.exerciseStart();
    strict_1.default.equal(ex3.ok, true);
    fakeNow += 5000;
    strict_1.default.equal(sim.exerciseFinish(ex3.id, 0.8).ok, false);
});
(0, node_test_1.test)('identity: exercise with mates matches the HTML', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(4242);
    const S = sim.getState();
    S.stats.health = 50;
    S.stats.mood = 50;
    sim.setPos(40, 24, 'city');
    sim.setNearbyBots([{ x: 41, y: 24 }, { x: 39, y: 25 }]);
    const ex = sim.exerciseStart();
    strict_1.default.equal(ex.ok, true);
    fakeNow += 10000;
    strict_1.default.equal(sim.exerciseFinish(ex.id, 0.8).ok, true);
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + `
      WORLD.build();
      __reseed(1001); __setNow(${T0});
      SRV.newState('Test');
      const S = SRV.S();
      Object.assign(S.stats, {energy:100, hunger:100, thirst:100, mood:100, health:100, hygiene:100, stamina:100});
      S.home.type = 'owned'; S.home.sublet = false;
      __reseed(4242);
      S.stats.health = 50; S.stats.mood = 50;
      SRV.setPos(40, 24, 'city');
      WORLD.bots = [{x: 41, y: 24}, {x: 39, y: 25}];
      const ex = SRV.exerciseStart(); if (!ex.ok) throw new Error('exStart: ' + ex.msg);
      __setNow(__now() + 10000);
      const ef = SRV.exerciseFinish(ex.id, 0.8); if (!ef.ok) throw new Error('exFinish: ' + ef.msg);
      __out = __proj(S);
    `);
        assertIdentity(fsP, htmlP);
    }
    finally {
        restoreRandom();
    }
});
