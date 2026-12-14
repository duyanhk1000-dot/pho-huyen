"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Part B fix B7 (G-4.7/G-4.8/G-4.9/G-4.10/G-4.15) — big act panels:
// business management, full estate, studio/UGC, swap, weekend fair.
// HTML refs: UI.biz L3937, UI.estate L4572, UI.studio L3911, UI.swap L4435,
// UI.event L4356; SRV.bizLease L1112, bizBuy L1122, bizStock L1136,
// bizPrice L1143, bizWithdraw L1148, bizHire L1152, bizFire L1154,
// bizUpgrade L1119, buyVilla L1218, buyGarage L1225, buyApartment L1230,
// buyBranch L1235, donate L1243, sponsor L1255, moveTier L2160,
// ugcSubmit L1410, scoreDesign L2121, swaps L2216, swapAccept L2218,
// bid L2114, contestEnter L2127, judgeContest L2134.
//
// What is unit-tested here (server rules the panels drive):
//   - panelStateSnapshot carries the B7 fields (biz/till/home/apts/
//     fameDonated/subs/assets) on a fresh state.
//   - bizLease / bizBuy / bizStock / bizPrice / bizWithdraw / bizHire /
//     bizFire / bizUpgrade round-trips + refusals, with the locked prices
//     (lease 1.25M, upgrade 15M).
//   - setSublet / bizToggleOpen — the two HTML local-mutation toggles,
//     ported as server actions (same gates, same effect).
//   - Estate: moveTier fee, buyHouse, buyVilla (requires owned; fires
//     event('house','villa') — the KNOWN c1 quirk, asserted, not fixed),
//     buyGarage / buyApartment / buyBranch / donate / sponsor.
//   - Studio: ugcSubmit validation (name, 14–235 filled cells, fee,
//     3-pending cap) + the review→approve flow + scoreDesign range.
//   - Swap: genSwaps shape + swapAccept buy/sell/swap + refusals.
//   - Event: Saturday lots + contest exist, bid needs Z12 + open hours,
//     contestEnter needs an approved design, judging pays the prize.
// Run: npm test (in packages/shared).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const T0 = 1700000000000;
function freshSim() {
    const sim = new index_js_1.Sim({ now: () => T0 });
    sim.newState('Test');
    const S = sim.getState();
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 50, health: 100, hygiene: 100, stamina: 100 });
    return sim;
}
/** Fund the sim and put the player at a POI tile (live pos, like a save). */
function fundedSim(cash) {
    const sim = freshSim();
    const S = sim.getState();
    S.cash = cash;
    return sim;
}
function setClock(sim, day, hour, minute = 0) {
    const S = sim.getState();
    S.clock = (day - 1) * 1440 + hour * 60 + minute;
}
/** A 16x16 grid with `n` filled cells (colour '3'), row-major. */
function gridWith(n) {
    return '3'.repeat(n) + '.'.repeat(256 - n);
}
/** A near-perfect design (score 90): 6 colours, mirror-symmetric, 50%
 *  fill — wins the contest outright (bots score 45–88, +0–10 on judging).
 *  Used to prove the prize path instead of hoping for a lucky rank. */
