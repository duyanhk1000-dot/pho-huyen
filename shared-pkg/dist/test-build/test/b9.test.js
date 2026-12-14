"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Part B fix B9 harness — pet interactions (G-4.13) + lockpick /
// stealVehicle (G-4.19).
//
// What is tested HEADLESSLY here (shared package, no server):
//   - Sim.petPet: HTML UI.pet "Vuốt ve" (L3468) — +2 affection wild /
//     +4 owned-at-home, +6 mood wild / +8 owned, daily +20/pet cap.
//   - Sim.petCardSnapshot: the tap-pet panel's data (HTML UI.interact
//     k==='pet' L3464) — wild vs owned shape, unknown id refused.
//   - Sim.stealVehicle with a moped id: the PLAYED minigame boolean is
//     the outcome (B9 brief — B1-shift reasoning, NOT the MP4 server
//     roll); success → hot bike + 20 kheotay XP + moped watch 300 s;
//     fail → alarm + wanted 6 + moped watch 30 s (even when the crime
//     cooldown refuses the attempt — HTML failOnce sets m.cd=30
//     unconditionally); a refused SUCCESS sets no watch.
//   - rosterSnapshot carries the 6 parked mopeds with live `avail`.
//   - Protocol boundary: petPet action + petCard query exist;
//     stealVehicle declares `success` + optional `mopedId`.
// What is NOT testable here: the client minigame itself (marker speed /
// zone / 3 pins), the tap wiring, and the dismiss-counts-as-fail hook —
// those are covered by the live headless probe
// (~/workspace/your_files/vh-pets-lockpick/probe-b9.mjs, real client +
// real server, 390x844).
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
/** Park the player on a moped in Z30 (type 'tower' — NOT a safe zone, so
 *  canCrimeHere() is true) and grant kheotay 5 (the lockpick gate). */
