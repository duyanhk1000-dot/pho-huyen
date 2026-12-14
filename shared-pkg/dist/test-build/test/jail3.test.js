"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// VH jail 3-choice harness (2026-12-03) — Part A confinement + Part B
// arrest choices (jail / substitute bail / full bail) + parole.
//
// What is tested HEADLESSLY here (shared package, no browser, no server):
//   - police contact creates arrestPending (NOT jail) with server prices
//     (fine = fineFor(lvl,false), full = fine + 20*2500);
//   - choice 'jail': fine paid, jailed 20 min, teleported INTO the cell,
//     movement clamped inside the cell rect, release teleports to the
//     release spot;
//   - choice 'parole': fine paid, no jail, 20-min parole, EVERY gated
//     earning action refused server-side while walk/water/eat/buy/deposit
//     stay allowed, bailParole reduces minutes, expiry clears parole,
//     the cat's find payout is suppressed (no burst-pay after parole);
//   - choice 'full': fine + 50.000 paid, free immediately;
//   - pending + parole persist across serialize/deserialize;
//   - police re-pursuit after walking away from a waiting officer;
//   - P2P trade refused while a party is paroled (request + confirm);
//   - surrenderFine refuses while an arrest is pending;
//   - protocol: the new ACTION_DEFS entries exist.
// What is NOT testable here: the choice/jail/police panels themselves
// (client DOM) and the dispatcher's generic routing — those are covered
// by the live probe (~/workspace/your_files/vh-deviations/probe-jail3*.mjs,
// real client + real server, 390x844).
// Run: npm test (in packages/shared).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const T0 = 1700000000000;
let fakeNow = T0;
function freshSim(name = 'Test') {
    const sim = new index_js_1.Sim({ now: () => fakeNow });
    sim.newState(name);
    return sim;
}
// policeRoster() returns COPIES — move the LIVE officer via the private
// array (same cast b2.test.ts uses for say/sayT).
function livePolice(sim) {
    return sim.police;
}
/** Wanted lvl 1 + police contact → pending arrest (officer waits). */
function pendingSim() {
    const sim = freshSim();
    const S = sim.getState();
    sim.addWanted(1, 'móc túi bị phát hiện');
    sim.setPos(10, 10, 'city');
    const po = livePolice(sim)[0];
    po.x = 10.5;
    po.y = 10;
    sim.policeTick(0.1);
    strict_1.default.ok(S.arrestPending, 'police contact creates arrestPending');
    return { sim, S };
}
/** Paroled sim: pending (fine 30.000) → choice 'parole'. */
function paroledSim() {
    const { sim, S } = pendingSim();
    const r = sim.resolveArrest('parole');
    strict_1.default.equal(r.ok, true, r.msg);
    return { sim, S };
}
const PAROLE_MSG = /bảo lãnh thế thân/;
// ── Contact → pending (NOT jailed) ─────────────────────────────────────────
(0, node_test_1.test)('J3: police contact creates pending (not jail) with correct prices', () => {
    const { sim, S } = pendingSim();
    strict_1.default.equal(S.jail, null, 'contact does not jail');
    strict_1.default.equal(S.arrestPending.fine, 30000, 'fine = fineFor(1,false) = max(30k, 5% of 500k)');
    strict_1.default.equal(S.arrestPending.minutes, index_js_1.CFG.jailMinutes);
    strict_1.default.equal(S.arrestPending.lvl, 1);
    strict_1.default.equal(S.wanted.lvl, 1, 'wanted NOT cleared while pending');
    const st = sim.statusSnapshot();
    strict_1.default.ok(st.arrestPending, 'statusSnapshot carries the pending arrest');
    strict_1.default.equal(st.arrestPending.fine, 30000);
    strict_1.default.equal(st.arrestPending.parolePrice, 30000);
    strict_1.default.equal(st.arrestPending.fullPrice, 30000 + 20 * index_js_1.CFG.bailPerMin);
    strict_1.default.equal(st.arrestPending.canAffordParole, true);
    strict_1.default.equal(st.arrestPending.canAffordFull, true);
    strict_1.default.equal(st.parole, null);
    const po = livePolice(sim)[0];
    strict_1.default.equal(po.st, 'arrest', 'officer waits in arrest state');
});
(0, node_test_1.test)('J3: resolveArrest with no pending refuses; invalid choice refuses', () => {
    const sim = freshSim();
    strict_1.default.equal(sim.resolveArrest('jail').ok, false);
    strict_1.default.match(sim.resolveArrest('jail').msg, /lệnh bắt/);
    const { sim: sim2 } = pendingSim();
    strict_1.default.equal(sim2.resolveArrest('bogus').ok, false);
    strict_1.default.match(sim2.resolveArrest('bogus').msg, /không hợp lệ/);
    strict_1.default.ok(sim2.getState().arrestPending, 'invalid choice leaves pending in place');
});
(0, node_test_1.test)('J3: surrenderFine refuses while an arrest is pending', () => {
    const { sim } = pendingSim();
    const r = sim.surrenderFine();
    strict_1.default.equal(r.ok, false);
    strict_1.default.match(r.msg, /chọn/);
});
// ── Choice 1: jail ─────────────────────────────────────────────────────────
(0, node_test_1.test)('J3: choice jail — fine paid, jailed 20 min, teleported into the cell', () => {
    const { sim, S } = pendingSim();
    const cashBefore = S.cash;
    const r = sim.resolveArrest('jail');
    strict_1.default.equal(r.ok, true, r.msg);
    strict_1.default.equal(S.cash, cashBefore - 30000, 'fine paid');
    strict_1.default.ok(S.jail, 'jailed');
    strict_1.default.equal(S.jail.untilPlaySec, (S.playSec || 0) + 20 * 60);
    strict_1.default.equal(S.jail.fine, 30000);
    strict_1.default.equal(S.arrestPending, null, 'pending cleared');
    strict_1.default.equal(S.wanted.lvl, 0, 'wanted cleared');
    strict_1.default.equal(sim.getPos().x, 76.5, 'teleported to jailSpot x');
    strict_1.default.equal(sim.getPos().y, 30.5, 'teleported to jailSpot y');
    strict_1.default.equal(sim.statusSnapshot().jail, true);
});
(0, node_test_1.test)('J3: jailed movement is clamped inside the cell rect', () => {
    const { sim } = pendingSim();
    sim.resolveArrest('jail');
    // Small steps (dt 0.1): a full 3-tile step would jump the map edge and
    // be refused whole by canStand, so inch toward each wall instead.
    // +x (ix=1,iy=1 → ground +x), then -x, then -y, then +y.
    for (let i = 0; i < 40; i++)
        sim.movePlayer(0.1, 1, 1, false);
    const eastX = sim.getPos().x;
    strict_1.default.ok(eastX > 77 && eastX <= 79, 'east wall holds inside the cell (map edge at 77.74, clamp at 79): ' + eastX);
    strict_1.default.equal(sim.getPos().y, 30.5);
    for (let i = 0; i < 40; i++)
        sim.movePlayer(0.1, -1, -1, false);
    strict_1.default.equal(sim.getPos().x, 75, 'west wall clamps at x=75');
    for (let i = 0; i < 40; i++)
        sim.movePlayer(0.1, 1, -1, false);
    strict_1.default.equal(sim.getPos().y, 28, 'north wall clamps at y=28');
    for (let i = 0; i < 40; i++)
        sim.movePlayer(0.1, -1, 1, false);
    strict_1.default.equal(sim.getPos().y, 33, 'south wall clamps at y=33');
});
(0, node_test_1.test)('J3: release teleports to the release spot', () => {
    const { sim, S } = pendingSim();
    sim.resolveArrest('jail');
    S.playSec = S.jail.untilPlaySec;
    sim.tick(0.1);
    strict_1.default.equal(S.jail, null, 'sentence served');
    strict_1.default.equal(sim.getPos().x, 69.5, 'releaseSpot x');
    strict_1.default.equal(sim.getPos().y, 31.5, 'releaseSpot y');
});
(0, node_test_1.test)('J3: a jailed save loads inside the cell', () => {
    const { sim } = pendingSim();
    sim.resolveArrest('jail');
    const code = sim.serialize();
    const sim2 = new index_js_1.Sim({ now: () => fakeNow });
    sim2.deserialize(code);
    strict_1.default.equal(sim2.getPos().x, 76.5);
    strict_1.default.equal(sim2.getPos().y, 30.5);
    strict_1.default.ok(sim2.getState().jail, 'still jailed after load');
});
// ── Choice 2: parole ───────────────────────────────────────────────────────
(0, node_test_1.test)('J3: choice parole — fine paid, no jail, 20-min parole', () => {
    const { sim, S } = pendingSim();
    const cashBefore = S.cash;
    const r = sim.resolveArrest('parole');
    strict_1.default.equal(r.ok, true, r.msg);
    strict_1.default.equal(S.cash, cashBefore - 30000, 'parole price = the arrest fine');
    strict_1.default.equal(S.jail, null, 'no jail');
    strict_1.default.equal(S.arrestPending, null);
    strict_1.default.equal(S.wanted.lvl, 0);
    strict_1.default.ok(S.parole, 'paroled');
    strict_1.default.equal(S.parole.untilPlaySec, (S.playSec || 0) + 20 * 60);
    strict_1.default.equal(sim.paroleLeft(), 20 * 60 * 1000);
    strict_1.default.equal(sim.isParoled(), true);
    const st = sim.statusSnapshot();
    strict_1.default.ok(st.parole, 'statusSnapshot carries parole');
    strict_1.default.equal(st.parole.leftMs, 20 * 60 * 1000);
});
(0, node_test_1.test)('J3: parole refuses every gated earning action server-side', () => {
    const { sim, S } = paroledSim();
    // Item setup so the refusals are the parole gate, not a missing item.
    S.inv.banhmi = 3;
    S.inv.rau = 5;
    strict_1.default.match(sim.sellNPC('banhmi', 1, 0.7).msg, PAROLE_MSG);
    strict_1.default.match(sim.sellToShop('grocery', 'banhmi', 1).msg, PAROLE_MSG);
    strict_1.default.match(sim.sellStolen().msg, PAROLE_MSG);
    strict_1.default.match(sim.startShift('waiter').msg, PAROLE_MSG);
    strict_1.default.match(sim.finishShift('none', {}).msg, PAROLE_MSG);
    strict_1.default.match(sim.deliver().msg, PAROLE_MSG);
    strict_1.default.match(sim.startCast().msg, PAROLE_MSG);
    strict_1.default.match(sim.harvest(0).msg, PAROLE_MSG);
    strict_1.default.match(sim.claimQuest('nope').msg, PAROLE_MSG);
    strict_1.default.match(sim.mkList('rau', 1000, 1).msg, PAROLE_MSG);
    strict_1.default.match(sim.mkListAsset('nope', 20000).msg, PAROLE_MSG);
    strict_1.default.match(sim.swapAccept('nope').msg, PAROLE_MSG);
    strict_1.default.match(sim.tradeCommit({ id: 'b1', name: 'Bot', inv: {} }, {}, {}).msg, PAROLE_MSG);
    strict_1.default.match(sim.pickpocket('ped1').msg, PAROLE_MSG);
    strict_1.default.match(sim.fight('Bot', true).msg, PAROLE_MSG);
    strict_1.default.match(sim.stealVehicle(true).msg, PAROLE_MSG);
    strict_1.default.match(sim.stealPet('Mèo').msg, PAROLE_MSG);
    strict_1.default.match(sim.catchThief().msg, PAROLE_MSG);
    strict_1.default.match(sim.bizWithdraw().msg, PAROLE_MSG);
    strict_1.default.match(sim.ugcSubmit('abc', '.'.repeat(256)).msg, PAROLE_MSG);
    // Haggle: SELL refused, BUY allowed.
    const sell = sim.hagStart('sell', 'banhmi', 1);
    strict_1.default.ok(sell.ok, 'sell haggle starts: ' + sell.msg);
    strict_1.default.match(sim.hagOffer(sell.sid, 0.5).msg, PAROLE_MSG);
    const buy = sim.hagStart('buy', 'banhmi', 1);
    strict_1.default.ok(buy.ok, 'buy haggle starts: ' + buy.msg);
    const bought = sim.hagOffer(buy.sid, 1.6);
    strict_1.default.equal(bought.ok, true, 'haggle-BUY stays allowed while paroled: ' + bought.msg);
});
(0, node_test_1.test)('J3: parole still allows walk / water / eat / buy / deposit', () => {
    const { sim, S } = paroledSim();
    // Walk.
    sim.setPos(10, 10, 'city');
    const moved = sim.movePlayer(1, 1, 1, false);
    strict_1.default.equal(moved.moving, true, 'walking is allowed');
    // Water a planted plot (allowed: non-earning).
    const c = (0, index_js_1.farmPlotCentre)(0);
    sim.setPos(c.x, c.y, 'city');
    S.farm.plots[0] = { crop: 'raucai', prog: 0.5, water: 0 };
    S.farm.water = 5;
    strict_1.default.equal(sim.water(0).ok, true, 'watering is allowed');
    // Eat.
    S.inv.banhmi = 1;
    strict_1.default.equal(sim.useItem('banhmi').ok, true, 'eating is allowed');
    // Buy.
    strict_1.default.equal(sim.buy('grocery', 'banhmi', 1).ok, true, 'buying is allowed');
    // Bank deposit.
    strict_1.default.equal(sim.deposit(1000).ok, true, 'bank deposit is allowed');
});
(0, node_test_1.test)('J3: bailParole reduces minutes; buying them all out frees the player', () => {
    const { sim, S } = paroledSim();
    const cashBefore = S.cash;
    const r = sim.bailParole(5);
    strict_1.default.equal(r.ok, true, r.msg);
    strict_1.default.equal(S.cash, cashBefore - 5 * index_js_1.CFG.bailPerMin, '5 min × 2.500');
    strict_1.default.equal(S.parole.untilPlaySec, (S.playSec || 0) + 15 * 60);
    strict_1.default.equal(sim.paroleLeft(), 15 * 60 * 1000);
    const r2 = sim.bailParole(15);
    strict_1.default.equal(r2.ok, true, r2.msg);
    strict_1.default.equal(S.parole, null, 'parole cleared at 0 minutes');
    strict_1.default.equal(sim.isParoled(), false);
    strict_1.default.equal(sim.bailParole(1).ok, false, 'bailParole refuses with no parole');
});
(0, node_test_1.test)('J3: parole expires on play-time', () => {
    const { sim, S } = paroledSim();
    S.playSec = S.parole.untilPlaySec;
    sim.tick(0.1);
    strict_1.default.equal(S.parole, null, 'expiry clears parole');
    strict_1.default.equal(sim.isParoled(), false);
    // Gated actions work again after expiry.
    S.inv.banhmi = 1;
    strict_1.default.equal(sim.sellNPC('banhmi', 1, 0.7).ok, true, 'selling works after parole ends');
});
(0, node_test_1.test)('J3: cat find payout is suppressed while paroled (no burst-pay after)', () => {
    const { sim, S } = paroledSim();
    S.petAff.meo1 = { owned: true, mode: 'follow', species: 'cat', v: 50, hunger: 100, findT: 29 };
    const cashBefore = S.cash;
    sim.tick(30); // 30 game-min: findT would cross 30 twice over
    strict_1.default.equal(S.petAff.meo1.findT, 0, 'findT resets without paying');
    strict_1.default.equal(S.cash, cashBefore, 'no find payout while paroled');
    // After parole ends, the next find pays normally (no accumulated burst).
    S.parole = null;
    S.petAff.meo1.findT = 29;
    sim.tick(30);
    strict_1.default.ok(S.cash > cashBefore, 'find pays again after parole ends');
    strict_1.default.ok(S.cash - cashBefore <= 2000, 'at most one find payout, no burst');
});
(0, node_test_1.test)('J3: parole refuses unaffordable choices; jail choice still works when broke', () => {
    const sim = freshSim();
    const S = sim.getState();
    // Drain to 10.000 (fine is 30.000 at contact).
    const drain = sim.post({ from: 'cash', to: 'sys', gross: S.cash - 10000, type: 'test_drain', ref: 'test' });
    strict_1.default.ok(drain.ok);
    sim.addWanted(1, 'test');
    sim.setPos(10, 10, 'city');
    const po = livePolice(sim)[0];
    po.x = 10.5;
    po.y = 10;
    sim.policeTick(0.1);
    strict_1.default.equal(S.arrestPending.fine, 30000);
    const st = sim.statusSnapshot();
    strict_1.default.equal(st.arrestPending.canAffordParole, false);
    strict_1.default.equal(st.arrestPending.canAffordFull, false);
    strict_1.default.match(sim.resolveArrest('parole').msg, /Không đủ tiền/);
    strict_1.default.match(sim.resolveArrest('full').msg, /Không đủ tiền/);
    strict_1.default.ok(S.arrestPending, 'failed choices leave pending in place');
    const r = sim.resolveArrest('jail');
    strict_1.default.equal(r.ok, true, 'jail choice pays what the player has: ' + r.msg);
    strict_1.default.equal(S.cash, 0, 'broke player pays min(fine, cash+bank)');
    strict_1.default.ok(S.jail);
});
// ── Choice 3: full bail ────────────────────────────────────────────────────
(0, node_test_1.test)('J3: choice full — fine + 50.000 paid, free immediately', () => {
    const { sim, S } = pendingSim();
    const cashBefore = S.cash;
    const r = sim.resolveArrest('full');
    strict_1.default.equal(r.ok, true, r.msg);
    strict_1.default.equal(S.cash, cashBefore - 30000 - 20 * index_js_1.CFG.bailPerMin, 'fine + 20 min × 2.500');
    strict_1.default.equal(S.jail, null);
    strict_1.default.equal(S.parole, null);
    strict_1.default.equal(S.arrestPending, null);
    strict_1.default.equal(S.wanted.lvl, 0);
    strict_1.default.equal(sim.isParoled(), false);
});
// ── Persistence ────────────────────────────────────────────────────────────
(0, node_test_1.test)('J3: pending + parole persist across serialize/deserialize', () => {
    const { sim, S } = pendingSim();
    const code1 = sim.serialize();
    const sim2 = new index_js_1.Sim({ now: () => fakeNow });
    sim2.deserialize(code1);
    strict_1.default.deepEqual(sim2.getState().arrestPending, S.arrestPending);
    const { sim: sim3, S: S3 } = paroledSim();
    const code2 = sim3.serialize();
    const sim4 = new index_js_1.Sim({ now: () => fakeNow });
    sim4.deserialize(code2);
    strict_1.default.deepEqual(sim4.getState().parole, S3.parole);
    strict_1.default.equal(sim4.isParoled(), true);
    strict_1.default.match(sim4.sellNPC('banhmi', 1, 0.7).msg, PAROLE_MSG, 'gate survives reload');
});
// ── Police re-pursuit ──────────────────────────────────────────────────────
(0, node_test_1.test)('J3: walking away from a waiting officer re-pursues; next contact waits again', () => {
    const { sim, S } = pendingSim();
    const po = livePolice(sim)[0];
    strict_1.default.equal(po.st, 'arrest');
    const pending = S.arrestPending;
    sim.setPos(50, 10, 'city'); // walk away (d > 3)
    sim.policeTick(0.1);
    strict_1.default.equal(po.st, 'pursue', 'officer re-pursues');
    strict_1.default.equal(S.arrestPending, pending, 'pending survives the walk-away');
    strict_1.default.equal(S.wanted.lvl, 1, 'wanted NOT cleared while pending');
    // Walk back into contact: waits again on the SAME pending record.
    const po2 = livePolice(sim)[0];
    sim.setPos(po2.x + 0.5, po2.y, 'city');
    sim.policeTick(0.1);
    strict_1.default.equal(po2.st, 'arrest', 'officer waits again on contact');
    strict_1.default.equal(S.arrestPending, pending, 'same pending record, no double fine');
    strict_1.default.equal(S.jail, null, 'still not jailed');
});
// ── P2P trade vs parole ────────────────────────────────────────────────────
function makeBook() {
    const simA = freshSim('An');
    const simB = freshSim('Binh');
    const sims = new Map([['sessA', simA], ['sessB', simB]]);
    const peers = new Map([
        ['sessA', { x: 8.5, y: 31.5, zone: 'Z20', name: 'An', accountId: 'acc_a' }],
        ['sessB', { x: 9.5, y: 31.5, zone: 'Z20', name: 'Binh', accountId: 'acc_b' }],
    ]);
    const book = new index_js_1.TradeBook();
    const ctx = () => ({
        sims,
        peers,
        notify: { sendTrade: () => undefined, sendNote: () => undefined },
        now: fakeNow,
    });
    return { book, sims, peers, ctx };
}
function paroleSimInBook(sim) {
    const S = sim.getState();
    sim.addWanted(1, 'test');
    sim.setPos(10, 10, 'city');
    const po = livePolice(sim)[0];
    po.x = 10.5;
    po.y = 10;
    sim.policeTick(0.1);
    const r = sim.resolveArrest('parole');
    strict_1.default.ok(r.ok, r.msg);
    strict_1.default.ok(S.parole, 'parole set in book sim');
}
(0, node_test_1.test)('J3: P2P trade request refused while a party is paroled', () => {
    const h = makeBook();
    paroleSimInBook(h.sims.get('sessA'));
    const r = h.book.request(h.ctx(), 'sessA', 'sessB');
    strict_1.default.equal(r.ok, false);
    strict_1.default.match(r.msg, PAROLE_MSG);
    const r2 = h.book.request(h.ctx(), 'sessB', 'sessA');
    strict_1.default.equal(r2.ok, false, 'request TO a paroled player also refused');
    strict_1.default.match(r2.msg, PAROLE_MSG);
});
(0, node_test_1.test)('J3: P2P trade confirm refused when a party is paroled after request', () => {
    const h = makeBook();
    const req = h.book.request(h.ctx(), 'sessA', 'sessB');
    strict_1.default.ok(req.ok, req.msg);
    const tradeId = req.tradeId;
    strict_1.default.ok(h.book.accept(h.ctx(), 'sessB', tradeId).ok);
    // A is paroled AFTER the request — the commit must still refuse.
    paroleSimInBook(h.sims.get('sessA'));
    strict_1.default.equal(h.book.confirm(h.ctx(), 'sessA', tradeId).ok, true, 'first confirm waits');
    const r = h.book.confirm(h.ctx(), 'sessB', tradeId);
    strict_1.default.equal(r.ok, false);
    strict_1.default.match(r.msg, PAROLE_MSG);
});
// ── Protocol ───────────────────────────────────────────────────────────────
(0, node_test_1.test)('J3: protocol entries for the two new actions exist', () => {
    strict_1.default.deepEqual(index_js_1.ACTION_DEFS.arrestChoice, { method: 'resolveArrest', args: [{ k: 'choice', t: 'string' }] });
    strict_1.default.deepEqual(index_js_1.ACTION_DEFS.bailParole, { method: 'bailParole', args: [{ k: 'm', t: 'number' }] });
    strict_1.default.equal(typeof index_js_1.Sim.prototype.resolveArrest, 'function');
    strict_1.default.equal(typeof index_js_1.Sim.prototype.bailParole, 'function');
});
