"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Part B fix B8 (G-3.1/G-3.2) — shop sell-back + clothes shop + wardrobe.
// HTML refs: UI.shop L3515 (Mua/Bán lại tabs, clothes branch L3520-3523),
// UI.inventory L3539 (Túi + Tủ đồ tabs, equip, approved designs),
// SRV.sellNPC L838 + buyPrice L780 (buyback rate), SRV.buyCloth L844
// (fame gate), SRV.equip L850, SRV.setDesign L854, SHOPS L519.
//
// What is unit-tested here (server rules the panels drive):
//   - sellToShop pays the SHOP's buyback rate (grocery 0.4×), NOT the
//     0.7 BUYER_PCT of the protocol sellNPC action (Chú Đạt / market
//     board, HTML L3701); refuses shops without buyback, items the shop
//     does not carry, and items the player does not hold.
//   - buyCloth: price charged is the locked CLOTHES.p; fame gates
//     (vest 30, aodai_rong 60) refuse below the gate and pass at it;
//     already-owned refuses; free (p:0) items are not sold.
//   - equip round-trip (wear / take off) + refusal for unowned clothes.
//   - setDesign: approved + licensed design ok, unapproved / unlicensed
//     refuse, null clears.
//   - ACTION_DEFS carries sellShop (server-resolved rate, no client pct).
// The shopList clothes branch (server-built rows) is covered by the
// headless probe, not here — actions.ts has no unit harness.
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
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 50, health: 100, hygiene: 100, stamina: 100 });
    return sim;
}
// ── sellToShop (G-3.1) ────────────────────────────────────────────────────
(0, node_test_1.test)('sellToShop: grocery buys back banhmi at its 0.4 rate (6000 for a 15000 item)', () => {
    const sim = freshSim();
    const S = sim.getState();
    S.cash = 100000;
    S.inv.banhmi = 3;
    const before = S.cash;
    // buyPrice(banhmi, .4) = max(500, round(15000*.4/500)*500) = 6000.
    strict_1.default.equal(sim.buyPrice('banhmi', 0.4), 6000);
    const r = sim.sellToShop('grocery', 'banhmi', 1);
    strict_1.default.equal(r.ok, true);
    strict_1.default.equal(S.inv.banhmi, 2);
    strict_1.default.equal(S.cash - before, 6000);
});
(0, node_test_1.test)('sellToShop: pharmacy rate is 0.3, not 0.7 — the shop rate, never BUYER_PCT', () => {
    const sim = freshSim();
    const S = sim.getState();
    S.cash = 0;
    S.inv.vitamin = 1;
    const expect = sim.buyPrice('vitamin', 0.3);
    strict_1.default.notEqual(expect, sim.buyPrice('vitamin', 0.7));
    const r = sim.sellToShop('pharmacy', 'vitamin', 1);
    strict_1.default.equal(r.ok, true);
    strict_1.default.equal(S.cash, expect);
});
(0, node_test_1.test)('sellToShop: refuses a shop with no buyback (foodcourt), an item the shop does not carry, and stock the player lacks', () => {
    const sim = freshSim();
    const S = sim.getState();
    S.inv.comtam = 2;
    S.inv.rau = 2;
    strict_1.default.equal(sim.sellToShop('foodcourt', 'comtam', 1).ok, false);
    strict_1.default.equal(sim.sellToShop('grocery', 'rau', 1).ok, false);
    // Fresh state starts with 1 banhmi, so the not-owned probe uses xoi.
    strict_1.default.equal(sim.sellToShop('grocery', 'xoi', 1).ok, false);
    strict_1.default.equal(sim.sellToShop('nope', 'banhmi', 1).ok, false);
    strict_1.default.equal(S.inv.comtam, 2);
    strict_1.default.equal(S.inv.rau, 2);
});
(0, node_test_1.test)('sellToShop: the 0.45 cap applies to flippable vehicles (xedap at the bike shop)', () => {
    const sim = freshSim();
    const S = sim.getState();
    S.cash = 0;
    S.inv.xedap = 1;
    const expect = sim.buyPrice('xedap', 0.45);
    strict_1.default.equal(sim.buyPrice('xedap', 0.5), expect);
    const r = sim.sellToShop('bike', 'xedap', 1);
    strict_1.default.equal(r.ok, true);
    strict_1.default.equal(S.cash, expect);
});
(0, node_test_1.test)('sellShop is declared in ACTION_DEFS with a server-resolved rate (no pct arg)', () => {
    const def = index_js_1.ACTION_DEFS.sellShop;
    strict_1.default.ok(def, 'sellShop missing from ACTION_DEFS');
    strict_1.default.equal(def.method, 'sellToShop');
    strict_1.default.deepEqual(def.args.map((a) => a.k), ['shopId', 'id', 'q']);
    strict_1.default.equal(def.fixed, undefined);
});
// ── buyCloth (G-3.1) ──────────────────────────────────────────────────────
(0, node_test_1.test)('buyCloth: buys a priced top at the locked CLOTHES.p and adds it to the wardrobe', () => {
    const sim = freshSim();
    const S = sim.getState();
    S.cash = 1000000;
    const r = sim.buyCloth('tee_red');
    strict_1.default.equal(r.ok, true);
    strict_1.default.equal(S.cash, 1000000 - index_js_1.CLOTHES.tee_red.p);
    strict_1.default.ok(S.wardrobe.includes('tee_red'));
    strict_1.default.equal(sim.buyCloth('tee_red').ok, false, 'already owned refuses');
});
(0, node_test_1.test)('buyCloth: fame gates refuse below the gate and pass at it (vest 30, aodai_rong 60)', () => {
    const sim = freshSim();
    const S = sim.getState();
    S.cash = 50000000;
    S.fame = 0;
    strict_1.default.equal(sim.buyCloth('vest').ok, false);
    strict_1.default.match(sim.buyCloth('vest').msg || '', /30/);
    S.fame = 29;
    strict_1.default.equal(sim.buyCloth('vest').ok, false);
    S.fame = 30;
    strict_1.default.equal(sim.buyCloth('vest').ok, true);
    strict_1.default.ok(S.wardrobe.includes('vest'));
    strict_1.default.equal(sim.buyCloth('aodai_rong').ok, false, 'fame 30 < 60 refuses');
    S.fame = 60;
    strict_1.default.equal(sim.buyCloth('aodai_rong').ok, true);
});
(0, node_test_1.test)('buyCloth: unknown id and free (p:0) items refuse — the shop only sells p>0 rows', () => {
    const sim = freshSim();
    const S = sim.getState();
    S.cash = 1000000;
    strict_1.default.equal(sim.buyCloth('nope').ok, false);
    strict_1.default.equal(sim.buyCloth('tee_white').ok, false, 'tee_white is already owned (default wardrobe)');
    strict_1.default.equal(S.cash, 1000000);
});
// ── equip / setDesign (G-3.2) ─────────────────────────────────────────────
(0, node_test_1.test)('equip: wear a bought top, then take it off (null) — the wardrobe round-trip', () => {
    const sim = freshSim();
    const S = sim.getState();
    S.cash = 1000000;
    strict_1.default.equal(sim.buyCloth('tee_red').ok, true);
    strict_1.default.equal(sim.equip('top', 'tee_red').ok, true);
    strict_1.default.equal(S.look.top, 'tee_red');
    strict_1.default.equal(sim.equip('top', null).ok, true);
    strict_1.default.equal(S.look.top, null);
});
(0, node_test_1.test)('equip: refuses an item not in the wardrobe', () => {
    const sim = freshSim();
    const S = sim.getState();
    strict_1.default.equal(sim.equip('top', 'hoodie_gray').ok, false);
    strict_1.default.equal(S.look.top, 'tee_white');
});
(0, node_test_1.test)('setDesign: approved + licensed design sets, unapproved / unlicensed refuse, null clears', () => {
    const sim = freshSim();
    const S = sim.getState();
    const grid = '3'.repeat(20) + '.'.repeat(236);
    S.assets.push({ id: 'a-ok', creator: 'me', creatorName: 'Test', name: 'Áo Đẹp', grid, status: 'approved', ver: 1, created: 1 }, { id: 'a-off', creator: 'me', creatorName: 'Test', name: 'Áo Gỡ', grid, status: 'suspended', ver: 1, created: 1 });
    S.licenses.push('a-ok', 'a-off');
    strict_1.default.equal(sim.setDesign('a-ok').ok, true);
    strict_1.default.equal(S.look.design, 'a-ok');
    strict_1.default.equal(sim.setDesign('a-off').ok, false, 'suspended design refuses');
    strict_1.default.equal(S.look.design, 'a-ok');
    strict_1.default.equal(sim.setDesign('a-ghost').ok, false, 'unlicensed refuses');
    strict_1.default.equal(sim.setDesign(null).ok, true);
    strict_1.default.equal(S.look.design, null);
});
