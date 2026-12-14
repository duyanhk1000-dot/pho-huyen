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
// P4 harness — market + own shop + fame + late-game sinks (mkHour/mkTick,
// bot listings, buy/sell + mkBudget/bizBudget, 5% tax, listing fees, price
// limits, 80 items + profession chips, haggle, BIZ_MENU 13, shop hours /
// upgrade / branch, fame ranks/perks + MAX stacking, Tết/weekend demand,
// car/apartments/villa/auction/lottery/donations/wealth tax, econ table).
// Drives the real Sim class and proves, against the HTML game (loaded in a
// vm with the same seeded RNG + the same fake clock), that P4 logic is
// identical where a number is locked.
// Run: npm test (in packages/shared).
//
// Method note: the P2/P3 harnesses stubbed `mkHour`/`eventDaily` in the
// HTML vm because the FS versions were stubs. P4 implements them for real,
// so the stubs are REMOVED from p2/p3 and this harness runs both sides
// un-stubbed — the RNG streams must stay aligned draw-by-draw (verified by
// the 7-day integration identity test at the end).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const fs = __importStar(require("node:fs"));
const vm = __importStar(require("node:vm"));
const index_js_1 = require("../src/index.js");
const items_js_1 = require("../src/items.js");
const jobs_js_1 = require("../src/jobs.js");
const clothes_js_1 = require("../src/clothes.js");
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
// ── HTML game loader (stub DOM + vm, copied from p2/p3.test.ts) ─────────────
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
// ── Projection: the P1–P3 slice + the P4 systems ────────────────────────────
// RNG-only keys (uid strings, savedAt) are excluded; wall-clock fields
// (t0, nextBot) are compared because both sides share the fake clock.
const PROJ_FN = `
function __setPos(x, y) {
  SRV.setPos(x, y, 'city');
  if (!WORLD.scene) WORLD.scene = WORLD.city;
  if (!WORLD.player) WORLD.player = {x:8.5,y:31.5,fd:true,fl:false,anim:0,moving:false};
  WORLD.player.x = x; WORLD.player.y = y;
}
function __tick(n) { SRV.playTick(n); SRV.tick(n); }
function __stripEmpty(o) {
  const out = {};
  for (const k in o) { if (!(o[k].lv === 1 && o[k].xp === 0)) out[k] = o[k]; }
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
    econHist: JSON.parse(JSON.stringify(S.econHist)),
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
    fame: S.fame, buff: JSON.parse(JSON.stringify(S.buff)),
    gossipUntil: S.gossipUntil,
    // ── P4 ──
    mkBudget: S.mkBudget, bizBudget: S.bizBudget,
    mk: { listings: S.mk.listings.map(l => ({ seller: l.seller, sellerName: l.sellerName, kind: l.kind, ref: l.ref, name: l.name, price: l.price, qty: l.qty, status: l.status, created: l.created })) },
    biz: {
      owned: S.biz.owned, name: S.biz.name, open: S.biz.open, upg: S.biz.upg,
      rep: __r6(S.biz.rep), rev: S.biz.rev, dayRev: S.biz.dayRev, sales: S.biz.sales,
      cost: S.biz.cost, wages: S.biz.wages,
      stock: JSON.parse(JSON.stringify(S.biz.stock)),
      price: JSON.parse(JSON.stringify(S.biz.price)),
      staff: S.biz.staff.map(s => ({ name: s.name, wage: s.wage, skill: s.skill })),
      cands: S.biz.cands.map(c => ({ name: c.name, wage: c.wage, skill: c.skill })),
      log: JSON.parse(JSON.stringify(S.biz.log)),
    },
    assets: S.assets.map(a => ({ creator: a.creator, creatorName: a.creatorName, name: a.name, grid: a.grid, status: a.status, ver: a.ver, created: a.created })),
    licenses: JSON.parse(JSON.stringify(S.licenses)),
    subs: S.subs.map(s => ({ name: s.name, state: s.state, t0: s.t0, fee: s.fee, reason: s.reason })),
    reports: S.reports.map(r => ({ kind: r.kind, target: r.target, name: r.name, reason: r.reason, status: r.status, day: r.day })),
    audit: JSON.parse(JSON.stringify(S.audit)),
    swaps: (S.swaps || []).map(o => ({ type: o.type, item: o.item, q: o.q, price: o.price, want: o.want, wq: o.wq, bot: o.bot, done: o.done })),
    swapDay: S.swapDay,
    ev: S.ev ? {
      lots: S.ev.lots.map(l => ({ day: l.day, kind: l.kind, ref: l.ref, name: l.name, e: l.e, value: l.value, super: l.super, start: l.start, end: l.end, bid: l.bid, bidder: l.bidder, limits: l.limits, nextBot: l.nextBot, done: l.done, out: l.out })),
      contest: S.ev.contest ? { day: S.ev.contest.day, theme: S.ev.contest.theme, entries: S.ev.contest.entries.map(e => ({ id: e.id, name: e.name, grid: e.grid, score: e.score })), mine: S.ev.contest.mine ? { name: S.ev.contest.mine.name, grid: S.ev.contest.mine.grid } : null, judged: S.ev.contest.judged, result: S.ev.contest.result ? { prize: S.ev.contest.result.prize, list: S.ev.contest.result.list.map(x => ({ name: x.name, score: x.score, me: x.me, rank: x.rank })) } : null } : null,
      last: S.ev.last ? { day: S.ev.last.day, theme: S.ev.last.theme, judged: S.ev.last.judged } : null,
    } : null,
    lastEvDay: S.lastEvDay,
    home: JSON.parse(JSON.stringify(S.home)),
    apts: S.apts, branch2: JSON.parse(JSON.stringify(S.branch2)),
    fameDonated: S.fameDonated, sponsorWeek: S.sponsorWeek,
    auctionWon: JSON.parse(JSON.stringify(S.auctionWon)),
    pawn: S.pawn.map(p => ({ item: p.item, loan: p.loan, fee: p.fee, due: p.due })),
    wardrobe: JSON.parse(JSON.stringify(S.wardrobe)),
    // HTML newState leaves look as {design:null} and the renderer falls
    // back lazily (tee_white/jeans_blue); the FS newState normalizes
    // eagerly. Compare the NORMALIZED look on both sides (P1 deviation,
    // equivalent at render; save-shape parity is a P7 concern).
    look: { skin: (S.look.skin || 0), hair: (S.look.hair || 0), hairC: (S.look.hairC || 0), top: (S.look.top || 'tee_white'), bottom: (S.look.bottom || 'jeans_blue'), acc: (S.look.acc || undefined), design: (S.look.design || null) },
    flags: JSON.parse(JSON.stringify(S.flags)),
    // Xo so (2026-12-03): NOT projected - the FS replaced the HTML veso lottery; see lotto.test.ts.
    tradeCd: JSON.parse(JSON.stringify(S.tradeCd)),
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
        econHist: JSON.parse(JSON.stringify(S.econHist)),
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
        fame: S.fame, buff: JSON.parse(JSON.stringify(S.buff)),
        gossipUntil: S.gossipUntil,
        mkBudget: S.mkBudget, bizBudget: S.bizBudget,
        mk: { listings: S.mk.listings.map(l => ({ seller: l.seller, sellerName: l.sellerName, kind: l.kind, ref: l.ref, name: l.name, price: l.price, qty: l.qty, status: l.status, created: l.created })) },
        biz: {
            owned: S.biz.owned, name: S.biz.name, open: S.biz.open, upg: S.biz.upg,
            rep: r6(S.biz.rep), rev: S.biz.rev, dayRev: S.biz.dayRev, sales: S.biz.sales,
            cost: S.biz.cost, wages: S.biz.wages,
            stock: JSON.parse(JSON.stringify(S.biz.stock)),
            price: JSON.parse(JSON.stringify(S.biz.price)),
            staff: S.biz.staff.map(s => ({ name: s.name, wage: s.wage, skill: s.skill })),
            cands: S.biz.cands.map(c => ({ name: c.name, wage: c.wage, skill: c.skill })),
            log: JSON.parse(JSON.stringify(S.biz.log)),
        },
        assets: S.assets.map(a => ({ creator: a.creator, creatorName: a.creatorName, name: a.name, grid: a.grid, status: a.status, ver: a.ver, created: a.created })),
        licenses: JSON.parse(JSON.stringify(S.licenses)),
        subs: S.subs.map(s => ({ name: s.name, state: s.state, t0: s.t0, fee: s.fee, reason: s.reason })),
        reports: S.reports.map(r => ({ kind: r.kind, target: r.target, name: r.name, reason: r.reason, status: r.status, day: r.day })),
        audit: JSON.parse(JSON.stringify(S.audit)),
        swaps: (S.swaps || []).map(o => ({ type: o.type, item: o.item, q: o.q, price: o.price, want: o.want, wq: o.wq, bot: o.bot, done: o.done })),
        swapDay: S.swapDay,
        ev: S.ev ? {
            lots: S.ev.lots.map(l => ({ day: l.day, kind: l.kind, ref: l.ref, name: l.name, e: l.e, value: l.value, super: l.super, start: l.start, end: l.end, bid: l.bid, bidder: l.bidder, limits: l.limits, nextBot: l.nextBot, done: l.done, out: l.out })),
            contest: S.ev.contest ? { day: S.ev.contest.day, theme: S.ev.contest.theme, entries: S.ev.contest.entries.map(e => ({ id: e.id, name: e.name, grid: e.grid, score: e.score })), mine: S.ev.contest.mine ? { name: S.ev.contest.mine.name, grid: S.ev.contest.mine.grid } : null, judged: S.ev.contest.judged, result: S.ev.contest.result ? { prize: S.ev.contest.result.prize, list: S.ev.contest.result.list.map(x => ({ name: x.name, score: x.score, me: x.me, rank: x.rank })) } : null } : null,
            last: S.ev.last ? { day: S.ev.last.day, theme: S.ev.last.theme, judged: S.ev.last.judged } : null,
        } : null,
        lastEvDay: S.lastEvDay,
        home: JSON.parse(JSON.stringify(S.home)),
        apts: S.apts, branch2: JSON.parse(JSON.stringify(S.branch2)),
        fameDonated: S.fameDonated, sponsorWeek: S.sponsorWeek,
        auctionWon: JSON.parse(JSON.stringify(S.auctionWon)),
        pawn: S.pawn.map(p => ({ item: p.item, loan: p.loan, fee: p.fee, due: p.due })),
        wardrobe: JSON.parse(JSON.stringify(S.wardrobe)),
        look: (0, clothes_js_1.normalizeLook)(S.look),
        flags: JSON.parse(JSON.stringify(S.flags)),
        // Xo so (2026-12-03): NOT projected - the FS replaced the HTML veso lottery; see lotto.test.ts.
        tradeCd: JSON.parse(JSON.stringify(S.tradeCd)),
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
// Rename (2026-12-03): Virtual Hanoi → Phố Huyện. The FS renamed its
// player-facing display strings, but the HTML game still carries the old
// Hanoi names. The identity tests drive the HTML game for the expected
// state, so translate the HTML side's old names to the new ones before
// comparing. Applied to BOTH sides: the FS side can also carry old names
// when it deserialized an HTML save (cross-load). Deliberate, documented
// divergence — not a parity bug.
const RENAME_HTML_TO_PHO_HUYEN = [
    ['Áo Phố Cổ', 'Áo Phố Xưa'],
    ['Phố cổ Hà Nội', 'Phố cổ'],
    ['Mùa thu Hà Nội', 'Mùa thu Phố Huyện'],
    ['Bình gốm cổ Bát Tràng', 'Bình gốm cổ Làng Gốm'],
    ['Xe máy Thành Công', 'Xe máy Thịnh Vượng'],
    ['Nhà máy cơ khí Thành Công', 'Nhà máy cơ khí Thịnh Vượng'],
    ['Trà chanh Phố Cổ', 'Trà chanh Phố Xưa'],
    ['Người Hà Nội gốc', 'Người ở phố'],
    ['Hiệp sĩ Hà Nội', 'Hiệp sĩ Phố Huyện'],
    ['Huyền thoại phố cổ', 'Huyền thoại Phố Huyện'],
    ['Khu Tập Thể Mai Lâm', 'Khu Tập Thể An Hòa'],
    ['Phố Cổ Thợ Bạc', 'Phố Cổ Thợ Đồng'],
    ['Chung Cư Hạ Đình', 'Chung Cư An Bình'],
    ['Xưởng Cơ Khí Thành Công', 'Xưởng Cơ Khí Thịnh Vượng'],
    ['Phố Hàng Giấy', 'Phố Giấy Dó'],
    ['Phố Hàng Nón', 'Phố Nón Lá'],
    ['Phố Cầu Gỗ', 'Phố Cầu Đá'],
    ['Phố Hàng Bột', 'Phố Bột Gạo'],
    ['Phố Lò Rèn', 'Phố Bánh Mỳ'],
    ['Phố Hàng Gà', 'Phố Chợ Gà'],
    ['Phố Thợ Bạc', 'Phố Thợ Đồng'],
];
function renameHtmlNames(v) {
    if (typeof v === 'string') {
        let s = v;
        for (const [oldN, newN] of RENAME_HTML_TO_PHO_HUYEN)
            s = s.split(oldN).join(newN);
        return s;
    }
    if (Array.isArray(v))
        return v.map(renameHtmlNames);
    if (v && typeof v === 'object') {
        const o = {};
        for (const k of Object.keys(v))
            o[k] = renameHtmlNames(v[k]);
        return o;
    }
    return v;
}
function assertIdentity(fsP, htmlP) {
    const fsN = renameHtmlNames(JSON.parse(JSON.stringify(fsP)));
    const htmlN = renameHtmlNames(JSON.parse(JSON.stringify(htmlP)));
    // Deliberate divergence (user order 2026-12-03): FS botBudgetPerDay is
    // 1,000,000/day (500k biz + 500k mk) vs the HTML's 600,000/day (300k +
    // 300k). Normalize the daily budgets out of the identity comparison.
    fsN.bizBudget = htmlN.bizBudget = 0;
    fsN.mkBudget = htmlN.mkBudget = 0;
    // Fishing redesign (2026-12-03): the 3 new fish get weekend demand 1.15
    // in the FS (WK_FRESH) but do not exist in the HTML — normalize them out
    // of the identity comparison (their demand is asserted FS-side in the
    // seasonTick test / fishing-redesign.test.ts).
    if (fsN.demand) {
        delete fsN.demand.cadiec;
        delete fsN.demand.catram;
        delete fsN.demand.cahoi;
    }
    // Fishing tuning C10 (user order 2026-12-04): fish ref prices were cut
    // ~60%, a deliberate divergence from the HTML. Normalize every value
    // derived from a fish ref price: market listings priced from ref, and
    // swap offers whose price / want-quantity follow the price ratio.
    const FISH = new Set(['caro', 'cachep', 'cadiec', 'catre', 'catram', 'caloc', 'cahoi', 'cavang']);
    for (const n of [fsN, htmlN]) {
        if (n.mk?.listings)
            for (const l of n.mk.listings)
                if (FISH.has(l.ref))
                    l.price = 0;
        if (n.swaps)
            for (const o of n.swaps)
                if (FISH.has(o.item) || FISH.has(o.want)) {
                    o.price = 0;
                    o.wq = 0;
                }
    }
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
    // Deliberate divergence (user order 2026-12-04 22:33): Tet moved to
    // the end of spring in the FS (days 40-45 of each 60-day year) while
    // the HTML keeps its 30-day cycle (days 25-30). The 4 Tet dish demands
    // are therefore expected to differ — normalize them out. The FS Tet
    // pinning itself is asserted in p1.test.ts (day 40).
    for (const n of [fsN, htmlN]) {
        if (n.demand) {
            delete n.demand.comcakho;
            delete n.demand.xoica;
            delete n.demand.bunca;
            delete n.demand.canhchua;
        }
    }
    try {
        strict_1.default.deepEqual(fsN, htmlN);
    }
    catch (e) {
        const diffKeys = (a, b, path, out) => {
            if (a === b)
                return;
            if (a && b && typeof a === 'object' && typeof b === 'object') {
                const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
                for (const k of keys)
                    diffKeys(a[k], b[k], path + '.' + k, out);
            }
            else
                out.push(path + ' FS=' + JSON.stringify(a) + ' HTML=' + JSON.stringify(b));
        };
        const out = [];
        diffKeys(fsN, htmlN, '', out);
        console.log('IDENTITY DIFF:\n' + out.slice(0, 20).join('\n'));
        throw e;
    }
}
// Home door (Z20) and the Z11 lot-2 corner (near the shop, rep bonus zone).
const HOME_DOOR = (() => { const p = (0, world_js_1.poiPos)('home'); return { x: p.x, y: p.y + 1 }; })();
const Z11_CENTRE = (() => { const o = (0, world_js_1.zoneOrigin)('Z11'); return { x: o.x + 8, y: o.y + 6 }; })();
const Z12_CENTRE = (() => { const o = (0, world_js_1.zoneOrigin)('Z12'); return { x: o.x + 8, y: o.y + 6 }; })();
// Shared driver prelude: build the world, reseed, set the fake clock,
// create a fresh state with full stats and an owned home (no rent).
const DRIVER_PRELUDE = `
  WORLD.build();
  __reseed(1001); __setNow(${T0});
  SRV.newState('Test');
  const S = SRV.S();
  Object.assign(S.stats, {energy:100, hunger:100, thirst:100, mood:100, health:100, hygiene:100, stamina:100});
  S.home.type = 'owned'; S.home.sublet = false;
