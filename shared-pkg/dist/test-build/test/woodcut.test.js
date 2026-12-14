"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Woodcutting (2026-12-10, user order "Tạo khu rừng và game nhỏ của chặt
// gỗ đi") — shared/server side.
//
// Pure rules (woodcut.ts: chopZoneHalf / chopResult / chopWood / chopXp)
// + Sim sessions (startChop / finishChop), per-Sim tree state (3 chops →
// stump → regrow after 1 game day), the farmSnapshot `woodcut` field, and
// the protocol entries. Run: npm run test -w @hanoi-virtual/shared.
// ============================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const T0 = 1700000000000;
let fakeNow = T0;
function freshSim() {
    const sim = new index_js_1.Sim({ now: () => fakeNow });
    sim.newState('Test');
    return sim;
}
function setWoodcutterLv(sim, lv) {
    const S = sim.getState();
    S.jobs.woodcutter = { lv, xp: 0 };
    S.skills.chatgo = { lv, xp: 0 };
}
/** Stand next to pine1 (world centre 82.5, 2.5) in Z05. */
function atPine1(sim) {
    sim.setPos(82.5, 3.5, 'city');
}
/** One full chop cycle: start → wait 1 s → finish. Returns the finish result. */
function chop(sim, treeId, hit, perfect = false) {
    const st = sim.startChop(treeId);
    strict_1.default.equal(st.ok, true, 'startChop should succeed: ' + st.msg);
    fakeNow += 1000;
    return sim.finishChop(st.id, hit, perfect);
}
// Result<T> spreads the payload onto the result itself (no .data) —
// read wood/left off the ok result like the fishing tests read .fish.
function chopData(r) {
    const d = r;
    return { wood: d.wood, left: d.left };
}
// ── 1. Job + skill registration ─────────────────────────────────────────────
(0, node_test_1.test)('woodcut: woodcutter job + chatgo skill registered', () => {
    strict_1.default.equal(index_js_1.JOBS.woodcutter.n, 'Tiều phu');
    strict_1.default.equal(index_js_1.JOBS.woodcutter.e, '🪓');
    strict_1.default.equal(index_js_1.JOBS.woodcutter.skill, 'chatgo');
    strict_1.default.equal(index_js_1.JOBS.woodcutter.where, 'Đồi Thông');
    strict_1.default.equal(index_js_1.SKILLS.chatgo, 'Chặt gỗ');
    strict_1.default.equal(index_js_1.JOBS.woodcutter.unlock[2], 'Vạch xanh rộng hơn');
    strict_1.default.equal(index_js_1.JOBS.woodcutter.unlock[3], 'Vạch vàng giữa thân cây (được 2 gỗ)');
    strict_1.default.equal(index_js_1.JOBS.woodcutter.unlock[5], 'Vạch xanh rộng hơn nữa');
    strict_1.default.equal(index_js_1.JOBS.woodcutter.unlock[7], 'Vạch vàng rộng hơn');
});
// ── 2. Zone table ──────────────────────────────────────────────────────────
(0, node_test_1.test)('woodcut: chopZoneHalf table as specified, clamped to [1,7]', () => {
    strict_1.default.deepEqual((0, index_js_1.chopZoneHalf)(1), { blue: 0.18, gold: 0 });
    strict_1.default.deepEqual((0, index_js_1.chopZoneHalf)(2), { blue: 0.20, gold: 0 });
    strict_1.default.deepEqual((0, index_js_1.chopZoneHalf)(3), { blue: 0.22, gold: 0.07 });
    strict_1.default.deepEqual((0, index_js_1.chopZoneHalf)(4), { blue: 0.24, gold: 0.08 });
    strict_1.default.deepEqual((0, index_js_1.chopZoneHalf)(5), { blue: 0.26, gold: 0.09 });
    strict_1.default.deepEqual((0, index_js_1.chopZoneHalf)(6), { blue: 0.28, gold: 0.10 });
    strict_1.default.deepEqual((0, index_js_1.chopZoneHalf)(7), { blue: 0.30, gold: 0.11 });
    strict_1.default.deepEqual((0, index_js_1.chopZoneHalf)(0), (0, index_js_1.chopZoneHalf)(1)); // clamp low
    strict_1.default.deepEqual((0, index_js_1.chopZoneHalf)(9), (0, index_js_1.chopZoneHalf)(7)); // clamp high
});
(0, node_test_1.test)('woodcut: zone widths widen with level; gold only from Lv 3', () => {
    let prevBlue = 0;
    let prevGold = 0;
    for (let lv = 1; lv <= 7; lv++) {
        const z = (0, index_js_1.chopZoneHalf)(lv);
        strict_1.default.ok(z.blue > prevBlue, `lv${lv} blue ${z.blue} should exceed ${prevBlue}`);
        strict_1.default.ok(z.gold >= prevGold, `lv${lv} gold ${z.gold} should not shrink`);
        if (lv < 3)
            strict_1.default.equal(z.gold, 0, `lv${lv} must have no gold mark`);
        prevBlue = z.blue;
        prevGold = z.gold;
    }
});
// ── 3. chopResult boundaries ───────────────────────────────────────────────
(0, node_test_1.test)('woodcut: chopResult hit/perfect/miss boundaries at Lv 1/3/5/7', () => {
    // Lv 1: blue 0.18, no gold — centre hit is still just 1 wood.
    strict_1.default.deepEqual((0, index_js_1.chopResult)(0, 1), { hit: true, perfect: false, wood: 1 });
    strict_1.default.deepEqual((0, index_js_1.chopResult)(0.18, 1), { hit: true, perfect: false, wood: 1 });
    strict_1.default.deepEqual((0, index_js_1.chopResult)(0.19, 1), { hit: false, perfect: false, wood: 0 });
    // Lv 3: blue 0.22, gold 0.07.
    strict_1.default.deepEqual((0, index_js_1.chopResult)(0.07, 3), { hit: true, perfect: true, wood: 2 });
    strict_1.default.deepEqual((0, index_js_1.chopResult)(0.08, 3), { hit: true, perfect: false, wood: 1 });
    strict_1.default.deepEqual((0, index_js_1.chopResult)(0.22, 3), { hit: true, perfect: false, wood: 1 });
    strict_1.default.deepEqual((0, index_js_1.chopResult)(0.23, 3), { hit: false, perfect: false, wood: 0 });
    // Lv 5: blue 0.26, gold 0.09.
    strict_1.default.deepEqual((0, index_js_1.chopResult)(0.09, 5), { hit: true, perfect: true, wood: 2 });
    strict_1.default.deepEqual((0, index_js_1.chopResult)(0.10, 5), { hit: true, perfect: false, wood: 1 });
    strict_1.default.deepEqual((0, index_js_1.chopResult)(0.26, 5), { hit: true, perfect: false, wood: 1 });
    strict_1.default.deepEqual((0, index_js_1.chopResult)(0.27, 5), { hit: false, perfect: false, wood: 0 });
    // Lv 7: blue 0.30, gold 0.11.
    strict_1.default.deepEqual((0, index_js_1.chopResult)(0.11, 7), { hit: true, perfect: true, wood: 2 });
    strict_1.default.deepEqual((0, index_js_1.chopResult)(0.12, 7), { hit: true, perfect: false, wood: 1 });
    strict_1.default.deepEqual((0, index_js_1.chopResult)(0.30, 7), { hit: true, perfect: false, wood: 1 });
    strict_1.default.deepEqual((0, index_js_1.chopResult)(0.31, 7), { hit: false, perfect: false, wood: 0 });
    // Negative offsets are distances — same as positive.
    strict_1.default.deepEqual((0, index_js_1.chopResult)(-0.07, 3), { hit: true, perfect: true, wood: 2 });
});
// ── 4. Server-side wood + XP (anti-cheat) ──────────────────────────────────
(0, node_test_1.test)('woodcut: chopWood demotes perfect below Lv 3; miss is always 0', () => {
    strict_1.default.equal((0, index_js_1.chopWood)(true, true, 1), 1); // Lv 1-2 claiming perfect → 1 wood
    strict_1.default.equal((0, index_js_1.chopWood)(true, true, 2), 1);
    strict_1.default.equal((0, index_js_1.chopWood)(true, true, 3), 2);
    strict_1.default.equal((0, index_js_1.chopWood)(true, false, 7), 1);
    strict_1.default.equal((0, index_js_1.chopWood)(false, true, 7), 0); // miss + perfect flag → 0
    strict_1.default.equal((0, index_js_1.chopWood)(false, false, 1), 0);
});
(0, node_test_1.test)('woodcut: chopXp follows the fishing formula (5 + floor(value/12000))', () => {
    strict_1.default.equal((0, index_js_1.chopXp)(1), 5); // 1 wood = 9.000đ → 5 XP
    strict_1.default.equal((0, index_js_1.chopXp)(2), 6); // perfect 2 wood = 18.000đ → 6 XP
    strict_1.default.equal(index_js_1.CHOP_PER_TREE, 3);
    strict_1.default.equal(index_js_1.REGROW_GAME_MIN, 1440);
    strict_1.default.equal(index_js_1.CHOP_MIN_MS, 500);
});
// ── 5. Tree positions ──────────────────────────────────────────────────────
(0, node_test_1.test)('woodcut: 8 trees in Z05, clear of paths/scenery/cave, none adjacent', () => {
    strict_1.default.equal(index_js_1.CHOP_TREES.length, 8);
    strict_1.default.deepEqual(index_js_1.CHOP_TREES.map((t) => t.id), ['pine1', 'pine2', 'pine3', 'pine4', 'pine5', 'pine6', 'pine7', 'pine8']);
    const pathKeys = new Set(index_js_1.Z05_FOREST_PATH_TILES.map((t) => t.lx + ',' + t.ly));
    for (const t of index_js_1.CHOP_TREES) {
        strict_1.default.ok(t.lx >= 2 && t.lx <= 13, `${t.id} lx ${t.lx}`);
        strict_1.default.ok(t.ly >= 2 && t.ly <= 10, `${t.id} ly ${t.ly}`);
        strict_1.default.ok(!pathKeys.has(t.lx + ',' + t.ly), `${t.id} stands on a forest path`);
        // Full 3×3 clearing: no scenery pine touches a choppable pine.
        for (const s of index_js_1.Z05_SCENERY_PINES) {
            const d = Math.max(Math.abs(s.lx - t.lx), Math.abs(s.ly - t.ly));
            strict_1.default.ok(d > 1, `scenery pine (${s.lx},${s.ly}) crowds ${t.id}`);
        }
    }
    for (let i = 0; i < index_js_1.CHOP_TREES.length; i++) {
        for (let j = i + 1; j < index_js_1.CHOP_TREES.length; j++) {
            const a = index_js_1.CHOP_TREES[i], b = index_js_1.CHOP_TREES[j];
            const d = Math.max(Math.abs(a.lx - b.lx), Math.abs(a.ly - b.ly));
            strict_1.default.ok(d >= 2, `${a.id} and ${b.id} are adjacent (Chebyshev ${d})`);
        }
    }
});
(0, node_test_1.test)('Z05 dense forest: hut gone, 56 scenery pines, paths reach cave/entrances', () => {
    // 2026-12-13 user order: remove the blue house in the middle, dense
    // forest, only the 8 designed trees choppable.
    strict_1.default.deepEqual(index_js_1.LAYOUT.Z05, [], 'Z05 has no buildings');
    strict_1.default.deepEqual(index_js_1.POI_LIST.filter((p) => p.zone === 'Z05'), [], 'Z05 has no POIs');
    // Former hut footprint (local 6–8 × 4–6 → world 86–88 × 4–6) is
    // walkable forest floor now — a save standing there is not stuck.
    for (let y = 4; y <= 6; y++) {
        for (let x = 86; x <= 88; x++)
            strict_1.default.equal((0, index_js_1.walkableTile)(x, y), true, `former hut tile (${x},${y})`);
    }
    strict_1.default.equal(index_js_1.Z05_SCENERY_PINES.length, 56, 'dense scenery planting');
    const sceneryKeys = new Set(index_js_1.Z05_SCENERY_PINES.map((t) => t.lx + ',' + t.ly));
    strict_1.default.equal(sceneryKeys.size, index_js_1.Z05_SCENERY_PINES.length, 'scenery tiles unique');
    const pathKeys = new Set(index_js_1.Z05_FOREST_PATH_TILES.map((t) => t.lx + ',' + t.ly));
    for (const s of index_js_1.Z05_SCENERY_PINES) {
        strict_1.default.ok(s.lx >= 2 && s.lx <= 15 && s.ly >= 2 && s.ly <= 11, `scenery (${s.lx},${s.ly}) inside Z05`);
        strict_1.default.ok(!pathKeys.has(s.lx + ',' + s.ly), `scenery (${s.lx},${s.ly}) off the paths`);
        const onCave = s.lx >= index_js_1.MINE_CAVE.lx && s.lx < index_js_1.MINE_CAVE.lx + index_js_1.MINE_CAVE.w &&
            s.ly >= index_js_1.MINE_CAVE.ly && s.ly < index_js_1.MINE_CAVE.ly + index_js_1.MINE_CAVE.d;
        strict_1.default.ok(!onCave, `scenery (${s.lx},${s.ly}) off the cave`);
        strict_1.default.ok(!(s.lx === index_js_1.MINE_FURNACE.lx && s.ly === index_js_1.MINE_FURNACE.ly), 'scenery off the furnace');
        strict_1.default.ok(!(s.lx >= 11 && s.lx <= 15 && s.ly >= 2 && s.ly <= 4), `scenery (${s.lx},${s.ly}) clear of the cave/furnace apron`);
    }
    // Dirt paths connect west (2,6) / north (7,2) / south (7,11)
    // entrances to the cave-mouth apron (14,4) — BFS over path tiles.
    const seen = new Set(['2,6']);
    const queue = [[2, 6]];
    while (queue.length) {
        const [x, y] = queue.shift();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const k = (x + dx) + ',' + (y + dy);
            if (pathKeys.has(k) && !seen.has(k)) {
                seen.add(k);
                queue.push([x + dx, y + dy]);
            }
        }
    }
    for (const k of ['7,2', '7,11', '11,3', '14,4']) {
        strict_1.default.ok(seen.has(k), `path reaches ${k}`);
    }
});
// ── 6. Tree state: 3 chops → stump → regrow ───────────────────────────────
(0, node_test_1.test)('woodcut: 3 chops fell a tree, stump regrows after 1 game day', () => {
    fakeNow = T0;
    const sim = freshSim();
    atPine1(sim);
    strict_1.default.deepEqual(sim.woodTreeState('pine1'), { left: 3, isStump: false, regrowInMin: 0 });
    let r = chop(sim, 'pine1', true);
    strict_1.default.equal(r.ok, true);
    strict_1.default.deepEqual(chopData(r), { wood: 1, left: 2 });
    r = chop(sim, 'pine1', true);
    strict_1.default.deepEqual(chopData(r), { wood: 1, left: 1 });
    r = chop(sim, 'pine1', true);
    strict_1.default.deepEqual(chopData(r), { wood: 1, left: 0 });
    const st = sim.woodTreeState('pine1');
    strict_1.default.equal(st.left, 0);
    strict_1.default.equal(st.isStump, true);
    strict_1.default.equal(st.regrowInMin, 1440);
    // Stump refuses a new chop.
    strict_1.default.equal(sim.startChop('pine1').ok, false);
    // 1 game minute short of regrow: still a stump.
    sim.getState().clock += 1439;
    strict_1.default.equal(sim.woodTreeState('pine1').isStump, true);
    // At exactly stumpUntil: standing again, 3 chops.
    sim.getState().clock += 1;
    strict_1.default.deepEqual(sim.woodTreeState('pine1'), { left: 3, isStump: false, regrowInMin: 0 });
});
(0, node_test_1.test)('woodcut: misses do not fell the tree and give no wood', () => {
    fakeNow = T0;
    const sim = freshSim();
    atPine1(sim);
    const before = sim.getState().inv.go || 0;
    const r = chop(sim, 'pine1', false);
    strict_1.default.equal(r.ok, true);
    strict_1.default.deepEqual(chopData(r), { wood: 0, left: 3 });
    strict_1.default.equal(sim.getState().inv.go || 0, before);
});
// ── 7. Wood award + energy costs ───────────────────────────────────────────
(0, node_test_1.test)('woodcut: perfect at Lv 3+ gives 2 wood, at Lv 1 gives 1', () => {
    fakeNow = T0;
    const sim = freshSim();
    atPine1(sim);
    setWoodcutterLv(sim, 3);
    const r = chop(sim, 'pine1', true, true);
    strict_1.default.equal(r.ok, true);
    strict_1.default.deepEqual(chopData(r), { wood: 2, left: 2 });
    strict_1.default.equal(sim.getState().inv.go, 2);
    fakeNow = T0;
    const sim1 = freshSim();
    atPine1(sim1);
    setWoodcutterLv(sim1, 1);
    const r1 = chop(sim1, 'pine1', true, true); // Lv 1 claiming perfect
    strict_1.default.deepEqual(chopData(r1), { wood: 1, left: 2 });
    strict_1.default.equal(sim1.getState().inv.go, 1);
});
(0, node_test_1.test)('woodcut: hit grants 5 XP (6 on perfect); energy/stamina costs match fishing', () => {
    fakeNow = T0;
    const sim = freshSim();
    atPine1(sim);
    setWoodcutterLv(sim, 1);
    const S = sim.getState();
    const e0 = S.stats.energy, s0 = S.stats.stamina;
    chop(sim, 'pine1', true);
    strict_1.default.equal(S.stats.energy, e0 - 2);
    strict_1.default.equal(S.stats.stamina, s0 - 3);
    strict_1.default.equal(S.jobs.woodcutter.xp, 5);
    const e1 = S.stats.energy;
    chop(sim, 'pine1', false); // miss
    strict_1.default.equal(S.stats.energy, e1 - 1);
    strict_1.default.equal(S.jobs.woodcutter.xp, 5); // no XP on a miss
    // Perfect hit at Lv 3: 6 XP.
    fakeNow = T0;
    const sim3 = freshSim();
    atPine1(sim3);
    setWoodcutterLv(sim3, 3);
    chop(sim3, 'pine1', true, true);
    strict_1.default.equal(sim3.getState().jobs.woodcutter.xp, 6);
});
// ── 8. startChop refusals ──────────────────────────────────────────────────
(0, node_test_1.test)('woodcut: startChop refuses too far / wrong zone / no energy / busy / unknown tree', () => {
    fakeNow = T0;
    const sim = freshSim();
    // Wrong zone (Z00 farm area).
    sim.setPos(10, 10, 'city');
    strict_1.default.equal(sim.startChop('pine1').ok, false);
    // In Z05 but too far from pine1 (centre 82.5, 2.5).
    sim.setPos(86, 6, 'city');
    strict_1.default.equal(sim.myZone(), 'Z05');
    strict_1.default.equal(sim.startChop('pine1').ok, false);
    // Not in the city scene at all.
    sim.setPos(82.5, 3.5, 'room');
    strict_1.default.equal(sim.startChop('pine1').ok, false);
    // No energy.
    sim.setPos(82.5, 3.5, 'city');
    sim.getState().stats.energy = 0;
    strict_1.default.equal(sim.startChop('pine1').ok, false);
    sim.getState().stats.energy = 100;
    // Unknown tree.
    strict_1.default.equal(sim.startChop('pine99').ok, false);
    // Already in a chop session.
    const st = sim.startChop('pine1');
    strict_1.default.equal(st.ok, true);
    strict_1.default.equal(sim.startChop('pine2').ok, false);
});
(0, node_test_1.test)('woodcut: finishChop refuses an unknown session and a too-fast finish', () => {
    fakeNow = T0;
    const sim = freshSim();
    atPine1(sim);
    strict_1.default.equal(sim.finishChop('nope', true).ok, false);
    const st = sim.startChop('pine1');
    strict_1.default.equal(st.ok, true);
    // No time advanced: 0 ms < CHOP_MIN_MS (500).
    const r = sim.finishChop(st.id, true);
    strict_1.default.equal(r.ok, false);
});
// ── 9. Snapshot + protocol ─────────────────────────────────────────────────
(0, node_test_1.test)('woodcut: farmSnapshot carries the woodcut field for all 8 trees', () => {
    fakeNow = T0;
    const sim = freshSim();
    const farm = sim.farmSnapshot();
    strict_1.default.equal(farm.plots.length, 8);
    strict_1.default.deepEqual(Object.keys(farm.woodcut).sort(), index_js_1.CHOP_TREES.map((t) => t.id).sort());
    strict_1.default.deepEqual(farm.woodcut.pine1, { left: 3, isStump: false, regrowInMin: 0 });
    // After felling pine1 the same field shows the stump.
    atPine1(sim);
    chop(sim, 'pine1', true);
    chop(sim, 'pine1', true);
    chop(sim, 'pine1', true);
    const w = sim.farmSnapshot().woodcut.pine1;
    strict_1.default.equal(w.isStump, true);
    strict_1.default.equal(w.left, 0);
    strict_1.default.equal(w.regrowInMin, 1440);
    // Old saves keep working: a state without woodcut defaults to standing trees.
    const S = sim.getState();
    delete S.woodcut;
    strict_1.default.deepEqual(sim.woodTreeState('pine2'), { left: 3, isStump: false, regrowInMin: 0 });
});
(0, node_test_1.test)('woodcut: protocol entries route to the Sim methods', () => {
    strict_1.default.deepEqual(index_js_1.ACTION_DEFS.startChop, { method: 'startChop', args: [{ k: 'treeId', t: 'string' }] });
    strict_1.default.equal(index_js_1.ACTION_DEFS.finishChop.method, 'finishChop');
    strict_1.default.deepEqual((0, index_js_1.cleanArgs)(index_js_1.ACTION_DEFS.startChop, { treeId: 'pine1' }), { ok: true, args: ['pine1'] });
    strict_1.default.deepEqual((0, index_js_1.cleanArgs)(index_js_1.ACTION_DEFS.finishChop, { id: 'w1', hit: true }), { ok: true, args: ['w1', true, undefined] });
    strict_1.default.deepEqual((0, index_js_1.cleanArgs)(index_js_1.ACTION_DEFS.finishChop, { id: 'w1', hit: true, perfect: true }), { ok: true, args: ['w1', true, true] });
    strict_1.default.equal((0, index_js_1.cleanArgs)(index_js_1.ACTION_DEFS.finishChop, { hit: true }).ok, false);
});
