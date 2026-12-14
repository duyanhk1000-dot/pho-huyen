"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Part B fix B11 harness — HUD + panels polish (G-3.3/G-3.4/G-3.5/G-3.6/
// G-4.11).
//
// What is tested HEADLESSLY here (shared package, no browser, no server):
//   - jailWork (NEW sim method, HTML SRV.jailWork L2012): the three
//     refusal paths + the success path (−30 s sentence, −5 energy, the
//     30 s cooldown flag) and the cooldown gate on the second call.
//   - bankSnapshot: interest preview = floor(min(bank, cap) * rate)
//     (HTML SRV.interestPreview L2016) and the last-8 cash/bank ledger
//     filter (HTML UI.bank L3750).
//   - profileSnapshot: the full dossier shape (HTML UI.profile L3564) —
//     every section present, numbers from the sim, bot friend names
//     resolved through rel()/BOTS.
//   - modStateSnapshot: the 13 cfg keys, open-reports-only /
//     review-stage-UGC-only filtering, reconcile shape.
//   - menuPause: the Sim-level flag (the tick skip itself is server-side
//     in packages/server/src/index.ts and is covered by the headless
//     probe, not here).
//   - statusSnapshot: the new wanted/jail fields the police/jail panels
//     render from.
//   - protocol: the new ACTION_DEFS / QUERY_DEFS entries exist.
// What is NOT testable here: the chat tabs, zoom, settings sheet, admin
// tabs, bank ledger rows, profile dossier rendering and the police/jail
// panels themselves (client DOM) — those are covered by the live
// headless probe (~/workspace/your_files/vh-hud-polish/probe-b11.mjs,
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
/** Jail the player the same way p3 does: wanted lvl 3 then arrest —
 *  20 game-minutes of sentence (untilPlaySec = playSec + 1200). */
