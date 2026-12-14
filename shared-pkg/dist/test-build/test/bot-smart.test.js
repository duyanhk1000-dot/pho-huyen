"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ============================================================================
// NPC smartness (options 1+2, 2026-12-03) + TIPS catalog.
// - Option 1: needs-based AI — utility scoring picks Eat/Work/Rest/Wander,
//   bots walk to purposeful POIs, needs decay, activities pay off, bot cash
//   never touches the player economy.
// - Option 2: memory/relationships — pickpocket grudge (set/decay/refusal),
//   rel ≥ 30 bot-card tip perk.
// - TIPS: context firing, per-tip 1-day cooldown, deterministic 25% gate,
//   and every stated number checked against the mechanic it describes.
// Run: npm test (in packages/shared).
// ============================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const world_js_1 = require("../src/world.js");
const tips_js_1 = require("../src/tips.js");
const items_js_1 = require("../src/items.js");
const jobs_js_1 = require("../src/jobs.js");
const p2ptrade_js_1 = require("../src/p2ptrade.js");
const T0 = 1700000000000;
function freshSim() {
    const sim = new index_js_1.Sim({ now: () => T0 });
    sim.newState('Test');
    const S = sim.getState();
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
    return sim;
}
/** Set the game clock to a day/hour (day 1-based, hour float). */
function setClock(sim, day, hour) {
    sim.getState().clock = (day - 1) * 1440 + hour * 60;
}
function botOf(sim, id) {
    const b = sim.botsRoster().find((x) => x.id === id);
    strict_1.default.ok(b, 'bot ' + id + ' must exist');
    return b;
}
/** A spot where crime is allowed: a POI in a zone whose TYPE is not safe
 * (pickpocket refuses in safe zones — canCrimeHere). */