function atMopedWithSkill(sim, mopedIdx = 0) {
    const m = index_js_1.MOPED_DEFS[mopedIdx];
    sim.setPos(m.x + 1, m.y, 'city');
    sim.getState().skills.kheotay = { lv: 5, xp: 0 };
    return m.id;
}
// ── Petting (HTML UI.pet "Vuốt ve" L3468) ──────────────────────────────────
(0, node_test_1.test)('B9 petPet: wild pet +2 affection / +6 mood; owned-at-home +4 / +8; daily cap +20', () => {
    const sim = freshSim();
    const S = sim.getState();
    S.stats.mood = 50;
    // Wild Mực (pet4, cat, Z02): +2 affection, +6 mood.
    const r1 = sim.petPet('pet4');
    strict_1.default.equal(r1.ok, true, r1.msg);
    strict_1.default.equal(S.petAff.pet4.v, 2);
    strict_1.default.equal(S.stats.mood, 56);
    strict_1.default.match(r1.msg, /Bạn thấy vui hơn hẳn! \+6 tinh thần · \+2 yêu thích \(2\/100\)/);
    // Daily cap: 9 more pets reach +20, the 11th gains nothing (but the
    // mood still rises — the HTML adds mood unconditionally).
    for (let i = 0; i < 9; i++)
        sim.petPet('pet4');
    strict_1.default.equal(S.petAff.pet4.v, 20);
    const capped = sim.petPet('pet4');
    strict_1.default.equal(S.petAff.pet4.v, 20);
    strict_1.default.match(capped.msg, /yêu thích không tăng thêm/);
    // Owned + at home: +4 affection, +8 mood (fresh sim, new day resets
    // the cap — the day rolls via the save's clock fields).
    const sim2 = freshSim();
    const S2 = sim2.getState();
    S2.stats.mood = 50;
    S2.petAff.pet4 = { v: 79, day: 1, gained: 0, owned: false };
    sim2.addItem('caro', 3);
    strict_1.default.equal(sim2.petFeed('pet4').ok, true);
    strict_1.default.equal(sim2.adoptPet('pet4', 'home').ok, true);
    const r2 = sim2.petPet('pet4');
    strict_1.default.equal(r2.ok, true, r2.msg);
    strict_1.default.match(r2.msg, /\+8 tinh thần · \+4 yêu thích/);
    strict_1.default.equal(S2.stats.mood, 58);
});
// ── petCardSnapshot (HTML UI.interact k==='pet' L3464) ─────────────────────
(0, node_test_1.test)('B9 petCard: wild pet shape; owned pet shape after adopt; unknown id refused', () => {
    const sim = freshSim();
    const wild = sim.petCardSnapshot('pet4');
    strict_1.default.equal(wild.ok, undefined);
    const w = wild;
    strict_1.default.equal(w.name, 'Mực');
    strict_1.default.equal(w.species, 'cat');
    strict_1.default.equal(w.owned, false);
    strict_1.default.equal(w.aff, 0);
    strict_1.default.equal(w.affTitle, 'Còn lạ');
    strict_1.default.equal(w.mode, null);
    strict_1.default.equal(w.collar, false);
    // Feed to the 80 gate (16 × +5, cheapest fish) and adopt follow.
    sim.addItem('caro', 20);
    for (let i = 0; i < 16; i++)
        strict_1.default.equal(sim.petFeed('pet4').ok, true);
    strict_1.default.equal(sim.petCardSnapshot('pet4').aff, 80);
    const ad = sim.adoptPet('pet4', 'follow');
    strict_1.default.equal(ad.ok, true, ad.msg);
    const owned = sim.petCardSnapshot('pet4');
    strict_1.default.equal(owned.owned, true);
    strict_1.default.equal(owned.mode, 'follow');
    strict_1.default.equal(owned.hunger, 100);
    strict_1.default.equal(owned.affTitle, 'Thân như chủ ❤️');
    strict_1.default.deepEqual(sim.petCardSnapshot('petX'), { ok: false, msg: 'Không tìm thấy thú cưng.' });
});
(0, node_test_1.test)('B9 petCard: adopt gate at 80 — 79 refuses, 84 adopts (HTML L2256)', () => {
    const sim = freshSim();
    const S = sim.getState();
    S.petAff.pet4 = { v: 79, day: 1, gained: 0, owned: false };
    strict_1.default.equal(sim.adoptPet('pet4', 'follow').ok, false);
    sim.addItem('caro', 1);
    strict_1.default.equal(sim.petFeed('pet4').ok, true);
    strict_1.default.equal(S.petAff.pet4.v, 84);
    strict_1.default.equal(sim.adoptPet('pet4', 'follow').ok, true);
});
// ── stealVehicle: played-minigame outcome + moped watch ───────────────────
(0, node_test_1.test)('B9 stealVehicle: success grants the hot bike + 20 XP and watches the bike 300 s', () => {
    const sim = freshSim();
    const S = sim.getState();
    const id = atMopedWithSkill(sim, 0);
    const r = sim.stealVehicle(true, id);
    strict_1.default.equal(r.ok, true, r.msg);
    strict_1.default.match(r.msg, /Phá khóa thành công!/);
    strict_1.default.equal(S.inv.xemay_hot, 1);
    strict_1.default.equal(S.hot, 1);
    strict_1.default.equal(S.wanted.lvl, 6);
    // grantXp's skill share is 70% of the base (shared grantXp path):
    // the HTML's +20 kheotay XP lands as 14 skill XP.
    strict_1.default.equal(S.skills.kheotay.xp, 14);
    const m = sim.parkedMopeds().find((x) => x.id === id);
    strict_1.default.equal(m.cdUntil, (S.playSec || 0) + 300);
    // The snapshot reports the bike as unavailable until the watch ends.
    const snap = sim.rosterSnapshot();
    strict_1.default.equal(snap.mopeds.length, 6);
    strict_1.default.equal(snap.mopeds.find((x) => x.id === id).avail, false);
    strict_1.default.equal(snap.mopeds.filter((x) => x.avail).length, 5);
});
(0, node_test_1.test)('B9 stealVehicle: fail alarms + wanted 6 and watches the bike 30 s (no bike, no XP)', () => {
    const sim = freshSim();
    const S = sim.getState();
    const id = atMopedWithSkill(sim, 1);
    const r = sim.stealVehicle(false, id);
    strict_1.default.equal(r.ok, false);
    strict_1.default.equal(r.msg, 'Khóa kẹt! Báo động kêu inh ỏi.');
    strict_1.default.equal(S.inv.xemay_hot, undefined);
    strict_1.default.equal(S.wanted.lvl, 6);
    strict_1.default.equal(S.skills.kheotay.xp, 0);
    const m = sim.parkedMopeds().find((x) => x.id === id);
    strict_1.default.equal(m.cdUntil, (S.playSec || 0) + 30);
});
(0, node_test_1.test)('B9 stealVehicle: a refused SUCCESS sets no watch; a failed attempt still watches its bike', () => {
    const sim = freshSim();
    const S = sim.getState();
    const id0 = atMopedWithSkill(sim, 0);
    strict_1.default.equal(sim.stealVehicle(true, id0).ok, true);
    // The 5-min crime cooldown is now running: a second SUCCESS is
    // refused ('Chủ xe đang để ý') and its bike stays unwatched.
    const id2 = index_js_1.MOPED_DEFS[2].id;
    const refused = sim.stealVehicle(true, id2);
    strict_1.default.equal(refused.ok, false);
    strict_1.default.equal(refused.msg, 'Chủ xe đang để ý. Chờ chút.');
    strict_1.default.equal(sim.parkedMopeds().find((x) => x.id === id2).cdUntil, 0);
    // But a FAILED attempt still watches its bike (HTML failOnce sets
    // m.cd=30 even when the crime gate refuses the attempt itself).
    const id3 = index_js_1.MOPED_DEFS[3].id;
    const failed = sim.stealVehicle(false, id3);
    strict_1.default.equal(failed.ok, false);
    strict_1.default.equal(failed.msg, 'Chủ xe đang để ý. Chờ chút.');
    strict_1.default.equal(sim.parkedMopeds().find((x) => x.id === id3).cdUntil, (S.playSec || 0) + 30);
});
(0, node_test_1.test)('B9 stealVehicle: gates — kheotay < 5 and safe zone refuse before any watch', () => {
    const sim = freshSim();
    const m = index_js_1.MOPED_DEFS[0];
    sim.setPos(m.x + 1, m.y, 'city');
    // Fresh account: kheotay 1.
    const noSkill = sim.stealVehicle(true, m.id);
    strict_1.default.equal(noSkill.ok, false);
    strict_1.default.equal(noSkill.msg, 'Cần kỹ năng Khéo tay cấp 5.');
    strict_1.default.equal(sim.parkedMopeds().find((x) => x.id === m.id).cdUntil, 0);
    // Skilled, but standing in the park (Z32, safe) — the zone gate.
    const sim2 = freshSim();
    sim2.getState().skills.kheotay = { lv: 5, xp: 0 };
    const park = (0, index_js_1.zoneOrigin)('Z32');
    sim2.setPos(park.x + 8.5, park.y + 6.5, 'city');
    const safe = sim2.stealVehicle(true, m.id);
    strict_1.default.equal(safe.ok, false);
    strict_1.default.equal(safe.msg, 'Khu vực an toàn.');
    strict_1.default.equal(sim2.parkedMopeds().find((x) => x.id === m.id).cdUntil, 0);
});
(0, node_test_1.test)('B9 stealVehicle: unknown / omitted moped id sets no watch (P3 harness calls still work)', () => {
    // Omitted id: the steal still succeeds, but no bike goes on watch.
    const sim = freshSim();
    atMopedWithSkill(sim, 0);
    strict_1.default.equal(sim.stealVehicle(true).ok, true);
    strict_1.default.ok(sim.parkedMopeds().every((x) => x.cdUntil === 0));
    // Unknown id: same — the gates pass, the id matches no bike.
    const sim2 = freshSim();
    atMopedWithSkill(sim2, 0);
    strict_1.default.equal(sim2.stealVehicle(true, 'mp-nope').ok, true);
    strict_1.default.ok(sim2.parkedMopeds().every((x) => x.cdUntil === 0));
});
// ── Protocol boundary ─────────────────────────────────────────────────────
(0, node_test_1.test)('B9 protocol: petPet action + petCard query exist; stealVehicle declares success + optional mopedId', () => {
    strict_1.default.deepEqual(index_js_1.ACTION_DEFS.petPet, { method: 'petPet', args: [{ k: 'id', t: 'string' }] });
    strict_1.default.deepEqual(index_js_1.QUERY_DEFS.petCard, { handler: 'petCardSnapshot', args: [{ k: 'id', t: 'string' }] });
    strict_1.default.deepEqual(index_js_1.ACTION_DEFS.stealVehicle.args, [
        { k: 'success', t: 'boolean' },
        { k: 'mopedId', t: 'string', req: false },
    ]);
    // The pet actions the audit listed as never-sent are all declared.
    for (const a of ['petFeed', 'petCollar', 'petToy', 'petHouse', 'adoptPet', 'setPetMode', 'stealPet']) {
        strict_1.default.ok(index_js_1.ACTION_DEFS[a], `ACTION_DEFS is missing ${a}`);
    }
});
