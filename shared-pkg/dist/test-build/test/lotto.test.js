"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Xổ số tests (2026-12-03) — the new number-picking lottery that REPLACES
// the old veso tiered lottery entirely.
//
// FS-ONLY by design: the new game deliberately diverges from the HTML, so
// there is no HTML-identity comparison here (the parity projections in
// p4–p7 do not project lotto state; p4 §13 only proves the old game is
// gone). Run: npm test (in packages/shared).
//
// Coverage: buy price 10k/number + quantity, 19h draw (10 DISTINCT
// numbers 00–99, identical across Sims for the same day), win ×5 per
// matching ticket, claim pays the winnings (never auto-paid), unclaimed
// winnings expire at the next draw, buying after 19h goes to the next
// day, validation, claim idempotency, save persistence + old-save
// migration, parole gate, and the announcement wiring (onLottoDraw once
// per day, private win/loss note via onNoteSelf, no broadcast note).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
function freshSim(name = 'Test') {
    const notes = [];
    const selfNotes = [];
    const draws = [];
    const sim = new index_js_1.Sim();
    sim.setCallbacks({
        onNote: (msg, kind) => notes.push({ msg, kind }),
        onNoteSelf: (msg, kind) => selfNotes.push({ msg, kind }),
        onLottoDraw: (day, numbers) => draws.push({ day, numbers: [...numbers] }),
    });
    sim.newState(name);
    return { sim, notes, selfNotes, draws };
}
function assertReconciles(sim) {
    const r = sim.reconcile();
    for (const k of Object.keys(r))
        strict_1.default.equal(r[k].ok, true, `reconcile ${k}: ledger ${r[k].ledger} != balance ${r[k].balance}`);
}
/** Move the clock to 18:59 of `day` (lastHr 18) without running the draw. */
function setClock(sim, day, hhmm) {
    const S = sim.getState();
    S.clock = (day - 1) * 1440 + hhmm;
    S.lastHr = Math.floor(S.clock / 60);
    S.lastDay = day;
}
/** Tick from 18:59 to 19:59 — hour 19 runs the draw. */
function tickToDraw(sim) {
    sim.tick(60);
}
(0, node_test_1.test)('lotto: buy 10k/number, quantity merges, fixed price (no demand bump)', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    strict_1.default.equal(sim.lottoBuy(42, 3).ok, true);
    strict_1.default.equal(S.cash, 500000 - 30000, '3 tickets of 42 = 30.000');
    strict_1.default.deepEqual(S.lotto.tickets, [{ n: 42, q: 3 }]);
    strict_1.default.equal(S.lotto.day, 1);
    // Same number again merges; a different number adds a row.
    strict_1.default.equal(sim.lottoBuy(42, 2).ok, true);
    strict_1.default.equal(sim.lottoBuy(7, 1).ok, true);
    strict_1.default.deepEqual(S.lotto.tickets, [{ n: 42, q: 5 }, { n: 7, q: 1 }]);
    strict_1.default.equal(S.cash, 500000 - 60000, 'fixed 10k/number — no demand bump');
    assertReconciles(sim);
});
(0, node_test_1.test)('lotto: validation — number 0–99, qty ≥ 1, enough cash', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    strict_1.default.equal(sim.lottoBuy(100, 1).ok, false);
    strict_1.default.equal(sim.lottoBuy(-1, 1).ok, false);
    strict_1.default.equal(sim.lottoBuy(42.5, 1).ok, false);
    strict_1.default.equal(sim.lottoBuy(42, 0).ok, false);
    strict_1.default.equal(sim.lottoBuy(42, -2).ok, false);
    strict_1.default.equal(sim.lottoBuy(42, 1.5).ok, false);
    // 0 and 99 are valid edges.
    strict_1.default.equal(sim.lottoBuy(0, 1).ok, true);
    strict_1.default.equal(sim.lottoBuy(99, 1).ok, true);
    strict_1.default.equal(S.cash, 500000 - 20000);
    // Not enough cash: 50 tickets = 500k, only 480k left.
    strict_1.default.equal(sim.lottoBuy(5, 50).ok, false);
    strict_1.default.equal(S.cash, 500000 - 20000, 'refused buy moves no money');
    assertReconciles(sim);
});
(0, node_test_1.test)('lotto: draw at 19h — exactly 10 DISTINCT numbers 00–99, same day across two Sims', () => {
    const a = freshSim('A');
    const b = freshSim('B');
    const numsA = index_js_1.Sim.lottoNumbersForDay(1);
    strict_1.default.equal(numsA.length, 10);
    strict_1.default.equal(new Set(numsA).size, 10, 'no repeats in a draw');
    for (const n of numsA)
        strict_1.default.ok(n >= 0 && n <= 99, 'in 00–99: ' + n);
    // Pure + deterministic: same day, same numbers, every call, every Sim.
    strict_1.default.deepEqual(index_js_1.Sim.lottoNumbersForDay(1), numsA);
    strict_1.default.deepEqual(index_js_1.Sim.lottoNumbersForDay(7), index_js_1.Sim.lottoNumbersForDay(7));
    // Days 1..30 all draw 10 distinct numbers in range.
    for (let d = 1; d <= 30; d++) {
        const ns = index_js_1.Sim.lottoNumbersForDay(d);
        strict_1.default.equal(ns.length, 10);
        strict_1.default.equal(new Set(ns).size, 10, 'day ' + d + ' has no repeats');
        strict_1.default.deepEqual(ns, [...ns].sort((x, y) => x - y), 'sorted ascending');
    }
    // Two independent Sims drawing day 1 at 19h get identical numbers.
    setClock(a.sim, 1, 1139);
    setClock(b.sim, 1, 1139);
    tickToDraw(a.sim);
    tickToDraw(b.sim);
    strict_1.default.deepEqual(a.sim.getState().lotto.numbers, numsA);
    strict_1.default.deepEqual(b.sim.getState().lotto.numbers, numsA);
    strict_1.default.deepEqual(a.draws, [{ day: 1, numbers: numsA }]);
    strict_1.default.deepEqual(b.draws, [{ day: 1, numbers: numsA }]);
});
(0, node_test_1.test)('lotto: win ×5 per matching ticket — pending, NEVER auto-paid', () => {
    const { sim, selfNotes, notes, draws } = freshSim();
    const S = sim.getState();
    const winNum = index_js_1.Sim.lottoNumbersForDay(1)[0];
    const loseNum = Array.from({ length: 100 }, (_, i) => i).find((n) => !index_js_1.Sim.lottoNumbersForDay(1).includes(n));
    strict_1.default.equal(sim.lottoBuy(winNum, 3).ok, true);
    strict_1.default.equal(sim.lottoBuy(loseNum, 2).ok, true);
    const cashAfterBuy = S.cash;
    strict_1.default.equal(cashAfterBuy, 500000 - 50000);
    setClock(sim, 1, 1139);
    tickToDraw(sim);
    strict_1.default.equal(S.lotto.drawnDay, 1);
    strict_1.default.deepEqual(S.lotto.tickets, [], 'tickets consumed by the draw');
    // 3 winning tickets × 10.000 × 5 = 150.000 pending; losing tickets pay 0.
    strict_1.default.deepEqual(S.lotto.pending, { day: 1, amount: 150000 });
    strict_1.default.deepEqual(S.lotto.lastResult, { day: 1, win: 150000 });
    strict_1.default.equal(S.cash, cashAfterBuy, 'winnings are NOT auto-paid');
    strict_1.default.equal(S.ledger.filter((e) => e.type === 'lottery_win').length, 0, 'no win ledger entry before claim');
    // Announcement wiring: the room hook fired exactly once; the player's
    // own result went out as a PRIVATE note, not a broadcast note.
    strict_1.default.deepEqual(draws, [{ day: 1, numbers: index_js_1.Sim.lottoNumbersForDay(1) }]);
    strict_1.default.equal(selfNotes.length, 1, 'one private result note');
    strict_1.default.ok(selfNotes[0].msg.includes('150.000'), 'private note carries the win');
    strict_1.default.ok(!notes.some((n) => n.msg.includes('Xổ số ngày')), 'no broadcast draw note from the Sim');
    // Second draw the same day: nothing (already drawn, hook does not refire).
    strict_1.default.deepEqual(sim.drawLotto(1), { day: 1, numbers: [], win: 0, played: 0 });
    strict_1.default.equal(draws.length, 1);
    assertReconciles(sim);
});
(0, node_test_1.test)('lotto: losing draw — no pending, private "không trúng" note', () => {
    const { sim, selfNotes } = freshSim();
    const S = sim.getState();
    const loseNum = Array.from({ length: 100 }, (_, i) => i).find((n) => !index_js_1.Sim.lottoNumbersForDay(1).includes(n));
    strict_1.default.equal(sim.lottoBuy(loseNum, 4).ok, true);
    setClock(sim, 1, 1139);
    tickToDraw(sim);
    strict_1.default.equal(S.lotto.pending, null);
    strict_1.default.deepEqual(S.lotto.lastResult, { day: 1, win: 0 });
    strict_1.default.equal(selfNotes.length, 1);
    strict_1.default.ok(selfNotes[0].msg.includes('không trúng'), 'private lose note');
    assertReconciles(sim);
});
(0, node_test_1.test)('lotto: claim pays the winnings, second claim refused, idem lotto-win:+day', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    const winNum = index_js_1.Sim.lottoNumbersForDay(1)[0];
    strict_1.default.equal(sim.lottoBuy(winNum, 2).ok, true);
    setClock(sim, 1, 1139);
    tickToDraw(sim);
    strict_1.default.deepEqual(S.lotto.pending, { day: 1, amount: 100000 });
    const cashBefore = S.cash;
    strict_1.default.equal(sim.lottoClaim().ok, true);
    strict_1.default.equal(S.cash, cashBefore + 100000, 'claim pays ×5 winnings');
    strict_1.default.equal(S.lotto.pending, null);
    const wins = S.ledger.filter((e) => e.type === 'lottery_win');
    strict_1.default.equal(wins.length, 1, 'exactly one win ledger entry');
    strict_1.default.equal(wins[0].idem, 'lotto-win:1');
    strict_1.default.equal(wins[0].gross, 100000);
    // Second claim: nothing left to claim — refused, no money moved.
    strict_1.default.equal(sim.lottoClaim().ok, false);
    strict_1.default.equal(S.cash, cashBefore + 100000);
    strict_1.default.equal(S.ledger.filter((e) => e.type === 'lottery_win').length, 1);
    assertReconciles(sim);
});
(0, node_test_1.test)('lotto: claim with nothing pending is refused', () => {
    const { sim } = freshSim();
    strict_1.default.equal(sim.lottoClaim().ok, false);
});
(0, node_test_1.test)('lotto: unclaimed winnings expire at the next day\'s draw', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    const winNum = index_js_1.Sim.lottoNumbersForDay(1)[0];
    strict_1.default.equal(sim.lottoBuy(winNum, 1).ok, true);
    setClock(sim, 1, 1139);
    tickToDraw(sim);
    strict_1.default.deepEqual(S.lotto.pending, { day: 1, amount: 50000 });
    const cashAfterWin = S.cash;
    // Day 2, 18:59 -> 19:59: the next draw expires the day-1 pending.
    setClock(sim, 2, 1139);
    tickToDraw(sim);
    strict_1.default.equal(S.lotto.drawnDay, 2);
    strict_1.default.equal(S.lotto.pending, null, 'expired at the next draw');
    strict_1.default.equal(S.cash, cashAfterWin, 'expired winnings are never paid');
    strict_1.default.equal(sim.lottoClaim().ok, false, 'nothing left to claim');
    strict_1.default.equal(S.ledger.filter((e) => e.type === 'lottery_win').length, 0);
    assertReconciles(sim);
});
(0, node_test_1.test)('lotto: buying after 19h is for the NEXT day\'s draw', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    setClock(sim, 1, 1140); // 19:00 day 1
    strict_1.default.equal(sim.lottoBuy(42, 2).ok, true);
    strict_1.default.equal(S.lotto.day, 2, 'target is day 2');
    strict_1.default.deepEqual(S.lotto.tickets, [{ n: 42, q: 2 }]);
    // The day-1 19h draw already passed for this Sim (clock is past 19h):
    // drawing day 1 now must NOT consume the day-2 tickets.
    const r1 = sim.drawLotto(1);
    strict_1.default.equal(r1.played, 0);
    strict_1.default.deepEqual(S.lotto.tickets, [{ n: 42, q: 2 }]);
    // Day-2 draw settles them.
    setClock(sim, 2, 1139);
    tickToDraw(sim);
    strict_1.default.equal(S.lotto.drawnDay, 2);
    strict_1.default.deepEqual(S.lotto.tickets, []);
    assertReconciles(sim);
});
(0, node_test_1.test)('lotto: buying before 19h targets today; status reflects target day', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    setClock(sim, 3, 600); // 10:00 day 3
    strict_1.default.equal(sim.lottoBuy(11, 1).ok, true);
    const st = sim.lottoStatus();
    strict_1.default.equal(st.day, 3);
    strict_1.default.equal(st.targetDay, 3);
    strict_1.default.deepEqual(st.tickets, [{ n: 11, q: 1 }]);
    strict_1.default.equal(st.price, index_js_1.LOTTO_PRICE);
    strict_1.default.equal(st.mult, index_js_1.LOTTO_WIN_MULT);
    strict_1.default.equal(st.drawHour, 19);
    strict_1.default.equal(st.count, 10);
    strict_1.default.equal(S.lotto.day, 3);
    // After 19h the status flips to the next day's (empty) tickets.
    setClock(sim, 3, 1140);
    strict_1.default.equal(sim.lottoStatus().targetDay, 4);
    strict_1.default.deepEqual(sim.lottoStatus().tickets, []);
});
(0, node_test_1.test)('lotto: no-ticket draw still records the day + numbers (results board)', () => {
    const { sim, draws } = freshSim();
    const S = sim.getState();
    setClock(sim, 1, 1139);
    tickToDraw(sim);
    strict_1.default.equal(S.lotto.drawnDay, 1);
    strict_1.default.deepEqual(S.lotto.numbers, index_js_1.Sim.lottoNumbersForDay(1));
    strict_1.default.equal(S.lotto.pending, null);
    strict_1.default.deepEqual(S.lotto.lastResult, { day: 1, win: 0 });
    strict_1.default.equal(draws.length, 1, 'room announcement fires even with no tickets');
});
(0, node_test_1.test)('lotto: protocol wiring — actions + query, venues are tradac + grocery', () => {
    strict_1.default.ok(index_js_1.ACTION_DEFS.lottoBuy, 'lottoBuy action wired');
    strict_1.default.ok(index_js_1.ACTION_DEFS.lottoClaim, 'lottoClaim action wired');
    strict_1.default.equal(index_js_1.ACTION_DEFS.lottoBuy.method, 'lottoBuy');
    strict_1.default.equal(index_js_1.ACTION_DEFS.lottoClaim.method, 'lottoClaim');
    strict_1.default.ok(index_js_1.QUERY_DEFS.lotto, 'lotto query wired');
    strict_1.default.equal(index_js_1.QUERY_DEFS.lotto.handler, 'lottoStatus');
    strict_1.default.equal(index_js_1.ACTION_DEFS.drawLottery, undefined, 'old drawLottery action removed');
    // Venue mapping (coordinator's call — flag for veto): quán nước =
    // the 'tradac' tea-stall shop, cửa hàng = the 'grocery' shop.
    strict_1.default.ok(index_js_1.SHOPS.tradac, 'tradac shop exists');
    strict_1.default.ok(index_js_1.SHOPS.grocery, 'grocery shop exists');
    strict_1.default.equal(index_js_1.SHOPS.tradac.name, 'Trà Đá Vỉa Hè');
    strict_1.default.equal(index_js_1.SHOPS.grocery.name, 'Tạp hóa Bà Tám');
    // Old game unreachable from any shop or market tab.
    for (const sh of Object.values(index_js_1.SHOPS))
        strict_1.default.ok(!(sh.items || []).includes('veso'), 'veso in shop ' + sh.name);
    for (const [tab, items] of Object.entries(index_js_1.MK_PROF))
        strict_1.default.ok(!items.includes('veso'), 'veso in market tab ' + tab);
});
(0, node_test_1.test)('lotto: save round-trip persists tickets, draw and pending', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    const winNum = index_js_1.Sim.lottoNumbersForDay(1)[0];
    strict_1.default.equal(sim.lottoBuy(winNum, 2).ok, true);
    setClock(sim, 1, 1139);
    tickToDraw(sim);
    strict_1.default.deepEqual(S.lotto.pending, { day: 1, amount: 100000 });
    const code = sim.serialize();
    const sim2 = new index_js_1.Sim();
    sim2.setCallbacks({});
    sim2.deserialize(code);
    const S2 = sim2.getState();
    strict_1.default.equal(S2.lotto.drawnDay, 1);
    strict_1.default.deepEqual(S2.lotto.numbers, index_js_1.Sim.lottoNumbersForDay(1));
    strict_1.default.deepEqual(S2.lotto.pending, { day: 1, amount: 100000 });
    // The loaded save can still claim.
    const cashBefore = S2.cash;
    strict_1.default.equal(sim2.lottoClaim().ok, true);
    strict_1.default.equal(S2.cash, cashBefore + 100000);
    assertReconciles(sim2);
});
(0, node_test_1.test)('lotto: old save migrates — legacy lottery state + veso tickets stripped', () => {
    const { sim } = freshSim();
    const raw = JSON.parse(sim.serialize());
    raw.ver = 2;
    delete raw.lotto;
    raw.lottery = { day: 1, bought: 10, drawn: 1 };
    (raw.inv || {}).veso = 10;
    const sim2 = new index_js_1.Sim();
    sim2.setCallbacks({});
    sim2.deserialize(JSON.stringify(raw));
    const S2 = sim2.getState();
    strict_1.default.equal(S2.lottery, undefined, 'legacy lottery field dropped');
    strict_1.default.equal(S2.inv.veso, undefined, 'legacy veso tickets dropped');
    strict_1.default.deepEqual(S2.lotto, { day: 0, tickets: [], drawnDay: 0, numbers: [], pending: null, lastResult: null });
    sim2.tick(60);
    assertReconciles(sim2);
});
(0, node_test_1.test)('lotto: ver-9 save written before the change gains lotto defaults on load', () => {
    const { sim } = freshSim();
    const raw = JSON.parse(sim.serialize());
    delete raw.lotto;
    raw.lottery = { day: 1, bought: 3, drawn: 0 };
    const sim2 = new index_js_1.Sim();
    sim2.setCallbacks({});
    sim2.deserialize(JSON.stringify(raw));
    const S2 = sim2.getState();
    strict_1.default.equal(S2.lottery, undefined);
    strict_1.default.deepEqual(S2.lotto, { day: 0, tickets: [], drawnDay: 0, numbers: [], pending: null, lastResult: null });
    strict_1.default.equal(sim2.lottoBuy(5, 1).ok, true, 'lotto works on the migrated save');
});
(0, node_test_1.test)('lotto: parole — claim refused (earning), buy allowed (spending)', () => {
    const { sim } = freshSim();
    const S = sim.getState();
    const winNum = index_js_1.Sim.lottoNumbersForDay(1)[0];
    strict_1.default.equal(sim.lottoBuy(winNum, 1).ok, true);
    setClock(sim, 1, 1139);
    tickToDraw(sim);
    strict_1.default.deepEqual(S.lotto.pending, { day: 1, amount: 50000 });
    // Fake a parole (same shape the jail code writes).
    S.parole = { untilPlaySec: (S.playSec || 0) + 1200, reason: 'test' };
    strict_1.default.equal(sim.lottoClaim().ok, false, 'claim is an earning action — blocked while paroled');
    strict_1.default.deepEqual(S.lotto.pending, { day: 1, amount: 50000 }, 'pending survives the refused claim');
    strict_1.default.equal(sim.lottoBuy(3, 1).ok, true, 'buying tickets is spending — allowed while paroled');
    assertReconciles(sim);
});
