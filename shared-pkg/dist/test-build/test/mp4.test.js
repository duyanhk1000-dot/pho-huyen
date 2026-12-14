"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// MP4 harness — anti-cheat hardening (plan §5).
//
// What is tested HEADLESSLY here (shared package, no server):
//   - The server roll: rollFightWin distribution over seeded RNG (win
//     rate inside the expected band, NOT 100% — a tampered client
//     sending win=true cannot decide the outcome). stealVehicle NO
//     LONGER rolls (Part B fix B9: the lockpick minigame's boolean is
//     the outcome again — B1-shift reasoning); its roll tests were
//     deleted with the roll and its boundary moved to b9.test.ts.
//   - The protocol boundary: ACTION_DEFS no longer declares a `win`
//     arg (fight takes only botName); stealVehicle is the B9 exception
//     and declares `success` + optional `mopedId`. Every 'any'-typed
//     arg is covered by ANY_ARG_VALIDATION (the regression guard — a
//     new 'any' arg with no validator entry fails the suite).
//   - Minigame validation in the Sim: finishShift with a forged
//     res.good above the session max is clamped to the max pay + fires
//     onAnomaly; exerciseFinish / entertain with a forged score outside
//     [0,1] are clamped + fire onAnomaly; entertain refuses an unknown
//     kind (HTML parity — the FS used to price any kind as claw);
//     finishCast with a forged hit still draws its fish from the
//     server pool and consumes the session (one result per session).
//   - Movement: a forged giant move vector cannot teleport
//     (movePlayer normalises direction; the step is bounded by
//     maxMoveStep); MoveAnomalyTracker flags >10 violations/hour once.
// What is NOT testable here (server package): the dispatcher actually
// ignoring a tampered win=true (server/src/actions.ts), the room's
// cooldown-on-loss, the reconnect position sanity, and the /mod HTTP
// endpoints — those are covered by the live smoke test
// (packages/server/smoke-mp4.mjs) with real colyseus.js clients.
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
// ── Server roll distributions ──────────────────────────────────────────────
(0, node_test_1.test)('MP4 roll: fight win rate over 200 seeded rolls is inside the expected band, not 100%', () => {
    strict_1.default.equal(index_js_1.FIGHT_WIN_CHANCE, 0.5);
    const rng = (0, index_js_1.mulberry)(1234);
    let wins = 0;
    for (let i = 0; i < 200; i++)
        if ((0, index_js_1.rollFightWin)(rng))
            wins++;
    // Binomial(200, 0.5): mean 100, sd ~7.1 — [75,125] is >3 sd either way.
    // A tampered client forcing win=true would score 200/200.
    strict_1.default.ok(wins >= 75 && wins <= 125, `wins=${wins}/200`);
    strict_1.default.ok(wins > 0 && wins < 200);
});
(0, node_test_1.test)('MP4 roll: a fixed RNG below/above the threshold decides deterministically', () => {
    strict_1.default.equal((0, index_js_1.rollFightWin)(() => 0.0), true);
    strict_1.default.equal((0, index_js_1.rollFightWin)(() => 0.99), false);
});
// Part B fix B9: stealVehicle NO LONGER rolls server-side (the lockpick
// minigame's boolean is the outcome again — B1-shift reasoning). The
// roll tests + STEAL_VEHICLE_CHANCE are deleted with the roll; the new
// boundary is covered in b9.test.ts (client boolean + Sim gates + moped
// watch). Fight keeps its roll.
(0, node_test_1.test)('MP4 audit: no action declares a client-supplied outcome arg (win/success) — except stealVehicle (B9)', () => {
    for (const [name, def] of Object.entries(index_js_1.ACTION_DEFS)) {
        for (const a of def.args) {
            strict_1.default.notEqual(a.k, 'win', `${name} still takes a client win`);
            if (name !== 'stealVehicle') {
                strict_1.default.notEqual(a.k, 'success', `${name} still takes a client success`);
            }
        }
    }
    strict_1.default.deepEqual(index_js_1.ACTION_DEFS.fight.args, [{ k: 'botName', t: 'string' }]);
    // B9: the lockpick minigame's boolean + the tapped bike's id (optional
    // so the P3 harness's stealVehicle(true/false) calls keep working).
    strict_1.default.deepEqual(index_js_1.ACTION_DEFS.stealVehicle.args, [
        { k: 'success', t: 'boolean' },
        { k: 'mopedId', t: 'string', req: false },
    ]);
});
(0, node_test_1.test)('MP4 audit: every any-typed arg is covered by ANY_ARG_VALIDATION', () => {
    for (const [name, def] of Object.entries(index_js_1.ACTION_DEFS)) {
        for (const a of def.args) {
            if (a.t === 'any') {
                strict_1.default.ok(typeof index_js_1.ANY_ARG_VALIDATION[name] === 'string' && index_js_1.ANY_ARG_VALIDATION[name].length > 0, `${name}.${a.k} is 'any' with no documented validator`);
            }
        }
    }
    // And the map must not claim coverage for actions that do not exist.
    for (const name of Object.keys(index_js_1.ANY_ARG_VALIDATION)) {
        strict_1.default.ok(index_js_1.ACTION_DEFS[name], `ANY_ARG_VALIDATION names unknown action ${name}`);
    }
});
(0, node_test_1.test)('MP4 audit: validateShiftRes accepts well-shaped results, refuses malformed ones', () => {
    strict_1.default.deepEqual((0, index_js_1.validateShiftRes)({ served: 3, tips: 100 }), { ok: true, res: { served: 3, tips: 100 } });
    strict_1.default.deepEqual((0, index_js_1.validateShiftRes)({ correct: 5.9 }), { ok: true, res: { correct: 5 } });
    strict_1.default.deepEqual((0, index_js_1.validateShiftRes)({}), { ok: true, res: {} });
    strict_1.default.equal((0, index_js_1.validateShiftRes)(null).ok, false);
    strict_1.default.equal((0, index_js_1.validateShiftRes)('x').ok, false);
    strict_1.default.equal((0, index_js_1.validateShiftRes)([1]).ok, false);
    strict_1.default.equal((0, index_js_1.validateShiftRes)({ served: -1 }).ok, false);
    strict_1.default.equal((0, index_js_1.validateShiftRes)({ served: Number.NaN }).ok, false);
    strict_1.default.equal((0, index_js_1.validateShiftRes)({ served: Infinity }).ok, false);
    strict_1.default.equal((0, index_js_1.validateShiftRes)({ served: 1, bogus: 2 }).ok, false);
    strict_1.default.equal((0, index_js_1.validateShiftRes)({ tips: 'many' }).ok, false);
});
// ── Minigame validation in the Sim ─────────────────────────────────────────
(0, node_test_1.test)('MP4 finishShift: forged res.good above the session max is clamped, not paid, and fires onAnomaly', () => {
    const sim = freshSim();
    const anomalies = [];
    sim.setCallbacks({ onAnomaly: (kind) => { anomalies.push(kind); } });
    fakeNow = T0;
    const st = sim.startShift('waiter');
    strict_1.default.equal(st.ok, true);
    const id = st.inst.id;
    // Waiter starts at lv1: customers = 7, vip = 0 → max good 7, max tips
    // 7*800 = 5600. Max honest pay = 7*(800+60) + 5600 = 11,620 (before
    // eff/skillMul, both ~1 at lv1 — the bound below is generous on
    // purpose: a forged 999 served would pay ~800k+ if not clamped).
    fakeNow = T0 + 30_000;
    const cash0 = sim.getState().cash;
    const r = sim.finishShift(id, { served: 999, tips: 999999 });
    strict_1.default.equal(r.ok, true, r.msg);
    const pay = r.pay;
    strict_1.default.ok(pay <= 20000, `forged shift paid ${pay}`);
    strict_1.default.ok(sim.getState().cash - cash0 <= 20000, 'cash gained above the clamped max');
    strict_1.default.deepEqual(anomalies, ['finishShift']);
    // One result per session: the same id is dead now.
    fakeNow = T0 + 60_000;
    strict_1.default.equal(sim.finishShift(id, { served: 1 }).ok, false);
});
(0, node_test_1.test)('MP4 finishShift: a malformed result is refused, not coerced', () => {
    const sim = freshSim();
    const anomalies = [];
    sim.setCallbacks({ onAnomaly: (kind) => { anomalies.push(kind); } });
    fakeNow = T0;
    const st = sim.startShift('waiter');
    const id = st.inst.id;
    fakeNow = T0 + 30_000;
    strict_1.default.equal(sim.finishShift(id, null).ok, false);
    strict_1.default.deepEqual(anomalies, ['finishShift']);
});
(0, node_test_1.test)('MP4 exerciseFinish: forged score outside [0,1] is clamped and fires onAnomaly', () => {
    const sim = freshSim();
    const anomalies = [];
    sim.setCallbacks({ onAnomaly: (kind) => { anomalies.push(kind); } });
    fakeNow = T0;
    const ex = sim.exerciseStart();
    strict_1.default.equal(ex.ok, true);
    const id = ex.id;
    fakeNow = T0 + 10_000;
    const health0 = sim.getState().stats.health;
    const r = sim.exerciseFinish(id, 5);
    strict_1.default.equal(r.ok, true, r.msg);
    // Clamped to score 1: max health gain is round(7*1*mul); mul ≤ 1.3*1.24.
    strict_1.default.ok(sim.getState().stats.health - health0 <= 12, 'health gain above the clamped max');
    strict_1.default.deepEqual(anomalies, ['exerciseFinish']);
    // A second forged score the other way also clamps + flags.
    fakeNow = T0 + 20_000;
    const ex2 = sim.exerciseStart();
    const id2 = ex2.id;
    fakeNow = T0 + 30_000;
    strict_1.default.equal(sim.exerciseFinish(id2, -3).ok, true);
    strict_1.default.deepEqual(anomalies, ['exerciseFinish', 'exerciseFinish']);
});
(0, node_test_1.test)('MP4 entertain: forged score outside [0,1] is clamped and fires onAnomaly; unknown kind is refused', () => {
    const sim = freshSim();
    const anomalies = [];
    sim.setCallbacks({ onAnomaly: (kind) => { anomalies.push(kind); } });
    const cash0 = sim.getState().cash;
    const r = sim.entertain('karaoke', 9);
    strict_1.default.equal(r.ok, true, r.msg);
    // Clamped to score 1, no friends nearby: mood +12+18 = +30 max.
    strict_1.default.ok(sim.getState().stats.mood <= 100, 'mood above the clamped max');
    strict_1.default.deepEqual(anomalies, ['entertain']);
    // Unknown kind: refused (HTML parity) and no money taken.
    const bad = sim.entertain('bogus', 0.5);
    strict_1.default.equal(bad.ok, false);
    strict_1.default.equal(bad.msg, 'Dịch vụ không hợp lệ.');
    strict_1.default.equal(sim.getState().cash, cash0 - 50000, 'only the one karaoke fee was charged');
});
(0, node_test_1.test)('MP4 finishCast: a forged hit still draws the fish server-side and the session is single-use', () => {
    const sim = freshSim();
    sim.addItem('cancau', 1);
    sim.addItem('moi', 5);
    fakeNow = T0;
    // Phone-test batch: casts need the player near water (server touch rule).
    sim.setPos(24.5, 2.5, 'city');
    const cast = sim.startCast();
    strict_1.default.equal(cast.ok, true);
    const id = cast.id;
    fakeNow = T0 + 5000;
    const r = sim.finishCast(id, true);
    strict_1.default.equal(r.ok, true, r.msg);
    const fish = r.fish;
    strict_1.default.ok(fish === null || index_js_1.FISHES.some((f) => f.id === fish), `fish ${fish} not from the server pool`);
    // The same cast id cannot be finished twice (no double fish).
    strict_1.default.equal(sim.finishCast(id, true).ok, false);
    // A made-up cast id is refused outright.
    strict_1.default.equal(sim.finishCast('c-nope', true).ok, false);
});
// ── Movement: no teleport from a forged vector ─────────────────────────────
(0, node_test_1.test)('MP4 move: a forged giant move vector cannot teleport the player', () => {
    const sim = freshSim();
    sim.setPos(8.5, 31.5, 'city');
    const prev = { x: 8.5, y: 31.5 };
    const res = sim.movePlayer(0.1, 100, -100, false);
    const chk = (0, index_js_1.checkMoveStep)(prev, res, sim.speedMul(), false, 0.1);
    strict_1.default.equal(chk.ok, true, `step dist ${chk.dist} > max ${chk.max}`);
    strict_1.default.ok(chk.dist <= (0, index_js_1.maxMoveStep)(sim.speedMul(), false, 0.1) + 1e-9);
    // Even running, one 100 ms tick cannot cover more than the legal step.
    const res2 = sim.movePlayer(0.1, -100, 100, true);
    const chk2 = (0, index_js_1.checkMoveStep)(res, res2, sim.speedMul(), true, 0.1);
    strict_1.default.equal(chk2.ok, true);
});
(0, node_test_1.test)('MP4 spawn sanity: a saved position inside a building is unwalkable and findFreeSpawn relocates to a walkable tile', () => {
    // (11.5, 33) sits inside the Z20 house rect in both the committed
    // layout (10,8,3,2) and the in-progress V4 layout (10,8,4,3).
    strict_1.default.equal((0, index_js_1.canStandApprox)(11.5, 33, 0.26, 'city'), false);
    const relocated = (0, index_js_1.findFreeSpawn)([{ x: 11.5, y: 33 }]);
    strict_1.default.equal((0, index_js_1.canStandApprox)(relocated.x, relocated.y, 0.26, 'city'), true);
});
// ── Windowed movement-anomaly counting ─────────────────────────────────────
(0, node_test_1.test)('MP4 tracker: 10 violations/hour pass, the 11th flags once, and the window expires', () => {
    const t = new index_js_1.MoveAnomalyTracker();
    const acc = 'acc_test';
    for (let i = 0; i < 10; i++) {
        const r = t.record(acc, T0 + i * 1000);
        strict_1.default.equal(r.flag, null, `flagged early at ${i + 1}`);
        strict_1.default.equal(r.count, i + 1);
    }
    const flagged = t.record(acc, T0 + 10_000);
    strict_1.default.equal(flagged.count, index_js_1.MOVE_FLAG_THRESHOLD + 1);
    strict_1.default.ok(flagged.flag, 'no flag at 11 violations');
    strict_1.default.equal(flagged.flag.accountId, acc);
    strict_1.default.equal(flagged.flag.violations, 11);
    // A 12th violation in the same window updates the open flag, no new one.
    const more = t.record(acc, T0 + 11_000);
    strict_1.default.equal(more.flag, null);
    strict_1.default.equal(t.flags().length, 1);
    strict_1.default.equal(t.flags()[0].violations, 12);
    // A different account is tracked independently.
    strict_1.default.equal(t.record('acc_other', T0 + 12_000).count, 1);
    strict_1.default.equal(t.flags().length, 1);
    // After the window passes, the count resets (no stale flag).
    strict_1.default.equal(t.count(acc, T0 + index_js_1.MOVE_FLAG_WINDOW_MS + 60_000), 0);
    const fresh = t.record(acc, T0 + index_js_1.MOVE_FLAG_WINDOW_MS + 61_000);
    strict_1.default.equal(fresh.count, 1);
    strict_1.default.equal(fresh.flag, null);
    strict_1.default.equal(t.flags().length, 1, 'expired window must not raise a second flag');
});
