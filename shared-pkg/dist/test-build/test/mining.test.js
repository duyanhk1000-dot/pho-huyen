"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ============================================================================
// Mining (2026-12-13, user order: both mini-games in Z05 Đồi Thông,
// mine cave in the NE corner; numbers locked 2026-12-11) — shared/server
// side.
//
// Pure rules (mining.ts: MINE_ITEMS / genMineField / drill + pull speed /
// haulXp / MineStock) + Sim sessions (startMine / finishHaul /
// refillMineField / closeMine / smeltOre), the SHARED stock across Sims,
// the farmSnapshot `mine` field, and the protocol entries.
// Run: npm run test -w @hanoi-virtual/shared.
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
function setMinerLv(sim, lv) {
    const S = sim.getState();
    S.jobs.miner = { lv, xp: 0 };
    S.skills.daomo = { lv, xp: 0 };
}
/** Stand by the cave mouth (centre 94.5, 3.0) in Z05. */
function atCave(sim) {
    sim.setPos(93.5, 4.5, 'city');
}
function start(sim) {
    const r = sim.startMine();
    strict_1.default.equal(r.ok, true, 'startMine should succeed: ' + r.msg);
    return r;
}
/** Refill (waiting out the haul timer each time) until the field holds
 *  the wanted kind; returns its index. The Sim's field RNG is
 *  Math.random, so loop instead of assuming a kind is present. */
