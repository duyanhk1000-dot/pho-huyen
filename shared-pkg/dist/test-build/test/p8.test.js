"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// P8 harness — multiplayer hardening: server-trust boundary, rate limits,
// ledger idempotency, telemetry hook, bot-trade inventory.
//
// What is tested HEADLESSLY here (shared package, no server): the pure
// pieces the room/dispatcher rely on — tradeInvFor determinism,
// Sim.tradeInv (live daily stock + depletion), resolveTradeBot /
// resolveReportBot / checkTradeSide / MOD_ONLY_ACTIONS (the trust
// boundary), RateLimiter + ActionCooldowns (the room's per-client
// enforcement), the Sim.onEcon telemetry hook, ledger idempotency under
// duplicate submissions, and the botValue unknown-id guard.
//
// What is NOT testable here (server package): dispatchAction/dispatchQuery
// mod gating, onAuth/token issue, maxClients, reconnect/resync, restart
// recovery, telemetry snapshot shape — those are covered by the live
// smoke test (packages/server/smoke-p8.mjs) with real colyseus.js clients.
// Run: npm test (in packages/shared).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const T0 = 1700000000000;
let fakeNow = T0;
function resetClock() { fakeNow = T0; }
function fullStatsFs(S) {
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
}
function freshSim(name = 'Test') {
    const sim = new index_js_1.Sim({ now: () => fakeNow });
    sim.newState(name);
    const S = sim.getState();
    fullStatsFs(S);
    S.home.type = 'owned';
    S.home.sublet = false; // no rent in economy sims
    return sim;
}
// ── 1. tradeInvFor — deterministic daily bot inventory ─────────────────────
(0, node_test_1.test)('p8: tradeInvFor is deterministic per bot+day and varies across days/bots', () => {
    const a = (0, index_js_1.tradeInvFor)('b1', 1);
    const b = (0, index_js_1.tradeInvFor)('b1', 1);
    strict_1.default.deepEqual(a, b);
    // Across 5 days at least two inventories differ (collision of all five
    // would be ~1 in 46k^4 — the generator is not constant).
    const days = [1, 2, 3, 4, 5].map((d) => JSON.stringify((0, index_js_1.tradeInvFor)('b1', d)));
    strict_1.default.ok(new Set(days).size >= 2, 'tradeInvFor must vary by day');
    const bots = ['b1', 'b2', 'b3'].map((id) => JSON.stringify((0, index_js_1.tradeInvFor)(id, 1)));
    strict_1.default.ok(new Set(bots).size >= 2, 'tradeInvFor must vary by bot');
});
(0, node_test_1.test)('p8: tradeInvFor draws 1-3 items from TRADE_POOL, qty 1-4', () => {
    for (let day = 1; day <= 30; day++) {
        for (const id of ['b1', 'b5', 'b10']) {
            const inv = (0, index_js_1.tradeInvFor)(id, day);
            const keys = Object.keys(inv);
            strict_1.default.ok(keys.length >= 1 && keys.length <= 3, `day ${day} ${id}: ${keys.length} items`);
            for (const k of keys) {
                strict_1.default.ok(index_js_1.TRADE_POOL.includes(k), `unknown pool item ${k}`);
                strict_1.default.ok(Number.isInteger(inv[k]) && inv[k] >= 1 && inv[k] <= 4, `qty ${inv[k]} for ${k}`);
            }
        }
    }
});
// ── 2. Sim.tradeInv — live daily stock, depleted by tradeCommit ───────────
(0, node_test_1.test)('p8: Sim.tradeInv returns the same live object within a day; tradeCommit depletes it', () => {
    resetClock();
    const sim = freshSim();
    const S = sim.getState();
    S.cash = 1000000;
    const inv1 = sim.tradeInv('b1');
    const inv2 = sim.tradeInv('b1');
    strict_1.default.equal(inv1, inv2, 'same day => same live object');
    strict_1.default.deepEqual(inv1, (0, index_js_1.tradeInvFor)('b1', sim.day()));
    // Buy 1 unit of the first stocked item for cash (fairness: give >=
    // get*0.9; tax 5% on the cash sent).
    const item = Object.keys(inv1)[0];
    const qtyBefore = inv1[item];
    const get = index_js_1.ITEMS[item].p * 0.8;
    const pay = Math.ceil(get * 0.95); // comfortably above get*0.9
    const r = sim.tradeCommit({ id: 'b1', name: 'MinhShipper', inv: sim.tradeInv('b1') }, { cash: pay }, { items: { [item]: 1 } });
    strict_1.default.equal(r.ok, true, r.msg);
    strict_1.default.equal(sim.tradeInv('b1')[item], qtyBefore - 1, 'stock depletes after the trade');
    strict_1.default.equal(S.inv[item], 1, 'player receives the item');
});
(0, node_test_1.test)('p8: Sim.tradeInv regenerates on a new day', () => {
    resetClock();
    const sim = freshSim();
    const d1 = sim.tradeInv('b3');
    const S = sim.getState();
    S.clock += 1440; // one game day later
    strict_1.default.equal(sim.day(), 2);
    const d2 = sim.tradeInv('b3');
    strict_1.default.notEqual(d1, d2, 'new day => new live object');
    strict_1.default.deepEqual(d2, (0, index_js_1.tradeInvFor)('b3', 2));
});
// ── 3. Trust boundary — bot resolution, trade sides, mod gate ─────────────
(0, node_test_1.test)('p8: resolveTradeBot discards client-supplied name/inv; unknown bot refused', () => {
    resetClock();
    const sim = freshSim();
    const spoof = { id: 'b1', name: 'FakeName', inv: { caro: 999, f_ghe: 999 } };
    const r = (0, index_js_1.resolveTradeBot)(sim, spoof);
    strict_1.default.equal(r.ok, true);
    if (r.ok) {
        strict_1.default.equal(r.bot.id, 'b1');
        strict_1.default.equal(r.bot.name, 'MinhShipper', 'server roster name, not the client name');
        strict_1.default.deepEqual(r.bot.inv, (0, index_js_1.tradeInvFor)('b1', sim.day()), 'server inventory, not the spoofed one');
        strict_1.default.notEqual(r.bot.inv.caro, 999);
    }
    const byId = (0, index_js_1.resolveTradeBot)(sim, 'b2');
    strict_1.default.equal(byId.ok, true);
    if (byId.ok)
        strict_1.default.equal(byId.bot.name, 'Lan_HàNội');
    strict_1.default.equal((0, index_js_1.resolveTradeBot)(sim, 'nope').ok, false);
    strict_1.default.equal((0, index_js_1.resolveTradeBot)(sim, 42).ok, false);
    strict_1.default.equal((0, index_js_1.resolveTradeBot)(sim, null).ok, false);
});
(0, node_test_1.test)('p8: resolveReportBot returns the server roster name; unknown bot refused', () => {
    const sim = freshSim();
    const r = (0, index_js_1.resolveReportBot)({ id: 'b3', name: 'Spoofed' });
    strict_1.default.equal(r.ok, true);
    if (r.ok)
        strict_1.default.equal(r.bot.name, 'TuấnCafe');
    strict_1.default.equal((0, index_js_1.resolveReportBot)('nope').ok, false);
    strict_1.default.equal((0, index_js_1.resolveReportBot)(undefined).ok, false);
    void sim;
});
(0, node_test_1.test)('p8: checkTradeSide accepts valid sides, rejects unknown items and bad numbers', () => {
    strict_1.default.equal((0, index_js_1.checkTradeSide)(undefined).ok, true);
    strict_1.default.equal((0, index_js_1.checkTradeSide)({ cash: 1000, items: { rau: 2 } }).ok, true);
    strict_1.default.equal((0, index_js_1.checkTradeSide)({ items: { nope: 1 } }).ok, false, 'unknown item id');
    strict_1.default.equal((0, index_js_1.checkTradeSide)({ cash: -5 }).ok, false, 'negative cash');
    strict_1.default.equal((0, index_js_1.checkTradeSide)({ cash: Number.NaN }).ok, false, 'NaN cash');
    strict_1.default.equal((0, index_js_1.checkTradeSide)({ items: { rau: -1 } }).ok, false, 'negative qty');
    strict_1.default.equal((0, index_js_1.checkTradeSide)({ items: { rau: 1.5 } }).ok, true, 'fractional qty is a number (Sim clamps by ownership)');
    strict_1.default.equal((0, index_js_1.checkTradeSide)('rau').ok, false, 'non-object side');
    strict_1.default.equal((0, index_js_1.checkTradeSide)({ items: [] }).ok, false, 'array is not an items map');
});
(0, node_test_1.test)('p8: MOD_ONLY_ACTIONS gates exactly modReport + modUgc + setModHold', () => {
    strict_1.default.equal(index_js_1.MOD_ONLY_ACTIONS.has('modReport'), true);
    strict_1.default.equal(index_js_1.MOD_ONLY_ACTIONS.has('modUgc'), true);
    strict_1.default.equal(index_js_1.MOD_ONLY_ACTIONS.has('setModHold'), true); // B11: the admin hold toggle is mod-only
    strict_1.default.equal(index_js_1.MOD_ONLY_ACTIONS.size, 3);
    strict_1.default.equal(index_js_1.MOD_ONLY_ACTIONS.has('deposit'), false);
    strict_1.default.equal(index_js_1.MOD_ONLY_ACTIONS.has('tradeCommit'), false);
});
// ── 4. RateLimiter + ActionCooldowns (room enforcement primitives) ────────
(0, node_test_1.test)('p8: RateLimiter — burst then refill at the configured rate', () => {
    let now = 1000000;
    const rl = new index_js_1.RateLimiter({ burst: 3, refillPerSec: 1, now: () => now });
    strict_1.default.equal(rl.tryConsume(1), true);
    strict_1.default.equal(rl.tryConsume(1), true);
    strict_1.default.equal(rl.tryConsume(1), true);
    strict_1.default.equal(rl.tryConsume(1), false, 'bucket empty after the burst');
    now += 1000; // +1 token
    strict_1.default.equal(rl.tryConsume(1), true);
    strict_1.default.equal(rl.tryConsume(1), false);
    now += 10000; // refills to the burst cap, never above it
    strict_1.default.equal(rl.available(), 3);
    strict_1.default.equal(rl.tryConsume(3), true);
    strict_1.default.equal(rl.tryConsume(1), false);
});
(0, node_test_1.test)('p8: ActionCooldowns — fight gap enforced, other actions unaffected', () => {
    let now = 2000000;
    const cd = new index_js_1.ActionCooldowns({ fight: 8000 }, () => now);
    strict_1.default.equal(cd.check('fight'), true, 'first fight runs');
    strict_1.default.equal(cd.check('fight'), false, 'second fight within 8s refused');
    strict_1.default.ok(cd.remainingMs('fight') > 0 && cd.remainingMs('fight') <= 8000);
    strict_1.default.equal(cd.check('deposit'), true, 'unlisted action has no cooldown');
    now += 7999;
    strict_1.default.equal(cd.check('fight'), false, 'still cooling at 7999ms');
    now += 1;
    strict_1.default.equal(cd.remainingMs('fight'), 0, 'ready at 8000ms');
    strict_1.default.equal(cd.check('fight'), true, 'check passes at 8000ms (and restarts the cooldown)');
    strict_1.default.equal(cd.remainingMs('fight'), 8000, 'cooldown restarts after a successful check');
});
(0, node_test_1.test)('p8: ActionCooldowns — ready/record split (room records only on success)', () => {
    let now = 3000000;
    const cd = new index_js_1.ActionCooldowns({ fight: 8000 }, () => now);
    strict_1.default.equal(cd.ready('fight'), true);
    strict_1.default.equal(cd.remainingMs('fight'), 0, 'no run recorded yet');
    cd.record('fight');
    strict_1.default.equal(cd.ready('fight'), false);
    strict_1.default.equal(cd.ready('deposit'), true, 'unlisted action is always ready');
    cd.record('deposit'); // no-op for unlisted actions
    strict_1.default.equal(cd.ready('deposit'), true);
    now += 8000;
    strict_1.default.equal(cd.ready('fight'), true);
});
// ── 5. Ledger idempotency + onEcon telemetry hook ─────────────────────────
(0, node_test_1.test)('p8: post() with the same idem twice applies once; onEcon fires once', () => {
    resetClock();
    const sim = freshSim();
    const S = sim.getState();
    S.cash = 100000;
    const events = [];
    sim.setCallbacks({ onEcon: (e) => events.push(e) });
    const r1 = sim.post({ gross: 5000, from: 'SYS', to: 'cash', type: 'wage:test', idem: 'idem-x1' });
    strict_1.default.equal(r1.ok, true);
    strict_1.default.equal(S.cash, 105000);
    const r2 = sim.post({ gross: 5000, from: 'SYS', to: 'cash', type: 'wage:test', idem: 'idem-x1' });
    strict_1.default.equal(r2.ok, false);
    strict_1.default.equal(r2.dup, true, 'duplicate flagged');
    strict_1.default.equal(S.cash, 105000, 'no second credit');
    strict_1.default.equal(events.length, 1, 'telemetry fires once per applied posting');
    strict_1.default.deepEqual(events[0], { type: 'wage:test', gross: 5000, tax: 0, from: 'SYS', to: 'cash' });
    // A different idem applies normally.
    const r3 = sim.post({ gross: 2000, from: 'SYS', to: 'cash', type: 'wage:test', idem: 'idem-x2' });
    strict_1.default.equal(r3.ok, true);
    strict_1.default.equal(events.length, 2);
});
(0, node_test_1.test)('p8: post() refused for insufficient funds fires no telemetry', () => {
    resetClock();
    const sim = freshSim();
    const S = sim.getState();
    S.cash = 100;
    const events = [];
    sim.setCallbacks({ onEcon: (e) => events.push(e) });
    const r = sim.post({ gross: 5000, from: 'cash', to: 'SYS', type: 'shop_buy' });
    strict_1.default.equal(r.ok, false);
    strict_1.default.equal(S.cash, 100);
    strict_1.default.equal(events.length, 0, 'refused postings are never reported');
});
(0, node_test_1.test)('p8: botValue ignores unknown item ids instead of throwing', () => {
    resetClock();
    const sim = freshSim();
    strict_1.default.equal(sim.botValue({ cash: 0, items: { nope: 5 } }), 0);
    strict_1.default.equal(sim.botValue({ cash: 100, items: { nope: 5 } }), 100);
    strict_1.default.equal(sim.botValue({ items: { rau: 1 } }), index_js_1.ITEMS.rau.p * 0.8);
});
// ── 6. Protocol table — P8 additions ───────────────────────────────────────
(0, node_test_1.test)('p8: protocol — ACTION_DEFS 138, QUERY_DEFS 31 with tradeInv + telemetry + MP2 trade + MP3 friends + Phase 11 postings + B4 room + B5 botCard + B6 clinicHeal/panelState + B7 toggles + B8 sellShop + B9 petPet/petCard + B11 jailWork/menuPause/setModHold/bankState/profile/modState + J3 arrestChoice/bailParole + Xổ số lottoBuy/lottoClaim/lotto + AFK away + Temple enterHall/leaveHall/chant/donateTemple/burnIncense/ringBell/meritBoard + sitCushion/standUp + exchangeLuck/bowBuddha + Chibi setBasicAppearance + Woodcutting startChop/finishChop + Mining startMine/finishHaul/refillMineField/closeMine/smeltOre', () => {
    strict_1.default.equal(Object.keys(index_js_1.ACTION_DEFS).length, 138); // 93 + MP2: 6 trade actions + MP3: 4 friend actions + B4: 5 room actions + B6: clinicHeal + B7: setSublet, bizToggleOpen + B8: sellShop + B9: petPet + B11: jailWork, menuPause, setModHold + J3: arrestChoice, bailParole + Xổ số: lottoBuy, lottoClaim − drawLottery (old veso game removed) + AFK: away + Temple (2026-12-06): enterHall, leaveHall, chant, donateTemple, burnIncense, ringBell + Temple sit/stand (2026-12-06): sitCushion, standUp + Temple luck/bow (2026-12-06 v7): exchangeLuck, bowBuddha + Chibi (2026-12-08): setBasicAppearance + Woodcutting (2026-12-10): startChop, finishChop + Mining (2026-12-13): startMine, finishHaul, refillMineField, closeMine, smeltOre
    strict_1.default.equal(Object.keys(index_js_1.QUERY_DEFS).length, 31); // 18 + MP2: myBag + MP3: friendsList + Phase 11: postings + B4: roomState + B5: botCard, topicReact + B6: panelState + B9: petCard + B11: bankState, profile, modState + Xổ số: lotto + Temple (2026-12-06): meritBoard
    strict_1.default.equal(index_js_1.QUERY_DEFS.postings.handler, 'postingsSnapshot');
    strict_1.default.deepEqual(index_js_1.QUERY_DEFS.postings.args, []);
    strict_1.default.equal(typeof index_js_1.Sim.prototype.postingsSnapshot, 'function');
    strict_1.default.equal(index_js_1.QUERY_DEFS.tradeInv.handler, 'tradeInv');
    strict_1.default.deepEqual(index_js_1.QUERY_DEFS.tradeInv.args, [{ k: 'botId', t: 'string' }]);
    strict_1.default.equal(index_js_1.QUERY_DEFS.telemetry.handler, 'telemetry');
    strict_1.default.deepEqual(index_js_1.QUERY_DEFS.telemetry.args, []);
    strict_1.default.equal(typeof index_js_1.Sim.prototype.tradeInv, 'function');
    // MP2: the six P2P trade actions are table entries (cleanArgs validates
    // them) but route to the room's SharedWorld, not to a Sim method.
    strict_1.default.deepEqual([...index_js_1.TRADE_ACTIONS].sort(), ['tradeAccept', 'tradeCancel', 'tradeConfirm', 'tradeDecline', 'tradeOffer', 'tradeReq']);
    for (const name of index_js_1.TRADE_ACTIONS)
        strict_1.default.ok(index_js_1.ACTION_DEFS[name], 'ACTION_DEFS is missing ' + name);
    strict_1.default.equal(index_js_1.QUERY_DEFS.myBag.handler, 'myBag');
    strict_1.default.deepEqual(index_js_1.QUERY_DEFS.myBag.args, []);
    strict_1.default.equal(typeof index_js_1.Sim.prototype.myBag, 'function');
    // MP3: the four cross-player friend/gift actions are table entries
    // (cleanArgs validates them) but route to the room's SharedWorld,
    // not to a Sim method — same shape as the MP2 trade actions. The
    // friendsList query is server-built (Sim + presence map), like
    // shopList/telemetry. Save version unchanged (pendingReqs is an
    // optional, absent-by-default field — no format bump).
    strict_1.default.deepEqual([...index_js_1.FRIEND_ACTIONS].sort(), ['friendAccept', 'friendDecline', 'friendReqPlayer', 'giftPlayer']);
    for (const name of index_js_1.FRIEND_ACTIONS)
        strict_1.default.ok(index_js_1.ACTION_DEFS[name], 'ACTION_DEFS is missing ' + name);
    strict_1.default.equal(index_js_1.QUERY_DEFS.friendsList.handler, 'friendsList');
    strict_1.default.deepEqual(index_js_1.QUERY_DEFS.friendsList.args, []);
    strict_1.default.equal(index_js_1.SAVE_VERSION, 9, 'save version unchanged by MP3');
});
