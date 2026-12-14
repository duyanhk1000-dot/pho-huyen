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
// P1 harness — shared sim core (node --test, no browser, no engine import).
// Drives the real Sim class and proves, against the HTML game (loaded in a
// vm with the same seeded RNG), that P1 logic is identical where a number
// is locked: ledger, stats/stat-0, event/quest engine, tick/hourly/daily,
// weather/seasons, serialize/migrate ver 9, econSummary, per-client
// independence. Run: npm test (in packages/shared).
// ============================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const fs = __importStar(require("node:fs"));
const vm = __importStar(require("node:vm"));
const index_js_1 = require("../src/index.js");
const HTML_PATH = '/home/hatch/workspace/user/files/virtual-hanoi-3034e973.html';
// ── Seeded RNG (LCG, same as the HTML harnesses) ────────────────────────────
// Both the HTML vm and the FS sim draw Math.random from this sequence, so a
// scripted scenario is deterministic on both sides.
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
// ── HTML game loader (stub DOM + vm, copied from vh-quest-harness.js) ──────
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
    const vNow = 1700000000000;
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
    vm.createContext(sandbox);
    vm.runInContext(m[1], sandbox, { filename: 'virtual-hanoi.js' });
    return sandbox;
}
// Run driver code INSIDE the vm (same global lexical scope as SRV/WORLD).
function runHtml(ctx, code) {
    return vm.runInContext(code + '\n;__out;', ctx, { filename: 'driver.js' });
}
// ── Projection: the P1-visible slice of a state, comparable across impls ────
// Excludes RNG-only keys (id, savedAt) and P2/P4 systems (ship orders,
// market listings, postings, biz candidates) — those are not P1.
const PROJ_FN = `
// Drop {lv:1,xp:0} job/skill entries: lvObj() creates them lazily on READ,
// and the HTML's genOrders reads jobLv('shipper') at newState (P2 system,
// still a stub in the FS). They mean "never played" on both sides.
function __stripEmpty(o) {
  const out = {};
  for (const k in o) { if (!(o[k].lv === 1 && o[k].xp === 0)) out[k] = o[k]; }
  return out;
}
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
    };
}
// ── Helpers ─────────────────────────────────────────────────────────────────
function freshSim(name = 'Test') {
    const notes = [];
    const sim = new index_js_1.Sim();
    sim.setCallbacks({ onNote: (msg, kind) => notes.push({ msg, kind }) });
    sim.newState(name);
    return { sim, notes };
}
function setStats(sim, patch) {
    Object.assign(sim.getState().stats, patch);
}
function qstate(sim, id) {
    const q = sim.getState().qi.find(x => x.id === id);
    return q ? `${q.state}:${q.p}` : 'absent';
}
function activeChapter(sim) {
    return sim.getState().qi.filter(q => q.state === 'active' && !q.daily).map(q => q.id);
}
// reconcile() returns a per-account record; every account must be ok.
function assertReconciles(sim) {
    const r = sim.reconcile();
    for (const k of Object.keys(r))
        strict_1.default.equal(r[k].ok, true, `reconcile ${k}: ledger ${r[k].ledger} != balance ${r[k].balance}`);
}
// ── 1. Ledger ───────────────────────────────────────────────────────────────
(0, node_test_1.test)('ledger: newState baseline reconciles', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    strict_1.default.equal(S.cash, 500000);
    strict_1.default.equal(S.bank, 0);
    strict_1.default.equal(S.ver, index_js_1.SAVE_VERSION);
    strict_1.default.equal(S.ledger.length, 1);
    strict_1.default.equal(S.ledger[0].type, 'start_cash');
    strict_1.default.equal(S.ledger[0].gross, 500000);
    strict_1.default.equal(S.ledger[0].idem, 'start_cash');
    assertReconciles(sim);
    strict_1.default.equal(S.base.cash, 0);
    strict_1.default.equal(S.base.bank, 0);
});
(0, node_test_1.test)('ledger: post/spend rules, tax accounting, idempotency, trim, reconcile', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    // spend 100k from cash, keyed idem
    strict_1.default.equal(sim.spend(100000, 'test', 'buy-x', 'test:buy-x').ok, true);
    strict_1.default.equal(S.cash, 400000);
    strict_1.default.equal(S.econ.snk.test, 100000);
    // same idem again: dup, no double charge
    const dup = sim.spend(100000, 'test', 'buy-x', 'test:buy-x');
    strict_1.default.equal(dup.ok, false);
    strict_1.default.equal(dup.dup, true);
    strict_1.default.equal(S.cash, 400000);
    strict_1.default.equal(S.ledger.length, 2);
    // earn via post with idem
    strict_1.default.equal(sim.post({ from: 'sys', to: 'cash', gross: 5000, type: 'tip', ref: 'r1', idem: 'tip:r1' }).ok, true);
    strict_1.default.equal(sim.post({ from: 'sys', to: 'cash', gross: 5000, type: 'tip', ref: 'r1', idem: 'tip:r1' }).ok, false);
    strict_1.default.equal(S.cash, 405000);
    strict_1.default.equal(S.econ.src.tip, 5000);
    // post with tax, cash -> sys: gross leaves cash; snk.tax is NOT booked
    // here (HTML post() only books snk.tax on sys -> account posts — FS matches)
    strict_1.default.equal(sim.post({ from: 'cash', to: 'sys', gross: 100000, tax: 5000, type: 'taxed' }).ok, true);
    strict_1.default.equal(S.cash, 305000);
    strict_1.default.equal(S.econ.snk.taxed, 100000);
    strict_1.default.equal(S.econ.snk.tax, undefined);
    // post with tax, sys -> cash: net lands in cash, gross is src, tax is snk.tax
    strict_1.default.equal(sim.post({ from: 'sys', to: 'cash', gross: 50000, tax: 2000, type: 'bonus' }).ok, true);
    strict_1.default.equal(S.cash, 353000); // 305000 + (50000 - 2000)
    strict_1.default.equal(S.econ.src.bonus, 50000);
    strict_1.default.equal(S.econ.snk.tax, 2000);
    // spend more than cash+bank: refused
    strict_1.default.equal(sim.spend(999999999, 'test', 'nope').ok, false);
    strict_1.default.equal(S.cash, 353000);
    // ring cap: 3000 distinct idems; the 3001st evicts the oldest. Note the
    // ring already holds 3 pre-loop idems (start_cash, test:buy-x, tip:r1),
    // so 3001 ring posts evict those 3 + 'ring:0'.
    for (let i = 0; i < 3001; i++)
        sim.post({ from: 'sys', to: 'cash', gross: 1, type: 'ring', ref: 'r' + i, idem: 'ring:' + i });
    strict_1.default.equal(S.idemQ.length, 3000);
    strict_1.default.equal(sim.post({ from: 'sys', to: 'cash', gross: 1, type: 'ring', ref: 'r0', idem: 'ring:0' }).ok, true); // evicted, posts again
    strict_1.default.equal(S.idemQ.length, 3000);
    // trim: 1600 plain posts; the ledger sheds 500 whenever it exceeds 1500.
    // Expected final length is computed from the same rule, not hand-counted.
    const beforeTrim = S.ledger.length;
    for (let i = 0; i < 1600; i++)
        sim.post({ from: 'sys', to: 'cash', gross: 100, type: 'trimtest' });
    let n = beforeTrim;
    for (let i = 0; i < 1600; i++) {
        n++;
        if (n > 1500)
            n -= 500;
    }
    strict_1.default.equal(S.ledger.length, n);
    strict_1.default.ok(S.ledger.length <= 1500);
    assertReconciles(sim);
    // invalid posts are refused (reconcile stays clean)
    strict_1.default.equal(sim.post({ from: 'cash', to: 'bank', gross: 0, type: 'zero' }).ok, false);
    strict_1.default.equal(sim.post({ from: 'cash', to: 'bank', gross: -5, type: 'neg' }).ok, false);
    strict_1.default.equal(sim.post({ from: 'cash', to: 'bank', gross: NaN, type: 'nan' }).ok, false);
    assertReconciles(sim);
});
(0, node_test_1.test)('ledger: deposit / withdraw / interest preview', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    strict_1.default.equal(sim.deposit(600000).ok, false); // more than cash
    strict_1.default.equal(sim.deposit(200000).ok, true);
    strict_1.default.equal(S.cash, 300000);
    strict_1.default.equal(S.bank, 200000);
    strict_1.default.equal(sim.withdraw(250000).ok, false);
    strict_1.default.equal(sim.withdraw(50000).ok, true);
    strict_1.default.equal(S.cash, 350000);
    strict_1.default.equal(S.bank, 150000);
    // interest preview: 150k bank -> 1,200/day (0.8%)
    strict_1.default.equal(sim.interestPreview(), 1200);
    // bank at the 5M cap: interest preview caps at 40,000/day
    S.bank = 6000000;
    strict_1.default.equal(sim.interestPreview(), 40000);
});
// ── 2. Stats / eff / speedMul / stamina / stat-0 ───────────────────────────
// P1 scope note: the hard stat-0 GATES (shift/fish/craft/cook/gym refuse at
// 0) live in the HTML's action methods (L940/978/1035/1042/1058/1088) —
// those are P2 methods, not yet ported. What P1 can prove: the eff
// penalties, the speed/stamina/health mechanics, and faint/sleep/shower.
(0, node_test_1.test)('stats: eff is the additive HTML penalty table', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    strict_1.default.equal(sim.eff(), 1); // all full
    S.stats.mood = 19;
    strict_1.default.equal(sim.eff(), 0.94); // mood<20: -0.06
    S.stats.energy = 19;
    strict_1.default.equal(sim.eff(), 0.79); // energy<20: -0.15
    S.stats.hunger = 19;
    S.stats.thirst = 19;
    strict_1.default.equal(sim.eff(), 0.55); // 1-.12-.12-.15-.06 = .55 (floor)
    S.stats.health = 29;
    S.stats.hygiene = 14;
    strict_1.default.equal(sim.eff(), 0.55); // 1-.12-.12-.15-.06-.10-.03 = .42 -> clamp .55
});
(0, node_test_1.test)('stats: speedMul (walk / vehicle / rain / thirst 0)', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    strict_1.default.equal(sim.speedMul(), 1); // walking, full stats
    S.stats.energy = 10;
    strict_1.default.equal(sim.speedMul(), 0.85); // energy<15
    S.stats.thirst = 0;
    strict_1.default.equal(sim.speedMul(), 0.6375); // x0.75 more
    // motorbike: ITEMS.xemay.speed = 2.0 (bicycle is 1.35, car 2.5)
    sim.addItem('xemay', 1);
    strict_1.default.equal(sim.speedMul(), 2.0 * 0.85 * 0.75);
    S.weather = 'rain';
    strict_1.default.equal(sim.speedMul(), 2.0 * 0.85 * 0.75 * 0.95);
    // car is not slowed by rain
    sim.addItem('xehoi', 1);
    strict_1.default.equal(sim.speedMul(), 2.5 * 0.85 * 0.75);
    // walking in rain
    sim.takeItem('xehoi');
    sim.takeItem('xemay');
    strict_1.default.equal(sim.speedMul(), 0.85 * 0.75 * 0.95);
});
(0, node_test_1.test)('stats: stamina is a mutator (regen 8/h, 0 at thirst 0, run -16/h)', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    S.stats.stamina = 50;
    sim.stamina(1, false);
    strict_1.default.equal(S.stats.stamina, 58); // hunger>15 -> regen 8
    S.stats.thirst = 0;
    sim.stamina(1, false);
    strict_1.default.equal(S.stats.stamina, 58); // thirst 0 -> no regen (P-STATS0)
    S.stats.thirst = 50;
    sim.stamina(1, true);
    strict_1.default.equal(S.stats.stamina, 42); // running -16/h
    S.stats.hunger = 10;
    sim.stamina(1, false);
    strict_1.default.equal(S.stats.stamina, 45); // hunger<=15 -> regen 3
});
(0, node_test_1.test)('stats: tickStats drains; hunger 0 drains health -5/h; faint charges every time', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    // 10 game-hours = 600 game-min (MPM 1: tick(dt) advances dt game-min)
    sim.tick(600);
    strict_1.default.ok(Math.abs(S.stats.hunger - 54) < 0.01);
    strict_1.default.ok(Math.abs(S.stats.thirst - 46) < 0.01);
    strict_1.default.ok(Math.abs(S.stats.energy - 72) < 0.01);
    strict_1.default.ok(Math.abs(S.stats.hygiene - 67) < 0.01);
    // hunger 0 -> health -5/h
    setStats(sim, { hunger: 0, thirst: 50, health: 50, energy: 50 });
    sim.tick(60);
    strict_1.default.ok(Math.abs(S.stats.health - 45) < 0.01);
    // health hits 0 -> faint: fee = min(50k, cash+bank), stats reset
    setStats(sim, { hunger: 0, thirst: 50, health: 3, energy: 50 });
    sim.tick(60);
    strict_1.default.equal(S.cash, 450000); // 500k - 50k fee
    strict_1.default.equal(S.stats.health, 45);
    strict_1.default.equal(S.stats.energy, 50);
    strict_1.default.equal(S.stats.hunger, 55);
    strict_1.default.equal(S.stats.thirst, 55);
    strict_1.default.equal(S.econ.snk.medical, 50000);
    // second faint the same day ALSO charges (P1 fix: no idem key)
    setStats(sim, { hunger: 0, thirst: 50, health: 1, energy: 50 });
    sim.tick(60);
    strict_1.default.equal(S.cash, 400000);
    strict_1.default.equal(S.stats.health, 45);
});
(0, node_test_1.test)('stats: sleep advances 8h and restores; shower costs 2,000 every time', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    // fresh sim energy 95: sleep refuses (not sleepy)
    strict_1.default.equal(sim.sleep().ok, false);
    setStats(sim, { energy: 10, health: 50, hygiene: 20 });
    const r = sim.sleep();
    strict_1.default.equal(r.ok, true);
    strict_1.default.equal(S.clock, 900); // 420 + 480 game-min
    strict_1.default.equal(S.stats.energy, 100);
    strict_1.default.equal(S.stats.health, 62); // 50 + 12
    strict_1.default.ok(Math.abs(S.stats.hygiene - 5.6) < 0.01); // 20 - 1.8/h x 8h: hygiene drains during the sleep tick
    strict_1.default.equal(S.stats.stamina, 100);
    strict_1.default.equal(S.cnt.sleep, 1); // sleep fires the event itself
    const cashBefore = S.cash;
    strict_1.default.equal(sim.shower().ok, true);
    strict_1.default.equal(S.cash, cashBefore - 2000);
    strict_1.default.equal(S.stats.hygiene, 100);
    // second shower the same day charges again (P1 fix: no idem key)
    strict_1.default.equal(sim.shower().ok, true);
    strict_1.default.equal(S.cash, cashBefore - 4000);
});
(0, node_test_1.test)('stats: useItem applies fx + fires eat event + removes item', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    strict_1.default.equal(sim.useItem('banhmi').ok, true);
    strict_1.default.equal(S.stats.hunger, 100); // 88 + 30 clamped
    strict_1.default.equal(S.stats.mood, 77); // 75 + 2
    strict_1.default.equal(S.inv.banhmi, undefined);
    strict_1.default.equal(S.cnt.eat, 1);
    strict_1.default.equal(sim.useItem('banhmi').ok, false); // none left
    strict_1.default.equal(sim.useItem('unknown_item').ok, false);
});
// ── 3. XP / levels ──────────────────────────────────────────────────────────
(0, node_test_1.test)('xp: grantXp splits job/skill XP, levels, fatigue, inst dedup, charLv', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    // 100 XP on farmer: job +100 (lv2 xp45: xpNeed(1)=55), skill trongtrot
    // +70 (lv2 xp15), charXp +100 -> charLv 3 (1+floor(sqrt(100/25)))
    const x = sim.grantXp('farmer', 100);
    strict_1.default.equal(x, 100);
    strict_1.default.deepEqual(S.jobs.farmer, { lv: 2, xp: 45 });
    strict_1.default.deepEqual(S.skills.trongtrot, { lv: 2, xp: 15 });
    strict_1.default.equal(S.charXp, 100);
    strict_1.default.equal(sim.charLv(), 3);
    // inst dedup: same instance id grants nothing twice
    strict_1.default.equal(sim.grantXp('farmer', 100, 'i1'), 100);
    strict_1.default.equal(sim.grantXp('farmer', 100, 'i1'), 0);
    strict_1.default.equal(S.charXp, 200);
    // fatigue: fat grows +2/grant, factor drops after fat>6 -> 5th grant x0.84
    const { sim: s2 } = freshSim();
    const xs = [];
    for (let i = 0; i < 5; i++)
        xs.push(s2.grantXp('farmer', 100));
    strict_1.default.deepEqual(xs, [100, 100, 100, 100, 84]);
    strict_1.default.equal(s2.getState().charXp, 484);
});
// ── 4. Quests ───────────────────────────────────────────────────────────────
(0, node_test_1.test)('quests: full walk t1 -> t6 -> c2 -> ... -> c8 -> c1, one active at a time', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    strict_1.default.deepEqual(activeChapter(sim), ['t1']);
    // t1: talk to Cô Lan (reward xp is 15, not 10)
    sim.event('talk', 'lan');
    strict_1.default.equal(qstate(sim, 't1'), 'done:1');
    strict_1.default.equal(sim.claimQuest('t1').ok, true);
    strict_1.default.equal(S.cash, 520000);
    strict_1.default.equal(S.charXp, 15);
    strict_1.default.deepEqual(activeChapter(sim), ['t2']);
    // t2: eat once
    sim.event('eat', 'x');
    strict_1.default.equal(qstate(sim, 't2'), 'done:1');
    strict_1.default.equal(sim.claimQuest('t2').ok, true);
    strict_1.default.equal(S.cash, 530000);
    strict_1.default.deepEqual(activeChapter(sim), ['t3']);
    // t3: deposit 200k (event only; no money moves in this driver)
    sim.event('deposit', 'bank', 200000);
    strict_1.default.equal(qstate(sim, 't3'), 'done:200000');
    strict_1.default.equal(sim.claimQuest('t3').ok, true);
    strict_1.default.equal(S.cash, 545000);
    strict_1.default.deepEqual(activeChapter(sim), ['t4']);
    // t4: ship 1 (reward 30,000)
    sim.event('ship', 'ok', 1);
    strict_1.default.equal(qstate(sim, 't4'), 'done:1');
    strict_1.default.equal(sim.claimQuest('t4').ok, true);
    strict_1.default.equal(S.cash, 575000);
    strict_1.default.deepEqual(activeChapter(sim), ['t5']);
    // t5: sleep 1 (reward 20,000)
    sim.event('sleep', 'home', 1);
    strict_1.default.equal(qstate(sim, 't5'), 'done:1');
    strict_1.default.equal(sim.claimQuest('t5').ok, true);
    strict_1.default.equal(S.cash, 595000);
    strict_1.default.deepEqual(activeChapter(sim), ['t6']);
    // t6: anyjob 1 (goal ev is 'anyjob', not 'harvest')
    sim.event('anyjob', 'worker', 1);
    strict_1.default.equal(qstate(sim, 't6'), 'done:1');
    strict_1.default.equal(sim.claimQuest('t6').ok, true);
    strict_1.default.equal(S.cash, 625000); // tutorial total: +125,000
    strict_1.default.equal(S.charXp, 120);
    // chapter: c2 is FIRST (quest-order fix), c1 is NOT in the table yet
    strict_1.default.deepEqual(activeChapter(sim), ['c2']);
    strict_1.default.equal(qstate(sim, 'c1'), 'absent');
    // c2: accumulate 5M
    sim.event('deposit', 'bank', 5000000);
    strict_1.default.equal(qstate(sim, 'c2'), 'done:5000000');
    strict_1.default.equal(sim.claimQuest('c2').ok, true);
    strict_1.default.equal(S.cash, 725000);
    strict_1.default.deepEqual(activeChapter(sim), ['c3']);
    // c3: harvest 800
    sim.event('harvest', 'rau', 800);
    strict_1.default.equal(qstate(sim, 'c3'), 'done:800');
    strict_1.default.equal(sim.claimQuest('c3').ok, true);
    strict_1.default.equal(S.cash, 845000);
    strict_1.default.deepEqual(activeChapter(sim), ['c4']);
    // c4: fish 60
    sim.event('fish', 'ca_ro', 60);
    strict_1.default.equal(qstate(sim, 'c4'), 'done:60');
    strict_1.default.equal(sim.claimQuest('c4').ok, true);
    strict_1.default.equal(S.cash, 965000);
    strict_1.default.deepEqual(activeChapter(sim), ['c5']);
    // c5: craft 20
    sim.event('craft', 'x', 20);
    strict_1.default.equal(qstate(sim, 'c5'), 'done:20');
    strict_1.default.equal(sim.claimQuest('c5').ok, true);
    strict_1.default.equal(S.cash, 1115000);
    strict_1.default.deepEqual(activeChapter(sim), ['c6']);
    // c6: ship 60
    sim.event('ship', 'ok', 60);
    strict_1.default.equal(qstate(sim, 'c6'), 'done:60');
    strict_1.default.equal(sim.claimQuest('c6').ok, true);
    strict_1.default.equal(S.cash, 1265000);
    strict_1.default.deepEqual(activeChapter(sim), ['c7']);
    // c7: haggle 10
    sim.event('haggle', 'x', 10);
    strict_1.default.equal(qstate(sim, 'c7'), 'done:10');
    strict_1.default.equal(sim.claimQuest('c7').ok, true);
    strict_1.default.equal(S.cash, 1365000);
    strict_1.default.deepEqual(activeChapter(sim), ['c8']);
    // c8: sleep 14 -> c1 finally appears as the finale
    sim.event('sleep', 'home', 14);
    strict_1.default.equal(qstate(sim, 'c8'), 'done:14');
    strict_1.default.equal(sim.claimQuest('c8').ok, true);
    strict_1.default.equal(S.cash, 1565000);
    strict_1.default.deepEqual(activeChapter(sim), ['c1']);
    // c1: buy the house (30M)
    sim.event('house', 'buy', 1);
    strict_1.default.equal(qstate(sim, 'c1'), 'done:1');
    strict_1.default.equal(sim.claimQuest('c1').ok, true);
    strict_1.default.equal(S.cash, 1715000); // 500k + 125k tutorial + 1,090k chapter
    strict_1.default.equal(S.charXp, 660);
    strict_1.default.deepEqual(activeChapter(sim), []);
});
(0, node_test_1.test)('quests: claim rules (not-done fails, double claim fails, daily claim)', () => {
    seedFsRandom(42);
    const { sim } = freshSim();
    restoreRandom();
    const S = sim.getState();
    strict_1.default.equal(sim.claimQuest('t2').ok, false); // not active yet
    strict_1.default.equal(sim.claimQuest('t1').ok, false); // active but not done
    sim.event('talk', 'lan');
    strict_1.default.equal(sim.claimQuest('t1').ok, true);
    strict_1.default.equal(sim.claimQuest('t1').ok, false); // already claimed
    // a daily quest: drive it from its own goal, then claim by KEY
    // (dailies are keyed `id@day`, not `id` — claimQuest finds by key)
    const daily = S.qi.find(q => q.daily);
    const def = index_js_1.DAILY.find(d => d.id === daily.id);
    sim.event(def.goal.ev, def.goal.key ?? 'x', def.goal.n);
    strict_1.default.equal(qstate(sim, daily.id), `done:${def.goal.n}`);
    const cashBefore = S.cash;
    strict_1.default.equal(sim.claimQuest(daily.key).ok, true);
    strict_1.default.equal(S.cash, cashBefore + def.reward.cash);
});
(0, node_test_1.test)('quests: questTarget returns the current quest landmark', () => {
    const { sim } = freshSim();
    const t1 = sim.questTarget();
    strict_1.default.equal(t1 && t1.q.id, 't1');
    strict_1.default.equal(t1 && t1.def.at, 'npc:lan');
    sim.event('talk', 'lan');
    sim.claimQuest('t1');
    const t2 = sim.questTarget();
    strict_1.default.equal(t2 && t2.q.id, 't2');
    strict_1.default.equal(t2 && t2.def.at, 'poi:grocery');
});
// ── 5. Migration (ver 9 + quest-order, from vh-quest-harness.js) ──────────
// Build a ver-8 save shaped like the HTML's old saves: tutorial claimed,
// chapter stuck on c1 (house unbought), counters in S.cnt.
function oldSave(cnt) {
    const { sim } = freshSim();
    const s = JSON.parse(sim.serialize());
    s.ver = 8;
    s.qi = [
        { id: 't1', key: 't1', state: 'claimed', p: 1 },
        { id: 't2', key: 't2', state: 'claimed', p: 1 },
        { id: 't3', key: 't3', state: 'claimed', p: 200000 },
        { id: 't4', key: 't4', state: 'claimed', p: 1 },
        { id: 't5', key: 't5', state: 'claimed', p: 1 },
        { id: 't6', key: 't6', state: 'claimed', p: 1 },
        { id: 'c1', key: 'c1', state: 'active', p: 0 },
    ];
    s.cnt = { ship: 0, serve: 0, cashier: 0, harvest: 0, fish: 0, crime: 0, ...cnt };
    return s;
}
(0, node_test_1.test)('migrate: c1-active partial save remaps to c2 with seeded progress', () => {
    const { sim } = freshSim();
    const s = oldSave({ deposit: 3200000, harvest: 500 });
    const out = sim.migrate(s);
    strict_1.default.equal(out.ver, 9);
    const qi = out.qi;
    strict_1.default.equal(qi.find(q => q.id === 'c1'), undefined);
    const c2 = qi.find(q => q.id === 'c2');
    strict_1.default.equal(c2.state, 'active');
    strict_1.default.equal(c2.p, 3200000);
    strict_1.default.equal(qi.find(q => q.id === 'c3'), undefined); // loop stops at c2
});
(0, node_test_1.test)('migrate: all counters met -> c2..c8 done, c1 gone', () => {
    const { sim } = freshSim();
    const s = oldSave({ deposit: 6000000, harvest: 900, fish: 70, craft: 25, ship: 70, haggle: 12, sleep: 15 });
    const out = sim.migrate(s);
    const qi = out.qi;
    strict_1.default.equal(qi.find(q => q.id === 'c1'), undefined);
    for (const [id, p] of [['c2', 5000000], ['c3', 800], ['c4', 60], ['c5', 20], ['c6', 60], ['c7', 10], ['c8', 14]]) {
        const q = qi.find(x => x.id === id);
        strict_1.default.equal(q.state, 'done', id);
        strict_1.default.equal(q.p, p, id);
    }
});
(0, node_test_1.test)('migrate: c1 claimed or done -> untouched; migrate is idempotent', () => {
    const { sim } = freshSim();
    // c1 claimed: the new order was already applied by the player
    const claimed = oldSave({});
    claimed.qi.find(q => q.id === 'c1').state = 'claimed';
    claimed.qi.push({ id: 'c2', key: 'c2', state: 'active', p: 0 });
    const out1 = sim.migrate(JSON.parse(JSON.stringify(claimed)));
    strict_1.default.equal(out1.qi.find(q => q.id === 'c1').state, 'claimed');
    strict_1.default.equal(out1.qi.find(q => q.id === 'c2').state, 'active');
    // c1 done (unclaimed): also untouched
    const done = oldSave({});
    done.qi.find(q => q.id === 'c1').state = 'done';
    const out2 = sim.migrate(JSON.parse(JSON.stringify(done)));
    strict_1.default.equal(out2.qi.find(q => q.id === 'c1').state, 'done');
    // idempotent: migrating the remapped save again changes nothing
    const once = sim.migrate(oldSave({ deposit: 3200000 }));
    const twice = sim.migrate(JSON.parse(JSON.stringify(once)));
    strict_1.default.deepEqual(twice.qi, once.qi);
    strict_1.default.equal(twice.ver, 9);
    // ver 9 passes through untouched (serialize() on a live sim returns '' only
    // when there is no state, so build the ver-9 save from a live sim)
    const v9 = JSON.parse(freshSim().sim.serialize());
    strict_1.default.equal(sim.migrate(v9), v9);
});
(0, node_test_1.test)('migrate: remapped save loads and the chapter continues from c2', () => {
    const { sim } = freshSim();
    const s = oldSave({ deposit: 3200000, harvest: 500 });
    sim.migrate(s);
    const sim2 = new index_js_1.Sim();
    sim2.deserialize(JSON.stringify(s));
    const S2 = sim2.getState();
    strict_1.default.equal(S2.ver, 9);
    strict_1.default.deepEqual(activeChapter(sim2), ['c2']);
    strict_1.default.equal(qstate(sim2, 'c2'), 'active:3200000');
    // finish c2 with the remaining 1.8M -> c3 unlocks
    sim2.event('deposit', 'bank', 1800000);
    strict_1.default.equal(qstate(sim2, 'c2'), 'done:5000000');
    strict_1.default.equal(sim2.claimQuest('c2').ok, true);
    strict_1.default.deepEqual(activeChapter(sim2), ['c3']);
});
(0, node_test_1.test)('migrate: ver-2 save gains all P1 defaults and loads', () => {
    const { sim } = freshSim();
    const s = JSON.parse(sim.serialize());
    for (const k of ['pawn', 'thief', 'econHist', 'bizBudget', 'mkBudget', 'cnt', 'demand', 'econ', 'lotto', 'farm', 'ship', 'biz', 'mk', 'social', 'wanted', 'home', 'burg', 'fame', 'buff', 'contracts', 'postings', 'daily', 'audit', 'idem', 'idemQ', 'apts', 'branch2', 'fameDonated', 'sponsorWeek', 'auctionWon'])
        delete s[k];
    // NOTE: ledger/txn are NOT deleted — a real ver-2 save carries its ledger,
    // and reconcile must still hold after migration.
    s.ver = 2;
    const sim2 = new index_js_1.Sim();
    sim2.deserialize(JSON.stringify(s));
    const S2 = sim2.getState();
    strict_1.default.equal(S2.ver, 9);
    strict_1.default.deepEqual(S2.pawn, []);
    strict_1.default.equal(S2.thief.active, true);
    strict_1.default.deepEqual(S2.econHist, []);
    strict_1.default.equal(S2.bizBudget, 500000);
    strict_1.default.equal(S2.mkBudget, 500000);
    strict_1.default.equal(S2.farm.water, 0);
    strict_1.default.equal(S2.lotto.drawnDay, 0);
    // it ticks without crashing
    sim2.tick(60);
    assertReconciles(sim2);
});
// ── 6. tick / hourly / daily ────────────────────────────────────────────────
(0, node_test_1.test)('tick: one day pays 0.8% bank interest and resets bot budgets', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    strict_1.default.equal(sim.deposit(500000).ok, true);
    sim.tick(1440); // 1440 game-min = 1 game day (MPM 1)
    strict_1.default.equal(sim.day(), 2);
    // interest is paid into CASH (earn's default `to`), not into the bank
    strict_1.default.equal(S.bank, 500000);
    strict_1.default.equal(S.cash, 4000); // 500k x 0.8%
    strict_1.default.equal(S.econ.src.interest, 4000);
    strict_1.default.equal(S.bizBudget, 500000);
    strict_1.default.equal(S.mkBudget, 500000);
    strict_1.default.equal(S.econHist.length, 1);
    strict_1.default.equal(S.econHist[0].day, 1);
    strict_1.default.equal(S.econHist[0].src.start_cash, 500000);
    strict_1.default.equal(S.econ.src.interest, 4000);
    assertReconciles(sim);
});
(0, node_test_1.test)('tick: rent 10k/day after the 4 free days; arrears lock the room', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    const full = () => setStats(sim, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
    for (let d = 0; d < 4; d++) {
        full();
        sim.tick(1440);
    }
    strict_1.default.equal(sim.day(), 5);
    strict_1.default.equal(S.cash, 490000); // rent charged once, on day 5 (10k, not 30k — user order 2026-12-04 21:40)
    strict_1.default.equal(S.home.arrears, 0);
    strict_1.default.equal(S.home.locked, false);
    strict_1.default.equal(S.econ.snk.rent, 10000);
    // broke: 3 missed rents -> arrears 3, room locked
    const { sim: s2 } = freshSim();
    const S2 = s2.getState();
    S2.cash = 0;
    for (let d = 0; d < 6; d++) {
        setStats(s2, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
        s2.tick(1440);
    }
    strict_1.default.equal(s2.day(), 7);
    strict_1.default.equal(S2.home.arrears, 3);
    strict_1.default.equal(S2.home.locked, true);
    // payArrears: 3 x 10k + 20k unlock fee = 50k
    S2.cash = 200000;
    strict_1.default.equal(s2.payArrears().ok, true);
    strict_1.default.equal(S2.cash, 150000);
    strict_1.default.equal(S2.home.arrears, 0);
    strict_1.default.equal(S2.home.locked, false);
});
(0, node_test_1.test)('tick: rent tiers — Bà Lan 10k/day, apartment 54k/day (user order 2026-12-04 21:40)', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    strict_1.default.equal(index_js_1.TIERS[0].rent(), 10000);
    strict_1.default.equal(index_js_1.TIERS[0].n, 'Phòng trọ Bà Lan');
    strict_1.default.equal(index_js_1.TIERS[1].rent(), 54000);
    strict_1.default.equal(index_js_1.TIERS[1].n, 'Căn hộ tập thể cũ');
    // The default rental is tier 0, so homeDay charges 10k.
    strict_1.default.equal(sim.tierInfo().rent(), 10000);
    strict_1.default.equal(S.home.tier || 0, 0);
});
(0, node_test_1.test)('tick: a big day-jump cannot create phantom rent debt (guard, user order 2026-12-04 21:38)', () => {
    const full = (s) => setStats(s, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
    // Broke: jump 30 days at once (old save / server paused for days).
    const { sim } = freshSim();
    const S = sim.getState();
    full(sim);
    S.cash = 0;
    S.clock += 30 * 1440;
    sim.tick(1);
    strict_1.default.equal(sim.day(), 31);
    strict_1.default.equal(S.lastDay, 31, 'catch-up must land on the current day');
    strict_1.default.ok(S.home.arrears <= 2, 'at most 2 days of arrears from one catch-up, got ' + S.home.arrears);
    strict_1.default.equal(S.home.locked, false, 'a catch-up alone must never lock the room');
    strict_1.default.ok(S.home.arrears * 10000 <= 20000, 'phantom debt bounded to 2 days of rent');
    // Solvent: the same jump charges one day's rent, not 30 days of it.
    const { sim: s2 } = freshSim();
    const S2 = s2.getState();
    full(s2);
    S2.clock += 30 * 1440;
    s2.tick(1);
    strict_1.default.equal(s2.day(), 31);
    strict_1.default.equal(S2.home.arrears, 0, 'a paid rent must not leave an arrears mark (dup spend is not a miss)');
    strict_1.default.equal(S2.home.locked, false);
    strict_1.default.equal(S2.cash, 490000, 'one 10k rent for the catch-up, not 30 days of it');
    strict_1.default.equal(S2.econ.snk.rent, 10000);
});
(0, node_test_1.test)('tick: wealth tax 0.2%/day on cash+bank above 10M', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    // fund via a real ledger post (a direct cash edit would break reconcile)
    strict_1.default.equal(sim.post({ from: 'sys', to: 'cash', gross: 14500000, type: 'testfund' }).ok, true);
    strict_1.default.equal(S.cash, 15000000);
    sim.tick(1440);
    strict_1.default.equal(S.cash, 14990000); // (15M - 10M) x 0.2% = 10k
    strict_1.default.equal(S.econ.snk.wealth_tax, 10000);
    assertReconciles(sim);
    // exactly at the threshold: no tax
    const { sim: s2 } = freshSim();
    const S2 = s2.getState();
    strict_1.default.equal(s2.post({ from: 'sys', to: 'cash', gross: 9500000, type: 'testfund' }).ok, true);
    strict_1.default.equal(S2.cash, 10000000);
    s2.tick(1440);
    strict_1.default.equal(S2.cash, 10000000);
    strict_1.default.equal(S2.econ.snk.wealth_tax, undefined);
    assertReconciles(s2);
});
(0, node_test_1.test)('tick: weather rolls after wxNext; flood no longer rises from rain alone, drains in sun', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    // NEW flood rule (user order 2026-12-04 21:15): rain alone never floods —
    // only 3 consecutive rainy DAYS flood (see daily() + season-flood.test.ts).
    S.weather = 'rain';
    sim.tick(48);
    strict_1.default.equal(S.flood, 0, 'rain alone must not raise the flood');
    strict_1.default.equal(sim.flooded(), false);
    // sun: flood -dtm/120 -> 120 game-min -> 0
    S.flood = 1;
    S.weather = 'sun';
    sim.tick(120);
    strict_1.default.equal(S.flood, 0);
    strict_1.default.equal(sim.flooded(), false);
    // weather change: force wxNext to now, tick once -> wxNext moves forward
    S.wxNext = S.clock;
    sim.tick(1);
    strict_1.default.ok(S.wxNext > S.clock);
    strict_1.default.ok(['sun', 'cloud', 'rain'].includes(S.weather));
});
(0, node_test_1.test)('tick: rush note at 7h; Xổ số draw at 19h settles tickets (no auto-pay)', () => {
    const { sim: s2, notes } = freshSim();
    const S2 = s2.getState();
    S2.clock = 419;
    S2.lastHr = 6;
    S2.lastDay = 1;
    s2.tick(60); // 06:59 -> 07:59, hour 7 runs
    strict_1.default.ok(notes.some(n => n.msg.includes('Giờ cao điểm')), 'rush note fired');
    // Xổ số: buy a ticket for a number that WILL win day 1 (day-seeded draw),
    // then 18:59 -> 19:59 — hour 19 runs the draw. Winnings are PENDING
    // (never auto-paid); the ticket is consumed.
    const { sim: s3 } = freshSim();
    const S3 = s3.getState();
    const winNum = index_js_1.Sim.lottoNumbersForDay(1)[0];
    strict_1.default.equal(s3.lottoBuy(winNum, 2).ok, true);
    S3.clock = 1139;
    S3.lastHr = 18;
    S3.lastDay = 1;
    s3.tick(60); // 18:59 -> 19:59, hour 19 runs the draw
    strict_1.default.equal(S3.lotto.drawnDay, 1);
    strict_1.default.deepEqual(S3.lotto.numbers, index_js_1.Sim.lottoNumbersForDay(1));
    strict_1.default.deepEqual(S3.lotto.tickets, []);
    strict_1.default.deepEqual(S3.lotto.pending, { day: 1, amount: 2 * 10000 * 5 });
    strict_1.default.equal(S3.cash, 500000 - 20000, 'no auto-pay: cash is only the ticket cost');
    // second draw the same day: nothing (already drawn)
    strict_1.default.deepEqual(s3.drawLotto(1), { day: 1, numbers: [], win: 0, played: 0 });
});
(0, node_test_1.test)('tick: seasons — Tet days 40-45 (end of spring) pin dish demand 1.30, weekend pins fresh 1.15', () => {
    // Tet: day 40. clock = 39*1440 + 419 (06:59 day 40), tick 1h -> day 40 hourly
    const { sim } = freshSim();
    const S = sim.getState();
    S.clock = 39 * 1440 + 419;
    S.lastHr = Math.floor(S.clock / 60);
    S.lastDay = 39;
    sim.tick(60);
    strict_1.default.equal(sim.day(), 40);
    strict_1.default.equal(sim.tetActive(40), true);
    strict_1.default.equal(sim.tetActive(45), true);
    strict_1.default.equal(sim.tetActive(39), false);
    strict_1.default.equal(sim.tetActive(46), false);
    strict_1.default.equal(sim.tetActive(25), false, 'old window (days 25-30, autumn) is gone');
    strict_1.default.equal(sim.tetActive(100), true, 'Tet repeats every 60-day year (day 100 = day 40 of year 2)');
    strict_1.default.equal(sim.tetActive(105), true);
    strict_1.default.equal(sim.tetActive(99), false);
    strict_1.default.equal(S.demand.comcakho, 1.30);
    strict_1.default.equal(S.demand.xoica, 1.30);
    strict_1.default.equal(S.demand.bunca, 1.30);
    strict_1.default.equal(S.demand.canhchua, 1.30);
    // weekend: day 6 (Sat). clock = 5*1440 + 419, tick 1h
    const { sim: s2 } = freshSim();
    const S2 = s2.getState();
    S2.clock = 5 * 1440 + 419;
    S2.lastHr = Math.floor(S2.clock / 60);
    S2.lastDay = 5;
    s2.tick(60);
    strict_1.default.equal(s2.day(), 6);
    strict_1.default.equal(s2.weekendMarketActive(6), true);
    strict_1.default.equal(S2.demand.rau, 1.15);
    strict_1.default.equal(S2.demand.caro, 1.15);
    // demand reversion: on a plain weekday (no season pin) a spiked demand
    // decays 5%/h toward 1
    const { sim: s3 } = freshSim();
    const S3 = s3.getState();
    S3.demand.rau = 1.30;
    s3.tick(60); // 1 game hour -> hourly reversion runs
    strict_1.default.ok(Math.abs(S3.demand.rau - 1.285) < 0.001); // 1.30 + (1-1.30)*0.05
});
// ── 7. Save / load ──────────────────────────────────────────────────────────
(0, node_test_1.test)('save: serialize/deserialize round-trip, no CFG in the save', () => {
    const { sim } = freshSim();
    sim.deposit(100000);
    sim.event('talk', 'lan');
    sim.claimQuest('t1');
    const str = sim.serialize();
    const parsed = JSON.parse(str);
    strict_1.default.equal(parsed.ver, 9);
    strict_1.default.equal('CFG' in parsed, false); // cfg-fix: poisoned saves can't carry CFG
    strict_1.default.equal(parsed.cash, 420000);
    strict_1.default.equal(parsed.bank, 100000);
    const sim2 = new index_js_1.Sim();
    const S2 = sim2.deserialize(str);
    strict_1.default.equal(S2.cash, 420000);
    strict_1.default.equal(S2.bank, 100000);
    strict_1.default.equal(S2.qi.find(q => q.id === 't1').state, 'claimed');
    strict_1.default.equal(S2.cnt.talk, 1);
    strict_1.default.equal(S2.ver, 9);
    strict_1.default.equal(S2.flags.offline, 0); // just saved: no offline time
    assertReconciles(sim2);
    // a second serialize/deserialize keeps the same numbers
    const sim3 = new index_js_1.Sim();
    sim3.deserialize(sim2.serialize());
    strict_1.default.equal(sim3.getState().cash, 420000);
    assertReconciles(sim3);
});
(0, node_test_1.test)('save: ledger trims to 250 on serialize and still reconciles', () => {
    const { sim } = freshSim();
    for (let i = 0; i < 1600; i++)
        sim.post({ from: 'sys', to: 'cash', gross: 100, type: 'trimtest' });
    strict_1.default.equal(sim.getState().ledger.length, 1101);
    const parsed = JSON.parse(sim.serialize());
    strict_1.default.equal(parsed.ledger.length, 250);
    const sim2 = new index_js_1.Sim();
    sim2.deserialize(sim.serialize());
    strict_1.default.equal(sim2.getState().cash, sim.getState().cash);
    assertReconciles(sim2);
});
(0, node_test_1.test)('save: invalid saves throw; abandoned session is flagged', () => {
    const sim2 = new index_js_1.Sim();
    strict_1.default.throws(() => sim2.deserialize('{}'), /bad/);
    strict_1.default.throws(() => sim2.deserialize('{"name":"x"}'), /bad/);
    strict_1.default.throws(() => sim2.deserialize('{"ver":9}'), /bad/);
    strict_1.default.throws(() => sim2.deserialize('not json'), /Unexpected token/);
    // save written mid-shift counts as abandoning the session on reload
    const { sim } = freshSim();
    sim.getState().session = { kind: 'shift', day: 1 };
    const sim3 = new index_js_1.Sim();
    sim3.deserialize(sim.serialize());
    strict_1.default.equal(sim3.getState().session, null);
    strict_1.default.equal(sim3.getState().flags.abandoned_shift, 1);
});
// ── 8. econSummary ──────────────────────────────────────────────────────────
(0, node_test_1.test)('econ: econSummary splits all / today / week', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    sim.event('talk', 'lan');
    sim.claimQuest('t1'); // +20,000 quest income
    let sum = sim.econSummary();
    strict_1.default.equal(sum.all.src.quest, 20000);
    strict_1.default.equal(sum.today.src.quest, 20000); // no history yet: today == all
    strict_1.default.equal(sum.week.src.quest, 20000);
    // one day passes: day-1 snapshot holds the 20k; day-2 income is separate
    setStats(sim, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
    sim.tick(1440);
    strict_1.default.equal(S.econHist.length, 1);
    strict_1.default.equal(S.econHist[0].src.quest, 20000);
    sim.event('eat', 'x');
    sim.claimQuest('t2'); // +10,000
    sum = sim.econSummary();
    strict_1.default.equal(sum.all.src.quest, 30000);
    strict_1.default.equal(sum.today.src.quest, 10000); // 30k - 20k snapshot
    strict_1.default.equal(sum.week.src.quest, 10000);
});
// ── 9. Per-client independence ──────────────────────────────────────────────
(0, node_test_1.test)('independence: two Sim instances share nothing', () => {
    const a = freshSim('Alice');
    const b = freshSim('Bob');
    strict_1.default.notEqual(a.sim.getState().id, b.sim.getState().id);
    a.sim.deposit(200000);
    a.sim.event('talk', 'lan');
    a.sim.claimQuest('t1');
    a.sim.grantXp('farmer', 100);
    // B is untouched
    strict_1.default.equal(b.sim.getState().cash, 500000);
    strict_1.default.equal(b.sim.getState().bank, 0);
    strict_1.default.equal(b.sim.getState().ledger.length, 1);
    strict_1.default.equal(b.sim.getState().charXp, 0);
    strict_1.default.equal(qstate(b.sim, 't1'), 'active:0');
    // Bob's only note is the newState welcome; Alice has quest notes too
    strict_1.default.equal(b.notes.length, 1);
    strict_1.default.ok(b.notes[0].msg.includes('Chào mừng'));
    // A shows the changes
    strict_1.default.equal(a.sim.getState().cash, 320000);
    strict_1.default.equal(a.sim.getState().bank, 200000);
    strict_1.default.equal(a.sim.getState().charXp, 115); // t1 15 XP + grantXp 100
    strict_1.default.equal(qstate(a.sim, 't1'), 'claimed:1');
    strict_1.default.ok(a.notes.length > 1);
    assertReconciles(a.sim);
    assertReconciles(b.sim);
});
// ── 10. Logic identity vs the HTML game ─────────────────────────────────────
(0, node_test_1.test)('identity: scripted scenario matches the HTML game exactly', () => {
    const seed = 123456789;
    // FS side, seeded RNG (same LCG as the HTML harnesses)
    seedFsRandom(seed);
    const { sim } = freshSim('Test');
    try {
        sim.deposit(200000);
        sim.deposit(50000);
        sim.withdraw(30000);
        sim.useItem('banhmi');
        sim.event('talk', 'lan');
        sim.claimQuest('t1');
        sim.event('eat', 'x');
        sim.claimQuest('t2');
        sim.grantXp('farmer', 100);
        sim.event('deposit', 'bank', 4800000);
        sim.claimQuest('t3');
    }
    finally {
        restoreRandom();
    }
    const fsP = fsProj(sim);
    // HTML side, same seed, same scenario, inside the vm
    const ctx = loadHtmlGame(HTML_PATH);
    const htmlP = runHtml(ctx, PROJ_FN + `
    __reseed(${seed});
    SRV.newState('Test');
    SRV.deposit(200000); SRV.deposit(50000); SRV.withdraw(30000);
    SRV.useItem('banhmi');
    SRV.event('talk','lan'); SRV.claimQuest('t1');
    SRV.event('eat','x'); SRV.claimQuest('t2');
    SRV.grantXp('farmer', 100);
    SRV.event('deposit','bank',4800000); SRV.claimQuest('t3');
    __out = __proj(SRV.S());
  `);
    // JSON round-trip: the vm realm's objects carry the vm's Object.prototype,
    // which deepStrictEqual rejects — re-root them in this realm first.
    const htmlN = JSON.parse(JSON.stringify(htmlP));
    strict_1.default.deepEqual(fsP, htmlN);
});
