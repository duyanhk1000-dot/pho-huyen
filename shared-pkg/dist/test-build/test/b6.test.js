"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Part B fix B6 (G-4.3/G-4.4/G-4.5/G-4.6/G-4.12/G-4.16/G-4.17) — small act
// panels: gym, arcade, clinic, pawn, black market, lot2, payArrears.
// HTML refs: MG.exercise L4499, MG.karaoke/MG.claw/MG.cinema L4506-4523,
// SRV.clinicHeal L2020, UI.pawn L3745, UI.black L3788, UI.act lot2 L3496,
// SRV.payArrears L1207 / UI.homeEnter L3792.
//   - clinicHeal: the Sim method + protocol entry were BOTH missing (the
//     audit said "no trigger", but there was no server action at all).
//     50.000 ₫, health + stamina to 100, mood +4 (HTML L2020 verbatim).
//   - panelStateSnapshot: one read-only query for the four panels whose
//     data the Colyseus RoomState does not carry (pawn tickets, branch-2,
//     carried stolen goods / hot bikes, rent arrears). statusSnapshot is
//     NOT extended — a P6 test deep-equals its shape.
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
(0, node_test_1.test)('b6: clinicHeal is wired in ACTION_DEFS and heals for 50.000 ₫ (HTML L2020)', () => {
    strict_1.default.ok(index_js_1.ACTION_DEFS.clinicHeal, 'clinicHeal must be a wired action');
    strict_1.default.deepEqual(index_js_1.ACTION_DEFS.clinicHeal.args, []);
    const sim = freshSim();
    const S = sim.getState();
    S.stats.health = 40;
    S.stats.stamina = 30;
    S.stats.mood = 50;
    const cashBefore = S.cash;
    const r = sim.clinicHeal();
    strict_1.default.equal(r.ok, true, r.msg);
    strict_1.default.equal(S.cash, cashBefore - 50000, 'fee is exactly 50.000 ₫');
    strict_1.default.equal(S.stats.health, 100, 'health to 100');
    strict_1.default.equal(S.stats.stamina, 100, 'stamina to 100');
    strict_1.default.equal(S.stats.mood, 54, 'mood +4');
});
(0, node_test_1.test)('b6: clinicHeal refused when broke — no heal, no charge', () => {
    const sim = freshSim();
    const S = sim.getState();
    S.cash = 1000;
    S.stats.health = 40;
    const r = sim.clinicHeal();
    strict_1.default.equal(r.ok, false);
    strict_1.default.equal(S.stats.health, 40, 'no free heal');
    strict_1.default.equal(S.cash, 1000);
});
(0, node_test_1.test)('b6: panelState query is wired; spawn shape is empty/clear', () => {
    strict_1.default.ok(index_js_1.QUERY_DEFS.panelState, 'panelState must be a wired query');
    strict_1.default.equal(index_js_1.QUERY_DEFS.panelState.handler, 'panelStateSnapshot');
    const sim = freshSim();
    const st = sim.panelStateSnapshot();
    // B6 fields (exact) + B7 fields (biz/till/home/apts/fame/subs/assets).
    // Candidates are RNG-drawn (names/wages), so they are checked loosely.
    strict_1.default.deepEqual({ ...st, biz: { ...st.biz, cands: 'rng' } }, {
        pawn: [], branch2Owned: false, carry: null, hot: 0,
        arrears: 0, arrearsDue: 0, locked: false, till: 0,
        biz: {
            owned: false, name: 'Quán nhỏ', open: true, rep: 1, sales: 0, upg: false,
            price: {}, stock: {}, staff: [], cands: 'rng', maxStaff: 0, log: [],
        },
        home: { type: 'rental', tier: 0, sublet: false, garage: false },
        apts: 0, fameDonated: 0, subs: [], assets: [],
    });
    const cands = st.biz.cands;
    strict_1.default.equal(cands.length, 3, '3 staff candidates on a fresh state (HTML genCands)');
});
(0, node_test_1.test)('b6: panelStateSnapshot reflects pawn tickets, branch-2, arrears', () => {
    const sim = freshSim();
    const S = sim.getState();
    // Pawn a fishing rod (pawnable, 80.000 ₫ ref → 36.000 ₫ loan).
    S.inv.cancau = 1;
    const pr = sim.pawnItem('cancau');
    strict_1.default.equal(pr.ok, true, pr.msg);
    let st = sim.panelStateSnapshot();
    strict_1.default.equal(st.pawn.length, 1);
    strict_1.default.equal(st.pawn[0].item, 'cancau');
    strict_1.default.equal(st.pawn[0].loan, 36000, '45% of 80.000 ₫');
    strict_1.default.equal(st.pawn[0].fee, 3600, '10% fee');
    strict_1.default.equal(st.pawn[0].due, sim.day() + 3, '3-day redeem');
    // Branch-2: buy it, snapshot flips.
    S.cash = 20000000;
    const br = sim.buyBranch();
    strict_1.default.equal(br.ok, true, br.msg);
    st = sim.panelStateSnapshot();
    strict_1.default.equal(st.branch2Owned, true);
    // Arrears: 2 days at Bà Lan rent (10.000 ₫) + locked 20.000 ₫ fee.
    S.home.arrears = 2;
    S.home.locked = true;
    st = sim.panelStateSnapshot();
    strict_1.default.equal(st.arrears, 2);
    strict_1.default.equal(st.locked, true);
    strict_1.default.equal(st.arrearsDue, 2 * 10000 + 20000);
    // payArrears clears it and the snapshot follows.
    const pa = sim.payArrears();
    strict_1.default.equal(pa.ok, true, pa.msg);
    st = sim.panelStateSnapshot();
    strict_1.default.deepEqual({ arrears: st.arrears, arrearsDue: st.arrearsDue, locked: st.locked }, { arrears: 0, arrearsDue: 0, locked: false });
});
(0, node_test_1.test)('b6: panelStateSnapshot shows carried pet + hot bikes for the fence', () => {
    const sim = freshSim();
    const S = sim.getState();
    S.carry = { type: 'pet', name: 'Mướp', value: 95000 };
    S.hot = 1;
    S.inv.xemay_hot = 1;
    const st = sim.panelStateSnapshot();
    strict_1.default.deepEqual(st.carry, { name: 'Mướp', value: 95000 });
    strict_1.default.equal(st.hot, 1);
    const r = sim.sellStolen();
    strict_1.default.equal(r.ok, true, r.msg);
    strict_1.default.equal(sim.panelStateSnapshot().carry, null, 'pet handed over');
});
