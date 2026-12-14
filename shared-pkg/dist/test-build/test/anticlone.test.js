"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Anti-clone (user decision 2026-12-03): the 500k starter cash is LOCKED
// (spendable, not transferable) and items bought with it are BOUND
// (cannot be gifted/traded; NPC-sale proceeds go back into locked).
//
// Rules under test (shared/src/simulation.ts, p2ptrade.ts):
//   - new account: locked = 500k, free = 0
//   - spending burns locked first, then free (cash first, then bank)
//   - transfers (P2P trade cash, bot trade cash) use free cash only
//   - buying with locked money binds the locked-funded share of units
//   - bound units cannot be gifted (bot or player) or traded
//   - selling a bound unit to an NPC pays the proceeds back into locked
//   - deposit/withdraw moves money without changing locked
//   - migration: locked = max(0, 500k - total spent to sys, tax excluded)
//   - crafting / market / pawn / swap / haggle carry bound through
//   - pickpocket loot is conjured free money (no P2P cash-steal path exists:
//     Sim.pickpocket never deducts from any other Sim)
//
// Money setup always goes through the ledger (Sim.post with from 'sys')
// so reconcile() stays meaningful — never by mutating getState().cash
// directly (except the two fixture unlocks noted inline).
//
// Run: npm test (in packages/shared).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const T0 = 1700000000000;
let fakeNow = T0;
const origRandom = Math.random;
function resetClock() {
    fakeNow = T0;
}
function restoreRandom() {
    Math.random = origRandom;
}
function freshSim(name = 'Test') {
    const sim = new index_js_1.Sim({ now: () => fakeNow });
    sim.newState(name);
    const S = sim.getState();
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
    S.home.type = 'owned';
    S.home.sublet = false; // no rent in these sims
    return sim;
}
/** Earn free (transferable) money through the ledger. */
function earnFree(sim, amt) {
    const r = sim.post({ from: 'sys', to: 'cash', gross: amt, type: 'test_earn', ref: 'test' });
    strict_1.default.ok(r.ok, 'earn posts: ' + r.msg);
}
function cashOf(sim) {
    return sim.getState()?.cash ?? -1;
}
function lockedOf(sim) {
    return sim.getState()?.locked ?? -1;
}
function boundOf(sim, id) {
    return sim.boundOf(id);
}
/** A fresh confirmed P2P session between sessA (An) and sessB (Binh). */
function confirmedSession(offerA, offerB, id = 'tr_ac') {
    return {
        id,
        a: 'sessA',
        b: 'sessB',
        aName: 'An',
        bName: 'Binh',
        aAccount: 'acc_a',
        bAccount: 'acc_b',
        offerA,
        offerB,
        confirmedA: true,
        confirmedB: true,
        status: 'confirmed',
        createdAt: fakeNow,
        lastActivityAt: fakeNow,
    };
}
function reconcileOk(sim) {
    return Object.values(sim.reconcile()).every((r) => r.ok);
}
// ── 1. New account ─────────────────────────────────────────────────────────
(0, node_test_1.test)('anticlone: new account starts locked=500k, free=0', () => {
    resetClock();
    const sim = freshSim();
    const S = sim.getState();
    strict_1.default.equal(S.cash, 500000);
    strict_1.default.equal(S.locked, 500000);
    strict_1.default.equal(sim.freeCash(), 0);
    strict_1.default.equal(sim.lockedCash(), 500000);
    strict_1.default.equal(sim.lockedBank(), 0);
    strict_1.default.deepEqual(S.boundInv, {});
    const snap = sim.statusSnapshot();
    strict_1.default.equal(snap.freeCash, 0);
    strict_1.default.equal(snap.lockedCash, 500000);
    const bag = sim.myBag();
    strict_1.default.equal(bag.cash, 500000);
    strict_1.default.equal(bag.freeCash, 0);
    strict_1.default.equal(bag.locked, 500000);
    strict_1.default.deepEqual(bag.boundInv, {});
});
// ── 2. Spending burns locked first ─────────────────────────────────────────
(0, node_test_1.test)('anticlone: spending burns locked first, then free', () => {
    resetClock();
    const sim = freshSim();
    // 15k spend (shop buy) comes out of locked.
    strict_1.default.equal(sim.buy('grocery', 'banhmi', 1).ok, true);
    strict_1.default.equal(cashOf(sim), 485000);
    strict_1.default.equal(lockedOf(sim), 485000);
    strict_1.default.equal(sim.freeCash(), 0);
    // Earn 100k free, then spend 50k: locked drops, free untouched.
    earnFree(sim, 100000);
    strict_1.default.equal(cashOf(sim), 585000);
    strict_1.default.equal(sim.freeCash(), 100000);
    strict_1.default.equal(sim.spend(50000, 'test_spend', 'test').ok, true);
    strict_1.default.equal(lockedOf(sim), 435000);
    strict_1.default.equal(sim.freeCash(), 100000);
    // Spend 500k: burns the remaining 435k locked + 65k free.
    strict_1.default.equal(sim.spend(500000, 'test_spend', 'test').ok, true);
    strict_1.default.equal(lockedOf(sim), 0);
    strict_1.default.equal(sim.freeCash(), 35000);
    strict_1.default.equal(cashOf(sim), 35000);
    strict_1.default.ok(reconcileOk(sim));
});
// ── 3. P2P trade cash-out capped at free ────────────────────────────────────
(0, node_test_1.test)('anticlone: P2P trade cash-out is refused above free, works with earned money', () => {
    resetClock();
    const simA = freshSim('An');
    const simB = freshSim('Binh');
    // A has 500k, all locked: even 1k cannot be traded.
    const v = (0, index_js_1.validateOfferSide)(simA, { cash: 1000 });
    strict_1.default.equal(v.ok, false);
    strict_1.default.match(v.msg, /khóa/);
    const r0 = (0, index_js_1.commitP2PTrade)(confirmedSession({ cash: 1000 }, {}, 'tr_ac1'), simA, simB);
    strict_1.default.equal(r0.ok, false);
    strict_1.default.equal(cashOf(simA), 500000, 'no money moved on refusal');
    strict_1.default.equal(cashOf(simB), 500000);
    // A earns 100k free: a 50k offer (52.5k with tax) commits, locked untouched.
    earnFree(simA, 100000);
    const r1 = (0, index_js_1.commitP2PTrade)(confirmedSession({ cash: 50000 }, {}, 'tr_ac2'), simA, simB);
    strict_1.default.equal(r1.ok, true, r1.msg);
    strict_1.default.equal(cashOf(simA), 600000 - 52500);
    strict_1.default.equal(cashOf(simB), 550000);
    strict_1.default.equal(lockedOf(simA), 500000, 'locked never funds a trade');
    strict_1.default.equal(simA.freeCash(), 47500);
    strict_1.default.equal(lockedOf(simB), 500000, 'received cash is free, B locked unchanged');
    strict_1.default.equal(simB.freeCash(), 50000);
    // A now has 47.5k free: a 50k offer needs 52.5k free — refused.
    const v2 = (0, index_js_1.validateOfferSide)(simA, { cash: 50000 });
    strict_1.default.equal(v2.ok, false);
    strict_1.default.match(v2.msg, /khóa/);
    strict_1.default.ok(reconcileOk(simA));
    strict_1.default.ok(reconcileOk(simB));
});
// ── 4. Bot trade cash-out capped at free ────────────────────────────────────
(0, node_test_1.test)('anticlone: bot tradeCommit refuses locked cash, accepts earned cash', () => {
    resetClock();
    const sim = freshSim();
    const S = sim.getState();
    sim.addItem('cachua', 4);
    const bot = { id: 'b1', name: 'Chú Đạt', inv: { rau: 10, tradac: 5 } };
    // Fair trade, but the 10k cash leg is locked money.
    const r0 = sim.tradeCommit(bot, { cash: 10000, items: { cachua: 2 } }, { cash: 5000, items: { rau: 5 } });
    strict_1.default.equal(r0.ok, false);
    strict_1.default.match(r0.msg, /khóa/);
    strict_1.default.equal(cashOf(sim), 500000);
    // Earn 100k free: the same trade commits; locked drops only by the
    // tax-free... no — the cash leg is paid from free, locked untouched.
    earnFree(sim, 100000);
    const r1 = sim.tradeCommit(bot, { cash: 10000, items: { cachua: 2 } }, { cash: 5000, items: { rau: 5 } });
    strict_1.default.equal(r1.ok, true, r1.msg);
    strict_1.default.equal(S.cash, 600000 - 10500 + 5000);
    strict_1.default.equal(lockedOf(sim), 500000);
    strict_1.default.equal(sim.freeCash(), 100000 - 10500 + 5000);
    strict_1.default.ok(reconcileOk(sim));
});
// ── 5. Bound items: buy binds, gift/trade refuse ───────────────────────────
(0, node_test_1.test)('anticlone: buying with locked money binds the units; gift and trade refuse them', () => {
    resetClock();
    const sim = freshSim();
    const S = sim.getState();
    // 1 hoa (45k) bought with locked money → bound.
    strict_1.default.equal(sim.buy('flower', 'hoa', 1).ok, true);
    strict_1.default.equal(S.inv.hoa, 1);
    strict_1.default.equal(boundOf(sim, 'hoa'), 1);
    strict_1.default.equal(sim.unboundOf('hoa'), 0);
    // Bot gift of the bound hoa is refused (with a lock message).
    S.social.friends.push('b1');
    const g0 = sim.gift('b1', 'hoa');
    strict_1.default.equal(g0.ok, false);
    strict_1.default.match(g0.msg, /khóa/);
    strict_1.default.equal(S.inv.hoa, 1, 'refused gift moves nothing');
    // Player gift of the bound hoa is refused too.
    S.social.friends.push('peer1');
    const g1 = sim.giftPlayerGive('peer1', 'hoa');
    strict_1.default.equal(g1.ok, false);
    strict_1.default.match(g1.msg, /khóa/);
    // P2P trade offering the bound hoa is refused.
    const simB = freshSim('Binh');
    const v = (0, index_js_1.validateOfferSide)(sim, { items: { hoa: 1 } });
    strict_1.default.equal(v.ok, false);
    strict_1.default.match(v.msg, /khóa/);
    // An UNBOUND hoa (added free) gifts fine.
    sim.addItem('hoa', 1);
    strict_1.default.equal(sim.unboundOf('hoa'), 1);
    const g2 = sim.gift('b1', 'hoa');
    strict_1.default.equal(g2.ok, true, g2.msg);
    strict_1.default.equal(S.inv.hoa, 1, 'the unbound unit left, the bound one stayed');
    strict_1.default.equal(boundOf(sim, 'hoa'), 1);
    // ...and trades fine — the unbound unit leaves, the bound one stays.
    sim.addItem('hoa', 1);
    const r = (0, index_js_1.commitP2PTrade)(confirmedSession({ items: { hoa: 1 } }, {}, 'tr_ac3'), sim, simB);
    strict_1.default.equal(r.ok, true, r.msg);
    strict_1.default.equal(S.inv.hoa, 1);
    strict_1.default.equal(boundOf(sim, 'hoa'), 1);
    strict_1.default.equal(simB.getState().inv.hoa, 1);
    strict_1.default.equal(simB.boundOf('hoa'), 0, 'received items are unbound');
});
// ── 6. Bound NPC sale pays back into locked ────────────────────────────────
(0, node_test_1.test)('anticlone: bound sale proceeds go to locked, unbound sale to free, mixed splits', () => {
    resetClock();
    // NOTE: every fresh sim starts with 1 UNBOUND banhmi, so the bound-sale
    // legs use tradac (no starter unit) — unbound-first taking would
    // otherwise sell the free starter unit, not the bound one.
    // (a) All-bound sale: proceeds stay locked.
    const sim = freshSim();
    strict_1.default.equal(sim.buy('grocery', 'tradac', 1).ok, true); // bound (5,500: sunny-day drink markup)
    const cashAfterBuy = cashOf(sim);
    const lockedBefore = lockedOf(sim);
    const amtT = sim.buyPrice('tradac', 0.7); // demand-adjusted; read before the sale
    const r0 = sim.sellNPC('tradac', 1, 0.7);
    strict_1.default.equal(r0.ok, true, r0.msg);
    strict_1.default.equal(cashOf(sim), cashAfterBuy + amtT);
    strict_1.default.equal(lockedOf(sim), lockedBefore + amtT);
    strict_1.default.equal(sim.freeCash(), 0, 'bound proceeds are not transferable');
    // (b) All-unbound sale: proceeds are free.
    const sim2 = freshSim();
    sim2.getState().locked = 0; // established player: nothing locked
    sim2.addItem('banhmi', 1);
    const amt = sim2.buyPrice('banhmi', 0.7); // demand-adjusted; read before the sale
    strict_1.default.equal(sim2.sellNPC('banhmi', 1, 0.7).ok, true);
    strict_1.default.equal(lockedOf(sim2), 0);
    strict_1.default.equal(sim2.freeCash(), 500000 + amt);
    // (c) Mixed sale: 1 bound + 2 unbound banhmi, all 3 sold — unbound
    // taken first, split exact (bound amt locked, free 2x amt).
    const sim3 = freshSim();
    strict_1.default.equal(sim3.buy('grocery', 'banhmi', 1).ok, true); // bound 1
    sim3.addItem('banhmi', 1); // unbound 1 (plus the starter unbound 1)
    const locked3 = lockedOf(sim3);
    const amt3 = sim3.buyPrice('banhmi', 0.7);
    strict_1.default.equal(sim3.sellNPC('banhmi', 3, 0.7).ok, true);
    strict_1.default.equal(cashOf(sim3), 485000 + amt3 * 3);
    strict_1.default.equal(lockedOf(sim3), locked3 + amt3, 'exactly one bound unit sold');
    strict_1.default.equal(sim3.freeCash(), amt3 * 2, 'exactly two unbound units sold');
    strict_1.default.ok(reconcileOk(sim3));
});
// ── 7. Bank carries locked ─────────────────────────────────────────────────
(0, node_test_1.test)('anticlone: deposit/withdraw preserves locked; bank spend burns locked', () => {
    resetClock();
    const sim = freshSim();
    const S = sim.getState();
    strict_1.default.equal(sim.deposit(200000).ok, true);
    strict_1.default.equal(S.cash, 300000);
    strict_1.default.equal(S.bank, 200000);
    strict_1.default.equal(lockedOf(sim), 500000);
    strict_1.default.equal(sim.lockedCash(), 300000);
    strict_1.default.equal(sim.lockedBank(), 200000);
    strict_1.default.equal(sim.freeCash(), 0);
    strict_1.default.equal(sim.withdraw(100000).ok, true);
    strict_1.default.equal(S.cash, 400000);
    strict_1.default.equal(S.bank, 100000);
    strict_1.default.equal(sim.lockedCash(), 400000);
    strict_1.default.equal(sim.lockedBank(), 100000);
    // Spend 450k (cash 400k + bank 50k): burns all 450k of locked first.
    strict_1.default.equal(sim.spend(450000, 'test_spend', 'test').ok, true);
    strict_1.default.equal(S.cash, 0);
    strict_1.default.equal(S.bank, 50000);
    strict_1.default.equal(lockedOf(sim), 50000);
    // Earn 100k free: cash 100k, 50k of it locked, 50k free.
    earnFree(sim, 100000);
    strict_1.default.equal(sim.freeCash(), 50000);
    strict_1.default.ok(reconcileOk(sim));
});
// ── 8. Migration ───────────────────────────────────────────────────────────
(0, node_test_1.test)('anticlone: migration locks max(0, 500k - spent), tax excluded, fresh stays 500k', () => {
    resetClock();
    const migrate = (snk) => {
        const src = freshSim();
        const obj = JSON.parse(src.serialize());
        delete obj.locked;
        delete obj.boundInv;
        obj.econ.snk = snk;
        const sim2 = new index_js_1.Sim({ now: () => fakeNow });
        sim2.deserialize(JSON.stringify(obj));
        return sim2;
    };
    // Spent nothing → locked 500k.
    strict_1.default.equal(lockedOf(migrate({})), 500000);
    // Spent 200k → locked 300k.
    strict_1.default.equal(lockedOf(migrate({ shop_buy: 200000 })), 300000);
    // Spent 529k (the user's own account) → locked 0.
    strict_1.default.equal(lockedOf(migrate({ shop_buy: 300500, rent: 59700, medical: 50000, fine: 30000, bail: 50000, ugc_fee: 20000, swap_buy: 12500, utility: 6000 })), 0);
    // Tax does NOT count as spending: 400k spent + 50k tax → locked 100k.
    strict_1.default.equal(lockedOf(migrate({ shop_buy: 400000, tax: 50000 })), 100000);
    // boundInv defaults to {} and never claims units the save does not own.
    const sim = migrate({});
    strict_1.default.deepEqual(sim.getState().boundInv, {});
    strict_1.default.equal(sim.freeCash(), 0);
});
// ── 9. Earned money is free and transferable ───────────────────────────────
(0, node_test_1.test)('anticlone: earnings (quest/wage/sale style) land in free and trade', () => {
    resetClock();
    const simA = freshSim('An');
    const simB = freshSim('Binh');
    // Three different earning types, all free.
    earnFree(simA, 20000); // quest reward style
    simA.post({ from: 'sys', to: 'cash', gross: 15000, type: 'wage', ref: 'test' });
    simA.post({ from: 'sys', to: 'cash', gross: 5000, type: 'interest', ref: 'test' });
    strict_1.default.equal(simA.freeCash(), 40000);
    strict_1.default.equal(lockedOf(simA), 500000);
    // The full 40k (minus 5% tax on the 38k offer = 1.9k) trades.
    const r = (0, index_js_1.commitP2PTrade)(confirmedSession({ cash: 38000 }, {}, 'tr_ac4'), simA, simB);
    strict_1.default.equal(r.ok, true, r.msg);
    strict_1.default.equal(cashOf(simB), 500000 + 38000);
    strict_1.default.ok(reconcileOk(simA));
});
// ── 10. Pickpocket: no P2P cash channel ─────────────────────────────────────
(0, node_test_1.test)('anticlone: pickpocket loot is conjured free money; no victim loses cash', () => {
    resetClock();
    const simA = freshSim('An');
    const simB = freshSim('Binh');
    simA.setPos(60, 10, 'city'); // non-safe zone (spawn Z20 is safe)
    simA.getState().skills.kheotay = { lv: 10, xp: 0 };
    Math.random = () => 0.001; // force the success roll
    try {
        const r = simA.pickpocket('b1');
        strict_1.default.equal(r.ok, true, r.msg);
        // Loot 10-15k conjured by the game, never taken from B.
        strict_1.default.equal(cashOf(simB), 500000, 'the "victim" loses nothing');
        strict_1.default.equal(lockedOf(simA), 500000, 'loot does not touch locked');
        strict_1.default.ok(simA.freeCash() >= 10000 && simA.freeCash() <= 15000, 'loot is free: ' + simA.freeCash());
    }
    finally {
        restoreRandom();
    }
});
// ── 11. Crafting inherits bound ─────────────────────────────────────────────
(0, node_test_1.test)('anticlone: craft/cook/craftBait products inherit bound from any bound input', () => {
    resetClock();
    // craft: 2 bound go -> 1 bound f_ghe (worker lv 1 recipe).
    const sim = freshSim();
    const S = sim.getState();
    S.jobs.worker = { lv: 1, xp: 0 };
    sim.addItem('go', 2, 2);
    strict_1.default.equal(sim.craft('ghe').ok, true);
    strict_1.default.equal(S.inv.f_ghe, 1);
    strict_1.default.equal(boundOf(sim, 'f_ghe'), 1);
    // Same recipe with unbound wood -> unbound chair.
    const sim2 = freshSim();
    sim2.getState().jobs.worker = { lv: 1, xp: 0 };
    sim2.addItem('go', 2);
    strict_1.default.equal(sim2.craft('ghe').ok, true);
    strict_1.default.equal(boundOf(sim2, 'f_ghe'), 0);
    // craftBait: 1 bound caro -> 2 bound moi.
    const sim3 = freshSim();
    sim3.addItem('caro', 1, 1);
    strict_1.default.equal(sim3.craftBait().ok, true);
    strict_1.default.equal(sim3.getState().inv.moi, 2);
    strict_1.default.equal(boundOf(sim3, 'moi'), 2);
});
// ── 12. Market: bound listings ─────────────────────────────────────────────
(0, node_test_1.test)('anticlone: market listing records bound; cancel restores it; bound sale pays locked', () => {
    resetClock();
    const sim = freshSim();
    const S = sim.getState();
    // NOTE: nuoc, not banhmi — every fresh sim starts with 1 unbound
    // banhmi, which would muddy the bound counts.
    strict_1.default.equal(sim.buy('grocery', 'nuoc', 2).ok, true); // 2 bound (8k each)
    strict_1.default.equal(boundOf(sim, 'nuoc'), 2);
    // List 1: the listing remembers 1 bound unit (fee 2k burns locked).
    const lockedAfterBuy = lockedOf(sim);
    strict_1.default.equal(sim.mkList('nuoc', 8000, 1).ok, true);
    strict_1.default.equal(lockedOf(sim), lockedAfterBuy - 2000);
    const l = S.mk.listings.find((x) => x.seller === 'me' && x.status === 'active');
    strict_1.default.ok(l, 'listing exists');
    strict_1.default.equal(l.bound, 1);
    strict_1.default.equal(boundOf(sim, 'nuoc'), 1, 'one bound unit left in the bag');
    // Cancel: the bound unit comes back bound.
    strict_1.default.equal(sim.mkCancel(l.id).ok, true);
    strict_1.default.equal(boundOf(sim, 'nuoc'), 2);
    // Re-list and let the system buy it: sale proceeds go to locked.
    strict_1.default.equal(sim.mkList('nuoc', 8000, 1).ok, true);
    const l2 = S.mk.listings.find((x) => x.seller === 'me' && x.status === 'active');
    const lockedBeforeSale = lockedOf(sim);
    Math.random = () => 0.001; // force the hourly sale roll
    try {
        sim.mkHour();
    }
    finally {
        restoreRandom();
    }
    strict_1.default.equal(l2.status, 'sold');
    // 8,000 - 5% tax (400) = 7,600 back into locked.
    strict_1.default.equal(lockedOf(sim), lockedBeforeSale + 7600);
    strict_1.default.equal(sim.freeCash(), 0);
});
// ── 13. Pawn: bound loan stays locked, redeem restores bound ───────────────
(0, node_test_1.test)('anticlone: pawning a bound unit loans locked money; redeem returns it bound', () => {
    resetClock();
    const sim = freshSim();
    const S = sim.getState();
    strict_1.default.equal(sim.buy('rod', 'cancau', 1).ok, true); // 80k, bound
    strict_1.default.equal(boundOf(sim, 'cancau'), 1);
    const lockedAfterBuy = lockedOf(sim);
    strict_1.default.equal(sim.pawnItem('cancau').ok, true);
    strict_1.default.equal(S.pawn.length, 1);
    strict_1.default.equal(S.pawn[0].bound, true);
    // Loan 45% of 80,000 = 36,000, paid into locked.
    strict_1.default.equal(lockedOf(sim), lockedAfterBuy + 36000);
    strict_1.default.equal(sim.freeCash(), 0);
    strict_1.default.equal(sim.redeem(S.pawn[0].id).ok, true);
    strict_1.default.equal(S.inv.cancau, 1);
    strict_1.default.equal(boundOf(sim, 'cancau'), 1, 'redeemed unit is bound again');
    strict_1.default.ok(reconcileOk(sim));
});
// ── 14. Swap corner carries bound ──────────────────────────────────────────
(0, node_test_1.test)('anticlone: swap buy pays locked share, swap sell binds, item swap inherits', () => {
    resetClock();
    // (a) Sell 2 bound rau to the bot: net proceeds stay locked.
    const sim = freshSim();
    sim.addItem('rau', 2, 2);
    sim.getState().swaps = [{ id: 'sw1', type: 'buy', item: 'rau', q: 2, price: 6000, bot: 'X', done: false }];
    sim.getState().swapDay = sim.day(); // swaps() regenerates when swapDay != today
    const lockedBefore = lockedOf(sim);
    strict_1.default.equal(sim.swapAccept('sw1').ok, true);
    // 6,000 - 5% tax (300) = 5,700 net, all bound.
    strict_1.default.equal(lockedOf(sim), lockedBefore + 5700);
    strict_1.default.equal(sim.freeCash(), 0);
    // (b) Buy 2 rau from the bot with locked money: both units bound.
    const sim2 = freshSim();
    sim2.getState().swaps = [{ id: 'sw2', type: 'sell', item: 'rau', q: 2, price: 6000, bot: 'X', done: false }];
    sim2.getState().swapDay = sim2.day();
    strict_1.default.equal(sim2.swapAccept('sw2').ok, true);
    strict_1.default.equal(boundOf(sim2, 'rau'), 2);
    // (c) Item swap: give 2 bound rau, get 1 cachua — the cachua is bound.
    const sim3 = freshSim();
    sim3.addItem('rau', 2, 2);
    sim3.getState().swaps = [{ id: 'sw3', type: 'swap', item: 'cachua', q: 1, want: 'rau', wq: 2, bot: 'X', done: false }];
    sim3.getState().swapDay = sim3.day();
    strict_1.default.equal(sim3.swapAccept('sw3').ok, true);
    strict_1.default.equal(boundOf(sim3, 'cachua'), 1);
});
// ── 15. Haggle carries bound ───────────────────────────────────────────────
(0, node_test_1.test)('anticlone: haggle sell of a bound unit pays locked; haggle buy with locked binds', () => {
    resetClock();
    // Sell: 1 bound tradac haggled at m=1 (tradac has no starter unit —
    // the fresh sim's 1 starter banhmi is unbound and would be sold first).
    const sim = freshSim();
    strict_1.default.equal(sim.buy('grocery', 'tradac', 1).ok, true);
    const lockedBefore = lockedOf(sim);
    const h0 = sim.hagStart('sell', 'tradac', 1);
    if (!h0.ok)
        strict_1.default.fail('hagStart sell failed: ' + h0.msg);
    const r0 = sim.hagOffer(h0.sid, 1);
    if (!r0.ok)
        strict_1.default.fail('hagOffer sell failed: ' + r0.msg);
    strict_1.default.equal(r0.amt > 0, true);
    strict_1.default.equal(lockedOf(sim), lockedBefore + r0.amt, 'the whole bound sale stays locked');
    strict_1.default.equal(sim.freeCash(), 0);
    // Buy: 1 rau haggled at m=1, paid with locked money → bound.
    const sim2 = freshSim();
    const h1 = sim2.hagStart('buy', 'rau', 1);
    if (!h1.ok)
        strict_1.default.fail('hagStart buy failed: ' + h1.msg);
    const r1 = sim2.hagOffer(h1.sid, 1);
    if (!r1.ok)
        strict_1.default.fail('hagOffer buy failed: ' + r1.msg);
    strict_1.default.equal(sim2.getState().inv.rau, 1);
    strict_1.default.equal(boundOf(sim2, 'rau'), 1);
});
