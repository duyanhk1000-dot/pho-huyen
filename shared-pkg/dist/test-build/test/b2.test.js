"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Part B fix B2 (G-2.1/G-2.2/G-2.3) — speech bubbles + label colours.
// HTML ref: bubble() L3319-3326, drawOverlay L3352-3372.
//   - wrapSpeechLines: the HTML bubble word-wrap (22 chars), verbatim.
//   - labelFillFor: friend green #9ed36a (L3353), vendor yellow #ffe9a0
//     (L3356), police blue #8fc7ee (L3360), selected yellow wins (MP1).
//   - rosterSnapshot carries say/sayT while live (bots/vendors/police/
//     peds/thief) and the "🚓 Công an" police label; the thief's "❗"
//     bubble is set on discover and decays in thiefTick.
// Run: npm test (in packages/shared).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const bubble_js_1 = require("../src/bubble.js");
const T0 = 1700000000000;
function freshSim() {
    const sim = new index_js_1.Sim({ now: () => T0 });
    sim.newState('Test');
    const S = sim.getState();
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
    return sim;
}
(0, node_test_1.test)('b2: wrapSpeechLines — short text stays one line, breaks at 22 chars like the HTML', () => {
    strict_1.default.deepEqual((0, bubble_js_1.wrapSpeechLines)('Xin chào'), ['Xin chào']);
    strict_1.default.deepEqual((0, bubble_js_1.wrapSpeechLines)(''), []);
    // 'Bánh mì nóng, nước mát đây con!' — HTML bubble wraps at 22 chars:
    // "Bánh mì nóng, nước mát" is 22 chars, so the next word breaks.
    const lines = (0, bubble_js_1.wrapSpeechLines)('Bánh mì nóng, nước mát đây con!');
    strict_1.default.ok(lines.length >= 2, 'long line must wrap, got ' + JSON.stringify(lines));
    strict_1.default.ok(lines.every((l) => l.length <= 26), 'no line wildly over the wrap width: ' + JSON.stringify(lines));
    strict_1.default.equal(lines.join(' '), 'Bánh mì nóng, nước mát đây con!');
    // HTML quirk, ported verbatim: the wrap test is (cur+' '+w).length>22
    // with cur='' on the first word, so a first word of 22+ chars pushes
    // an empty first line before it (the bubble draws one blank line).
    strict_1.default.deepEqual((0, bubble_js_1.wrapSpeechLines)('1234567890123456789012 x'), ['', '1234567890123456789012', 'x']);
    strict_1.default.deepEqual((0, bubble_js_1.wrapSpeechLines)('12345678901234567890123 x'), ['', '12345678901234567890123', 'x']);
});
(0, node_test_1.test)('b2: bubbleBoxHeight — lines*lh + fs*0.7 (HTML L3322)', () => {
    strict_1.default.equal((0, bubble_js_1.bubbleBoxHeight)(['one']), 1 * bubble_js_1.BUBBLE_LINE_H + bubble_js_1.BUBBLE_PAD);
    strict_1.default.equal((0, bubble_js_1.bubbleBoxHeight)(['one', 'two']), 2 * bubble_js_1.BUBBLE_LINE_H + bubble_js_1.BUBBLE_PAD);
    strict_1.default.equal(bubble_js_1.BUBBLE_LINE_H, bubble_js_1.BUBBLE_FS * 1.25);
});
(0, node_test_1.test)('b2: labelFillFor — HTML colours (friend green, vendor yellow, police blue)', () => {
    strict_1.default.equal((0, bubble_js_1.labelFillFor)('police'), bubble_js_1.LABEL_POLICE);
    strict_1.default.equal((0, bubble_js_1.labelFillFor)('vendor'), bubble_js_1.LABEL_VENDOR);
    strict_1.default.equal((0, bubble_js_1.labelFillFor)('bot', { friend: true }), bubble_js_1.LABEL_FRIEND);
    strict_1.default.equal((0, bubble_js_1.labelFillFor)('player', { friend: true }), bubble_js_1.LABEL_FRIEND);
    strict_1.default.equal((0, bubble_js_1.labelFillFor)('bot'), bubble_js_1.LABEL_DEFAULT);
    strict_1.default.equal((0, bubble_js_1.labelFillFor)('npc'), bubble_js_1.LABEL_DEFAULT);
    strict_1.default.equal((0, bubble_js_1.labelFillFor)('ped'), bubble_js_1.LABEL_DEFAULT);
    // Tap-selected (MP1) yellow wins over every HTML colour.
    strict_1.default.equal((0, bubble_js_1.labelFillFor)('police', { selected: true }), bubble_js_1.LABEL_SELECTED);
    strict_1.default.equal((0, bubble_js_1.labelFillFor)('bot', { friend: true, selected: true }), bubble_js_1.LABEL_SELECTED);
});
(0, node_test_1.test)('b2: labelFillFor — every remote player shares ONE green (user 2026-12-03)', () => {
    // One shared green for all players — friend or stranger, the colour is
    // identical (no per-player hashing). Tap-selected yellow still wins.
    strict_1.default.equal((0, bubble_js_1.labelFillFor)('player'), bubble_js_1.LABEL_PLAYER);
    strict_1.default.equal((0, bubble_js_1.labelFillFor)('player', { friend: false }), bubble_js_1.LABEL_PLAYER);
    strict_1.default.equal((0, bubble_js_1.labelFillFor)('player', { friend: true }), bubble_js_1.LABEL_PLAYER);
    strict_1.default.equal(bubble_js_1.LABEL_PLAYER, 0x9ed36a);
    strict_1.default.equal((0, bubble_js_1.labelFillFor)('player', { selected: true }), bubble_js_1.LABEL_SELECTED);
    // NPCs/bots stay white so players stand out from them.
    strict_1.default.equal((0, bubble_js_1.labelFillFor)('npc'), bubble_js_1.LABEL_DEFAULT);
    strict_1.default.equal((0, bubble_js_1.labelFillFor)('bot'), bubble_js_1.LABEL_DEFAULT);
});
(0, node_test_1.test)('b2: rosterSnapshot — police carry the "🚓 Công an" label (G-2.2)', () => {
    const sim = freshSim();
    const snap = sim.rosterSnapshot();
    strict_1.default.equal(snap.police.length, 5, 'HTML spawns 5 police');
    strict_1.default.ok(snap.police.every((p) => p.label === '🚓 Công an'), 'every police entry must carry the label');
    strict_1.default.ok(snap.police.every((p) => p.kind === 'police'));
});
(0, node_test_1.test)('b2: rosterSnapshot — no bubble fields while nothing is saying anything', () => {
    const sim = freshSim();
    const snap = sim.rosterSnapshot();
    for (const b of snap.bots)
        strict_1.default.equal(b.say, undefined, 'silent bot must not carry say');
    for (const v of snap.vendors)
        strict_1.default.equal(v.say, undefined);
    for (const p of snap.police)
        strict_1.default.equal(p.say, undefined);
    for (const p of snap.peds)
        strict_1.default.equal(p.say, undefined);
    strict_1.default.equal(snap.thief?.say, undefined);
});
(0, node_test_1.test)('b2: rosterSnapshot — bot chatter (chatTick) rides the snapshot with say/sayT', () => {
    const sim = freshSim();
    // chatT starts at 6s (HTML CHAT.t); the 6th one-second worldTick
    // fires it (botsTick decays before chatTick sets, so sayT is still 5).
    for (let i = 0; i < 6; i++)
        sim.worldTick(1);
    const snap = sim.rosterSnapshot();
    const talking = snap.bots.filter((b) => b.say && (b.sayT ?? 0) > 0);
    strict_1.default.equal(talking.length, 1, 'exactly one bot talks per chatTick, got ' + JSON.stringify(snap.bots.map((b) => b.say)));
    strict_1.default.ok(talking[0].say.length > 0);
    strict_1.default.equal(talking[0].sayT, 5, 'HTML chatTick sets sayT=5');
});
(0, node_test_1.test)('b2: rosterSnapshot — ped victim bubble + police "Đứng lại!" ride the snapshot', () => {
    const sim = freshSim();
    // Drive the live entities through the sim's own (private) arrays, the
    // way the thief-crime code sets them — the snapshot must surface them.
    const anySim = sim;
    anySim.peds[0].say = 'Ủa? Ví tôi đâu rồi?';
    anySim.peds[0].sayT = 3;
    anySim.police[0].say = 'Đứng lại!';
    anySim.police[0].sayT = 2;
    const snap = sim.rosterSnapshot();
    strict_1.default.equal(snap.peds[0].say, 'Ủa? Ví tôi đâu rồi?');
    strict_1.default.equal(snap.peds[0].sayT, 3);
    strict_1.default.equal(snap.police[0].say, 'Đứng lại!');
    strict_1.default.equal(snap.police[0].sayT, 2);
    // …and an expired bubble (sayT 0) is not carried at all.
    anySim.peds[1].say = 'stale line';
    anySim.peds[1].sayT = 0;
    strict_1.default.equal(sim.rosterSnapshot().peds[1].say, undefined);
});
(0, node_test_1.test)('b2: thief "❗" bubble — set on discover, carried in the snapshot, decays in thiefTick', () => {
    const sim = freshSim();
    const S = sim.getState();
    strict_1.default.ok(S.thief, 'fresh state has a thief');
    const snap0 = sim.rosterSnapshot();
    strict_1.default.ok(snap0.thief, 'thief is in the snapshot while wandering');
    strict_1.default.equal(snap0.thief.say, undefined, 'no bubble before any discovery');
    // HTML thiefDiscover (L1652): say='❗', sayT=5. The bubble is
    // runtime-only (never in S.thief / the save — the HTML keeps it on
    // the WORLD entity), so the test drives the sim's own discover path.
    sim.thiefDiscover('pickpocket');
    strict_1.default.equal(S.thief.mode, 'flee', 'discover switches the thief to flee');
    const snap1 = sim.rosterSnapshot();
    strict_1.default.equal(snap1.thief.say, '❗');
    strict_1.default.equal(snap1.thief.sayT, 5);
    // One second of live tick decays it (thiefTick runs from tick()).
    sim.tick(1);
    strict_1.default.equal(sim.rosterSnapshot().thief.sayT, 4);
    sim.tick(1);
    sim.tick(1);
    sim.tick(1);
    sim.tick(1);
    strict_1.default.equal(sim.rosterSnapshot().thief.say, undefined, 'bubble expires after 5s');
    // …and the save never sees the bubble fields (P7 pins S.thief).
    strict_1.default.equal('say' in S.thief, false, 'say must not enter the save state');
    strict_1.default.equal('sayT' in S.thief, false, 'sayT must not enter the save state');
});