function jailedSim() {
    const sim = freshSim();
    const S = sim.getState();
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
    sim.addWanted(3, 'test');
    sim.arrest();
    return { sim, S };
}
// ── jailWork (HTML SRV.jailWork L2012) ──────────────────────────────────────
(0, node_test_1.test)('B11: jailWork refuses when not jailed', () => {
    const sim = freshSim();
    const r = sim.jailWork();
    strict_1.default.equal(r.ok, false);
    strict_1.default.match(r.msg, /giam|tù|jail/i);
});
(0, node_test_1.test)('B11: jailWork success — −30 s sentence, −5 energy, sets the cooldown', () => {
    fakeNow = T0;
    const { sim, S } = jailedSim();
    strict_1.default.equal(S.jail.untilPlaySec, 1200);
    const r = sim.jailWork();
    strict_1.default.equal(r.ok, true, r.msg);
    strict_1.default.equal(S.jail.untilPlaySec, 1170); // −30 play-seconds
    strict_1.default.equal(S.stats.energy, 95); // −5
    strict_1.default.equal(S.flags.jw, T0 + 30000);
    strict_1.default.match(r.msg, /giảm 30 giây/);
});
(0, node_test_1.test)('B11: jailWork second call inside 30 s is refused (cooldown)', () => {
    fakeNow = T0;
    const { sim, S } = jailedSim();
    strict_1.default.equal(sim.jailWork().ok, true);
    const r2 = sim.jailWork();
    strict_1.default.equal(r2.ok, false);
    strict_1.default.match(r2.msg, /Nghỉ tay/);
    // After the cooldown elapses it works again.
    fakeNow = T0 + 31000;
    strict_1.default.equal(sim.jailWork().ok, true);
    strict_1.default.equal(S.jail.untilPlaySec, 1140);
});
(0, node_test_1.test)('B11: jailWork refuses when energy < 6', () => {
    fakeNow = T0;
    const { sim, S } = jailedSim();
    S.stats.energy = 5;
    const r = sim.jailWork();
    strict_1.default.equal(r.ok, false);
    strict_1.default.match(r.msg, /mệt/);
    strict_1.default.equal(S.jail.untilPlaySec, 1200); // sentence unchanged
});
// ── bankSnapshot (HTML UI.bank L3730 + SRV.interestPreview L2016) ──────────
(0, node_test_1.test)('B11: bankSnapshot preview = floor(min(bank, cap) * rate)', () => {
    const sim = freshSim();
    // Start: cash 500k, bank 0 → preview 0.
    let snap = sim.bankSnapshot();
    strict_1.default.equal(snap.rate, 0.008);
    strict_1.default.equal(snap.cap, 5000000);
    strict_1.default.equal(snap.preview, 0);
    // Bank 3M → floor(3M * 0.008) = 24,000.
    sim.earn(3000000, 'test', 'setup', undefined, 0, 'bank');
    snap = sim.bankSnapshot();
    strict_1.default.equal(snap.preview, 24000);
    // Bank over the 5M cap → preview caps at floor(5M * 0.008) = 40,000.
    sim.earn(3000000, 'test', 'setup', undefined, 0, 'bank');
    snap = sim.bankSnapshot();
    strict_1.default.equal(snap.preview, 40000);
});
(0, node_test_1.test)('B11: bankSnapshot ledger is the last 8 cash/bank entries, newest first', () => {
    const sim = freshSim();
    const S = sim.getState();
    sim.earn(100000, 'test', 'setup', undefined, 0, 'bank');
    sim.deposit(200000); // cash → bank
    sim.withdraw(50000); // bank → cash
    const snap = sim.bankSnapshot();
    // 4 rows: the newState start_cash grant (sys → cash) plus the three
    // postings above.
    strict_1.default.equal(snap.ledger.length, 4);
    // Newest first: withdraw (bank → cash) is the last entry posted.
    strict_1.default.equal(snap.ledger[0].to, 'cash');
    strict_1.default.equal(snap.ledger[0].from, 'bank');
    // Oldest is the start grant.
    strict_1.default.equal(snap.ledger[3].type, 'start_cash');
    strict_1.default.equal(snap.ledger[3].to, 'cash');
    // Every row touches cash or bank on at least one side.
    for (const row of snap.ledger) {
        strict_1.default.ok(row.from === 'cash' || row.from === 'bank' || row.to === 'cash' || row.to === 'bank');
    }
    strict_1.default.equal(S.bank, 100000 + 200000 - 50000);
});
// ── profileSnapshot (HTML UI.profile L3564) ─────────────────────────────────
(0, node_test_1.test)('B11: profileSnapshot has every dossier section, from the sim', () => {
    const sim = freshSim();
    const S = sim.getState();
    S.social.friends.push('b1');
    S.social.rel['b1'] = { score: 42, d: 1, g: 0, gd: 1 };
    const p = sim.profileSnapshot();
    strict_1.default.equal(p.name, 'Test');
    strict_1.default.equal(p.charLv, 1);
    strict_1.default.equal(typeof p.day, 'number');
    strict_1.default.equal(typeof p.effPct, 'number');
    // 7 stats, each with a value (newState starts: energy 95, hunger 88).
    strict_1.default.equal(Object.keys(p.stats).length, 7);
    strict_1.default.equal(p.stats.energy, 95);
    strict_1.default.equal(p.stats.hunger, 88);
    // Assets: cash/bank match the sim.
    strict_1.default.equal(p.assets.cash, S.cash);
    strict_1.default.equal(p.assets.bank, S.bank);
    // Jobs: every job present with lv/xp/next.
    strict_1.default.ok(p.jobs.length >= 6);
    const first = p.jobs[0];
    strict_1.default.ok('lv' in first && 'xp' in first && 'xpNeed' in first);
    // Friends: the bot friend's name/job are resolved from the id (not the
    // blank stored id), and the rel title comes from rel()/relTitle().
    strict_1.default.equal(p.friends.length, 1);
    strict_1.default.equal(p.friends[0].name, 'MinhShipper');
    strict_1.default.equal(p.friends[0].job, 'Shipper');
    strict_1.default.ok(p.friends[0].relTitle.length > 0, 'rel title resolved');
    // Fame + legal + econ sections. A fresh sim has an empty crime log,
    // so legal is null (the panel renders 0s in that case).
    strict_1.default.equal(p.fame.points, 0);
    strict_1.default.equal(p.fame.title, 'Vô danh');
    strict_1.default.equal(p.legal, null);
    sim.addWanted(1, 'test');
    sim.arrest();
    const p2 = sim.profileSnapshot();
    strict_1.default.equal(p2.legal.total, 1);
    strict_1.default.equal(p2.legal.arrests, 1);
    strict_1.default.ok('all' in p.econ && 'today' in p.econ && 'week' in p.econ);
    for (const w of [p.econ.all, p.econ.today, p.econ.week]) {
        strict_1.default.ok('src' in w && 'snk' in w);
    }
});
// ── modStateSnapshot (HTML UI.admin L3980) ──────────────────────────────────
(0, node_test_1.test)('B11: modStateSnapshot has the 13 cfg keys + filtered queues', () => {
    const sim = freshSim();
    const S = sim.getState();
    const m = sim.modStateSnapshot();
    const keys = ['taxRate', 'interestRate', 'interestCap', 'dayMinutes', 'jailMinutes', 'bailPerMin', 'fineBase', 'petSpeed', 'rentPerDay', 'listingFee', 'ugcFee', 'ugcRefundPct', 'botBudgetPerDay'];
    for (const k of keys)
        strict_1.default.ok(k in m.cfg, 'cfg key ' + k);
    strict_1.default.equal(m.cfg.interestRate, 0.008);
    strict_1.default.equal(m.cfg.jailMinutes, 20);
    // Reconcile covers cash/bank/till.
    strict_1.default.ok('cash' in m.reconcile && 'bank' in m.reconcile && 'till' in m.reconcile);
    strict_1.default.equal(m.reconcile.cash.ok, true);
    // Reports: only 'open' ones are listed.
    S.reports.push({ id: 'r1', kind: 'listing', target: 'x', name: 'Bad', reason: 'spam', status: 'open', day: 1 });
    S.reports.push({ id: 'r2', kind: 'listing', target: 'y', name: 'Old', reason: 'spam', status: 'dismissed', day: 1 });
    const m2 = sim.modStateSnapshot();
    strict_1.default.equal(m2.reports.length, 1);
    strict_1.default.equal(m2.reports[0].id, 'r1');
    strict_1.default.equal(m2.modHold, false);
    strict_1.default.ok(Array.isArray(m2.audit));
});
// ── menuPause flag (Sim-level; tick skip is server-side) ────────────────────
(0, node_test_1.test)('B11: menuPause flag set/get, default false', () => {
    const sim = freshSim();
    strict_1.default.equal(sim.menuPaused(), false);
    sim.setMenuPause(true);
    strict_1.default.equal(sim.menuPaused(), true);
    sim.setMenuPause(false);
    strict_1.default.equal(sim.menuPaused(), false);
});
// ── statusSnapshot new fields (police/jail panels) ──────────────────────────
(0, node_test_1.test)('B11: statusSnapshot carries wantedReason / fineSurrender / jail fields', () => {
    const sim = freshSim();
    let st = sim.statusSnapshot();
    strict_1.default.equal(st.wantedReason, '');
    strict_1.default.equal(st.fineSurrender, 0);
    strict_1.default.equal(st.jailReason, '');
    strict_1.default.equal(st.jailFine, 0);
    sim.addWanted(2, 'Móc túi');
    st = sim.statusSnapshot();
    strict_1.default.equal(st.wanted, 2);
    strict_1.default.equal(st.wantedReason, 'Móc túi');
    strict_1.default.ok(st.fineSurrender > 0);
});
// ── protocol wiring ─────────────────────────────────────────────────────────
(0, node_test_1.test)('B11: protocol exposes the new actions + queries', () => {
    strict_1.default.ok('jailWork' in index_js_1.ACTION_DEFS);
    strict_1.default.ok('menuPause' in index_js_1.ACTION_DEFS);
    strict_1.default.ok('setModHold' in index_js_1.ACTION_DEFS);
    strict_1.default.ok('bankState' in index_js_1.QUERY_DEFS);
    strict_1.default.ok('profile' in index_js_1.QUERY_DEFS);
    strict_1.default.ok('modState' in index_js_1.QUERY_DEFS);
});