`;
// Walk the quest chain with real events (same sequence as the P1 harness):
// t1 talk → t2 eat → t3 deposit → t4 ship → t5 sleep → t6 anyjob →
// c2 deposit 5M → c3 harvest 800 → c4 fish 60 → c5 craft 20 → c6 ship 60 →
// c7 haggle 10 → c8 sleep 14. Stops with c1 active (not claimed).
function walkToC1(sim) {
    const ev = (a, b, n = 1) => sim.event(a, b, n);
    ev('talk', 'lan');
    strict_1.default.equal(sim.claimQuest('t1').ok, true);
    ev('eat', 'x');
    strict_1.default.equal(sim.claimQuest('t2').ok, true);
    ev('deposit', 'bank', 200000);
    strict_1.default.equal(sim.claimQuest('t3').ok, true);
    ev('ship', 'ok', 1);
    strict_1.default.equal(sim.claimQuest('t4').ok, true);
    ev('sleep', 'home', 1);
    strict_1.default.equal(sim.claimQuest('t5').ok, true);
    ev('anyjob', 'worker', 1);
    strict_1.default.equal(sim.claimQuest('t6').ok, true);
    ev('deposit', 'bank', 5000000);
    strict_1.default.equal(sim.claimQuest('c2').ok, true);
    ev('harvest', 'rau', 800);
    strict_1.default.equal(sim.claimQuest('c3').ok, true);
    ev('fish', 'ca_ro', 60);
    strict_1.default.equal(sim.claimQuest('c4').ok, true);
    ev('craft', 'x', 20);
    strict_1.default.equal(sim.claimQuest('c5').ok, true);
    ev('ship', 'ok', 60);
    strict_1.default.equal(sim.claimQuest('c6').ok, true);
    ev('haggle', 'x', 10);
    strict_1.default.equal(sim.claimQuest('c7').ok, true);
    ev('sleep', 'home', 14);
    strict_1.default.equal(sim.claimQuest('c8').ok, true);
}
// Same walk, but stop with c7 claimed and c8 still active (c1 not yet in qi).
function walkToC8(sim) {
    const ev = (a, b, n = 1) => sim.event(a, b, n);
    ev('talk', 'lan');
    strict_1.default.equal(sim.claimQuest('t1').ok, true);
    ev('eat', 'x');
    strict_1.default.equal(sim.claimQuest('t2').ok, true);
    ev('deposit', 'bank', 200000);
    strict_1.default.equal(sim.claimQuest('t3').ok, true);
    ev('ship', 'ok', 1);
    strict_1.default.equal(sim.claimQuest('t4').ok, true);
    ev('sleep', 'home', 1);
    strict_1.default.equal(sim.claimQuest('t5').ok, true);
    ev('anyjob', 'worker', 1);
    strict_1.default.equal(sim.claimQuest('t6').ok, true);
    ev('deposit', 'bank', 5000000);
    strict_1.default.equal(sim.claimQuest('c2').ok, true);
    ev('harvest', 'rau', 800);
    strict_1.default.equal(sim.claimQuest('c3').ok, true);
    ev('fish', 'ca_ro', 60);
    strict_1.default.equal(sim.claimQuest('c4').ok, true);
    ev('craft', 'x', 20);
    strict_1.default.equal(sim.claimQuest('c5').ok, true);
    ev('ship', 'ok', 60);
    strict_1.default.equal(sim.claimQuest('c6').ok, true);
    ev('haggle', 'x', 10);
    strict_1.default.equal(sim.claimQuest('c7').ok, true);
}
const DRIVER_WALK_TO_C1 = `
  SRV.event('talk', 'lan'); SRV.claimQuest('t1');
  SRV.event('eat', 'x'); SRV.claimQuest('t2');
  SRV.event('deposit', 'bank', 200000); SRV.claimQuest('t3');
  SRV.event('ship', 'ok', 1); SRV.claimQuest('t4');
  SRV.event('sleep', 'home', 1); SRV.claimQuest('t5');
  SRV.event('anyjob', 'worker', 1); SRV.claimQuest('t6');
  SRV.event('deposit', 'bank', 5000000); SRV.claimQuest('c2');
  SRV.event('harvest', 'rau', 800); SRV.claimQuest('c3');
  SRV.event('fish', 'ca_ro', 60); SRV.claimQuest('c4');
  SRV.event('craft', 'x', 20); SRV.claimQuest('c5');
  SRV.event('ship', 'ok', 60); SRV.claimQuest('c6');
  SRV.event('haggle', 'x', 10); SRV.claimQuest('c7');
  SRV.event('sleep', 'home', 14); SRV.claimQuest('c8');
`;
const DRIVER_WALK_TO_C8 = `
  SRV.event('talk', 'lan'); SRV.claimQuest('t1');
  SRV.event('eat', 'x'); SRV.claimQuest('t2');
  SRV.event('deposit', 'bank', 200000); SRV.claimQuest('t3');
  SRV.event('ship', 'ok', 1); SRV.claimQuest('t4');
  SRV.event('sleep', 'home', 1); SRV.claimQuest('t5');
  SRV.event('anyjob', 'worker', 1); SRV.claimQuest('t6');
  SRV.event('deposit', 'bank', 5000000); SRV.claimQuest('c2');
  SRV.event('harvest', 'rau', 800); SRV.claimQuest('c3');
  SRV.event('fish', 'ca_ro', 60); SRV.claimQuest('c4');
  SRV.event('craft', 'x', 20); SRV.claimQuest('c5');
  SRV.event('ship', 'ok', 60); SRV.claimQuest('c6');
  SRV.event('haggle', 'x', 10); SRV.claimQuest('c7');
