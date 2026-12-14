"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// HUD fix (user decision 2026-12-03): the SECOND player's HUD showed the
// FIRST player's money. The room state's top-level fields mirror the
// PRIMARY sim (first joiner) via the server's syncState(), and the client
// read cash/bank/stats/zone from that shared state. The fix sends each
// client its OWN numbers directly ('hud' message, Sim.hudSnapshot).
//
// Rules under test (shared/src/simulation.ts):
//   - hudSnapshot() reflects the CALLING sim only — never another sim's
//   - cash/bank/locked/stats/skills/inv/zone/zoneName/day/hour/vehicle
//     all come from the own state + live position
//   - locked is the own total pool (anti-clone); spending burns it first
//   - zone follows the own live position (room vs city), zoneName resolves
//   - the returned skills/inv are copies (mutating them never touches live)
//   - a Sim with no state returns safe defaults, never crashes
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
    const S = sim.getState();
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
    S.home.type = 'owned';
    S.home.sublet = false; // no rent in these sims
    return sim;
}
/** Earn free (transferable) money through the ledger. */
function earnFree(sim, amt) {
    const r = sim.post({ from: 'sys', to: 'cash', gross: amt, type: 'test_earn', ref: 'test' });
    strict_1.default.ok(r.ok, 'earn posts: ' + r.msg);
}
/** Spend money through the ledger (burns locked first, anti-clone rule). */
function spend(sim, amt) {
    const r = sim.post({ from: 'cash', to: 'sys', gross: amt, type: 'shop_buy', ref: 'test' });
    strict_1.default.ok(r.ok, 'spend posts: ' + r.msg);
}
(0, node_test_1.test)('hudSnapshot: two sims report their OWN cash/bank/locked, never each other\'s', () => {
    const a = freshSim('A');
    const b = freshSim('B');
    // A earns 20k (quest-like), B spends 15k (shop-like) — the probe's shape.
    earnFree(a, 20000);
    spend(b, 15000);
    const ha = a.hudSnapshot();
    const hb = b.hudSnapshot();
    // A: 500k start + 20k earned, locked still 500k.
    strict_1.default.equal(ha.cash, 520000);
    strict_1.default.equal(ha.bank, 0);
    strict_1.default.equal(ha.locked, 500000);
    // B: 500k start - 15k spent burns locked first.
    strict_1.default.equal(hb.cash, 485000);
    strict_1.default.equal(hb.bank, 0);
    strict_1.default.equal(hb.locked, 485000);
    // The bug: B's HUD used to show A's numbers. The snapshots differ.
    strict_1.default.notEqual(ha.cash, hb.cash);
    strict_1.default.notEqual(ha.locked, hb.locked);
    // Each snapshot equals its own sim's state (not the other's).
    strict_1.default.equal(ha.cash, a.getState().cash);
    strict_1.default.equal(hb.cash, b.getState().cash);
    strict_1.default.equal(ha.locked, a.getState().locked);
    strict_1.default.equal(hb.locked, b.getState().locked);
});
(0, node_test_1.test)('hudSnapshot: stats, skills, inv and clock come from the own sim', () => {
    const a = freshSim('A');
    const b = freshSim('B');
    const sa = a.getState();
    const sb = b.getState();
    Object.assign(sa.stats, { hunger: 10, thirst: 4, energy: 20, health: 41, mood: 0, hygiene: 0, stamina: 100 });
    Object.assign(sb.stats, { hunger: 90, thirst: 85, energy: 95, health: 100, mood: 74, hygiene: 83, stamina: 100 });
    sa.skills.kheotay = { lv: 5, xp: 0 };
    sa.inv.banhmi = 2;
    const ha = a.hudSnapshot();
    const hb = b.hudSnapshot();
    strict_1.default.equal(ha.hunger, 10);
    strict_1.default.equal(ha.thirst, 4);
    strict_1.default.equal(ha.energy, 20);
    strict_1.default.equal(ha.health, 41);
    strict_1.default.equal(ha.mood, 0);
    strict_1.default.equal(hb.hunger, 90);
    strict_1.default.equal(hb.energy, 95);
    strict_1.default.equal(ha.skills.kheotay, 5);
    strict_1.default.equal(hb.skills.kheotay ?? 1, 1);
    strict_1.default.equal(ha.inv.banhmi, 2);
    strict_1.default.equal(hb.inv.banhmi, 1); // fresh sims start with 1 starter banhmi
    // Clock/day follow the own sim.
    strict_1.default.equal(ha.day, a.day());
    strict_1.default.equal(hb.day, b.day());
    strict_1.default.equal(ha.hour, Math.floor(a.hour()));
    strict_1.default.equal(ha.clock, sa.clock);
    strict_1.default.equal(hb.clock, sb.clock);
    strict_1.default.equal(ha.weather, sa.weather);
    // Vehicle/speed/biz are the own sim's too.
    strict_1.default.equal(ha.vehicle, a.vehicle() ?? '');
    strict_1.default.equal(ha.spd, a.speedMul());
    strict_1.default.equal(ha.bizOwned, 0);
    strict_1.default.equal(ha.bizName, 'Quán nhỏ'); // fresh sims carry the default shop name, unowned
});
(0, node_test_1.test)('hudSnapshot: zone follows the OWN live position (room vs city)', () => {
    const a = freshSim('A');
    const b = freshSim('B');
    a.setPos(2, 2, 'room');
    b.setPos(8.5, 31.5, 'city'); // Z20 spawn
    const ha = a.hudSnapshot();
    const hb = b.hudSnapshot();
    strict_1.default.equal(ha.zone, 'room');
    strict_1.default.equal(ha.zoneName, 'Phòng trọ');
    strict_1.default.equal(hb.zone, 'Z20');
    strict_1.default.ok(hb.zoneName.length > 0);
    strict_1.default.notEqual(ha.zone, hb.zone);
});
(0, node_test_1.test)('hudSnapshot: returned skills/inv are copies, and no-state is safe', () => {
    const a = freshSim('A');
    a.getState().inv.banhmi = 3;
    const h1 = a.hudSnapshot();
    h1.inv.banhmi = 99;
    h1.skills.kheotay = 99;
    const h2 = a.hudSnapshot();
    strict_1.default.equal(h2.inv.banhmi, 3);
    strict_1.default.equal(h2.skills.kheotay ?? 1, 1);
    // A Sim that never started still snapshots safe defaults.
    const empty = new index_js_1.Sim({ now: () => fakeNow });
    const he = empty.hudSnapshot();
    strict_1.default.equal(he.cash, 0);
    strict_1.default.equal(he.bank, 0);
    strict_1.default.equal(he.locked, 0);
    strict_1.default.equal(he.zone, 'Z20');
    strict_1.default.equal(he.hunger, 100);
    strict_1.default.deepEqual(he.inv, {});
});
