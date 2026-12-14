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
// P6 harness — renderer + themes + action wiring (protocol, movement,
// snapshots, HUD state). Drives the real Sim class and proves, against the
// HTML game (loaded in a vm with the same seeded RNG + the same fake
// clock), that P6 logic is identical where a number is locked:
//   - moveStep / Sim.movePlayer identity vs HTML WORLD.movePlayer (same
//     steps, same speeds, same building-block, same nav steering);
//   - ACTION_DEFS / QUERY_DEFS routing table: every entry names a real Sim
//     method; cleanArgs validates + appends server-side fixed args;
//   - client constants: DPR_CAP 2, THEME_KEY 'vh_theme';
//   - snapshots the client renders from: rosterSnapshot, marketList,
//     farmSnapshot, ordersSnapshot, statusSnapshot (HUD tags/tracker);
//   - questState shape the HUD tracker + quest panel consume.
// Run: npm test (in packages/shared).
//
// Loader copied from p5.test.ts (lines 1–520: stub DOM + vm loader,
// projection, freshSim, drivers, freshPair/reseedBoth/advanceWall).
// The renderer itself (PixiJS) cannot run in node --test — it is verified
// by the client build + the live smoke test + the phone-width check.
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
function assertIdentity(fsP, htmlP) {
    const fsN = JSON.parse(JSON.stringify(fsP));
    const htmlN = JSON.parse(JSON.stringify(htmlP));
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
(0, node_test_1.test)('p6: client constants — DPR_CAP 2, THEME_KEY vh_theme, both themes, rates', () => {
    strict_1.default.equal(index_js_1.DPR_CAP, 2, 'render resolution capped at 2× (frame-probe lag fix)');
    strict_1.default.equal(index_js_1.THEME_KEY, 'vh_theme', 'theme choice lives in localStorage, never in the save');
    strict_1.default.deepEqual([...index_js_1.THEMES].sort(), ['pixel', 'watercolor']);
    strict_1.default.equal(index_js_1.MOVE_SEND_HZ, 10, 'client sends move intents at 10 Hz');
    strict_1.default.equal(index_js_1.WORLD_SNAPSHOT_HZ, 2, 'server broadcasts the world at 2 Hz');
    strict_1.default.equal(index_js_1.PREDICT_SNAP_TILES, 0.75, 'client snaps prediction beyond 0.75 tiles');
});
// ── 2. Protocol: action routing table ───────────────────────────────────────
(0, node_test_1.test)('p6: protocol — every ACTION_DEFS entry names a real Sim method', () => {
    const names = Object.keys(index_js_1.ACTION_DEFS);
    strict_1.default.equal(names.length, 138); // P6: 91 + P7: saveNow, importSave + MP2: 6 trade actions + MP3: 4 friend actions + B4: enterRoom, leaveRoom, placeDeco, moveDeco, removeDeco + B6: clinicHeal + B7: setSublet, bizToggleOpen + B8: sellShop + B9: petPet + B11: jailWork, menuPause, setModHold + J3: arrestChoice, bailParole + Xổ số: lottoBuy, lottoClaim − drawLottery + AFK: away + Temple (2026-12-06): enterHall, leaveHall, chant, donateTemple, burnIncense, ringBell + Temple sit/stand (2026-12-06): sitCushion, standUp + Temple luck/bow (2026-12-06 v7): exchangeLuck, bowBuddha + Chibi (2026-12-08): setBasicAppearance + Woodcutting (2026-12-10): startChop, finishChop + Mining (2026-12-13): startMine, finishHaul, refillMineField, closeMine, smeltOre
    const missing = [];
    for (const [name, def] of Object.entries(index_js_1.ACTION_DEFS)) {
        // MP2 exception: the P2P trade actions have NO Sim method by design —
        // their sessions live in the room's SharedWorld (plan §3.2) and the
        // dispatcher routes them there (server/src/actions.ts). They are still
        // table entries so cleanArgs validates their payloads.
        if (index_js_1.TRADE_ACTIONS.has(name))
            continue;
        // MP3 exception: same shape — the cross-player friend/gift actions
        // have NO Sim method by design; their pending requests live in the
        // room's SharedWorld (plan §4.1) and the dispatcher routes them
        // there. sendChat stays a Sim method (bot/global/zone + the DM
        // branch for acc_ peerIds is routed by the dispatcher).
        if (index_js_1.FRIEND_ACTIONS.has(name))
            continue;
        // Temple exception: enterHall has NO Sim method by design — the seat
        // (one of 16 cushions) is a room fact; the dispatcher routes it to
        // the room (server/src/actions.ts), like the trade/friend actions.
        if (index_js_1.HALL_ACTIONS.has(name))
            continue;
        if (typeof index_js_1.Sim.prototype[def.method] !== 'function')
            missing.push(name + '->' + def.method);
    }
    strict_1.default.deepEqual(missing, [], 'no action may return "not wired yet" for a Sim method that exists');
    // Spot-check coverage of every P1–P5 system. ('move'/'tapmove' are NOT
    // actions — they travel as first-class socket intents, see protocol.ts.
    // Vehicles are ordinary shop items bought via 'buy'; 'faint' is automatic
    // (health ≤ 0 in the tick) and has no client action.)
    for (const a of ['talk', 'friendReq', 'dateStart', 'dateFinish', 'gift', 'gossip', 'sendChat',
        'startShift', 'finishShift', 'plant', 'water', 'harvest', 'startCast', 'finishCast', 'craftBait', 'cook',
        'craft', 'buy', 'sellNPC', 'mkBuy', 'mkList', 'mkCancel', 'hagStart', 'hagOffer', 'hagAccept', 'adoptPet', 'petFeed', 'setPetMode',
        'stealPet', 'catchThief', 'sellStolen', 'pickpocket', 'stealVehicle', 'buyHouse', 'buyVilla',
        'claimQuest', 'entertain', 'exerciseStart', 'exerciseFinish', 'rest', 'shower', 'deposit', 'withdraw', 'buyCloth', 'setDesign',
        'bid', 'lottoBuy', 'lottoClaim', 'donate', 'bizUpgrade', 'buyBranch', 'useItem', 'bail']) {
        strict_1.default.ok(index_js_1.ACTION_DEFS[a], 'ACTION_DEFS is missing ' + a);
    }
});
(0, node_test_1.test)('p6: protocol — cleanArgs validates types + required + optional, fixed args are server-side', () => {
    const buy = (0, index_js_1.cleanArgs)(index_js_1.ACTION_DEFS.buy, { shopId: 'cho', id: 'rau', q: 2 });
    strict_1.default.equal(buy.ok, true);
    strict_1.default.deepEqual(buy.args, ['cho', 'rau', 2]);
    // q is optional (req:false) — omitted args are filled with undefined.
    const buyNoQ = (0, index_js_1.cleanArgs)(index_js_1.ACTION_DEFS.buy, { shopId: 'cho', id: 'rau' });
    strict_1.default.equal(buyNoQ.ok, true);
    strict_1.default.deepEqual(buyNoQ.args, ['cho', 'rau', undefined]);
    strict_1.default.equal((0, index_js_1.cleanArgs)(index_js_1.ACTION_DEFS.talk, {}).ok, false, 'npcId is required');
    strict_1.default.equal((0, index_js_1.cleanArgs)(index_js_1.ACTION_DEFS.buy, { shopId: 'cho', id: 'rau', q: '2' }).ok, false, 'q must be a number');
    strict_1.default.equal((0, index_js_1.cleanArgs)(index_js_1.ACTION_DEFS.buy, { shopId: 7, id: 'rau', q: 2 }).ok, false, 'shopId must be a string');
    const dm = (0, index_js_1.cleanArgs)(index_js_1.ACTION_DEFS.sendChat, { ch: 'world', text: 'hi' });
    strict_1.default.equal(dm.ok, true, 'peerId is optional');
    strict_1.default.deepEqual(dm.args, ['world', 'hi', undefined]);
    // Haggle session flow (P6 fix): all three steps validate through the table.
    const hagS = (0, index_js_1.cleanArgs)(index_js_1.ACTION_DEFS.hagStart, { mode: 'sell', id: 'rau', qty: 2 });
    strict_1.default.equal(hagS.ok, true);
    strict_1.default.deepEqual(hagS.args, ['sell', 'rau', 2]);
    strict_1.default.equal((0, index_js_1.cleanArgs)(index_js_1.ACTION_DEFS.hagStart, { mode: 'sell', id: 'rau' }).ok, false, 'qty is required');
    const hagO = (0, index_js_1.cleanArgs)(index_js_1.ACTION_DEFS.hagOffer, { sid: 'h1', m: 1.1 });
    strict_1.default.equal(hagO.ok, true);
    strict_1.default.deepEqual(hagO.args, ['h1', 1.1]);
    const hagA = (0, index_js_1.cleanArgs)(index_js_1.ACTION_DEFS.hagAccept, { sid: 'h1' });
    strict_1.default.equal(hagA.ok, true);
    strict_1.default.deepEqual(hagA.args, ['h1']);
    const badBool = (0, index_js_1.cleanArgs)({ method: 'x', args: [{ k: 'flag', t: 'boolean' }] }, { flag: 1 });
    strict_1.default.equal(badBool.ok, false, 'boolean must be a real boolean');
    strict_1.default.equal((0, index_js_1.cleanArgs)({ method: 'x', args: [{ k: 'flag', t: 'boolean' }] }, { flag: true }).ok, true);
    // Fixed args: the client CANNOT override the sell-back percentage — the
    // server always appends pct 0.7 (HTML sellNPC 70%), even if the payload
    // carries a different pct.
    const sell = (0, index_js_1.cleanArgs)(index_js_1.ACTION_DEFS.sellNPC, { id: 'rau', q: 2, pct: 0.99 });
    strict_1.default.equal(sell.ok, true);
    strict_1.default.deepEqual(sell.args, ['rau', 2, 0.7]);
    // Unknown action name is not a table entry at all (dispatcher refuses it).
    strict_1.default.equal(index_js_1.ACTION_DEFS['bogusAction'], undefined);
});
(0, node_test_1.test)('p6: protocol — every QUERY_DEFS handler exists on Sim except server-built shopList', () => {
    const names = Object.keys(index_js_1.QUERY_DEFS);
    strict_1.default.equal(names.length, 31); // P6: 14 + P7: saveCode, saveInfo + P8: tradeInv, telemetry + MP2: myBag + MP3: friendsList + Phase 11: postings + B4: roomState + B5: botCard, topicReact + B6: panelState + B9: petCard + B11: bankState, profile, modState + Xổ số: lotto + Temple (2026-12-06): meritBoard
    const missing = [];
    for (const [name, def] of Object.entries(index_js_1.QUERY_DEFS)) {
        if (name === 'shopList')
            continue; // built by the server from Sim.price/buyPrice (no Sim.shopList)
        if (name === 'telemetry')
            continue; // P8: built by the server from the room's EconomyTelemetry (no Sim.telemetry)
        if (name === 'friendsList')
            continue; // MP3: built by the server from the Sim + presence map (no Sim.friendsList)
        if (name === 'meritBoard')
            continue; // Temple (2026-12-06): built by the server from the save store (no Sim.meritBoard)
        if (typeof index_js_1.Sim.prototype[def.handler] !== 'function')
            missing.push(name + '->' + def.handler);
    }
    strict_1.default.deepEqual(missing, []);
    strict_1.default.equal(index_js_1.QUERY_DEFS.shopList.handler, 'shopList');
    strict_1.default.equal(index_js_1.QUERY_DEFS.telemetry.handler, 'telemetry');
    strict_1.default.equal(index_js_1.QUERY_DEFS.friendsList.handler, 'friendsList');
    strict_1.default.equal(index_js_1.QUERY_DEFS.meritBoard.handler, 'meritBoard');
});
// ── 3. moveStep — pure movement math ────────────────────────────────────────
(0, node_test_1.test)('p6: moveStep — walk east at CFG.walkSpeed, iso-rotated, exact', () => {
    const canStand = () => true;
    const r = (0, index_js_1.moveStep)({ x: 8.5, y: 31.5 }, 1, 0, false, 1, index_js_1.CFG.walkSpeed, canStand);
    // Screen east (1,0) → ground (1/√2, −1/√2); 3 tiles/s for 1 s.
    strict_1.default.ok(near(r.x, 8.5 + 3 / Math.SQRT2), `x=${r.x}`);
    strict_1.default.ok(near(r.y, 31.5 - 3 / Math.SQRT2), `y=${r.y}`);
    strict_1.default.equal(r.moving, true);
    strict_1.default.ok(near(r.mx, 1 / Math.SQRT2) && near(r.my, -1 / Math.SQRT2));
    strict_1.default.ok(near(r.moved, 3 * Math.SQRT2));
});
(0, node_test_1.test)('p6: moveStep — run ×1.5; input normalized; idle returns moving=false', () => {
    const canStand = () => true;
    const run = (0, index_js_1.moveStep)({ x: 0, y: 0 }, 1, 1, true, 1, index_js_1.CFG.walkSpeed, canStand);
    strict_1.default.ok(near(run.x, 4.5), `run x=${run.x}`); // ground +x, 3×1.5
    strict_1.default.ok(near(run.y, 0));
    const big = (0, index_js_1.moveStep)({ x: 0, y: 0 }, 2, 0, false, 1, index_js_1.CFG.walkSpeed, canStand);
    strict_1.default.ok(near(big.x, 3 / Math.SQRT2), 'magnitude is normalized, not doubled');
    const idle = (0, index_js_1.moveStep)({ x: 5, y: 5 }, 0, 0, false, 1, index_js_1.CFG.walkSpeed, canStand);
    strict_1.default.deepEqual({ x: idle.x, y: idle.y, moving: idle.moving, moved: idle.moved }, { x: 5, y: 5, moving: false, moved: 0 });
});
(0, node_test_1.test)('p6: moveStep — blocked axis slides along the free axis; fully blocked stays', () => {
    // Block only the x step: y still moves (axis-separated collision).
    const blockX = (x, y) => x < 10;
    const r = (0, index_js_1.moveStep)({ x: 8.5, y: 31.5 }, 1, 0, false, 1, index_js_1.CFG.walkSpeed, blockX);
    strict_1.default.ok(near(r.x, 8.5), 'x step refused');
    strict_1.default.ok(near(r.y, 31.5 - 3 / Math.SQRT2), 'y step still applied');
    strict_1.default.equal(r.moving, true, 'moving stays true even when blocked (HTML moving = mx||my)');
    const blockAll = () => false;
    const stuck = (0, index_js_1.moveStep)({ x: 8.5, y: 31.5 }, 1, 0, false, 1, index_js_1.CFG.walkSpeed, blockAll);
    strict_1.default.ok(near(stuck.x, 8.5) && near(stuck.y, 31.5));
    strict_1.default.equal(stuck.moved, 0);
});
// ── 4. Sim.movePlayer — speed, stat-0 gates, collision, nav ────────────────
(0, node_test_1.test)('p6: movePlayer — walk displacement is 3 tiles/s at full stats; run drains stamina', () => {
    const { sim } = freshSim();
    sim.setPos(8.5, 31.5, 'city');
    // getPos() returns the LIVE object (mutated by setPos), so snapshot
    // primitives before moving — never hold the object across a move.
    const x0 = 8.5, y0 = 31.5;
    const r = sim.movePlayer(1, 1, 1, false);
    strict_1.default.ok(near(r.x, x0 + 3), `walk x=${r.x}`);
    strict_1.default.ok(near(r.y, y0));
    strict_1.default.equal(r.moving, true);
    const stBefore = sim.getState().stats.stamina;
    const r2 = sim.movePlayer(1, 1, 1, true);
    strict_1.default.ok(near(r2.x, x0 + 3 + 4.5), `run x=${r2.x}`);
    strict_1.default.ok(sim.getState().stats.stamina < stBefore, 'running drains stamina');
});
(0, node_test_1.test)('p6: movePlayer — run gate: stamina 0 → walk speed; thirst 0 → ×0.75 and no run', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    sim.setPos(8.5, 31.5, 'city');
    S.stats.stamina = 0;
    const a = sim.movePlayer(1, 1, 1, true);
    strict_1.default.ok(near(a.x, 8.5 + 3), `stamina-0 run is walk speed, x=${a.x}`);
    // Run did not engage, so stamina(dt,false) REGENERATED instead of draining.
    strict_1.default.ok(S.stats.stamina > 0, `stamina regen on walk, now ${S.stats.stamina}`);
    S.stats.stamina = 100;
    S.stats.thirst = 0;
    // Move WEST from a reset position: east from 11.5 runs into the Z20 tea
    // stall (tradac2 at global (14,31)) and the step is refused wholesale.
    sim.setPos(8.5, 31.5, 'city');
    const b = sim.movePlayer(1, -1, -1, true);
    strict_1.default.ok(near(b.x, 8.5 - 3 * 0.75), `thirst-0 ×0.75, x=${b.x}`);
    strict_1.default.ok(near(b.y, 31.5));
    strict_1.default.equal(S.stats.stamina, 100, 'thirst 0 blocks running, so no drain');
});
(0, node_test_1.test)('p6: movePlayer — building rect blocks; player stops at the rect edge', () => {
    const { sim } = freshSim();
    // Z20 home rect is global (4,27)–(8,30); approach from the west at (3,28.5).
    sim.setPos(3, 28.5, 'city');
    const stuck = sim.movePlayer(1, 1, 1, false);
    strict_1.default.ok(near(stuck.x, 3) && near(stuck.y, 28.5), 'full 3-tile step into the rect is refused');
    strict_1.default.equal(stuck.moving, true, 'input held, so moving stays true');
    for (let i = 0; i < 10; i++)
        sim.movePlayer(0.1, 1, 1, false);
    const p = sim.getPos();
    strict_1.default.ok(near(p.x, 3.6), `stops at the rect edge (r=0.26), x=${p.x}`);
    strict_1.default.ok(near(p.y, 28.5));
    strict_1.default.equal((0, world_js_1.walkableTile)(p.x, p.y), true);
});
(0, node_test_1.test)('p6: movePlayer — nav steers and clears on arrival; manual input clears nav; unreachable nav drops', () => {
    const { sim } = freshSim();
    sim.setPos(8.5, 31.5, 'city');
    sim.setNavTarget(11.5, 31.5);
    for (let i = 0; i < 40 && sim.navTarget(); i++)
        sim.movePlayer(0.1, 0, 0, false);
    strict_1.default.equal(sim.navTarget(), null, 'nav clears on arrival');
    const p = sim.getPos();
    strict_1.default.ok(Math.hypot(p.x - 11.5, p.y - 31.5) < 0.18, `arrived, d=${Math.hypot(p.x - 11.5, p.y - 31.5)}`);
    sim.setNavTarget(14.5, 31.5);
    sim.movePlayer(0.1, 1, 0, false);
    strict_1.default.equal(sim.navTarget(), null, 'manual input clears the nav target');
    // Unreachable: target inside the Z20 home rect (6,28.5).
    sim.setPos(8.5, 31.5, 'city');
    sim.setNavTarget(6, 28.5);
    for (let i = 0; i < 40 && sim.navTarget(); i++)
        sim.movePlayer(0.1, 0, 0, false);
    strict_1.default.equal(sim.navTarget(), null, 'blocked nav is dropped');
    const q = sim.getPos();
    strict_1.default.equal((0, world_js_1.walkableTile)(q.x, q.y), true, 'player never entered the rect');
});
// ── 5. Identity: movePlayer vs the HTML WORLD.movePlayer ───────────────────
function stepBoth(sim, ctx, dt, ix, iy, run) {
    sim.movePlayer(dt, ix, iy, run);
    const h = runHtml(ctx, `WORLD.movePlayer(${dt}, ${ix}, ${iy}, ${run}); __out = { x: WORLD.player.x, y: WORLD.player.y, sx: SRV.pos.x, sy: SRV.pos.y };`);
    const p = sim.getPos();
    strict_1.default.ok(near(p.x, h.x, 1e-9), `FS x=${p.x} HTML x=${h.x} (dt=${dt} ix=${ix} iy=${iy} run=${run})`);
    strict_1.default.ok(near(p.y, h.y, 1e-9), `FS y=${p.y} HTML y=${h.y}`);
    strict_1.default.ok(near(h.sx, h.x, 1e-9) && near(h.sy, h.y, 1e-9), 'HTML SRV.pos and WORLD.player agree');
}
(0, node_test_1.test)('p6 identity: movePlayer matches HTML WORLD.movePlayer step-for-step (walk/run/diagonal/idle)', () => {
    const { sim, ctx } = freshPair();
    sim.setPos(8.5, 31.5, 'city');
    runHtml(ctx, `__setPos(8.5, 31.5); WORLD.nav = null; __out = true;`);
    for (let i = 0; i < 5; i++)
        stepBoth(sim, ctx, 0.1, 1, 0, false); // screen east, walk
    for (let i = 0; i < 5; i++)
        stepBoth(sim, ctx, 0.1, 0, -1, true); // screen north, run
    for (let i = 0; i < 5; i++)
        stepBoth(sim, ctx, 0.1, 1, 1, false); // ground +x, walk
    for (let i = 0; i < 2; i++)
        stepBoth(sim, ctx, 0.5, 0, 0, false); // idle
    const p = sim.getPos();
    strict_1.default.ok(p.x > 8.5 && p.y < 31.5, 'net movement matches on both sides');
});
(0, node_test_1.test)('p6 identity: movePlayer into a building stops at the same place on both sides', () => {
    const { sim, ctx } = freshPair();
    sim.setPos(3, 28.5, 'city');
    runHtml(ctx, `__setPos(3, 28.5); WORLD.nav = null; __out = true;`);
    for (let i = 0; i < 10; i++)
        stepBoth(sim, ctx, 0.1, 1, 1, false);
    const p = sim.getPos();
    strict_1.default.ok(near(p.x, 3.6), `both stop at the rect edge, x=${p.x}`);
});
// The HTML nav is an A* PATH ARRAY (WORLD.navTo + astar), the FS nav is a
// single straight-line target (no A* — no scene grid until P6's renderer
// data exists). Step-identity is impossible by design; what must match is
// the BEHAVIOUR: both steer, both arrive within 0.18, both clear nav.
(0, node_test_1.test)('p6 identity: nav steering arrives + clears on both sides (HTML A* path vs FS straight line)', () => {
    const { sim, ctx } = freshPair();
    sim.setPos(8.5, 31.5, 'city');
    const found = runHtml(ctx, `__setPos(8.5, 31.5); __out = WORLD.navTo(11.5, 31.5);`);
    strict_1.default.equal(found, true, 'HTML A* found a path');
    sim.setNavTarget(11.5, 31.5);
    let fsDone = false, htmlDone = false;
    for (let i = 0; i < 40 && !(fsDone && htmlDone); i++) {
        sim.movePlayer(0.1, 0, 0, false);
        runHtml(ctx, `WORLD.movePlayer(0.1, 0, 0, false); __out = true;`);
        fsDone = sim.navTarget() === null;
        htmlDone = runHtml(ctx, `__out = WORLD.nav;`) === null;
    }
    strict_1.default.equal(fsDone, true, 'FS nav cleared on arrival');
    strict_1.default.equal(htmlDone, true, 'HTML nav cleared on arrival');
    const fp = sim.getPos();
    strict_1.default.ok(Math.hypot(fp.x - 11.5, fp.y - 31.5) < 0.18, `FS arrived, d=${Math.hypot(fp.x - 11.5, fp.y - 31.5)}`);
    const hp = runHtml(ctx, `__out = { x: WORLD.player.x, y: WORLD.player.y };`);
    strict_1.default.ok(Math.hypot(hp.x - 11.5, hp.y - 31.5) < 0.18, `HTML arrived, d=${Math.hypot(hp.x - 11.5, hp.y - 31.5)}`);
});
// ── 6. Collision consistency ────────────────────────────────────────────────
(0, node_test_1.test)('p6: walkableTile/canStandApprox agree with the 4-corner rule', () => {
    strict_1.default.equal((0, world_js_1.walkableTile)(8.5, 31.5), true, 'spawn is walkable');
    strict_1.default.equal((0, world_js_1.walkableTile)(6, 28.5), false, 'Z20 home rect centre is blocked');
    strict_1.default.equal((0, world_js_1.canStandApprox)(8.5, 31.5, 0.26, 'city'), true);
    strict_1.default.equal((0, world_js_1.canStandApprox)(6, 28.5, 0.26, 'city'), false);
    // Sampled grid: canStandApprox === all four r-corners walkable.
    for (let x = 2; x < 78; x += 3) {
        for (let y = 2; y < 46; y += 3) {
            const expected = (0, world_js_1.walkableTile)(x - 0.26, y - 0.26) && (0, world_js_1.walkableTile)(x + 0.26, y - 0.26) &&
                (0, world_js_1.walkableTile)(x - 0.26, y + 0.26) && (0, world_js_1.walkableTile)(x + 0.26, y + 0.26);
            strict_1.default.equal((0, world_js_1.canStandApprox)(x, y, 0.26, 'city'), expected, `canStand at (${x},${y})`);
        }
    }
});
// ── 7. Snapshots the client renders from ────────────────────────────────────
(0, node_test_1.test)('p6: rosterSnapshot — 10 bots + 2 vendors + 5 police + 6 pets + 5 NPCs, valid positions', () => {
    const { sim } = freshSim();
    const r = sim.rosterSnapshot();
    strict_1.default.equal(r.bots.length, 10);
    strict_1.default.equal(r.vendors.length, 2);
    strict_1.default.equal(r.police.length, 5);
    strict_1.default.equal(r.pets.length, 6);
    strict_1.default.equal(r.npcs.length, 5);
    // Thief exists in the roster but sits at the (0,0) sentinel until first spawn.
    strict_1.default.equal(r.thief?.kind, 'thief');
    strict_1.default.equal(r.thief?.x, 0);
    strict_1.default.equal(r.thief?.y, 0);
    strict_1.default.equal(r.thief?.flee, false);
    for (const e of [...r.bots, ...r.vendors, ...r.police, ...r.pets, ...r.npcs]) {
        strict_1.default.ok(Number.isFinite(e.x) && Number.isFinite(e.y), `${e.kind} position is finite`);
        strict_1.default.ok(e.x >= 0 && e.x < world_js_1.MW && e.y >= 0 && e.y < world_js_1.MH, `${e.kind} inside the ${world_js_1.MW}×${world_js_1.MH} world`);
    }
    strict_1.default.deepEqual(r.vendors.map((v) => v.cart).sort(), ['banhmi', 'xoi']);
    strict_1.default.deepEqual(r.vendors.map((v) => v.label).sort(), ['Anh Tùng bánh mì', 'Bà Năm xôi']);
});
(0, node_test_1.test)('p6: marketList/farmSnapshot/ordersSnapshot shapes + locked budgets', () => {
    const { sim } = freshSim();
    const mk = sim.marketList();
    strict_1.default.equal(mk.mkBudget, 500000, 'market bot budget is the locked 500k/day (user order 2026-12-03: botBudgetPerDay 1M)');
    strict_1.default.ok(Array.isArray(mk.listings));
    for (const l of mk.listings) {
        strict_1.default.ok(l.ref && typeof l.price === 'number' && typeof l.qty === 'number' && l.status === 'active');
    }
    const farm = sim.farmSnapshot();
    strict_1.default.equal(farm.plots.length, 8);
    strict_1.default.equal(farm.water, 0);
    const orders = sim.ordersSnapshot();
    strict_1.default.equal(orders.active, null);
    strict_1.default.ok(Array.isArray(orders.available) && orders.available.length > 0);
});
(0, node_test_1.test)('p6: statusSnapshot — HUD tags at spawn (07:00 rush, eff 1, no buff, not flooded)', () => {
    const { sim } = freshSim();
    const st = sim.statusSnapshot();
    strict_1.default.deepEqual(st, {
        wanted: 0, jail: false, jailLeftMs: 0, carry: null, locked: false,
        eff: 1, rush: true, flooded: false, eventOpen: false, isNight: false, buff: null,
        wantedReason: '', fineSurrender: 0, jailReason: '', jailFine: 0, // B11
        arrestPending: null, parole: null, // J3: no pending arrest, no parole at spawn
        // Anti-clone (2026-12-03): at spawn the whole 500k starter cash is
        // locked, so nothing is transferable yet.
        freeCash: 0, lockedCash: 500000,
    });
    strict_1.default.equal(sim.zoneAt(8.5, 31.5), 'Z20', 'spawn zone');
});
(0, node_test_1.test)('p6: sendChat broadcasts the player line via onChat; unknown channel refused', () => {
    resetClock();
    const sim = new index_js_1.Sim({ now: () => fakeNow });
    const lines = [];
    sim.setCallbacks({ onChat: (ch, who, txt) => lines.push({ ch, who, txt }) });
    sim.newState('Test');
    const r = sim.sendChat('global', 'xin chào');
    strict_1.default.equal(r.ok, true);
    strict_1.default.deepEqual(lines, [{ ch: 'global', who: 'Test', txt: 'xin chào' }]);
    // Advance past the 1200ms spam guard so the next refusal is the channel
    // check, not the spam guard.
    fakeNow += 2000;
    const bad = sim.sendChat('world', 'hi');
    strict_1.default.equal(bad.ok, false);
    strict_1.default.equal(lines.length, 1, 'refused channel emits nothing');
});
// ── 8. questState — the HUD tracker + quest panel shape ─────────────────────
(0, node_test_1.test)('p6: questState HUD shape — tracker fields for t1 at spawn; c1 after the walk', () => {
    const { sim } = freshSim();
    const q0 = sim.questState();
    strict_1.default.equal(q0.main[0].key, 't1');
    strict_1.default.equal(q0.main[0].title, 'Chào cô chủ trọ');
    strict_1.default.equal(q0.main[0].p, 0);
    strict_1.default.equal(q0.main[0].n, 1);
    strict_1.default.equal(q0.main[0].state, 'active');
    strict_1.default.equal(q0.main[0].claimable, false);
    strict_1.default.deepEqual(q0.main[0].reward, { cash: 20000, xp: 15 });
    strict_1.default.equal(q0.daily.length, 3);
    strict_1.default.equal(q0.done.length, 0);
    walkToC1(sim);
    const q1 = sim.questState();
    strict_1.default.equal(q1.main[0].key, 'c1', 'tracker follows the reordered chapter (t6 → c2 … c8 → c1)');
    // Claimed: t1–t6 (6) + c2–c8 (7) = 13; c1 is still active, not done.
    strict_1.default.equal(q1.done.length, 13);
});
