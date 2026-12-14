"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Part B fix B4 (G-1.1 room interior + G-4.14 cooking, audit §1/§4).
// HTML reference: virtual-hanoi-3034e973.html — ROOM L623, buildRoom
// L2560-2575, enterRoom/leaveRoom L2813-2820, interactables L2828-2835,
// UI.homeEnter L3790, UI.decorate L3797, SRV.placeDeco/moveDeco/
// removeDeco L1194-1206, SRV.cook L2336, UI.cook L4459, SRV.rest L2024,
// MG.sit L4154, SRV.shower L754, SRV.sleep L747.
// These tests prove the room is a real scene now: enter/leave move the
// live position between city and room scene coords (spawn 8.5, 2.6 — the
// HTML verbatim), the fixed furniture blocks movement in scene coords,
// deco placement is the HTML's real mechanic (cap / ownership / bounds /
// collision / exit tiles) and placed non-flat deco blocks walking, and
// sleep/cook/shower/rest still work with their locked numbers.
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
function setStats(sim, patch) {
    Object.assign(sim.getState().stats, patch);
}
(0, node_test_1.test)('b4: canStandApprox room uses SCENE coords (HTML buildRoom/enterRoom)', () => {
    // Spawn (8.5, 2.6) is walkable; the bed at ROOM (1,1) sits at scene
    // (2,2) and blocks; the kitchen at ROOM (5,5) sits at scene (6,6).
    strict_1.default.equal((0, world_js_1.canStandApprox)(8.5, 2.6, 0.26, 'room'), true, 'HTML spawn must stand');
    strict_1.default.equal((0, world_js_1.canStandApprox)(2.5, 2.5, 0.26, 'room'), false, 'bed tile (scene 2,2) blocks');
    strict_1.default.equal((0, world_js_1.canStandApprox)(6.5, 6.5, 0.26, 'room'), false, 'kitchen tile (scene 6,6) blocks');
    strict_1.default.equal((0, world_js_1.canStandApprox)(5.5, 4.5, 0.26, 'room'), true, 'room centre is free');
    strict_1.default.equal((0, world_js_1.canStandApprox)(10.9, 9.9, 0.26, 'room'), false, 'outside the 11x10 scene blocks');
    strict_1.default.equal((0, world_js_1.canStandApprox)(0.2, 5.5, 0.26, 'room'), false, 'left wall blocks');
});
(0, node_test_1.test)('b4: enterRoom/leaveRoom move the live position (HTML L2813-2820)', () => {
    const sim = freshSim();
    const r = sim.enterRoom();
    strict_1.default.equal(r.ok, true, 'enterRoom: ' + r.msg);
    strict_1.default.deepEqual({ x: sim.getPos().x, y: sim.getPos().y, scene: sim.getPos().scene }, { x: 8.5, y: 2.6, scene: 'room' });
    strict_1.default.equal(sim.enterRoom().ok, false, 'already in the room refuses');
    const h = world_js_1.POI_MAP.home;
    const out = sim.leaveRoom();
    strict_1.default.equal(out.ok, true, 'leaveRoom: ' + out.msg);
    strict_1.default.equal(sim.getPos().scene, 'city');
    strict_1.default.equal(sim.getPos().x, h.tx + .5, 'back at the home door x');
    strict_1.default.equal(sim.getPos().y, h.ty + 1.5, 'back at the home door y (one tile south)');
    strict_1.default.equal(sim.leaveRoom().ok, false, 'not in the room refuses');
});
(0, node_test_1.test)('b4: enterRoom refuses when the room is locked (HTML homeEnter)', () => {
    const sim = freshSim();
    const S = sim.getState();
    S.home.locked = true;
    strict_1.default.equal(sim.enterRoom().ok, false);
    strict_1.default.match(sim.enterRoom().msg, /khóa/);
});
(0, node_test_1.test)('b4: sleep still works from the room and fires the quest event (t5/c8)', () => {
    const sim = freshSim();
    setStats(sim, { energy: 50 });
    strict_1.default.equal(sim.enterRoom().ok, true);
    const r = sim.sleep();
    strict_1.default.equal(r.ok, true, 'sleep from the bed: ' + r.msg);
    strict_1.default.equal(sim.getState().stats.energy, 100);
    strict_1.default.equal(sim.getState().cnt['sleep'], 1, 'the sleep event fired for t5/c8');
    // And the old street-sleep path is unchanged (same gate, same event).
    const sim2 = freshSim();
    setStats(sim2, { energy: 50 });
    strict_1.default.equal(sim2.sleep().ok, true);
    strict_1.default.equal(sim2.getState().cnt['sleep'], 1);
});
(0, node_test_1.test)('b4: placeDeco/moveDeco/removeDeco are the HTML mechanics (L1194-1206)', () => {
    const sim = freshSim();
    const S = sim.getState();
    // No item in the bag.
    strict_1.default.match(sim.placeDeco('f_ghe', 3, 3, 0).msg, /không có món này/);
    sim.addItem('f_ghe', 30);
    // Fixed furniture blocks.
    strict_1.default.match(sim.placeDeco('f_ghe', 1, 1, 0).msg, /Vị trí bị chặn/);
    // Exit tiles block.
    strict_1.default.match(sim.placeDeco('f_ghe', 7, 0, 0).msg, /Vị trí bị chặn/);
    strict_1.default.match(sim.placeDeco('f_ghe', 7, 1, 0).msg, /Vị trí bị chặn/);
    // Out of bounds.
    strict_1.default.match(sim.placeDeco('f_ghe', 9, 0, 0).msg, /vượt ngoài phòng/);
    // Happy path: item leaves the bag, deco appears.
    const r = sim.placeDeco('f_ghe', 3, 3, 0);
    strict_1.default.equal(r.ok, true, r.msg);
    strict_1.default.equal(S.inv['f_ghe'], 29);
    strict_1.default.equal(S.home.deco.length, 1);
    const d = S.home.deco[0];
    strict_1.default.equal(d.item, 'f_ghe');
    // The same cell is now occupied.
    strict_1.default.match(sim.placeDeco('f_ghe', 3, 3, 0).msg, /Vị trí bị chặn/);
    // Move onto the bed refuses; move to a free cell works.
    strict_1.default.match(sim.moveDeco(d.id, 1, 1, 0).msg, /Vị trí bị chặn/);
    strict_1.default.equal(sim.moveDeco(d.id, 4, 3, 0).ok, true);
    strict_1.default.deepEqual([S.home.deco[0].x, S.home.deco[0].y], [4, 3]);
    strict_1.default.match(sim.moveDeco('d_nope', 4, 3, 0).msg, /Không tìm thấy/);
    // Remove returns the item to the bag.
    strict_1.default.equal(sim.removeDeco(d.id).ok, true);
    strict_1.default.equal(S.inv['f_ghe'], 30);
    strict_1.default.equal(S.home.deco.length, 0);
    strict_1.default.match(sim.removeDeco(d.id).msg, /Không tìm thấy/);
});
(0, node_test_1.test)('b4: decoFootprint rotates w/d (HTML footprint L1189)', () => {
    const sim = freshSim();
    strict_1.default.deepEqual(sim.decoFootprint('f_ban', 3, 3, 0), ['3,3', '4,3']);
    strict_1.default.deepEqual(sim.decoFootprint('f_ban', 3, 3, 1), ['3,3', '3,4']);
    strict_1.default.deepEqual(sim.decoFootprint('f_tham', 3, 3, 0), ['3,3', '3,4', '4,3', '4,4']);
});
(0, node_test_1.test)('b4: deco cap refuses at the tier cap (HTML placeDeco L1196)', () => {
    const sim = freshSim();
    const S = sim.getState();
    const cap = sim.decoCap();
    strict_1.default.equal(cap, 24, 'rental tier cap is 24');
    sim.addItem('f_ghe', cap + 1);
    let placed = 0;
    outer: for (let y = 0; y < world_js_1.ROOM.H; y++) {
        for (let x = 0; x < world_js_1.ROOM.W; x++) {
            if (placed >= cap)
                break outer;
            if (sim.placeDeco('f_ghe', x, y, 0).ok)
                placed++;
        }
    }
    strict_1.default.equal(placed, cap);
    strict_1.default.match(sim.placeDeco('f_ghe', 0, 7, 0).msg, new RegExp('tối đa ' + cap));
});
(0, node_test_1.test)('b4: placed non-flat deco blocks walking, flat rugs do not (HTML blk)', () => {
    const sim = freshSim();
    strict_1.default.equal(sim.enterRoom().ok, true);
    sim.addItem('f_ghe', 1);
    strict_1.default.equal(sim.placeDeco('f_ghe', 4, 4, 0).ok, true);
    // Walk straight down through the deco's scene cell (5,5) from (5.5, 3.5).
    sim.setPos(5.5, 3.5, 'room');
    sim.setNavTarget(5.5, 7.5);
    for (let i = 0; i < 40; i++)
        sim.movePlayer(0.1, 0, 0, false);
    const stopped = sim.getPos().y;
    strict_1.default.ok(stopped > 4.0 && stopped < 4.75, 'blocked before the deco cell, got y=' + stopped);
    // Control: no deco on the path — the same walk gets through.
    const sim2 = freshSim();
    strict_1.default.equal(sim2.enterRoom().ok, true);
    sim2.setPos(5.5, 3.5, 'room');
    sim2.setNavTarget(5.5, 7.5);
    for (let i = 0; i < 40; i++)
        sim2.movePlayer(0.1, 0, 0, false);
    strict_1.default.ok(sim2.getPos().y > 6, 'free path walks through, got y=' + sim2.getPos().y);
    // Flat rug on the path does not block (2x2 at (4,3) covers ROOM (4,4)
    // without touching the kitchen at (5,5)).
    const sim3 = freshSim();
    strict_1.default.equal(sim3.enterRoom().ok, true);
    sim3.addItem('f_tham', 1);
    strict_1.default.equal(sim3.placeDeco('f_tham', 4, 3, 0).ok, true);
    sim3.setPos(5.5, 3.5, 'room');
    sim3.setNavTarget(5.5, 7.5);
    for (let i = 0; i < 40; i++)
        sim3.movePlayer(0.1, 0, 0, false);
    strict_1.default.ok(sim3.getPos().y > 6, 'flat rug lets the player through, got y=' + sim3.getPos().y);
});
(0, node_test_1.test)('b4: cook/shower/rest work with locked numbers (HTML L2336/L754/L2024)', () => {
    const sim = freshSim();
    strict_1.default.equal(sim.enterRoom().ok, true);
    // Cook: Cơm cá kho = 2 cá rô + 2 rau, 16 energy + 30 game-min.
    sim.addItem('caro', 2);
    sim.addItem('rau', 2);
    setStats(sim, { energy: 50 });
    const before = sim.getState().stats.energy;
    const r = sim.cook('comcakho');
    strict_1.default.equal(r.ok, true, 'cook: ' + r.msg);
    strict_1.default.equal(sim.getState().inv['comcakho'], 1);
    // Energy drops 16 for the cooking + the 30-game-min tick's passive
    // drain, so assert a range, not an exact 16.
    const afterCook = sim.getState().stats.energy;
    strict_1.default.ok(afterCook <= before - 16 && afterCook >= before - 18, 'energy after cook: ' + afterCook);
    strict_1.default.match(sim.cook('comcakho').msg, /Thiếu nguyên liệu/);
    // Shower: 2.000 ₫, hygiene 100, mood +3.
    setStats(sim, { hygiene: 20, mood: 50 });
    const cash = sim.getState().cash;
    strict_1.default.equal(sim.shower().ok, true);
    strict_1.default.equal(sim.getState().stats.hygiene, 100);
    strict_1.default.equal(sim.getState().stats.mood, 53);
    strict_1.default.equal(sim.getState().cash, cash - 2000);
    // Rest: +4 energy, +35 stamina, +3 mood; 5-min real cooldown.
    setStats(sim, { energy: 40, stamina: 10, mood: 50 });
    strict_1.default.equal(sim.rest().ok, true);
    strict_1.default.equal(sim.getState().stats.energy, 44);
    strict_1.default.equal(sim.getState().stats.stamina, 45);
    strict_1.default.equal(sim.rest().ok, false, 'second rest inside the cooldown refuses');
});
(0, node_test_1.test)('b4: roomSnapshot returns deco + wardrobe + look for the panels', () => {
    const sim = freshSim();
    const snap = sim.roomSnapshot();
    strict_1.default.deepEqual(snap.deco, []);
    strict_1.default.ok(snap.wardrobe.includes('tee_white'), 'starter top is in the wardrobe');
    strict_1.default.ok(snap.wardrobe.includes('jeans_blue'), 'starter bottom is in the wardrobe');
    strict_1.default.equal(snap.look.top, 'tee_white');
    sim.addItem('f_ghe', 1);
    strict_1.default.equal(sim.placeDeco('f_ghe', 3, 3, 0).ok, true);
    strict_1.default.equal(sim.roomSnapshot().deco.length, 1);
    strict_1.default.equal(sim.roomSnapshot().deco[0].item, 'f_ghe');
});
(0, node_test_1.test)('b4: clampTapTarget honours room bounds (not city bounds)', () => {
    const room = (0, index_js_1.clampTapTarget)(8.5, 2.6, 0.2, 0.3, undefined, { minX: 0, maxX: world_js_1.ROOM.W + 2, minY: 0, maxY: world_js_1.ROOM.H + 2 });
    strict_1.default.deepEqual(room, { x: 0.2, y: 0.3 }, 'a room tap on the top row is not dragged to (1,1)');
    const city = (0, index_js_1.clampTapTarget)(8.5, 31.5, 0.2, 31.5);
    strict_1.default.deepEqual(city, { x: 1, y: 31.5 }, 'city bounds still clamp x to 1');
});
