"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// MP2 harness — P2P trade between real players (plan §3.3).
//
// What is tested HEADLESSLY here (shared package, no server): the pure
// trade core (shared/src/p2ptrade.ts) — the atomic two-sim commit
// (commitP2PTrade), the session machine (TradeBook: request/accept/
// decline/offer/confirm/cancel/expire/disconnect), the offer validation
// and the tradeReq cooldown constant. Two fresh Sims + fake presence
// peers stand in for the room; the live 3-client smoke
// (packages/server/smoke-mp2.mjs) covers the room wiring (dispatcher,
// 'trade' messages, balances server-side, walk-away, disconnect).
//
// Money setup in this file always goes through the ledger (Sim.post with
// from 'sys') so reconcile() stays meaningful — never by mutating
// getState().cash directly.
//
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
    // Anti-clone (2026-12-03): a fresh sim's 500k starter cash is LOCKED,
    // so these trade-mechanics tests would refuse every cash offer. The
    // lock itself is covered in anticlone.test.ts; here the sims trade as
    // established players (all cash free) so the MP2 mechanics stay exact.
    sim.getState().locked = 0;
    return sim;
}
/** Give a sim ledger-consistent cash (startCash is 500k; top up/down via post). */
function setCash(sim, target) {
    const st = sim.getState();
    strict_1.default.ok(st, 'sim has state');
    const cur = st.cash;
    if (target > cur) {
        const r = sim.post({ from: 'sys', to: 'cash', gross: target - cur, type: 'test_topup', ref: 'test' });
        strict_1.default.ok(r.ok, 'topup posts: ' + r.msg);
    }
    else if (target < cur) {
        const r = sim.post({ from: 'cash', to: 'sys', gross: cur - target, type: 'test_drain', ref: 'test' });
        strict_1.default.ok(r.ok, 'drain posts: ' + r.msg);
    }
}
function cashOf(sim) {
    return sim.getState()?.cash ?? -1;
}
function invOf(sim, id) {
    return sim.getState()?.inv[id] ?? 0;
}
function reconcileOk(sim) {
    return Object.values(sim.reconcile()).every((r) => r.ok);
}
/** A fresh confirmed session between sessA (An) and sessB (Binh). */
function confirmedSession(offerA, offerB, id = 'tr_test') {
    return {
        id,
        a: 'sessA',
        b: 'sessB',
        aName: 'An',
        bName: 'Binh',
        aAccount: 'acc_a',
        bAccount: 'acc_b',
        offerA,
        offerB,
        confirmedA: true,
        confirmedB: true,
        status: 'confirmed',
        createdAt: fakeNow,
        lastActivityAt: fakeNow,
    };
}
function makeBook() {
    const simA = freshSim('An');
    const simB = freshSim('Binh');
    const sims = new Map([['sessA', simA], ['sessB', simB]]);
    const peers = new Map([
        ['sessA', { x: 8.5, y: 31.5, zone: 'Z20', name: 'An', accountId: 'acc_a' }],
        ['sessB', { x: 9.5, y: 31.5, zone: 'Z20', name: 'Binh', accountId: 'acc_b' }],
    ]);
    const notes = [];
    const book = new index_js_1.TradeBook();
    const ctx = () => ({
        sims,
        peers,
        notify: {
            sendTrade: (to, msg) => notes.push({ type: 'trade', to, kind: msg.kind }),
            sendNote: (to, msg, kind) => notes.push({ type: 'note', to, msg, kind }),
        },
        now: fakeNow,
    });
    return { book, sims, peers, notes, ctx };
}
/** Drive a full happy-path session through the book; returns its tradeId. */
function openSession(h) {
    const r = h.book.request(h.ctx(), 'sessA', 'sessB');
    strict_1.default.ok(r.ok, 'request ok: ' + r.msg);
    const tradeId = r.tradeId;
    strict_1.default.ok(tradeId, 'request returns a tradeId');
    const a = h.book.accept(h.ctx(), 'sessB', tradeId);
    strict_1.default.ok(a.ok, 'accept ok: ' + a.msg);
    return tradeId;
}
// ── commitP2PTrade: happy path ────────────────────────────────────────────
(0, node_test_1.test)('MP2 commit: A offers 50k + 2 rau, B offers 20k + 1 cachep — exact moves, 5% tax each side', () => {
    const simA = freshSim('An');
    const simB = freshSim('Binh');
    simA.addItem('rau', 5);
    simB.addItem('cachep', 1);
    const before = cashOf(simA) + cashOf(simB);
    strict_1.default.equal(before, 1000000);
    const session = confirmedSession({ cash: 50000, items: { rau: 2 } }, { cash: 20000, items: { cachep: 1 } });
    const res = (0, index_js_1.commitP2PTrade)(session, simA, simB);
    strict_1.default.ok(res.ok, res.msg);
    strict_1.default.equal(session.status, 'committed');
    // A: 500000 - (50000 + 2500 tax) + 20000 received = 467500.
    strict_1.default.equal(cashOf(simA), 467500);
    // B: 500000 - (20000 + 1000 tax) + 50000 received = 529000.
    strict_1.default.equal(cashOf(simB), 529000);
    // Tax sink: 2500 + 1000 = 3500 — no money created or lost.
    strict_1.default.equal(cashOf(simA) + cashOf(simB), before - 3500);
    // Inventories move exactly.
    strict_1.default.equal(invOf(simA, 'rau'), 3);
    strict_1.default.equal(invOf(simA, 'cachep'), 1);
    strict_1.default.equal(invOf(simB, 'rau'), 2);
    strict_1.default.equal(invOf(simB, 'cachep'), 0);
    // Ledgers reconcile on both sims; econ records the trade types.
    strict_1.default.ok(reconcileOk(simA), 'A ledger reconciles: ' + JSON.stringify(simA.reconcile()));
    strict_1.default.ok(reconcileOk(simB), 'B ledger reconciles: ' + JSON.stringify(simB.reconcile()));
    const econA = simA.getState()?.econ;
    const econB = simB.getState()?.econ;
    strict_1.default.equal(econA?.snk.trade_out, 52500);
    strict_1.default.equal(econA?.src.trade_in, 20000);
    strict_1.default.equal(econA?.snk.tax, 2500);
    strict_1.default.equal(econB?.snk.trade_out, 21000);
    strict_1.default.equal(econB?.src.trade_in, 50000);
    strict_1.default.equal(econB?.snk.tax, 1000);
});
(0, node_test_1.test)('MP2 commit: cash-only gift (one side empty) commits; items-only trade commits', () => {
    const simA = freshSim('An');
    const simB = freshSim('Binh');
    // A gifts 10k to B (B offers nothing).
    const gift = confirmedSession({ cash: 10000 }, { cash: 0, items: {} }, 'tr_gift');
    strict_1.default.ok((0, index_js_1.commitP2PTrade)(gift, simA, simB).ok);
    strict_1.default.equal(cashOf(simA), 500000 - 10500);
    strict_1.default.equal(cashOf(simB), 500000 + 10000);
    strict_1.default.ok(reconcileOk(simA) && reconcileOk(simB));
    // Items-only swap: 1 rau for 1 cachua, no cash either side, no tax.
    simA.addItem('rau', 1);
    simB.addItem('cachep', 1);
    const swap = confirmedSession({ cash: 0, items: { rau: 1 } }, { cash: 0, items: { cachep: 1 } }, 'tr_swap');
    strict_1.default.ok((0, index_js_1.commitP2PTrade)(swap, simA, simB).ok);
    strict_1.default.equal(invOf(simA, 'rau'), 0);
    strict_1.default.equal(invOf(simA, 'cachep'), 1);
    strict_1.default.equal(invOf(simB, 'cachep'), 0);
    strict_1.default.equal(invOf(simB, 'rau'), 1);
    strict_1.default.equal(cashOf(simA), 500000 - 10500);
    strict_1.default.equal(cashOf(simB), 500000 + 10000);
    strict_1.default.ok(reconcileOk(simA) && reconcileOk(simB));
});
// ── commitP2PTrade: refusals ──────────────────────────────────────────────
(0, node_test_1.test)('MP2 commit refusals: unknown item, negative cash, insufficient cash incl. tax, insufficient items, hot item, empty both sides', () => {
    const simA = freshSim('An');
    const simB = freshSim('Binh');
    simA.addItem('rau', 2);
    // Unknown item id (shape check).
    const unknown = confirmedSession({ cash: 0, items: { no_such_item: 1 } }, {}, 'tr_unk');
    strict_1.default.equal((0, index_js_1.commitP2PTrade)(unknown, simA, simB).ok, false);
    // Negative cash (shape check).
    const neg = confirmedSession({ cash: -1000 }, {}, 'tr_neg');
    strict_1.default.equal((0, index_js_1.commitP2PTrade)(neg, simA, simB).ok, false);
    // Insufficient cash INCLUDING tax: 500k cash cannot send 500k (needs 525k).
    const poor = confirmedSession({ cash: 500000 }, {}, 'tr_poor');
    const poorRes = (0, index_js_1.commitP2PTrade)(poor, simA, simB);
    strict_1.default.equal(poorRes.ok, false);
    strict_1.default.match(poorRes.msg, /thuế/);
    strict_1.default.equal(cashOf(simA), 500000, 'no money moved on refusal');
    // Insufficient items: A has 2 rau, offers 10.
    const few = confirmedSession({ cash: 0, items: { rau: 10 } }, {}, 'tr_few');
    strict_1.default.equal((0, index_js_1.commitP2PTrade)(few, simA, simB).ok, false);
    strict_1.default.equal(invOf(simA, 'rau'), 2);
    // Hot item: xemay_hot is banned (same ban as bot trade).
    simA.addItem('xemay_hot', 1);
    const hot = confirmedSession({ cash: 0, items: { xemay_hot: 1 } }, {}, 'tr_hot');
    const hotRes = (0, index_js_1.commitP2PTrade)(hot, simA, simB);
    strict_1.default.equal(hotRes.ok, false);
    strict_1.default.match(hotRes.msg, /nóng/);
    strict_1.default.equal(invOf(simA, 'xemay_hot'), 1);
    // Empty both sides.
    const empty = confirmedSession({ cash: 0, items: {} }, { cash: 0, items: {} }, 'tr_empty');
    strict_1.default.equal((0, index_js_1.commitP2PTrade)(empty, simA, simB).ok, false);
    // A session that was never confirmed cannot commit.
    const unconfirmed = confirmedSession({ cash: 1000 }, {}, 'tr_unconf');
    unconfirmed.status = 'offered';
    unconfirmed.confirmedA = false;
    strict_1.default.equal((0, index_js_1.commitP2PTrade)(unconfirmed, simA, simB).ok, false);
    strict_1.default.equal(cashOf(simA), 500000);
});
// ── commitP2PTrade: idempotency + rollback ────────────────────────────────
(0, node_test_1.test)('MP2 commit idempotency: committing the same tradeId twice applies once', () => {
    const simA = freshSim('An');
    const simB = freshSim('Binh');
    simA.addItem('rau', 2);
    simB.addItem('cachep', 1);
    const session = confirmedSession({ cash: 50000, items: { rau: 2 } }, { cash: 20000, items: { cachep: 1 } }, 'tr_idem');
    const first = (0, index_js_1.commitP2PTrade)(session, simA, simB);
    strict_1.default.ok(first.ok);
    const afterFirst = { a: cashOf(simA), b: cashOf(simB), rauA: invOf(simA, 'rau'), cachepB: invOf(simB, 'cachep') };
    const second = (0, index_js_1.commitP2PTrade)(session, simA, simB);
    strict_1.default.ok(second.ok, 'second commit returns the cached success');
    strict_1.default.equal(cashOf(simA), afterFirst.a);
    strict_1.default.equal(cashOf(simB), afterFirst.b);
    strict_1.default.equal(invOf(simA, 'rau'), afterFirst.rauA);
    strict_1.default.equal(invOf(simB, 'cachep'), afterFirst.cachepB);
    strict_1.default.ok(reconcileOk(simA) && reconcileOk(simB));
});
(0, node_test_1.test)('MP2 commit rollback: B loses the item between validation and apply — A restored exactly, no money created or lost', () => {
    const simA = freshSim('An');
    const simB = freshSim('Binh');
    simA.addItem('rau', 2);
    simB.addItem('cachep', 1);
    const beforeA = cashOf(simA);
    const beforeB = cashOf(simB);
    const beforeTotal = beforeA + beforeB;
    const session = confirmedSession({ cash: 50000, items: { rau: 2 } }, { cash: 0, items: { cachep: 1 } }, 'tr_rb');
    // The race: B's cachep disappears after validation, before the apply.
    const res = (0, index_js_1.commitP2PTrade)(session, simA, simB, {
        onValidated: () => {
            strict_1.default.ok(simB.takeItem('cachep', 1), 'hook removes B\'s cachep');
        },
    });
    strict_1.default.equal(res.ok, false);
    strict_1.default.equal(res.rolledBack, true, 'the commit applied steps and rolled them back');
    strict_1.default.equal(session.status, 'failed');
    // A is restored exactly (cash + items), B is untouched apart from the
    // hook's own removal (the commit itself took nothing from B).
    strict_1.default.equal(cashOf(simA), beforeA);
    strict_1.default.equal(invOf(simA, 'rau'), 2);
    strict_1.default.equal(invOf(simA, 'cachep'), 0);
    strict_1.default.equal(cashOf(simB), beforeB);
    strict_1.default.equal(invOf(simB, 'cachep'), 0);
    strict_1.default.equal(cashOf(simA) + cashOf(simB), beforeTotal, 'no money created or lost');
    strict_1.default.ok(reconcileOk(simA), 'A ledger reconciles after rollback: ' + JSON.stringify(simA.reconcile()));
    strict_1.default.ok(reconcileOk(simB), 'B ledger reconciles after rollback: ' + JSON.stringify(simB.reconcile()));
    // A retried commit on the failed session returns the cached failure
    // and moves nothing.
    const retry = (0, index_js_1.commitP2PTrade)(session, simA, simB);
    strict_1.default.equal(retry.ok, false);
    strict_1.default.equal(retry.rolledBack, false);
    strict_1.default.equal(cashOf(simA), beforeA);
});
(0, node_test_1.test)('MP2 commit rollback: B drains cash between validation and apply — A restored, B unchanged', () => {
    const simA = freshSim('An');
    const simB = freshSim('Binh');
    const beforeA = cashOf(simA);
    const beforeB = cashOf(simB);
    const session = confirmedSession({ cash: 50000 }, { cash: 20000 }, 'tr_rb2');
    const res = (0, index_js_1.commitP2PTrade)(session, simA, simB, {
        onValidated: () => setCash(simB, 1000), // B can no longer pay 20k + tax
    });
    strict_1.default.equal(res.ok, false);
    strict_1.default.equal(res.rolledBack, true);
    strict_1.default.equal(cashOf(simA), beforeA, 'A restored exactly');
    strict_1.default.equal(cashOf(simB), 1000, 'B keeps only the hook\'s drain (the commit took nothing)');
    strict_1.default.ok(reconcileOk(simA) && reconcileOk(simB));
});
// ── validateOfferSide / shape helpers ─────────────────────────────────────
(0, node_test_1.test)('MP2 validation: checkTradeSide + validateOfferSide refuse bad sides, accept good ones', () => {
    const sim = freshSim('An');
    sim.addItem('rau', 3);
    strict_1.default.equal((0, index_js_1.checkTradeSide)({ cash: -5 }).ok, false);
    strict_1.default.equal((0, index_js_1.checkTradeSide)({ items: { ghost: 1 } }).ok, false);
    strict_1.default.equal((0, index_js_1.checkTradeSide)({ cash: 100, items: { rau: -1 } }).ok, false);
    strict_1.default.equal((0, index_js_1.checkTradeSide)({ cash: 100, items: { rau: 1 } }).ok, true);
    strict_1.default.equal((0, index_js_1.checkTradeSide)(undefined).ok, true);
    strict_1.default.equal((0, index_js_1.validateOfferSide)(sim, { cash: 500000 }).ok, false, '500k needs 525k with tax');
    strict_1.default.equal((0, index_js_1.validateOfferSide)(sim, { cash: 476190 }).ok, true, '476190 + 23809 tax fits in 500k');
    strict_1.default.equal((0, index_js_1.validateOfferSide)(sim, { cash: 0, items: { rau: 3 } }).ok, true);
    strict_1.default.equal((0, index_js_1.validateOfferSide)(sim, { cash: 0, items: { rau: 4 } }).ok, false);
    strict_1.default.equal((0, index_js_1.normalizeSide)({ cash: 100.9, items: { rau: 1.9, x: 0 } }).cash, 100);
    strict_1.default.deepEqual((0, index_js_1.normalizeSide)({ cash: 100.9, items: { rau: 1.9, x: 0 } }).items, { rau: 1 });
    strict_1.default.equal((0, index_js_1.sideIsEmpty)({ cash: 0, items: {} }), true);
    strict_1.default.equal((0, index_js_1.sideIsEmpty)({ cash: 0, items: { rau: 1 } }), false);
    strict_1.default.equal((0, index_js_1.sideIsEmpty)(undefined), true);
});
// ── TradeBook: full flow ──────────────────────────────────────────────────
(0, node_test_1.test)('MP2 book: request → accept → offers → confirm A → confirm B → committed, both notified', () => {
    const h = makeBook();
    const simA = h.sims.get('sessA');
    const simB = h.sims.get('sessB');
    simA.addItem('rau', 2);
    simB.addItem('cachep', 1);
    const tradeId = openSession(h);
    // B got the request (trade message + unmissable note).
    strict_1.default.ok(h.notes.some((n) => n.type === 'trade' && n.to === 'sessB' && n.kind === 'requested'));
    strict_1.default.ok(h.notes.some((n) => n.type === 'note' && n.to === 'sessB' && /muốn giao dịch/.test(n.msg || '')));
    // Offers are stored server-side and re-broadcast to both sides.
    strict_1.default.ok(h.book.offer(h.ctx(), 'sessA', tradeId, { cash: 50000, items: { rau: 2 } }).ok);
    strict_1.default.ok(h.book.offer(h.ctx(), 'sessB', tradeId, { cash: 20000, items: { cachep: 1 } }).ok);
    const session = h.book.trades.get(tradeId);
    strict_1.default.equal(session.offerA.cash, 50000);
    strict_1.default.deepEqual(session.offerB.items, { cachep: 1 });
    strict_1.default.ok(h.notes.some((n) => n.type === 'trade' && n.to === 'sessA' && n.kind === 'offered'));
    // A confirms first — no commit yet, B sees A's confirm.
    const cA = h.book.confirm(h.ctx(), 'sessA', tradeId);
    strict_1.default.ok(cA.ok);
    strict_1.default.equal(h.book.trades.get(tradeId)?.confirmedA, true);
    strict_1.default.equal(h.book.trades.get(tradeId)?.status, 'offered');
    // B confirms — commit runs, both see 'committed' + success notes.
    const cB = h.book.confirm(h.ctx(), 'sessB', tradeId);
    strict_1.default.ok(cB.ok, cB.msg);
    strict_1.default.equal(h.book.trades.has(tradeId), false, 'terminal session is dropped');
    strict_1.default.ok(h.notes.some((n) => n.type === 'trade' && n.to === 'sessA' && n.kind === 'committed'));
    strict_1.default.ok(h.notes.some((n) => n.type === 'trade' && n.to === 'sessB' && n.kind === 'committed'));
    strict_1.default.ok(h.notes.some((n) => n.type === 'note' && n.to === 'sessA' && /thành công/.test(n.msg || '')));
    strict_1.default.ok(h.notes.some((n) => n.type === 'note' && n.to === 'sessB' && /thành công/.test(n.msg || '')));
    strict_1.default.equal(cashOf(simA), 467500);
    strict_1.default.equal(cashOf(simB), 529000);
    strict_1.default.ok(reconcileOk(simA) && reconcileOk(simB));
});
(0, node_test_1.test)('MP2 book: a changed offer after a confirm clears BOTH confirms', () => {
    const h = makeBook();
    const tradeId = openSession(h);
    h.book.offer(h.ctx(), 'sessA', tradeId, { cash: 10000 });
    h.book.offer(h.ctx(), 'sessB', tradeId, { cash: 5000 });
    strict_1.default.ok(h.book.confirm(h.ctx(), 'sessA', tradeId).ok);
    strict_1.default.equal(h.book.trades.get(tradeId)?.confirmedA, true);
    // A swaps the offer after confirming — both confirms clear.
    strict_1.default.ok(h.book.offer(h.ctx(), 'sessA', tradeId, { cash: 20000 }).ok);
    const s = h.book.trades.get(tradeId);
    strict_1.default.equal(s.confirmedA, false);
    strict_1.default.equal(s.confirmedB, false);
    strict_1.default.equal(s.offerA.cash, 20000);
    // No commit happened (balances untouched).
    strict_1.default.equal(cashOf(h.sims.get('sessA')), 500000);
});
(0, node_test_1.test)('MP2 book: decline notifies the requester; cancel works from either side', () => {
    // Decline path: fresh request, B declines.
    const h2 = makeBook();
    const r = h2.book.request(h2.ctx(), 'sessA', 'sessB');
    const id2 = r.tradeId;
    const d = h2.book.decline(h2.ctx(), 'sessB', id2);
    strict_1.default.ok(d.ok);
    strict_1.default.equal(h2.book.trades.has(id2), false);
    strict_1.default.ok(h2.notes.some((n) => n.type === 'trade' && n.to === 'sessA' && n.kind === 'declined'));
    strict_1.default.ok(h2.notes.some((n) => n.type === 'note' && n.to === 'sessA' && /từ chối/.test(n.msg || '')));
    // Cancel path: A cancels an accepted session; B is notified.
    const h = makeBook();
    const tradeId = openSession(h);
    strict_1.default.ok(h.book.cancel(h.ctx(), 'sessA', tradeId).ok);
    strict_1.default.equal(h.book.trades.has(tradeId), false);
    strict_1.default.ok(h.notes.some((n) => n.type === 'trade' && n.to === 'sessB' && n.kind === 'cancelled'));
});
// ── TradeBook: refusals ───────────────────────────────────────────────────
(0, node_test_1.test)('MP2 book refusals: self-trade, peer in another trade, out of range, room, offline peer', () => {
    const h = makeBook();
    // Self-trade.
    strict_1.default.equal(h.book.request(h.ctx(), 'sessA', 'sessA').ok, false);
    // Unknown peer.
    strict_1.default.equal(h.book.request(h.ctx(), 'sessA', 'sessGhost').ok, false);
    // Peer in another trade: open A↔B, then C→B is refused (C needs a peer
    // entry + sim; add a third player).
    h.peers.set('sessC', { x: 8.5, y: 32.5, zone: 'Z20', name: 'Cuong', accountId: 'acc_c' });
    h.sims.set('sessC', freshSim('Cuong'));
    const tradeId = openSession(h);
    strict_1.default.ok(tradeId);
    const busy = h.book.request(h.ctx(), 'sessC', 'sessB');
    strict_1.default.equal(busy.ok, false);
    strict_1.default.match(busy.msg, /đang giao dịch/);
    const busySelf = h.book.request(h.ctx(), 'sessA', 'sessC');
    strict_1.default.equal(busySelf.ok, false, 'requester already in a trade');
    // The busy check precedes the distance check, so the distance/room/
    // offline refusals below run after the A↔B session is cancelled.
    strict_1.default.ok(h.book.cancel(h.ctx(), 'sessA', tradeId).ok);
    // Out of range: move C 10 tiles away, C→A is refused for distance.
    h.peers.set('sessC', { x: 18.5, y: 31.5, zone: 'Z20', name: 'Cuong', accountId: 'acc_c' });
    const far = h.book.request(h.ctx(), 'sessC', 'sessA');
    strict_1.default.equal(far.ok, false);
    strict_1.default.match(far.msg, /4 ô/);
    strict_1.default.ok(Math.abs(18.5 - 8.5) > index_js_1.TRADE_RANGE);
    // One side in their room: no trade.
    h.peers.set('sessC', { x: 8.5, y: 31.5, zone: 'room', name: 'Cuong', accountId: 'acc_c' });
    strict_1.default.equal(h.book.request(h.ctx(), 'sessC', 'sessA').ok, false);
    // Offline peer (reconnect window): refused, not left to time out.
    h.peers.set('sessC', { x: 8.5, y: 32.5, zone: 'Z20', name: 'Cuong', accountId: 'acc_c', connected: false });
    const off = h.book.request(h.ctx(), 'sessA', 'sessC');
    strict_1.default.equal(off.ok, false);
    strict_1.default.match(off.msg, /ngoại tuyến/);
});
(0, node_test_1.test)('MP2 book: walking away mid-offer cancels the session on the next action', () => {
    const h = makeBook();
    const tradeId = openSession(h);
    // A walks 6 tiles away, then tries to offer — session cancelled, both told.
    h.peers.set('sessA', { x: 14.5, y: 31.5, zone: 'Z20', name: 'An', accountId: 'acc_a' });
    const res = h.book.offer(h.ctx(), 'sessA', tradeId, { cash: 1000 });
    strict_1.default.equal(res.ok, false);
    strict_1.default.match(res.msg, /đi xa/);
    strict_1.default.equal(h.book.trades.has(tradeId), false);
    strict_1.default.ok(h.notes.some((n) => n.type === 'trade' && n.to === 'sessB' && n.kind === 'cancelled'));
    strict_1.default.ok(h.notes.some((n) => n.type === 'note' && n.to === 'sessB' && /đi xa/.test(n.msg || '')));
    // A later action on the dead session is refused, not resurrected.
    strict_1.default.equal(h.book.confirm(h.ctx(), 'sessA', tradeId).ok, false);
});
(0, node_test_1.test)('MP2 book: offer validates holdings at offer time (unknown item, negative cash, not enough)', () => {
    const h = makeBook();
    const tradeId = openSession(h);
    strict_1.default.equal(h.book.offer(h.ctx(), 'sessA', tradeId, { items: { ghost: 1 } }).ok, false);
    strict_1.default.equal(h.book.offer(h.ctx(), 'sessA', tradeId, { cash: -100 }).ok, false);
    strict_1.default.equal(h.book.offer(h.ctx(), 'sessA', tradeId, { cash: 600000 }).ok, false);
    strict_1.default.equal(h.book.offer(h.ctx(), 'sessA', tradeId, { items: { rau: 1 } }).ok, false, 'A owns no rau');
    // A valid offer still works after the refusals.
    strict_1.default.ok(h.book.offer(h.ctx(), 'sessA', tradeId, { cash: 1000 }).ok);
    strict_1.default.equal(h.book.trades.get(tradeId)?.offerA.cash, 1000);
});
// ── TradeBook: timeout + disconnect ───────────────────────────────────────
(0, node_test_1.test)('MP2 book: 60s of no activity expires the session and notifies both sides', () => {
    const h = makeBook();
    const tradeId = openSession(h);
    fakeNow += 59000;
    h.book.expire({ ...h.ctx(), now: fakeNow });
    strict_1.default.equal(h.book.trades.has(tradeId), true, '59s idle: still alive');
    fakeNow += 2000; // 61s idle
    h.book.expire({ ...h.ctx(), now: fakeNow });
    strict_1.default.equal(h.book.trades.has(tradeId), false);
    strict_1.default.ok(h.notes.some((n) => n.type === 'trade' && n.to === 'sessA' && n.kind === 'expired'));
    strict_1.default.ok(h.notes.some((n) => n.type === 'trade' && n.to === 'sessB' && n.kind === 'expired'));
    strict_1.default.equal(index_js_1.TRADE_TIMEOUT_SEC, 60);
    // Activity resets the clock: offer at 59s, then 59s more is still fine.
    const h2 = makeBook();
    const id2 = openSession(h2);
    fakeNow += 59000;
    strict_1.default.ok(h2.book.offer({ ...h2.ctx(), now: fakeNow }, 'sessA', id2, { cash: 1000 }).ok);
    fakeNow += 59000;
    h2.book.expire({ ...h2.ctx(), now: fakeNow });
    strict_1.default.equal(h2.book.trades.has(id2), true, 'offer at 59s reset the 60s clock');
});
(0, node_test_1.test)('MP2 book: disconnect mid-trade cancels the session and notifies the other side', () => {
    const h = makeBook();
    const tradeId = openSession(h);
    h.book.offer(h.ctx(), 'sessA', tradeId, { cash: 10000 });
    // B disconnects (finalizeLeave path).
    h.book.cancelFor(h.ctx(), 'sessB');
    strict_1.default.equal(h.book.trades.has(tradeId), false);
    const note = h.notes.find((n) => n.type === 'note' && n.to === 'sessA');
    strict_1.default.ok(note, 'A is notified');
    strict_1.default.match(note?.msg || '', /rời khỏi/);
    strict_1.default.ok(h.notes.some((n) => n.type === 'trade' && n.to === 'sessA' && n.kind === 'cancelled'));
    // No money moved (nothing was escrowed; the commit never ran).
    strict_1.default.equal(cashOf(h.sims.get('sessA')), 500000);
    strict_1.default.equal(cashOf(h.sims.get('sessB')), 500000);
    // Disconnect with no active trade is a no-op.
    h.book.cancelFor(h.ctx(), 'sessB');
});
// ── Rate limit constant ───────────────────────────────────────────────────
(0, node_test_1.test)('MP2 rate limit: tradeReq cooldown is 10s per player (ActionCooldowns)', () => {
    strict_1.default.equal(index_js_1.TRADE_REQ_COOLDOWN_MS, 10000);
    strict_1.default.equal(index_js_1.TRADE_RANGE, 4);
    const cd = new index_js_1.ActionCooldowns({ tradeReq: index_js_1.TRADE_REQ_COOLDOWN_MS }, () => fakeNow);
    strict_1.default.equal(cd.ready('tradeReq'), true);
    cd.record('tradeReq');
    strict_1.default.equal(cd.ready('tradeReq'), false);
    strict_1.default.ok(cd.remainingMs('tradeReq') > 9000 && cd.remainingMs('tradeReq') <= 10000);
    fakeNow += 10000;
    strict_1.default.equal(cd.ready('tradeReq'), true);
});
