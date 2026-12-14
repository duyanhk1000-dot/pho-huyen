"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Flood rule (user orders 2026-12-04 21:15 + 22:33): "cứ 3 ngày mưa liên
// tục sẽ gây ra ngập đường" — 3 consecutive rainy days flood the
// streets. A day counts as rainy when it rained AT ALL during the day
// (rainMin > 0) — the user confirmed 2026-12-04 22:33 "cứ 3 ngày có mưa
// là ngập đường", so even a 1-hour shower counts. Sim-level: drive a
// real Sim across day boundaries with forced weather and check S.flood /
// flooded(). The old rule (flood rising dtm/40 while raining, flooding
// on any single shower) is replaced — see Sim.floodUpdate / Sim.daily.
// Run: npm test (in packages/shared).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const T0 = 1700000000000;
function freshSim() {
    const sim = new index_js_1.Sim({ now: () => T0 });
    sim.newState('Test');
    const S = sim.getState();
    topUp(sim);
    return sim;
}
function topUp(sim) {
    const S = sim.getState();
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
}
/** Jump the Sim to the start of a game day (clock is absolute minutes,
 *  day = floor(clock/1440)+1). */
function gotoDayStart(sim, day) {
    const S = sim.getState();
    S.clock = (day - 1) * 1440;
    S.lastDay = day;
    S.lastHr = Math.floor(S.clock / 60);
}
/** Hold the weather fixed (no re-rolls) at the given value. */
function holdWeather(sim, w) {
    const S = sim.getState();
    S.weather = w;
    S.wxNext = Infinity;
}
/** Advance the Sim by `minutes` game-minutes in 60-minute ticks. */
function advance(sim, minutes) {
    for (let m = 0; m < minutes; m += 60)
        sim.tick(60);
}
(0, node_test_1.test)('flood: 3 full rainy days flood the streets, 2 do not', () => {
    const sim = freshSim();
    const S = sim.getState();
    // Rainy season (days 46-60): start at day 50.
    gotoDayStart(sim, 50);
    holdWeather(sim, 'rain');
    // Day 50 rains all day -> streak 1 at the day-51 boundary.
    advance(sim, 1440);
    topUp(sim);
    strict_1.default.equal(S.flags.rainStreak, 1, 'streak after 1 rainy day');
    strict_1.default.equal(sim.flooded(), false, 'no flood after 1 rainy day');
    // Day 51 rains all day -> streak 2.
    advance(sim, 1440);
    topUp(sim);
    strict_1.default.equal(S.flags.rainStreak, 2, 'streak after 2 rainy days');
    strict_1.default.equal(sim.flooded(), false, 'no flood after 2 rainy days');
    strict_1.default.equal(S.flood || 0, 0, 'flood level stays 0 before the trigger');
    // Day 52 rains all day -> streak 3 -> flood.
    advance(sim, 1440);
    topUp(sim);
    strict_1.default.equal(S.flags.rainStreak, 3, 'streak after 3 rainy days');
    strict_1.default.equal(S.flood, 1, 'flood level jumps to 1 on the 3rd rainy day');
    strict_1.default.equal(sim.flooded(), true, 'streets flood after 3 rainy days');
});
(0, node_test_1.test)('flood: a dry day breaks the streak, and a 1-hour shower DOES count', () => {
    const sim = freshSim();
    const S = sim.getState();
    gotoDayStart(sim, 50);
    // 2 rainy days -> streak 2, no flood.
    holdWeather(sim, 'rain');
    advance(sim, 1440);
    topUp(sim);
    advance(sim, 1440);
    topUp(sim);
    strict_1.default.equal(S.flags.rainStreak, 2);
    strict_1.default.equal(sim.flooded(), false);
    // 1 dry day -> streak resets.
    holdWeather(sim, 'sun');
    advance(sim, 1440);
    topUp(sim);
    strict_1.default.equal(S.flags.rainStreak, 0, 'dry day resets the streak');
    strict_1.default.equal(sim.flooded(), false);
    // 2 more rainy days -> streak 2 again, still no flood.
    holdWeather(sim, 'rain');
    advance(sim, 1440);
    topUp(sim);
    advance(sim, 1440);
    topUp(sim);
    strict_1.default.equal(S.flags.rainStreak, 2);
    strict_1.default.equal(sim.flooded(), false);
    // A day with only a 1-hour shower DOES count as rainy (user-confirmed
    // 2026-12-04 22:33: any rain at all counts toward the 3-day streak).
    const sim2 = freshSim();
    const S2 = sim2.getState();
    gotoDayStart(sim2, 50);
    holdWeather(sim2, 'rain');
    advance(sim2, 60); // 1 hour of rain
    holdWeather(sim2, 'sun');
    advance(sim2, 1380); // rest of the day dry
    topUp(sim2);
    strict_1.default.equal(S2.flags.rainStreak, 1, 'a 1-hour shower counts as a rainy day');
    strict_1.default.equal(sim2.flooded(), false);
});
(0, node_test_1.test)('flood: the water recedes on dry weather after a flood', () => {
    const sim = freshSim();
    const S = sim.getState();
    gotoDayStart(sim, 50);
    holdWeather(sim, 'rain');
    advance(sim, 1440);
    topUp(sim);
    advance(sim, 1440);
    topUp(sim);
    advance(sim, 1440);
    topUp(sim);
    strict_1.default.equal(sim.flooded(), true, 'flooded after 3 rainy days');
    // Dry weather: the level falls dtm/120 per dry minute — 120 dry
    // minutes drain it from 1.0 to 0.
    holdWeather(sim, 'sun');
    advance(sim, 60);
    strict_1.default.ok((S.flood || 0) < 1 && (S.flood || 0) > 0.35, 'flood drains but stays flooded after 1 dry hour, level ' + S.flood);
    strict_1.default.equal(sim.flooded(), true);
    advance(sim, 60);
    strict_1.default.equal(S.flood, 0, 'flood fully drained after 2 dry hours');
    strict_1.default.equal(sim.flooded(), false, 'streets dry again');
});
