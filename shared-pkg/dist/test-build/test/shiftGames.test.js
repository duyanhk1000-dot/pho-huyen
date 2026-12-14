"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// Part B fix B1 (G-4.1): shift-minigame pure rules, ported verbatim from
// the authoritative HTML (MG.waiter L4038, MG.cashier L4068, MG.worker L4470,
// DISHES L405, CASH_ITEMS/NOTES L436-437). No locked number is changed here
// — these tests pin the port so a later edit cannot silently retune a game.
const node_test_1 = __importDefault(require("node:test"));
const strict_1 = __importDefault(require("node:assert/strict"));
const shiftGames_js_1 = require("../src/shiftGames.js");
(0, node_test_1.default)('waiter: 8 dishes, tip = patience fraction x 5000 (9000 VIP), rounded to 500', () => {
    strict_1.default.equal(shiftGames_js_1.WAITER_DISHES.length, 8);
    strict_1.default.equal((0, shiftGames_js_1.waiterTip)(1, false), 5000);
    strict_1.default.equal((0, shiftGames_js_1.waiterTip)(1, true), 9000);
    strict_1.default.equal((0, shiftGames_js_1.waiterTip)(0.5, false), 2500);
    strict_1.default.equal((0, shiftGames_js_1.waiterTip)(0.5, true), 4500);
    strict_1.default.equal((0, shiftGames_js_1.waiterTip)(0, false), 0);
    strict_1.default.equal((0, shiftGames_js_1.waiterTip)(0.33, false), 1500); // 1650 -> nearest 500 = 1500
    strict_1.default.equal((0, shiftGames_js_1.waiterTip)(2, false), 5000); // clamped
    strict_1.default.equal((0, shiftGames_js_1.waiterTip)(-1, true), 0); // clamped
});
(0, node_test_1.default)('waiter: patience x0.85 when eff < 0.8, unchanged otherwise', () => {
    strict_1.default.equal((0, shiftGames_js_1.waiterPatience)(17, 1), 17);
    strict_1.default.equal((0, shiftGames_js_1.waiterPatience)(17, 0.8), 17);
    strict_1.default.equal((0, shiftGames_js_1.waiterPatience)(17, 0.79), 14.45);
});
(0, node_test_1.default)('cashier: item + note tables verbatim, paid candidates follow bigNotes rule', () => {
    strict_1.default.equal(shiftGames_js_1.CASH_ITEMS.length, 11);
    strict_1.default.equal(shiftGames_js_1.CASH_NOTES.length, 9);
    // Small total, no big notes: only 50k/100k candidates.
    strict_1.default.deepEqual((0, shiftGames_js_1.cashierPaidCandidates)(30000, false), [50000, 100000]);
    // Small total, big notes: first 3 of 50k/100k/200k/500k.
    strict_1.default.deepEqual((0, shiftGames_js_1.cashierPaidCandidates)(30000, true), [50000, 100000, 200000]);
    // Total 120k, no big notes: no note qualifies -> next 100k multiple.
    strict_1.default.deepEqual((0, shiftGames_js_1.cashierPaidCandidates)(120000, false), [200000]);
    // Total 120k, big notes: 200k/500k.
    strict_1.default.deepEqual((0, shiftGames_js_1.cashierPaidCandidates)(120000, true), [200000, 500000]);
    strict_1.default.equal((0, shiftGames_js_1.cashierChange)(38000, 50000), 12000);
});
(0, node_test_1.default)('worker: 18-22 mm passes, outside fails; generated values stay in range', () => {
    strict_1.default.equal((0, shiftGames_js_1.workerIsGood)(18), true);
    strict_1.default.equal((0, shiftGames_js_1.workerIsGood)(22), true);
    strict_1.default.equal((0, shiftGames_js_1.workerIsGood)(17), false);
    strict_1.default.equal((0, shiftGames_js_1.workerIsGood)(23), false);
    for (const d of [0, 0.5, 0.99]) {
        const good = (0, shiftGames_js_1.workerItemValue)(true, d, d);
        strict_1.default.ok(good >= 18 && good <= 22, `good ${good}`);
        const badLow = (0, shiftGames_js_1.workerItemValue)(false, 0.2, d);
        strict_1.default.ok(badLow >= 11 && badLow <= 17, `badLow ${badLow}`);
        const badHigh = (0, shiftGames_js_1.workerItemValue)(false, 0.8, d);
        strict_1.default.ok(badHigh >= 23 && badHigh <= 30, `badHigh ${badHigh}`);
    }
});
