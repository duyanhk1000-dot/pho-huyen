"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Phase 5 — distinct, stable looks for ambient entities.
// Before the fix, rosterSnapshot() sent NO look for bots/vendors/police/
// NPCs (only the thief got top/bottom), so the client fell back to the same
// default (skin 0 / hair 0 / tee_white / jeans_blue) for everyone —
// identical characters. These tests prove every snapshot entry carries a
// valid look, that different NPCs actually differ, and that looks are
// STABLE across snapshots, world ticks and restarts (same seed → same look).
// Run: npm test (in packages/shared).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const clothes_js_1 = require("../src/clothes.js");
const simulation_js_1 = require("../src/simulation.js");
const T0 = 1700000000000;
function freshSim() {
    const sim = new index_js_1.Sim({ now: () => T0 });
    sim.newState('Test');
    const S = sim.getState();
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
    return sim;
}
function isLookWire(l) {
    if (!l || typeof l !== 'object')
        return false;
    const o = l;
    return typeof o.skin === 'string' && typeof o.hair === 'string'
        && typeof o.top === 'string' && typeof o.bottom === 'string';
}
function assertValidLook(l, who, police = false) {
    strict_1.default.ok(isLookWire(l), who + ' must carry a look {skin,hair,top,bottom}, got ' + JSON.stringify(l));
    const skin = Number(l.skin), hair = Number(l.hair);
    strict_1.default.ok(Number.isInteger(skin) && skin >= 0 && skin < 6, who + ' skin index in 0..5, got ' + l.skin);
    strict_1.default.ok(Number.isInteger(hair) && hair >= 0 && hair < 6, who + ' hair index in 0..5, got ' + l.hair);
    if (police) {
        strict_1.default.equal(l.top, 'police', who + ' top must be police uniform');
        strict_1.default.equal(l.bottom, 'police', who + ' bottom must be police uniform');
    }
    else {
        strict_1.default.ok(clothes_js_1.CLOTHES[l.top], who + ' top must be a known cloth id, got ' + l.top);
        strict_1.default.ok(clothes_js_1.CLOTHES[l.bottom], who + ' bottom must be a known cloth id, got ' + l.bottom);
    }
}
(0, node_test_1.test)('looks: rosterSnapshot gives every bot/vendor/police/NPC a valid look', () => {
    const sim = freshSim();
    const snap = sim.rosterSnapshot();
    strict_1.default.equal(snap.bots.length, 10);
    strict_1.default.equal(snap.vendors.length, 2);
    strict_1.default.equal(snap.police.length, 5);
    strict_1.default.equal(snap.npcs.length, 5);
    for (const b of snap.bots)
        assertValidLook(b.look, 'bot ' + b.id);
    for (const v of snap.vendors)
        assertValidLook(v.look, 'vendor ' + v.id);
    for (const p of snap.police)
        assertValidLook(p.look, 'police ' + p.id, true);
    // VH jail warden (2026-12-03): wears the police uniform, so he validates
    // with the police flag like the patrolmen — 'police' is not a CLOTHES id.
    for (const n of snap.npcs)
        assertValidLook(n.look, 'npc ' + n.id, n.id === 'warden');
    // Thief is active in a fresh state: full seeded look, not top/bottom only.
    strict_1.default.ok(snap.thief, 'fresh state should have an active thief');
    assertValidLook(snap.thief.look, 'thief');
});
(0, node_test_1.test)('looks: different NPCs/vendors/bots actually look different', () => {
    const sim = freshSim();
    const snap = sim.rosterSnapshot();
    const npcLooks = new Set(snap.npcs.map((n) => JSON.stringify(n.look)));
    strict_1.default.equal(npcLooks.size, 5, 'all 5 NPCs must differ, got ' + [...npcLooks]);
    const vendorLooks = new Set(snap.vendors.map((v) => JSON.stringify(v.look)));
    strict_1.default.equal(vendorLooks.size, 2, 'the 2 vendors must differ');
    const botLooks = new Set(snap.bots.map((b) => JSON.stringify(b.look)));
    strict_1.default.ok(botLooks.size >= 5, 'at least 5 distinct bot looks among 10 bots, got ' + botLooks.size);
    // No bot renders as the old identical default (white tee + jeans + skin 0 + hair 0).
    const def = JSON.stringify({ skin: '0', hair: '0', top: 'tee_white', bottom: 'jeans_blue' });
    strict_1.default.ok(!snap.bots.some((b) => JSON.stringify(b.look) === def), 'no bot may be the plain default look');
    // Fixed identity looks: Bà Năm wears red áo dài, Cô Lan white áo dài.
    strict_1.default.equal(snap.vendors.find((v) => v.id === 'xoi_cart').look.top, simulation_js_1.VENDOR_LOOKS.xoi_cart.top);
    strict_1.default.equal(snap.vendors.find((v) => v.id === 'xoi_cart').look.top, 'aodai_red');
    strict_1.default.equal(snap.npcs.find((n) => n.id === 'lan').look.top, simulation_js_1.NPC_LOOKS.lan.top);
    strict_1.default.equal(snap.npcs.find((n) => n.id === 'lan').look.top, 'aodai_white');
});
(0, node_test_1.test)('looks: stable across snapshots, world ticks and restarts', () => {
    const sim = freshSim();
    const first = sim.rosterSnapshot();
    const key = (s) => JSON.stringify([
        ...s.bots.map((b) => [b.id, b.look]),
        ...s.vendors.map((v) => [v.id, v.look]),
        ...s.police.map((p) => [p.id, p.look]),
        ...s.npcs.map((n) => [n.id, n.look]),
        s.thief ? s.thief.look : null,
    ]);
    strict_1.default.equal(key(sim.rosterSnapshot()), key(first), 'second snapshot must be identical');
    for (let i = 0; i < 120; i++)
        sim.worldTick(1);
    strict_1.default.equal(key(sim.rosterSnapshot()), key(first), 'looks must not change after 120s of world ticks');
    // Restart: a fresh Sim (same world seed 4242) spawns the same looks.
    const sim2 = freshSim();
    strict_1.default.equal(key(sim2.rosterSnapshot()), key(first), 'fresh Sim must spawn identical looks');
});
