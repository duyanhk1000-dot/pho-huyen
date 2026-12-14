"use strict";
// ============================================================================
// @hanoi-virtual/shared — Shift minigame pure logic (Part B fix B1, G-4.1)
// Ported verbatim from the authoritative HTML source of truth
// (~/workspace/user/files/virtual-hanoi-3034e973.html):
//   MG.waiter  L4038, MG.cashier L4068, MG.worker L4470,
//   DISHES L405, CASH_ITEMS + NOTES + NOTE_COL L436-437.
// These are pure functions (no DOM, no RNG inside except via explicit
// inputs) so the client UI and node --test share the exact same rules.
// The server (Sim.startShift/finishShift) still owns pay/XP/quest events
// and clamps every client-reported counter — the client only plays and
// reports the real result (no auto-complete path).
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.CASH_NOTE_COL = exports.CASH_NOTES = exports.CASH_ITEMS = exports.WAITER_DISHES = void 0;
exports.waiterTip = waiterTip;
exports.waiterPatience = waiterPatience;
exports.cashierPaidCandidates = cashierPaidCandidates;
exports.cashierChange = cashierChange;
exports.workerIsGood = workerIsGood;
exports.workerItemValue = workerItemValue;
exports.WAITER_DISHES = [
    { id: 'pho', n: 'Phở', e: '🍜' },
    { id: 'bun', n: 'Bún chả', e: '🍲' },
    { id: 'cuon', n: 'Bánh cuốn', e: '🥟' },
    { id: 'nem', n: 'Nem rán', e: '🍤' },
    { id: 'tra', n: 'Trà đá', e: '🍵' },
    { id: 'cf', n: 'Cà phê', e: '☕' },
    { id: 'che', n: 'Chè', e: '🍧' },
    { id: 'com', n: 'Cơm tấm', e: '🍚' },
];
/** HTML MG.waiter tip rule: remaining-patience fraction × (9000 VIP / 5000
 *  normal), rounded to the nearest 500. */
function waiterTip(patienceFrac, vip) {
    const f = Math.max(0, Math.min(1, patienceFrac));
    return Math.round((f * (vip ? 9000 : 5000)) / 500) * 500;
}
/** HTML MG.waiter patience: P.patience × 0.85 when efficiency < 0.8. */
function waiterPatience(patience, eff) {
    return patience * (eff < 0.8 ? 0.85 : 1);
}
/** HTML CASH_ITEMS (L4068): supermarket items a cashier customer buys. */
exports.CASH_ITEMS = [
    ['Nước suối', 8000],
    ['Sữa tươi', 12000],
    ['Mì tôm', 6000],
    ['Cà phê gói', 22000],
    ['Bánh quy', 18000],
    ['Rau cải', 9000],
    ['Trứng gà', 30000],
    ['Xà phòng', 25000],
    ['Dầu ăn', 45000],
    ['Nước mắm', 32000],
    ['Gạo 2kg', 38000],
];
/** HTML NOTES (L436) + NOTE_COL (L437): banknotes the cashier can give.
 *  (jobs.ts already exports NOTE_COL for the same table — this alias keeps
 *  the shift module self-contained without a barrel collision.) */
exports.CASH_NOTES = [500000, 200000, 100000, 50000, 20000, 10000, 5000, 2000, 1000];
exports.CASH_NOTE_COL = {
    500000: '#3aa7c9',
    200000: '#b5482f',
    100000: '#4c9a5b',
    50000: '#d9708f',
    20000: '#3f6fc4',
    10000: '#b8883a',
    5000: '#7a55a8',
    2000: '#8c8c6a',
    1000: '#9a9a9a',
};
/** HTML MG.cashier paid-note rule: notes ≥ total, restricted to ≤100k
 *  unless the shift has bigNotes (lv ≥ 4); the customer pays one of the
 *  first (bigNotes ? 3 : 2) candidates, else the next 100k multiple ≥ total.
 *  Returns the candidate list in HTML order (the client picks one at
 *  random); a single-element list means the amount is forced. */
function cashierPaidCandidates(total, bigNotes) {
    const notes = [50000, 100000, 200000, 500000].filter((x) => x >= total && (bigNotes || x <= 100000));
    if (!notes.length)
        return [Math.ceil(total / 100000) * 100000];
    return notes.slice(0, bigNotes ? 3 : 2);
}
/** Change owed for a cashier customer: paid − total. */
function cashierChange(total, paid) {
    return paid - total;
}
/** HTML MG.worker quality rule: diameter 18–22 mm passes, anything else
 *  fails. */
function workerIsGood(diameterMm) {
    return diameterMm >= 18 && diameterMm <= 22;
}
/** HTML MG.worker item generation (pure given the random draws): a good
 *  item measures 18–22 mm; a bad one 11–17 or 23–30 mm. */
function workerItemValue(good, lowDraw, highDraw) {
    if (good)
        return 18 + Math.floor(lowDraw * 5);
    return lowDraw < 0.5 ? 11 + Math.floor(highDraw * 7) : 23 + Math.floor(highDraw * 8);
}
//# sourceMappingURL=shiftGames.js.map