function fieldIndexOf(sim, id, field, kinds) {
    let f = field;
    for (let i = 0; i < 200; i++) {
        const idx = f.findIndex((it) => kinds.includes(it.kind));
        if (idx >= 0)
            return idx;
        fakeNow += index_js_1.MINE_MIN_MS + 100;
        const r = sim.refillMineField(id);
        strict_1.default.equal(r.ok, true, 'refillMineField: ' + r.msg);
        f = r.field;
    }
    throw new Error('kind never appeared: ' + kinds.join(','));
}
/** Wait out the haul timer, then haul idx. */
function haul(sim, id, idx) {
    fakeNow += index_js_1.MINE_MIN_MS + 100;
    const r = sim.finishHaul(id, idx);
    strict_1.default.equal(r.ok, true, 'finishHaul should succeed: ' + r.msg);
    return r;
}
// ── 1. Job + skill + item + cave registration ──────────────────────────────
(0, node_test_1.test)('mining: miner job + daomo skill + quang item registered', () => {
    strict_1.default.equal(index_js_1.JOBS.miner.n, 'Thợ mỏ');
    strict_1.default.equal(index_js_1.JOBS.miner.e, '⛏️');
    strict_1.default.equal(index_js_1.JOBS.miner.skill, 'daomo');
    strict_1.default.equal(index_js_1.SKILLS.daomo, 'Đào mỏ');
    strict_1.default.equal(index_js_1.JOBS.miner.unlock[2], 'Mũi khoan thép, kéo nhanh hơn');
    strict_1.default.equal(index_js_1.JOBS.miner.unlock[3], 'Quặng vàng ở sâu nhiều hơn');
    strict_1.default.equal(index_js_1.JOBS.miner.unlock[5], 'Khoan hiện đại có đèn');
    strict_1.default.equal(index_js_1.JOBS.miner.unlock[7], 'Khoan tối tân, quặng to dưới đáy hầm');
    strict_1.default.deepEqual(index_js_1.ITEMS[index_js_1.ORE_ITEM_ID], { n: 'Quặng sắt', e: '⛏️', c: 'mat', p: 4000 });
    strict_1.default.equal(index_js_1.ORE_PRICE, 4000);
    strict_1.default.equal(index_js_1.ITEMS.kim.p, 12000); // smelt target price unchanged
});
(0, node_test_1.test)('mining: cave NE corner of Z05, furnace west of the mouth', () => {
    strict_1.default.deepEqual(index_js_1.MINE_CAVE, { lx: 13, ly: 2, w: 3, d: 2 });
    strict_1.default.deepEqual(index_js_1.MINE_FURNACE, { lx: 12, ly: 3 });
    strict_1.default.deepEqual((0, index_js_1.mineCaveCenter)(), { x: 94.5, y: 3.0 });
});
// ── 2. Locked numbers ──────────────────────────────────────────────────────
(0, node_test_1.test)('mining: MINE_ITEMS locked numbers (ore 1/2/3, gold, junk cash, stone ×1.7)', () => {
    strict_1.default.equal(index_js_1.MINE_ITEMS.ore1.ore, 1);
    strict_1.default.equal(index_js_1.MINE_ITEMS.ore2.ore, 2);
    strict_1.default.equal(index_js_1.MINE_ITEMS.ore3.ore, 3);
    strict_1.default.deepEqual({ ore: index_js_1.MINE_ITEMS.gold.ore, cash: index_js_1.MINE_ITEMS.gold.cash }, { ore: 2, cash: 1000 });
    // Gold hauls 20% longer than a normal medium ore.
    strict_1.default.ok(Math.abs(index_js_1.MINE_ITEMS.gold.weight - index_js_1.MINE_ITEMS.ore2.weight * 1.2) < 1e-9);
    // Stone cash 150/300/450, weight = same-size ore × 1.7.
    strict_1.default.equal(index_js_1.MINE_ITEMS.stone1.cash, 150);
    strict_1.default.equal(index_js_1.MINE_ITEMS.stone2.cash, 300);
    strict_1.default.equal(index_js_1.MINE_ITEMS.stone3.cash, 450);
    for (const [stone, ore] of [['stone1', 'ore1'], ['stone2', 'ore2'], ['stone3', 'ore3']]) {
        strict_1.default.ok(Math.abs(index_js_1.MINE_ITEMS[stone].weight - index_js_1.MINE_ITEMS[ore].weight * 1.7) < 1e-9, stone);
        strict_1.default.equal(index_js_1.MINE_ITEMS[stone].ore, 0);
    }
    strict_1.default.equal(index_js_1.MINE_ITEMS.wood1.cash, 100);
    strict_1.default.equal(index_js_1.MINE_ITEMS.wood2.cash, 200);
    strict_1.default.equal(index_js_1.MINE_ITEMS.bone.cash, 50);
    strict_1.default.equal(index_js_1.MINE_CAP, 120);
    strict_1.default.equal(index_js_1.MINE_RECOVER_PER_MIN, 5);
    strict_1.default.equal(index_js_1.MINE_MIN_MS, 1200);
    strict_1.default.equal(index_js_1.SMELT_ORE, 3);
});
(0, node_test_1.test)('mining: drill/pull speed — level scaling, health scaling, 10% floor', () => {
    strict_1.default.equal((0, index_js_1.drillPullBase)(1), 150);
    strict_1.default.equal((0, index_js_1.drillPullBase)(7), 210);
    strict_1.default.equal((0, index_js_1.drillPullBase)(0), 150); // clamp low
    strict_1.default.equal((0, index_js_1.drillPullBase)(9), 210); // clamp high
    strict_1.default.equal((0, index_js_1.drillSwingMs)(1), 2400);
    strict_1.default.equal((0, index_js_1.drillSwingMs)(7), 1800);
    // Full health, weight 1.0: base speed.
    strict_1.default.equal((0, index_js_1.pullSpeedPx)(1, 'ore1', 100), 150);
    // 50% health = half speed (user rule: weaker x% = slower x%).
    strict_1.default.equal((0, index_js_1.pullSpeedPx)(1, 'ore1', 50), 75);
    // Health floored at 10% — a haul never gets stuck.
    strict_1.default.equal((0, index_js_1.pullSpeedPx)(1, 'ore1', 0), 15);
    strict_1.default.equal((0, index_js_1.pullSpeedPx)(1, 'ore1', 5), 15);
    // Stone3 is the slowest haul in the game.
    strict_1.default.ok((0, index_js_1.pullSpeedPx)(7, 'stone3', 100) < (0, index_js_1.pullSpeedPx)(7, 'ore3', 100));
    strict_1.default.ok(Math.abs((0, index_js_1.pullSpeedPx)(1, 'stone1', 100) - 150 / 1.7) < 1e-9);
    // Gold 20% slower than ore2 at any level/health.
    strict_1.default.ok(Math.abs((0, index_js_1.pullSpeedPx)(3, 'gold', 80) - (0, index_js_1.pullSpeedPx)(3, 'ore2', 80) / 1.2) < 1e-9);
});
(0, node_test_1.test)('mining: haulXp follows the fishing formula; junk flat 2', () => {
    strict_1.default.equal((0, index_js_1.haulXp)('ore1'), 5); // 4.000đ
    strict_1.default.equal((0, index_js_1.haulXp)('ore3'), 6); // 12.000đ
    strict_1.default.equal((0, index_js_1.haulXp)('gold'), 5); // 8.000 + 1.000
    strict_1.default.equal((0, index_js_1.haulXp)('stone3'), 2);
    strict_1.default.equal((0, index_js_1.haulXp)('bone'), 2);
});
// ── 3. Field generation ────────────────────────────────────────────────────
(0, node_test_1.test)('mining: genMineField bounds, radii, ore sum ≤ stock, stock 0 = junk only', () => {
    for (let seed = 0; seed < 200; seed++) {
        const f = (0, index_js_1.genMineField)(4, 120, (0, index_js_1.mulberry)(seed));
        strict_1.default.ok(f.length >= 14 && f.length <= 18, 'field size ' + f.length);
        for (const it of f) {
            strict_1.default.ok(it.x >= 0.06 && it.x <= 0.94, 'x ' + it.x);
            strict_1.default.ok(it.y >= 0.12 && it.y <= 0.95, 'y ' + it.y);
            strict_1.default.ok(it.r >= 0.04 && it.r <= 0.08, 'r ' + it.r);
            if (it.kind === 'gold' || it.kind === 'ore3')
                strict_1.default.ok(it.y > 0.6, 'deep kind y ' + it.y);
        }
    }
    for (const stock of [0, 1, 3, 7]) {
        for (let seed = 0; seed < 200; seed++) {
            const f = (0, index_js_1.genMineField)(7, stock, (0, index_js_1.mulberry)(seed * 3 + stock));
            const sum = f.reduce((s, it) => s + index_js_1.MINE_ITEMS[it.kind].ore, 0);
            strict_1.default.ok(sum <= stock, `ore sum ${sum} > stock ${stock}`);
            if (stock === 0)
                strict_1.default.equal(sum, 0);
        }
    }
});
(0, node_test_1.test)('mining: Lv7 field has more obstacles and more deep gold/big than Lv1', () => {
    const stats = (lv) => {
        let obstacles = 0, deepBigGold = 0, gold = 0;
        const N = 500;
        for (let i = 0; i < N; i++) {
            for (const it of (0, index_js_1.genMineField)(lv, 120, (0, index_js_1.mulberry)(i * 7 + lv))) {
                if (index_js_1.MINE_ITEMS[it.kind].ore === 0)
                    obstacles++;
                if (it.kind === 'gold')
                    gold++;
                if ((it.kind === 'gold' || it.kind === 'ore3') && it.y > 0.6)
                    deepBigGold++;
            }
        }
        return { obstacles: obstacles / N, deepBigGold: deepBigGold / N, gold: gold / N };
    };
    const l1 = stats(1);
    const l7 = stats(7);
    strict_1.default.ok(l1.obstacles >= 7 && l1.obstacles <= 9.5, 'lv1 obstacles ' + l1.obstacles);
    strict_1.default.ok(l7.obstacles >= 10.5 && l7.obstacles <= 12, 'lv7 obstacles ' + l7.obstacles);
    strict_1.default.ok(l7.obstacles > l1.obstacles + 2);
    strict_1.default.ok(l7.deepBigGold > l1.deepBigGold + 1, `deep ${l1.deepBigGold} → ${l7.deepBigGold}`);
    strict_1.default.ok(l7.gold > l1.gold + 0.5, `gold ${l1.gold} → ${l7.gold}`);
});
// ── 4. MineStock ───────────────────────────────────────────────────────────
(0, node_test_1.test)('mining: MineStock recovery on real time, cap, take, serialize round-trip', () => {
    const st = new index_js_1.MineStock(0, T0);
    strict_1.default.equal(st.available(T0), 0);
    strict_1.default.equal(st.available(T0 + 60000), 5); // +5 / real minute
    strict_1.default.equal(st.available(T0 + 12 * 60000), 60);
    strict_1.default.equal(st.available(T0 + 24 * 60000), 120); // full refill 24 min
    strict_1.default.equal(st.available(T0 + 60 * 60000), 120); // capped
    // Clock behind the last update never removes ore.
    strict_1.default.equal(st.available(T0), 120);
    const st2 = new index_js_1.MineStock(10, T0);
    strict_1.default.equal(st2.take(3, T0), 3);
    strict_1.default.equal(st2.available(T0), 7);
    strict_1.default.equal(st2.take(99, T0), 7); // only what is there
    strict_1.default.equal(st2.available(T0), 0);
    strict_1.default.equal(st2.take(1, T0), 0);
    // Fractional recovery: 30 s = 2.5 ore, take hands out whole ore only.
    strict_1.default.equal(st2.available(T0 + 30000), 2.5);
    strict_1.default.equal(st2.take(3, T0 + 30000), 2);
    const rt = index_js_1.MineStock.deserialize(st2.serialize());
    strict_1.default.equal(rt.available(T0 + 30000), st2.available(T0 + 30000));
    // Garbage → full stock.
    for (const g of [null, undefined, 42, 'x', {}, { ore: 'a' }, { ore: NaN }]) {
        strict_1.default.equal(index_js_1.MineStock.deserialize(g).available(T0), 120, JSON.stringify(g));
    }
    // Valid ore, garbage timestamp: ore kept.
    strict_1.default.equal(index_js_1.MineStock.deserialize({ ore: 33, updatedAt: 'x' }).serialize().ore, 33);
    // Over-cap ore clamps.
    strict_1.default.equal(new index_js_1.MineStock(999, T0).available(T0), 120);
});
// ── 5. Sim flow ────────────────────────────────────────────────────────────
(0, node_test_1.test)('mining: startMine refusals — wrong zone / too far / no energy / parole / busy', () => {
    fakeNow = T0;
    const sim = freshSim();
    sim.setPos(10, 10, 'city'); // wrong zone
    strict_1.default.equal(sim.startMine().ok, false);
    sim.setPos(86, 6, 'city'); // Z05 but too far from the cave
    strict_1.default.equal(sim.myZone(), 'Z05');
    strict_1.default.equal(sim.startMine().ok, false);
    sim.setPos(93.5, 4.5, 'room'); // not the city scene
    strict_1.default.equal(sim.startMine().ok, false);
    atCave(sim);
    sim.getState().stats.energy = 0;
    strict_1.default.equal(sim.startMine().ok, false);
    sim.getState().stats.energy = 95;
    sim.getState().parole = { untilPlaySec: 999999, reason: 'test' };
    strict_1.default.equal(sim.startMine().ok, false);
    sim.getState().parole = null;
    const d = start(sim);
    strict_1.default.equal(d.lv, 1);
    strict_1.default.equal(d.health, 100);
    strict_1.default.equal(d.cap, 120);
    strict_1.default.equal(d.stock, 120);
    strict_1.default.ok(d.field.length >= 14 && d.field.length <= 18);
    strict_1.default.equal(sim.startMine().ok, false); // already mining
    strict_1.default.equal(sim.closeMine(d.id).ok, true);
    strict_1.default.equal(sim.closeMine(d.id).ok, false); // already closed
    strict_1.default.equal(sim.finishHaul(d.id, 0).ok, false); // session gone
});
(0, node_test_1.test)('mining: haul ore → quang in bag, stock down, energy/stamina, XP', () => {
    fakeNow = T0;
    const sim = freshSim();
    atCave(sim);
    const stock = new index_js_1.MineStock(120, T0);
    let changes = 0;
    sim.attachMineStock(stock, () => { changes++; });
    const d = start(sim);
    const idx = fieldIndexOf(sim, d.id, d.field, ['ore1', 'ore2', 'ore3']);
    const S = sim.getState();
    const e0 = S.stats.energy, s0 = S.stats.stamina;
    const h = haul(sim, d.id, idx);
    strict_1.default.ok(h.ore >= 1 && h.ore <= 3);
    strict_1.default.equal(h.cash, 0);
    strict_1.default.equal(S.inv[index_js_1.ORE_ITEM_ID], h.ore);
    strict_1.default.equal(h.oreBag, h.ore);
    strict_1.default.equal(h.stock, 120 - h.ore);
    strict_1.default.equal(S.stats.energy, e0 - 2);
    strict_1.default.equal(S.stats.stamina, s0 - 3);
    strict_1.default.ok(S.jobs.miner.xp >= 5);
    strict_1.default.equal(changes, 1); // onChange fired for the persist hook
});
(0, node_test_1.test)('mining: haul junk → immediate cash; gold → 2 ore + 1000 cash', () => {
    fakeNow = T0;
    const sim = freshSim();
    atCave(sim);
    sim.attachMineStock(new index_js_1.MineStock(120, T0));
    const d = start(sim);
    const S = sim.getState();
    const cash0 = S.cash;
    const jIdx = fieldIndexOf(sim, d.id, d.field, ['stone1', 'stone2', 'stone3', 'wood1', 'wood2', 'bone']);
    const j = haul(sim, d.id, jIdx);
    strict_1.default.equal(j.ore, 0);
    strict_1.default.ok(j.cash >= 50 && j.cash <= 450);
    strict_1.default.equal(S.cash, cash0 + j.cash);
    strict_1.default.equal(j.stock, 120); // junk does not touch the stock
    fakeNow = T0;
    const sim7 = freshSim();
    atCave(sim7);
    setMinerLv(sim7, 7);
    sim7.attachMineStock(new index_js_1.MineStock(120, T0));
    const d7 = start(sim7);
    strict_1.default.equal(d7.lv, 7);
    const gIdx = fieldIndexOf(sim7, d7.id, d7.field, ['gold']);
    const cash7 = sim7.getState().cash;
    const g = haul(sim7, d7.id, gIdx);
    strict_1.default.equal(g.kind, 'gold');
    strict_1.default.equal(g.ore, 2);
    strict_1.default.equal(g.cash, 1000);
    strict_1.default.equal(sim7.getState().cash, cash7 + 1000);
    strict_1.default.equal(sim7.getState().inv[index_js_1.ORE_ITEM_ID], 2);
});
(0, node_test_1.test)('mining: empty pull −1 energy; too-fast refused, session + item kept', () => {
    fakeNow = T0;
    const sim = freshSim();
    atCave(sim);
    const d = start(sim);
    const S = sim.getState();
    // No time advanced: too fast, and the session survives (panel retries).
    const fast = sim.finishHaul(d.id, 0);
    strict_1.default.equal(fast.ok, false);
    strict_1.default.equal(fast.msg, 'Kéo quá nhanh.');
    const e0 = S.stats.energy;
    const h = haul(sim, d.id, -1); // empty pull
    strict_1.default.equal(h.kind, null);
    strict_1.default.equal(h.ore, 0);
    strict_1.default.equal(h.cash, 0);
    strict_1.default.equal(S.stats.energy, e0 - 1);
    // The item refused as too-fast is still there to haul.
    const h2 = haul(sim, d.id, 0);
    strict_1.default.ok(h2.kind !== null);
    strict_1.default.equal(h2.left, d.field.length - 1);
});
(0, node_test_1.test)('mining: taken item re-haul refused; bad index refused; refill resets', () => {
    fakeNow = T0;
    const sim = freshSim();
    atCave(sim);
    const d = start(sim);
    haul(sim, d.id, 0);
    fakeNow += index_js_1.MINE_MIN_MS + 100;
    strict_1.default.equal(sim.finishHaul(d.id, 0).ok, false); // already taken
    fakeNow += index_js_1.MINE_MIN_MS + 100;
    strict_1.default.equal(sim.finishHaul(d.id, 999).ok, false);
    strict_1.default.equal(sim.finishHaul('nope', 0).ok, false);
    strict_1.default.equal(sim.refillMineField('nope').ok, false);
    const r = sim.refillMineField(d.id);
    strict_1.default.equal(r.ok, true);
    const rd = r;
    strict_1.default.ok(rd.field.length >= 14);
    strict_1.default.equal(rd.cap, 120);
    // Refill reset the timer: an instant haul is too fast again.
    strict_1.default.equal(sim.finishHaul(d.id, 0).ok, false);
    const h = haul(sim, d.id, 0); // index 0 haulable again on the new field
    strict_1.default.ok(h.kind !== null);
});
(0, node_test_1.test)('mining: shared stock across two Sims — one drains, the other sees less', () => {
    fakeNow = T0;
    const stock = new index_js_1.MineStock(3, T0);
    const a = freshSim();
    atCave(a);
    a.attachMineStock(stock);
    const b = freshSim();
    atCave(b);
    b.attachMineStock(stock);
    strict_1.default.equal(a.mineSnapshot().stock, 3);
    strict_1.default.equal(b.mineSnapshot().stock, 3);
    const da = start(a);
    // Field ore sum respects the 3-ore stock.
    strict_1.default.ok(da.field.reduce((s, it) => s + index_js_1.MINE_ITEMS[it.kind].ore, 0) <= 3);
    const idx = fieldIndexOf(a, da.id, da.field, ['ore1', 'ore2', 'ore3', 'gold']);
    const h = haul(a, da.id, idx);
    strict_1.default.ok(h.ore >= 1);
    strict_1.default.equal(b.mineSnapshot().stock, 3 - h.ore);
    // Drain the rest directly: B's next field is junk-only.
    stock.take(99, fakeNow);
    const db = start(b);
    strict_1.default.equal(db.stock, 0);
    strict_1.default.ok(db.field.every((it) => index_js_1.MINE_ITEMS[it.kind].ore === 0));
});
(0, node_test_1.test)('mining: haul awards only what the shared stock still has', () => {
    fakeNow = T0;
    const stock = new index_js_1.MineStock(120, T0);
    const sim = freshSim();
    atCave(sim);
    setMinerLv(sim, 7);
    sim.attachMineStock(stock);
    const d = start(sim);
    const idx = fieldIndexOf(sim, d.id, d.field, ['ore3', 'gold', 'ore2']);
    // Another player drains the mine between field generation and haul.
    stock.take(119, fakeNow);
    const h = haul(sim, d.id, idx);
    strict_1.default.equal(h.ore, 1); // only 1 ore was left, whatever the item was
    strict_1.default.equal(sim.getState().inv[index_js_1.ORE_ITEM_ID], 1);
});
(0, node_test_1.test)('mining: smelt 3 quang → 1 kim; refusals (short ore / far / parole / tired)', () => {
    fakeNow = T0;
    const sim = freshSim();
    atCave(sim);
    const S = sim.getState();
    strict_1.default.equal(sim.smeltOre().ok, false); // no ore yet
    S.inv[index_js_1.ORE_ITEM_ID] = 7;
    const e0 = S.stats.energy;
    const r = sim.smeltOre();
    strict_1.default.equal(r.ok, true, r.msg);
    const rd = r;
    strict_1.default.equal(rd.oreBag, 4);
    strict_1.default.equal(rd.kimBag, 1);
    strict_1.default.equal(S.stats.energy, e0 - 2);
    strict_1.default.ok(S.jobs.miner.xp >= 3);
    // Too far / wrong zone.
    sim.setPos(86, 6, 'city');
    strict_1.default.equal(sim.smeltOre().ok, false);
    atCave(sim);
    // Parole.
    S.parole = { untilPlaySec: 999999, reason: 'test' };
    strict_1.default.equal(sim.smeltOre().ok, false);
    S.parole = null;
    // Too tired to smelt (energy 1 < SMELT_ENERGY 2).
    S.stats.energy = 1;
    strict_1.default.equal(sim.smeltOre().ok, false);
    S.stats.energy = 95;
    // Bound ore smelts into bound kim (craft rule).
    S.inv[index_js_1.ORE_ITEM_ID] = 3;
    S.boundInv = { [index_js_1.ORE_ITEM_ID]: 3 };
    strict_1.default.equal(sim.smeltOre().ok, true);
    strict_1.default.equal(S.boundInv.kim, 1);
});
(0, node_test_1.test)('mining: farmSnapshot carries the mine field; protocol entries route', () => {
    fakeNow = T0;
    const sim = freshSim();
    strict_1.default.deepEqual(sim.farmSnapshot().mine, { stock: 120, cap: 120 });
    sim.attachMineStock(new index_js_1.MineStock(42, T0));
    strict_1.default.deepEqual(sim.farmSnapshot().mine, { stock: 42, cap: 120 });
    strict_1.default.deepEqual(index_js_1.ACTION_DEFS.startMine, { method: 'startMine', args: [] });
    strict_1.default.equal(index_js_1.ACTION_DEFS.finishHaul.method, 'finishHaul');
    strict_1.default.deepEqual((0, index_js_1.cleanArgs)(index_js_1.ACTION_DEFS.finishHaul, { id: 'm1', idx: -1 }), { ok: true, args: ['m1', -1] });
    strict_1.default.deepEqual((0, index_js_1.cleanArgs)(index_js_1.ACTION_DEFS.refillMineField, { id: 'm1' }), { ok: true, args: ['m1'] });
    strict_1.default.deepEqual((0, index_js_1.cleanArgs)(index_js_1.ACTION_DEFS.closeMine, { id: 'm1' }), { ok: true, args: ['m1'] });
    strict_1.default.deepEqual(index_js_1.ACTION_DEFS.smeltOre, { method: 'smeltOre', args: [] });
    strict_1.default.equal((0, index_js_1.cleanArgs)(index_js_1.ACTION_DEFS.finishHaul, { id: 'm1' }).ok, false);
});
