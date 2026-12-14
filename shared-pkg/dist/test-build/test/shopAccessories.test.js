"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Chibi — shop accessories: hats, nón, bags, shoes (+ fancy tops/bottoms).
// Run: npm test (in packages/shared).
//
// The shop OWNS the accessory slots (appearance.ts): buying a CLOTHES
// item with slot acc / bag / shoes / top / bottom unlocks it into the
// wardrobe (Sim.buyCloth, same flow as the old clothes); equipping it
// (Sim.equip) writes the LookDef slot and syncClothingAppearance maps
// it onto S.appearance, so the chibi renderer draws it in-world and in
// every preview. Unequip returns the slot to its default. Ownership is
// enforced server-side (equip refuses an id not in the wardrobe) and
// everything persists through serialize / deserialize.
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const clothes_js_1 = require("../src/clothes.js");
const appearance_js_1 = require("../src/appearance.js");
const chibi_js_1 = require("../src/chibi.js");
const T0 = 1700000000000;
function freshSim() {
    const sim = new index_js_1.Sim({ now: () => T0 });
    sim.newState('Test');
    const S = sim.getState();
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
    return sim;
}
/** A rich player: enough cash for the whole catalogue several times over. */
function richSim() {
    const sim = freshSim();
    sim.getState().cash = 100_000_000;
    return sim;
}
function gridOf(ap, frame = 0, front = true) {
    const g = new chibi_js_1.ChibiGrid(chibi_js_1.CHIBI_GRID_W, chibi_js_1.CHIBI_GRID_H);
    (0, chibi_js_1.drawChibi)(g, ap, frame, front);
    return g;
}
/** Cells that differ between two in-world sprites (what the world draws). */
function spriteDiff(a, b) {
    const sa = (0, chibi_js_1.renderChibiSprite)(a, 0, true);
    const sb = (0, chibi_js_1.renderChibiSprite)(b, 0, true);
    let n = 0;
    for (let y = 0; y < sa.h; y++) {
        for (let x = 0; x < sa.w; x++) {
            if (sa.get(x, y) !== sb.get(x, y))
                n++;
        }
    }
    return n;
}
// ── The catalogue (id → slot / style / colour / price) ─────────────────────
// Prices: accessories are early-game items (lv-1 earns 0.6–1.5M/hour;
// bicycle 1.75M, motorbike 22.5M) — a beanie is ~20 min of play, a fancy
// coat a few hours, never vehicle money.
const NEW_ITEMS = [
    // Hats: caps
    { id: 'cap_red', slot: 'acc', style: 'cap', color: 'red', p: 400000 },
    { id: 'cap_blue', slot: 'acc', style: 'cap', color: 'blue', p: 400000 },
    { id: 'cap_green', slot: 'acc', style: 'cap', color: 'green', p: 400000 },
    { id: 'cap_pink', slot: 'acc', style: 'cap', color: 'pink', p: 450000 },
    // Hats: beanies
    { id: 'beanie_red', slot: 'acc', style: 'beanie', color: 'red', p: 350000 },
    { id: 'beanie_blue', slot: 'acc', style: 'beanie', color: 'blue', p: 350000 },
    { id: 'beanie_yellow', slot: 'acc', style: 'beanie', color: 'yellow', p: 350000 },
    { id: 'beanie_purple', slot: 'acc', style: 'beanie', color: 'purple', p: 400000 },
    { id: 'beanie_grey', slot: 'acc', style: 'beanie', color: 'grey', p: 350000 },
    // Hats: berets
    { id: 'beret_maroon', slot: 'acc', style: 'beret', color: 'maroon', p: 550000 },
    { id: 'beret_pink', slot: 'acc', style: 'beret', color: 'pink', p: 550000 },
    { id: 'beret_purple', slot: 'acc', style: 'beret', color: 'purple', p: 550000 },
    // Conical / straw hats (fixed straw colours in the renderer)
    { id: 'straw', slot: 'acc', style: 'straw', color: 'blue', p: 350000 },
    // Hats: headscarves
    { id: 'headscarf_green', slot: 'acc', style: 'headscarf', color: 'green', p: 400000 },
    { id: 'headscarf_pink', slot: 'acc', style: 'headscarf', color: 'pink', p: 400000 },
    // Bags: backpacks
    { id: 'backpack_brown', slot: 'bag', style: 'backpack', color: 'brown', p: 400000 },
    { id: 'backpack_green', slot: 'bag', style: 'backpack', color: 'green', p: 450000 },
    { id: 'backpack_yellow', slot: 'bag', style: 'backpack', color: 'yellow', p: 450000 },
    { id: 'backpack_purple', slot: 'bag', style: 'backpack', color: 'purple', p: 500000 },
    // Bags: handbags
    { id: 'handbag_pink', slot: 'bag', style: 'handbag', color: 'pink', p: 650000 },
    { id: 'handbag_red', slot: 'bag', style: 'handbag', color: 'red', p: 650000 },
    { id: 'handbag_brown', slot: 'bag', style: 'handbag', color: 'brown', p: 600000 },
    // Bags: basket + shoulder bags
    { id: 'basket_bag', slot: 'bag', style: 'basket', color: 'brown', p: 300000 },
    { id: 'shoulder_brown', slot: 'bag', style: 'shoulder', color: 'brown', p: 450000 },
    { id: 'shoulder_grey', slot: 'bag', style: 'shoulder', color: 'grey', p: 450000 },
    { id: 'shoulder_orange', slot: 'bag', style: 'shoulder', color: 'orange', p: 500000 },
    { id: 'shoulder_red', slot: 'bag', style: 'shoulder', color: 'red', p: 500000 },
    // Shoes: heels (the only shop-only shoe type — the Appearance spec has
    // no shoe-colour slot, so same-type colour variants would render
    // identically; sneakers / sandals / boots are free at creation)
    { id: 'heels', slot: 'shoes', style: 'heels', color: 'blue', p: 700000 },
    // Fancy tops
    { id: 'jacket_orange', slot: 'top', style: 'jacket', color: 'orange', p: 1200000 },
    { id: 'jacket_teal', slot: 'top', style: 'jacket', color: 'teal', p: 1200000 },
    { id: 'jacket_red', slot: 'top', style: 'jacket', color: 'red', p: 1300000 },
    { id: 'jacket_green', slot: 'top', style: 'jacket', color: 'green', p: 1200000 },
    { id: 'blazer_navy', slot: 'top', style: 'blazer', color: 'navy', p: 1800000 },
    { id: 'blazer_grey', slot: 'top', style: 'blazer', color: 'grey', p: 1700000 },
    { id: 'blazer_maroon', slot: 'top', style: 'blazer', color: 'maroon', p: 1800000 },
    { id: 'vest_orange', slot: 'top', style: 'vest', color: 'orange', p: 950000 },
    { id: 'vest_green', slot: 'top', style: 'vest', color: 'green', p: 950000 },
    { id: 'vest_yellow', slot: 'top', style: 'vest', color: 'yellow', p: 1000000 },
    { id: 'coat_white', slot: 'top', style: 'coat', color: 'white', p: 2000000 },
    { id: 'coat_brown', slot: 'top', style: 'coat', color: 'brown', p: 1900000 },
    { id: 'coat_navy', slot: 'top', style: 'coat', color: 'navy', p: 2100000 },
    { id: 'robe_brown', slot: 'top', style: 'robe', color: 'brown', p: 2200000 },
    { id: 'robe_purple', slot: 'top', style: 'robe', color: 'purple', p: 2300000 },
    { id: 'striped_navy', slot: 'top', style: 'striped', color: 'navy', p: 900000 },
    { id: 'striped_maroon', slot: 'top', style: 'striped', color: 'maroon', p: 900000 },
    { id: 'striped_purple', slot: 'top', style: 'striped', color: 'purple', p: 900000 },
    // Fancy bottoms
    { id: 'pants_navy', slot: 'bottom', style: 'pants', color: 'navy', p: 750000 },
    { id: 'pants_dark', slot: 'bottom', style: 'pants', color: 'dark', p: 750000 },
    { id: 'pants_green', slot: 'bottom', style: 'pants', color: 'green', p: 700000 },
    { id: 'pants_pink', slot: 'bottom', style: 'pants', color: 'pink', p: 750000 },
    { id: 'skirt_pink', slot: 'bottom', style: 'skirt', color: 'pink', p: 650000 },
    { id: 'skirt_blue', slot: 'bottom', style: 'skirt', color: 'blue', p: 650000 },
    { id: 'skirt_grey', slot: 'bottom', style: 'skirt', color: 'grey', p: 600000 },
    { id: 'skirt_green', slot: 'bottom', style: 'skirt', color: 'green', p: 650000 },
    { id: 'shorts_blue', slot: 'bottom', style: 'shorts', color: 'blue', p: 500000 },
    { id: 'shorts_pink', slot: 'bottom', style: 'shorts', color: 'pink', p: 500000 },
    { id: 'shorts_grey', slot: 'bottom', style: 'shorts', color: 'grey', p: 450000 },
];
(0, node_test_1.test)('shopAccessories: the catalogue is 57 items, all priced, all in a real slot', () => {
    strict_1.default.equal(NEW_ITEMS.length, 57);
    const ids = new Set(NEW_ITEMS.map((x) => x.id));
    strict_1.default.equal(ids.size, 57, 'no duplicate ids');
    for (const item of NEW_ITEMS) {
        const c = clothes_js_1.CLOTHES[item.id];
        strict_1.default.ok(c, item.id + ' must exist in CLOTHES');
        strict_1.default.equal(c.slot, item.slot, item.id + ' slot');
        strict_1.default.equal(c.style, item.style, item.id + ' style');
        strict_1.default.equal(c.p, item.p, item.id + ' price');
        strict_1.default.ok(c.p > 0, item.id + ' must be a priced shop item (p > 0 lists it)');
        strict_1.default.ok(c.p < 2_500_000, item.id + ' must stay far below vehicle money');
    }
    // The server's clothes-shop list is exactly CLOTHES with p > 0, so
    // every new item appears in the shop with no server change.
    const listed = Object.keys(clothes_js_1.CLOTHES).filter((id) => clothes_js_1.CLOTHES[id].p > 0);
    for (const item of NEW_ITEMS)
        strict_1.default.ok(listed.includes(item.id), item.id + ' must be listed');
});
(0, node_test_1.test)('shopAccessories: every catalogue item maps to its real Appearance slot', () => {
    for (const item of NEW_ITEMS) {
        if (item.slot === 'acc') {
            const ap = (0, appearance_js_1.appearanceFromLook)({ top: 'tee_white', bottom: 'jeans_blue', acc: item.id });
            if (item.style === 'straw') {
                strict_1.default.equal(ap.hat, 'straw', item.id);
            }
            else {
                strict_1.default.equal(ap.hat, item.style, item.id + ' hat');
                strict_1.default.equal(ap.hatColor, item.color, item.id + ' hatColor');
            }
        }
        else if (item.slot === 'bag') {
            const ap = (0, appearance_js_1.appearanceFromLook)({ top: 'tee_white', bottom: 'jeans_blue', bag: item.id });
            strict_1.default.equal(ap.bag, item.style, item.id + ' bag');
            strict_1.default.equal(ap.bagColor, item.color, item.id + ' bagColor');
        }
        else if (item.slot === 'shoes') {
            const ap = (0, appearance_js_1.appearanceFromLook)({ top: 'tee_white', bottom: 'jeans_blue', shoes: item.id });
            strict_1.default.equal(ap.shoes, item.style, item.id + ' shoes');
        }
        else if (item.slot === 'top') {
            const ap = (0, appearance_js_1.appearanceFromLook)({ top: item.id, bottom: 'jeans_blue' });
            strict_1.default.equal(ap.top.style, item.style, item.id + ' top style');
            strict_1.default.equal(ap.top.color, item.color, item.id + ' top color');
        }
        else if (item.slot === 'bottom') {
            const ap = (0, appearance_js_1.appearanceFromLook)({ top: 'tee_white', bottom: item.id });
            strict_1.default.equal(ap.bottom.style, item.style, item.id + ' bottom style');
            strict_1.default.equal(ap.bottom.color, item.color, item.id + ' bottom color');
        }
    }
    // The old accessories still map exactly as before (no regression).
    strict_1.default.equal((0, appearance_js_1.appearanceFromLook)({ top: 'tee_white', bottom: 'jeans_blue', acc: 'cap' }).hatColor, 'teal');
    strict_1.default.equal((0, appearance_js_1.appearanceFromLook)({ top: 'tee_white', bottom: 'jeans_blue', acc: 'helmet' }).hatColor, 'red');
    strict_1.default.equal((0, appearance_js_1.appearanceFromLook)({ top: 'tee_white', bottom: 'jeans_blue', acc: 'nonla' }).hat, 'nonla');
    strict_1.default.equal((0, appearance_js_1.appearanceFromLook)({ top: 'tee_white', bottom: 'jeans_blue', acc: 'glasses' }).glasses, true);
});
// ── Buy → unlock ────────────────────────────────────────────────────────────
(0, node_test_1.test)('shopAccessories: buyCloth unlocks the item and charges exactly its price', () => {
    const sim = richSim();
    const S = sim.getState();
    const cash0 = S.cash;
    const sample = ['cap_red', 'beanie_blue', 'beret_maroon', 'straw', 'headscarf_green',
        'backpack_brown', 'handbag_pink', 'basket_bag', 'shoulder_red', 'heels',
        'jacket_orange', 'blazer_navy', 'vest_green', 'coat_white', 'robe_brown',
        'striped_navy', 'pants_navy', 'skirt_pink', 'shorts_blue'];
    let spent = 0;
    for (const id of sample) {
        const r = sim.buyCloth(id);
        strict_1.default.ok(r.ok, id + ': ' + r.msg);
        strict_1.default.ok(S.wardrobe.includes(id), id + ' must be owned after buying');
        spent += clothes_js_1.CLOTHES[id].p;
    }
    strict_1.default.equal(S.cash, cash0 - spent, 'cash drops by the exact catalogue total');
    // Re-buying an owned item is refused and charges nothing.
    const cash1 = S.cash;
    strict_1.default.equal(sim.buyCloth('cap_red').ok, false);
    strict_1.default.equal(S.cash, cash1);
    // A broke player cannot buy: a fresh player starts with the 500k
    // starter, which covers a 400k cap — but not 700k heels.
    const poor = freshSim();
    strict_1.default.equal(poor.buyCloth('heels').ok, false);
    strict_1.default.ok(!poor.getState().wardrobe.includes('heels'));
    // An unknown id cannot be bought.
    strict_1.default.equal(sim.buyCloth('nope_nope').ok, false);
});
// ── Equip → visible in-world ────────────────────────────────────────────────
(0, node_test_1.test)('shopAccessories: equipping a bought hat changes the slot and the pixels', () => {
    const sim = richSim();
    const S = sim.getState();
    for (const id of ['cap_red', 'beanie_blue', 'beret_purple', 'straw', 'headscarf_green'])
        sim.buyCloth(id);
    const plain = { ...appearance_js_1.DEFAULT_APPEARANCE };
    strict_1.default.ok(sim.equip('acc', 'cap_red').ok);
    strict_1.default.equal(S.appearance.hat, 'cap');
    strict_1.default.equal(S.appearance.hatColor, 'red');
    strict_1.default.equal(gridOf(S.appearance).get(12, 11), '#7A1E12', 'red cap brim');
    strict_1.default.ok(spriteDiff(plain, S.appearance) > 0, 'in-world sprite shows the cap');
    strict_1.default.ok(sim.equip('acc', 'beanie_blue').ok);
    strict_1.default.equal(S.appearance.hat, 'beanie');
    strict_1.default.equal(S.appearance.hatColor, 'blue');
    strict_1.default.equal(gridOf(S.appearance).get(18, 12), '#1A3870', 'blue beanie band');
    strict_1.default.ok(sim.equip('acc', 'beret_purple').ok);
    strict_1.default.equal(S.appearance.hat, 'beret');
    strict_1.default.equal(S.appearance.hatColor, 'purple');
    strict_1.default.equal(gridOf(S.appearance).get(18, 12), '#422550', 'purple beret band');
    strict_1.default.ok(sim.equip('acc', 'straw').ok);
    strict_1.default.equal(S.appearance.hat, 'straw');
    strict_1.default.equal(gridOf(S.appearance).get(30, 11), '#B8961F', 'straw hat brim');
    strict_1.default.ok(spriteDiff(plain, S.appearance) > 0, 'in-world sprite shows the straw hat');
    strict_1.default.ok(sim.equip('acc', 'headscarf_green').ok);
    strict_1.default.equal(S.appearance.hat, 'headscarf');
    strict_1.default.equal(S.appearance.hatColor, 'green');
    strict_1.default.equal(gridOf(S.appearance).get(8, 12), '#4A8B4A', 'green headscarf tail');
});
(0, node_test_1.test)('shopAccessories: equipping a bought bag changes the slot and the pixels', () => {
    const sim = richSim();
    const S = sim.getState();
    for (const id of ['backpack_brown', 'handbag_pink', 'basket_bag', 'shoulder_orange'])
        sim.buyCloth(id);
    const plain = { ...appearance_js_1.DEFAULT_APPEARANCE };
    strict_1.default.ok(sim.equip('bag', 'backpack_brown').ok);
    strict_1.default.equal(S.appearance.bag, 'backpack');
    strict_1.default.equal(S.appearance.bagColor, 'brown');
    strict_1.default.equal(gridOf(S.appearance).get(13, 30), '#7A5A3A', 'brown backpack strap');
    strict_1.default.ok(spriteDiff(plain, S.appearance) > 0, 'in-world sprite shows the backpack');
    strict_1.default.ok(sim.equip('bag', 'handbag_pink').ok);
    strict_1.default.equal(S.appearance.bag, 'handbag');
    strict_1.default.equal(S.appearance.bagColor, 'pink');
    strict_1.default.equal(gridOf(S.appearance).get(29, 43), '#E87AA8', 'pink handbag');
    strict_1.default.ok(sim.equip('bag', 'basket_bag').ok);
    strict_1.default.equal(S.appearance.bag, 'basket');
    strict_1.default.equal(S.appearance.bagColor, 'brown');
    strict_1.default.equal(gridOf(S.appearance).get(5, 45), '#5A4028', 'basket');
    strict_1.default.ok(sim.equip('bag', 'shoulder_orange').ok);
    strict_1.default.equal(S.appearance.bag, 'shoulder');
    strict_1.default.equal(S.appearance.bagColor, 'orange');
    strict_1.default.equal(gridOf(S.appearance).get(16, 31), '#9A4010', 'orange shoulder strap');
});
(0, node_test_1.test)('shopAccessories: equipping heels changes the shoes slot and the pixels', () => {
    const sim = richSim();
    const S = sim.getState();
    sim.buyCloth('heels');
    const plain = { ...appearance_js_1.DEFAULT_APPEARANCE };
    strict_1.default.equal(gridOf(plain).get(14, 57), '#F0F0F0', 'default sneakers are white');
    strict_1.default.ok(sim.equip('shoes', 'heels').ok);
    strict_1.default.equal(S.appearance.shoes, 'heels');
    strict_1.default.equal(gridOf(S.appearance).get(14, 57), '#8B2E4A', 'heels');
    strict_1.default.ok(spriteDiff(plain, S.appearance) > 0, 'in-world sprite shows the heels');
});
(0, node_test_1.test)('shopAccessories: fancy tops and bottoms equip and draw', () => {
    const sim = richSim();
    const S = sim.getState();
    for (const id of ['jacket_orange', 'blazer_navy', 'vest_green', 'coat_white', 'robe_brown',
        'striped_navy', 'pants_navy', 'skirt_pink', 'shorts_blue'])
        sim.buyCloth(id);
    const plain = { ...appearance_js_1.DEFAULT_APPEARANCE };
    strict_1.default.ok(sim.equip('top', 'jacket_orange').ok);
    strict_1.default.equal(S.appearance.top.style, 'jacket');
    strict_1.default.equal(S.appearance.top.color, 'orange');
    strict_1.default.equal(gridOf(S.appearance).get(15, 30), '#C85A1A', 'orange jacket shadow panel');
    strict_1.default.ok(spriteDiff(plain, S.appearance) > 0);
    strict_1.default.ok(sim.equip('top', 'blazer_navy').ok);
    strict_1.default.equal(S.appearance.top.style, 'blazer');
    strict_1.default.equal(S.appearance.top.color, 'navy');
    strict_1.default.equal(gridOf(S.appearance).get(14, 30), '#141D30', 'navy blazer lapel');
    strict_1.default.ok(sim.equip('top', 'vest_green').ok);
    strict_1.default.equal(S.appearance.top.style, 'vest');
    strict_1.default.equal(S.appearance.top.color, 'green');
    strict_1.default.equal(gridOf(S.appearance).get(11, 30), '#357035', 'green gile side panel');
    strict_1.default.ok(sim.equip('top', 'coat_white').ok);
    strict_1.default.equal(S.appearance.top.style, 'coat');
    strict_1.default.equal(S.appearance.top.color, 'white');
    strict_1.default.equal(gridOf(S.appearance).get(16, 30), '#E8E8E8', 'white coat placket');
    strict_1.default.ok(sim.equip('top', 'robe_brown').ok);
    strict_1.default.equal(S.appearance.top.style, 'robe');
    strict_1.default.equal(S.appearance.top.color, 'brown');
    strict_1.default.equal(gridOf(S.appearance).get(14, 35), '#7A5A3A', 'brown robe');
    strict_1.default.ok(sim.equip('top', 'striped_navy').ok);
    strict_1.default.equal(S.appearance.top.style, 'striped');
    strict_1.default.equal(S.appearance.top.color, 'navy');
    strict_1.default.equal(gridOf(S.appearance).get(13, 31), '#4A5C8A', 'navy stripe');
    strict_1.default.ok(sim.equip('bottom', 'pants_navy').ok);
    strict_1.default.equal(S.appearance.bottom.style, 'pants');
    strict_1.default.equal(S.appearance.bottom.color, 'navy');
    strict_1.default.equal(gridOf(S.appearance).get(15, 44), '#2B3A5C', 'navy trouser leg');
    strict_1.default.ok(sim.equip('bottom', 'skirt_pink').ok);
    strict_1.default.equal(S.appearance.bottom.style, 'skirt');
    strict_1.default.equal(S.appearance.bottom.color, 'pink');
    strict_1.default.equal(gridOf(S.appearance).get(18, 43), '#E87AA8', 'pink skirt');
    strict_1.default.ok(sim.equip('bottom', 'shorts_blue').ok);
    strict_1.default.equal(S.appearance.bottom.style, 'shorts');
    strict_1.default.equal(S.appearance.bottom.color, 'blue');
    strict_1.default.equal(gridOf(S.appearance).get(15, 45), '#3A5A8B', 'blue shorts');
});
// ── Unequip / ownership ─────────────────────────────────────────────────────
(0, node_test_1.test)('shopAccessories: unequipping returns each slot to its default', () => {
    const sim = richSim();
    const S = sim.getState();
    for (const id of ['cap_red', 'backpack_brown', 'heels', 'jacket_orange'])
        sim.buyCloth(id);
    strict_1.default.ok(sim.equip('acc', 'cap_red').ok);
    strict_1.default.ok(sim.equip('bag', 'backpack_brown').ok);
    strict_1.default.ok(sim.equip('shoes', 'heels').ok);
    strict_1.default.ok(sim.equip('top', 'jacket_orange').ok);
    strict_1.default.equal(S.appearance.hat, 'cap');
    strict_1.default.equal(S.appearance.bag, 'backpack');
    strict_1.default.equal(S.appearance.shoes, 'heels');
    strict_1.default.equal(S.appearance.top.style, 'jacket');
    strict_1.default.ok(sim.equip('acc', null).ok);
    strict_1.default.equal(S.appearance.hat, 'none');
    strict_1.default.equal(S.look.acc, null);
    strict_1.default.equal(S.appearance.bag, 'backpack', 'taking the hat off keeps the bag');
    strict_1.default.ok(sim.equip('bag', null).ok);
    strict_1.default.equal(S.appearance.bag, 'none');
    strict_1.default.equal(S.look.bag, null);
    strict_1.default.ok(sim.equip('shoes', null).ok);
    strict_1.default.equal(S.appearance.shoes, 'sneakers', 'shoes fall back to the default sneakers');
    strict_1.default.equal(S.look.shoes, null);
    strict_1.default.ok(sim.equip('top', null).ok);
    strict_1.default.equal(S.appearance.top.style, 'tee', 'top falls back to the default tee');
    strict_1.default.equal(S.appearance.top.color, 'white');
    // Fully unequipped, the sprite is the plain look again.
    strict_1.default.equal(spriteDiff(appearance_js_1.DEFAULT_APPEARANCE, S.appearance), 0);
});
(0, node_test_1.test)('shopAccessories: a player CANNOT equip an item they do not own', () => {
    const sim = richSim();
    const S = sim.getState();
    const before = JSON.stringify(S.appearance);
    for (const [slot, id] of [
        ['acc', 'cap_red'], ['bag', 'backpack_brown'], ['shoes', 'heels'],
        ['top', 'jacket_orange'], ['bottom', 'pants_navy'],
    ]) {
        strict_1.default.equal(sim.equip(slot, id).ok, false, slot + ':' + id + ' must be refused');
    }
    strict_1.default.equal(JSON.stringify(S.appearance), before, 'appearance must be untouched');
    strict_1.default.equal(S.look.acc, undefined);
    strict_1.default.equal(S.look.bag, undefined);
    strict_1.default.equal(S.look.shoes, undefined);
});
(0, node_test_1.test)('shopAccessories: equip refuses a wrong-slot item and an invented slot', () => {
    const sim = richSim();
    const S = sim.getState();
    for (const id of ['cap_red', 'backpack_brown', 'tee_red'])
        sim.buyCloth(id);
    strict_1.default.ok(sim.equip('bag', 'backpack_brown').ok);
    // A cap in the bag slot, a top in the bag slot, a bag in the top slot.
    strict_1.default.equal(sim.equip('bag', 'cap_red').ok, false);
    strict_1.default.equal(sim.equip('bag', 'tee_red').ok, false);
    strict_1.default.equal(sim.equip('top', 'backpack_brown').ok, false);
    strict_1.default.equal(S.appearance.bag, 'backpack', 'the worn bag survives the refused equips');
    strict_1.default.equal(sim.equip('design', 'cap_red').ok, false, 'no invented slot');
    strict_1.default.equal(sim.equip('hat', 'cap_red').ok, false, 'the slot is acc, not hat');
});
// ── Persistence ─────────────────────────────────────────────────────────────
(0, node_test_1.test)('shopAccessories: equipped items persist through save serialize/deserialize', () => {
    const sim = richSim();
    const S = sim.getState();
    for (const id of ['cap_red', 'backpack_brown', 'heels', 'jacket_orange', 'pants_navy'])
        sim.buyCloth(id);
    strict_1.default.ok(sim.equip('acc', 'cap_red').ok);
    strict_1.default.ok(sim.equip('bag', 'backpack_brown').ok);
    strict_1.default.ok(sim.equip('shoes', 'heels').ok);
    strict_1.default.ok(sim.equip('top', 'jacket_orange').ok);
    strict_1.default.ok(sim.equip('bottom', 'pants_navy').ok);
    const spriteBefore = (0, chibi_js_1.renderChibiSprite)(S.appearance, 0, true);
    const sim2 = new index_js_1.Sim({ now: () => T0 });
    const loaded = sim2.deserialize(sim.serialize());
    strict_1.default.ok(loaded.wardrobe.includes('cap_red'));
    strict_1.default.ok(loaded.wardrobe.includes('backpack_brown'));
    strict_1.default.ok(loaded.wardrobe.includes('heels'));
    strict_1.default.ok(loaded.wardrobe.includes('jacket_orange'));
    strict_1.default.ok(loaded.wardrobe.includes('pants_navy'));
    strict_1.default.equal(loaded.look.acc, 'cap_red');
    strict_1.default.equal(loaded.look.bag, 'backpack_brown');
    strict_1.default.equal(loaded.look.shoes, 'heels');
    strict_1.default.equal(loaded.look.top, 'jacket_orange');
    strict_1.default.equal(loaded.look.bottom, 'pants_navy');
    strict_1.default.equal(loaded.appearance.hat, 'cap');
    strict_1.default.equal(loaded.appearance.hatColor, 'red');
    strict_1.default.equal(loaded.appearance.bag, 'backpack');
    strict_1.default.equal(loaded.appearance.bagColor, 'brown');
    strict_1.default.equal(loaded.appearance.shoes, 'heels');
    strict_1.default.equal(loaded.appearance.top.style, 'jacket');
    strict_1.default.equal(loaded.appearance.top.color, 'orange');
    strict_1.default.equal(loaded.appearance.bottom.style, 'pants');
    strict_1.default.equal(loaded.appearance.bottom.color, 'navy');
    // The reloaded in-world sprite is pixel-identical.
    const spriteAfter = (0, chibi_js_1.renderChibiSprite)(loaded.appearance, 0, true);
    strict_1.default.equal(spriteDiff(S.appearance, loaded.appearance), 0);
    strict_1.default.equal(spriteAfter.get(12, 11), spriteBefore.get(12, 11));
});
(0, node_test_1.test)('shopAccessories: an old save with no bag/shoes slots loads as the plain look', () => {
    const sim = freshSim();
    const json = sim.serialize();
    const old = JSON.parse(json);
    const look = old.look;
    delete look.bag;
    delete look.shoes;
    const sim2 = new index_js_1.Sim({ now: () => T0 });
    const loaded = sim2.deserialize(JSON.stringify(old));
    strict_1.default.equal(loaded.appearance.bag, 'none');
    strict_1.default.equal(loaded.appearance.shoes, 'sneakers');
    strict_1.default.equal(loaded.appearance.hat, 'none');
});
// ── Shop / creation boundaries ──────────────────────────────────────────────
(0, node_test_1.test)('shopAccessories: re-opening creation never wipes a bought hat, bag or shoes', () => {
    const sim = richSim();
    const S = sim.getState();
    for (const id of ['cap_red', 'backpack_brown', 'heels', 'jacket_orange'])
        sim.buyCloth(id);
    strict_1.default.ok(sim.equip('acc', 'cap_red').ok);
    strict_1.default.ok(sim.equip('bag', 'backpack_brown').ok);
    strict_1.default.ok(sim.equip('shoes', 'heels').ok);
    strict_1.default.ok(sim.equip('top', 'jacket_orange').ok);
    // Change hair + hair colour through the creation screen (no top
    // fields — picking a basic top colour would legitimately recolour
    // the top, per applyBasicAppearance).
    const r = sim.setBasicAppearance({ hair: 'bob', hairColor: 'brown' });
    strict_1.default.ok(r.ok, r.msg);
    strict_1.default.equal(S.appearance.hair, 'bob');
    strict_1.default.equal(S.appearance.hairColor, 'brown');
    // Shop slots survive untouched — including the fancy top, which the
    // basic patch replaces only when a BASIC top is chosen (it was not).
    strict_1.default.equal(S.appearance.hat, 'cap');
    strict_1.default.equal(S.appearance.hatColor, 'red');
    strict_1.default.equal(S.appearance.bag, 'backpack');
    strict_1.default.equal(S.appearance.bagColor, 'brown');
    strict_1.default.equal(S.appearance.shoes, 'heels');
    strict_1.default.equal(S.appearance.top.style, 'jacket');
    strict_1.default.equal(S.appearance.top.color, 'orange');
    strict_1.default.equal(S.look.acc, 'cap_red');
    strict_1.default.equal(S.look.bag, 'backpack_brown');
    strict_1.default.equal(S.look.shoes, 'heels');
});
(0, node_test_1.test)('shopAccessories: the shop never grants a design', () => {
    const sim = richSim();
    const S = sim.getState();
    strict_1.default.equal(S.appearance.design, null);
    for (const item of NEW_ITEMS)
        strict_1.default.ok(sim.buyCloth(item.id).ok, item.id);
    for (const [slot, id] of [
        ['acc', 'cap_red'], ['bag', 'backpack_brown'], ['shoes', 'heels'],
        ['top', 'jacket_orange'], ['bottom', 'pants_navy'],
    ])
        strict_1.default.ok(sim.equip(slot, id).ok, slot + ':' + id);
    strict_1.default.equal(S.appearance.design, null, 'only setDesign may set a design');
    strict_1.default.equal(S.look.design, null);
});
(0, node_test_1.test)('shopAccessories: equipping one accessory never drops another', () => {
    const sim = richSim();
    const S = sim.getState();
    for (const id of ['cap_red', 'backpack_brown', 'heels'])
        sim.buyCloth(id);
    strict_1.default.ok(sim.equip('acc', 'cap_red').ok);
    strict_1.default.ok(sim.equip('bag', 'backpack_brown').ok);
    strict_1.default.ok(sim.equip('shoes', 'heels').ok);
    strict_1.default.equal(S.appearance.hat, 'cap');
    strict_1.default.equal(S.appearance.bag, 'backpack');
    strict_1.default.equal(S.appearance.shoes, 'heels');
    // Swapping the hat keeps the bag and the shoes.
    sim.buyCloth('beanie_blue');
    strict_1.default.ok(sim.equip('acc', 'beanie_blue').ok);
    strict_1.default.equal(S.appearance.hat, 'beanie');
    strict_1.default.equal(S.appearance.hatColor, 'blue');
    strict_1.default.equal(S.appearance.bag, 'backpack');
    strict_1.default.equal(S.appearance.shoes, 'heels');
});
