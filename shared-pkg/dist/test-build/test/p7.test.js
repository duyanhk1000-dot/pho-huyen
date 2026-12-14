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
// P7 harness — save + migration. Drives the real Sim class and proves,
// against the HTML game (loaded in a vm with the same seeded RNG + the same
// fake clock), that P7 save behaviour is identical where it is locked:
//   - save round-trip identity vs HTML (serialize -> deserialize -> same
//     projection; no CFG in the save — the cfg-fix);
//   - import of a real HTML ver-9 save fixture (deserialize + catchUp,
//     same projection as HTML GAME.loadJSON);
//   - corrupt-save refusal (validateSaveText + importSaveText/importSaveCode
//     refuse with a clear reason, current state untouched);
//   - migration of older versions (ver-2 defaults, quest-order remap — the
//     P1 cases, re-proven here through the import path);
//   - offline catch-up identity vs HTML (steps, cap 12, 35% stat blend,
//     thief/burglary frozen, playSec frozen);
//   - autosave atomicity (atomicSaveLocal temp -> backup -> swap; load
//     falls back to the backup when live is corrupt; a crashed write
//     leaves the old live untouched);
//   - save-code round-trip (encodeSaveCode/decodeSaveCode identical to the
//     HTML PERSIST.code/fromCode) and the save/info protocol entries.
// Run: npm test (in packages/shared).
//
// Loader copied from p6.test.ts (lines 1–525: stub DOM + vm loader,
// projection, freshSim, drivers, freshPair/reseedBoth/advanceWall).
// The server file store (saveStore.ts) and the client title screen cannot
// run in node --test — they are verified by the live smoke test
// (packages/server/smoke-p7.mjs) and the client build.
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const fs = __importStar(require("node:fs"));
const vm = __importStar(require("node:vm"));
const index_js_1 = require("../src/index.js");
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
    // P5: fire every due timer in due order (the DM-reply setTimeout); repeat
    // timers re-arm. Returns how many fired.
    sandbox.__fireTimers = () => {
        const due = timers.filter((t) => t.due <= vNow).sort((a, b) => a.due - b.due);
        for (const t of due) {
            const i = timers.indexOf(t);
            if (i >= 0)
                timers.splice(i, 1);
            t.fn();
            if (t.repeat)
                timers.push({ ...t, due: vNow + t.ms });
        }
        return due.length;
    };
    sandbox.__chatLog = [];
    vm.createContext(sandbox);
    vm.runInContext(m[1], sandbox, { filename: 'virtual-hanoi.js' });
    // P5: log-only chatLine — still pushes to UI.chat.log (CHAT.send and the
    // DM-reply callback assign .peer on the last entry) but skips render/hud.
    vm.runInContext(`UI.chatLine = function(ch, who, txt) { UI.chat.log.push({ch: ch, who: who, txt: txt, t: SRV.hhmm()}); if (UI.chat.log.length > 150) UI.chat.log.shift(); __chatLog.push({ch: ch, who: who, txt: txt}); };`, sandbox);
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
    ship: { active: !!S.ship.active, orders: S.ship.orders.map(o => ({ from: o.from, to: o.to, fromName: __houseName(o.fromName), toName: __houseName(o.toName), dist: o.dist, fee: o.fee, tip: o.tip, rush: o.rush, hot: !!o.hot, limit: o.limit, state: o.state, expires: o.expires, t0: o.t0 })) },
    postings: S.postings.map(p => ({ employer: p.employer, job: p.job, wage: p.wage, shifts: p.shifts, minLv: p.minLv })),
    contracts: S.contracts.map(c => ({ employer: c.employer, job: c.job, wage: c.wage, left: c.left, total: c.total, status: c.status, day: c.day })),
    session: S.session ? { kind: S.session.kind, day: S.session.day } : null,
    pos: { x: SRV.pos.x, y: SRV.pos.y, scene: SRV.pos.scene },
    weather: S.weather, flood: S.flood,
    fame: S.fame, buff: JSON.parse(JSON.stringify(S.buff)),
    gossipUntil: S.gossipUntil,
    // ── P5 ──
    social: JSON.parse(JSON.stringify(S.social)),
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
        ship: { active: !!S.ship.active, orders: S.ship.orders.map(o => ({ from: o.from, to: o.to, fromName: houseName(o.fromName), toName: houseName(o.toName), dist: o.dist, fee: o.fee, tip: o.tip, rush: o.rush, hot: !!o.hot, limit: o.limit, state: o.state, expires: o.expires, t0: o.t0 })) },
        postings: S.postings.map(p => ({ employer: p.employer, job: p.job, wage: p.wage, shifts: p.shifts, minLv: p.minLv })),
        contracts: S.contracts.map(c => ({ employer: c.employer, job: c.job, wage: c.wage, left: c.left, total: c.total, status: c.status, day: c.day })),
        session: S.session ? { kind: S.session.kind, day: S.session.day } : null,
        pos: { ...sim.getPos() },
        weather: S.weather, flood: S.flood,
        fame: S.fame, buff: JSON.parse(JSON.stringify(S.buff)),
        gossipUntil: S.gossipUntil,
        social: JSON.parse(JSON.stringify(S.social)),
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
// Hanoi names. The identity/save tests drive the HTML game for the expected
// state, so translate the old names to the new ones before comparing.
// Applied to BOTH sides: the FS side can also carry old names when it
// deserialized an HTML save (cross-load). Deliberate, documented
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
    // 1,000,000/day (500k biz + 500k mk) vs the HTML's 600,000/day.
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
// ── P5 helpers ──────────────────────────────────────────────────────────────
// Fresh FS sim + HTML ctx, both through newState with seed 1001 (draws
// aligned). Actions after newState must be preceded by reseedBoth(s) so the
// two sides draw from the same stream position.
function freshPair() {
    seedFsRandom(1001);
    resetClock();
    const { sim, notes } = freshSim();
    const ctx = loadHtmlGame(HTML_PATH);
    runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `\n  __out = true;\n`);
    return { sim, ctx, notes };
}
// Re-seed both sides before an action sequence (shared-stream draws from
// here stay aligned draw-by-draw).
function reseedBoth(seed, ctx) {
    seedFsRandom(seed);
    runHtml(ctx, `__reseed(${seed}); __setNow(${T0}); __out = true;`);
}
// Advance the wall clock on both sides (gossip 45s cooldown, chat 1200ms
// spam guard, exercise session timing all read it).
function advanceWall(ms, ctx) {
    fakeNow += ms;
    runHtml(ctx, `__setNow(${fakeNow}); __out = true;`);
}
const Z32_CENTRE = (() => { const o = (0, world_js_1.zoneOrigin)('Z32'); return { x: o.x + 8, y: o.y + 6 }; })();
// ── P6 ──────────────────────────────────────────────────────────────────────
const near = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;
// ── 1. Client constants (theme persistence key, DPR cap, network rates) ─────
// ── P7 ──────────────────────────────────────────────────────────────────────
// Map-backed Storage for the atomic-save tests (localStorage shape).
function mapStorage(seed) {
    const store = new Map(Object.entries(seed || {}));
    return {
        store,
        storage: {
            getItem: (k) => (store.has(k) ? store.get(k) : null),
            setItem: (k, v) => { store.set(k, String(v)); },
            removeItem: (k) => { store.delete(k); },
        },
    };
}
// A mid-game state on both sides: 24 game-hours of ticks (rent-free owned
// home, full stats) so the save has ledger/farm/econ content.
function play24h(sim, ctx) {
    reseedBoth(7, ctx);
    for (let i = 0; i < 24; i++) {
        sim.tick(60);
        runHtml(ctx, `__tick(60); __out = true;`);
    }
}
function htmlProj(ctx) {
    return runHtml(ctx, `__out = __proj(SRV.S());`);
}
// deserialize() stamps flags.offline (0 when the save is fresh, 1800 after
// a long absence) — a never-deserialized state has NO offline key at all.
// Both sides set it identically (proven by the catch-up identity test,
// where both sides deserialize), so round-trip comparisons normalize the
// key away instead of treating its mere presence as a difference.
function noOffline(p) {
    const c = JSON.parse(JSON.stringify(p));
    if (c.flags)
        delete c.flags.offline;
    return c;
}
// Full-save normalizer: the same documented exclusions every harness uses
// (RNG-only uid strings; house numbers are display-only and differ between
// sides per the P5 fix log) plus the save-only differences (savedAt stamps
// each side's own wall clock; look is normalized eagerly on the FS side).
function normalizeSaveForCompare(p) {
    const c = JSON.parse(JSON.stringify(p));
    const walk = (o) => {
        if (Array.isArray(o)) {
            o.forEach(walk);
            return;
        }
        if (!o || typeof o !== 'object')
            return;
        for (const k of Object.keys(o)) {
            const v = o[k];
            if (k === 'id' && typeof v === 'string' && /^[a-z]_[a-z0-9]{7}$/.test(v))
                delete o[k];
            else if (typeof v === 'string')
                o[k] = v.replace(/Nhà số \d+/g, 'Nhà số #');
            else
                walk(v);
        }
    };
    walk(c);
    c.look = (0, clothes_js_1.normalizeLook)(c.look || {});
    delete c.savedAt;
    delete c.id;
    // VH jail 3-choice (J3): arrestPending + parole are FS-only state — the
    // HTML has no 3-choice arrest (its arrest() jails immediately), so no
    // HTML save carries these keys. They are null in a fresh save and only
    // meaningful while an arrest is pending / parole is active.
    delete c.arrestPending;
    delete c.parole;
    // Xổ số (2026-12-03): the FS number-picking game (S.lotto) replaced
    // the HTML veso lottery (S.lottery) — different field, different
    // shape, deliberate divergence. Both sides' lottery state is out of
    // parity scope; the new game is covered FS-only in lotto.test.ts.
    delete c.lotto;
    delete c.lottery;
    // Anti-clone (2026-12-03): S.locked + S.boundInv are FS-only — the
    // HTML has no locked starter money or bound items. Covered FS-only
    // in anticlone.test.ts.
    delete c.locked;
    delete c.boundInv;
    // Temple (2026-12-06): S.merit (công đức) is FS-only — the HTML has no
    // temple, no donations, no merit. Covered FS-only in temple.test.ts.
    delete c.merit;
    // Temple luck (2026-12-06 v7): S.luckUntil is FS-only too (same
    // reason). Covered FS-only in temple.test.ts.
    delete c.luckUntil;
    // Woodcutting (2026-12-10): S.woodcut is FS-only — the HTML has no
    // forest / axe mini-game (Z05 was a dead zone there). Covered FS-only
    // in woodcut.test.ts.
    delete c.woodcut;
    // Chibi (2026-12-08): S.appearance is FS-only — the HTML has no
    // skeleton + skin look (its characters are the old charCanvas). The
    // old-save default and the round-trip are covered FS-only in
    // chibi.test.ts.
    delete c.appearance;
    // Bot budget (user order 2026-12-03): FS botBudgetPerDay is 1,000,000/day
    // (500k biz + 500k mk) vs the HTML's 600,000/day (300k + 300k).
    // Deliberate divergence — normalize the daily budgets out of the save
    // comparison (the split itself is covered FS-only in p1/p4/p6).
    delete c.bizBudget;
    delete c.mkBudget;
    // Flood rule (user order 2026-12-04 21:15): the FS-only rain-streak
    // flags (flags.rainStreak / flags.rainMin — the HTML has no 3-day flood
    // rule) are out of parity scope; the rule is covered FS-only in
    // season-flood.test.ts.
    if (c.flags) {
        delete c.flags.rainStreak;
        delete c.flags.rainMin;
    }
    // Rename (2026-12-03): the FS save carries the new Phố Huyện display
    // names, the HTML save the old Hanoi ones — translate the old names
    // (a no-op on the FS side) so the field comparison stays meaningful.
    return renameHtmlNames(c);
}
// Thief / burglary / pets state is NOT in the shared projection (P3 tested
// it field-by-field) — compare it directly for the save tests. Pet state
// lives in S.petAff / S.petRespawn / S.petExtra / S.petRespawnSeq (there is
// no S.pets); the wild roster itself is runtime-only (rebuilt by
// resetWorld on deserialize, never written into the save).
function htmlThiefState(ctx) {
    return runHtml(ctx, `__out = JSON.parse(JSON.stringify({ thief: SRV.S().thief, burg: SRV.S().burg, petAff: SRV.S().petAff, petRespawn: SRV.S().petRespawn, petExtra: SRV.S().petExtra, petRespawnSeq: SRV.S().petRespawnSeq, thiefLog: SRV.S().thiefLog }));`);
}
function fsThiefState(sim) {
    const S = sim.getState();
    return JSON.parse(JSON.stringify({ thief: S.thief, burg: S.burg, petAff: S.petAff, petRespawn: S.petRespawn, petExtra: S.petExtra, petRespawnSeq: S.petRespawnSeq, thiefLog: S.thiefLog }));
}
// ── 1. Save round-trip identity vs HTML ─────────────────────────────────────
(0, node_test_1.test)('p7: round-trip identity — FS serialize -> deserialize -> same projection', () => {
    const { sim, ctx } = freshPair();
    play24h(sim, ctx);
    assertIdentity(fsProj(sim), htmlProj(ctx));
    const json = sim.serialize();
    const sim2 = new index_js_1.Sim({ now: () => fakeNow });
    const notes2 = [];
    sim2.setCallbacks({ onNote: (msg, kind) => notes2.push({ msg, kind }) });
    sim2.deserialize(json);
    assertIdentity(noOffline(fsProj(sim2)), noOffline(fsProj(sim)));
    assertReconciles(sim2);
});
(0, node_test_1.test)('p7: round-trip identity — HTML serialize -> deserialize -> same projection', () => {
    const { sim, ctx } = freshPair();
    play24h(sim, ctx);
    assertIdentity(fsProj(sim), htmlProj(ctx));
    const htmlJson = runHtml(ctx, `__out = SRV.serialize();`);
    runHtml(ctx, `SRV.deserialize(${JSON.stringify(htmlJson)}); __out = true;`);
    assertIdentity(noOffline(htmlProj(ctx)), noOffline(fsProj(sim)));
});
(0, node_test_1.test)('p7: cross-load — HTML save -> FS deserialize -> same projection', () => {
    const { sim, ctx } = freshPair();
    play24h(sim, ctx);
    assertIdentity(fsProj(sim), htmlProj(ctx));
    const htmlJson = runHtml(ctx, `__out = SRV.serialize();`);
    const sim2 = new index_js_1.Sim({ now: () => fakeNow });
    sim2.setCallbacks({});
    sim2.deserialize(htmlJson);
    assertIdentity(noOffline(fsProj(sim2)), noOffline(fsProj(sim)));
    strict_1.default.deepEqual(fsThiefState(sim2), fsThiefState(sim));
    assertReconciles(sim2);
});
(0, node_test_1.test)('p7: cross-load — FS save -> HTML deserialize -> same projection', () => {
    const { sim, ctx } = freshPair();
    play24h(sim, ctx);
    assertIdentity(fsProj(sim), htmlProj(ctx));
    const fsJson = sim.serialize();
    runHtml(ctx, `SRV.deserialize(${JSON.stringify(fsJson)}); __out = true;`);
    assertIdentity(noOffline(htmlProj(ctx)), noOffline(fsProj(sim)));
    strict_1.default.deepEqual(htmlThiefState(ctx), fsThiefState(sim));
});
(0, node_test_1.test)('p7: no CFG in the save (cfg-fix) — poisoned cfg values cannot load', () => {
    const { sim } = freshSim();
    const json = sim.serialize();
    const parsed = JSON.parse(json);
    strict_1.default.equal('cfg' in parsed, false, 'serialize must not write CFG');
    // A hand-poisoned save carrying a cfg block must be ignored, not applied.
    parsed.cfg = { taxRate: 0, startCash: 1e9, interestRate: 1, botBudgetPerDay: 1e12 };
    const sim2 = new index_js_1.Sim({ now: () => fakeNow });
    sim2.setCallbacks({});
    sim2.deserialize(JSON.stringify(parsed));
    strict_1.default.equal(sim2.getState().cash, sim.getState().cash);
    assertReconciles(sim2);
});
(0, node_test_1.test)('p7: full-save parity — FS and HTML saves hold the same fields (normalized)', () => {
    const { sim, ctx } = freshPair();
    play24h(sim, ctx);
    const fsParsed = JSON.parse(sim.serialize());
    const htmlParsed = JSON.parse(runHtml(ctx, `__out = SRV.serialize();`));
    strict_1.default.deepEqual(normalizeSaveForCompare(fsParsed), normalizeSaveForCompare(htmlParsed));
});
// ── 2. Save-code round-trip (HTML PERSIST.code/fromCode) ────────────────────
(0, node_test_1.test)('p7: save code — FS encode matches HTML btoa, decodes both ways', () => {
    const { sim, ctx } = freshPair();
    play24h(sim, ctx);
    // The vm sandbox has no btoa/atob — provide Node equivalents so the
    // HTML's own PERSIST.code/fromCode paths can run in the harness.
    ctx.btoa = (s) => Buffer.from(s, 'binary').toString('base64');
    ctx.atob = (s) => Buffer.from(s, 'base64').toString('binary');
    const fsJson = sim.serialize();
    // Same JSON in -> same code out (the encoding is pure base64 of UTF-8).
    strict_1.default.equal((0, index_js_1.encodeSaveCode)(fsJson), runHtml(ctx, `__out = btoa(unescape(encodeURIComponent(${JSON.stringify(fsJson)})));`));
    strict_1.default.equal((0, index_js_1.decodeSaveCode)((0, index_js_1.encodeSaveCode)(fsJson)), fsJson);
    // The Sim's own export decodes to the same save (modulo savedAt, which
    // serialize() stamps fresh on every call — so raw code strings from two
    // serialize() calls legitimately differ by a few milliseconds).
    const exported = JSON.parse((0, index_js_1.decodeSaveCode)(sim.exportSaveCode()));
    const live = JSON.parse(fsJson);
    delete exported.savedAt;
    delete live.savedAt;
    strict_1.default.deepEqual(exported, live);
    // HTML fromCode decodes an FS code (PERSIST.fromCode, L3963).
    const fromHtml = JSON.parse(runHtml(ctx, `__out = PERSIST.fromCode(${JSON.stringify(sim.exportSaveCode())});`));
    delete fromHtml.savedAt;
    strict_1.default.deepEqual(fromHtml, live);
    // And the FS decoder reads an HTML code (modulo savedAt, which
    // PERSIST.code() stamps fresh on every call).
    const htmlCode = runHtml(ctx, `__out = PERSIST.code();`);
    const htmlDecoded = JSON.parse((0, index_js_1.decodeSaveCode)(htmlCode));
    const htmlLive = JSON.parse(runHtml(ctx, `__out = SRV.serialize();`));
    delete htmlDecoded.savedAt;
    delete htmlLive.savedAt;
    strict_1.default.deepEqual(htmlDecoded, htmlLive);
});
// ── 3. Corrupt-save refusal ─────────────────────────────────────────────────
(0, node_test_1.test)('p7: validateSaveText — empty / bad JSON / missing name / missing ver / newer ver', () => {
    strict_1.default.equal((0, index_js_1.validateSaveText)('').ok, false);
    strict_1.default.equal((0, index_js_1.validateSaveText)('   ').ok, false);
    strict_1.default.equal((0, index_js_1.validateSaveText)('not json').ok, false);
    strict_1.default.equal((0, index_js_1.validateSaveText)('[]').ok, false);
    strict_1.default.equal((0, index_js_1.validateSaveText)('{}').ok, false);
    strict_1.default.equal((0, index_js_1.validateSaveText)('{"name":"An"}').ok, false);
    strict_1.default.equal((0, index_js_1.validateSaveText)('{"name":"An","ver":"9"}').ok, false);
    strict_1.default.equal((0, index_js_1.validateSaveText)('{"name":"An","ver":99}').ok, false);
    const v = (0, index_js_1.validateSaveText)('{"name":"An","ver":9}');
    strict_1.default.equal(v.ok, true);
    if (v.ok)
        strict_1.default.equal(v.data.name, 'An');
});
(0, node_test_1.test)('p7: importSaveText refuses corrupt saves and keeps the current state', () => {
    const { sim } = freshSim();
    sim.event('talk', 'lan');
    const before = fsProj(sim);
    const beforeCash = sim.getState().cash;
    for (const bad of ['', 'not json', '{}', '{"name":"An"}', '{"name":"An","ver":99}', '{"name":"An","ver":9,"clock":"x"}']) {
        const r = sim.importSaveText(bad);
        strict_1.default.equal(r.ok, false, bad);
        strict_1.default.equal(typeof r.msg, 'string');
        strict_1.default.ok(r.msg.length > 0, 'refusal carries a clear reason');
    }
    assertIdentity(fsProj(sim), before);
    strict_1.default.equal(sim.getState().cash, beforeCash);
});
(0, node_test_1.test)('p7: importSaveCode — bad base64 / bad JSON refused; valid code loads', () => {
    const { sim } = freshSim();
    strict_1.default.equal(sim.importSaveCode('').ok, false);
    strict_1.default.equal(sim.importSaveCode('!!!not-base64!!!').ok, false);
    strict_1.default.equal(sim.importSaveCode(Buffer.from('not json').toString('base64')).ok, false);
    const { sim: src } = freshSim('Nguon');
    src.event('talk', 'lan');
    const code = src.exportSaveCode();
    const r = sim.importSaveCode(code);
    strict_1.default.equal(r.ok, true, r.msg);
    strict_1.default.equal(sim.getState().name, 'Nguon');
    strict_1.default.equal(sim.getState().qi.find((q) => q.id === 't1')?.p, 1);
});
// ── 4. Migration through the import path ────────────────────────────────────
(0, node_test_1.test)('p7: import of a ver-2 save fills P3+ defaults (thief/pets/market/fame)', () => {
    const { sim } = freshSim('Cu');
    const parsed = JSON.parse(sim.serialize());
    parsed.ver = 2;
    // Strip every field added after ver 2, like a genuine old save.
    for (const k of ['thief', 'petAff', 'petRespawn', 'petExtra', 'petRespawnSeq', 'burg', 'buff', 'fame', 'mk', 'biz', 'ev', 'social', 'lotto', 'tradeCd', 'audit', 'subs', 'reports', 'assets', 'licenses', 'swaps', 'pawn', 'branch2', 'apts', 'sponsorWeek', 'fameDonated', 'auctionWon'])
        delete parsed[k];
    const sim2 = new index_js_1.Sim({ now: () => fakeNow });
    sim2.setCallbacks({});
    const r = sim2.importSaveText(JSON.stringify(parsed));
    strict_1.default.equal(r.ok, true, r.msg);
    const S = sim2.getState();
    strict_1.default.equal(S.ver, index_js_1.SAVE_VERSION);
    strict_1.default.ok(S.thief && typeof S.thief === 'object', 'thief filled');
    strict_1.default.ok(S.petAff && typeof S.petAff === 'object', 'petAff filled');
    strict_1.default.ok(Array.isArray(S.petRespawn), 'petRespawn filled');
    strict_1.default.ok(Array.isArray(S.petExtra), 'petExtra filled');
    strict_1.default.equal(S.fame, 0);
    strict_1.default.ok(S.mk && Array.isArray(S.mk.listings), 'market filled');
    assertReconciles(sim2);
});
// A genuine pre-reorder save: tutorial claimed, c1 active, chapter quests
// unmet (same fixture as the P1 migrate tests).
function oldSaveV8(cnt) {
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
(0, node_test_1.test)('p7: import of a ver-8 save with c1 active remaps to c2 (quest-order migration)', () => {
    const sim2 = new index_js_1.Sim({ now: () => fakeNow });
    sim2.setCallbacks({});
    const r = sim2.importSaveText(JSON.stringify(oldSaveV8({ deposit: 3200000, harvest: 500 })));
    strict_1.default.equal(r.ok, true, r.msg);
    const qi = sim2.getState().qi;
    strict_1.default.equal(qi.find((q) => q.id === 'c1'), undefined, 'c1 is removed by the migration');
    const c2 = qi.find((q) => q.id === 'c2');
    strict_1.default.equal(c2.state, 'active', 'c2 becomes the active chapter quest');
    strict_1.default.equal(c2.p, 3200000, 'c2 progress is seeded from the deposit counter');
    strict_1.default.equal(qi.find((q) => q.id === 'c3'), undefined, 'migration stops at the first unmet quest');
    strict_1.default.equal(sim2.getState().ver, index_js_1.SAVE_VERSION);
});
// ── 5. Offline catch-up identity vs HTML ───────────────────────────────────
(0, node_test_1.test)('p7: catch-up identity — 1h away (12 steps, 35% blend, thief/burg frozen, playSec frozen)', () => {
    const { sim, ctx } = freshPair();
    play24h(sim, ctx);
    assertIdentity(fsProj(sim), htmlProj(ctx));
    const fsJson = sim.serialize();
    const htmlJson = runHtml(ctx, `__out = SRV.serialize();`);
    const playSecBefore = sim.getState().playSec;
    const thiefBefore = fsThiefState(sim);
    // Advance the wall clock 1h on both sides: offline = 3600s, capped to
    // 1800s -> 12 catch-up steps (1 game-hour each).
    advanceWall(3600_000, ctx);
    const realNow = Date.now;
    try {
        Date.now = () => realNow() + 3600_000;
        const sim2 = new index_js_1.Sim({ now: () => fakeNow });
        const notes2 = [];
        sim2.setCallbacks({ onNote: (msg, kind) => notes2.push({ msg, kind }) });
        const r = sim2.importSaveText(fsJson);
        strict_1.default.equal(r.ok, true, r.msg);
        // HTML load flow minus GAME.start: deserialize + setPos + catchUp.
        runHtml(ctx, `SRV.deserialize(${JSON.stringify(htmlJson)}); SRV.setPos(SRV.S().pos.x, SRV.S().pos.y, 'city'); SRV.catchUp(); __out = true;`);
        assertIdentity(fsProj(sim2), htmlProj(ctx));
        strict_1.default.deepEqual(fsThiefState(sim2), htmlThiefState(ctx));
        // Clock advanced exactly 12 game-hours (720 game-minutes).
        strict_1.default.equal(sim2.getState().clock, sim.getState().clock + 720);
        // playSec frozen on both sides (the HTML never runs GAME.loop's
        // playTick during catch-up; the FS skips it via _catchUp).
        strict_1.default.equal(sim2.getState().playSec, playSecBefore);
        strict_1.default.equal(runHtml(ctx, `__out = SRV.S().playSec;`), playSecBefore);
        // The thief did not roll during catch-up (same state as before).
        strict_1.default.deepEqual(fsThiefState(sim2).thief, thiefBefore.thief);
        strict_1.default.equal(notes2.some((n) => n.msg.includes('vắng mặt')), true, 'catch-up note emitted');
    }
    finally {
        Date.now = realNow;
    }
});
(0, node_test_1.test)('p7: catch-up — under 20s away does nothing; 30 days away caps at 12 steps', () => {
    const { sim } = freshSim();
    const before = fsProj(sim);
    const clockBefore = sim.getState().clock;
    // Immediate import: offline ~0s -> no catch-up (modulo the offline key
    // deserialize stamps — normalized away by noOffline).
    const r0 = sim.importSaveText(sim.serialize());
    strict_1.default.equal(r0.ok, true, r0.msg);
    assertIdentity(noOffline(fsProj(sim)), noOffline(before));
    strict_1.default.equal(sim.getState().clock, clockBefore);
    // 30 days away: offline caps at 1800s -> 12 steps -> +720 game-minutes.
    // Serialize FIRST (real clock), then stub Date.now, then import — the
    // stub must not leak into savedAt or the offline gap reads 0.
    const json30 = sim.serialize();
    const realNow = Date.now;
    try {
        Date.now = () => realNow() + 30 * 24 * 3600_000;
        const r1 = sim.importSaveText(json30);
        strict_1.default.equal(r1.ok, true, r1.msg);
        strict_1.default.equal(sim.getState().clock, clockBefore + 720);
    }
    finally {
        Date.now = realNow;
    }
});
// ── 6. Autosave atomicity (save.ts, Map-backed storage) ─────────────────────
(0, node_test_1.test)('p7: atomicSaveLocal — temp -> backup -> swap; load prefers live, falls back to backup', () => {
    strict_1.default.equal(index_js_1.SAVE_KEY, 'vh_save_v2', 'same key as the HTML PERSIST.key');
    const { store, storage } = mapStorage();
    const { sim } = freshSim('An');
    const json1 = sim.serialize();
    strict_1.default.equal((0, index_js_1.atomicSaveLocal)(storage, json1), true);
    strict_1.default.equal(store.get(index_js_1.SAVE_KEY), json1);
    strict_1.default.equal(store.has(index_js_1.SAVE_BACKUP_KEY), false, 'no backup on first save');
    strict_1.default.equal(store.has(index_js_1.SAVE_TEMP_KEY), false, 'temp is dropped after swap');
    const loaded1 = (0, index_js_1.loadLocalSave)(storage);
    strict_1.default.equal(loaded1?.from, 'live');
    strict_1.default.equal(loaded1?.json, json1);
    // Second save: the old live becomes the backup.
    sim.event('talk', 'lan');
    const json2 = sim.serialize();
    strict_1.default.equal((0, index_js_1.atomicSaveLocal)(storage, json2), true);
    strict_1.default.equal(store.get(index_js_1.SAVE_KEY), json2);
    strict_1.default.equal(store.get(index_js_1.SAVE_BACKUP_KEY), json1);
    // Corrupt live -> falls back to the backup.
    store.set(index_js_1.SAVE_KEY, 'corrupt{');
    const loaded2 = (0, index_js_1.loadLocalSave)(storage);
    strict_1.default.equal(loaded2?.from, 'backup');
    strict_1.default.equal(loaded2?.json, json1);
    // Corrupt live + corrupt backup -> null (refuse, do not crash).
    store.set(index_js_1.SAVE_BACKUP_KEY, 'also corrupt');
    strict_1.default.equal((0, index_js_1.loadLocalSave)(storage), null);
    // A leftover temp key is ignored, never trusted.
    store.set(index_js_1.SAVE_TEMP_KEY, '{"name":"Temp","ver":9}');
    store.set(index_js_1.SAVE_KEY, json2);
    store.delete(index_js_1.SAVE_BACKUP_KEY);
    const loaded3 = (0, index_js_1.loadLocalSave)(storage);
    strict_1.default.equal(loaded3?.from, 'live');
    strict_1.default.equal(loaded3?.json, json2);
});
(0, node_test_1.test)('p7: atomicSaveLocal — a failed write leaves the old live untouched', () => {
    const { store, storage } = mapStorage();
    const { sim } = freshSim('An');
    const json1 = sim.serialize();
    strict_1.default.equal((0, index_js_1.atomicSaveLocal)(storage, json1), true);
    // Storage that throws on the LIVE write (after temp + backup succeeded).
    const failing = {
        getItem: storage.getItem,
        setItem: (k, v) => {
            if (k === index_js_1.SAVE_KEY)
                throw new Error('quota');
            storage.setItem(k, v);
        },
        removeItem: storage.removeItem,
    };
    sim.event('talk', 'lan');
    strict_1.default.equal((0, index_js_1.atomicSaveLocal)(failing, sim.serialize()), false);
    strict_1.default.equal(store.get(index_js_1.SAVE_KEY), json1, 'old live untouched');
    // Storage that throws on the TEMP write: nothing changes at all (fresh
    // storage — the live-failure case above already wrote a backup here).
    const { store: store2, storage: storage2 } = mapStorage();
    strict_1.default.equal((0, index_js_1.atomicSaveLocal)(storage2, json1), true);
    const failingTemp = {
        getItem: storage2.getItem,
        setItem: (k, v) => {
            if (k === index_js_1.SAVE_TEMP_KEY)
                throw new Error('quota');
            storage2.setItem(k, v);
        },
        removeItem: storage2.removeItem,
    };
    strict_1.default.equal((0, index_js_1.atomicSaveLocal)(failingTemp, sim.serialize()), false);
    strict_1.default.equal(store2.get(index_js_1.SAVE_KEY), json1);
    strict_1.default.equal(store2.has(index_js_1.SAVE_BACKUP_KEY), false, 'no backup written on failure');
});
(0, node_test_1.test)('p7: summarizeSave — day/cash/bank from a parsed save', () => {
    const { sim } = freshSim('An');
    sim.event('talk', 'lan');
    const s = (0, index_js_1.summarizeSave)(JSON.parse(sim.serialize()));
    strict_1.default.equal(s.name, 'An');
    strict_1.default.equal(s.day, 1);
    strict_1.default.equal(s.cash, sim.getState().cash);
    strict_1.default.equal(s.ver, index_js_1.SAVE_VERSION);
});
// ── 7. Protocol entries (saveNow / importSave / saveCode / saveInfo) ───────
(0, node_test_1.test)('p7: protocol — saveNow/importSave actions and saveCode/saveInfo queries route to real Sim methods', () => {
    for (const [name, def] of Object.entries(index_js_1.ACTION_DEFS)) {
        // MP2 exception: the P2P trade actions have no Sim method — their
        // sessions live in the room's SharedWorld (see p6 test note).
        // MP3 exception: same — the cross-player friend/gift actions have
        // no Sim method; their pending requests live in the room's
        // SharedWorld (plan §4.1).
        // Temple exception: enterHall has no Sim method — the seat is a room
        // fact; the dispatcher routes it to the room (see p6 test note).
        if (index_js_1.TRADE_ACTIONS.has(name))
            continue;
        if (index_js_1.FRIEND_ACTIONS.has(name))
            continue;
        if (index_js_1.HALL_ACTIONS.has(name))
            continue;
        strict_1.default.equal(typeof index_js_1.Sim.prototype[def.method], 'function', `ACTION ${name} -> Sim.${def.method} must exist`);
    }
    for (const [name, def] of Object.entries(index_js_1.QUERY_DEFS)) {
        // shopList is the one documented server-built query exception (P4 fix
        // log) — it is composed in actions.ts, not a Sim method. telemetry
        // (P8) is the second: the room builds it from its EconomyTelemetry.
        // friendsList (MP3) is the third: the room builds it from the
        // caller's Sim + the presence map (names + online state).
        // meritBoard (Temple, 2026-12-06) is the fourth: the room builds it
        // from the save store (top donors).
        if (name === 'shopList' || name === 'telemetry' || name === 'friendsList' || name === 'meritBoard')
            continue;
        strict_1.default.equal(typeof index_js_1.Sim.prototype[def.handler], 'function', `QUERY ${name} -> Sim.${def.handler} must exist`);
    }
    strict_1.default.equal(index_js_1.ACTION_DEFS.saveNow.method, 'saveNow');
    strict_1.default.deepEqual(index_js_1.ACTION_DEFS.saveNow.args, []);
    strict_1.default.equal(index_js_1.ACTION_DEFS.importSave.method, 'importSaveCode');
    strict_1.default.equal(index_js_1.QUERY_DEFS.saveCode.handler, 'exportSaveCode');
    strict_1.default.equal(index_js_1.QUERY_DEFS.saveInfo.handler, 'saveInfo');
});
(0, node_test_1.test)('p7: protocol — saveNow returns a code; saveCode/saveInfo queries read the same state', () => {
    const { sim } = freshSim('An');
    sim.event('talk', 'lan');
    const r = sim.saveNow();
    strict_1.default.equal(r.ok, true, r.msg);
    // Result<T> spreads the extra fields into the result (ok() in
    // simulation.ts) — the code is at r.code, not r.data.code. (The server
    // dispatcher re-wraps extras into data on the wire; see actions.ts.)
    const code = r.code;
    strict_1.default.equal(typeof code, 'string');
    // The code decodes to the same save (modulo savedAt, which serialize()
    // stamps fresh on every call).
    const decoded = JSON.parse((0, index_js_1.decodeSaveCode)(code));
    const live = JSON.parse(sim.serialize());
    delete decoded.savedAt;
    delete live.savedAt;
    strict_1.default.deepEqual(decoded, live);
    const codeQ = sim.exportSaveCode();
    strict_1.default.equal(typeof codeQ, 'string');
    const decodedQ = JSON.parse((0, index_js_1.decodeSaveCode)(codeQ));
    delete decodedQ.savedAt;
    strict_1.default.deepEqual(decodedQ, live);
    const info = sim.saveInfo();
    strict_1.default.ok(info);
    strict_1.default.equal(info.name, 'An');
    strict_1.default.equal(info.day, 1);
    strict_1.default.equal(info.ver, index_js_1.SAVE_VERSION);
});