`;
// ── 1. Market data: profession chips cover 80 items, 10 double-listed ──────
(0, node_test_1.test)('data: MK_PROF covers 82 items, 13 double-listed, chip counts exact', () => {
    const counts = {};
    const seen = new Map();
    for (const [chip, ids] of Object.entries(world_js_1.MK_PROF)) {
        counts[chip] = ids.length;
        for (const id of ids) {
            strict_1.default.ok(items_js_1.ITEMS[id], `MK_PROF ${chip} has unknown item ${id}`);
            seen.set(id, (seen.get(id) || 0) + 1);
        }
    }
    // khac 16 → 15: veso removed 2026-12-03 (Xổ số tickets are not items).
    // nauan 27 → 30, cauca 7 → 10: fishing redesign 2026-12-03 adds cadiec /
    // catram / cahoi, each double-listed in nauan + cauca (79 → 82 unique,
    // 10 → 13 double-listed).
    strict_1.default.deepEqual(counts, { nauan: 30, nongdan: 10, cauca: 10, chetac: 27, thucung: 3, khac: 15 });
    strict_1.default.equal(seen.size, 82);
    let doubles = 0;
    for (const n of seen.values())
        if (n > 1)
            doubles++;
    strict_1.default.equal(doubles, 13);
    strict_1.default.deepEqual(world_js_1.MK_CHIPS.map(c => c[0]), ['all', 'ugc', 'nauan', 'nongdan', 'cauca', 'chetac', 'thucung', 'khac']);
});
(0, node_test_1.test)('data: SHOPMUL5 has 11 furniture ids, all real items', () => {
    strict_1.default.equal(world_js_1.SHOPMUL5.size, 11);
    for (const id of world_js_1.SHOPMUL5)
        strict_1.default.ok(items_js_1.ITEMS[id], `SHOPMUL5 ${id} unknown`);
    for (const id of ['f_ban', 'f_ghe', 'f_sach', 'f_cay', 'f_den', 'f_tv', 'f_tham', 'f_tranh', 'f_quat', 'f_sofa', 'f_ke']) {
        strict_1.default.ok(world_js_1.SHOPMUL5.has(id), `SHOPMUL5 missing ${id}`);
    }
});
(0, node_test_1.test)('data: RARE has 4 originals + 5 expansion + 1 super-lot (25M)', () => {
    strict_1.default.equal(world_js_1.RARE.length, 10);
    const supers = world_js_1.RARE.filter(r => r.superlot);
    strict_1.default.equal(supers.length, 1);
    strict_1.default.equal(supers[0].ref, 'f_xichlo_vang');
    strict_1.default.equal(supers[0].value, 25000000);
    const byRef = new Map(world_js_1.RARE.map(r => [r.ref, r]));
    strict_1.default.equal(byRef.get('f_binh').value, 4500000);
    strict_1.default.equal(byRef.get('f_densao').value, 1900000);
    strict_1.default.equal(byRef.get('f_dongho').value, 3250000);
    strict_1.default.equal(byRef.get('aodai_gold').value, 6000000);
    strict_1.default.equal(byRef.get('f_peugeot').value, 10000000);
    strict_1.default.equal(byRef.get('f_dongho_co').value, 25000000);
    strict_1.default.equal(byRef.get('f_amtusa').value, 15000000);
    strict_1.default.equal(byRef.get('f_xemayco').value, 20000000);
    strict_1.default.equal(byRef.get('f_xichlo').value, 5000000);
});
(0, node_test_1.test)('data: BIZ_MENU has 13 items (4 dishes + sofa 480k / TV 650k, own:true)', () => {
    strict_1.default.equal(jobs_js_1.BIZ_MENU.length, 13);
    const byId = new Map(jobs_js_1.BIZ_MENU.map(m => [m.id, m]));
    for (const d of ['comcakho', 'xoica', 'bunca', 'canhchua']) {
        strict_1.default.ok(byId.get(d).own, `${d} must be own:true (stock from bag only)`);
    }
    strict_1.default.equal(byId.get('comcakho').ref, 38000);
    strict_1.default.equal(byId.get('xoica').ref, 42000);
    strict_1.default.equal(byId.get('bunca').ref, 52000);
    strict_1.default.equal(byId.get('canhchua').ref, 68000);
    strict_1.default.equal(byId.get('f_sofa').ref, 480000);
    strict_1.default.equal(byId.get('f_sofa').own, true);
    strict_1.default.equal(byId.get('f_tv').ref, 650000);
    strict_1.default.equal(byId.get('f_tv').own, true);
    // Wholesale items are NOT own.
    for (const w of ['tradac', 'caphe', 'banhmi', 'nuocmia'])
        strict_1.default.equal(byId.get(w).own, undefined);
});
// ── 2. Fame ranks/perks (the P2 sell-array bug is fixed here) ───────────────
(0, node_test_1.test)('fame: 6 ranks, buy 0–10% / sell 0/0/.02/.03/.05/.06 (P2 bug fixed)', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    const S = sim.getState();
    const cases = [
        [0, 0, 0], [9, 0, 0], [10, .02, 0], [29, .02, 0], [30, .04, .02],
        [59, .04, .02], [60, .06, .03], [99, .06, .03], [100, .08, .05],
        [149, .08, .05], [150, .10, .06], [999, .10, .06],
    ];
    for (const [fame, buy, sell] of cases) {
        S.fame = fame;
        strict_1.default.deepEqual(sim.famePerk(), { buy, sell }, `fame ${fame}`);
        strict_1.default.equal(sim.fameTitle(fame), sim.fameTitle(fame)); // title exists at every rank
    }
    strict_1.default.equal(sim.fameTitle(0), 'Vô danh');
    strict_1.default.equal(sim.fameTitle(150), 'Huyền thoại sống');
});
// ── 3. newState P4 fields match the HTML exactly ────────────────────────────
(0, node_test_1.test)('identity: newState P4 fields match the HTML exactly', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      __out = __proj(S);
    `);
        assertIdentity(fsP, htmlP);
        const S = sim.getState();
        strict_1.default.equal(S.ver, index_js_1.SAVE_VERSION);
        strict_1.default.equal(S.mkBudget, 500000);
        strict_1.default.equal(S.bizBudget, 500000);
        // seedMarket: 4 UGC design listings + 6 bot item listings.
        strict_1.default.equal(S.mk.listings.length, 10);
        strict_1.default.equal(S.mk.listings.filter(l => l.kind === 'ugc').length, 4);
        strict_1.default.equal(S.mk.listings.filter(l => l.kind === 'item').length, 6);
        strict_1.default.equal(S.assets.length, 4);
        strict_1.default.equal(S.assets[0].name, 'Áo Phố Xưa');
        // genCands: 3 staff candidates.
        strict_1.default.equal(S.biz.cands.length, 3);
        strict_1.default.equal(S.biz.owned, false);
        strict_1.default.equal(S.ev, null);
        strict_1.default.equal(S.swaps, undefined); // neither side defines swaps in newState (only the migrate defaults do)
        strict_1.default.deepEqual(S.auctionWon, {});
        strict_1.default.equal(S.fameDonated, 0);
        strict_1.default.equal(S.sponsorWeek, -1);
    }
    finally {
        restoreRandom();
    }
});
// ── 4. Market: list + buy + mkHour sale ─────────────────────────────────────
(0, node_test_1.test)('identity: mkList (fee/limits) + mkBuy (bot listing) + mkHour match HTML', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(777001);
    const S = sim.getState();
    sim.addItem('rau', 10);
    sim.addItem('cachua', 5);
    // List 4 rau at ref price: fee 2,000 each listing.
    const cash0 = S.cash;
    strict_1.default.equal(sim.mkList('rau', 7000, 4).ok, true);
    strict_1.default.equal(S.cash, cash0 - 2000);
    strict_1.default.equal(S.inv.rau, 6);
    strict_1.default.equal(S.mk.listings.filter(l => l.seller === 'me').length, 1);
    // Price limits: 0.2×–5× ref (rau ref 6,000 → 1,200–30,000).
    strict_1.default.equal(sim.mkList('rau', 1000, 1).ok, false);
    strict_1.default.equal(sim.mkList('rau', 40000, 1).ok, false);
    // Hot items cannot be listed.
    sim.addItem('xemay_hot', 1);
    strict_1.default.equal(sim.mkList('xemay_hot', 100000, 1).ok, false);
    // Buy a bot listing (first item listing, price from seedMarket).
    const botListing = S.mk.listings.find(l => l.seller !== 'me' && l.kind === 'item');
    const botPrice = botListing.price;
    const qtyBefore = botListing.qty;
    const cash1 = S.cash;
    strict_1.default.equal(sim.mkBuy(botListing.id).ok, true);
    strict_1.default.equal(S.cash, cash1 - botPrice);
    // mkBuy buys exactly ONE unit per call (HTML L1436: addItem + qty--),
    // not the whole listing qty.
    strict_1.default.equal(S.inv[botListing.ref], (botListing.ref === 'rau' ? 6 : 0) + 1);
    strict_1.default.equal(botListing.qty, qtyBefore - 1);
    // Self-buy is refused (anti wash).
    const myListing = S.mk.listings.find(l => l.seller === 'me');
    strict_1.default.equal(sim.mkBuy(myListing.id).ok, false);
    assertReconciles(sim);
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      __reseed(777001); __setNow(${T0});
      SRV.addItem('rau', 10);
      SRV.addItem('cachua', 5);
      const cash0 = S.cash;
      __out = {};
      __out.listOk = SRV.mkList('rau', 7000, 4).ok;
      __out.cashAfterFee = S.cash;
      __out.listLow = SRV.mkList('rau', 1000, 1).ok;
      __out.listHigh = SRV.mkList('rau', 40000, 1).ok;
      SRV.addItem('xemay_hot', 1);
      __out.listHot = SRV.mkList('xemay_hot', 100000, 1).ok;
      const botListing = S.mk.listings.find(l => l.seller !== 'me' && l.kind === 'item');
      const botPrice = botListing.price;
      const cash1 = S.cash;
      __out.buyOk = SRV.mkBuy(botListing.id).ok;
      __out.cashAfterBuy = S.cash;
      __out.buyPrice = botPrice;
      const myListing = S.mk.listings.find(l => l.seller === 'me');
      __out.selfBuy = SRV.mkBuy(myListing.id).ok;
      __out.proj = __proj(S);
    `);
        strict_1.default.equal(htmlP.listOk, true);
        strict_1.default.equal(htmlP.cashAfterFee, cash0 - 2000);
        strict_1.default.equal(htmlP.listLow, false);
        strict_1.default.equal(htmlP.listHigh, false);
        strict_1.default.equal(htmlP.listHot, false);
        strict_1.default.equal(htmlP.buyOk, true);
        strict_1.default.equal(htmlP.cashAfterBuy, cash1 - botPrice);
        strict_1.default.equal(htmlP.buyPrice, botPrice);
        strict_1.default.equal(htmlP.selfBuy, false);
        assertIdentity(fsP, htmlP.proj);
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('identity: mkHour sells a player listing (5% tax, mkBudget) over 16h (same day)', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(424242);
    const S = sim.getState();
    sim.addItem('rau', 20);
    // List 10 rau at 0.5× ref (3,500) — cheap, high sale probability.
    strict_1.default.equal(sim.mkList('rau', 3500, 10).ok, true);
    const budget0 = S.mkBudget;
    sim.setPos(HOME_DOOR.x, HOME_DOOR.y, 'city');
    // 16h only (07:00→23:00): mkBudget resets at the midnight daily() on
    // both sides, so a 24h run would show only post-midnight sales in the
    // budget while qty shows all sales. Same-day keeps budget0 − sold×price.
    for (let h = 0; h < 16; h++)
        sim.tick(60);
    const sold = 10 - (S.mk.listings.find(l => l.seller === 'me')?.qty ?? 0);
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      __reseed(424242); __setNow(${T0});
      SRV.addItem('rau', 20);
      SRV.mkList('rau', 3500, 10);
      __setPos(${HOME_DOOR.x}, ${HOME_DOOR.y});
      for (let h = 0; h < 16; h++) __tick(60);
      __out = __proj(S);
    `);
        assertIdentity(fsP, htmlP);
        strict_1.default.ok(sold > 0, 'at least one listing should sell in 16h at half price');
        strict_1.default.equal(S.mkBudget, budget0 - sold * 3500);
    }
    finally {
        restoreRandom();
    }
});
// ── 5. Market: UGC licence listing + cancel ─────────────────────────────────
(0, node_test_1.test)('identity: mkListAsset (10k fee, 10k–400k) + mkCancel match HTML', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(31337);
    const S = sim.getState();
    // Give the player an approved own design by submitting + auto-approving.
    const grid = sim.designGrid(42);
    strict_1.default.equal(sim.ugcSubmit('Áo Test P4', grid).ok, true);
    fakeNow += 30000; // >28s review → processing→review on tick 1, review→approved on tick 2
    // tick(60), not tick(1): the FS thiefTick lazily spawns the thief on a
    // dt<=1 tick and spends 2 shared-stream draws (thiefSpawn), while the
    // HTML spawns the thief in WORLD.build before the reseed — tick(1)
    // would desync every later uid (asset id, sub id) between the sides.
    sim.tick(60);
    strict_1.default.equal(S.subs[0].state, 'review');
    sim.tick(60);
    strict_1.default.equal(S.subs[0].state, 'approved');
    const aid = S.assets.find(a => a.creator === 'me').id;
    const cash0 = S.cash;
    strict_1.default.equal(sim.mkListAsset(aid, 5000).ok, false); // below 10k
    strict_1.default.equal(sim.mkListAsset(aid, 500000).ok, false); // above 400k
    strict_1.default.equal(sim.mkListAsset(aid, 50000).ok, true);
    strict_1.default.equal(S.cash, cash0 - 10000); // fee = listingFee ×5
    strict_1.default.equal(sim.mkListAsset(aid, 50000).ok, false); // already listed
    strict_1.default.equal(sim.mkCancel(S.mk.listings.find(l => l.ref === aid).id).ok, true);
    strict_1.default.equal(S.mk.listings.find(l => l.ref === aid).status, 'cancelled');
    // Cancel returns the stock for item listings.
    sim.addItem('rau', 3);
    strict_1.default.equal(sim.mkList('rau', 7000, 3).ok, true);
    const lid = S.mk.listings.find(l => l.seller === 'me' && l.ref === 'rau').id;
    strict_1.default.equal(sim.mkCancel(lid).ok, true);
    strict_1.default.equal(S.inv.rau, 3);
    assertReconciles(sim);
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      __reseed(31337); __setNow(${T0});
      const grid = SRV.designGrid(42);
      __out = {};
      __out.submitOk = SRV.ugcSubmit('Áo Test P4', grid).ok;
      __setNow(${T0} + 30000);
      SRV.tick(60);
      SRV.tick(60);
      __out.subState = S.subs[0].state;
      const aid = S.assets.find(a => a.creator === 'me').id;
      const cash0 = S.cash;
      __out.low = SRV.mkListAsset(aid, 5000).ok;
      __out.high = SRV.mkListAsset(aid, 500000).ok;
      __out.listOk = SRV.mkListAsset(aid, 50000).ok;
      __out.cashAfterFee = S.cash;
      __out.dup = SRV.mkListAsset(aid, 50000).ok;
      __out.cancelOk = SRV.mkCancel(S.mk.listings.find(l => l.ref === aid).id).ok;
      SRV.addItem('rau', 3);
      SRV.mkList('rau', 7000, 3);
      const lid = S.mk.listings.find(l => l.seller === 'me' && l.ref === 'rau').id;
      __out.cancelItem = SRV.mkCancel(lid).ok;
      __out.proj = __proj(S);
    `);
        strict_1.default.equal(htmlP.submitOk, true);
        strict_1.default.equal(htmlP.subState, 'approved');
        strict_1.default.equal(htmlP.low, false);
        strict_1.default.equal(htmlP.high, false);
        strict_1.default.equal(htmlP.listOk, true);
        strict_1.default.equal(htmlP.cashAfterFee, cash0 - 10000);
        strict_1.default.equal(htmlP.dup, false);
        strict_1.default.equal(htmlP.cancelOk, true);
        strict_1.default.equal(htmlP.cancelItem, true);
        assertIdentity(fsP, htmlP.proj);
    }
    finally {
        restoreRandom();
    }
});
// ── 6. Haggle: sell + buy, limits, 1/day, sulk ─────────────────────────────
(0, node_test_1.test)('identity: haggle sell — accept within lim, 1 success/item/day, sulk', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(555001);
    const S = sim.getState();
    sim.addItem('rau', 5);
    // Start a sell session for 2 rau; the limit is drawn from the seeded RNG.
    const st = sim.hagStart('sell', 'rau', 2);
    strict_1.default.equal(st.ok, true);
    const sid = st.sid;
    const base = st.base;
    strict_1.default.ok(base > 0);
    // Offer exactly at the limit's neighbourhood: m=1.0 is always within
    // [1.05, 1.15] for sell? No — sell accepts m <= lim, lim >= 1.05, so 1.0
    // always succeeds.
    const off = sim.hagOffer(sid, 1.0);
    strict_1.default.equal(off.ok, true);
    strict_1.default.equal(off.done, true);
    strict_1.default.equal(S.inv.rau, 3);
    strict_1.default.equal(S.flags['hgOksellrau'], 1);
    // Second success for the same item today is refused.
    strict_1.default.equal(sim.hagStart('sell', 'rau', 1).ok, false);
    // A failing session: 3 bad offers → sulk (30s flag).
    sim.addItem('cachua', 5);
    const st2 = sim.hagStart('sell', 'cachua', 1);
    strict_1.default.equal(st2.ok, true);
    const sid2 = st2.sid;
    // m=1.6 is above any sell lim (max 1.15 + catch-buff 0) → always fails.
    strict_1.default.equal(sim.hagOffer(sid2, 1.6).ok, false);
    strict_1.default.equal(sim.hagOffer(sid2, 1.6).ok, false);
    strict_1.default.equal(sim.hagOffer(sid2, 1.6).ok, false); // 3rd fail → session ends
    strict_1.default.equal(sim.hagOffer(sid2, 1.6).ok, false); // session gone
    strict_1.default.ok((S.flags['hgsellcachua'] || 0) > fakeNow);
    strict_1.default.equal(sim.hagStart('sell', 'cachua', 1).ok, false); // sulking
    assertReconciles(sim);
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      __reseed(555001); __setNow(${T0});
      SRV.addItem('rau', 5);
      const st = SRV.hagStart('sell', 'rau', 2);
      __out = {};
      __out.startOk = st.ok;
      __out.base = st.base;
      const off = SRV.hagOffer(st.sid, 1.0);
      __out.offerOk = off.ok;
      __out.offerDone = off.done;
      __out.invRau = S.inv.rau;
      __out.flag = S.flags['hgOksellrau'];
      __out.secondStart = SRV.hagStart('sell', 'rau', 1).ok;
      SRV.addItem('cachua', 5);
      const st2 = SRV.hagStart('sell', 'cachua', 1);
      __out.start2Ok = st2.ok;
      __out.f1 = SRV.hagOffer(st2.sid, 1.6).ok;
      __out.f2 = SRV.hagOffer(st2.sid, 1.6).ok;
      __out.f3 = SRV.hagOffer(st2.sid, 1.6).ok;
      __out.f4 = SRV.hagOffer(st2.sid, 1.6).ok;
      __out.sulkFlag = S.flags['hgsellcachua'] > ${T0};
      __out.sulkStart = SRV.hagStart('sell', 'cachua', 1).ok;
      __out.proj = __proj(S);
    `);
        strict_1.default.equal(htmlP.startOk, true);
        strict_1.default.equal(htmlP.base, base);
        strict_1.default.equal(htmlP.offerOk, true);
        strict_1.default.equal(htmlP.offerDone, true);
        strict_1.default.equal(htmlP.invRau, 3);
        strict_1.default.equal(htmlP.flag, 1);
        strict_1.default.equal(htmlP.secondStart, false);
        strict_1.default.equal(htmlP.start2Ok, true);
        strict_1.default.equal(htmlP.f1, false);
        strict_1.default.equal(htmlP.f2, false);
        strict_1.default.equal(htmlP.f3, false);
        strict_1.default.equal(htmlP.f4, false);
        strict_1.default.equal(htmlP.sulkFlag, true);
        strict_1.default.equal(htmlP.sulkStart, false);
        assertIdentity(fsP, htmlP.proj);
    }
    finally {
        restoreRandom();
    }
});
// Buyer direct sale (HTML UI.buyer L4409 "Bán"): after 3 failed haggle
// offers the buyer sulks and hagStart refuses — but the direct sale must
// still work, or the fish can never be sold (user report 2026-12-02:
// "sau 3 lần k thành công thì k bán đc cá"). sellNPC never checks the
// haggle flags; this test locks that in.
(0, node_test_1.test)('buyer: direct Bán still sells while the buyer sulks after 3 failed haggles', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(555003);
    const S = sim.getState();
    sim.addItem('caro', 2);
    const cash0 = S.cash;
    const st = sim.hagStart('sell', 'caro', 1);
    strict_1.default.equal(st.ok, true);
    const sid = st.sid;
    strict_1.default.equal(sim.hagOffer(sid, 1.6).ok, false);
    strict_1.default.equal(sim.hagOffer(sid, 1.6).ok, false);
    strict_1.default.equal(sim.hagOffer(sid, 1.6).ok, false); // 3rd fail → sulk
    strict_1.default.ok((S.flags['hgsellcaro'] || 0) > fakeNow);
    strict_1.default.equal(sim.hagStart('sell', 'caro', 1).ok, false); // sulking: no more haggle
    // The direct sale is the fallback: it must still work during the sulk.
    const r = sim.sellNPC('caro', 1, 0.7);
    strict_1.default.equal(r.ok, true);
    strict_1.default.equal(S.inv.caro, 1);
    strict_1.default.ok(S.cash > cash0, 'sale pays cash');
    const r2 = sim.sellNPC('caro', 1, 0.7);
    strict_1.default.equal(r2.ok, true);
    strict_1.default.equal(S.inv.caro || 0, 0);
    strict_1.default.equal(sim.sellNPC('caro', 1, 0.7).ok, false); // nothing left to sell
    assertReconciles(sim);
});
(0, node_test_1.test)('identity: haggle buy — accept within lim, hagAccept = offer at 1.0', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(555002);
    const S = sim.getState();
    const st = sim.hagStart('buy', 'rau', 3);
    strict_1.default.equal(st.ok, true);
    const sid = st.sid;
    const base = st.base;
    // Buy accepts m >= lim (lim in [0.78, 0.92]); 1.0 always succeeds.
    const acc = sim.hagAccept(sid);
    strict_1.default.equal(acc.ok, true);
    strict_1.default.equal(S.inv.rau, 3);
    strict_1.default.equal(S.flags['hgOkbuyrau'], 1);
    // A fresh session: a too-low offer fails but keeps the session.
    const st2 = sim.hagStart('buy', 'cachua', 1);
    strict_1.default.equal(st2.ok, true);
    const sid2 = st2.sid;
    const low = sim.hagOffer(sid2, 0.5);
    strict_1.default.equal(low.ok, false);
    strict_1.default.ok(low.msg.includes('còn 2 lượt'));
    assertReconciles(sim);
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      __reseed(555002); __setNow(${T0});
      const st = SRV.hagStart('buy', 'rau', 3);
      __out = {};
      __out.startOk = st.ok;
      __out.base = st.base;
      const acc = SRV.hagAccept(st.sid);
      __out.accOk = acc.ok;
      __out.invRau = S.inv.rau;
      __out.flag = S.flags['hgOkbuyrau'];
      const st2 = SRV.hagStart('buy', 'cachua', 1);
      __out.start2Ok = st2.ok;
      const low = SRV.hagOffer(st2.sid, 0.5);
      __out.lowOk = low.ok;
      __out.lowMsg = low.msg;
      __out.proj = __proj(S);
    `);
        strict_1.default.equal(htmlP.startOk, true);
        strict_1.default.equal(htmlP.base, base);
        strict_1.default.equal(htmlP.accOk, true);
        strict_1.default.equal(htmlP.invRau, 3);
        strict_1.default.equal(htmlP.flag, 1);
        strict_1.default.equal(htmlP.start2Ok, true);
        strict_1.default.equal(htmlP.lowOk, false);
        strict_1.default.ok(htmlP.lowMsg.includes('còn 2 lượt'));
        assertIdentity(fsP, htmlP.proj);
    }
    finally {
        restoreRandom();
    }
});
// ── 7. Own shop: lease, stock, wholesale, hours, withdraw ──────────────────
(0, node_test_1.test)('identity: bizLease refusals (short name, insufficient funds) match HTML', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(600001);
    const S = sim.getState();
    // Lease needs a 3+ char name and 1.25M; startCash is only 500k.
    strict_1.default.equal(sim.bizLease('AB').ok, false);
    strict_1.default.equal(sim.bizLease('Quán Cô Ba').ok, false);
    strict_1.default.equal(S.biz.owned, false);
    strict_1.default.equal(S.cash, 500000);
    assertReconciles(sim);
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      __reseed(600001); __setNow(${T0});
      __out = {};
      __out.shortName = SRV.bizLease('AB').ok;
      __out.noFunds = SRV.bizLease('Quán Cô Ba').ok;
      __out.proj = __proj(S);
    `);
        strict_1.default.equal(htmlP.shortName, false);
        strict_1.default.equal(htmlP.noFunds, false);
        assertIdentity(fsP, htmlP.proj);
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('identity: shop lease/stock/sales over a day near Z11 match HTML', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(600002);
    const S = sim.getState();
    // Fund the lease: startCash 500k + grant via ledger-neutral top-up.
    S.cash = 5000000;
    strict_1.default.equal(sim.bizLease('Quán Cô Ba').ok, true);
    strict_1.default.equal(S.cash, 5000000 - 1250000);
    // Wholesale: tradac is NOT own — buy 10 for 2,500 each.
    strict_1.default.equal(sim.bizBuy('tradac', 10).ok, true);
    strict_1.default.equal(S.biz.stock.tradac, 10);
    strict_1.default.equal(S.biz.cost, 25000);
    // Own items cannot be bought wholesale.
    strict_1.default.equal(sim.bizBuy('rau', 5).ok, false);
    // Own stock comes from the bag.
    sim.addItem('rau', 20);
    sim.addItem('comcakho', 2);
    strict_1.default.equal(sim.bizStock('rau', 12).ok, true);
    strict_1.default.equal(S.biz.stock.rau, 12);
    strict_1.default.equal(S.inv.rau, 8);
    strict_1.default.equal(sim.bizStock('comcakho').ok, true); // defaults to whole bag
    strict_1.default.equal(S.biz.stock.comcakho, 2);
    // Prices: default = ref; custom within 0.3×–3× ref.
    strict_1.default.equal(S.biz.price.tradac, 8000);
    strict_1.default.equal(sim.bizPrice('tradac', 100).ok, false);
    strict_1.default.equal(sim.bizPrice('tradac', 12000).ok, true);
    // Stand in Z11 (near bonus) during shop hours and run a full day.
    sim.setPos(Z11_CENTRE.x, Z11_CENTRE.y, 'city');
    // Pin the weather to sun on both sides: the FS and HTML weather rolls are
    // deliberately different (user order 2026-12-04 21:15 — per-season rain
    // rates vs the HTML's Markov chain), and a diverging roll would desync the
    // shared RNG stream (biz candidates, market listings). Weather itself is
    // asserted FS-only in ambient.test.ts + season-flood.test.ts.
    S.weather = 'sun';
    S.wxNext = S.clock + 100000;
    for (let h = 0; h < 24; h++)
        sim.tick(60);
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      __reseed(600002); __setNow(${T0});
      S.cash = 5000000;
      __out = {};
      __out.leaseOk = SRV.bizLease('Quán Cô Ba').ok;
      __out.cashAfterLease = S.cash;
      __out.buyOk = SRV.bizBuy('tradac', 10).ok;
      __out.stockTradac = S.biz.stock.tradac;
      __out.cost = S.biz.cost;
      __out.buyOwn = SRV.bizBuy('rau', 5).ok;
      SRV.addItem('rau', 20);
      SRV.addItem('comcakho', 2);
      __out.stockRau = SRV.bizStock('rau', 12).ok;
      __out.invRau = S.inv.rau;
      __out.stockDish = SRV.bizStock('comcakho').ok;
      __out.priceDefault = S.biz.price.tradac;
      __out.priceLow = SRV.bizPrice('tradac', 100).ok;
      __out.priceOk = SRV.bizPrice('tradac', 12000).ok;
      __setPos(${Z11_CENTRE.x}, ${Z11_CENTRE.y});
      S.weather = 'sun'; S.wxNext = S.clock + 100000;
      for (let h = 0; h < 24; h++) __tick(60);
      __out.proj = __proj(S);
    `);
        strict_1.default.equal(htmlP.leaseOk, true);
        strict_1.default.equal(htmlP.cashAfterLease, 5000000 - 1250000);
        strict_1.default.equal(htmlP.buyOk, true);
        strict_1.default.equal(htmlP.stockTradac, 10);
        strict_1.default.equal(htmlP.cost, 25000);
        strict_1.default.equal(htmlP.buyOwn, false);
        strict_1.default.equal(htmlP.stockRau, true);
        strict_1.default.equal(htmlP.invRau, 8);
        strict_1.default.equal(htmlP.stockDish, true);
        strict_1.default.equal(htmlP.priceDefault, 8000);
        strict_1.default.equal(htmlP.priceLow, false);
        strict_1.default.equal(htmlP.priceOk, true);
        assertIdentity(fsP, htmlP.proj);
        strict_1.default.ok(S.biz.sales > 0, 'the shop should sell something in 24h near Z11');
        strict_1.default.ok(S.bizBudget <= 500000, 'bizBudget never exceeds the daily cap (1M/day split)');
    }
    finally {
        restoreRandom();
    }
});
// ── 8. Shop upgrade + staff + daily wages ──────────────────────────────────
(0, node_test_1.test)('identity: bizUpgrade (15M) + hire + bizDay wages match HTML', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(600003);
    const S = sim.getState();
    S.cash = 50000000;
    strict_1.default.equal(sim.bizLease('Quán Cô Ba').ok, true);
    // Upgrade before/after checks.
    strict_1.default.equal(sim.bizUpgrade().ok, true);
    strict_1.default.equal(S.biz.upg, true);
    strict_1.default.equal(sim.bizUpgrade().ok, false); // already upgraded
    // Hire needs owner lv2 for 1 staff.
    setLvFs(sim, 'owner', null, 2);
    strict_1.default.equal(sim.bizMaxStaff(), 1);
    const cand = S.biz.cands[0];
    strict_1.default.equal(sim.bizHire(cand.id).ok, true);
    strict_1.default.equal(S.biz.staff.length, 1);
    strict_1.default.equal(sim.bizHire(S.biz.cands[0].id).ok, false); // max staff reached
    // Fire + re-hire.
    strict_1.default.equal(sim.bizFire(0).ok, true);
    strict_1.default.equal(S.biz.staff.length, 0);
    strict_1.default.equal(sim.bizHire(S.biz.cands[0].id).ok, true);
    // Run to the next day boundary: bizDay pays wages + logs the day.
    const wage = S.biz.staff[0].wage;
    const till0 = S.till;
    sim.setPos(HOME_DOOR.x, HOME_DOOR.y, 'city');
    for (let h = 0; h < 24; h++)
        sim.tick(60);
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      __reseed(600003); __setNow(${T0});
      S.cash = 50000000;
      __out = {};
      __out.leaseOk = SRV.bizLease('Quán Cô Ba').ok;
      __out.upgOk = SRV.bizUpgrade().ok;
      __out.upgAgain = SRV.bizUpgrade().ok;
      S.jobs.owner = { lv: 2, xp: 0 };
      __out.maxStaff = SRV.bizMaxStaff();
      const cand = S.biz.cands[0];
      __out.hireOk = SRV.bizHire(cand.id).ok;
      __out.hireAgain = SRV.bizHire(S.biz.cands[0].id).ok;
      __out.fireOk = SRV.bizFire(0).ok;
      __out.rehireOk = SRV.bizHire(S.biz.cands[0].id).ok;
      __out.wage = S.biz.staff[0].wage;
      __setPos(${HOME_DOOR.x}, ${HOME_DOOR.y});
      for (let h = 0; h < 24; h++) __tick(60);
      __out.proj = __proj(S);
    `);
        strict_1.default.equal(htmlP.leaseOk, true);
        strict_1.default.equal(htmlP.upgOk, true);
        strict_1.default.equal(htmlP.upgAgain, false);
        strict_1.default.equal(htmlP.maxStaff, 1);
        strict_1.default.equal(htmlP.hireOk, true);
        strict_1.default.equal(htmlP.hireAgain, false);
        strict_1.default.equal(htmlP.fireOk, true);
        strict_1.default.equal(htmlP.rehireOk, true);
        strict_1.default.equal(htmlP.wage, wage);
        assertIdentity(fsP, htmlP.proj);
        strict_1.default.equal(S.biz.wages, wage, 'one day of wages paid');
        strict_1.default.equal(S.biz.log.length, 1);
        strict_1.default.equal(S.biz.log[0].wages, wage);
    }
    finally {
        restoreRandom();
    }
});
// ── 9. Fame: price() discount is MAX(catch buff, fame perk), never added ────
(0, node_test_1.test)('identity: price() discount takes MAX of catch buff vs fame perk', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    const S = sim.getState();
    // tradac ref 5,000; drink in 'sun' weather ×1.05 → 5,250 → rounded to
    // 500 → 5,500. No fame, no buff.
    strict_1.default.equal(sim.price('tradac'), 5500);
    // Fame 150 → buy .10 → 5,500 × 0.90 = 4,950 → 5,000.
    S.fame = 150;
    strict_1.default.equal(sim.price('tradac'), 5000);
    // Catch buff 15% (day 1, base .15) beats fame 10% → 5,500 × 0.85 =
    // 4,675 → 4,500.
    S.buff = { type: 'discount', base: .15, dayStart: 1 };
    strict_1.default.equal(sim.price('tradac'), 4500);
    // Day 4: the buff decayed to .15 × (1−3/7) ≈ .086 < fame .10 → fame wins.
    S.clock = 3 * 1440;
    strict_1.default.equal(sim.day(), 4);
    strict_1.default.equal(sim.price('tradac'), 5000);
    // Sell side: buyPrice with sellup buff vs fame sell perk, MAX too.
    S.clock = 0;
    S.fame = 100; // sell .05
    S.buff = { type: 'sellup', base: .15, dayStart: 1 };
    sim.addItem('rau', 1);
    // rau ref 6,000 → base 0.7× = 4,200 → rounded to 500 → 4,000;
    // ×1.15 buff = 4,600 → rounded to 500 → 4,500.
    strict_1.default.equal(sim.buyPrice('rau', .7), 4500);
    // Day 6: buff decayed to .15 × (1−5/7) ≈ .043 < fame .05 → fame wins.
    S.clock = 5 * 1440;
    strict_1.default.equal(sim.day(), 6);
    // 4,000 × 1.05 = 4,200 → 4,000.
    strict_1.default.equal(sim.buyPrice('rau', .7), 4000);
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      __out = {};
      __out.p0 = SRV.price('tradac');
      S.fame = 150;
      __out.pFame = SRV.price('tradac');
      S.buff = { type: 'discount', base: .15, dayStart: 1 };
      __out.pBuff15 = SRV.price('tradac');
      S.clock = 3 * 1440;
      __out.pDay4 = SRV.price('tradac');
      S.clock = 0;
      S.fame = 100;
      S.buff = { type: 'sellup', base: .15, dayStart: 1 };
      SRV.addItem('rau', 1);
      __out.sellBuff15 = SRV.buyPrice('rau', .7);
      S.clock = 5 * 1440;
      __out.sellDay6 = SRV.buyPrice('rau', .7);
      __out.proj = __proj(S);
    `);
        strict_1.default.equal(htmlP.p0, 5500);
        strict_1.default.equal(htmlP.pFame, 5000);
        strict_1.default.equal(htmlP.pBuff15, 4500);
        strict_1.default.equal(htmlP.pDay4, 5000);
        strict_1.default.equal(htmlP.sellBuff15, 4500);
        strict_1.default.equal(htmlP.sellDay6, 4000);
        assertIdentity(fsP, htmlP.proj);
    }
    finally {
        restoreRandom();
    }
});
// ── 10. Seasonal demand: Tết dishes ×1.30, weekend crops/fish ×1.15 ────────
(0, node_test_1.test)('identity: seasonTick demand via day ticks (Tết dishes, weekend, clamp)', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(700001);
    const S = sim.getState();
    // Day 1 (Monday): no seasonal demand.
    strict_1.default.equal(S.demand.comcakho || 1, 1);
    strict_1.default.equal(S.demand.rau || 1, 1);
    sim.setPos(HOME_DOOR.x, HOME_DOOR.y, 'city');
    // Advance to day 6 (Saturday): weekend pins crops + fish at 1.15.
    for (let h = 0; h < 5 * 24; h++)
        sim.tick(60);
    strict_1.default.equal(sim.day(), 6);
    strict_1.default.equal(S.demand.rau, 1.15);
    strict_1.default.equal(S.demand.caro, 1.15);
    // Fishing redesign (2026-12-03): the 3 new fish are weekend-fresh too.
    strict_1.default.equal(S.demand.cadiec, 1.15);
    strict_1.default.equal(S.demand.catram, 1.15);
    strict_1.default.equal(S.demand.cahoi, 1.15);
    strict_1.default.equal(S.demand.comcakho || 1, 1); // dishes NOT weekend-boosted
    // Advance to day 25 (autumn in the FS now — Tet moved to days 40-45
    // by user order 2026-12-04 22:33, while the HTML still has Tet on
    // days 25-30): dishes are NOT pinned here in the FS.
    for (let h = 0; h < 19 * 24; h++)
        sim.tick(60);
    strict_1.default.equal(sim.day(), 25);
    strict_1.default.equal(S.demand.comcakho || 1, 1);
    strict_1.default.equal(S.demand.xoica || 1, 1);
    strict_1.default.equal(S.demand.bunca || 1, 1);
    strict_1.default.equal(S.demand.canhchua || 1, 1);
    // Day 27 is weekend (dow 5) but NOT Tet in the FS: dish demand stays
    // 1, crop demand is weekend-pinned at 1.15.
    for (let h = 0; h < 2 * 24; h++)
        sim.tick(60);
    strict_1.default.equal(sim.day(), 27);
    strict_1.default.equal(S.demand.comcakho || 1, 1);
    strict_1.default.equal(S.demand.rau, 1.15);
    // Clamp: bump() clamps to [0.8, 1.35] — drive it via sellNPC (one −0.4%
    // bump per sale) from out-of-range values set directly.
    sim.addItem('rau', 2);
    S.demand.rau = 10;
    strict_1.default.equal(sim.sellNPC('rau', 1, .7).ok, true);
    strict_1.default.equal(S.demand.rau, 1.35);
    S.demand.rau = 0.1;
    strict_1.default.equal(sim.sellNPC('rau', 1, .7).ok, true);
    strict_1.default.equal(S.demand.rau, 0.8);
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      __reseed(700001); __setNow(${T0});
      __out = {};
      __out.d1dish = S.demand.comcakho || 1;
      __out.d1rau = S.demand.rau || 1;
      __setPos(${HOME_DOOR.x}, ${HOME_DOOR.y});
      for (let h = 0; h < 5 * 24; h++) __tick(60);
      __out.day6 = SRV.day();
      __out.d6rau = S.demand.rau;
      __out.d6caro = S.demand.caro;
      __out.d6dish = S.demand.comcakho || 1;
      for (let h = 0; h < 19 * 24; h++) __tick(60);
      __out.day25 = SRV.day();
      __out.d25dish = S.demand.comcakho;
      __out.d25xoica = S.demand.xoica;
      __out.d25bunca = S.demand.bunca;
      __out.d25canh = S.demand.canhchua;
      for (let h = 0; h < 2 * 24; h++) __tick(60);
      __out.day27 = SRV.day();
      __out.d27dish = S.demand.comcakho;
      __out.d27rau = S.demand.rau;
      SRV.addItem('rau', 2);
      S.demand.rau = 10;
      __out.sellHi = SRV.sellNPC('rau', 1, .7).ok;
      __out.clampHi = S.demand.rau;
      S.demand.rau = 0.1;
      __out.sellLo = SRV.sellNPC('rau', 1, .7).ok;
      __out.clampLo = S.demand.rau;
      __out.proj = __proj(S);
    `);
        strict_1.default.equal(htmlP.d1dish, 1);
        strict_1.default.equal(htmlP.d1rau, 1);
        strict_1.default.equal(htmlP.day6, 6);
        strict_1.default.equal(htmlP.d6rau, 1.15);
        strict_1.default.equal(htmlP.d6caro, 1.15);
        strict_1.default.equal(htmlP.d6dish, 1);
        strict_1.default.equal(htmlP.day25, 25);
        strict_1.default.equal(htmlP.d25dish, 1.3);
        strict_1.default.equal(htmlP.d25xoica, 1.3);
        strict_1.default.equal(htmlP.d25bunca, 1.3);
        strict_1.default.equal(htmlP.d25canh, 1.3);
        strict_1.default.equal(htmlP.day27, 27);
        strict_1.default.equal(htmlP.d27dish, 1.3);
        strict_1.default.equal(htmlP.d27rau, 1.15);
        strict_1.default.equal(htmlP.sellHi, true);
        strict_1.default.equal(htmlP.clampHi, 1.35);
        strict_1.default.equal(htmlP.sellLo, true);
        strict_1.default.equal(htmlP.clampLo, 0.8);
        assertIdentity(fsP, htmlP.proj);
    }
    finally {
        restoreRandom();
    }
});
// ── 11. Sinks: house / villa (c1 quirk) / garage / apartment / branch ──────
(0, node_test_1.test)('identity: buyHouse 30M + buyVilla 125M — house completes c1', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    const S = sim.getState();
    // freshSim leaves the home 'owned' (no rent in economy sims), which
    // would auto-complete c1 at unlock (P1-7 check) — start as a renter so
    // c1 is genuinely active before buyHouse.
    S.home.type = 'rental';
    walkToC1(sim);
    strict_1.default.equal(S.qi.find(q => q.key === 'c1').state, 'active');
    S.cash = 200000000;
    strict_1.default.equal(sim.buyHouse().ok, true);
    strict_1.default.equal(S.home.type, 'owned');
    strict_1.default.equal(S.cash, 200000000 - 30000000);
    // Buying the house completes c1 (event 'house','buy').
    strict_1.default.equal(S.qi.find(q => q.key === 'c1').state, 'done');
    strict_1.default.equal(sim.buyVilla().ok, true);
    strict_1.default.equal(S.home.type, 'villa');
    strict_1.default.equal(S.cash, 200000000 - 30000000 - 125000000);
    // NOTE: no assertReconciles here — the test tops up S.cash directly,
    // which bypasses the ledger by design (same on the HTML side).
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + "S.home.type = 'rental';\n" + DRIVER_WALK_TO_C1 + `
      S.cash = 200000000;
      __out = {};
      __out.c1Before = S.qi.find(q => q.key === 'c1').state;
      __out.buyHouse = SRV.buyHouse().ok;
      __out.homeType = S.home.type;
      __out.cashAfterHouse = S.cash;
      __out.c1AfterHouse = S.qi.find(q => q.key === 'c1').state;
      __out.buyVilla = SRV.buyVilla().ok;
      __out.homeType2 = S.home.type;
      __out.cashAfterVilla = S.cash;
      __out.proj = __proj(S);
    `);
        strict_1.default.equal(htmlP.c1Before, 'active');
        strict_1.default.equal(htmlP.buyHouse, true);
        strict_1.default.equal(htmlP.homeType, 'owned');
        strict_1.default.equal(htmlP.cashAfterHouse, 200000000 - 30000000);
        strict_1.default.equal(htmlP.c1AfterHouse, 'done');
        strict_1.default.equal(htmlP.buyVilla, true);
        strict_1.default.equal(htmlP.homeType2, 'villa');
        strict_1.default.equal(htmlP.cashAfterVilla, 200000000 - 30000000 - 125000000);
        assertIdentity(fsP, htmlP.proj);
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('villa-edge quirk: villa before c1 unlocks strands quest c1 (both sides)', () => {
    // P1 carried this quirk verbatim: unlockQuests only auto-completes c1
    // when home.type==='owned', and buyVilla fires event('house','villa'),
    // not 'buy'. A player who owns the villa when c1 unlocks can never
    // complete it (buyHouse refuses when already owned). Flagged for a
    // P4/P5 decision — do NOT silently fix.
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    const S = sim.getState();
    // Start as a renter (freshSim leaves the home 'owned'): buyHouse must
    // succeed for the quirk setup, and c1 must not auto-complete at unlock.
    S.home.type = 'rental';
    walkToC8(sim);
    strict_1.default.equal(S.qi.find(q => q.key === 'c1'), undefined); // not unlocked yet
    S.cash = 200000000;
    strict_1.default.equal(sim.buyHouse().ok, true);
    strict_1.default.equal(sim.buyVilla().ok, true);
    strict_1.default.equal(S.home.type, 'villa');
    // Now finish c8 — c1 unlocks, but type 'villa' ≠ 'owned', so NOT done.
    sim.event('sleep', 'home', 14);
    strict_1.default.equal(sim.claimQuest('c8').ok, true);
    const c1 = S.qi.find(q => q.key === 'c1');
    strict_1.default.equal(c1.state, 'active', 'c1 must NOT auto-complete on villa (quirk)');
    sim.event('house', 'villa', 1); // re-fire: still not the 'buy' key
    strict_1.default.equal(c1.state, 'active');
    strict_1.default.equal(sim.buyHouse().ok, false, 'buyHouse refuses when already owned');
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + "S.home.type = 'rental';\n" + DRIVER_WALK_TO_C8 + `
      __out = {};
      __out.c1Before = S.qi.find(q => q.key === 'c1');
      S.cash = 200000000;
      __out.buyHouse = SRV.buyHouse().ok;
      __out.buyVilla = SRV.buyVilla().ok;
      SRV.event('sleep', 'home', 14);
      __out.claimC8 = SRV.claimQuest('c8').ok;
      const c1 = S.qi.find(q => q.key === 'c1');
      __out.c1AfterUnlock = c1.state;
      SRV.event('house', 'villa', 1);
      __out.c1AfterVillaEvent = c1.state;
      __out.buyHouseAgain = SRV.buyHouse().ok;
      __out.proj = __proj(S);
    `);
        strict_1.default.equal(htmlP.c1Before, undefined);
        strict_1.default.equal(htmlP.buyHouse, true);
        strict_1.default.equal(htmlP.buyVilla, true);
        strict_1.default.equal(htmlP.claimC8, true);
        strict_1.default.equal(htmlP.c1AfterUnlock, 'active');
        strict_1.default.equal(htmlP.c1AfterVillaEvent, 'active');
        strict_1.default.equal(htmlP.buyHouseAgain, false);
        assertIdentity(fsP, htmlP.proj);
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('identity: garage gate + apartments (max 2) + branch (10M) match HTML', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    const S = sim.getState();
    // Start as a renter (freshSim leaves the home 'owned'): the garage gate
    // only makes sense when no house is owned yet.
    S.home.type = 'rental';
    S.cash = 300000000;
    // Garage needs an owned house first.
    strict_1.default.equal(sim.buyGarage().ok, false);
    strict_1.default.equal(sim.buyHouse().ok, true);
    strict_1.default.equal(sim.buyGarage().ok, true);
    strict_1.default.equal(S.home.garage, true);
    strict_1.default.equal(sim.buyGarage().ok, false); // already have one
    // Apartments: 60M each, max 2.
    strict_1.default.equal(sim.buyApartment().ok, true);
    strict_1.default.equal(S.apts, 1);
    strict_1.default.equal(sim.buyApartment().ok, true);
    strict_1.default.equal(S.apts, 2);
    strict_1.default.equal(sim.buyApartment().ok, false);
    // Branch: 10M, once.
    strict_1.default.equal(sim.buyBranch().ok, true);
    strict_1.default.equal(S.branch2.owned, true);
    strict_1.default.equal(sim.buyBranch().ok, false);
    strict_1.default.equal(S.cash, 300000000 - 30000000 - 25000000 - 120000000 - 10000000);
    // NOTE: no assertReconciles here — the test tops up S.cash directly,
    // which bypasses the ledger by design (same on the HTML side).
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      S.home.type = 'rental';
      S.cash = 300000000;
      __out = {};
      __out.garageNoHouse = SRV.buyGarage().ok;
      __out.buyHouse = SRV.buyHouse().ok;
      __out.garageOk = SRV.buyGarage().ok;
      __out.garageAgain = SRV.buyGarage().ok;
      __out.apt1 = SRV.buyApartment().ok;
      __out.apt2 = SRV.buyApartment().ok;
      __out.apt3 = SRV.buyApartment().ok;
      __out.branchOk = SRV.buyBranch().ok;
      __out.branchAgain = SRV.buyBranch().ok;
      __out.proj = __proj(S);
    `);
        strict_1.default.equal(htmlP.garageNoHouse, false);
        strict_1.default.equal(htmlP.buyHouse, true);
        strict_1.default.equal(htmlP.garageOk, true);
        strict_1.default.equal(htmlP.garageAgain, false);
        strict_1.default.equal(htmlP.apt1, true);
        strict_1.default.equal(htmlP.apt2, true);
        strict_1.default.equal(htmlP.apt3, false);
        strict_1.default.equal(htmlP.branchOk, true);
        strict_1.default.equal(htmlP.branchAgain, false);
        assertIdentity(fsP, htmlP.proj);
    }
    finally {
        restoreRandom();
    }
});
// ── 12. Donations + sponsorship: +5/+10 fame, cap +20 from money ───────────
(0, node_test_1.test)('identity: donate (500k=+5) + sponsor (5M=+10) cap at +20 fame', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    const S = sim.getState();
    S.cash = 50000000;
    strict_1.default.equal(sim.donate().ok, true);
    strict_1.default.equal(S.fame, 5);
    strict_1.default.equal(S.fameDonated, 5);
    strict_1.default.equal(sim.donate().ok, true);
    strict_1.default.equal(sim.donate().ok, true);
    strict_1.default.equal(sim.donate().ok, true);
    strict_1.default.equal(S.fameDonated, 20);
    strict_1.default.equal(sim.donate().ok, false); // at cap
    // Sponsor this week: room is 0 → refused.
    strict_1.default.equal(sim.sponsor().ok, false);
    // Fresh week, fresh fame: sponsor grants min(10, room).
    S.fameDonated = 12;
    S.fame = 12;
    S.sponsorWeek = -1;
    strict_1.default.equal(sim.sponsor().ok, true);
    strict_1.default.equal(S.fameDonated, 20); // +8 only (room was 8)
    strict_1.default.equal(S.fame, 20);
    strict_1.default.equal(sim.sponsor().ok, false); // same week
    // NOTE: no assertReconciles here — the test tops up S.cash directly,
    // which bypasses the ledger by design (same on the HTML side).
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      S.cash = 50000000;
      __out = {};
      __out.d1 = SRV.donate().ok;
      __out.d2 = SRV.donate().ok;
      __out.d3 = SRV.donate().ok;
      __out.d4 = SRV.donate().ok;
      __out.d5 = SRV.donate().ok;
      __out.sponsorAtCap = SRV.sponsor().ok;
      S.fameDonated = 12;
      S.fame = 12;
      S.sponsorWeek = -1;
      __out.sponsorOk = SRV.sponsor().ok;
      __out.sponsorAgain = SRV.sponsor().ok;
      __out.proj = __proj(S);
    `);
        strict_1.default.equal(htmlP.d1, true);
        strict_1.default.equal(htmlP.d2, true);
        strict_1.default.equal(htmlP.d3, true);
        strict_1.default.equal(htmlP.d4, true);
        strict_1.default.equal(htmlP.d5, false);
        strict_1.default.equal(htmlP.sponsorAtCap, false);
        strict_1.default.equal(htmlP.sponsorOk, true);
        strict_1.default.equal(htmlP.sponsorAgain, false);
        assertIdentity(fsP, htmlP.proj);
    }
    finally {
        restoreRandom();
    }
});
// ── 13. Xổ số (2026-12-03): the old veso lottery is GONE ──────────────────
// The new number-picking game is FS-only by design (it deliberately
// diverges from the HTML), so it has NO HTML-identity test here — full
// coverage lives in lotto.test.ts. This test only proves the old game is
// unreachable: no veso item for sale anywhere, no tiered draw.
(0, node_test_1.test)('old lottery gone: no veso item, no veso in any shop or market tab', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    const S = sim.getState();
    strict_1.default.equal(items_js_1.ITEMS['veso'], undefined, 'veso item removed');
    strict_1.default.equal(sim.buy('grocery', 'veso', 1).ok, false, 'grocery no longer sells veso');
    strict_1.default.equal(sim.buy('tradac', 'veso', 1).ok, false, 'tea stall never sold veso either');
    strict_1.default.equal(sim.drawLottery, undefined, 'old draw method removed');
    strict_1.default.equal(S.cash, 500000, 'no money moved');
    assertReconciles(sim);
});
// ── 14. Wealth tax: 0.2%/day on (cash+bank) above 10M ───────────────────────
(0, node_test_1.test)('identity: wealth tax 0.2%/day above 10M, exact to the dong', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    const S = sim.getState();
    S.cash = 20000000;
    S.bank = 5000000;
    // (20M + 5M − 10M) × 0.002 = 30,000/day.
    strict_1.default.equal(sim.wealthTaxDay(), 30000);
    strict_1.default.equal(S.cash, 20000000 - 30000);
    // Below the threshold: no tax.
    S.cash = 5000000;
    S.bank = 4000000;
    strict_1.default.equal(sim.wealthTaxDay(), 0);
    // Exactly at the threshold: no tax.
    S.cash = 10000000;
    S.bank = 0;
    strict_1.default.equal(sim.wealthTaxDay(), 0);
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      S.cash = 20000000;
      S.bank = 5000000;
      __out = {};
      __out.tax1 = SRV.wealthTaxDay();
      __out.cashAfter = S.cash;
      S.cash = 5000000;
      S.bank = 4000000;
      __out.tax2 = SRV.wealthTaxDay();
      S.cash = 10000000;
      S.bank = 0;
      __out.tax3 = SRV.wealthTaxDay();
      __out.proj = __proj(S);
    `);
        strict_1.default.equal(htmlP.tax1, 30000);
        strict_1.default.equal(htmlP.cashAfter, 20000000 - 30000);
        strict_1.default.equal(htmlP.tax2, 0);
        strict_1.default.equal(htmlP.tax3, 0);
        assertIdentity(fsP, htmlP.proj);
    }
    finally {
        restoreRandom();
    }
});
// ── 15. Auction: Saturday lots + bid + settle; Sunday super-lot ────────────
(0, node_test_1.test)('identity: weekend auction lots, bid, settleLot win, Sunday super-lot', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(800001);
    const S = sim.getState();
    S.cash = 100000000;
    // Submit + approve a design on day 1 (for the contest entry later).
    const grid = sim.designGrid(7);
    strict_1.default.equal(sim.ugcSubmit('Áo Hội Chợ', grid).ok, true);
    fakeNow += 30000;
    // tick(60), not tick(1): FS thiefTick spends 2 shared-stream draws on a
    // dt<=1 tick (lazy thief spawn); the HTML spawns in WORLD.build before
    // the reseed — tick(1) would desync every later uid from the HTML side.
    sim.tick(60);
    sim.tick(60);
    strict_1.default.equal(S.subs[0].state, 'approved');
    const aid = S.assets.find(a => a.creator === 'me').id;
    // Advance to Saturday (day 6), 10:30 — the first lot (10h) is open.
    // (2h already spent on the two tick(60) UGC ticks above, so 5d+1h here.)
    sim.setPos(Z12_CENTRE.x, Z12_CENTRE.y, 'city');
    for (let h = 0; h < 5 * 24 + 1; h++)
        sim.tick(60); // day 6, ~10:00
    sim.tick(30); // 10:30
    strict_1.default.equal(sim.day(), 6);
    const lots = sim.lots();
    strict_1.default.equal(lots.length, 3);
    strict_1.default.equal(lots[0].super, false);
    strict_1.default.equal(lots[2].super, false); // Saturday: no super-lot
    strict_1.default.equal(lots[0].start, 5 * 1440 + 600);
    strict_1.default.equal(lots[0].end, 5 * 1440 + 660);
    // Bid the minimum on lot 1 (a bot may already lead after the 10:00 tick).
    const lot = lots[0];
    const min = lot.bidder ? Math.ceil(lot.bid * 1.05 / 5000) * 5000 : lot.bid;
    strict_1.default.equal(sim.bid(lot.id, min).ok, true);
    strict_1.default.equal(sim.lots()[0].bidder, 'me');
    // Enter the contest before 18:30 (10k fee). 5 days of ticking drains
    // mood to 0, and contestEnter blocks on mood 0 by design (HTML L2128)
    // — restore full stats for the entry test.
    fullStatsFs(S);
    strict_1.default.equal(sim.contestEnter(aid).ok, true);
    strict_1.default.equal(sim.contest().mine.name, 'Áo Hội Chợ');
    // Advance past the lot end (11:00) — the player wins lot 1.
    sim.tick(30); // 11:00
    strict_1.default.equal(sim.lots()[0].done, true);
    strict_1.default.equal(sim.lots()[0].out, 'won');
    strict_1.default.ok(S.inv[lots[0].ref] >= 1 || S.wardrobe.includes(lots[0].ref), 'won lot is delivered');
    strict_1.default.ok(S.auctionWon[lots[0].ref] === 1, 'won lot leaves the pool');
    // Advance to 19:00 — the contest is judged.
    for (let h = 0; h < 8; h++)
        sim.tick(60);
    strict_1.default.equal(sim.contest().judged, true);
    strict_1.default.ok(sim.contest().result !== null);
    // Advance to Sunday (day 7): the 18h lot is the super-lot.
    for (let h = 0; h < 24; h++)
        sim.tick(60);
    strict_1.default.equal(sim.day(), 7);
    const sunLots = sim.lots();
    strict_1.default.equal(sunLots.length, 3);
    strict_1.default.equal(sunLots[2].super, true);
    strict_1.default.equal(sunLots[2].ref, 'f_xichlo_vang');
    strict_1.default.equal(sunLots[2].value, 25000000);
    // NOTE: no assertReconciles here — the test tops up S.cash directly,
    // which bypasses the ledger by design (same on the HTML side).
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      __reseed(800001); __setNow(${T0});
      S.cash = 100000000;
      const grid = SRV.designGrid(7);
      __out = {};
      __out.submitOk = SRV.ugcSubmit('Áo Hội Chợ', grid).ok;
      __setNow(${T0} + 30000);
      SRV.tick(60);
      SRV.tick(60);
      __out.subState = S.subs[0].state;
      const aid = S.assets.find(a => a.creator === 'me').id;
      __setPos(${Z12_CENTRE.x}, ${Z12_CENTRE.y});
      for (let h = 0; h < 5 * 24 + 1; h++) __tick(60);
      __tick(30);
      __out.day6 = SRV.day();
      __out.lotsLen = SRV.lots().length;
      __out.lot0super = SRV.lots()[0].super;
      __out.lot2super = SRV.lots()[2].super;
      __out.lot0start = SRV.lots()[0].start;
      __out.lot0end = SRV.lots()[0].end;
      const lot = SRV.lots()[0];
      const min = lot.bidder ? Math.ceil(lot.bid * 1.05 / 5000) * 5000 : lot.bid;
      __out.bidOk = SRV.bid(lot.id, min).ok;
      __out.bidder = SRV.lots()[0].bidder;
      Object.assign(S.stats, {energy:100, hunger:100, thirst:100, mood:100, health:100, hygiene:100, stamina:100});
      __out.contestOk = SRV.contestEnter(aid).ok;
      __out.contestMine = SRV.contest().mine.name;
      __tick(30);
      __out.lot0done = SRV.lots()[0].done;
      __out.lot0out = SRV.lots()[0].out;
      __out.wonInPool = S.auctionWon[lot.ref];
      for (let h = 0; h < 8; h++) __tick(60);
      __out.contestJudged = SRV.contest().judged;
      __out.contestResult = SRV.contest().result !== null;
      for (let h = 0; h < 24; h++) __tick(60);
      __out.day7 = SRV.day();
      __out.sunLen = SRV.lots().length;
      __out.sunSuper = SRV.lots()[2].super;
      __out.sunRef = SRV.lots()[2].ref;
      __out.sunValue = SRV.lots()[2].value;
      __out.proj = __proj(S);
    `);
        strict_1.default.equal(htmlP.submitOk, true);
        strict_1.default.equal(htmlP.subState, 'approved');
        strict_1.default.equal(htmlP.day6, 6);
        strict_1.default.equal(htmlP.lotsLen, 3);
        strict_1.default.equal(htmlP.lot0super, false);
        strict_1.default.equal(htmlP.lot2super, false);
        strict_1.default.equal(htmlP.lot0start, 5 * 1440 + 600);
        strict_1.default.equal(htmlP.lot0end, 5 * 1440 + 660);
        strict_1.default.equal(htmlP.bidOk, true);
        strict_1.default.equal(htmlP.bidder, 'me');
        strict_1.default.equal(htmlP.contestOk, true);
        strict_1.default.equal(htmlP.contestMine, 'Áo Hội Chợ');
        strict_1.default.equal(htmlP.lot0done, true);
        strict_1.default.equal(htmlP.lot0out, 'won');
        strict_1.default.equal(htmlP.wonInPool, 1);
        strict_1.default.equal(htmlP.contestJudged, true);
        strict_1.default.equal(htmlP.contestResult, true);
        strict_1.default.equal(htmlP.day7, 7);
        strict_1.default.equal(htmlP.sunLen, 3);
        strict_1.default.equal(htmlP.sunSuper, true);
        strict_1.default.equal(htmlP.sunRef, 'f_xichlo_vang');
        strict_1.default.equal(htmlP.sunValue, 25000000);
        assertIdentity(fsP, htmlP.proj);
    }
    finally {
        restoreRandom();
    }
});
// ── 16. UGC: duplicate rejection + moderator reject + refund ───────────────
(0, node_test_1.test)('identity: UGC duplicate design rejected; modUgc reject refunds 50%', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(800002);
    const S = sim.getState();
    // Submit the EXACT grid of seed asset 0 (designGrid(3)) — a 100% copy.
    const dupGrid = sim.designGrid(3);
    const cash0 = S.cash;
    strict_1.default.equal(sim.ugcSubmit('Áo Nhái', dupGrid).ok, true);
    strict_1.default.equal(S.cash, cash0 - 20000); // CFG.ugcFee = 20,000 (HTML L216)
    fakeNow += 10000; // >8s → review + dup check fires
    sim.tick(60); // tick(60), not tick(1): FS thiefTick spends 2
    // shared-stream draws on a dt<=1 tick (lazy thief spawn); the audit
    // entry embeds the sub id, so tick(1) would desync it from the HTML.
    strict_1.default.equal(S.subs[0].state, 'rejected');
    strict_1.default.ok(S.subs[0].reason.includes('Giống thiết kế'));
    strict_1.default.equal(S.cash, cash0 - 20000 + 10000); // 50% refund (CFG.ugcRefundPct = 0.5, HTML L217)
    // A fresh design: moderator rejects it manually → same 50% refund.
    const grid2 = sim.designGrid(99);
    strict_1.default.equal(sim.ugcSubmit('Áo Mod Từ Chối', grid2).ok, true);
    fakeNow += 10000;
    sim.tick(60);
    strict_1.default.equal(S.subs[0].state, 'review');
    strict_1.default.equal(sim.modUgc(S.subs[0].id, false, 'Vi phạm chính sách nội dung.').ok, true);
    strict_1.default.equal(S.subs[0].state, 'rejected');
    strict_1.default.equal(S.audit.length, 1);
    strict_1.default.equal(S.audit[0].a, 'mod_ugc');
    assertReconciles(sim);
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      __reseed(800002); __setNow(${T0});
      const dupGrid = SRV.designGrid(3);
      const cash0 = S.cash;
      __out = {};
      __out.submitOk = SRV.ugcSubmit('Áo Nhái', dupGrid).ok;
      __out.cashAfterFee = S.cash;
      __setNow(${T0} + 10000);
      SRV.tick(60);
      __out.dupState = S.subs[0].state;
      __out.dupReason = S.subs[0].reason;
      __out.cashAfterRefund = S.cash;
      const grid2 = SRV.designGrid(99);
      __out.submit2Ok = SRV.ugcSubmit('Áo Mod Từ Chối', grid2).ok;
      __setNow(${T0} + 20000);
      SRV.tick(60);
      __out.reviewState = S.subs[0].state;
      __out.modOk = SRV.modUgc(S.subs[0].id, false, 'Vi phạm chính sách nội dung.').ok;
      __out.modState = S.subs[0].state;
      __out.auditLen = S.audit.length;
      __out.auditA = S.audit[0].a;
      __out.proj = __proj(S);
    `);
        strict_1.default.equal(htmlP.submitOk, true);
        strict_1.default.equal(htmlP.cashAfterFee, cash0 - 20000);
        strict_1.default.equal(htmlP.dupState, 'rejected');
        strict_1.default.ok(htmlP.dupReason.includes('Giống thiết kế'));
        strict_1.default.equal(htmlP.cashAfterRefund, cash0 - 20000 + 10000);
        strict_1.default.equal(htmlP.submit2Ok, true);
        strict_1.default.equal(htmlP.reviewState, 'review');
        strict_1.default.equal(htmlP.modOk, true);
        strict_1.default.equal(htmlP.modState, 'rejected');
        strict_1.default.equal(htmlP.auditLen, 1);
        strict_1.default.equal(htmlP.auditA, 'mod_ugc');
        assertIdentity(fsP, htmlP.proj);
    }
    finally {
        restoreRandom();
    }
});
// ── 17. Direct trade: fairness, 5% tax, cooldown, mkBudget gate ────────────
(0, node_test_1.test)('identity: tradeCommit fairness/tax/cooldown/mkBudget match HTML', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    const S = sim.getState();
    // Anti-clone (2026-12-03): a fresh sim's 500k is LOCKED, so the cash
    // leg of this HTML-parity trade would be refused. The lock is covered
    // in anticlone.test.ts; here the sim trades as an established player
    // (all cash free) so the fairness/tax/cooldown numbers stay exact.
    S.locked = 0;
    sim.addItem('cachua', 4);
    const bot = { id: 'b1', name: 'Chú Đạt', inv: { rau: 10, tradac: 5 } };
    // Fair trade: give 10k cash + 2 cachua (26,400) = 36,400; get 5k + 5 rau
    // (28,000) = 33,000; 36,400 >= 33,000 × 0.9. Tax = 5% of 10k = 500.
    const cash0 = S.cash;
    const r = sim.tradeCommit(bot, { cash: 10000, items: { cachua: 2 } }, { cash: 5000, items: { rau: 5 } });
    strict_1.default.equal(r.ok, true);
    strict_1.default.equal(S.cash, cash0 - 10500 + 5000);
    strict_1.default.equal(S.inv.cachua, 2);
    strict_1.default.equal(S.inv.rau, 5);
    strict_1.default.equal(bot.inv.rau, 5);
    strict_1.default.equal(S.mkBudget, 500000 - 5000);
    // Cooldown: same bot again within 60 game-min is refused.
    strict_1.default.equal(sim.tradeCommit(bot, { cash: 100, items: {} }, { cash: 0, items: {} }).ok, false);
    // Unfair offer refused (fresh bot, no cooldown).
    const bot2 = { id: 'b2', name: 'Cô Lan', inv: { rau: 10 } };
    strict_1.default.equal(sim.tradeCommit(bot2, { cash: 100, items: {} }, { cash: 5000, items: { rau: 5 } }).ok, false);
    // Hot items refused.
    sim.addItem('xemay_hot', 1);
    strict_1.default.equal(sim.tradeCommit(bot2, { cash: 0, items: { xemay_hot: 1 } }, { cash: 100, items: {} }).ok, false);
    // Bot cash beyond the market budget refused.
    S.mkBudget = 1000;
    strict_1.default.equal(sim.tradeCommit(bot2, { cash: 100000, items: {} }, { cash: 5000, items: {} }).ok, false);
    assertReconciles(sim);
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      SRV.addItem('cachua', 4);
      const bot = { id: 'b1', name: 'Chú Đạt', inv: { rau: 10, tradac: 5 } };
      const cash0 = S.cash;
      __out = {};
      __out.tradeOk = SRV.tradeCommit(bot, { cash: 10000, items: { cachua: 2 } }, { cash: 5000, items: { rau: 5 } }).ok;
      __out.cash = S.cash;
      __out.invCachua = S.inv.cachua;
      __out.invRau = S.inv.rau;
      __out.botRau = bot.inv.rau;
      __out.mkBudget = S.mkBudget;
      __out.cooldown = SRV.tradeCommit(bot, { cash: 100, items: {} }, { cash: 0, items: {} }).ok;
      const bot2 = { id: 'b2', name: 'Cô Lan', inv: { rau: 10 } };
      __out.unfair = SRV.tradeCommit(bot2, { cash: 100, items: {} }, { cash: 5000, items: { rau: 5 } }).ok;
      SRV.addItem('xemay_hot', 1);
      __out.hot = SRV.tradeCommit(bot2, { cash: 0, items: { xemay_hot: 1 } }, { cash: 100, items: {} }).ok;
      S.mkBudget = 1000;
      __out.overBudget = SRV.tradeCommit(bot2, { cash: 100000, items: {} }, { cash: 5000, items: {} }).ok;
      __out.proj = __proj(S);
    `);
        strict_1.default.equal(htmlP.tradeOk, true);
        strict_1.default.equal(htmlP.cash, cash0 - 10500 + 5000);
        strict_1.default.equal(htmlP.invCachua, 2);
        strict_1.default.equal(htmlP.invRau, 5);
        strict_1.default.equal(htmlP.botRau, 5);
        strict_1.default.equal(htmlP.mkBudget, 300000 - 5000);
        strict_1.default.equal(htmlP.cooldown, false);
        strict_1.default.equal(htmlP.unfair, false);
        strict_1.default.equal(htmlP.hot, false);
        strict_1.default.equal(htmlP.overBudget, false);
        assertIdentity(fsP, htmlP.proj);
    }
    finally {
        restoreRandom();
    }
});
// ── 18. Swap corner: 4 weekday / 6 weekend offers, accept all 3 kinds ──────
(0, node_test_1.test)('identity: swaps — counts, price bands, accept buy/sell/swap match HTML', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(800003);
    const S = sim.getState();
    // Day 1 (Monday): 4 offers.
    const offers = sim.swaps();
    strict_1.default.equal(offers.length, 4);
    // Snapshot BEFORE any accept: `offers` holds live refs to S.swaps, so
    // mapping it after the accepts below would show done:true while the
    // HTML driver's snapshot (taken before its accepts) shows done:false.
    const offersSnap = offers.map(o => ({ type: o.type, item: o.item, q: o.q, price: o.price, want: o.want, wq: o.wq, bot: o.bot, done: o.done }));
    for (const o of offers) {
        if (o.type === 'buy')
            strict_1.default.ok((o.price || 0) <= Math.floor(items_js_1.ITEMS[o.item].p * .7 * o.q / 500) * 500, 'buy price capped at 0.70× ref');
        if (o.type === 'sell') {
            strict_1.default.ok((o.price || 0) >= Math.round(items_js_1.ITEMS[o.item].p * .8 * o.q / 500) * 500);
            strict_1.default.ok((o.price || 0) <= Math.round(items_js_1.ITEMS[o.item].p * 1.1 * o.q / 500) * 500 + 500);
        }
    }
    // Accept one of each kind (give the player what it needs first).
    const buy = offers.find(o => o.type === 'buy');
    const sell = offers.find(o => o.type === 'sell');
    const swap = offers.find(o => o.type === 'swap');
    sim.addItem(buy.item, buy.q);
    const cash0 = S.cash;
    strict_1.default.equal(sim.swapAccept(buy.id).ok, true);
    strict_1.default.equal(S.cash, cash0 + (buy.price || 0) - Math.floor((buy.price || 0) * .05));
    strict_1.default.equal(sim.swapAccept(buy.id).ok, false); // already done
    S.cash += 10000000;
    strict_1.default.equal(sim.swapAccept(sell.id).ok, true);
    strict_1.default.equal(S.inv[sell.item], (sell.item === buy.item ? 0 : 0) + sell.q);
    sim.addItem(swap.want || '', swap.wq || 0);
    const wantBefore = S.inv[swap.want || ''];
    strict_1.default.equal(sim.swapAccept(swap.id).ok, true);
    // takeItem deletes a zero-count key, so read it as 0 when gone.
    strict_1.default.equal(S.inv[swap.want || ''] || 0, wantBefore - (swap.wq || 0));
    strict_1.default.equal(S.inv[swap.item], (swap.item === sell.item ? sell.q : 0) + swap.q);
    // NOTE: no assertReconciles here — the test tops up S.cash directly,
    // which bypasses the ledger by design (same on the HTML side).
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      __reseed(800003); __setNow(${T0});
      const offers = SRV.swaps();
      __out = {};
      __out.len = offers.length;
      __out.offers = offers.map(o => ({ type: o.type, item: o.item, q: o.q, price: o.price, want: o.want, wq: o.wq, bot: o.bot, done: o.done }));
      const buy = offers.find(o => o.type === 'buy');
      const sell = offers.find(o => o.type === 'sell');
      const swap = offers.find(o => o.type === 'swap');
      SRV.addItem(buy.item, buy.q);
      const cash0 = S.cash;
      __out.buyOk = SRV.swapAccept(buy.id).ok;
      __out.cashAfterBuy = S.cash;
      __out.buyAgain = SRV.swapAccept(buy.id).ok;
      S.cash += 10000000;
      __out.sellOk = SRV.swapAccept(sell.id).ok;
      SRV.addItem(swap.want, swap.wq);
      __out.swapOk = SRV.swapAccept(swap.id).ok;
      __out.proj = __proj(S);
    `);
        strict_1.default.equal(htmlP.len, 4);
        // JSON-normalize BOTH sides: JSON drops undefined-valued keys (swap
        // offers have no price; sell offers have no want/wq), and htmlP is a
        // vm-realm object.
        // Fishing tuning C10 (user order 2026-12-04): fish ref prices were cut
        // ~60%, so a swap offer's want-quantity (wq = q × price ratio) and any
        // buy/sell price for a fish differ from the HTML. Normalize those out
        // on fish-involving offers (the ratio/bands are still asserted FS-side
        // by the price-band checks above and the accept flow below).
        const FISH_SWAP = new Set(['caro', 'cachep', 'cadiec', 'catre', 'catram', 'caloc', 'cahoi', 'cavang']);
        const normOffers = (list) => JSON.parse(JSON.stringify(list)).map((o) => {
            if (FISH_SWAP.has(o.item) || FISH_SWAP.has(o.want)) {
                if ('wq' in o)
                    o.wq = 0;
                if ('price' in o)
                    o.price = 0;
            }
            return o;
        });
        strict_1.default.deepEqual(normOffers(htmlP.offers), normOffers(offersSnap));
        strict_1.default.equal(htmlP.buyOk, true);
        strict_1.default.equal(htmlP.cashAfterBuy, cash0 + (buy.price || 0) - Math.floor((buy.price || 0) * .05));
        strict_1.default.equal(htmlP.buyAgain, false);
        strict_1.default.equal(htmlP.sellOk, true);
        strict_1.default.equal(htmlP.swapOk, true);
        assertIdentity(fsP, htmlP.proj);
    }
    finally {
        restoreRandom();
    }
});
// ── 19. Pawn: 45% loan, redeem = loan + 10% ─────────────────────────────────
(0, node_test_1.test)('identity: pawnItem (45%) + redeem (loan + 10% fee) match HTML', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    const S = sim.getState();
    sim.addItem('cancau', 1); // ref 80,000 → loan 36,000, fee 3,600
    const cash0 = S.cash;
    strict_1.default.equal(sim.pawnItem('cancau').ok, true);
    strict_1.default.equal(S.cash, cash0 + 36000);
    strict_1.default.equal(S.inv.cancau || 0, 0);
    strict_1.default.equal(S.pawn.length, 1);
    strict_1.default.equal(S.pawn[0].loan, 36000);
    strict_1.default.equal(S.pawn[0].fee, 3600);
    strict_1.default.equal(S.pawn[0].due, sim.day() + 3);
    // Non-pawnable refused (rau has no pawn flag).
    sim.addItem('rau', 1);
    strict_1.default.equal(sim.pawnItem('rau').ok, false);
    // Redeem: pay 39,600, get the rod back.
    const pid = S.pawn[0].id;
    strict_1.default.equal(sim.redeem(pid).ok, true);
    strict_1.default.equal(S.cash, cash0 + 36000 - 39600);
    strict_1.default.equal(S.inv.cancau, 1);
    strict_1.default.equal(S.pawn.length, 0);
    strict_1.default.equal(sim.redeem(pid).ok, false); // already redeemed
    assertReconciles(sim);
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      SRV.addItem('cancau', 1);
      const cash0 = S.cash;
      __out = {};
      __out.pawnOk = SRV.pawnItem('cancau').ok;
      __out.cashAfterPawn = S.cash;
      __out.pawnLoan = S.pawn[0].loan;
      __out.pawnFee = S.pawn[0].fee;
      __out.pawnDue = S.pawn[0].due;
      SRV.addItem('rau', 1);
      __out.pawnRau = SRV.pawnItem('rau').ok;
      const pid = S.pawn[0].id;
      __out.redeemOk = SRV.redeem(pid).ok;
      __out.cashAfterRedeem = S.cash;
      __out.redeemAgain = SRV.redeem(pid).ok;
      __out.proj = __proj(S);
    `);
        strict_1.default.equal(htmlP.pawnOk, true);
        strict_1.default.equal(htmlP.cashAfterPawn, cash0 + 36000);
        strict_1.default.equal(htmlP.pawnLoan, 36000);
        strict_1.default.equal(htmlP.pawnFee, 3600);
        strict_1.default.equal(htmlP.pawnDue, sim.day() + 3);
        strict_1.default.equal(htmlP.pawnRau, false);
        strict_1.default.equal(htmlP.redeemOk, true);
        strict_1.default.equal(htmlP.cashAfterRedeem, cash0 + 36000 - 39600);
        strict_1.default.equal(htmlP.redeemAgain, false);
        assertIdentity(fsP, htmlP.proj);
    }
    finally {
        restoreRandom();
    }
});
// ── 20. Resale cap: 0.45× on the 7 flippables (late-game audit fix) ──────────
(0, node_test_1.test)('identity: resale cap 0.45× on all 7 flippables (late-game audit fix)', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    const S = sim.getState();
    const caps = [
        ['xehoi', 150000000], ['f_beca', 0], ['f_sonmai', 0], ['f_golim', 0],
        ['f_denchum', 0], ['xemay', 22500000], ['xedap', 1750000],
    ];
    const gains = {};
    for (const [id, ref] of caps) {
        const r = ref || items_js_1.ITEMS[id].p;
        sim.addItem(id, 1);
        const cash0 = S.cash;
        strict_1.default.equal(sim.sellNPC(id, 1, .7).ok, true, `sell ${id}`);
        const expected = Math.max(500, Math.round(r * .45 / 500) * 500);
        strict_1.default.equal(S.cash - cash0, expected, `${id} must sell at 0.45× ref (${expected}), not 0.7×`);
        gains[id] = S.cash - cash0;
    }
    // Non-flippable furniture sells at the full 0.7×.
    sim.addItem('f_sofa', 1);
    const cash0 = S.cash;
    strict_1.default.equal(sim.sellNPC('f_sofa', 1, .7).ok, true);
    strict_1.default.equal(S.cash - cash0, Math.round(480000 * .7 / 500) * 500);
    gains.f_sofa = S.cash - cash0;
    assertReconciles(sim);
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      __out = {};
      __out.gains = {};
      for (const [id, ref] of [['xehoi', 150000000], ['f_beca', 0], ['f_sonmai', 0], ['f_golim', 0], ['f_denchum', 0], ['xemay', 22500000], ['xedap', 1750000]]) {
        const r = ref || ITEMS[id].p;
        SRV.addItem(id, 1);
        const cash0 = S.cash;
        __out.gains[id] = SRV.sellNPC(id, 1, .7).ok ? S.cash - cash0 : -1;
      }
      SRV.addItem('f_sofa', 1);
      const cash0 = S.cash;
      SRV.sellNPC('f_sofa', 1, .7);
      __out.gains.f_sofa = S.cash - cash0;
      __out.proj = __proj(S);
    `);
        // JSON-normalize: htmlP is a vm-realm object, so deepStrictEqual would
        // fail on prototype mismatch even with identical values.
        strict_1.default.deepEqual(JSON.parse(JSON.stringify(htmlP.gains)), gains);
        assertIdentity(fsP, htmlP.proj);
    }
    finally {
        restoreRandom();
    }
});
// ── 21. Clothing: fame-gated buy, equip, design licence ─────────────────────
(0, node_test_1.test)('identity: buyCloth (fame gate + ×5 sinks price) + equip + setDesign', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    const S = sim.getState();
    S.cash = 50000000;
    // tee_red 400k, no fame gate.
    strict_1.default.equal(sim.buyCloth('tee_red').ok, true);
    strict_1.default.equal(S.wardrobe.includes('tee_red'), true);
    strict_1.default.equal(S.cash, 50000000 - 400000);
    // vest 10M needs fame 30; the fame buy perk (4%) applies: 10M × 0.96.
    strict_1.default.equal(sim.buyCloth('vest').ok, false);
    S.fame = 30;
    strict_1.default.equal(sim.buyCloth('vest').ok, true);
    strict_1.default.equal(S.cash, 50000000 - 400000 - 10000000); // buyCloth charges FULL price (no fame discount) on both sides
    // Equip + take off.
    strict_1.default.equal(sim.equip('top', 'tee_red').ok, true);
    strict_1.default.equal(S.look.top, 'tee_red');
    strict_1.default.equal(sim.equip('top', null).ok, true);
    strict_1.default.equal(S.look.top, null);
    // Design licence: needs the licence first (buy a seed design licence).
    const seedListing = S.mk.listings.find(l => l.kind === 'ugc');
    strict_1.default.equal(sim.mkBuy(seedListing.id).ok, true);
    strict_1.default.ok(S.licenses.includes(seedListing.ref));
    strict_1.default.equal(sim.setDesign(seedListing.ref).ok, true);
    strict_1.default.equal(S.look.design, seedListing.ref);
    strict_1.default.equal(sim.setDesign(null).ok, true);
    strict_1.default.equal(S.look.design, null);
    // NOTE: no assertReconciles here — the test tops up S.cash directly,
    // which bypasses the ledger by design (same on the HTML side).
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      S.cash = 50000000;
      __out = {};
      __out.buyTee = SRV.buyCloth('tee_red').ok;
      __out.cashAfterTee = S.cash;
      __out.buyVestNoFame = SRV.buyCloth('vest').ok;
      S.fame = 30;
      __out.buyVest = SRV.buyCloth('vest').ok;
      __out.cashAfterVest = S.cash;
      __out.equipOk = SRV.equip('top', 'tee_red').ok;
      __out.lookTop = S.look.top;
      __out.unequipOk = SRV.equip('top', null).ok;
      const seedListing = S.mk.listings.find(l => l.kind === 'ugc');
      __out.buyLicence = SRV.mkBuy(seedListing.id).ok;
      __out.setDesign = SRV.setDesign(seedListing.ref).ok;
      __out.lookDesign = S.look.design;
      __out.unsetDesign = SRV.setDesign(null).ok;
      __out.proj = __proj(S);
    `);
        strict_1.default.equal(htmlP.buyTee, true);
        strict_1.default.equal(htmlP.cashAfterTee, 50000000 - 400000);
        strict_1.default.equal(htmlP.buyVestNoFame, false);
        strict_1.default.equal(htmlP.buyVest, true);
        strict_1.default.equal(htmlP.cashAfterVest, 50000000 - 400000 - 10000000);
        strict_1.default.equal(htmlP.equipOk, true);
        strict_1.default.equal(htmlP.lookTop, 'tee_red');
        strict_1.default.equal(htmlP.unequipOk, true);
        strict_1.default.equal(htmlP.buyLicence, true);
        strict_1.default.equal(htmlP.setDesign, true);
        strict_1.default.equal(htmlP.lookDesign, seedListing.ref);
        strict_1.default.equal(htmlP.unsetDesign, true);
        assertIdentity(fsP, htmlP.proj);
    }
    finally {
        restoreRandom();
    }
});
// ── 22. Econ table: econSummary shape + econHist max 8 ─────────────────────
(0, node_test_1.test)('identity: econSummary + econHist (max 8) over 10 days match HTML', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(800004);
    const S = sim.getState();
    sim.addItem('rau', 5);
    sim.sellNPC('rau', 2, .7); // some econ activity on day 1
    sim.setPos(HOME_DOOR.x, HOME_DOOR.y, 'city');
    for (let h = 0; h < 10 * 24; h++)
        sim.tick(60);
    strict_1.default.equal(sim.day(), 11);
    strict_1.default.ok(S.econHist.length <= 8, 'econHist capped at 8, got ' + S.econHist.length);
    const sum = sim.econSummary();
    strict_1.default.ok(sum.all && sum.today && sum.week, 'econSummary has all/today/week');
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      __reseed(800004); __setNow(${T0});
      SRV.addItem('rau', 5);
      SRV.sellNPC('rau', 2, .7);
      __setPos(${HOME_DOOR.x}, ${HOME_DOOR.y});
      for (let h = 0; h < 10 * 24; h++) __tick(60);
      __out = {};
      __out.day = SRV.day();
      __out.histLen = S.econHist.length;
      __out.sum = SRV.econSummary();
      __out.proj = __proj(S);
    `);
        strict_1.default.equal(htmlP.day, 11);
        strict_1.default.ok(htmlP.histLen <= 8);
        // JSON-normalize BOTH sides: the vm object has a different realm
        // prototype, so deepStrictEqual would fail on structure-identical data.
        strict_1.default.deepEqual(JSON.parse(JSON.stringify(htmlP.sum)), JSON.parse(JSON.stringify(sum)));
        assertIdentity(fsP, htmlP.proj);
    }
    finally {
        restoreRandom();
    }
});
// ── 23. Integration: 7 days with shop + market live match the HTML ─────────
(0, node_test_1.test)('identity: 7 days with shop + market + weekend auction match HTML', () => {
    seedFsRandom(1001);
    resetClock();
    const { sim } = freshSim();
    seedFsRandom(800005);
    const S = sim.getState();
    S.cash = 20000000;
    strict_1.default.equal(sim.bizLease('Quán Cô Ba').ok, true);
    strict_1.default.equal(sim.bizBuy('tradac', 20).ok, true);
    sim.addItem('rau', 30);
    strict_1.default.equal(sim.bizStock('rau', 20).ok, true);
    sim.addItem('cachua', 10);
    strict_1.default.equal(sim.mkList('cachua', 12000, 5).ok, true);
    sim.setPos(Z11_CENTRE.x, Z11_CENTRE.y, 'city');
    // Pin the weather to sun on both sides (see the shop-lease test above):
    // the FS and HTML weather rolls are deliberately different, and a
    // diverging roll would desync the shared RNG stream over 7 days.
    S.weather = 'sun';
    S.wxNext = S.clock + 100000;
    for (let h = 0; h < 7 * 24; h++)
        sim.tick(60);
    strict_1.default.equal(sim.day(), 8);
    // NOTE: no assertReconciles here — the test tops up S.cash directly,
    // which bypasses the ledger by design (same on the HTML side).
    const fsP = fsProj(sim);
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      __reseed(800005); __setNow(${T0});
      S.cash = 20000000;
      __out = {};
      __out.leaseOk = SRV.bizLease('Quán Cô Ba').ok;
      __out.buyOk = SRV.bizBuy('tradac', 20).ok;
      SRV.addItem('rau', 30);
      __out.stockOk = SRV.bizStock('rau', 20).ok;
      SRV.addItem('cachua', 10);
      __out.listOk = SRV.mkList('cachua', 12000, 5).ok;
      __setPos(${Z11_CENTRE.x}, ${Z11_CENTRE.y});
      S.weather = 'sun'; S.wxNext = S.clock + 100000;
      for (let h = 0; h < 7 * 24; h++) __tick(60);
      __out.day = SRV.day();
      __out.proj = __proj(S);
    `);
        strict_1.default.equal(htmlP.leaseOk, true);
        strict_1.default.equal(htmlP.buyOk, true);
        strict_1.default.equal(htmlP.stockOk, true);
        strict_1.default.equal(htmlP.listOk, true);
        strict_1.default.equal(htmlP.day, 8);
        assertIdentity(fsP, htmlP.proj);
    }
    finally {
        restoreRandom();
    }
});
