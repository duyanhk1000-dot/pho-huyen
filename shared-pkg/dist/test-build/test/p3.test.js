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
// ===========================================================================
// P3 harness — pets + thief + crime (tickPets, pet actions, thief bot,
// burglary, police/wanted/jail/bail/fines, sellStolen). Drives the real Sim
// class and proves, against the HTML game (loaded in a vm with the same
// seeded RNG + the same fake clock), that P3 logic is identical where a
// number is locked — and that the thief's crime rates over 300 game-hours
// match the spec (pet 0.150 / pickpocket 0.107 / vehicle 0.053).
// Run: npm test (in packages/shared).
//
// Method note: the FS sim has no WORLD entities (no ped/bot/police live
// positions until P5/P6), so three things are approximated and flagged in
// the P3 fix log — (1) the thief's victim pick draws from 46 synthetic
// pedestrians (1 draw, UI-only identity); (2) the thief's pet pick uses
// wild pets' HOME CENTRES for the 12-tile filter (the HTML uses live
// wandered positions); (3) the thief moves in straight lines (no A* grid)
// and the respawn placement is the zone centre (randWalkTile's first
// attempt is consumed to keep the RNG stream aligned). Identity tests
// place the thief far from all pets so the pet pick falls back to the
// full wild list on both sides, and re-seed after respawn events.
// The thief's movement (thiefMove) is FS-only behavioural: the HTML moves
// the thief inside WORLD.update's 46-ped loop, whose draw pattern cannot
// be mirrored draw-by-draw.
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const fs = __importStar(require("node:fs"));
const vm = __importStar(require("node:vm"));
const index_js_1 = require("../src/index.js");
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
// ── HTML game loader (stub DOM + vm, copied from p2.test.ts) ────────────────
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
        documentElement: makeEl('html'),
        hidden: false, title: '',
    };
    sandbox.__reseed = (s) => { seed = s >>> 0; };
    sandbox.__setNow = (ms) => { vNow = ms; };
    sandbox.__now = () => vNow;
    vm.createContext(sandbox);
    vm.runInContext(m[1], sandbox, { filename: 'virtual-hanoi.js' });
    // P4 landed: the FS mkHour/eventDaily are real now, so the HTML versions
    // run un-stubbed too — both sides draw the same RNG in the same order.
    return sandbox;
}
// Run driver code INSIDE the vm (same global lexical scope as SRV/WORLD).
function runHtml(ctx, code) {
    return vm.runInContext('{\n' + code + '\n;__out;\n}', ctx, { filename: 'driver.js' });
}
// ── Projection: the P1+P2 slice + the P3 systems ────────────────────────────
// Excludes RNG-only keys (uid strings, savedAt) and P4 systems (market
// listings, biz candidates). petExtra/wild colours are render-only (the
// respawn colour pick can diverge if the HTML's randWalkTile retries) —
// compared separately as "in the 6-colour pool", not in the projection.
// Jail `start` is wall-clock ms — compared via untilPlaySec only.
const PROJ_FN = `
// The harness never boots GAME (no canvas), so WORLD.player is never
// created (GAME.boot L4167 does it). Several P3 paths read it —
// thiefTryCrime's discoverR and WORLD.policeDist. __setPos creates it
// (exactly as GAME.boot does) and keeps it in sync with SRV.setPos.
function __setPos(x, y) {
  SRV.setPos(x, y, 'city');
  if (!WORLD.scene) WORLD.scene = WORLD.city; // GAME.boot also does this (L4167)
  if (!WORLD.player) WORLD.player = {x:8.5,y:31.5,fd:true,fl:false,anim:0,moving:false};
  WORLD.player.x = x; WORLD.player.y = y;
}
// The FS tick() folds playTick in (P1 deviation); the HTML advances
// playSec only via SRV.playTick (GAME.loop). __tick keeps both in step —
// playTick FIRST, matching the FS order (playSec is read by burgTick /
// jailTick / thief cooldowns inside the tick).
function __tick(n) { SRV.playTick(n); SRV.tick(n); }
// Drop {lv:1,xp:0} job/skill entries: lvObj() creates them lazily on READ.
function __stripEmpty(o) {
  const out = {};
  for (const k in o) { if (!(o[k].lv === 1 && o[k].xp === 0)) out[k] = o[k]; }
  return out;
}
// Drop default petAff entries ({v:0,day:0,gained:0,owned:false} — created
// lazily by SRV.petAff reads on both sides; "never touched" either way).
function __stripPetAff(o) {
  const out = {};
  for (const k in o) {
    const a = o[k];
    const keys = Object.keys(a);
    const isDefault = a.v === 0 && (a.day === 0 || a.day === undefined) && (a.gained === 0 || a.gained === undefined) && !a.owned && keys.length <= 4;
    if (!isDefault) out[k] = a;
  }
  return out;
}
function __r6(v) { return Math.round(v * 1e6) / 1e6; }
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
    pos: { x: SRV.pos.x, y: SRV.pos.y, scene: SRV.pos.scene },
    weather: S.weather, flood: S.flood,
    petAff: __stripPetAff(JSON.parse(JSON.stringify(S.petAff))),
    petRespawn: JSON.parse(JSON.stringify(S.petRespawn)),
    petExtra: (S.petExtra || []).map(r => ({ id: r.id, name: r.name, species: r.species, zoneId: r.zoneId })),
    burg: JSON.parse(JSON.stringify(S.burg)),
    thief: { active: S.thief.active, mode: S.thief.mode, x: __r6(S.thief.x), y: __r6(S.thief.y), crime: S.thief.crime, loot: S.thief.loot, stolenPet: S.thief.stolenPet, stolenMoped: S.thief.stolenMoped, fleeT: __r6(S.thief.fleeT), farT: __r6(S.thief.farT), cdUntil: S.thief.cdUntil, acc: __r6(S.thief.acc), lvl: S.thief.lvl, catches: S.thief.catches, burgLoss: S.thief.burgLoss, attempts: S.thief.attempts, successes: S.thief.successes },
    wanted: JSON.parse(JSON.stringify(S.wanted)),
    jail: S.jail ? { untilPlaySec: S.jail.untilPlaySec, fine: S.jail.fine, reason: S.jail.reason } : null,
    carry: JSON.parse(JSON.stringify(S.carry)),
    hot: S.hot,
    crimeCd: JSON.parse(JSON.stringify(S.crimeCd)),
    crimeLog: JSON.parse(JSON.stringify(S.crimeLog)),
    fame: S.fame, buff: JSON.parse(JSON.stringify(S.buff)),
    gossipUntil: S.gossipUntil,
    thiefLog: JSON.parse(JSON.stringify(S.thiefLog)),
    wild: WORLD.pets.filter(p => !SRV.petAff(p.id).owned).map(p => ({ id: p.id, name: p.name, species: p.species, zoneId: p.zone ? p.zone.id : null })).sort((a, b) => a.id < b.id ? -1 : 1),
    mopeds: WORLD.mopeds.map(m => ({ id: m.id, stolen: m.cd > 0 })),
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
function stripPetAff(o) {
    const out = {};
    for (const k in o) {
        const a = o[k];
        const keys = Object.keys(a);
        const isDefault = a.v === 0 && (a.day === 0 || a.day === undefined) && (a.gained === 0 || a.gained === undefined) && !a.owned && keys.length <= 4;
        if (!isDefault)
            out[k] = a;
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
        pos: { ...sim.getPos() },
        weather: S.weather, flood: S.flood,
        petAff: stripPetAff(JSON.parse(JSON.stringify(S.petAff))),
        petRespawn: JSON.parse(JSON.stringify(S.petRespawn)),
        petExtra: (S.petExtra || []).map(r => ({ id: r.id, name: r.name, species: r.species, zoneId: r.zoneId })),
        burg: JSON.parse(JSON.stringify(S.burg)),
        thief: { active: S.thief.active, mode: S.thief.mode, x: r6(S.thief.x), y: r6(S.thief.y), crime: S.thief.crime, loot: S.thief.loot, stolenPet: S.thief.stolenPet, stolenMoped: S.thief.stolenMoped, fleeT: r6(S.thief.fleeT), farT: r6(S.thief.farT), cdUntil: S.thief.cdUntil, acc: r6(S.thief.acc), lvl: S.thief.lvl, catches: S.thief.catches, burgLoss: S.thief.burgLoss, attempts: S.thief.attempts, successes: S.thief.successes },
        wanted: JSON.parse(JSON.stringify(S.wanted)),
        jail: S.jail ? { untilPlaySec: S.jail.untilPlaySec, fine: S.jail.fine, reason: S.jail.reason } : null,
        carry: JSON.parse(JSON.stringify(S.carry)),
        hot: S.hot,
        crimeCd: JSON.parse(JSON.stringify(S.crimeCd)),
        crimeLog: JSON.parse(JSON.stringify(S.crimeLog)),
        fame: S.fame, buff: JSON.parse(JSON.stringify(S.buff)),
        gossipUntil: S.gossipUntil,
        thiefLog: JSON.parse(JSON.stringify(S.thiefLog)),
        wild: sim.wildPets().map(p => ({ id: p.id, name: p.name, species: p.species, zoneId: p.zoneId })).sort((a, b) => a.id < b.id ? -1 : 1),
        mopeds: sim.parkedMopeds().map(m => ({ id: m.id, stolen: (S.playSec || 0) < m.cdUntil })),
    };
}
// ── Helpers ─────────────────────────────────────────────────────────────────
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
function assertReconciles(sim) {
    const r = sim.reconcile();
    for (const k of Object.keys(r))
        strict_1.default.equal(r[k].ok, true, `reconcile ${k}: ledger ${r[k].ledger} != balance ${r[k].balance}`);
}
function assertIdentity(fsP, htmlP) {
    const fsN = JSON.parse(JSON.stringify(fsP));
    const htmlN = JSON.parse(JSON.stringify(htmlP));
    // Deliberate divergence (user order 2026-12-04 21:15): the FS weather
    // follows the user's per-season rain rates (summer 20%, autumn 15%,
    // spring 30%, rainy season 60%) while the HTML keeps its Markov chain
    // (~18% rain in every season). The weather value, the flood level it
    // drives, the flood-warning latch (flags.fw) and the FS-only rain-streak
    // flags (flags.rainStreak / flags.rainMin — the HTML has no 3-day flood
    // rule) are therefore expected to differ — normalize them out. The FS
    // rain rates themselves are covered by ambient.test.ts + deepnight.test.ts.
    fsN.weather = htmlN.weather = 'sun';
    fsN.flood = htmlN.flood = 0;
    if (fsN.flags)
        delete fsN.flags.fw;
    if (htmlN.flags)
        delete htmlN.flags.fw;
    if (fsN.flags) {
        delete fsN.flags.rainStreak;
        delete fsN.flags.rainMin;
    }
    if (htmlN.flags) {
        delete htmlN.flags.rainStreak;
        delete htmlN.flags.rainMin;
    }
    strict_1.default.deepEqual(fsN, htmlN);
}
// Home door (Z20) and the far Z34 centre, from the FS POI/zone tables.
const HOME_DOOR = (() => { const p = (0, world_js_1.poiPos)('home'); return { x: p.x, y: p.y + 1 }; })();
const FAR = (() => { const o = (0, world_js_1.zoneOrigin)('Z34'); return { x: o.x + 8.5, y: o.y + 6.5 }; })();
// ── 1. newState P3 fields ───────────────────────────────────────────────────
(0, node_test_1.test)('identity: newState P3 fields match the HTML exactly', () => {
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
        strict_1.default.equal(S.ver, index_js_1.SAVE_VERSION);
        strict_1.default.deepEqual(S.petAff, {});
        strict_1.default.deepEqual(S.petRespawn, []);
        strict_1.default.deepEqual(S.petExtra, []);
        strict_1.default.equal(S.thief.mode, 'wander');
        strict_1.default.equal(S.thief.active, true);
        strict_1.default.equal(S.thief.lvl, 5);
        strict_1.default.equal(S.fame, 0);
        strict_1.default.equal(S.buff, null);
        strict_1.default.equal(sim.wildPets().length, 6);
        strict_1.default.equal(sim.parkedMopeds().length, 6);
        // The 6 originals: 3 park cats/dogs + 3 roamers, names/species/zones exact.
        strict_1.default.deepEqual(sim.wildPets().map(p => p.name), ['Mướp', 'Cún Vàng', 'Mèo Mun', 'Bông', 'Mực', 'Lu Lu']);
        strict_1.default.deepEqual(sim.wildPets().map(p => p.species), ['cat', 'dog', 'cat', 'dog', 'cat', 'dog']);
        strict_1.default.deepEqual(sim.wildPets().map(p => p.zoneId), ['Z32', 'Z32', 'Z32', 'Z33', 'Z02', 'Z21']);
    }
    finally {
        restoreRandom();
    }
});
// ── 2. Pet actions ──────────────────────────────────────────────────────────
// petGain (daily cap 20) → petFeed (cheapest fish +5) → adopt (80) →
// setPetMode → collar/toy/house → tickPets (follow drain, cat finds, mood).
(0, node_test_1.test)('identity: pet actions (gain/feed/adopt/mode/items/tickPets) match HTML', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(777001);
    const S = sim.getState();
    sim.addItem('caro', 20);
    sim.addItem('cachep', 5);
    sim.addItem('vongco', 1);
    sim.addItem('dochoi', 1);
    sim.addItem('nhathu', 1);
    // Petting: +2 per pet, cap +20/day.
    strict_1.default.equal(sim.petGain('pet0', 2), 2);
    strict_1.default.equal(sim.petGain('pet0', 2), 2);
    strict_1.default.equal(S.petAff.pet0.v, 4);
    strict_1.default.equal(sim.petAffTitle(4), 'Còn lạ');
    // Feeding: cheapest fish (caro) +5 each, no daily cap on feeding.
    for (let i = 0; i < 16; i++)
        strict_1.default.equal(sim.petFeed('pet0').ok, true, 'feed ' + i);
    strict_1.default.equal(S.petAff.pet0.v, 84);
    strict_1.default.equal(S.inv.caro, 4);
    strict_1.default.equal(S.inv.cachep, 5); // cachep untouched — caro is cheaper
    // Adopt (follow) + switch to home + back, then the three pet items.
    strict_1.default.equal(sim.adoptPet('pet0', 'follow').ok, true);
    strict_1.default.equal(S.petAff.pet0.owned, true);
    strict_1.default.equal(S.petAff.pet0.mode, 'follow');
    strict_1.default.equal(S.petAff.pet0.species, 'cat');
    strict_1.default.equal(sim.wildPets().length, 5);
    strict_1.default.equal(S.petRespawn.length, 1);
    strict_1.default.equal(S.petRespawn[0].duePlaySec, 600);
    strict_1.default.equal(sim.setPetMode('pet0', 'home').ok, true);
    strict_1.default.equal(sim.setPetMode('pet0', 'home').ok, false); // already home
    strict_1.default.equal(sim.setPetMode('pet0', 'follow').ok, true);
    strict_1.default.equal(sim.petCollar('pet0').ok, true);
    strict_1.default.equal(sim.petCollar('pet0').ok, false); // already collared
    strict_1.default.equal(sim.petToy('pet0').ok, true);
    strict_1.default.equal(sim.petHouse('pet0').ok, true);
    // tickPets: 1 game-hour following — hunger 100→75, cat finds 2× (30 min
    // each), +1 mood. No respawn yet (600s not reached).
    sim.setPos(HOME_DOOR.x, HOME_DOOR.y, 'city');
    const cashBefore = S.cash;
    sim.tick(60);
    strict_1.default.equal(Math.round(S.petAff.pet0.hunger), 75);
    strict_1.default.equal(S.stats.mood, 100); // clamped at 100 (was 100, +1 capped)
    strict_1.default.ok(S.cash > cashBefore, 'cat should have found money');
    assertReconciles(sim);
    const fsP = fsProj(sim);
    const foundTotal = S.cash - cashBefore;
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
      SRV.addItem('caro', 20); SRV.addItem('cachep', 5);
      SRV.addItem('vongco', 1); SRV.addItem('dochoi', 1); SRV.addItem('nhathu', 1);
      if (SRV.petGain('pet0', 2) !== 2) throw new Error('gain 1');
      if (SRV.petGain('pet0', 2) !== 2) throw new Error('gain 2');
      for (let i = 0; i < 16; i++) { const r = SRV.petFeed('pet0'); if (!r.ok) throw new Error('feed ' + i + ': ' + r.msg); }
      const ad = SRV.adoptPet('pet0', 'follow'); if (!ad.ok) throw new Error('adopt: ' + ad.msg);
      const m1 = SRV.setPetMode('pet0', 'home'); if (!m1.ok) throw new Error('mode home: ' + m1.msg);
      const m2 = SRV.setPetMode('pet0', 'follow'); if (!m2.ok) throw new Error('mode follow: ' + m2.msg);
      const c1 = SRV.petCollar('pet0'); if (!c1.ok) throw new Error('collar: ' + c1.msg);
      const c2 = SRV.petToy('pet0'); if (!c2.ok) throw new Error('toy: ' + c2.msg);
      const c3 = SRV.petHouse('pet0'); if (!c3.ok) throw new Error('house: ' + c3.msg);
      const hd = SRV.homeDoor();
      __setPos(hd.x, hd.y, 'city');
      __tick(60);
      __out = __proj(S);
    `);
        assertIdentity(fsP, htmlP);
        // Cat found money twice (2× 500–2,000) — same total on both sides.
        strict_1.default.ok(foundTotal >= 1000 && foundTotal <= 4000, `cat found ${foundTotal}`);
    }
    finally {
        restoreRandom();
    }
});
// ── 3. Steal a pet + fence it ────────────────────────────────────────────────
// Runs with two seeds (one success, one fail — see the seed search in the
// fix log); the FS and HTML must agree on the outcome either way.
function stealScenario(seed) {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(seed);
    const S = sim.getState();
    sim.setPos(FAR.x, FAR.y, 'city'); // Z34 — non-safe, crime allowed
    const st = sim.stealPet('Mướp');
    const fsOk = st.ok;
    let sellOk = false;
    if (fsOk)
        sellOk = sim.sellStolen().ok;
    assertReconciles(sim);
    const fsP = fsProj(sim);
    const ctx = loadHtmlGame(HTML_PATH);
    const htmlP = runHtml(ctx, PROJ_FN + `
    WORLD.build();
    __reseed(1001); __setNow(${T0});
    SRV.newState('Test');
    const S = SRV.S();
    Object.assign(S.stats, {energy:100, hunger:100, thirst:100, mood:100, health:100, hygiene:100, stamina:100});
    S.home.type = 'owned'; S.home.sublet = false;
    __reseed(${seed});
    __setPos(${FAR.x}, ${FAR.y}, 'city');
    const st = SRV.stealPet('Mướp');
    let sellOk = false;
    if (st.ok) sellOk = SRV.sellStolen().ok;
    __out = { proj: __proj(S), stOk: st.ok, sellOk };
  `);
    return { fsP, htmlP: htmlP.proj, fsOk };
}
(0, node_test_1.test)('identity: stealPet + sellStolen match HTML (success seed)', () => {
    try {
        const { fsP, htmlP, fsOk } = stealScenario(777001);
        assertIdentity(fsP, htmlP);
        strict_1.default.equal(fsOk, true, 'seed 777001 must succeed (0.72 roll)');
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('identity: stealPet matches HTML (fail seed)', () => {
    try {
        // Seed 999999: first LCG draw 0.7881 >= 0.72 → steal fails.
        const { fsP, htmlP, fsOk } = stealScenario(999999);
        assertIdentity(fsP, htmlP);
        strict_1.default.equal(fsOk, false, 'seed 999999 must fail (0.72 roll)');
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('sellStolen refuses an owned bike (fence-only xemay_hot)', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    const S = sim.getState();
    // The player OWNS a motorbike (inv.xemay) but has no hot bike.
    sim.addItem('xemay', 1);
    strict_1.default.equal(S.hot, 0);
    const r = sim.sellStolen();
    strict_1.default.equal(r.ok, false);
    strict_1.default.equal(r.msg, 'Bạn không có gì để giao.');
    strict_1.default.equal(S.inv.xemay, 1); // owned bike untouched
    restoreRandom();
});
// ── 4. Thief spawn + crime rolls + catch ────────────────────────────────────
(0, node_test_1.test)('identity: thief spawn + 3 game-hours of crime rolls match HTML', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(777001);
    const S = sim.getState();
    sim.thiefSpawn();
    // Thief far from every pet home (Z34) so the pet pick falls back to the
    // full wild list on both sides; player at home (no burglary, no discovery).
    S.thief.x = FAR.x;
    S.thief.y = FAR.y;
    sim.setPos(HOME_DOOR.x, HOME_DOOR.y, 'city');
    const fsPs = [];
    for (let h = 0; h < 3; h++) {
        for (let i = 0; i < 60; i++)
            sim.tick(1);
        fsPs.push(fsProj(sim));
    }
    const fsThief = { attempts: { ...S.thief.attempts }, successes: { ...S.thief.successes }, loot: S.thief.loot };
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlPs = runHtml(ctx, PROJ_FN + `
      WORLD.build();
      __reseed(1001); __setNow(${T0});
      SRV.newState('Test');
      const S = SRV.S();
      Object.assign(S.stats, {energy:100, hunger:100, thirst:100, mood:100, health:100, hygiene:100, stamina:100});
      S.home.type = 'owned'; S.home.sublet = false;
      __reseed(777001);
      thiefSync();
      const e = WORLD.thieves[0];
      e.x = ${FAR.x}; e.y = ${FAR.y};
      S.thief.x = ${FAR.x}; S.thief.y = ${FAR.y};
      const hd = SRV.homeDoor();
      __setPos(hd.x, hd.y, 'city');
      const outs = [];
      for (let h = 0; h < 3; h++) {
        for (let i = 0; i < 60; i++) __tick(1);
        outs.push(__proj(S));
      }
      __out = { ps: outs, thief: { attempts: S.thief.attempts, successes: S.thief.successes, loot: S.thief.loot } };
    `);
        for (let h = 0; h < 3; h++)
            assertIdentity(fsPs[h], htmlPs.ps[h]);
        // Attempts/successes are compared as JSON (the HTML side is a
        // vm-realm object; strict deepEqual rejects its null prototype).
        strict_1.default.equal(JSON.stringify(fsThief.attempts), JSON.stringify(htmlPs.thief.attempts));
        strict_1.default.equal(JSON.stringify(fsThief.successes), JSON.stringify(htmlPs.thief.successes));
        strict_1.default.equal(fsThief.loot, htmlPs.thief.loot);
        // The thief stayed wandering (player 51 tiles away — never discovered).
        strict_1.default.equal(S.thief.mode, 'wander');
    }
    finally {
        restoreRandom();
    }
});
// ── 5. Catch the thief ───────────────────────────────────────────────────────
// (a) pickpocket crime → discover → catch: full identity (the buff pick is
// the only draw and the streams are aligned — no pet/moped recovery).
// (b) pet crime → discover → catch: the stolen pet is recovered (randWalkTile
// draws can diverge if the HTML retries), so the buff TYPE is masked in the
// comparison and validated separately on each side.
(0, node_test_1.test)('identity: catch after pickpocket crime (bounty/fame/buff) matches HTML', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(777001);
    const S = sim.getState();
    sim.thiefSpawn();
    S.thief.x = FAR.x;
    S.thief.y = FAR.y;
    sim.setPos(HOME_DOOR.x, HOME_DOOR.y, 'city');
    sim.thiefTryCrime('pickpocket');
    sim.thiefDiscover('pickpocket');
    strict_1.default.equal(S.thief.mode, 'flee');
    sim.setPos(FAR.x, FAR.y, 'city'); // stand next to the thief
    const c = sim.catchThief();
    strict_1.default.equal(c.ok, true, c.msg);
    strict_1.default.equal(S.fame, 10);
    strict_1.default.equal(S.thief.mode, 'gone');
    strict_1.default.equal(S.thief.catches, 1);
    strict_1.default.equal(S.gossipUntil, sim.day() + 1);
    assertReconciles(sim);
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
      __reseed(777001);
      thiefSync();
      const e = WORLD.thieves[0];
      e.x = ${FAR.x}; e.y = ${FAR.y};
      S.thief.x = ${FAR.x}; S.thief.y = ${FAR.y};
      const hd = SRV.homeDoor();
      __setPos(hd.x, hd.y, 'city');
      thiefTryCrime('pickpocket');
      thiefDiscover('pickpocket');
      __setPos(${FAR.x}, ${FAR.y}, 'city');
      const c = SRV.catchThief();
      if (!c.ok) throw new Error('catch: ' + c.msg);
      __out = __proj(S);
    `);
        assertIdentity(fsP, htmlP);
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('identity: catch after pet crime (stolen pet recovered) matches HTML', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(777001);
    const S = sim.getState();
    sim.thiefSpawn();
    S.thief.x = FAR.x;
    S.thief.y = FAR.y;
    sim.setPos(HOME_DOOR.x, HOME_DOOR.y, 'city');
    sim.thiefTryCrime('pet');
    sim.thiefDiscover('pet');
    sim.setPos(FAR.x, FAR.y, 'city');
    const c = sim.catchThief();
    strict_1.default.equal(c.ok, true, c.msg);
    strict_1.default.equal(S.fame, 10);
    const fsBuff = S.buff ? { ...S.buff } : null;
    const fsP = fsProj(sim);
    strict_1.default.ok(['discount', 'sellup', 'haggle'].includes(fsBuff.type));
    strict_1.default.equal(fsBuff.base, fsBuff.type === 'haggle' ? 0.10 : 0.15);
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
      thiefSync();
      const e = WORLD.thieves[0];
      e.x = ${FAR.x}; e.y = ${FAR.y};
      S.thief.x = ${FAR.x}; S.thief.y = ${FAR.y};
      const hd = SRV.homeDoor();
      __setPos(hd.x, hd.y, 'city');
      thiefTryCrime('pet');
      thiefDiscover('pet');
      __setPos(${FAR.x}, ${FAR.y}, 'city');
      const cc = SRV.catchThief();
      if (!cc.ok) throw new Error('catch: ' + cc.msg);
      __out = { proj: __proj(S), buff: S.buff };
    `);
        // The buff TYPE is masked: the pet-recovery randWalkTile can retry on
        // the HTML side, shifting the buff pick by 2 draws per retry.
        strict_1.default.ok(['discount', 'sellup', 'haggle'].includes(htmlP.buff.type));
        strict_1.default.equal(htmlP.buff.base, htmlP.buff.type === 'haggle' ? 0.10 : 0.15);
        fsP.buff = { ...fsP.buff, type: 'X' };
        htmlP.proj.buff = { ...htmlP.proj.buff, type: 'X' };
        assertIdentity(fsP, htmlP.proj);
        // The stolen pet is back in the wild roster on both sides.
        strict_1.default.equal(fsP.wild.length, 6);
        strict_1.default.equal(htmlP.proj.wild.length, 6);
    }
    finally {
        restoreRandom();
    }
});
// ── 6. Burglary ─────────────────────────────────────────────────────────────
(0, node_test_1.test)('identity: burglary start/interrupt/complete/report matches HTML', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(777001);
    const S = sim.getState();
    sim.earn(5000000, 'test', 'setup', undefined, 0, 'bank'); // ledger-backed: bank 5M, cash stays 500k
    sim.setPos(FAR.x, FAR.y, 'city'); // away from home
    sim.burgStart();
    strict_1.default.equal(S.burg.active, true);
    strict_1.default.equal(S.burg.cap, 40000); // 8% of 500k cash (bank excluded)
    strict_1.default.equal(S.burg.guarded, false);
    const totalSec = S.burg.totalSec;
    strict_1.default.ok(totalSec >= 25 && totalSec < 35, `totalSec ${totalSec}`);
    for (let i = 0; i < 10; i++)
        sim.tick(1);
    const lossAt10 = sim.burgLoss();
    strict_1.default.ok(lossAt10 > 0 && lossAt10 < 40000, `loss@10s ${lossAt10}`);
    // Come home mid-burglary: the burglar is discovered, loss frozen.
    sim.setPos(HOME_DOOR.x, HOME_DOOR.y, 'city');
    sim.tick(1);
    strict_1.default.equal(S.burg.active, false);
    strict_1.default.equal(S.thief.mode, 'flee');
    strict_1.default.equal(S.thief.crime, 'house');
    const frozenLoss = S.burg.loss;
    strict_1.default.ok(frozenLoss > 0 && frozenLoss <= 40000, `frozen ${frozenLoss}`);
    // Catch it: the frozen loss is charged + 500k house bounty.
    const cashBeforeCatch = S.cash;
    const cc = sim.catchThief();
    strict_1.default.equal(cc.ok, true, cc.msg);
    strict_1.default.equal(S.cash, cashBeforeCatch + 500000 - frozenLoss);
    strict_1.default.equal(S.fame, 10);
    assertReconciles(sim);
    // Second burglary: reset the 24h cooldown, let it complete (silent —
    // no guard pet, so the loss is only reported on the next return home).
    // The cap is 8% of cash AT burgStart — cash grew by the 500k bounty,
    // so the cap is now ~78.7k, not the original 40k.
    S.burg.cdUntil = 0;
    S.thief.cdUntil = 0;
    const cash2 = S.cash;
    const cap2 = Math.round(cash2 * 0.08);
    sim.burgStart();
    strict_1.default.equal(S.burg.cap, cap2);
    const total2 = S.burg.totalSec;
    sim.setPos(FAR.x, FAR.y, 'city');
    for (let i = 0; i < Math.ceil(total2) + 2; i++)
        sim.tick(1);
    strict_1.default.equal(S.burg.active, false);
    strict_1.default.equal(S.burg.report, cap2); // full loss (silent completion)
    // The thief revived to 'wander': cdUntil was reset to 0 for this second
    // burglary, and thiefTick revives a 'gone' thief once playSec >= cdUntil.
    strict_1.default.equal(S.thief.mode, 'wander');
    sim.setPos(HOME_DOOR.x, HOME_DOOR.y, 'city');
    sim.tick(1);
    strict_1.default.equal(S.burg.report, 0); // report note fired, cleared
    assertReconciles(sim);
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
      __reseed(777001);
      earn(5000000,'test','setup',undefined,0,'bank'); // ledger-backed: bank 5M, cash stays 500k
      __setPos(${FAR.x}, ${FAR.y}, 'city');
      burgStart();
      for (let i = 0; i < 10; i++) __tick(1);
      const hd = SRV.homeDoor();
      __setPos(hd.x, hd.y, 'city');
      __tick(1);
      const cc = SRV.catchThief();
      if (!cc.ok) throw new Error('catch: ' + cc.msg);
      S.burg.cdUntil = 0;
      S.thief.cdUntil = 0;
      burgStart();
      const total2 = S.burg.totalSec;
      __setPos(${FAR.x}, ${FAR.y}, 'city');
      for (let i = 0; i < Math.ceil(total2) + 2; i++) __tick(1);
      __setPos(hd.x, hd.y, 'city');
      __tick(1);
      __out = __proj(S);
    `);
        assertIdentity(fsP, htmlP);
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('identity: burglary with a guard pet (hold + alarm) matches HTML', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(777001);
    const S = sim.getState();
    sim.addItem('caro', 20);
    for (let i = 0; i < 16; i++)
        sim.petFeed('pet0');
    strict_1.default.equal(sim.adoptPet('pet0', 'home').ok, true);
    S.petAff.pet0.v = 100; // full affection → hold 10s
    strict_1.default.equal(sim.burgHoldFor(S.petAff.pet0), 10);
    strict_1.default.equal(sim.burgGuardPets().length, 1);
    sim.setPos(FAR.x, FAR.y, 'city');
    sim.burgStart();
    strict_1.default.equal(S.burg.holdSec, 10);
    strict_1.default.equal(S.burg.guarded, true);
    for (let i = 0; i < 5; i++)
        sim.tick(1); // still inside the hold → loss 0
    strict_1.default.equal(sim.burgLoss(), 0);
    sim.setPos(HOME_DOOR.x, HOME_DOOR.y, 'city');
    sim.tick(1); // burglar discovered, frozen loss 0
    strict_1.default.equal(S.burg.loss, 0);
    const cc = sim.catchThief();
    strict_1.default.equal(cc.ok, true, cc.msg);
    strict_1.default.equal(S.cash, 500000 + 500000); // bounty only, no loss
    assertReconciles(sim);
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
      __reseed(777001);
      SRV.addItem('caro', 20);
      for (let i = 0; i < 16; i++) SRV.petFeed('pet0');
      const ad = SRV.adoptPet('pet0', 'home'); if (!ad.ok) throw new Error('adopt: ' + ad.msg);
      S.petAff.pet0.v = 100;
      __setPos(${FAR.x}, ${FAR.y}, 'city');
      burgStart();
      for (let i = 0; i < 5; i++) __tick(1);
      const hd = SRV.homeDoor();
      __setPos(hd.x, hd.y, 'city');
      __tick(1);
      const cc = SRV.catchThief();
      if (!cc.ok) throw new Error('catch: ' + cc.msg);
      __out = __proj(S);
    `);
        assertIdentity(fsP, htmlP);
    }
    finally {
        restoreRandom();
    }
});
// ── 7. Jail / bail / fines ──────────────────────────────────────────────────
(0, node_test_1.test)('identity: arrest + bail + release match HTML', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(777001);
    const S = sim.getState();
    sim.earn(5000000, 'test', 'setup', undefined, 0, 'bank'); // ledger-backed: bank 5M, cash stays 500k
    S.thief.active = false; // no thief spawn draws during the 900 release ticks
    sim.setPos(HOME_DOOR.x, HOME_DOOR.y, 'city');
    sim.addWanted(3, 'test');
    strict_1.default.equal(S.wanted.lvl, 3);
    strict_1.default.equal(S.wanted.playSec, 14400);
    sim.arrest();
    strict_1.default.equal(S.jail.untilPlaySec, 1200); // 20 min of play-seconds
    strict_1.default.equal(S.jail.fine, 275000); // max(90k, 5% of 5.5M) = 275k
    strict_1.default.equal(S.cash, 500000 - 275000);
    strict_1.default.equal(S.wanted.lvl, 0);
    strict_1.default.equal(sim.bail(5).ok, true);
    strict_1.default.equal(S.jail.untilPlaySec, 900);
    strict_1.default.equal(sim.bail(0).ok, false);
    strict_1.default.equal(sim.bail(100).ok, false); // > 15 min remaining
    for (let i = 0; i < 900; i++)
        sim.tick(1);
    strict_1.default.equal(S.jail, null); // released
    assertReconciles(sim);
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
      __reseed(777001);
      earn(5000000,'test','setup',undefined,0,'bank'); // ledger-backed: bank 5M, cash stays 500k
      S.thief.active = false;
      const hd = SRV.homeDoor();
      __setPos(hd.x, hd.y, 'city');
      // VH jail 3-choice: the harness never boots GAME, so SRV.onTeleport
      // is unwired by default — wire it like GAME.boot (L4170) so the
      // HTML side teleports to the cell on arrest and to the release spot
      // on release, exactly as the real game does (WORLD.teleport L2816).
      // Without this the HTML player stays at the home door (never away
      // from home, so burgTick never rolls) and the weather/RNG stream
      // diverges from the FS, which teleports in the Sim itself.
      SRV.onTeleport = w => { if (w === 'jail') SRV.setPos(WORLD.jailSpot.x, WORLD.jailSpot.y, 'city'); else if (w === 'release') SRV.setPos(WORLD.releaseSpot.x, WORLD.releaseSpot.y, 'city'); };
      SRV.addWanted(3, 'test');
      SRV.arrest();
      const b5 = SRV.bail(5); if (!b5.ok) throw new Error('bail: ' + b5.msg);
      for (let i = 0; i < 900; i++) __tick(1);
      __out = __proj(S);
    `);
        assertIdentity(fsP, htmlP);
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('identity: fineFor + surrenderFine match HTML', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(777001);
    const S = sim.getState();
    sim.earn(5000000, 'test', 'setup', undefined, 0, 'bank'); // ledger-backed: bank 5M, cash stays 500k
    strict_1.default.equal(sim.fineFor(1, false), 275000);
    strict_1.default.equal(sim.fineFor(10, false), 300000);
    strict_1.default.equal(sim.fineFor(20, false), 500000); // cap
    strict_1.default.equal(sim.fineFor(2, true), 412500); // 1.5x surrender
    sim.addWanted(2, 'test');
    const r = sim.surrenderFine();
    strict_1.default.equal(r.ok, true, r.msg);
    strict_1.default.equal(S.cash, 500000 - 412500);
    strict_1.default.equal(S.wanted.lvl, 0);
    strict_1.default.equal(sim.surrenderFine().ok, false); // no longer wanted
    assertReconciles(sim);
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
      __reseed(777001);
      earn(5000000,'test','setup',undefined,0,'bank'); // ledger-backed: bank 5M, cash stays 500k
      SRV.addWanted(2, 'test');
      const r = SRV.surrenderFine();
      if (!r.ok) throw new Error('surrender: ' + r.msg);
      __out = __proj(S);
    `);
        assertIdentity(fsP, htmlP);
    }
    finally {
        restoreRandom();
    }
});
// ── 8. Player crime actions ─────────────────────────────────────────────────
(0, node_test_1.test)('identity: pickpocket + stealVehicle + fight match HTML', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(777001);
    const S = sim.getState();
    sim.setPos(FAR.x, FAR.y, 'city');
    setLvFs(sim, null, 'kheotay', 5);
    // Police distance is read from the HTML side (same player position) so
    // both sides use the identical value.
    const ctx = loadHtmlGame(HTML_PATH);
    const pd = runHtml(ctx, PROJ_FN + `
    WORLD.build();
    __reseed(1001); __setNow(${T0});
    SRV.newState('Test');
    const S = SRV.S();
    Object.assign(S.stats, {energy:100, hunger:100, thirst:100, mood:100, health:100, hygiene:100, stamina:100});
    S.home.type = 'owned'; S.home.sublet = false;
    __setPos(${FAR.x}, ${FAR.y}, 'city');
    __out = WORLD.policeDist();
  `);
    strict_1.default.ok(pd > 6, `policeDist ${pd} must be > 6 at FAR`);
    sim.setPoliceDist(pd);
    const pp = sim.pickpocket('bot1');
    strict_1.default.equal(typeof pp.ok, 'boolean');
    const sv1 = sim.stealVehicle(true);
    strict_1.default.equal(sv1.ok, true, sv1.msg);
    strict_1.default.equal(S.hot, 1);
    strict_1.default.equal(S.inv.xemay_hot, 1);
    fakeNow += 300000; // 5 min: vehicle cooldown expires
    const sv2 = sim.stealVehicle(false);
    strict_1.default.equal(sv2.ok, false); // lock jammed, alarm
    strict_1.default.equal(S.hot, 1); // no second bike
    const f1 = sim.fight('Bot', true);
    strict_1.default.equal(f1.ok, true, f1.msg);
    const f2 = sim.fight('Bot', false);
    strict_1.default.equal(f2.ok, false);
    assertReconciles(sim);
    const fsP = fsProj(sim);
    try {
        const htmlP = runHtml(ctx, PROJ_FN + `
      __reseed(777001);
      const S = SRV.S();
      S.skills.kheotay = { lv: 5, xp: 0 };
      const pp = SRV.pickpocket('bot1');
      const sv1 = SRV.stealVehicle(true);
      if (!sv1.ok) throw new Error('stealVehicle: ' + sv1.msg);
      __setNow(__now() + 300000);
      const sv2 = SRV.stealVehicle(false);
      const f1 = SRV.fight('Bot', true);
      const f2 = SRV.fight('Bot', false);
      __out = __proj(S);
    `);
        assertIdentity(fsP, htmlP);
    }
    finally {
        restoreRandom();
    }
});
// ── 9. Crime-rate harness (300 game-hours, FS-only) ─────────────────────────
// The thief rolls once per game-hour while wandering in the city. The
// player sits at home (no burglary rolls, no discovery — 51 tiles away),
// the thief stays at a far non-safe POI. Expected: pet 0.150, pickpocket
// 0.107, vehicle 0.053 of hours (the spec numbers are the HTML harness's
// observed rates over 300 hours).
(0, node_test_1.test)('crime-rate: 300 game-hours match spec (pet .150 / pp .107 / veh .053)', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(777001);
    const S = sim.getState();
    sim.thiefSpawn();
    S.thief.x = FAR.x;
    S.thief.y = FAR.y;
    sim.setPos(HOME_DOOR.x, HOME_DOOR.y, 'city');
    const HOURS = 300;
    // 1 game-hour = 1 real minute = 60 ticks of tick(1) (MPM()=1: each tick
    // advances the game clock by 1 game-minute).
    for (let i = 0; i < HOURS * 60; i++)
        sim.tick(1);
    const att = S.thief.attempts;
    const suc = S.thief.successes;
    const total = (att.pet || 0) + (att.pickpocket || 0) + (att.vehicle || 0);
    const rPet = (att.pet || 0) / HOURS;
    const rPp = (att.pickpocket || 0) / HOURS;
    const rVeh = (att.vehicle || 0) / HOURS;
    console.log(`crime-rate 300h: pet ${att.pet || 0} (${rPet.toFixed(3)}) / pp ${att.pickpocket || 0} (${rPp.toFixed(3)}) / veh ${att.vehicle || 0} (${rVeh.toFixed(3)}) / total rolls ${total}`);
    console.log(`success rates: pet ${((suc.pet || 0) / (att.pet || 1)).toFixed(3)} (spec .72) / pp ${((suc.pickpocket || 0) / (att.pickpocket || 1)).toFixed(3)} (spec .70) / veh ${((suc.vehicle || 0) / (att.vehicle || 1)).toFixed(3)} (spec .60)`);
    // ~300 rolls happened (one per game-hour); ~30% of them are crimes.
    strict_1.default.ok(total >= 70 && total <= 110, `total crime attempts ${total} (expect ~90, 30% of 300 rolls)`);
    strict_1.default.equal(S.thief.mode, 'wander');
    strict_1.default.equal(S.burg.active, false);
    strict_1.default.equal(S.burg.cdUntil, 0); // no burglary ever rolled (player at home)
    // Attempt rates within binomial noise of the spec.
    strict_1.default.ok(rPet >= 0.10 && rPet <= 0.20, `pet rate ${rPet}`);
    strict_1.default.ok(rPp >= 0.06 && rPp <= 0.15, `pickpocket rate ${rPp}`);
    strict_1.default.ok(rVeh >= 0.02 && rVeh <= 0.09, `vehicle rate ${rVeh}`);
    // Success rates within noise of the spec (0.72 / 0.70 / 0.60).
    strict_1.default.ok(Math.abs((suc.pet || 0) / (att.pet || 1) - 0.72) <= 0.15, 'pet success rate');
    strict_1.default.ok(Math.abs((suc.pickpocket || 0) / (att.pickpocket || 1) - 0.70) <= 0.15, 'pp success rate');
    strict_1.default.ok(Math.abs((suc.vehicle || 0) / (att.vehicle || 1) - 0.60) <= 0.20, 'vehicle success rate');
    assertReconciles(sim);
    restoreRandom();
});
// ── 10. Runaway ─────────────────────────────────────────────────────────────
(0, node_test_1.test)('identity: pet runaway (affection 0 at home) matches HTML', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(777001);
    const S = sim.getState();
    S.thief.active = false; // no thief spawn draws during the ticks
    sim.addItem('caro', 20);
    for (let i = 0; i < 16; i++)
        sim.petFeed('pet0');
    strict_1.default.equal(sim.adoptPet('pet0', 'home').ok, true);
    S.petAff.pet0.v = 5; // 2/hour decay at home → 0 after 3 hours
    sim.setPos(HOME_DOOR.x, HOME_DOOR.y, 'city');
    sim.tick(60);
    strict_1.default.equal(S.petAff.pet0.owned, true);
    sim.tick(60);
    sim.tick(60);
    strict_1.default.equal(S.petAff.pet0.owned, false); // ran away
    strict_1.default.equal(S.petAff.pet0.mode, null);
    strict_1.default.equal(S.petAff.pet0.v, 10);
    strict_1.default.equal(S.petAff.pet0.hunger, 100);
    strict_1.default.equal(S.petRespawn.filter(r => r.petId === 'pet0').length, 0); // entry cancelled
    strict_1.default.equal(sim.wildPets().some(p => p.id === 'pet0'), true); // back in the wild
    assertReconciles(sim);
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
      __reseed(777001);
      S.thief.active = false;
      SRV.addItem('caro', 20);
      for (let i = 0; i < 16; i++) SRV.petFeed('pet0');
      const ad = SRV.adoptPet('pet0', 'home'); if (!ad.ok) throw new Error('adopt: ' + ad.msg);
      S.petAff.pet0.v = 5;
      const hd = SRV.homeDoor();
      __setPos(hd.x, hd.y, 'city');
      __tick(60); __tick(60); __tick(60);
      __out = __proj(S);
    `);
        assertIdentity(fsP, htmlP);
    }
    finally {
        restoreRandom();
    }
});
// ── 11. Respawn (600 real play-seconds) ─────────────────────────────────────
(0, node_test_1.test)('identity: pet respawn 600s after adoption matches HTML', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(777001);
    const S = sim.getState();
    S.thief.active = false; // no thief spawn draws during the 600 ticks
    sim.addItem('caro', 20);
    for (let i = 0; i < 16; i++)
        sim.petFeed('pet0');
    strict_1.default.equal(sim.adoptPet('pet0', 'follow').ok, true);
    strict_1.default.equal(sim.wildPets().length, 5);
    sim.setPos(HOME_DOOR.x, HOME_DOOR.y, 'city');
    for (let i = 0; i < 600; i++)
        sim.tick(1); // 600 real play-seconds
    strict_1.default.equal(S.petRespawn.length, 0);
    strict_1.default.equal(sim.wildPets().length, 6);
    const repl = sim.wildPets().find(p => p.id.startsWith('petR'));
    strict_1.default.ok(repl, 'a replacement pet spawned');
    strict_1.default.equal(repl.name, 'Miu'); // first unused cat name
    strict_1.default.equal(repl.species, 'cat');
    strict_1.default.equal(repl.zoneId, 'Z32');
    strict_1.default.ok(world_js_1.PET_COLS.includes(sim.getState().petExtra[0].col), 'replacement colour from the pool');
    assertReconciles(sim);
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
      __reseed(777001);
      S.thief.active = false;
      SRV.addItem('caro', 20);
      for (let i = 0; i < 16; i++) SRV.petFeed('pet0');
      const ad = SRV.adoptPet('pet0', 'follow'); if (!ad.ok) throw new Error('adopt: ' + ad.msg);
      const hd = SRV.homeDoor();
      __setPos(hd.x, hd.y, 'city');
      for (let i = 0; i < 600; i++) __tick(1);
      WORLD.petRespawnTick(); // HTML runs this per frame in WORLD.update
      __out = __proj(S);
    `);
        assertIdentity(fsP, htmlP);
    }
    finally {
        restoreRandom();
    }
});
// ── 12. No-name thief presentation ──────────────────────────────────────────
(0, node_test_1.test)('thief has NO name/look field in the save; look is a seeded pedestrian look', () => {
    const TOPS = ['tee_white', 'tee_red', 'tee_blue', 'tee_black', 'tee_green', 'shirt_blue', 'shirt_stripe', 'hoodie_gray', 'hoodie_yellow', 'aodai_white', 'aodai_red'];
    const BOTTOMS = ['jeans_blue', 'pants_black', 'shorts_khaki', 'skirt_black'];
    const ACCS = [undefined, 'nonla', 'cap', 'glasses', 'helmet', 'scarf'];
    const validLook = (look) => {
        if (!look)
            return false;
        return TOPS.includes(look.top) && BOTTOMS.includes(look.bottom) && ACCS.includes(look.acc) &&
            look.skin >= 0 && look.skin <= 5 && look.hair >= 0 && look.hair <= 5 && look.hairC >= 0 && look.hairC <= 5;
    };
    seedFsRandom(777001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(777001);
    sim.thiefSpawn();
    // No name anywhere in the saved thief state.
    strict_1.default.equal('name' in sim.getState().thief, false);
    strict_1.default.equal(JSON.stringify(sim.getState().thief).includes('"name"'), false);
    const look1 = sim.thiefLook();
    strict_1.default.ok(validLook(look1), 'look is a random pedestrian look: ' + JSON.stringify(look1));
    // Deterministic: same seed + same name/playSec/catches → same look.
    const { sim: sim2 } = freshSim();
    seedFsRandom(777001);
    sim2.thiefSpawn();
    strict_1.default.deepEqual(sim2.thiefLook(), look1);
    // Red name plate rule: hidden while wandering, shown only when fleeing.
    strict_1.default.equal(sim.getState().thief.mode, 'wander');
    sim.thiefDiscover('pet');
    strict_1.default.equal(sim.getState().thief.mode, 'flee');
    restoreRandom();
});
// ── 13. Thief movement (FS-only behavioural) ────────────────────────────────
(0, node_test_1.test)('thiefMove: wander 2.2 t/s, flee 3.5 t/s, auto-catch <1, escape >22/60s', () => {
    seedFsRandom(777001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(777001);
    const S = sim.getState();
    sim.thiefSpawn();
    const x0 = S.thief.x, y0 = S.thief.y;
    sim.setPos(HOME_DOOR.x, HOME_DOOR.y, 'city');
    for (let i = 0; i < 10; i++)
        sim.thiefMove(1);
    strict_1.default.equal(S.thief.mode, 'wander');
    strict_1.default.ok(Math.hypot(S.thief.x - x0, S.thief.y - y0) > 5, 'thief wandered away from its spawn');
    // Auto-catch: fleeing thief within 1 tile of the player is caught.
    sim.thiefDiscover('pet');
    sim.setPos(S.thief.x + 0.5, S.thief.y, 'city');
    sim.thiefMove(0.1);
    strict_1.default.equal(S.thief.mode, 'gone');
    strict_1.default.equal(S.fame, 10);
    strict_1.default.ok(S.cash >= 500000 + 300000, 'bounty paid');
    // Escape: >22 tiles for 3s.
    const { sim: sim2 } = freshSim();
    seedFsRandom(777001);
    const S2 = sim2.getState();
    sim2.thiefSpawn();
    sim2.thiefDiscover('pet');
    sim2.setPos(S2.thief.x + 30, S2.thief.y, 'city');
    for (let i = 0; i < 4; i++)
        sim2.thiefMove(1);
    strict_1.default.equal(S2.thief.mode, 'gone');
    strict_1.default.equal(S2.fame, 0); // no bounty on escape
    // Escape: 60s of fleeing without being caught (player keeps 10 tiles away).
    const { sim: sim3 } = freshSim();
    seedFsRandom(777001);
    const S3 = sim3.getState();
    sim3.thiefSpawn();
    sim3.thiefDiscover('pet');
    sim3.setPos(S3.thief.x + 10, S3.thief.y, 'city');
    for (let i = 0; i < 30; i++) {
        sim3.thiefMove(1);
        if (S3.thief.mode !== 'flee')
            break;
        sim3.setPos(S3.thief.x + 10, S3.thief.y, 'city'); // keep 10 tiles away
    }
    strict_1.default.equal(S3.thief.mode, 'flee', 'still fleeing at 30s');
    for (let i = 0; i < 35; i++) {
        sim3.thiefMove(1);
        if (S3.thief.mode !== 'flee')
            break;
        sim3.setPos(S3.thief.x + 10, S3.thief.y, 'city');
    }
    strict_1.default.equal(S3.thief.mode, 'gone', 'escaped after 60s of fleeing');
    strict_1.default.equal(S3.fame, 0);
    restoreRandom();
});
// ── 14. Dog bark (FS-only behavioural) ──────────────────────────────────────
// The HTML's bark check lives in WORLD.update (per frame); the FS exposes
// checkDogBark() for the server frame loop. Behaviour verified here.
(0, node_test_1.test)('dog barks at police <8 tiles (30s cooldown per dog)', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim, notes } = freshSim();
    seedFsRandom(777001);
    const S = sim.getState();
    S.thief.active = false;
    sim.addItem('caro', 20);
    for (let i = 0; i < 16; i++)
        sim.petFeed('pet1'); // Cún Vàng (dog)
    strict_1.default.equal(sim.adoptPet('pet1', 'follow').ok, true);
    sim.setPos(HOME_DOOR.x, HOME_DOOR.y, 'city');
    sim.setPoliceDist(5);
    sim.checkDogBark();
    strict_1.default.equal(notes.filter(n => n.msg.includes('sủa vang')).length, 1);
    sim.checkDogBark(); // inside the 30s cooldown — silent
    strict_1.default.equal(notes.filter(n => n.msg.includes('sủa vang')).length, 1);
    for (let i = 0; i < 31; i++)
        sim.tick(1);
    sim.checkDogBark();
    strict_1.default.equal(notes.filter(n => n.msg.includes('sủa vang')).length, 2);
    sim.setPoliceDist(20); // police far away — silent
    for (let i = 0; i < 31; i++)
        sim.tick(1);
    sim.checkDogBark();
    strict_1.default.equal(notes.filter(n => n.msg.includes('sủa vang')).length, 2);
    restoreRandom();
});
