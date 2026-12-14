"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Part B fix B5 (G-4.2 bot interaction card, audit §4.18/§4.21/§4.29).
// HTML reference: virtual-hanoi-3034e973.html — UI.botCard L4555, UI.dateRun
// L4540, UI.reportBot L3843, UI.giftMenu L4550, SRV.topicReact L2275,
// SRV.reportPlayer L1360, WORLD.interactables bot radius 2.2 (L2845).
// These tests prove the server side of the card: the 'botCard' query
// snapshot (job/friend/rel/blocked), the 'topicReact' query wiring, and
// resolveReportBot (the audit's §4.29 probe item — before B5 no client
// code path ever sent reportPlayer; the resolver takes a bot id and
// returns the ROSTER name, never a client-supplied one).
// Run: npm test (in packages/shared).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const world_js_1 = require("../src/world.js");
const T0 = 1700000000000;
function freshSim() {
    const sim = new index_js_1.Sim({ now: () => T0 });
    sim.newState('Test');
    const S = sim.getState();
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
    return sim;
}
(0, node_test_1.test)('b5: QUERY_DEFS botCard/topicReact name real Sim methods (p6 routing rule)', () => {
    for (const name of ['botCard', 'topicReact']) {
        const def = index_js_1.QUERY_DEFS[name];
        strict_1.default.ok(def, name + ' must be in QUERY_DEFS');
        strict_1.default.equal(typeof index_js_1.Sim.prototype[def.handler], 'function', name + ' handler ' + def.handler + ' must be a Sim method');
    }
    strict_1.default.deepEqual(index_js_1.QUERY_DEFS.botCard.args, [{ k: 'botId', t: 'string' }]);
    strict_1.default.deepEqual(index_js_1.QUERY_DEFS.topicReact.args, [
        { k: 'botId', t: 'string' },
        { k: 'topicIdx', t: 'number' },
    ]);
    // cleanArgs validates the topicReact args (wrong types refused).
    strict_1.default.equal((0, index_js_1.cleanArgs)(index_js_1.QUERY_DEFS.topicReact, { botId: 'b1', topicIdx: 2 }).ok, true);
    strict_1.default.equal((0, index_js_1.cleanArgs)(index_js_1.QUERY_DEFS.topicReact, { botId: 'b1', topicIdx: '2' }).ok, false);
    strict_1.default.equal((0, index_js_1.cleanArgs)(index_js_1.QUERY_DEFS.botCard, { botId: 7 }).ok, false);
});
(0, node_test_1.test)('b5: botCardSnapshot returns roster job + friend/rel/blocked state', () => {
    const sim = freshSim();
    const b1 = world_js_1.BOTS[0];
    const snap = sim.botCardSnapshot(b1.id);
    strict_1.default.equal(snap.id, b1.id);
    strict_1.default.equal(snap.name, b1.name);
    strict_1.default.equal(snap.job, b1.job, 'job comes from the BOTS roster (HTML botCard shows b.job)');
    strict_1.default.equal(snap.isFriend, false);
    strict_1.default.equal(snap.score, 0);
    strict_1.default.equal(snap.relTitle, 'Mới quen');
    strict_1.default.equal(snap.blocked, false);
    // Befriend (85% accept — force by retrying; the snapshot must follow).
    let friended = false;
    for (let i = 0; i < 40 && !friended; i++) {
        sim.getState().social.friends = [];
        const r = sim.friendReq(b1.id);
        friended = r.ok && sim.getState().social.friends.includes(b1.id);
    }
    strict_1.default.equal(friended, true, 'friendReq must accept within 40 tries at 85%');
    const snap2 = sim.botCardSnapshot(b1.id);
    strict_1.default.equal(snap2.isFriend, true);
    strict_1.default.equal(snap2.relTitle, 'Mới quen');
    // Gift raises the rel score the snapshot reports (hoa +10).
    sim.getState().inv.hoa = 1;
    const g = sim.gift(b1.id, 'hoa');
    strict_1.default.equal(g.ok, true, 'gift: ' + g.msg);
    const snap3 = sim.botCardSnapshot(b1.id);
    strict_1.default.equal(snap3.score, 10);
    strict_1.default.equal(snap3.relTitle, 'Quen biết');
    // Block flips the snapshot flag (and unblock clears it).
    strict_1.default.equal(sim.block(b1.id).ok, true);
    strict_1.default.equal(sim.botCardSnapshot(b1.id).blocked, true);
    strict_1.default.equal(sim.unblock(b1.id).ok, true);
    strict_1.default.equal(sim.botCardSnapshot(b1.id).blocked, false);
});
(0, node_test_1.test)('b5: botCardSnapshot refuses an unknown bot id', () => {
    const sim = freshSim();
    const r = sim.botCardSnapshot('no-such-bot');
    strict_1.default.equal(r.ok, false);
});
(0, node_test_1.test)('b5: topicReact query returns the live reaction (HTML dateRun per pick)', () => {
    const sim = freshSim();
    const fav = sim.topicFav('b1');
    strict_1.default.equal(sim.topicReact('b1', fav), 'love');
    strict_1.default.equal(sim.topicReact('b1', (fav + 3) % 6), 'meh');
});
(0, node_test_1.test)('b5: reportPlayer is in ACTION_DEFS and resolveReportBot trusts the roster only', () => {
    strict_1.default.ok(index_js_1.ACTION_DEFS.reportPlayer, 'reportPlayer must be a wired action');
    strict_1.default.deepEqual(index_js_1.ACTION_DEFS.reportPlayer.args, [
        { k: 'bot', t: 'any' },
        { k: 'reason', t: 'string' },
    ]);
    // String id resolves to the ROSTER name (a spoofed name is ignored).
    const ok = (0, index_js_1.resolveReportBot)('b1');
    strict_1.default.equal(ok.ok, true);
    if (ok.ok) {
        strict_1.default.equal(ok.bot.id, 'b1');
        strict_1.default.equal(ok.bot.name, world_js_1.BOTS.find((b) => b.id === 'b1').name);
    }
    // An object { id } also resolves; a spoofed { id, name } keeps the roster name.
    const ok2 = (0, index_js_1.resolveReportBot)({ id: 'b1', name: 'Kẻ mạo danh' });
    strict_1.default.equal(ok2.ok, true);
    if (ok2.ok)
        strict_1.default.equal(ok2.bot.name, world_js_1.BOTS.find((b) => b.id === 'b1').name);
    strict_1.default.equal((0, index_js_1.resolveReportBot)('no-such-bot').ok, false);
    strict_1.default.equal((0, index_js_1.resolveReportBot)(undefined).ok, false);
});
(0, node_test_1.test)('b5: reportPlayer stores the report (audit §4.29 — the send path target)', () => {
    const sim = freshSim();
    const b = world_js_1.BOTS[0];
    const r = sim.reportPlayer({ id: b.id, name: b.name }, 'Spam / quảng cáo');
    strict_1.default.equal(r.ok, true, 'reportPlayer: ' + r.msg);
    strict_1.default.match(r.msg, /điều hành viên/);
    const reports = sim.getState().reports;
    strict_1.default.equal(reports.length, 1);
    strict_1.default.equal(reports[0].target, b.id);
    strict_1.default.equal(reports[0].reason, 'Spam / quảng cáo');
    strict_1.default.equal(reports[0].status, 'open');
});
