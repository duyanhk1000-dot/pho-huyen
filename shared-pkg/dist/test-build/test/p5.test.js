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
// P5 harness — quests + social: bot/NPC wiring (roster, wander, police
// patrol, vendors), social actions (talk/friend/block/rel/date/gift),
// gossip (all 4 branches), chat (DM send + reply, spam cooldown, chatTick),
// daily quests (rollover + claims), quest presentation state, villa-edge c1.
// Drives the real Sim class and proves, against the HTML game (loaded in a
// vm with the same seeded RNG + the same fake clock), that P5 logic is
// identical where a number is locked.
// Run: npm test (in packages/shared).
//
// Loader note (P5 additions over p4): __fireTimers() fires due vm timers
// (the DM-reply setTimeout), and UI.chatLine is stubbed to log-only — it
// still pushes to UI.chat.log (CHAT.send / the DM callback assign .peer on
// the last entry) but skips UI.render/UI.hud. World movement (botsTick /
// vendorsTick / policeTick / chatTick) draws from the sim's LOCAL world RNG
// and has no HTML counterpart in the vm (WORLD.update never runs there),
// so it is verified BEHAVIOURALLY (valid positions/speeds/waits, correct
// pools), while the RULE actions (friendReq/date/gift/gossip/sendChat,
// exercise/entertain proximity) are identity-checked.
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const fs = __importStar(require("node:fs"));
const vm = __importStar(require("node:vm"));
const index_js_1 = require("../src/index.js");
const recipes_js_1 = require("../src/recipes.js");
const clothes_js_1 = require("../src/clothes.js");
const world_js_1 = require("../src/world.js");
const constants_js_1 = require("../src/constants.js");
const tips_js_1 = require("../src/tips.js");
const simulation_js_1 = require("../src/simulation.js");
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
// Hanoi names. The identity tests drive the HTML game for the expected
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
    // Deliberate divergence (user order 2026-12-04 21:40): Bà Lan rent is a
    // fixed 10.000 ₫/day in the FS vs 30.000 ₫ in the HTML. Normalize rent out
    // of the identity comparison: drop rent ledger entries and re-base cash by
    // the rent paid on each side (cash + rent paid is invariant), zeroing the
    // rent sink in the econ totals and every econHist snapshot.
    for (const n of [fsN, htmlN]) {
        const rentPaid = n.econ?.snk?.rent || 0;
        n.cash += rentPaid;
        if (n.econ?.snk)
            n.econ.snk.rent = 0;
        if (n.econHist)
            for (const h of n.econHist)
                if (h.snk)
                    h.snk.rent = 0;
        n.ledger = (n.ledger || []).filter((e) => e.type !== 'rent');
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
// ── 1. World data: NPCs, vendors, police routes, chat lines ────────────────
(0, node_test_1.test)('data: NPCDEF has 5 NPCs with dialogue trees; NPC_POI maps each POI-anchored NPC to a POI', () => {
    strict_1.default.deepEqual(Object.keys(world_js_1.NPCDEF).sort(), ['hung', 'lan', 'sau', 'tu', 'warden']);
    strict_1.default.equal(world_js_1.NPCDEF.lan.name, 'Cô Lan');
    strict_1.default.equal(world_js_1.NPCDEF.lan.role, 'Chủ nhà trọ');
    strict_1.default.equal(world_js_1.NPCDEF.lan.tree.start.text.slice(0, 9), 'Chào con!');
    strict_1.default.equal(world_js_1.NPCDEF.hung.name, 'Anh Hùng');
    strict_1.default.equal(world_js_1.NPCDEF.tu.name, 'Bác Tư');
    strict_1.default.equal(world_js_1.NPCDEF.sau.name, 'Chú Sáu');
    // VH jail warden (2026-12-03): no NPC_POI entry — he sits at a fixed
    // spot inside the cell (npcPositions special case), not at a POI.
    strict_1.default.equal(world_js_1.NPCDEF.warden.name, 'Quản giáo');
    strict_1.default.equal(world_js_1.NPCDEF.warden.role, 'Công an trực tù');
    strict_1.default.ok(world_js_1.NPCDEF.warden.tree.start.opts.some((o) => o.act === 'jail'), 'warden offers bail registration');
    strict_1.default.deepEqual(world_js_1.NPC_POI, { lan: 'home', hung: 'depot', tu: 'farmer', sau: 'rod' });
    // Every NPC_POI target is a real POI.
    for (const poi of Object.values(world_js_1.NPC_POI))
        strict_1.default.ok((0, world_js_1.poiPos)(poi), 'POI ' + poi + ' exists');
});
// Bà Lan greeting (2026-12-05 bug): the dialog hardcoded "miễn phí 3 ngày
// đầu, sau đó 30.000 ₫/ngày" after the rent was cut to 10.000 ₫/day with
// 4 free days (user order 2026-12-04 21:40). The text now quotes the
// live constants, so a future rent change cannot leave it stale again.
(0, node_test_1.test)('data: Bà Lan greeting quotes the live rent + free days, not the old 30k/3 days', () => {
    const t = world_js_1.NPCDEF.lan.tree.start.text;
    strict_1.default.ok(t.includes(constants_js_1.BALAN_FREE_DAYS + ' ngày'), 'greeting must quote the live free-days constant (' + constants_js_1.BALAN_FREE_DAYS + ' ngày)');
    strict_1.default.ok(t.includes((0, constants_js_1.fm)(constants_js_1.BALAN_RENT_PER_DAY)), 'greeting must quote the live rent constant (' + (0, constants_js_1.fm)(constants_js_1.BALAN_RENT_PER_DAY) + ')');
    strict_1.default.ok(!t.includes('30.000'), 'greeting must not still say the old 30.000 ₫ rent');
    strict_1.default.ok(!t.includes('3 ngày'), 'greeting must not still say 3 free days');
    // The rent node is a different rule (arrears lock) and must stay as is.
    strict_1.default.ok(world_js_1.NPCDEF.lan.tree.rent.text.includes('Chậm quá 3 ngày'), 'rent node still states the 3-day arrears lock rule');
});
(0, node_test_1.test)('data: jail warden sits at a desk inside the cell, reachable from the jail spawn', () => {
    const { sim } = freshSim();
    const w = sim.npcPositions().find((n) => n.id === 'warden');
    strict_1.default.ok(w, 'warden must exist in npcPositions');
    // Inside the cell rect (not on the bars, not outside the clamp).
    strict_1.default.ok(w.x >= simulation_js_1.JAIL_CELL.x0 && w.x <= simulation_js_1.JAIL_CELL.x1, 'warden x inside cell');
    strict_1.default.ok(w.y >= simulation_js_1.JAIL_CELL.y0 && w.y <= simulation_js_1.JAIL_CELL.y1, 'warden y inside cell');
    // Within the 2-tile NPC dialog radius of the jail spawn — the dialog
    // opens at once on tap, no walk-over needed.
    const d = Math.hypot(w.x - simulation_js_1.JAIL_SPOT.x, w.y - simulation_js_1.JAIL_SPOT.y);
    strict_1.default.ok(d <= 2, `warden ${d.toFixed(2)} tiles from jail spawn, must be <= 2`);
    // His desk (LAYOUT Z24, world tile (78, 30)) blocks movement, and the
    // jail spawn tile stays walkable.
    strict_1.default.equal((0, world_js_1.walkableTile)(78, 30), false, 'desk tile is blocked');
    strict_1.default.equal((0, world_js_1.walkableTile)(76, 30), true, 'jail spawn tile stays walkable');
});
(0, node_test_1.test)('data: vendor + police + gossip + chat tables match the HTML spawn tables', () => {
    // Vendors: the HTML spawnEntities defs (L2595-2601), verbatim.
    strict_1.default.equal(world_js_1.VENDOR_DEFS.length, 2);
    strict_1.default.equal(world_js_1.VENDOR_DEFS[0].name, 'Bà Năm xôi');
    strict_1.default.equal(world_js_1.VENDOR_DEFS[0].shop, 'xoi_cart');
    strict_1.default.equal(world_js_1.VENDOR_DEFS[0].zone, 'Z11');
    strict_1.default.equal(world_js_1.VENDOR_DEFS[0].goods, 'xôi');
    strict_1.default.equal(world_js_1.VENDOR_DEFS[1].name, 'Anh Tùng bánh mì');
    strict_1.default.equal(world_js_1.VENDOR_DEFS[1].shop, 'banhmi_cart');
    strict_1.default.equal(world_js_1.VENDOR_DEFS[1].zone, 'Z21');
    strict_1.default.equal(world_js_1.VENDOR_DEFS[1].goods, 'bánh mì');
    // Police routes: 5 waypoint loops, computed coords (a*16+1.5, b*12+1.5).
    strict_1.default.equal(world_js_1.POLICE_ROUTES.length, 5);
    strict_1.default.deepEqual(world_js_1.POLICE_ROUTES[0], [{ x: 17.5, y: 13.5 }, { x: 33.5, y: 13.5 }, { x: 33.5, y: 25.5 }, { x: 17.5, y: 25.5 }]);
    strict_1.default.deepEqual(world_js_1.POLICE_ROUTES[4][0], { x: 17.5, y: 25.5 });
    // Chat/gossip lines: counts + a verbatim spot check each.
    strict_1.default.equal(world_js_1.THIEF_GOSSIP.length, 4);
    strict_1.default.ok(world_js_1.THIEF_GOSSIP[0].includes('{name} vừa bắt được tên trộm'));
    strict_1.default.equal(world_js_1.GOSSIP_LINES.length, 6);
    strict_1.default.ok(world_js_1.GOSSIP_LINES.includes('Trời nồm, quần áo phơi mãi không khô.'));
    strict_1.default.equal(world_js_1.CHAT_REPLIES.length, 5);
    strict_1.default.ok(world_js_1.CHAT_REPLIES.includes('Haha đúng rồi.'));
    strict_1.default.equal(recipes_js_1.TOPICS.length, 6);
    strict_1.default.equal(recipes_js_1.TOPICS[0], '🍜 Ẩm thực');
});
// The FS roster must match the HTML's spawned world (WORLD.build): same
// vendors (name/shop/zone) and same police waypoints.
(0, node_test_1.test)('identity: FS roster matches the HTML spawned vendors + police routes', () => {
    const { sim } = freshPair();
    const fsVendors = sim.vendorsRoster();
    const fsPolice = sim.policeRoster();
    try {
        const ctx = loadHtmlGame(HTML_PATH);
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      __out = {
        vendors: WORLD.vendors.map(v => ({ name: v.name, shop: v.shop, say: v.say, icon: v.icon, goods: v.goods, cart: v.cart })),
        police: WORLD.police.map(p => ({ id: p.id, wp: p.wp, st: p.st, speed: p.speed })),
      };
    `);
        strict_1.default.deepEqual(JSON.parse(JSON.stringify(fsVendors.map((v) => ({ name: v.name, shop: v.shop, say: v.say, icon: v.icon, goods: v.goods, cart: v.cart })))), JSON.parse(JSON.stringify(htmlP.vendors)));
        strict_1.default.deepEqual(JSON.parse(JSON.stringify(fsPolice.map((p) => ({ id: p.id, wp: p.wp, st: p.st, speed: p.speed })))), JSON.parse(JSON.stringify(htmlP.police)));
        restoreRandom();
    }
    catch (e) {
        restoreRandom();
        throw e;
    }
});
// ── 2. Roster: spawn + wander state machines (behavioural) ─────────────────
(0, node_test_1.test)('roster: newState spawns 10 bots + 2 vendors + 5 police at valid spots', () => {
    resetClock();
    const { sim } = freshSim();
    const bots = sim.botsRoster();
    const vendors = sim.vendorsRoster();
    const police = sim.policeRoster();
    strict_1.default.equal(bots.length, 10);
    strict_1.default.deepEqual(bots.map((b) => b.id), world_js_1.BOTS.map((b) => b.id));
    strict_1.default.ok(bots.every((b) => b.x >= 0 && b.x < world_js_1.MW && b.y >= 0 && b.y < world_js_1.MH));
    strict_1.default.ok(bots.every((b) => b.speed === 2.2 && b.wait >= 0 && b.wait <= 3));
    strict_1.default.equal(vendors.length, 2);
    strict_1.default.ok(vendors.every((v) => v.speed === 1.2));
    // Vendors spawn at their home zone centre.
    const z11 = (0, world_js_1.zoneOrigin)('Z11');
    const z21 = (0, world_js_1.zoneOrigin)('Z21');
    strict_1.default.deepEqual([vendors[0].x, vendors[0].y], [z11.x + 8.5, z11.y + 6.5]);
    strict_1.default.deepEqual([vendors[1].x, vendors[1].y], [z21.x + 8.5, z21.y + 6.5]);
    strict_1.default.equal(police.length, 5);
    strict_1.default.ok(police.every((p, i) => p.id === 'po' + i && p.st === 'patrol' && p.speed === 2.0 && p.wi === 0));
    strict_1.default.deepEqual([police[0].x, police[0].y], [world_js_1.POLICE_ROUTES[0][0].x, world_js_1.POLICE_ROUTES[0][0].y]);
    // NPC positions: Cô Lan by the room door, the men by their POI doors.
    // MP1: Cô Lan stands 2.5 tiles LEFT of the door, not right — the HTML
    // spot (+2.5) lands at (9.0, 31.0), 0.71 tiles from the spawn centre
    // (8.5, 31.5), i.e. on top of every fresh spawn (plan §2.4 step 6).
    const npc = sim.npcPositions();
    strict_1.default.equal(npc.length, 5);
    const lan = npc.find((n) => n.id === 'lan');
    const home = (0, world_js_1.poiPos)('home');
    strict_1.default.deepEqual([lan.x, lan.y], [home.x - 2.5, home.y + 0.5]);
    const hung = npc.find((n) => n.id === 'hung');
    const depot = (0, world_js_1.poiPos)('depot');
    strict_1.default.deepEqual([hung.x, hung.y], [depot.x - 1.5, depot.y + 0.5]);
    // VH jail warden (2026-12-03): fixed spot at his desk inside the cell.
    const warden = npc.find((n) => n.id === 'warden');
    strict_1.default.deepEqual([warden.x, warden.y], [76.8, 28.8]);
});
(0, node_test_1.test)('roster: bots wander between POIs (wait 3-11s, speed 2.2); vendors roam within 10 tiles', () => {
    resetClock();
    const { sim } = freshSim();
    const before = sim.botsRoster();
    // 120s of world time: every bot must have moved off its spawn point and
    // every vendor must still be within 10 tiles of where it started the leg.
    for (let i = 0; i < 120; i++)
        sim.worldTick(1);
    const after = sim.botsRoster();
    const moved = after.filter((b, i) => Math.hypot(b.x - before[i].x, b.y - before[i].y) > 0.5).length;
    strict_1.default.ok(moved >= 8, 'at least 8/10 bots moved, got ' + moved);
    strict_1.default.ok(after.every((b) => b.x >= 0 && b.x < world_js_1.MW && b.y >= 0 && b.y < world_js_1.MH));
    // A bot mid-walk moves at most speed*dt per tick and never overshoots.
    const b0 = after[0];
    sim.worldTick(1);
    const b0b = sim.botsRoster()[0];
    strict_1.default.ok(Math.hypot(b0b.x - b0.x, b0b.y - b0.y) <= 2.2 + 1e-9);
    // Vendors: each 1s step moves at most 1.2 tiles, and every position stays
    // walkable (inside the map, outside buildings). Legs accumulate, so the
    // 60s displacement from the start is NOT bounded by 10 — only each leg
    // is (the target is picked within 10 tiles of the leg start).
    let prev = sim.vendorsRoster()[0];
    for (let i = 0; i < 60; i++) {
        sim.worldTick(1);
        const cur = sim.vendorsRoster()[0];
        strict_1.default.ok(Math.hypot(cur.x - prev.x, cur.y - prev.y) <= 1.2 + 1e-9, 'vendor step too big at tick ' + i);
        strict_1.default.ok(cur.x >= 1 && cur.x <= 78 && cur.y >= 1 && cur.y <= 46, 'vendor out of bounds at tick ' + i);
        prev = cur;
    }
});
(0, node_test_1.test)('roster: police patrol waypoints at 2.0; pursue + arrest-pending at d<1.15 when wanted', () => {
    resetClock();
    const { sim } = freshSim();
    const S = sim.getState();
    // Patrol: 30s of ticks moves every officer along its loop (no wanted).
    const p0 = sim.policeRoster()[0];
    for (let i = 0; i < 30; i++)
        sim.worldTick(1);
    const p1 = sim.policeRoster()[0];
    strict_1.default.ok(Math.hypot(p1.x - p0.x, p1.y - p0.y) > 1, 'officer moved on patrol');
    strict_1.default.equal(p1.st, 'patrol');
    // Pursuit: wanted lvl 2, player 5 tiles from officer 0 → pursue at 4.0.
    sim.setPos(p1.x + 5, p1.y, 'city');
    S.wanted = { lvl: 2, playSec: 3600, reason: 'test' };
    sim.worldTick(0.5);
    const p2 = sim.policeRoster()[0];
    strict_1.default.equal(p2.st, 'pursue');
    strict_1.default.equal(p2.speed, 4.0);
    strict_1.default.equal(p2.say, 'Đứng lại!');
    // VH jail 3-choice (2026-12-03): contact no longer jails immediately —
    // it creates a pending arrest and the officer WAITS for the player's
    // choice (resolveArrest). Wanted is NOT cleared until a choice resolves it.
    sim.setPos(p2.x + 0.5, p2.y, 'city');
    sim.worldTick(0.5);
    strict_1.default.equal(S.jail, null, 'contact does not jail immediately');
    strict_1.default.ok(S.arrestPending, 'contact creates a pending arrest');
    strict_1.default.equal(S.arrestPending.fine, sim.fineFor(2, false));
    strict_1.default.equal(S.wanted.lvl, 2, 'wanted stays until a choice resolves it');
    const p3 = sim.policeRoster()[0];
    strict_1.default.equal(p3.st, 'arrest', 'officer waits in arrest state');
    // policeDist() is computed from the roster (no override): 99 in the room.
    sim.setPos(40, 24, 'room');
    strict_1.default.equal(sim.policeDist(), 99);
    // Back in the city the distance is the real min distance to a patrol.
    sim.setPos(40, 24, 'city');
    const d = sim.policeDist();
    const expect = Math.min(...sim.policeRoster().map((p) => Math.hypot(p.x - 40, p.y - 24)));
    strict_1.default.ok(Math.abs(d - expect) < 1e-9);
});
(0, node_test_1.test)('roster: setNearbyBots places roster bots (P2 hook preserved)', () => {
    resetClock();
    const { sim } = freshSim();
    sim.setPos(40, 24, 'city');
    sim.setNearbyBots([{ x: 41, y: 24 }, { x: 39, y: 25 }, { x: 60, y: 40 }]);
    const bots = sim.botsRoster();
    strict_1.default.deepEqual([bots[0].x, bots[0].y], [41, 24]);
    strict_1.default.deepEqual([bots[1].x, bots[1].y], [39, 25]);
    strict_1.default.deepEqual([bots[2].x, bots[2].y], [60, 40]);
    strict_1.default.equal(bots[0].moving, false);
    strict_1.default.equal(bots[0].wait, 30);
});
// ── 3. Talk + friends + relationships (identity) ───────────────────────────
(0, node_test_1.test)('identity: talk("lan") fires the t1 event; talk returns the NPC tree', () => {
    const { sim, ctx } = freshPair();
    const r = sim.talk('lan');
    strict_1.default.equal(r.ok, true);
    strict_1.default.equal(r.npc.name, 'Cô Lan');
    strict_1.default.equal(r.npc.role, 'Chủ nhà trọ');
    strict_1.default.equal(r.tree.start.text, world_js_1.NPCDEF.lan.tree.start.text);
    strict_1.default.equal(sim.claimQuest('t1').ok, true);
    const fsP = fsProj(sim);
    try {
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      SRV.event('talk', 'lan');
      SRV.claimQuest('t1');
      __out = __proj(S);
    `);
        assertIdentity(fsP, htmlP);
    }
    finally {
        restoreRandom();
    }
    strict_1.default.equal(sim.talk('nope').ok, false);
});
(0, node_test_1.test)('identity: friendReq accept + no-reply match HTML; block unfriends', () => {
    // Seed 1: first LCG draw 0.236 < 0.85 → accept. Seed 1600: 0.856 → no reply.
    for (const [seed, expectAccept] of [[1, true], [1600, false]]) {
        const { sim, ctx } = freshPair();
        reseedBoth(seed, ctx);
        const fsR = sim.friendReq('b1');
        const fsP = fsProj(sim);
        try {
            const htmlP = runHtml(ctx, `
        const b = BOTS.find(x => x.id === 'b1');
        const r = SRV.friendReq(b);
        __out = { msg: r.msg, ok: r.ok, proj: __proj(S) };
      `);
            strict_1.default.equal(fsR.ok, htmlP.ok);
            strict_1.default.equal(fsR.msg, htmlP.msg);
            assertIdentity(fsP, htmlP.proj);
            strict_1.default.equal(sim.getState().social.friends.includes('b1'), expectAccept);
        }
        finally {
            restoreRandom();
        }
    }
    // Block: removes from friends AND blocked; re-request refused; unblock
    // lets the request through again.
    const { sim, ctx } = freshPair();
    reseedBoth(1, ctx);
    strict_1.default.equal(sim.friendReq('b1').ok, true);
    strict_1.default.equal(sim.block('b1').ok, true);
    strict_1.default.deepEqual(sim.getState().social.friends, []);
    strict_1.default.deepEqual(sim.getState().social.blocked, ['b1']);
    strict_1.default.equal(sim.friendReq('b1').ok, false);
    strict_1.default.equal(sim.friendReq('b1').msg, 'Bạn đã chặn người này.');
    strict_1.default.equal(sim.unblock('b1').ok, true);
    strict_1.default.deepEqual(sim.getState().social.blocked, []);
    strict_1.default.equal(sim.friendReq('b1').ok, true);
    const fsP = fsProj(sim);
    try {
        const htmlP = runHtml(ctx, `
      SRV.friendReq(BOTS.find(x => x.id === 'b1'));
      SRV.block('b1');
      const reReq = SRV.friendReq(BOTS.find(x => x.id === 'b1'));
      SRV.unblock('b1');
      SRV.friendReq(BOTS.find(x => x.id === 'b1'));
      __out = { reReqMsg: reReq.msg, reReqOk: reReq.ok, proj: __proj(S) };
    `);
        strict_1.default.equal(htmlP.reReqOk, false);
        strict_1.default.equal(htmlP.reReqMsg, 'Bạn đã chặn người này.');
        assertIdentity(fsP, htmlP.proj);
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('identity: rel titles + topicFav/topicReact match the HTML (circular ring)', () => {
    const { sim, ctx } = freshPair();
    const S = sim.getState();
    S.social.rel.b1 = { score: 0, d: 0, g: 0, gd: 0 };
    strict_1.default.equal(sim.relTitle('b1'), 'Mới quen');
    S.social.rel.b1.score = 8;
    strict_1.default.equal(sim.relTitle('b1'), 'Quen biết');
    S.social.rel.b1.score = 30;
    strict_1.default.equal(sim.relTitle('b1'), 'Thân thiết');
    S.social.rel.b1.score = 70;
    strict_1.default.equal(sim.relTitle('b1'), 'Người thương ❤️');
    const fav = sim.topicFav('b1');
    strict_1.default.ok(fav >= 0 && fav <= 5);
    strict_1.default.equal(sim.topicReact('b1', fav), 'love');
    strict_1.default.equal(sim.topicReact('b1', (fav + 1) % 6), 'ok');
    strict_1.default.equal(sim.topicReact('b1', (fav + 5) % 6), 'ok'); // wraparound: distance 1
    strict_1.default.equal(sim.topicReact('b1', (fav + 3) % 6), 'meh');
    try {
        const htmlP = runHtml(ctx, `
      __out = {
        fav: SRV.topicFav('b1'),
        love: SRV.topicReact('b1', ${fav}),
        ok1: SRV.topicReact('b1', ${(fav + 1) % 6}),
        ok5: SRV.topicReact('b1', ${(fav + 5) % 6}),
        meh: SRV.topicReact('b1', ${(fav + 3) % 6}),
        t0: SRV.relTitle(0), t8: SRV.relTitle(8), t30: SRV.relTitle(30), t70: SRV.relTitle(70),
      };
    `);
        strict_1.default.equal(htmlP.fav, fav);
        strict_1.default.equal(htmlP.love, 'love');
        strict_1.default.equal(htmlP.ok1, 'ok');
        strict_1.default.equal(htmlP.ok5, 'ok');
        strict_1.default.equal(htmlP.meh, 'meh');
        strict_1.default.equal(htmlP.t0, 'Mới quen');
        strict_1.default.equal(htmlP.t8, 'Quen biết');
        strict_1.default.equal(htmlP.t30, 'Thân thiết');
        strict_1.default.equal(htmlP.t70, 'Người thương ❤️');
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('identity: dateStart gates + dateFinish with topic picks match HTML', () => {
    const { sim, ctx } = freshPair();
    const S = sim.getState();
    S.social.friends.push('b1');
    sim.setPos(Z12_CENTRE.x, Z12_CENTRE.y, 'city');
    const fav = sim.topicFav('b1');
    const picks = [fav, (fav + 1) % 6, (fav + 3) % 6]; // love 15 + ok 8 + meh 3 = 26
    const fsStart = sim.dateStart('b1');
    const fsFinish = sim.dateFinish('b1', picks);
    const fsP = fsProj(sim);
    try {
        const htmlP = runHtml(ctx, `
      S.social.friends.push('b1');
      __setPos(${Z12_CENTRE.x}, ${Z12_CENTRE.y});
      const bot = BOTS.find(b => b.id === 'b1');
      const start = SRV.dateStart(bot);
      const finish = SRV.dateFinish(bot, [${picks.join(',')}]);
      // Second finish same day: flag consumed → refused. Second start:
      // rel.d stamped → refused.
      const finish2 = SRV.dateFinish(bot, [${picks.join(',')}]);
      const start2 = SRV.dateStart(bot);
      __out = { startMsg: start.msg, startOk: start.ok, finishMsg: finish.msg, finishOk: finish.ok, finish2Msg: finish2.msg, finish2Ok: finish2.ok, start2Msg: start2.msg, start2Ok: start2.ok, proj: __proj(S) };
    `);
        strict_1.default.equal(fsStart.ok, htmlP.startOk);
        strict_1.default.equal(fsStart.msg, htmlP.startMsg);
        strict_1.default.equal(fsFinish.ok, htmlP.finishOk);
        strict_1.default.equal(fsFinish.msg, htmlP.finishMsg);
        strict_1.default.equal(fsFinish.gain, 26);
        strict_1.default.equal(sim.dateFinish('b1', picks).ok, htmlP.finish2Ok);
        strict_1.default.equal(sim.dateFinish('b1', picks).msg, htmlP.finish2Msg);
        strict_1.default.equal(sim.dateStart('b1').ok, htmlP.start2Ok);
        strict_1.default.equal(sim.dateStart('b1').msg, htmlP.start2Msg);
        assertIdentity(fsP, htmlP.proj);
        strict_1.default.equal(S.social.rel.b1.score, 26);
    }
    finally {
        restoreRandom();
    }
    // Gates, FS-side: not a friend / wrong zone / mood 0 / finish without start.
    const { sim: sim2 } = freshPair();
    strict_1.default.equal(sim2.dateStart('b1').msg, 'Hãy kết bạn trước khi hẹn hò.');
    const S2 = sim2.getState();
    S2.social.friends.push('b1');
    strict_1.default.equal(sim2.dateStart('b1').msg, 'Hãy hẹn ở công viên, hồ hoặc quảng trường.');
    sim2.setPos(Z32_CENTRE.x, Z32_CENTRE.y, 'city'); // park
    S2.stats.mood = 0;
    strict_1.default.equal(sim2.dateStart('b1').msg, 'Tâm trạng đang tệ quá — đi dạo hoặc ăn món ngon cho khuây khỏa đã.');
    S2.stats.mood = 100;
    strict_1.default.equal(sim2.dateFinish('b1', [0, 1, 2]).msg, 'Buổi hẹn chưa bắt đầu — hãy bắt đầu buổi hẹn (30.000 ₫) trước đã.');
    restoreRandom();
});
(0, node_test_1.test)('identity: gift gau +14 / hoa +10, max 2/day, friends-only match HTML', () => {
    const { sim, ctx } = freshPair();
    const S = sim.getState();
    S.social.friends.push('b1');
    sim.addItem('gau', 2);
    sim.addItem('hoa', 2);
    const g1 = sim.gift('b1', 'gau');
    const g2 = sim.gift('b1', 'hoa');
    const g3 = sim.gift('b1', 'hoa'); // 3rd today → refused
    const gBad = sim.gift('b1', 'rau'); // not a gift item → refused
    const gStranger = sim.gift('b2', 'hoa'); // not a friend → refused
    const fsP = fsProj(sim);
    try {
        const htmlP = runHtml(ctx, `
      S.social.friends.push('b1');
      SRV.addItem('gau', 2);
      SRV.addItem('hoa', 2);
      const bot = BOTS.find(b => b.id === 'b1');
      const g1 = SRV.gift(bot, 'gau');
      const g2 = SRV.gift(bot, 'hoa');
      const g3 = SRV.gift(bot, 'hoa');
      const gBad = SRV.gift(bot, 'rau');
      const gStranger = SRV.gift(BOTS.find(b => b.id === 'b2'), 'hoa');
      __out = { g1: g1.msg, g2: g2.msg, g3: g3.msg, g3ok: g3.ok, gBad: gBad.msg, gStranger: gStranger.msg, proj: __proj(S) };
    `);
        strict_1.default.equal(g1.msg, htmlP.g1);
        strict_1.default.equal(g2.msg, htmlP.g2);
        strict_1.default.equal(g3.msg, htmlP.g3);
        strict_1.default.equal(g3.ok, htmlP.g3ok);
        strict_1.default.equal(gBad.msg, htmlP.gBad);
        strict_1.default.equal(gStranger.msg, htmlP.gStranger);
        assertIdentity(fsP, htmlP.proj);
        strict_1.default.equal(S.social.rel.b1.score, 24); // 14 + 10, no cap
        strict_1.default.equal(S.social.rel.b1.g, 2);
        strict_1.default.equal(S.inv.gau, 1);
        strict_1.default.equal(S.inv.hoa, 1);
    }
    finally {
        restoreRandom();
    }
});
// ── 4. Gossip (identity, all 4 branches) ────────────────────────────────────
(0, node_test_1.test)('identity: gossip — all 4 branches match HTML (message + projection)', () => {
    // First LCG draw per seed: 1→0.236 (tip), 500→0.430 (hot), 1200→0.701
    // (weekend), 1600→0.856 (else-line). Each seed gets a fresh pair so the
    // branch is decided by that seed's first draw.
    const branches = new Set();
    for (const seed of [1, 500, 1200, 1600]) {
        const { sim, ctx } = freshPair();
        reseedBoth(seed, ctx);
        const fsR = sim.gossip();
        const fsP = fsProj(sim);
        try {
            const htmlP = runHtml(ctx, `
        const r = SRV.gossip();
        __out = { msg: r.msg, ok: r.ok, proj: __proj(S) };
      `);
            strict_1.default.equal(fsR.ok, htmlP.ok);
            // House numbers in the hot-order message are display-only and differ
            // between the FS (fixed local stream) and the HTML (shared stream at
            // build time) — the projections normalize them the same way, so
            // normalize here too.
            strict_1.default.equal(houseName(fsR.msg), houseName(htmlP.msg));
            assertIdentity(fsP, htmlP.proj);
            const m = fsR.msg;
            if (m.includes('ở chợ (×'))
                branches.add('tip');
            else if (m.includes('Có người kể'))
                branches.add('hot');
            else if (m.includes('Cuối tuần này Hồ Sen') || m.includes('Nghe bảo thứ 7 này'))
                branches.add('weekend');
            else
                branches.add('else');
            // Cooldown: a second gossip within 45s (wall clock) is refused.
            strict_1.default.equal(sim.gossip().ok, false);
        }
        finally {
            restoreRandom();
        }
    }
    strict_1.default.deepEqual([...branches].sort(), ['else', 'hot', 'tip', 'weekend']);
    // After 46s of wall time the cooldown clears on both sides.
    const { sim, ctx } = freshPair();
    reseedBoth(1, ctx);
    strict_1.default.equal(sim.gossip().ok, true);
    advanceWall(46000, ctx);
    strict_1.default.equal(sim.gossip().ok, true);
    restoreRandom();
});
// ── 5. Chat: DM send + reply, spam guard, ambient chatter ──────────────────
(0, node_test_1.test)('identity: DM send + reply (timer) match HTML, reply text identical', () => {
    const { sim, ctx } = freshPair();
    reseedBoth(4242, ctx);
    const fsSend = sim.sendChat('dm', 'chào bạn', 'b1');
    strict_1.default.equal(fsSend.ok, true);
    strict_1.default.ok(fsSend.delayMs >= 1200 && fsSend.delayMs < 3000);
    const fsReply = sim.chatReply('b1');
    const fsP = fsProj(sim);
    try {
        const htmlP = runHtml(ctx, `
      __reseed(4242); __setNow(${T0});
      UI.chat.dm = 'b1';
      CHAT.send('dm', 'chào bạn');
      __setNow(${T0} + 10000);
      const fired = __fireTimers();
      __out = { fired, log: __chatLog.slice(), proj: __proj(S) };
    `);
        strict_1.default.equal(htmlP.fired, 1);
        const replyLine = htmlP.log[htmlP.log.length - 1];
        strict_1.default.equal(replyLine.ch, 'dm');
        strict_1.default.equal(replyLine.who, 'MinhShipper');
        strict_1.default.equal(replyLine.txt, fsReply);
        strict_1.default.equal(htmlP.log[0].txt, 'chào bạn');
        assertIdentity(fsP, htmlP.proj);
        // d_chat fires the once-per-bot-per-day flag (quest progress if d_chat
        // is among today's 3 dailies).
        const dChat = sim.getState().qi.find((q) => q.id === 'd_chat');
        if (dChat)
            strict_1.default.equal(dChat.p, 1);
    }
    finally {
        restoreRandom();
    }
});
(0, node_test_1.test)('chat: spam cooldown is sim-enforced (1200ms); empty/overlong/no-peer refused; blocked DM gets no reply', () => {
    const { sim } = freshPair();
    strict_1.default.equal(sim.sendChat('global', 'hello').ok, true);
    strict_1.default.equal(sim.sendChat('global', 'again').ok, false);
    strict_1.default.equal(sim.sendChat('global', 'again').msg, 'Đừng spam tin nhắn.');
    fakeNow += 1200;
    strict_1.default.equal(sim.sendChat('global', 'again').ok, true);
    fakeNow += 2000;
    strict_1.default.equal(sim.sendChat('global', '').ok, false);
    strict_1.default.equal(sim.sendChat('global', 'x'.repeat(121)).ok, false);
    strict_1.default.equal(sim.sendChat('dm', 'hi').ok, false); // no peer selected
    strict_1.default.equal(sim.sendChat('dm', 'hi', 'b99').ok, false); // unknown bot
    // Blocked DM: ok() with NO delayMs — the line is logged, no reply comes
    // (same as the HTML, which logs the line and schedules nothing).
    sim.block('b1');
    fakeNow += 2000;
    const r = sim.sendChat('dm', 'hi', 'b1');
    strict_1.default.equal(r.ok, true);
    strict_1.default.equal(r.delayMs, undefined);
    restoreRandom();
});
(0, node_test_1.test)('chat: chatTick emits valid bot lines; thief-gossip branch when gossipActive', () => {
    resetClock();
    const { sim } = freshSim();
    const lines = [];
    sim.setCallbacks({ onChat: (ch, who, txt) => lines.push({ ch, who, txt }) });
    const playerPos = sim.getPos();
    const playerZone = (0, world_js_1.zoneAt)(playerPos.x, playerPos.y);
    for (let i = 0; i < 40; i++)
        sim.chatTick(20);
    strict_1.default.ok(lines.length >= 10, 'got ' + lines.length + ' lines');
    for (const l of lines) {
        const bot = world_js_1.BOTS.find((b) => b.name === l.who);
        strict_1.default.ok(bot, 'who is a bot: ' + l.who);
        // NPC smartness (2026-12-03): a chatTick line is a say[] line, a
        // contextual TIPS catalog line, or (in the gossip window) a thief line.
        strict_1.default.ok(bot.say.includes(l.txt) || tips_js_1.TIPS.some((t) => t.text === l.txt), 'line is one of the bot say lines or a catalog tip: ' + l.txt);
        strict_1.default.ok(l.ch === 'zone' || l.ch === 'global');
        // A 'zone' line only fires when the bot shares the player's zone.
        if (l.ch === 'zone') {
            const ent = sim.botsRoster().find((b) => b.id === bot.id);
            strict_1.default.equal((0, world_js_1.zoneAt)(ent.x, ent.y), playerZone);
        }
    }
    // Thief-gossip branch: with the post-catch window open, gossip lines
    // appear (zone channel, {name} replaced by the player name).
    const S = sim.getState();
    S.gossipUntil = sim.day() + 1;
    lines.length = 0;
    for (let i = 0; i < 40; i++)
        sim.chatTick(20);
    const gossipLines = lines.filter((l) => world_js_1.THIEF_GOSSIP.some((g) => g.replace('{name}', 'Test') === l.txt));
    strict_1.default.ok(gossipLines.length >= 3, 'got ' + gossipLines.length + ' thief-gossip lines');
    strict_1.default.ok(gossipLines.every((l) => l.ch === 'zone'));
    // The speaking bot's say bubble is set (P6 renders it).
    const roster = sim.botsRoster();
    strict_1.default.ok(roster.some((b) => b.sayT > 0 && b.say.length > 0));
});
// ── 6. Daily quests: rollover + claims (identity) ───────────────────────────
(0, node_test_1.test)('identity: daily rollover — tick 1440 → new dailies id@2, old gone; claim one', () => {
    const { sim, ctx } = freshPair();
    const day1 = sim.getState().qi.filter((q) => q.daily).map((q) => q.key);
    strict_1.default.equal(day1.length, 3);
    strict_1.default.ok(day1.every((k) => k.endsWith('@1')));
    sim.tick(1440);
    const fsP = fsProj(sim);
    try {
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      __tick(1440);
      __out = __proj(S);
    `);
        assertIdentity(fsP, htmlP);
    }
    finally {
        restoreRandom();
    }
    const day2 = sim.getState().qi.filter((q) => q.daily).map((q) => q.key);
    strict_1.default.equal(day2.length, 3);
    strict_1.default.ok(day2.every((k) => k.endsWith('@2')));
    strict_1.default.ok(day2.every((k) => !day1.includes(k)));
    // Claim the first day-2 daily by firing its goal event with the full
    // count (the engine adds n to progress for sum and count goals alike).
    const first = sim.getState().qi.find((q) => q.daily);
    const goal = index_js_1.QDEF[first.id].goal;
    sim.event(goal.ev, goal.key || 'x', goal.n);
    strict_1.default.equal(sim.claimQuest(first.key).ok, true);
    const fsP2 = fsProj(sim);
    try {
        const htmlP2 = runHtml(ctx, `
      const q = S.qi.find(x => x.daily);
      const g = QDEF[q.id].goal;
      SRV.event(g.ev, g.key || 'x', g.n);
      const claimed = SRV.claimQuest(q.key).ok;
      __out = { claimed, proj: __proj(S) };
    `);
        strict_1.default.equal(htmlP2.claimed, true);
        assertIdentity(fsP2, htmlP2.proj);
    }
    finally {
        restoreRandom();
    }
    // Yesterday's daily keys can no longer be claimed.
    strict_1.default.equal(sim.claimQuest(day1[0]).ok, false);
});
// ── 7. Quest presentation state ─────────────────────────────────────────────
(0, node_test_1.test)('questState: after walkToC1 — main [c1], done 14 titles, chapter rows', () => {
    resetClock();
    const { sim } = freshSim();
    // freshSim leaves the home 'owned', which would auto-complete c1 at
    // unlock (P1-7) — start as a renter so c1 is genuinely active.
    sim.getState().home.type = 'rental';
    walkToC1(sim);
    const qs = sim.questState();
    strict_1.default.equal(qs.main.length, 1);
    strict_1.default.equal(qs.main[0].id, 'c1');
    strict_1.default.equal(qs.main[0].title, 'Mua nhà riêng');
    strict_1.default.equal(qs.main[0].claimable, false);
    strict_1.default.equal(qs.main[0].p, 0);
    strict_1.default.equal(qs.main[0].n, 1);
    strict_1.default.equal(qs.main[0].reward.cash, 150000);
    // Claimed: t1–t6 (6) + c2–c8 (7) = 13; c1 is still active, not done.
    strict_1.default.equal(qs.done.length, 13);
    strict_1.default.ok(qs.done.includes('Chào cô chủ trọ'));
    strict_1.default.ok(qs.done.includes('Tích lũy 5 triệu'));
    strict_1.default.equal(qs.daily.length, 3);
    strict_1.default.ok(qs.daily.every((d) => d.key.endsWith('@1')));
    strict_1.default.deepEqual(qs.contracts, []);
    const khoiDau = qs.chapters.find((c) => c.ch === 'Khởi đầu');
    strict_1.default.deepEqual([khoiDau.total, khoiDau.claimed, khoiDau.done, khoiDau.activeId], [6, 6, 0, null]);
    const anCu = qs.chapters.find((c) => c.ch === 'An cư lập nghiệp');
    strict_1.default.deepEqual([anCu.total, anCu.claimed, anCu.done, anCu.activeId], [8, 7, 0, 'c1']);
    // A done-but-unclaimed quest shows in main as claimable.
    sim.event('deposit', 'bank', 0); // no-op, keeps c1 active
    const qs2 = sim.questState();
    strict_1.default.equal(qs2.main[0].id, 'c1');
});
// ── 8. Villa-edge quest c1 (carried verbatim — user decision pending) ───────
(0, node_test_1.test)('identity: villa-edge — house+villa before c1 unlocks strands c1 on both sides', () => {
    // The strand (P1-7 comment): buyHouse + buyVilla BEFORE c1 unlocks (i.e.
    // before claiming c8). At unlock, the auto-complete only checks
    // home.type==='owned' — a villa owner does NOT auto-complete, and
    // buyHouse refuses when already owned while buyVilla fires
    // event('house','villa'), which does not match the goal key 'buy'.
    // c1 can then never complete. This is the known HTML quirk, carried
    // verbatim; the user has been asked and has NOT decided yet. Do NOT
    // "fix" it here.
    const { sim, ctx } = freshPair();
    const S = sim.getState();
    S.home.type = 'rental';
    walkToC8(sim);
    S.cash = 200000000;
    strict_1.default.equal(sim.buyHouse().ok, true);
    strict_1.default.equal(sim.buyVilla().ok, true);
    strict_1.default.equal(S.home.type, 'villa');
    strict_1.default.equal(S.qi.find((q) => q.key === 'c1'), undefined); // not unlocked yet
    sim.event('sleep', 'home', 14);
    strict_1.default.equal(sim.claimQuest('c8').ok, true);
    strict_1.default.equal(S.qi.find((q) => q.key === 'c1').state, 'active'); // stranded
    strict_1.default.equal(sim.buyHouse().ok, false);
    strict_1.default.equal(sim.buyVilla().ok, false);
    const fsP = fsProj(sim);
    try {
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + "S.home.type = 'rental';\n" + DRIVER_WALK_TO_C8 + `
      S.cash = 200000000;
      __out = {};
      __out.buyHouse = SRV.buyHouse().ok;
      __out.buyVilla = SRV.buyVilla().ok;
      __out.homeType = S.home.type;
      __out.c1Before = S.qi.find(q => q.key === 'c1');
      SRV.event('sleep', 'home', 14);
      __out.claimC8 = SRV.claimQuest('c8').ok;
      __out.c1After = S.qi.find(q => q.key === 'c1').state;
      __out.buyHouse2 = SRV.buyHouse().ok;
      __out.buyVilla2 = SRV.buyVilla().ok;
      __out.proj = __proj(S);
    `);
        strict_1.default.equal(htmlP.buyHouse, true);
        strict_1.default.equal(htmlP.buyVilla, true);
        strict_1.default.equal(htmlP.homeType, 'villa');
        strict_1.default.equal(htmlP.c1Before, undefined);
        strict_1.default.equal(htmlP.claimC8, true);
        strict_1.default.equal(htmlP.c1After, 'active');
        strict_1.default.equal(htmlP.buyHouse2, false);
        strict_1.default.equal(htmlP.buyVilla2, false);
        assertIdentity(fsP, htmlP.proj);
    }
    finally {
        restoreRandom();
    }
});
// ── 9. Entertain + exercise mates (identity) ────────────────────────────────
(0, node_test_1.test)('identity: entertain karaoke/cinema/claw match HTML (costs, mood, event, gau)', () => {
    const { sim, ctx } = freshPair();
    const S = sim.getState();
    S.stats.energy = 100;
    S.stats.mood = 50;
    S.stats.hunger = 100;
    S.stats.thirst = 100;
    // Karaoke score 0.8, no friends nearby: m = 12+round(14.4) = 26.
    const k = sim.entertain('karaoke', 0.8);
    strict_1.default.equal(k.ok, true);
    strict_1.default.equal(k.msg, 'Hát xong, tinh thần +26!');
    // Cinema: flat +20, costs 3 energy + 4 hunger.
    const c = sim.entertain('cinema', 1);
    strict_1.default.equal(c.ok, true);
    strict_1.default.equal(c.msg, 'Phim hay quá! Tinh thần +20.');
    // Claw score 0.9: win iff rnd() < 0.5 (seeded below).
    reseedBoth(4242, ctx);
    const claw = sim.entertain('claw', 0.9);
    const fsP = fsProj(sim);
    try {
        const htmlP = runHtml(ctx, `
      S.stats.energy = 100; S.stats.mood = 50; S.stats.hunger = 100; S.stats.thirst = 100;
      const k = SRV.entertain('karaoke', 0.8);
      const c = SRV.entertain('cinema', 1);
      __reseed(4242); __setNow(${T0});
      const claw = SRV.entertain('claw', 0.9);
      __out = { kMsg: k.msg, cMsg: c.msg, clawMsg: claw.msg, clawOk: claw.ok, clawWin: !!claw.win, proj: __proj(S) };
    `);
        strict_1.default.equal(htmlP.kMsg, k.msg);
        strict_1.default.equal(htmlP.cMsg, c.msg);
        strict_1.default.equal(htmlP.clawMsg, claw.msg);
        strict_1.default.equal(htmlP.clawOk, claw.ok);
        strict_1.default.equal(htmlP.clawWin, !!claw.win);
        assertIdentity(fsP, htmlP.proj);
        // Claw fires NO 'entertain' event (only karaoke/cinema do) — the
        // counter is keyed by event name only, so it reads 2 (karaoke+cinema).
        strict_1.default.equal(S.cnt['entertain'] || 0, 2);
    }
    finally {
        restoreRandom();
    }
    // Energy gate: 4 energy → karaoke refused, cinema allowed.
    const { sim: sim2 } = freshPair();
    sim2.getState().stats.energy = 4;
    strict_1.default.equal(sim2.entertain('karaoke', 0.5).msg, 'Bạn quá mệt.');
    strict_1.default.equal(sim2.entertain('cinema', 1).ok, true);
    restoreRandom();
});
(0, node_test_1.test)('identity: exercise with roster mates matches the HTML', () => {
    const { sim, ctx } = freshPair();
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
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      __reseed(4242); __setNow(${T0});
      S.stats.health = 50; S.stats.mood = 50;
      SRV.setPos(40, 24, 'city');
      WORLD.bots = [{x: 41, y: 24}, {x: 39, y: 25}];
      const ex = SRV.exerciseStart(); if (!ex.ok) throw new Error('exStart: ' + ex.msg);
      __setNow(__now() + 10000);
      const ef = SRV.exerciseFinish(ex.id, 0.8); if (!ef.ok) throw new Error('exFinish: ' + ef.msg);
      __out = __proj(S);
    `);
        // Projection only: the FS exercise message differs from the HTML one
        // (pre-existing P2 deviation — the numbers are what matter here).
        assertIdentity(fsP, htmlP);
    }
    finally {
        restoreRandom();
    }
});
// ── 10. Integration: 7 days of P5 play, both sides ──────────────────────────
(0, node_test_1.test)('identity: 7-day P5 scenario (quests + social + gossip + chat) matches HTML', () => {
    const { sim, ctx } = freshPair();
    const S = sim.getState();
    // Start as a renter so c1 stays active after the walk (an owned home
    // would auto-complete it at unlock, P1-7).
    S.home.type = 'rental';
    reseedBoth(777001, ctx);
    // Day 1: quest walk to c1, befriend b1, gift, date in the plaza, gossip, DM.
    walkToC1(sim);
    S.social.friends.push('b1');
    sim.addItem('gau', 3);
    sim.gift('b1', 'gau');
    sim.setPos(Z12_CENTRE.x, Z12_CENTRE.y, 'city');
    const fav = sim.topicFav('b1');
    sim.dateStart('b1');
    sim.dateFinish('b1', [fav, (fav + 1) % 6, (fav + 3) % 6]);
    sim.gossip();
    sim.sendChat('dm', 'chào bạn', 'b1');
    sim.chatReply('b1');
    fakeNow += 10000; // keep the FS wall clock in step with the HTML's (+10s per DM)
    // Days 2-7: one game day each, gossip + a DM to a different bot + cinema.
    const bots = ['b2', 'b3', 'b4', 'b5', 'b6', 'b7'];
    for (let d = 0; d < 6; d++) {
        sim.tick(1440);
        fakeNow += 60000; // wall clock: gossip 45s cooldown clears
        sim.gossip();
        sim.sendChat('dm', 'chào ' + bots[d], bots[d]);
        sim.chatReply(bots[d]);
        fakeNow += 10000;
        sim.entertain('cinema', 1);
    }
    const fsP = fsProj(sim);
    try {
        const htmlP = runHtml(ctx, PROJ_FN + DRIVER_PRELUDE + `
      __reseed(777001); __setNow(${T0});
      S.home.type = 'rental';
    ` + DRIVER_WALK_TO_C1 + `
      S.social.friends.push('b1');
      SRV.addItem('gau', 3);
      SRV.gift(BOTS.find(b => b.id === 'b1'), 'gau');
      __setPos(${Z12_CENTRE.x}, ${Z12_CENTRE.y});
      const fav = SRV.topicFav('b1');
      SRV.dateStart(BOTS.find(b => b.id === 'b1'));
      SRV.dateFinish(BOTS.find(b => b.id === 'b1'), [fav, (fav + 1) % 6, (fav + 3) % 6]);
      SRV.gossip();
      UI.chat.dm = 'b1';
      CHAT.send('dm', 'chào bạn');
      __setNow(__now() + 10000); __fireTimers();
      const bots = ['b2', 'b3', 'b4', 'b5', 'b6', 'b7'];
      for (let d = 0; d < 6; d++) {
        __tick(1440);
        __setNow(__now() + 60000);
        SRV.gossip();
        UI.chat.dm = bots[d];
        CHAT.send('dm', 'chào ' + bots[d]);
        __setNow(__now() + 10000); __fireTimers();
        SRV.entertain('cinema', 1);
      }
      __out = __proj(S);
    `);
        assertIdentity(fsP, htmlP);
        // Spot checks on the merged state.
        strict_1.default.equal(S.qi.find((q) => q.key === 'c1').state, 'active');
        strict_1.default.ok(S.social.rel.b1.score >= 26 + 14);
        strict_1.default.equal(S.social.friends.length, 1);
    }
    finally {
        restoreRandom();
    }
});