function nonSafeSpot() {
    const z = world_js_1.ZONES.find((zz) => !world_js_1.ZONE_SAFE.has(zz.type));
    const p = world_js_1.POI_LIST.find((q) => q.zone === z.id);
    return { x: p.x, y: p.y };
}
function baseCtx(over = {}) {
    return { hour: 12, rush: false, rain: false, flooded: false, dow: 0, day: 1, lowStats: false, ...over };
}
function withMockRandom(value, fn) {
    const orig = Math.random;
    Math.random = () => value;
    try {
        return fn();
    }
    finally {
        Math.random = orig;
    }
}
// ── Option 1: scoring ───────────────────────────────────────────────────────
(0, node_test_1.test)('bot-smart: scoring picks Eat when hungry, Work when broke, Rest when tired, Wander when fine', () => {
    // Hungry (hour 15, no meal bonus): eat 90 wins.
    strict_1.default.equal((0, index_js_1.pickBotGoal)((0, index_js_1.scoreBotGoals)(20, 80, 50000, 'Shipper', 15), null), 'eat');
    strict_1.default.equal((0, index_js_1.scoreBotGoals)(20, 80, 50000, 'Shipper', 15).eat, 90);
    // ...and at a meal hour (12h is the 11–13h window) eat gets +15.
    strict_1.default.equal((0, index_js_1.scoreBotGoals)(20, 80, 50000, 'Shipper', 12).eat, 105);
    // Broke: work 80 wins (hunger fine, energy fine).
    strict_1.default.equal((0, index_js_1.pickBotGoal)((0, index_js_1.scoreBotGoals)(80, 80, 10000, 'Shipper', 10), null), 'work');
    // Tired: rest 85 wins.
    strict_1.default.equal((0, index_js_1.pickBotGoal)((0, index_js_1.scoreBotGoals)(80, 10, 50000, 'Shipper', 12), null), 'rest');
    // All fine: wander 25 is the only score.
    const s = (0, index_js_1.scoreBotGoals)(80, 80, 50000, 'Shipper', 12);
    strict_1.default.deepEqual(s, { eat: 0, work: 0, rest: 0, wander: 25 });
    strict_1.default.equal((0, index_js_1.pickBotGoal)(s, null), 'wander');
    // 'Dạo phố' bots never work, however broke.
    strict_1.default.equal((0, index_js_1.scoreBotGoals)(80, 80, 5000, 'Dạo phố', 10).work, 0);
    strict_1.default.equal((0, index_js_1.pickBotGoal)((0, index_js_1.scoreBotGoals)(80, 80, 5000, 'Dạo phố', 10), null), 'wander');
    // Too broke to eat: eat scores 0, work gets +15 so the bot earns first.
    const broke = (0, index_js_1.scoreBotGoals)(20, 80, 10000, 'Shipper', 10);
    strict_1.default.equal(broke.eat, 0);
    strict_1.default.equal(broke.work, 110); // 80 + 15 day bonus + 15 broke bonus
});
(0, node_test_1.test)('bot-smart: time of day shifts the scores (meal hours, day work, night rest)', () => {
    // Meal hours: hunger 50 → eat 55 + 15.
    strict_1.default.equal((0, index_js_1.scoreBotGoals)(50, 80, 50000, 'Shipper', 8).eat, 70);
    strict_1.default.equal((0, index_js_1.scoreBotGoals)(50, 80, 50000, 'Shipper', 15).eat, 55);
    // Day work bonus: cash 30k → work 45 + 15 in the day, 45 at night.
    strict_1.default.equal((0, index_js_1.scoreBotGoals)(80, 80, 30000, 'Shipper', 10).work, 60);
    strict_1.default.equal((0, index_js_1.scoreBotGoals)(80, 80, 30000, 'Shipper', 22).work, 45);
    // Night rest bonus: energy 30 → rest 40 + 20 at night.
    strict_1.default.equal((0, index_js_1.scoreBotGoals)(80, 30, 50000, 'Shipper', 23).rest, 60);
    strict_1.default.equal((0, index_js_1.scoreBotGoals)(80, 30, 50000, 'Shipper', 12).rest, 40);
});
(0, node_test_1.test)('bot-smart: tie keeps the current goal, otherwise eat > work > rest > wander', () => {
    strict_1.default.equal((0, index_js_1.pickBotGoal)({ eat: 50, work: 50, rest: 0, wander: 25 }, 'work'), 'work');
    strict_1.default.equal((0, index_js_1.pickBotGoal)({ eat: 50, work: 50, rest: 0, wander: 25 }, 'eat'), 'eat');
    strict_1.default.equal((0, index_js_1.pickBotGoal)({ eat: 50, work: 50, rest: 0, wander: 25 }, null), 'eat');
    strict_1.default.equal((0, index_js_1.pickBotGoal)({ eat: 0, work: 0, rest: 0, wander: 25 }, null), 'wander');
});
// ── Option 1: botsTick behaviour ────────────────────────────────────────────
(0, node_test_1.test)('bot-smart: a hungry bot walks to a food POI to eat (scored, not random)', () => {
    const sim = freshSim();
    setClock(sim, 1, 12);
    strict_1.default.equal(sim.stageBot('b1', { hunger: 10, energy: 80, cash: 50000, wait: 0, moving: false, goal: null }), true);
    sim.botsTick(0.1);
    const b1 = botOf(sim, 'b1');
    strict_1.default.equal(b1.goal, 'eat');
    strict_1.default.equal(b1.moving, true);
    const tgt = world_js_1.POI_MAP[b1.tgtKey];
    strict_1.default.ok(tgt, 'eat target must be a real POI');
    strict_1.default.ok(world_js_1.BOT_FOOD_POI_TYPES.includes(tgt.type), 'eat target must be a food POI, got ' + tgt.type);
});
(0, node_test_1.test)('bot-smart: a broke bot walks to its job POI to work; a tired bot rests in the park/plaza', () => {
    const sim = freshSim();
    setClock(sim, 1, 10);
    // b1 Shipper, broke → work at the bus station.
    strict_1.default.equal(sim.stageBot('b1', { hunger: 80, energy: 80, cash: 10000, wait: 0, moving: false, goal: null }), true);
    sim.botsTick(0.1);
    const b1 = botOf(sim, 'b1');
    strict_1.default.equal(b1.goal, 'work');
    strict_1.default.equal(b1.tgtKey, world_js_1.BOT_JOB_POI.Shipper);
    // b4 farmer, tired → rest in Z32/Z12.
    strict_1.default.equal(sim.stageBot('b4', { hunger: 80, energy: 10, cash: 50000, wait: 0, moving: false, goal: null }), true);
    sim.botsTick(0.1);
    const b4 = botOf(sim, 'b4');
    strict_1.default.equal(b4.goal, 'rest');
    strict_1.default.ok(['Z32', 'Z12'].includes(world_js_1.POI_MAP[b4.tgtKey].zone), 'rest target must be park/plaza, got ' + world_js_1.POI_MAP[b4.tgtKey].zone);
});
(0, node_test_1.test)('bot-smart: activity effects apply when the dwell ends (eat +30/−15k, work +wage, rest +40)', () => {
    const sim = freshSim();
    setClock(sim, 1, 12);
    // Eat: hunger 10 → ~40, cash 50000 → 35000 (BOT_EAT_PRICE = banhmi price).
    strict_1.default.equal(index_js_1.BOT_EAT_PRICE, items_js_1.ITEMS.banhmi.p);
    sim.stageBot('b1', { hunger: 10, energy: 80, cash: 50000, wait: 0.05, moving: false, goal: 'eat' });
    sim.botsTick(0.1);
    let b1 = botOf(sim, 'b1');
    strict_1.default.ok(Math.abs(b1.hunger - 40) < 0.1, 'hunger after eat ≈ 40, got ' + b1.hunger);
    strict_1.default.equal(b1.cash, 35000);
    // Work: Shipper wage 25k.
    sim.stageBot('b1', { hunger: 80, energy: 80, cash: 10000, wait: 0.05, moving: false, goal: 'work' });
    sim.botsTick(0.1);
    b1 = botOf(sim, 'b1');
    strict_1.default.equal(b1.cash, 10000 + world_js_1.BOT_WAGE.Shipper);
    // Rest: energy 10 → ~50.
    sim.stageBot('b4', { hunger: 80, energy: 10, cash: 50000, wait: 0.05, moving: false, goal: 'rest' });
    sim.botsTick(0.1);
    const b4 = botOf(sim, 'b4');
    strict_1.default.ok(Math.abs(b4.energy - 50) < 0.1, 'energy after rest ≈ 50, got ' + b4.energy);
});
(0, node_test_1.test)('bot-smart: needs decay by game clock (−3 hunger, −2 energy per game-hour)', () => {
    const sim = freshSim();
    sim.stageBot('b1', { hunger: 80, energy: 80, cash: 50000, wait: 10000, moving: false, goal: null });
    sim.botsTick(60); // 60 real-sec ≈ 60 game-min = 1 game-hour
    const b1 = botOf(sim, 'b1');
    strict_1.default.ok(Math.abs(b1.hunger - 77) < 0.01, 'hunger 80 − 3 = 77, got ' + b1.hunger);
    strict_1.default.ok(Math.abs(b1.energy - 78) < 0.01, 'energy 80 − 2 = 78, got ' + b1.energy);
    strict_1.default.equal(b1.goal, null, 'no decision while still dwelling');
});
(0, node_test_1.test)('bot-smart: bot cash never touches the player economy (no ledger, no cash move)', () => {
    const sim = freshSim();
    setClock(sim, 1, 12);
    const S = sim.getState();
    const cash0 = S.cash, bank0 = S.bank;
    const snk0 = JSON.stringify(S.econ.snk);
    // Force a full work cycle + an eat cycle, then let bots run for a while.
    sim.stageBot('b1', { hunger: 10, energy: 80, cash: 10000, wait: 0.05, moving: false, goal: 'work' });
    sim.botsTick(0.1);
    sim.stageBot('b1', { hunger: 10, energy: 80, cash: 50000, wait: 0.05, moving: false, goal: 'eat' });
    sim.botsTick(0.1);
    for (let i = 0; i < 600; i++)
        sim.botsTick(1);
    strict_1.default.equal(S.cash, cash0, 'player cash untouched by bot activity');
    strict_1.default.equal(S.bank, bank0, 'player bank untouched by bot activity');
    strict_1.default.equal(JSON.stringify(S.econ.snk), snk0, 'no econ sink entries from bots');
});
(0, node_test_1.test)('bot-smart: bot budget invariant — 1M/day split 500k+500k; wages fit inside it', () => {
    const sim = freshSim();
    const S = sim.getState();
    strict_1.default.equal(index_js_1.CFG.botBudgetPerDay, 1000000);
    strict_1.default.equal(S.bizBudget + S.mkBudget, index_js_1.CFG.botBudgetPerDay);
    strict_1.default.equal(S.bizBudget, 500000);
    strict_1.default.equal(S.mkBudget, 500000);
    // Every job POI exists; every wage job is a real bot job; wages are sane.
    for (const [job, key] of Object.entries(world_js_1.BOT_JOB_POI)) {
        strict_1.default.ok(world_js_1.POI_MAP[key], 'job POI ' + key + ' for ' + job + ' must exist');
        strict_1.default.ok(world_js_1.BOTS.some((b) => b.job === job), 'job ' + job + ' must be a real bot job');
    }
    for (const t of world_js_1.BOT_FOOD_POI_TYPES) {
        strict_1.default.ok(world_js_1.POI_LIST.some((p) => p.type === t), 'food POI type ' + t + ' must exist');
    }
    const dailyWages = Object.values(world_js_1.BOT_WAGE).reduce((a, b) => a + b, 0) * 3; // 3 shifts/day
    strict_1.default.ok(dailyWages > 0 && dailyWages <= index_js_1.CFG.botBudgetPerDay, '10 bots × ~3 shifts/day earn ' + dailyWages + ' — inside the 1M/day budget');
});
// ── Option 2: grudge ────────────────────────────────────────────────────────
(0, node_test_1.test)('bot-smart: successful pickpocket on a bot sets a 3-day grudge (peds have no memory)', () => {
    const sim = freshSim();
    setClock(sim, 1, 12);
    const spot = nonSafeSpot();
    sim.setPos(spot.x, spot.y, 'city'); // crime needs a non-safe zone
    const r = withMockRandom(0.001, () => sim.pickpocket('b1'));
    strict_1.default.equal(r.ok, true, 'forced pickpocket must succeed: ' + r.msg);
    const g = sim.grudgeOf('b1');
    strict_1.default.ok(g, 'grudge must be set');
    strict_1.default.equal(g.untilDay, sim.day() + 3);
    strict_1.default.equal(g.count, 1);
    // A ped victim leaves no grudge.
    withMockRandom(0.001, () => sim.pickpocket('p3'));
    strict_1.default.equal(sim.grudgeOf('p3'), null);
    strict_1.default.equal(sim.getState().social.grudge?.['p3'], undefined);
});
(0, node_test_1.test)('bot-smart: grudge refuses gift/date/DM/trade and shows on the bot card', () => {
    const sim = freshSim();
    setClock(sim, 1, 12);
    const S = sim.getState();
    const spot = nonSafeSpot();
    sim.setPos(spot.x, spot.y, 'city');
    withMockRandom(0.001, () => sim.pickpocket('b1'));
    // Befriend first (85% accept — mocked random accepts at once).
    strict_1.default.equal(withMockRandom(0.001, () => sim.friendReq('b1')).ok, true);
    strict_1.default.ok(S.social.friends.includes('b1'));
    S.inv.hoa = 1;
    strict_1.default.equal(sim.gift('b1', 'hoa').ok, false, 'gift refused while grudging');
    strict_1.default.match(sim.gift('b1', 'hoa').msg, /giận/);
    strict_1.default.equal(sim.dateStart('b1').ok, false, 'date refused while grudging');
    strict_1.default.equal(sim.sendChat('dm', 'chào bạn', 'b1').ok, false, 'DM refused while grudging');
    strict_1.default.equal(sim.tradeCommit({ id: 'b1', name: 'MinhShipper', inv: { banhmi: 2 } }, { cash: 0, items: {} }, { cash: 0, items: {} }).ok, false, 'bot trade refused while grudging');
    // The card shows the grudge + cold line, and no tip at rel 0.
    const snap = sim.botCardSnapshot('b1');
    strict_1.default.equal(snap.grudge, true);
    strict_1.default.ok(snap.coldLine && world_js_1.GRUDGE_COLD_LINES.includes(snap.coldLine));
    strict_1.default.equal(snap.tip, undefined);
});
(0, node_test_1.test)('bot-smart: grudge expires after 3 game days and renews on a repeat pickpocket', () => {
    const sim = freshSim();
    setClock(sim, 1, 12);
    const S = sim.getState();
    const spot = nonSafeSpot();
    sim.setPos(spot.x, spot.y, 'city');
    withMockRandom(0.001, () => sim.pickpocket('b1'));
    strict_1.default.equal(sim.grudgeOf('b1').count, 1);
    // Repeat the next day: clear the 5-min per-victim cooldown (harness staging).
    setClock(sim, 2, 12);
    S.crimeCd = {};
    withMockRandom(0.001, () => sim.pickpocket('b1'));
    const g2 = sim.grudgeOf('b1');
    strict_1.default.equal(g2.count, 2, 'repeat pickpocket increments the count');
    strict_1.default.equal(g2.untilDay, sim.day() + 3, 'repeat pickpocket renews the 3 days');
    // Past untilDay the grudge is gone (lazy expiry deletes the entry).
    setClock(sim, 6, 12);
    strict_1.default.equal(sim.grudgeOf('b1'), null);
    strict_1.default.equal(S.social.grudge?.['b1'], undefined);
    // And the gift works again.
    withMockRandom(0.001, () => sim.friendReq('b1'));
    S.inv.hoa = 1;
    strict_1.default.equal(sim.gift('b1', 'hoa').ok, true, 'gift works again after expiry: ' + sim.gift('b1', 'hoa').msg);
});
// ── Option 2: rel perk (bot-card tip) ───────────────────────────────────────
(0, node_test_1.test)('bot-smart: rel ≥ 30 shows a deterministic bot-card tip; below 30 shows none', () => {
    const sim = freshSim();
    setClock(sim, 3, 12);
    sim.rel('b1').score = 29;
    strict_1.default.equal(sim.botCardSnapshot('b1').tip, undefined);
    sim.rel('b1').score = 30;
    const snap = sim.botCardSnapshot('b1');
    strict_1.default.equal(snap.relTitle, 'Thân thiết');
    strict_1.default.ok(typeof snap.tip === 'string' && snap.tip.length > 0, 'rel 30 must show a tip');
    strict_1.default.equal(snap.tip, (0, tips_js_1.tipForBotCard)('b1', sim.day()), 'card tip is the deterministic bot+day tip');
    strict_1.default.equal((0, tips_js_1.tipForBotCard)('b1', 3), (0, tips_js_1.tipForBotCard)('b1', 3), 'same bot+day → same tip');
});
// ── TIPS: context + cooldown ────────────────────────────────────────────────
(0, node_test_1.test)('bot-smart: tips fire only in the right context', () => {
    const rushRain = baseCtx({ hour: 7.5, rush: true, rain: true });
    const sunnyNoon = baseCtx({ hour: 12 });
    // Shipper rush/rain tip: only when rushing or raining.
    strict_1.default.ok((0, tips_js_1.tipsForBot)('b1', rushRain, {}).some((t) => t.id === 'tip_rush_rain'));
    strict_1.default.ok(!(0, tips_js_1.tipsForBot)('b1', sunnyNoon, {}).some((t) => t.id === 'tip_rush_rain'));
    strict_1.default.ok((0, tips_js_1.tipsForBot)('b1', baseCtx({ rain: true }), {}).some((t) => t.id === 'tip_motorbike'));
    strict_1.default.ok(!(0, tips_js_1.tipsForBot)('b1', sunnyNoon, {}).some((t) => t.id === 'tip_motorbike'));
    // Designer contest tip: before the weekend only.
    strict_1.default.ok((0, tips_js_1.tipsForBot)('b6', baseCtx({ dow: 2 }), {}).some((t) => t.id === 'tip_design'));
    strict_1.default.ok(!(0, tips_js_1.tipsForBot)('b6', baseCtx({ dow: 5 }), {}).some((t) => t.id === 'tip_design'));
    // Fair tip: Fri–Sun, any bot.
    strict_1.default.ok((0, tips_js_1.tipsForBot)('b8', baseCtx({ dow: 5 }), {}).some((t) => t.id === 'tip_fair'));
    strict_1.default.ok(!(0, tips_js_1.tipsForBot)('b8', baseCtx({ dow: 2 }), {}).some((t) => t.id === 'tip_fair'));
    // Arrow tip: new players only.
    strict_1.default.ok((0, tips_js_1.tipsForBot)('b8', baseCtx({ day: 2 }), {}).some((t) => t.id === 'tip_arrow'));
    strict_1.default.ok(!(0, tips_js_1.tipsForBot)('b8', baseCtx({ day: 4 }), {}).some((t) => t.id === 'tip_arrow'));
    // Eat/sleep tip: only when the player's stats are low, only b2/b3.
    strict_1.default.ok((0, tips_js_1.tipsForBot)('b2', baseCtx({ lowStats: true }), {}).some((t) => t.id === 'tip_eat_sleep'));
    strict_1.default.ok(!(0, tips_js_1.tipsForBot)('b2', baseCtx({ lowStats: false }), {}).some((t) => t.id === 'tip_eat_sleep'));
    strict_1.default.ok(!(0, tips_js_1.tipsForBot)('b1', baseCtx({ lowStats: true }), {}).some((t) => t.id === 'tip_eat_sleep'));
    // Dialog-only tips never surface in chat.
    strict_1.default.ok(!(0, tips_js_1.tipsForBot)('b1', rushRain, {}).some((t) => t.id === 'tip_live'));
    strict_1.default.ok(!(0, tips_js_1.tipsForBot)('b1', rushRain, {}).some((t) => t.id === 'tip_bank'));
    strict_1.default.ok(!(0, tips_js_1.tipsForBot)('b1', rushRain, {}).some((t) => t.id === 'tip_rent'));
});
(0, node_test_1.test)('bot-smart: a tip respects its 1-game-day cooldown', () => {
    const ctx = baseCtx({ hour: 7.5, rush: true, rain: true, day: 5 });
    const before = (0, tips_js_1.tipsForBot)('b1', ctx, {});
    strict_1.default.ok(before.some((t) => t.id === 'tip_rush_rain'));
    const after = (0, tips_js_1.tipsForBot)('b1', ctx, { tip_rush_rain: 5 });
    strict_1.default.ok(!after.some((t) => t.id === 'tip_rush_rain'), 'same-day repeat is cooled down');
    const nextDay = (0, tips_js_1.tipsForBot)('b1', { ...ctx, day: 6 }, { tip_rush_rain: 5 });
    strict_1.default.ok(nextDay.some((t) => t.id === 'tip_rush_rain'), 'next day the tip is fresh again');
});
(0, node_test_1.test)('bot-smart: pickTipForBot is deterministic (no RNG) and picks at most one tip', () => {
    const ctx = baseCtx({ hour: 7.5, rush: true, rain: true, day: 7 });
    const a = (0, tips_js_1.pickTipForBot)('b1', ctx, {});
    const b = (0, tips_js_1.pickTipForBot)('b1', ctx, {});
    strict_1.default.deepEqual(a, b, 'same bot+context+day → same pick');
    if (a)
        strict_1.default.ok((0, tips_js_1.tipsForBot)('b1', ctx, {}).some((t) => t.id === a.id));
    // The 25% gate is hash-based: over many days each tip passes ~1/4 of days.
    let passes = 0;
    for (let d = 1; d <= 40; d++) {
        if ((0, index_js_1.strHash)('b1:tip_rush_rain:' + d) % 4 === 0)
            passes++;
    }
    strict_1.default.ok(passes >= 5 && passes <= 16, 'gate passes ~25% of days, got ' + passes + '/40');
});
// ── TIPS: live chatTick integration ──────────────────────────────────────────
/** Drive chatTick until a line fires, collecting onChat lines (bounded). */
function collectChat(sim, seconds) {
    const lines = [];
    sim.setCallbacks({ onChat: (_ch, _who, txt) => { lines.push(txt); } });
    for (let i = 0; i < seconds; i++)
        sim.chatTick(1);
    return lines;
}
(0, node_test_1.test)('bot-smart: chatTick shares a contextual tip (shipper rush/rain tip in the rain)', () => {
    const sim = freshSim();
    // Find a day where the deterministic 25% gate passes for b1's rush tip.
    const day = Array.from({ length: 30 }, (_, i) => i + 4)
        .find((d) => (0, index_js_1.strHash)('b1:tip_rush_rain:' + d) % 4 === 0);
    strict_1.default.ok(day, 'some day in 4..33 must pass the hash gate');
    setClock(sim, day, 7.5); // rush hour
    sim.getState().weather = 'rain';
    const b1 = botOf(sim, 'b1');
    sim.setPos(b1.x, b1.y, 'city');
    const lines = collectChat(sim, 600);
    const tip = tips_js_1.TIPS.find((t) => t.id === 'tip_rush_rain');
    strict_1.default.ok(lines.includes(tip.text), 'rush/rain tip must surface in chat, got: ' + JSON.stringify(lines.slice(0, 8)));
    // And it fires at most once that day (cooldown).
    strict_1.default.equal(lines.filter((l) => l === tip.text).length, 1, 'one tip per day, not spammed');
});
(0, node_test_1.test)('bot-smart: chatTick never shares an out-of-context tip (sunny midday, Saturday)', () => {
    const sim = freshSim();
    setClock(sim, 6, 12); // day 6 = Saturday, midday, sunny
    sim.getState().weather = 'sun';
    const b1 = botOf(sim, 'b1');
    sim.setPos(b1.x, b1.y, 'city');
    const lines = collectChat(sim, 600);
    strict_1.default.ok(lines.length > 0, 'chat must still fire normally');
    const rushTip = tips_js_1.TIPS.find((t) => t.id === 'tip_rush_rain').text;
    const designTip = tips_js_1.TIPS.find((t) => t.id === 'tip_design').text;
    strict_1.default.ok(!lines.includes(rushTip), 'no rush tip on a sunny midday');
    strict_1.default.ok(!lines.includes(designTip), 'no design tip on Saturday (pre-weekend only)');
});
(0, node_test_1.test)('bot-smart: chatTick grudge gossip — a grudging bot talks cold about the player', () => {
    const sim = freshSim();
    setClock(sim, 1, 12);
    const S = sim.getState();
    S.social.grudge = { b1: { untilDay: 4, count: 1 } };
    const b1 = botOf(sim, 'b1');
    sim.setPos(b1.x, b1.y, 'city');
    const lines = collectChat(sim, 600);
    const cold = world_js_1.GRUDGE_GOSSIP.map((g) => g.replace('{name}', 'Test'));
    strict_1.default.ok(lines.some((l) => cold.includes(l)), 'a grudge gossip line must appear, got: ' + JSON.stringify(lines.slice(0, 8)));
});
// ── TIPS: every stated number matches the code ──────────────────────────────
(0, node_test_1.test)('bot-smart: numbers — direct sell 70% is the protocol fixed pct', () => {
    strict_1.default.equal(index_js_1.DIRECT_SELL_PCT, 0.7);
    strict_1.default.equal(index_js_1.ACTION_DEFS.sellNPC.fixed.pct, index_js_1.DIRECT_SELL_PCT, 'protocol fixed pct and tip share one constant');
    const tip = tips_js_1.TIPS.find((t) => t.id === 'tip_sell_direct');
    strict_1.default.ok(tip.text.includes('70%'));
    // The payout really is buyPrice at that pct (demand 1, no buffs).
    const sim = freshSim();
    const S = sim.getState();
    S.inv.rau = 1;
    const cash0 = S.cash;
    const r = sim.sellNPC('rau', 1, index_js_1.DIRECT_SELL_PCT);
    strict_1.default.equal(r.ok, true, r.msg);
    strict_1.default.equal(S.cash - cash0, sim.buyPrice('rau', index_js_1.DIRECT_SELL_PCT));
});
(0, node_test_1.test)('bot-smart: numbers — haggle limits are the live hagStart limits', () => {
    // lim is session-private, so the bounds are pinned behaviourally through
    // hagOffer: sell accepts m ≤ lim (lim ∈ [1.05, 1.15]), buy accepts
    // m ≥ lim (lim ∈ [0.78, 0.92]). A success locks the item for the day
    // (hgOk flag), so each accepting probe uses a fresh item.
    const sim = freshSim();
    const S = sim.getState();
    const items = ['rau', 'cachua', 'dua', 'ot', 'bi', 'caro', 'cachep', 'banhmi', 'nuocmia', 'go'];
    for (const id of items)
        S.inv[id] = 1;
    // Sell floor: offer 1.05 is always accepted (lim ≥ 1.05, always).
    items.forEach((id) => {
        const s = sim.hagStart('sell', id, 1);
        strict_1.default.equal(s.ok, true, s.msg);
        strict_1.default.equal(sim.hagOffer(s.sid, 1.05).ok, true, 'sell 1.05 must always accept (lim ≥ 1.05)');
    });
    // Sell ceiling: offer 1.16 is always refused (lim ≤ 1.15, always).
    // Rejections set no hgOk flag, but the probe item must not have been
    // haggled successfully before — use fresh seed items, never accepted.
    S.inv.hat_rau = 1;
    for (let i = 0; i < 10; i++) {
        const s = sim.hagStart('sell', 'hat_rau', 1);
        strict_1.default.equal(s.ok, true, s.msg);
        strict_1.default.equal(sim.hagOffer(s.sid, 1.16).ok, false, 'sell 1.16 must always refuse (lim ≤ 1.15)');
    }
    // Buy ceiling: offer 0.92 is always accepted (lim ≤ 0.92, always).
    items.forEach((id) => {
        const s = sim.hagStart('buy', id, 1);
        strict_1.default.equal(s.ok, true, s.msg);
        strict_1.default.equal(sim.hagOffer(s.sid, 0.92).ok, true, 'buy 0.92 must always accept (lim ≤ 0.92)');
    });
    // Buy floor: offer 0.77 is always refused (lim ≥ 0.78, always).
    // Same fresh-item rule as the sell ceiling probe.
    for (let i = 0; i < 10; i++) {
        const s = sim.hagStart('buy', 'hat_cachua', 1);
        strict_1.default.equal(s.ok, true, s.msg);
        strict_1.default.equal(sim.hagOffer(s.sid, 0.77).ok, false, 'buy 0.77 must always refuse (lim ≥ 0.78)');
    }
    const tip = tips_js_1.TIPS.find((t) => t.id === 'tip_haggle');
    strict_1.default.ok(tip.text.includes('105–115%') && tip.text.includes('78–92%'));
    // And the constants the tip text is built from are those exact bounds.
    strict_1.default.equal(index_js_1.HAG_SELL_MIN, 1.05);
    strict_1.default.equal(index_js_1.HAG_SELL_MAX, 1.15);
    strict_1.default.equal(index_js_1.HAG_BUY_MIN, 0.78);
    strict_1.default.equal(index_js_1.HAG_BUY_MIN + index_js_1.HAG_BUY_SPAN, 0.92);
});
(0, node_test_1.test)('bot-smart: numbers — morning market +12%, midday 1.0, late −8%', () => {
    const sim = freshSim();
    setClock(sim, 1, 8);
    strict_1.default.equal(sim.marketMul(), 1.12);
    setClock(sim, 1, 15);
    strict_1.default.equal(sim.marketMul(), 1);
    setClock(sim, 1, 19);
    strict_1.default.equal(sim.marketMul(), 0.92);
    const tip = tips_js_1.TIPS.find((t) => t.id === 'tip_fish_sell');
    strict_1.default.ok(tip.text.includes('5h–11h') && tip.text.includes('+12%'));
});
(0, node_test_1.test)('bot-smart: numbers — bank interest 0.8%/day capped at 5M; rent 10k/day (Bà Lan)', () => {
    const sim = freshSim();
    const S = sim.getState();
    S.bank = 1000000;
    strict_1.default.equal(sim.interestPreview(), 8000);
    S.bank = 10000000;
    strict_1.default.equal(sim.interestPreview(), 40000, 'interest capped at 5M balance');
    strict_1.default.equal(index_js_1.CFG.interestRate, 0.008);
    strict_1.default.equal(index_js_1.CFG.interestCap, 5000000);
    strict_1.default.equal(index_js_1.CFG.rentPerDay, 30000, 'CFG base stays 30k — the apartment still scales from it (1.8x = 54k)');
    strict_1.default.equal(index_js_1.BALAN_RENT_PER_DAY, 10000, 'Bà Lan fixed 10k/day (user order 2026-12-04 21:40)');
    const ti = tips_js_1.TIPS.find((t) => t.id === 'tip_interest');
    strict_1.default.ok(ti.text.includes('0,8%') && ti.text.includes((0, index_js_1.fm)(5000000)));
    const tr = tips_js_1.TIPS.find((t) => t.id === 'tip_rent');
    strict_1.default.ok(tr.text.includes((0, index_js_1.fm)(10000)));
});
(0, node_test_1.test)('bot-smart: numbers — wealth tax 0.2%/day above 10M; faint 50k; eff floor 55%', () => {
    strict_1.default.equal(index_js_1.WEALTH_TAX.rate, 0.002);
    strict_1.default.equal(index_js_1.WEALTH_TAX.threshold, 10000000);
    const tw = tips_js_1.TIPS.find((t) => t.id === 'tip_wealth_tax');
    strict_1.default.ok(tw.text.includes((0, index_js_1.fm)(10000000)) && tw.text.includes('0,2%'));
    strict_1.default.equal(index_js_1.FAINT_FEE, 50000);
    const sim = freshSim();
    const S = sim.getState();
    Object.assign(S.stats, { hunger: 10, thirst: 10, energy: 10, mood: 10, health: 10, hygiene: 10 });
    strict_1.default.equal(sim.eff(), index_js_1.EFF_FLOOR, 'all stats < 20 → efficiency floor');
    Object.assign(S.stats, { hunger: 100, thirst: 100, energy: 100, mood: 100, health: 100, hygiene: 100 });
    strict_1.default.equal(sim.eff(), 1);
    const tf = tips_js_1.TIPS.find((t) => t.id === 'tip_faint');
    strict_1.default.ok(tf.text.includes((0, index_js_1.fm)(50000)) && tf.text.includes('55%'));
});
(0, node_test_1.test)('bot-smart: numbers — shipper pay: rush ×1.3, rain ×1.25, vehicle ×2/×1.3', () => {
    const sim = freshSim();
    setClock(sim, 1, 7.5);
    strict_1.default.equal(sim.rushMul(), 1.3);
    setClock(sim, 1, 12);
    strict_1.default.equal(sim.rushMul(), 1);
    // Behavioural: a rigged delivery pays fee × vehicle × rain exactly.
    const S = sim.getState();
    const toKey = world_js_1.POI_LIST.find((p) => p.type === 'house').key;
    const pos = (0, world_js_1.poiPos)(toKey);
    sim.setPos(pos.x, pos.y, 'city');
    const mkOrder = (n) => {
        S.ship.orders = [{
                id: 'o' + n, from: 'bus', to: toKey, fromName: 'Bến xe', toName: 'Nhà',
                dist: 20, fee: 10000, tip: 0, rush: false, limit: 600, state: 'toDrop',
                expires: T0 + 9 * 60000, t0: T0 - 120000,
            }];
        S.ship.active = 'o' + n;
    };
    setClock(sim, 1, 12);
    S.weather = 'sun';
    mkOrder(1);
    strict_1.default.equal(sim.deliver().ok, true);
    strict_1.default.equal(S.cash, 510000, 'on foot, sunny midday: fee × 1');
    S.inv.xemay = 1;
    mkOrder(2);
    strict_1.default.equal(sim.deliver().ok, true);
    strict_1.default.equal(S.cash, 530000, 'motorbike: fee × 2');
    delete S.inv.xemay;
    S.weather = 'rain';
    mkOrder(3);
    strict_1.default.equal(sim.deliver().ok, true);
    strict_1.default.equal(S.cash, 542500, 'rain: fee × 1.25');
});
(0, node_test_1.test)('bot-smart: numbers — pawn 45% + 10% fee in 3 days; swap 4/day (6 weekends)', () => {
    const sim = freshSim();
    strict_1.default.equal(sim.pawnValue('cancau'), Math.floor(items_js_1.ITEMS.cancau.p * 0.45));
    strict_1.default.equal(sim.pawnValue('cancau'), 36000);
    const tp = tips_js_1.TIPS.find((t) => t.id === 'tip_pawn');
    strict_1.default.ok(tp.text.includes('45%') && tp.text.includes('3 ngày'));
    // Weekday swaps: 4 offers; buy prices 0.55–0.70× ref, sell 0.8–1.1× ref.
    setClock(sim, 1, 12); // day 1 = Monday
    const swaps = sim.swaps();
    strict_1.default.equal(swaps.length, 4);
    for (const o of swaps) {
        const ref = items_js_1.ITEMS[o.item].p * o.q;
        if (o.type === 'buy')
            strict_1.default.ok(o.price >= Math.floor(ref * 0.55 / 500) * 500 && o.price <= Math.floor(ref * 0.70 / 500) * 500, 'swap buy in range');
        if (o.type === 'sell')
            strict_1.default.ok(o.price >= Math.round(ref * 0.8 / 500) * 500 && o.price <= Math.round(ref * 1.1 / 500) * 500, 'swap sell in range');
    }
    // Saturday: 6 offers.
    setClock(sim, 6, 12);
    strict_1.default.equal(sim.swaps().length, 6);
});
(0, node_test_1.test)('bot-smart: numbers — P2P trade 4 tiles, 5% tax; market fee 2k; lottery 10k/×5/19h/10 số', () => {
    strict_1.default.equal(p2ptrade_js_1.TRADE_RANGE, 4);
    strict_1.default.equal(index_js_1.CFG.taxRate, 0.05);
    strict_1.default.equal(index_js_1.CFG.listingFee, 2000);
    strict_1.default.equal(index_js_1.LOTTO_PRICE, 10000);
    strict_1.default.equal(index_js_1.LOTTO_WIN_MULT, 5);
    strict_1.default.equal(index_js_1.LOTTO_DRAW_HOUR, 19);
    strict_1.default.equal(index_js_1.LOTTO_COUNT, 10);
    const tl = tips_js_1.TIPS.find((t) => t.id === 'tip_lotto');
    strict_1.default.ok(tl.text.includes((0, index_js_1.fm)(10000)) && tl.text.includes('19h') && tl.text.includes('10 số') && tl.text.includes('gấp 5'));
    const tp = tips_js_1.TIPS.find((t) => t.id === 'tip_p2p');
    strict_1.default.ok(tp.text.includes('4 ô') && tp.text.includes('5%'));
});
(0, node_test_1.test)('bot-smart: numbers — pickpocket: forced win 10–15k, 5-min per-victim cooldown', () => {
    const sim = freshSim();
    setClock(sim, 1, 12);
    const spot = nonSafeSpot();
    sim.setPos(spot.x, spot.y, 'city');
    const cash0 = sim.getState().cash;
    const r = withMockRandom(0.001, () => sim.pickpocket('b1'));
    strict_1.default.equal(r.ok, true, r.msg);
    strict_1.default.equal(sim.getState().cash - cash0, 10000, 'mocked random → minimum win 10k');
    strict_1.default.equal(withMockRandom(0.001, () => sim.pickpocket('b1')).ok, false, 'same victim inside 5 min is refused');
    const tip = tips_js_1.TIPS.find((t) => t.id === 'tip_pickpocket');
    strict_1.default.ok(tip.text.includes('50%') && tip.text.includes('90%') && tip.text.includes('15%') && tip.text.includes('10–15k') && tip.text.includes('5 phút'));
});
(0, node_test_1.test)('bot-smart: numbers — jail 20 min, bail 2.500/min, jail work −30s, surrender 1.5× fine', () => {
    strict_1.default.equal(index_js_1.CFG.jailMinutes, 20);
    strict_1.default.equal(index_js_1.CFG.bailPerMin, 2500);
    const sim = freshSim();
    const S = sim.getState();
    // Jail work: −30s sentence, −5 energy.
    S.jail = { untilPlaySec: 1200, reason: 'test' };
    S.stats.energy = 50;
    strict_1.default.equal(sim.jailWork().ok, true);
    strict_1.default.equal(S.jail.untilPlaySec, 1170);
    strict_1.default.equal(S.stats.energy, 45);
    // Surrender: fine 30k × 1.5 = 45k at wanted 1 (cash 500k → base is fineBase).
    S.jail = null;
    S.wanted = { lvl: 1, playSec: 9999, reason: 'test' };
    const cash0 = S.cash;
    strict_1.default.equal(sim.surrenderFine().ok, true);
    strict_1.default.equal(cash0 - S.cash, 45000);
    // Parole blocks earning (sell refused).
    S.parole = { untilPlaySec: 999999, reason: 'test' };
    S.inv.rau = 1;
    strict_1.default.equal(sim.sellNPC('rau', 1, index_js_1.DIRECT_SELL_PCT).ok, false, 'parole blocks selling');
    const tj = tips_js_1.TIPS.find((t) => t.id === 'tip_jail');
    strict_1.default.ok(tj.text.includes('20 phút') && tj.text.includes((0, index_js_1.fm)(2500)) && tj.text.includes('30 giây'));
});
(0, node_test_1.test)('bot-smart: numbers — bike shop resale is 45% (cap beats the 50% shop rate)', () => {
    const sim = freshSim();
    const S = sim.getState();
    // The shop rate really is 50% — but buyPrice caps all vehicles at 45%.
    strict_1.default.equal(world_js_1.SHOPS.bike.buyback, 0.5);
    const want = { xedap: 787500, xemay: 10125000, xehoi: 67500000 };
    for (const [id, amt] of Object.entries(want)) {
        strict_1.default.equal(sim.buyPrice(id, world_js_1.SHOPS.bike.buyback), amt, id + ' resale capped at 45%');
        S.inv[id] = 1;
        const cash0 = S.cash;
        const r = sim.sellToShop('bike', id, 1);
        strict_1.default.equal(r.ok, true, r.msg);
        strict_1.default.equal(S.cash - cash0, amt, id + ' shop payout is 45%, not 50%');
    }
    strict_1.default.equal(items_js_1.ITEMS.xedap.speed, 1.35);
    strict_1.default.equal(items_js_1.ITEMS.xemay.speed, 2);
    strict_1.default.equal(items_js_1.ITEMS.xehoi.speed, 2.5);
    const tip = tips_js_1.TIPS.find((t) => t.id === 'tip_bike_sell');
    strict_1.default.ok(tip.text.includes('45%'), 'tip teaches the true 45%, not the shop 50%');
    strict_1.default.ok(tip.text.includes((0, index_js_1.fm)(787500)) && tip.text.includes((0, index_js_1.fm)(10125000)) && tip.text.includes((0, index_js_1.fm)(67500000)));
    const th = tips_js_1.TIPS.find((t) => t.id === 'tip_house');
    strict_1.default.ok(th.text.includes('1,35×') && th.text.includes('2×') && th.text.includes('2,5×'));
});
(0, node_test_1.test)('bot-smart: numbers — crops grow hours, pet drain/find, friends, sleep, shower', () => {
    strict_1.default.deepEqual([jobs_js_1.CROPS.rau.grow, jobs_js_1.CROPS.cachua.grow, jobs_js_1.CROPS.dua.grow, jobs_js_1.CROPS.ot.grow, jobs_js_1.CROPS.bi.grow], [6, 10, 14, 18, 24]);
    const tg = tips_js_1.TIPS.find((t) => t.id === 'tip_farm_grow');
    strict_1.default.ok(tg.text.includes('6 giờ') && tg.text.includes('24 giờ'));
    strict_1.default.equal(index_js_1.PET_HUNGER_FOLLOW, 25);
    strict_1.default.equal(index_js_1.PET_HUNGER_HOME, 12.5);
    strict_1.default.equal(index_js_1.PET_AFF_LOSS_STARVING, 5);
    strict_1.default.equal(index_js_1.PET_FIND_MIN, 500);
    strict_1.default.equal(index_js_1.PET_FIND_MAX, 2000);
    strict_1.default.equal(index_js_1.PET_FIND_MINS, 30);
    strict_1.default.equal(items_js_1.ITEMS.cancau.p, 80000);
    strict_1.default.equal(index_js_1.DATE_PRICE, 30000);
    strict_1.default.equal(index_js_1.SHOWER_PRICE, 2000);
    // Sleep: energy 50 → 100 (8 game hours pass); gate at energy > 90.
    // (Health is not asserted exactly: the 8h tick decays it first, then
    // sleep adds +12 — net must stay above the pre-sleep 80.)
    const sim = freshSim();
    const S = sim.getState();
    S.stats.energy = 50;
    S.stats.health = 80;
    strict_1.default.equal(sim.sleep().ok, true);
    strict_1.default.equal(S.stats.energy, 100);
    strict_1.default.ok(S.stats.health > 80, 'sleep restores health, got ' + S.stats.health);
    S.stats.energy = 95;
    strict_1.default.equal(sim.sleep().ok, false, 'too rested to sleep');
    // Shower: 2k water, hygiene 100.
    S.stats.hygiene = 50;
    const cash0 = S.cash;
    strict_1.default.equal(sim.shower().ok, true);
    strict_1.default.equal(S.stats.hygiene, 100);
    strict_1.default.equal(cash0 - S.cash, index_js_1.SHOWER_PRICE);
    // Friend thresholds + gift gains (the rel numbers the tip quotes).
    strict_1.default.equal(sim.relTitle('b1'), 'Mới quen');
    sim.rel('b1').score = 8;
    strict_1.default.equal(sim.relTitle('b1'), 'Quen biết');
    sim.rel('b1').score = 70;
    strict_1.default.equal(sim.relTitle('b1'), 'Người thương ❤️');
});
// ── Catalog integrity ───────────────────────────────────────────────────────
(0, node_test_1.test)('bot-smart: catalog integrity — unique ids, real bots, Phố Huyện wording, no invented systems', () => {
    const ids = new Set();
    const systems = new Set(['mua-ban', 'tinh-tien', 'cau-ca', 'trong-cay', 'moc-tui', 'di-tu', 'khac']);
    for (const t of tips_js_1.TIPS) {
        strict_1.default.ok(t.id && !ids.has(t.id), 'duplicate tip id: ' + t.id);
        ids.add(t.id);
        strict_1.default.ok(t.text.length > 10, t.id + ' text too short');
        strict_1.default.ok(systems.has(t.system), t.id + ' unknown system ' + t.system);
        strict_1.default.ok(['chat', 'dialog', 'both'].includes(t.channel), t.id + ' bad channel');
        for (const b of t.bots) {
            strict_1.default.ok(b === '*' || world_js_1.BOTS.some((x) => x.id === b), t.id + ' unknown bot ' + b);
        }
        strict_1.default.ok(!t.text.includes('Hà Nội') && !t.text.includes('Hà thành'), t.id + ' must use Phố Huyện wording, got: ' + t.text);
    }
    // Every system the brief listed is covered.
    for (const sys of ['mua-ban', 'tinh-tien', 'cau-ca', 'trong-cay', 'moc-tui', 'di-tu']) {
        strict_1.default.ok(tips_js_1.TIPS.some((t) => t.system === sys), 'system ' + sys + ' has no tip');
    }
    strict_1.default.ok(tips_js_1.TIPS.length >= 30, 'catalog covers all systems, got ' + tips_js_1.TIPS.length + ' tips');
    // Every chat bot has at least one tip it can say.
    for (const b of world_js_1.BOTS) {
        strict_1.default.ok(tips_js_1.TIPS.some((t) => t.channel !== 'dialog' && (t.bots.includes('*') || t.bots.includes(b.id))), 'bot ' + b.id + ' has no chat tip');
    }
});