function gridBest() {
    const g = [];
    for (let y = 0; y < 16; y++)
        for (let x = 0; x < 16; x++) {
            g.push(x >= 4 && x <= 11 ? String((y % 6) + 1) : '.');
        }
    return g.join('');
}
/** Drive the private event tick (test-only access) so eventDaily runs. */
function eventTick(sim) {
    sim.eventTick();
}
/** Drive the private UGC tick (test-only access). */
function ugcTick(sim) {
    sim.ugcTick();
}
// ── panelStateSnapshot B7 fields ───────────────────────────────────────────
(0, node_test_1.test)('b7: panelStateSnapshot carries biz/till/home/apts/fame/subs/assets (fresh state)', () => {
    strict_1.default.ok(index_js_1.QUERY_DEFS.panelState, 'panelState must stay wired');
    const sim = freshSim();
    const st = sim.panelStateSnapshot();
    strict_1.default.equal(st.till, 0);
    const biz = st.biz;
    strict_1.default.equal(biz.owned, false);
    strict_1.default.equal(biz.maxStaff, 0, 'owner lv 0 hires nobody (HTML bizMaxStaff)');
    strict_1.default.deepEqual(biz.stock, {});
    strict_1.default.deepEqual(biz.log, []);
    const home = st.home;
    strict_1.default.equal(home.type, 'rental');
    strict_1.default.equal(home.tier, 0);
    strict_1.default.equal(home.sublet, false);
    strict_1.default.equal(home.garage, false);
    strict_1.default.equal(st.apts, 0);
    strict_1.default.equal(st.fameDonated, 0);
    strict_1.default.deepEqual(st.subs, []);
    strict_1.default.deepEqual(st.assets, []);
    // B6 fields still present (no regression).
    strict_1.default.deepEqual(st.pawn, []);
    strict_1.default.equal(st.branch2Owned, false);
});
(0, node_test_1.test)('b7: panelStateSnapshot reflects a leased shop + owned house', () => {
    const sim = fundedSim(5_000_000);
    const S = sim.getState();
    strict_1.default.equal(sim.bizLease('Quán Test').ok, true);
    S.till = 12345;
    S.biz.stock.tradac = 7;
    S.home.type = 'owned';
    S.home.sublet = true;
    S.apts = 1;
    S.fameDonated = 5;
    const st = sim.panelStateSnapshot();
    const biz = st.biz;
    strict_1.default.equal(biz.owned, true);
    strict_1.default.equal(biz.name, 'Quán Test');
    strict_1.default.equal(st.till, 12345);
    strict_1.default.deepEqual(biz.stock, { tradac: 7 });
    strict_1.default.equal(st.home.type, 'owned');
    strict_1.default.equal(st.home.sublet, true);
    strict_1.default.equal(st.apts, 1);
    strict_1.default.equal(st.fameDonated, 5);
});
// ── Biz ────────────────────────────────────────────────────────────────────
(0, node_test_1.test)('b7: bizLease is wired, costs exactly 1.25M, refuses when broke or owned', () => {
    strict_1.default.ok(index_js_1.ACTION_DEFS.bizLease, 'bizLease must be wired');
    strict_1.default.deepEqual(index_js_1.ACTION_DEFS.bizLease.args, [{ k: 'name', t: 'string' }]);
    const poor = freshSim();
    const r0 = poor.bizLease('Quán Test');
    strict_1.default.equal(r0.ok, false, 'fresh 500k cannot lease 1.25M: ' + r0.msg);
    strict_1.default.equal(poor.getState().biz.owned, false);
    const sim = fundedSim(2_000_000);
    const S = sim.getState();
    const r = sim.bizLease('Quán Test');
    strict_1.default.equal(r.ok, true, r.msg);
    strict_1.default.equal(S.cash, 2_000_000 - 1_250_000, 'lease is exactly 1.250.000 ₫');
    strict_1.default.equal(S.biz.owned, true);
    strict_1.default.equal(S.biz.name, 'Quán Test');
    // Default prices are the menu refs (HTML bizLease fills price = ref).
    for (const m of index_js_1.BIZ_MENU)
        strict_1.default.equal(S.biz.price[m.id], m.ref, m.id);
    strict_1.default.equal(sim.bizLease('Quán Khác').ok, false, 'second lease refused');
    strict_1.default.equal(sim.bizLease('Q').ok, false, 'name < 3 chars refused (owned check first)');
});
(0, node_test_1.test)('b7: bizBuy ×10 wholesale, bizStock from bag, bizPrice bounds, bizWithdraw', () => {
    const sim = fundedSim(2_000_000);
    const S = sim.getState();
    strict_1.default.equal(sim.bizLease('Quán Test').ok, true);
    // Wholesale: tradac cost 2.500 ×10 = 25.000.
    const cashBefore = S.cash;
    const rb = sim.bizBuy('tradac', 10);
    strict_1.default.equal(rb.ok, true, rb.msg);
    strict_1.default.equal(S.biz.stock.tradac, 10);
    strict_1.default.equal(S.cash, cashBefore - 25000);
    // Own produce cannot be bought wholesale — only stocked from the bag.
    strict_1.default.equal(sim.bizBuy('rau', 10).ok, false);
    S.inv.rau = 6;
    const rs = sim.bizStock('rau');
    strict_1.default.equal(rs.ok, true, rs.msg);
    strict_1.default.equal(S.biz.stock.rau, 6);
    strict_1.default.equal(S.inv.rau || 0, 0, 'stocked from the bag');
    strict_1.default.equal(sim.bizStock('rau').ok, false, 'nothing left in the bag');
    // Price: within [0.3×ref, 3×ref] ok, outside refused.
    const ref = index_js_1.BIZ_MENU.find((m) => m.id === 'tradac').ref;
    strict_1.default.equal(sim.bizPrice('tradac', ref).ok, true);
    strict_1.default.equal(S.biz.price.tradac, ref);
    strict_1.default.equal(sim.bizPrice('tradac', Math.floor(ref * 0.2)).ok, false, 'too cheap');
    strict_1.default.equal(sim.bizPrice('tradac', ref * 4).ok, false, 'too dear');
    // Withdraw: empty till refused; funded till pays out in full.
    strict_1.default.equal(sim.bizWithdraw().ok, false);
    S.till = 50000;
    const rw = sim.bizWithdraw();
    strict_1.default.equal(rw.ok, true, rw.msg);
    strict_1.default.equal(S.till, 0);
    strict_1.default.equal(S.cash, cashBefore - 25000 + 50000);
});
(0, node_test_1.test)('b7: bizUpgrade costs 15M once; bizHire/bizFire gated on owner level', () => {
    const sim = fundedSim(20_000_000);
    const S = sim.getState();
    strict_1.default.equal(sim.bizUpgrade().ok, false, 'no shop yet');
    strict_1.default.equal(sim.bizLease('Quán Test').ok, true);
    strict_1.default.equal(sim.bizHire(S.biz.cands[0]?.id ?? 'x').ok, false, 'owner lv 0 hires nobody');
    const ru = sim.bizUpgrade();
    strict_1.default.equal(ru.ok, true, ru.msg);
    strict_1.default.equal(S.biz.upg, true);
    strict_1.default.equal(sim.bizUpgrade().ok, false, 'already upgraded');
    // Owner lv 2 hires one: set the job level directly (jobLv reads S.jobs).
    S.jobs.owner = { lv: 2, xp: 0 };
    strict_1.default.equal(sim.bizMaxStaff(), 1, 'lv 2 = 1 staff');
    const cand = S.biz.cands[0];
    strict_1.default.ok(cand, 'candidates exist');
    const rh = sim.bizHire(cand.id);
    strict_1.default.equal(rh.ok, true, rh.msg);
    strict_1.default.equal(S.biz.staff.length, 1);
    strict_1.default.equal(S.biz.cands.find((c) => c.id === cand.id), undefined, 'hired candidate leaves the pool');
    strict_1.default.equal(sim.bizFire(0).ok, true);
    strict_1.default.equal(S.biz.staff.length, 0);
});
(0, node_test_1.test)('b7: bizToggleOpen flips the shop (HTML local mutation, ported as an action)', () => {
    strict_1.default.ok(index_js_1.ACTION_DEFS.bizToggleOpen, 'bizToggleOpen must be wired');
    strict_1.default.deepEqual(index_js_1.ACTION_DEFS.bizToggleOpen.args, []);
    const sim = freshSim();
    strict_1.default.equal(sim.bizToggleOpen().ok, false, 'no shop yet');
    const S = sim.getState();
    S.cash = 2_000_000;
    strict_1.default.equal(sim.bizLease('Quán Test').ok, true);
    strict_1.default.equal(S.biz.open, true);
    strict_1.default.equal(sim.bizToggleOpen().ok, true);
    strict_1.default.equal(S.biz.open, false);
    strict_1.default.equal(sim.bizToggleOpen().ok, true);
    strict_1.default.equal(S.biz.open, true);
});
// ── Estate ─────────────────────────────────────────────────────────────────
(0, node_test_1.test)('b7: moveTier charges 80k up, free down, refuses when owned/locked', () => {
    strict_1.default.ok(index_js_1.ACTION_DEFS.moveTier);
    const sim = fundedSim(500_000);
    const S = sim.getState();
    strict_1.default.equal(S.home.tier ?? 0, 0);
    const r = sim.moveTier(1);
    strict_1.default.equal(r.ok, true, r.msg);
    strict_1.default.equal(S.cash, 500_000 - 80_000, 'upgrade fee is exactly 80.000 ₫');
    strict_1.default.equal(S.home.tier, 1);
    strict_1.default.equal(sim.moveTier(1).ok, false, 'already there');
    const back = sim.moveTier(0);
    strict_1.default.equal(back.ok, true, back.msg);
    strict_1.default.equal(S.cash, 500_000 - 80_000, 'moving down is free');
    S.home.type = 'owned';
    strict_1.default.equal(sim.moveTier(1).ok, false, 'owners do not move tiers');
});
(0, node_test_1.test)('b7: buyHouse 30M completes c1; buyVilla 125M needs owned and fires house/villa (KNOWN QUIRK)', () => {
    // buyHouse with c1 active completes it (event key 'buy' matches).
    const sim = fundedSim(200_000_000);
    const S = sim.getState();
    S.qi.push({ id: 'c1', key: 'c1', state: 'active', p: 0 });
    const rh = sim.buyHouse();
    strict_1.default.equal(rh.ok, true, rh.msg);
    strict_1.default.equal(S.home.type, 'owned');
    strict_1.default.equal(S.cash, 200_000_000 - 30_000_000);
    strict_1.default.equal(S.qi.find((q) => q.id === 'c1').state, 'done', 'buyHouse completes c1');
    // Villa before a house is refused.
    const sim0 = fundedSim(200_000_000);
    strict_1.default.equal(sim0.buyVilla().ok, false);
    // The quirk: a house bought BEFORE c1 unlocks, then a villa bought
    // WHILE c1 is active, leaves c1 active — buyVilla fires
    // event('house','villa'), which QDEF c1 (goal key 'buy') does not
    // match, and buyHouse then refuses (already owned). HTML behaviour
    // ported verbatim; user decision on fix-or-keep still pending.
    const sim2 = fundedSim(200_000_000);
    const S2 = sim2.getState();
    S2.home.type = 'owned'; // bought early, before c1 unlocked
    S2.qi.push({ id: 'c1', key: 'c1', state: 'active', p: 0 });
    const rv = sim2.buyVilla();
    strict_1.default.equal(rv.ok, true, rv.msg);
    strict_1.default.equal(S2.home.type, 'villa');
    strict_1.default.equal(S2.cash, 200_000_000 - 125_000_000, 'villa is exactly 125.000.000 ₫');
    strict_1.default.equal(S2.qi.find((q) => q.id === 'c1').state, 'active', 'villa does NOT complete c1 (quirk)');
    strict_1.default.equal(sim2.buyHouse().ok, false, 'house cannot be bought twice to rescue c1');
    strict_1.default.equal(sim2.buyVilla().ok, false, 'already a villa');
});
(0, node_test_1.test)('b7: buyGarage 25M / buyApartment 60M ×2 / buyBranch 10M / donate / sponsor', () => {
    const sim = fundedSim(300_000_000);
    const S = sim.getState();
    strict_1.default.equal(sim.buyGarage().ok, false, 'needs a house first');
    strict_1.default.equal(sim.buyHouse().ok, true);
    const rg = sim.buyGarage();
    strict_1.default.equal(rg.ok, true, rg.msg);
    strict_1.default.equal(S.home.garage, true);
    strict_1.default.equal(S.cash, 300_000_000 - 30_000_000 - 25_000_000);
    strict_1.default.equal(sim.buyGarage().ok, false, 'already built');
    const ra1 = sim.buyApartment();
    strict_1.default.equal(ra1.ok, true, ra1.msg);
    strict_1.default.equal(S.apts, 1);
    strict_1.default.equal(sim.buyApartment().ok, true);
    strict_1.default.equal(S.apts, 2);
    strict_1.default.equal(sim.buyApartment().ok, false, 'max 2 apartments');
    const rb = sim.buyBranch();
    strict_1.default.equal(rb.ok, true, rb.msg);
    strict_1.default.equal(S.branch2.owned, true);
    strict_1.default.equal(sim.buyBranch().ok, false, 'already open');
    // Donate 500k = +5 fame, capped at +20 from money sources.
    const fameBefore = S.fame;
    const rd = sim.donate();
    strict_1.default.equal(rd.ok, true, rd.msg);
    strict_1.default.equal(S.fameDonated, 5);
    strict_1.default.equal(S.fame, fameBefore + 5);
    // Sponsor 5M/week = +10 fame.
    const rs = sim.sponsor();
    strict_1.default.equal(rs.ok, true, rs.msg);
    strict_1.default.equal(S.fameDonated, 15);
    strict_1.default.equal(S.fame, fameBefore + 15);
    strict_1.default.equal(sim.sponsor().ok, false, 'once per game week');
    // Cap: 5 more fame room, then donate is refused.
    const rd2 = sim.donate();
    strict_1.default.equal(rd2.ok, true, rd2.msg);
    strict_1.default.equal(S.fameDonated, 20);
    strict_1.default.equal(sim.donate().ok, false, 'at the +20 money-fame cap');
});
(0, node_test_1.test)('b7: setSublet toggles only for owners (HTML local mutation, ported as an action)', () => {
    strict_1.default.ok(index_js_1.ACTION_DEFS.setSublet, 'setSublet must be wired');
    strict_1.default.deepEqual(index_js_1.ACTION_DEFS.setSublet.args, []);
    const sim = freshSim();
    const S = sim.getState();
    strict_1.default.equal(sim.setSublet().ok, false, 'renters cannot sublet');
    S.cash = 40_000_000;
    strict_1.default.equal(sim.buyHouse().ok, true);
    strict_1.default.equal(S.home.sublet, false);
    strict_1.default.equal(sim.setSublet().ok, true);
    strict_1.default.equal(S.home.sublet, true);
    strict_1.default.equal(sim.setSublet().ok, true);
    strict_1.default.equal(S.home.sublet, false);
});
(0, node_test_1.test)('b7: estate TIERS (rent 10k / 54k, caps 24/30/36/60)', () => {
    strict_1.default.equal(index_js_1.TIERS.length, 4);
    strict_1.default.equal(index_js_1.TIERS[0].n, 'Phòng trọ Bà Lan');
    // Deliberate divergence (user order 2026-12-04 21:40): Bà Lan is a fixed
    // 10.000 ₫/day, NOT the HTML's CFG.rentPerDay 30.000 ₫ — the apartment
    // below keeps its 54.000 ₫ (1.8x the old 30k base).
    strict_1.default.equal(index_js_1.TIERS[0].rent(), 10000, 'Bà Lan fixed 10.000 ₫/day (user order 2026-12-04 21:40)');
    strict_1.default.equal(index_js_1.TIERS[1].rent(), 54000, 'tier 1 = 30k × 1.8, rounded to 1.000 ₫ — unchanged');
    strict_1.default.equal(index_js_1.TIERS[2].cap, 36);
    strict_1.default.equal(index_js_1.TIERS[3].cap, 60);
});
// ── Studio / UGC ───────────────────────────────────────────────────────────
(0, node_test_1.test)('b7: ugcQuote fee/refund; ugcSubmit validates name, fill 14–235, fee, 3-pending cap', () => {
    strict_1.default.ok(index_js_1.ACTION_DEFS.ugcSubmit, 'ugcSubmit must be wired');
    strict_1.default.ok(index_js_1.QUERY_DEFS.ugcQuote, 'ugcQuote must be wired');
    strict_1.default.ok(index_js_1.QUERY_DEFS.scoreDesign, 'scoreDesign must be wired');
    strict_1.default.ok(index_js_1.QUERY_DEFS.designGrid, 'designGrid must be wired');
    const sim = fundedSim(100_000);
    const S = sim.getState();
    const q = sim.ugcQuote();
    strict_1.default.equal(q.fee, 20000, 'locked ugc fee (HTML CFG.ugcFee L216)');
    strict_1.default.equal(q.refund, 0.5, 'locked refund 50% (HTML CFG.ugcRefundPct)');
    strict_1.default.equal(sim.ugcSubmit('AB', gridWith(20)).ok, false, 'name < 3');
    strict_1.default.equal(sim.ugcSubmit('X'.repeat(25), gridWith(20)).ok, false, 'name > 24');
    strict_1.default.equal(sim.ugcSubmit('Áo Test', gridWith(13)).ok, false, 'fewer than 14 cells');
    strict_1.default.equal(sim.ugcSubmit('Áo Test', gridWith(236)).ok, false, 'more than 235 cells');
    strict_1.default.equal(sim.ugcSubmit('Áo Test', 'bad').ok, false, 'grid must be 256 hex chars');
    const cashBefore = S.cash;
    const r = sim.ugcSubmit('Áo Test', gridWith(20));
    strict_1.default.equal(r.ok, true, r.msg);
    strict_1.default.equal(S.cash, cashBefore - 20000, 'fee charged');
    strict_1.default.equal(S.subs.length, 1);
    strict_1.default.equal(S.subs[0].state, 'processing');
    strict_1.default.equal(S.subs[0].name, 'Áo Test');
    // Three pending submissions cap the fourth.
    strict_1.default.equal(sim.ugcSubmit('Áo Hai', gridWith(21)).ok, true);
    strict_1.default.equal(sim.ugcSubmit('Áo Ba', gridWith(22)).ok, true);
    strict_1.default.equal(sim.ugcSubmit('Áo Bốn', gridWith(23)).ok, false, '3 pending max');
});
(0, node_test_1.test)('b7: ugc review → auto-approve after ~28s (modHold off); approved design lands in assets + licenses', () => {
    const sim = fundedSim(100_000);
    const S = sim.getState();
    strict_1.default.equal(sim.ugcSubmit('Áo Test', gridWith(20)).ok, true);
    const sub = S.subs[0];
    // Fast-forward the server clock past both thresholds (8s scan, 28s review).
    sub.t0 = T0 - 9_000;
    ugcTick(sim);
    strict_1.default.equal(sub.state, 'review', '8s scan → review');
    sub.t0 = T0 - 29_000;
    ugcTick(sim);
    strict_1.default.equal(sub.state, 'approved', '28s review → approved (no mod hold)');
    const mine = S.assets.filter((a) => a.creator === 'me');
    strict_1.default.equal(mine.length, 1, 'one own design (plus the 4 seeded bot designs)');
    strict_1.default.equal(mine[0].status, 'approved');
    strict_1.default.deepEqual(S.licenses, [mine[0].id]);
    // The approved design shows up in panelState assets for the studio/event panels.
    const st = sim.panelStateSnapshot();
    strict_1.default.equal(st.assets.length, 1);
    strict_1.default.equal(st.assets[0].name, 'Áo Test');
});
(0, node_test_1.test)('b7: scoreDesign is deterministic per grid; designGrid seeds differ', () => {
    const sim = freshSim();
    const g1 = sim.designGrid(3);
    const g2 = sim.designGrid(4);
    strict_1.default.equal(g1.length, 256);
    strict_1.default.notEqual(g1, g2);
    const s1 = sim.scoreDesign(g1);
    strict_1.default.equal(s1, sim.scoreDesign(g1), 'same grid → same score');
    strict_1.default.ok(s1 >= 0 && s1 <= 90, 'score in [0, 90]: ' + s1);
    strict_1.default.ok(sim.scoreDesign(gridWith(100)) > sim.scoreDesign(gridWith(14)), 'more fill scores higher in the mid band');
});
// ── Swap ───────────────────────────────────────────────────────────────────
(0, node_test_1.test)('b7: swaps() generates 4 offers (6 on weekends) with valid shapes', () => {
    strict_1.default.ok(index_js_1.QUERY_DEFS.swaps, 'swaps query must be wired');
    strict_1.default.ok(index_js_1.ACTION_DEFS.swapAccept, 'swapAccept must be wired');
    const sim = fundedSim(1_000_000);
    setClock(sim, 1, 10); // Monday
    const offers = sim.swaps();
    strict_1.default.equal(offers.length, 4, '4 weekday offers');
    for (const o of offers) {
        strict_1.default.ok(['buy', 'sell', 'swap'].includes(o.type), o.type);
        strict_1.default.ok(o.id && o.bot && o.item && o.q >= 1);
        strict_1.default.equal(o.done, false);
    }
    const sim2 = freshSim();
    setClock(sim2, 6, 10); // Saturday
    strict_1.default.equal(sim2.swaps().length, 6, '6 weekend offers');
});
(0, node_test_1.test)('b7: swapAccept resolves buy/sell/swap offers and refuses the bad ones', () => {
    // Hand-built offers (the generated mix is RNG) — one of each type.
    const sim = fundedSim(1_000_000);
    const S = sim.getState();
    setClock(sim, 1, 10);
    S.swaps = [
        { id: 'sw-buy', type: 'buy', item: 'rau', q: 2, price: 5000, bot: 'Bot A', done: false },
        { id: 'sw-sell', type: 'sell', item: 'cachua', q: 3, price: 9000, bot: 'Bot B', done: false },
        { id: 'sw-swap', type: 'swap', item: 'caro', q: 2, want: 'dua', wq: 1, bot: 'Bot C', done: false },
    ];
    S.swapDay = sim.day();
    // 'buy' (bot buys): refused without the item, accepted with it (taxed).
    S.inv.rau = 0;
    strict_1.default.equal(sim.swapAccept('sw-buy').ok, false, 'cannot sell what you lack');
    S.inv.rau = 2;
    const cashBefore = S.cash;
    const r1 = sim.swapAccept('sw-buy');
    strict_1.default.equal(r1.ok, true, r1.msg);
    strict_1.default.equal(S.inv.rau || 0, 0, 'takeItem drops the key at zero');
    strict_1.default.ok(S.cash > cashBefore && S.cash <= cashBefore + 5000, 'paid minus the 5% tax');
    strict_1.default.equal(sim.swapAccept('sw-buy').ok, false, 'done offer cannot be accepted twice');
    // 'sell' (bot sells): cash pays, items arrive.
    const invBefore = S.inv.cachua || 0;
    const r2 = sim.swapAccept('sw-sell');
    strict_1.default.equal(r2.ok, true, r2.msg);
    strict_1.default.equal(S.cash, cashBefore + 5000 - Math.floor(5000 * 0.05) - 9000);
    strict_1.default.equal(S.inv.cachua, invBefore + 3);
    // 'swap' (item for item): refused without the wanted item, accepted with it.
    S.inv.dua = 0;
    strict_1.default.equal(sim.swapAccept('sw-swap').ok, false, 'need the wanted item');
    S.inv.dua = 1;
    const r3 = sim.swapAccept('sw-swap');
    strict_1.default.equal(r3.ok, true, r3.msg);
    strict_1.default.equal(S.inv.dua || 0, 0);
    strict_1.default.equal(S.inv.caro, 2);
    strict_1.default.equal(sim.swapAccept('nope').ok, false, 'unknown offer refused');
});
// ── Event ──────────────────────────────────────────────────────────────────
(0, node_test_1.test)('b7: Saturday lots + contest exist; bid needs Z12 + open hours; contestEnter needs an approved design', () => {
    strict_1.default.ok(index_js_1.QUERY_DEFS.lots, 'lots query must be wired');
    strict_1.default.ok(index_js_1.QUERY_DEFS.contest, 'contest query must be wired');
    strict_1.default.ok(index_js_1.ACTION_DEFS.bid, 'bid must be wired');
    strict_1.default.ok(index_js_1.ACTION_DEFS.contestEnter, 'contestEnter must be wired');
    const sim = fundedSim(50_000_000); // RARE opening bids run to ~10M
    const S = sim.getState();
    setClock(sim, 6, 10); // Saturday 10:00 — fair open, first lot live (10:00–11:00)
    strict_1.default.equal(sim.eventOpen(), true);
    eventTick(sim); // runs eventDaily: generates today's lots + contest
    const lots = sim.lots();
    strict_1.default.equal(lots.length, 3, '3 Saturday lots (10h/14h/18h)');
    const live = lots.find((l) => !l.done && S.clock >= l.start && S.clock < l.end);
    strict_1.default.ok(live, 'the 10:00 lot is live at 10:00');
    // Bid from the wrong place is refused (must be at Z12).
    sim.live = { x: 0, y: 0, scene: 'city' };
    strict_1.default.equal(sim.bid(live.id, live.bid).ok, false, 'bid away from Z12 refused');
    // Stand at the Z12 event stage.
    const p = (0, index_js_1.poiPos)('event');
    strict_1.default.ok(p, 'event POI exists');
    sim.live = { x: p.x, y: p.y, scene: 'city' };
    const cashBefore = S.cash;
    // eventTick already let a bot open the bidding, so the minimum is the
    // +5% step over the current bid (HTML UI.event min formula).
    const minBid = live.bidder ? Math.ceil(live.bid * 1.05 / 5000) * 5000 : live.bid;
    const rb = sim.bid(live.id, minBid);
    strict_1.default.equal(rb.ok, true, rb.msg);
    strict_1.default.equal(live.bidder, 'me', 'leading bidder is me');
    strict_1.default.equal(live.bid, minBid);
    strict_1.default.equal(S.cash, cashBefore, 'money moves only when the lot settles (HTML: pay on win)');
    // A bid below the +5% step is refused.
    strict_1.default.equal(sim.bid(live.id, live.bid).ok, false, 'must beat the current bid by 5%');
    // Contest: no approved design → refused; with one → accepted (10k fee).
    strict_1.default.equal(sim.contestEnter('nope').ok, false);
    strict_1.default.equal(sim.ugcSubmit('Áo Thi', gridWith(30)).ok, true);
    const sub = S.subs[0];
    sub.t0 = T0 - 29_000;
    ugcTick(sim); // processing → review (8s)
    ugcTick(sim); // review → approved (28s)
    strict_1.default.equal(sub.state, 'approved');
    const asset = S.assets.find((a) => a.creator === 'me');
    const rc = sim.contestEnter(asset.id);
    strict_1.default.equal(rc.ok, true, rc.msg);
    strict_1.default.equal(S.cash, cashBefore - 20_000 - 10_000, 'contest fee is exactly 10.000 ₫ (after the 20.000 ₫ UGC fee)');
    strict_1.default.equal(sim.contest().mine?.asset, asset.id);
});
(0, node_test_1.test)('b7: event closed on weekdays; contest judged at 19:00 pays the prize', () => {
    const sim = fundedSim(50_000_000);
    const S = sim.getState();
    setClock(sim, 1, 10); // Monday
    strict_1.default.equal(sim.eventOpen(), false, 'no fair on Monday');
    eventTick(sim); // eventDaily runs but generates nothing on weekdays
    strict_1.default.deepEqual(sim.lots(), [], 'no lots on weekdays');
    strict_1.default.equal(sim.contest(), null, 'no contest on weekdays');
    // Saturday 19:00 judging with an entered design.
    setClock(sim, 6, 10);
    eventTick(sim);
    strict_1.default.equal(sim.ugcSubmit('Áo Thi', gridBest()).ok, true);
    const sub = S.subs[0];
    sub.t0 = T0 - 29_000;
    ugcTick(sim); // processing → review (8s)
    ugcTick(sim); // review → approved (28s)
    strict_1.default.equal(sub.state, 'approved');
    const asset = S.assets.find((a) => a.creator === 'me');
    strict_1.default.equal(sim.contestEnter(asset.id).ok, true);
    const cashBeforeJudge = S.cash;
    // Drive the event tick to 19:00 — judging happens in eventTick.
    setClock(sim, 6, 19);
    eventTick(sim);
    const c = sim.contest();
    strict_1.default.equal(c.judged, true, 'judged at 19:00');
    strict_1.default.ok(c.result, 'result exists');
    strict_1.default.equal(c.result.list.length, 6, '5 bots + me');
    const mine = c.result.list.find((x) => x.me);
    strict_1.default.ok(mine, 'my entry is ranked');
    // gridBest scores 90 (+0–10 judging jitter) vs bots 45–88: rank 1, 300k.
    strict_1.default.equal(mine.rank, 1, 'the 90-point design wins');
    strict_1.default.equal(c.result.prize, 300000);
    strict_1.default.equal(S.cash, cashBeforeJudge + 300000, 'first prize paid');
});
(0, node_test_1.test)('b7: scoreDesign of gridBest is 90 (6 colours + full symmetry + 50% fill)', () => {
    const sim = freshSim();
    strict_1.default.equal(sim.scoreDesign(gridBest()), 90);
});
