"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Deep night 00:00–02:00 (user order 2026-12-04 19:29: "Đêm khuya từ 0h
// đến 2h, cho rất vắng. Chỉ mua đc đồ trong cửa hàng."). Two rules:
//   (a) streets VERY deserted — 3 peds (see peds.test.ts for the roster);
//   (b) only buying goods in shops stays open — every other venue /
//       service is closed. The client gate (venueActOpen, world.ts) and
//       the server gate (isDeepNightClosedAction, protocol.ts) are both
//       pure and tested here; the dispatcher (server/src/actions.ts) just
//       calls the server one. The season weather gate (Sim.weather rolls
//       via rollSeasonWeather: summer 20%, autumn 15%, spring 30%, rainy
//       season 60%) is tested here too, at the Sim level.
// Run: npm test (in packages/shared).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const world_js_1 = require("../src/world.js");
const protocol_js_1 = require("../src/protocol.js");
const T0 = 1700000000000;
function freshSim() {
    const sim = new index_js_1.Sim({ now: () => T0 });
    sim.newState('Test');
    const S = sim.getState();
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
    return sim;
}
(0, node_test_1.test)('deep night window is 00:00-02:00 game time', () => {
    strict_1.default.equal(world_js_1.DEEP_NIGHT_START_HOUR, 0);
    strict_1.default.equal(world_js_1.DEEP_NIGHT_END_HOUR, 2);
    strict_1.default.equal((0, world_js_1.isDeepNightHour)(0), true);
    strict_1.default.equal((0, world_js_1.isDeepNightHour)(0.5), true);
    strict_1.default.equal((0, world_js_1.isDeepNightHour)(1.99), true);
    strict_1.default.equal((0, world_js_1.isDeepNightHour)(2), false);
    strict_1.default.equal((0, world_js_1.isDeepNightHour)(21.99), false);
    strict_1.default.equal((0, world_js_1.isDeepNightHour)(23), false);
    strict_1.default.equal((0, world_js_1.isDeepNightHour)(12), false);
});
(0, node_test_1.test)('venue hours: only shops (+ goods markets + home) open 00:00-02:00', () => {
    // Daytime (12:00): everything is open.
    for (const act of [
        'shop:grocery', 'shop:bike', 'shop:pharmacy', 'shop:foodcourt',
        'bank', 'job:shipper', 'job:worker', 'job:waiter', 'job:cashier',
        'clinic', 'karaoke', 'claw', 'cinema', 'exercise', 'estate',
        'police', 'pawn', 'board', 'craft', 'gossip', 'talk:hung', 'talk:tu',
        'biz', 'swap', 'studio', 'event', 'black', 'lot2', 'quests',
        'home', 'market', 'haggleBuy', 'buyer', 'bait',
    ]) {
        strict_1.default.equal((0, world_js_1.venueActOpen)(act, 12), true, act + ' must be open at noon');
    }
    // Deep night (01:00): shops stay open — every shop by prefix.
    for (const act of [
        'shop:grocery', 'shop:pho', 'shop:bunchar', 'shop:cafe', 'shop:tea',
        'shop:bakery', 'shop:supermarket', 'shop:bike', 'shop:furniture',
        'shop:clothes', 'shop:pharmacy', 'shop:flower', 'shop:foodcourt',
        'shop:tradac', 'shop:biahoi', 'shop:market', 'shop:vending',
        'shop:xuong', 'shop:seeds', 'shop:rod',
    ]) {
        strict_1.default.equal((0, world_js_1.venueActOpen)(act, 1), true, act + ' must stay open at 01:00');
    }
    // Goods markets + home stay open too.
    for (const act of ['home', 'market', 'haggleBuy', 'buyer']) {
        strict_1.default.equal((0, world_js_1.venueActOpen)(act, 1), true, act + ' must stay open at 01:00');
    }
    // 'bait' is deliberately NOT gated (fishing is off-limits on this
    // branch) — it stays open; the exception is explicit, not an accident.
    strict_1.default.equal((0, world_js_1.venueActOpen)('bait', 1), true, 'bait stays open (fishing untouched)');
    // Everything else closes at 01:00.
    for (const act of [
        'bank', 'job:shipper', 'job:worker', 'job:waiter', 'job:cashier',
        'clinic', 'karaoke', 'claw', 'cinema', 'exercise', 'estate',
        'police', 'pawn', 'board', 'craft', 'gossip', 'talk:hung', 'talk:tu',
        'talk:sau', 'talk:lan', 'biz', 'swap', 'studio', 'event', 'black',
        'lot2', 'quests',
    ]) {
        strict_1.default.equal((0, world_js_1.venueActOpen)(act, 1), false, act + ' must be CLOSED at 01:00');
    }
    // Boundaries: 23:00 (late night, not deep) everything open; 02:00
    // (deep night over) everything open again; 00:00 closed.
    strict_1.default.equal((0, world_js_1.venueActOpen)('bank', 23), true);
    strict_1.default.equal((0, world_js_1.venueActOpen)('bank', 2), true);
    strict_1.default.equal((0, world_js_1.venueActOpen)('bank', 0), false);
    strict_1.default.equal((0, world_js_1.venueActOpen)('job:worker', 1.99), false);
    strict_1.default.equal((0, world_js_1.venueActOpen)('job:worker', 2), true);
    // Unknown acts default OPEN (not venue services — e.g. nav panels).
    strict_1.default.equal((0, world_js_1.venueActOpen)('inventory', 1), true);
    strict_1.default.equal((0, world_js_1.venueActOpen)('chat', 1), true);
});
(0, node_test_1.test)('server gate: venue service actions refused 00:00-02:00, shops/sleep open', () => {
    // Closed at 01:00.
    for (const name of [
        'gossip', 'talk',
        'deposit', 'withdraw', 'payArrears',
        'pawnItem', 'redeem',
        'startShift', 'finishShift',
        'exerciseStart', 'exerciseFinish',
        'entertain', 'clinicHeal', 'craft',
        'acceptPosting', 'ugcSubmit', 'swapAccept',
        'claimQuest', 'takeOrder', 'sellStolen', 'dateStart',
    ]) {
        strict_1.default.equal((0, protocol_js_1.isDeepNightClosedAction)(name, 1), true, name + ' must be closed at 01:00');
        strict_1.default.equal((0, protocol_js_1.isDeepNightClosedAction)(name, 12), false, name + ' must be open at noon');
    }
    // Open at 01:00: shops, market, lotto, room/farm, police/jail,
    // in-flight orders, crime (untouched — not a venue).
    for (const name of [
        'buy', 'buyCloth', 'sellShop', 'sellNPC',
        'mkBuy', 'mkList', 'hagStart', 'hagOffer', 'hagAccept',
        'lottoBuy', 'lottoClaim',
        'sleep', 'enterRoom', 'leaveRoom', 'shower', 'cook',
        'plant', 'water', 'harvest', 'fetchWater',
        'bail', 'surrenderFine', 'arrestChoice', 'bailParole', 'jailWork',
        'pickup', 'deliver', 'fight', 'pickpocket', 'useItem', 'equip',
    ]) {
        strict_1.default.equal((0, protocol_js_1.isDeepNightClosedAction)(name, 1), false, name + ' must stay open at 01:00');
    }
    strict_1.default.equal((0, protocol_js_1.isDeepNightClosedAction)('gossip', 0), true);
    strict_1.default.equal((0, protocol_js_1.isDeepNightClosedAction)('gossip', 2), false);
});
(0, node_test_1.test)('Sim weather follows the season: summer 20%, autumn 15%, spring 30%, rainy season 60%', () => {
    const sim = freshSim();
    const S = sim.getState();
    const roll = () => {
        S.wxNext = S.clock;
        sim.weather();
    };
    const rainShare = (day, n) => {
        S.clock = (day - 1) * 1440 + 12 * 60;
        let rain = 0;
        for (let i = 0; i < n; i++) {
            roll();
            if (S.weather === 'rain')
                rain++;
        }
        return rain / n;
    };
    // Summer (day 5, rate 20%): 500 rolls must produce SOME rain (the
    // chance of zero is 0.8^500 ≈ 1e-49) but far from all of them.
    const summer = rainShare(5, 500);
    strict_1.default.ok(summer > 0.05 && summer < 0.4, `summer rain share ${summer} should be ~0.20`);
    // Autumn (day 20, rate 15%).
    const autumn = rainShare(20, 500);
    strict_1.default.ok(autumn > 0.02 && autumn < 0.35, `autumn rain share ${autumn} should be ~0.15`);
    // Spring (day 35, rate 30%).
    const spring = rainShare(35, 500);
    strict_1.default.ok(spring > 0.1 && spring < 0.5, `spring rain share ${spring} should be ~0.30`);
    // Rainy season (day 50, rate 60%): most rolls rain.
    const rainy = rainShare(50, 500);
    strict_1.default.ok(rainy > 0.4 && rainy < 0.8, `rainy-season rain share ${rainy} should be ~0.60`);
});
