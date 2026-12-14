"use strict";
// ============================================================================
// @hanoi-virtual/shared - Clothing, Looks & Appearance
// Ported from virtual-hanoi-3034e973.html
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_LOOK = exports.HAIR_NAMES = exports.HAIRC = exports.SKINS = exports.CLOTHES = void 0;
exports.normalizeLook = normalizeLook;
exports.randLook = randLook;
exports.CLOTHES = {
    // ── Tops ────────────────────────────────────────────────────────────────
    tee_white: { n: 'Áo thun trắng', slot: 'top', style: 'tee', col: '#f1efe6', p: 0 },
    tee_red: { n: 'Áo thun đỏ', slot: 'top', style: 'tee', col: '#c8372d', p: 400000 },
    tee_blue: { n: 'Áo thun xanh', slot: 'top', style: 'tee', col: '#2f6fb5', p: 400000 },
    tee_black: { n: 'Áo thun đen', slot: 'top', style: 'tee', col: '#2b2a33', p: 450000 },
    tee_green: { n: 'Áo thun lá', slot: 'top', style: 'tee', col: '#3f8f4a', p: 425000 },
    shirt_blue: { n: 'Sơ mi xanh', slot: 'top', style: 'shirt', col: '#7fb2e0', p: 800000 },
    shirt_stripe: { n: 'Sơ mi sọc', slot: 'top', style: 'shirt', col: '#e8d9a0', p: 900000 },
    hoodie_gray: { n: 'Hoodie xám', slot: 'top', style: 'hoodie', col: '#8a8d99', p: 1300000 },
    hoodie_yellow: { n: 'Hoodie vàng nghệ', slot: 'top', style: 'hoodie', col: '#e3b04b', p: 1300000 },
    aodai_white: { n: 'Áo dài trắng', slot: 'top', style: 'aodai', col: '#f4f1e8', p: 2250000 },
    aodai_gold: { n: 'Áo dài gấm vàng (hiếm)', slot: 'top', style: 'aodai', col: '#d9a526', p: 0, rare: true },
    aodai_red: { n: 'Áo dài đỏ', slot: 'top', style: 'aodai', col: '#c0392b', p: 2400000 },
    // ── Bottoms ─────────────────────────────────────────────────────────────
    jeans_blue: { n: 'Quần jeans', slot: 'bottom', style: 'pants', col: '#35527d', p: 0 },
    pants_black: { n: 'Quần tây đen', slot: 'bottom', style: 'pants', col: '#2b2a33', p: 750000 },
    shorts_khaki: { n: 'Quần đùi kaki', slot: 'bottom', style: 'shorts', col: '#b59a64', p: 450000 },
    skirt_black: { n: 'Chân váy đen', slot: 'bottom', style: 'skirt', col: '#2b2a33', p: 600000 },
    // ── Accessories ────────────────────────────────────────────────────────
    nonla: { n: 'Nón lá', slot: 'acc', style: 'nonla', col: '#e6d29a', p: 600000 },
    helmet: { n: 'Mũ bảo hiểm', slot: 'acc', style: 'helmet', col: '#c8372d', p: 900000 },
    cap: { n: 'Mũ lưỡi trai', slot: 'acc', style: 'cap', col: '#2f7f78', p: 450000 },
    glasses: { n: 'Kính râm', slot: 'acc', style: 'glasses', col: '#15131a', p: 500000 },
    scarf: { n: 'Khăn len', slot: 'acc', style: 'scarf', col: '#d6603a', p: 550000 },
    // ── Shop accessories — hats, conical hats, bags, shoes (2026-12-08) ────
    // User order: "bán mũ, bán nón, túi xách, giày dép cho nhân vật đeo
    // vào người". Every entry maps to a real Appearance slot via
    // appearanceFromLook / syncClothingAppearance (hat + hatColor, bag +
    // bagColor, shoes, top, bottom) — no new slots. `col` is ALWAYS an
    // exact TOP_PALETTES / PANT_PALETTES base hex, so the nearest-colour
    // bridge resolves to the named colour itself (a dark hex would drift
    // to navy — that is why there is no black cap / black beret here).
    // Prices: accessories are early-game items (a level-1 player earns
    // 0.6–1.5M/hour; bicycle 1.75M, motorbike 22.5M) — a beanie is ~20
    // minutes of play, a fancy coat a few hours, never vehicle money.
    // Shoes: the Appearance spec has NO shoe-colour slot and drawShoes
    // tints each type with one fixed colour, so same-type colour variants
    // would render identically — only the one shop-only type is sold
    // (heels; sneakers / sandals / boots are free on the creation
    // screen). Hair is not sold either: all 9 styles + 5 colours are
    // already free on the creation screen.
    // ── Hats: caps (colours) ──
    cap_red: { n: 'Mũ lưỡi trai đỏ', slot: 'acc', style: 'cap', col: '#c0392b', p: 400000 },
    cap_blue: { n: 'Mũ lưỡi trai xanh dương', slot: 'acc', style: 'cap', col: '#3a6bc4', p: 400000 },
    cap_green: { n: 'Mũ lưỡi trai xanh lá', slot: 'acc', style: 'cap', col: '#4a8b4a', p: 400000 },
    cap_pink: { n: 'Mũ lưỡi trai hồng', slot: 'acc', style: 'cap', col: '#e87aa8', p: 450000 },
    // ── Hats: beanies (colours) ──
    beanie_red: { n: 'Mũ len đỏ', slot: 'acc', style: 'beanie', col: '#c0392b', p: 350000 },
    beanie_blue: { n: 'Mũ len xanh dương', slot: 'acc', style: 'beanie', col: '#3a6bc4', p: 350000 },
    beanie_yellow: { n: 'Mũ len vàng', slot: 'acc', style: 'beanie', col: '#e8c84d', p: 350000 },
    beanie_purple: { n: 'Mũ len tím', slot: 'acc', style: 'beanie', col: '#7a4a8b', p: 400000 },
    beanie_grey: { n: 'Mũ len xám', slot: 'acc', style: 'beanie', col: '#8a8a8a', p: 350000 },
    // ── Hats: berets ──
    beret_maroon: { n: 'Mũ nồi đỏ rượu', slot: 'acc', style: 'beret', col: '#8b2e2e', p: 550000 },
    beret_pink: { n: 'Mũ nồi hồng', slot: 'acc', style: 'beret', col: '#e87aa8', p: 550000 },
    beret_purple: { n: 'Mũ nồi tím', slot: 'acc', style: 'beret', col: '#7a4a8b', p: 550000 },
    // ── Conical / straw hats (fixed straw colours in the renderer) ──
    straw: { n: 'Mũ rơm', slot: 'acc', style: 'straw', col: '#e6d29a', p: 350000 },
    // ── Hats: headscarves ──
    headscarf_green: { n: 'Khăn trùm đầu xanh lá', slot: 'acc', style: 'headscarf', col: '#4a8b4a', p: 400000 },
    headscarf_pink: { n: 'Khăn trùm đầu hồng', slot: 'acc', style: 'headscarf', col: '#e87aa8', p: 400000 },
    // ── Bags: backpacks ──
    backpack_brown: { n: 'Ba lô nâu', slot: 'bag', style: 'backpack', col: '#7a5a3a', p: 400000 },
    backpack_green: { n: 'Ba lô xanh lá', slot: 'bag', style: 'backpack', col: '#4a8b4a', p: 450000 },
    backpack_yellow: { n: 'Ba lô vàng', slot: 'bag', style: 'backpack', col: '#e8c84d', p: 450000 },
    backpack_purple: { n: 'Ba lô tím', slot: 'bag', style: 'backpack', col: '#7a4a8b', p: 500000 },
    // ── Bags: handbags ──
    handbag_pink: { n: 'Túi xách hồng', slot: 'bag', style: 'handbag', col: '#e87aa8', p: 650000 },
    handbag_red: { n: 'Túi xách đỏ', slot: 'bag', style: 'handbag', col: '#c0392b', p: 650000 },
    handbag_brown: { n: 'Túi xách nâu', slot: 'bag', style: 'handbag', col: '#7a5a3a', p: 600000 },
    // ── Bags: basket + shoulder bags ──
    basket_bag: { n: 'Giỏ xách', slot: 'bag', style: 'basket', col: '#7a5a3a', p: 300000 },
    shoulder_brown: { n: 'Túi đeo chéo nâu', slot: 'bag', style: 'shoulder', col: '#7a5a3a', p: 450000 },
    shoulder_grey: { n: 'Túi đeo chéo xám', slot: 'bag', style: 'shoulder', col: '#8a8a8a', p: 450000 },
    shoulder_orange: { n: 'Túi đeo chéo cam', slot: 'bag', style: 'shoulder', col: '#e8722a', p: 500000 },
    shoulder_red: { n: 'Túi đeo chéo đỏ', slot: 'bag', style: 'shoulder', col: '#c0392b', p: 500000 },
    // ── Shoes: heels (the only shop-only shoe type) ──
    heels: { n: 'Giày cao gót', slot: 'shoes', style: 'heels', col: '#8b2e4a', p: 700000 },
    // ── Fancy tops (styles the creation screen does not offer) ──
    jacket_orange: { n: 'Áo khoác cam', slot: 'top', style: 'jacket', col: '#e8722a', p: 1200000 },
    jacket_teal: { n: 'Áo khoác xanh ngọc', slot: 'top', style: 'jacket', col: '#2e8b8b', p: 1200000 },
    jacket_red: { n: 'Áo khoác đỏ', slot: 'top', style: 'jacket', col: '#c0392b', p: 1300000 },
    jacket_green: { n: 'Áo khoác xanh lá', slot: 'top', style: 'jacket', col: '#4a8b4a', p: 1200000 },
    blazer_navy: { n: 'Áo blazer navy', slot: 'top', style: 'blazer', col: '#2b3a5c', p: 1800000 },
    blazer_grey: { n: 'Áo blazer xám', slot: 'top', style: 'blazer', col: '#8a8a8a', p: 1700000 },
    blazer_maroon: { n: 'Áo blazer đỏ rượu', slot: 'top', style: 'blazer', col: '#8b2e2e', p: 1800000 },
    vest_orange: { n: 'Áo gile cam', slot: 'top', style: 'vest', col: '#e8722a', p: 950000 },
    vest_green: { n: 'Áo gile xanh lá', slot: 'top', style: 'vest', col: '#4a8b4a', p: 950000 },
    vest_yellow: { n: 'Áo gile vàng', slot: 'top', style: 'vest', col: '#e8c84d', p: 1000000 },
    coat_white: { n: 'Áo choàng trắng', slot: 'top', style: 'coat', col: '#f0f0f0', p: 2000000 },
    coat_brown: { n: 'Áo choàng nâu', slot: 'top', style: 'coat', col: '#7a5a3a', p: 1900000 },
    coat_navy: { n: 'Áo choàng navy', slot: 'top', style: 'coat', col: '#2b3a5c', p: 2100000 },
    robe_brown: { n: 'Áo dài nâu', slot: 'top', style: 'robe', col: '#7a5a3a', p: 2200000 },
    robe_purple: { n: 'Áo dài tím', slot: 'top', style: 'robe', col: '#7a4a8b', p: 2300000 },
    striped_navy: { n: 'Áo sọc navy', slot: 'top', style: 'striped', col: '#2b3a5c', p: 900000 },
    striped_maroon: { n: 'Áo sọc đỏ rượu', slot: 'top', style: 'striped', col: '#8b2e2e', p: 900000 },
    striped_purple: { n: 'Áo sọc tím', slot: 'top', style: 'striped', col: '#7a4a8b', p: 900000 },
    // ── Fancy bottoms (navy / dark are shop-only colours) ──
    pants_navy: { n: 'Quần navy', slot: 'bottom', style: 'pants', col: '#2b3a5c', p: 750000 },
    pants_dark: { n: 'Quần nâu đậm', slot: 'bottom', style: 'pants', col: '#3d2a1a', p: 750000 },
    pants_green: { n: 'Quần xanh lá', slot: 'bottom', style: 'pants', col: '#3d6b3d', p: 700000 },
    pants_pink: { n: 'Quần hồng', slot: 'bottom', style: 'pants', col: '#e87aa8', p: 750000 },
    skirt_pink: { n: 'Chân váy hồng', slot: 'bottom', style: 'skirt', col: '#e87aa8', p: 650000 },
    skirt_blue: { n: 'Chân váy xanh dương', slot: 'bottom', style: 'skirt', col: '#3a5a8b', p: 650000 },
    skirt_grey: { n: 'Chân váy xám', slot: 'bottom', style: 'skirt', col: '#6e6e6e', p: 600000 },
    skirt_green: { n: 'Chân váy xanh lá', slot: 'bottom', style: 'skirt', col: '#3d6b3d', p: 650000 },
    shorts_blue: { n: 'Quần đùi xanh dương', slot: 'bottom', style: 'shorts', col: '#3a5a8b', p: 500000 },
    shorts_pink: { n: 'Quần đùi hồng', slot: 'bottom', style: 'shorts', col: '#e87aa8', p: 500000 },
    shorts_grey: { n: 'Quần đùi xám', slot: 'bottom', style: 'shorts', col: '#6e6e6e', p: 450000 },
    // ── Fame Clothing (P-SINKS: ×5 design price) ───────────────────────────
    vest: { n: 'Vest doanh nhân', slot: 'top', style: 'shirt', col: '#25324f', p: 10000000, fame: 30 },
    aodai_rong: { n: 'Áo dài thêu rồng', slot: 'top', style: 'aodai', col: '#7a1f2d', p: 15000000, fame: 60 },
};
exports.SKINS = ['#f5d0b0', '#e8b48a', '#d09a6c', '#b57a4e', '#8d5a3b', '#5e3a26'];
exports.HAIRC = ['#1b1520', '#4a2c1a', '#7a3b1e', '#d9b45a', '#8c8c94', '#3a63c4'];
exports.HAIR_NAMES = ['Tóc ngắn', 'Tóc dài', 'Búi cao', 'Tóc đuôi ngựa', 'Cạo sát', 'Tóc xoăn'];
exports.DEFAULT_LOOK = {
    skin: 0,
    hair: 0,
    top: 'tee_white',
    bottom: 'jeans_blue',
};
/** Validate and normalize a look */
function normalizeLook(look) {
    return {
        skin: (0, constants_js_1.clamp)(look.skin ?? 0, 0, exports.SKINS.length - 1),
        hair: (0, constants_js_1.clamp)(look.hair ?? 0, 0, exports.HAIRC.length - 1),
        hairC: (0, constants_js_1.clamp)(look.hairC ?? 0, 0, exports.HAIRC.length - 1),
        top: look.top && exports.CLOTHES[look.top] ? look.top : 'tee_white',
        bottom: look.bottom && exports.CLOTHES[look.bottom] ? look.bottom : 'jeans_blue',
        acc: look.acc && exports.CLOTHES[look.acc] ? look.acc : undefined,
        // Shop slots survive a load only when the id really is that slot —
        // a stale / mismatched id (e.g. a top id in the bag slot) is dropped
        // instead of silently wiping the worn bag / shoes on sync.
        bag: look.bag && exports.CLOTHES[look.bag]?.slot === 'bag' ? look.bag : undefined,
        shoes: look.shoes && exports.CLOTHES[look.shoes]?.slot === 'shoes' ? look.shoes : undefined,
        design: look.design ?? null,
    };
}
// ── Random pedestrian look (HTML randLook, L2579) ───────────────────────────
// Draws from the SAME pools as ordinary pedestrians (11 tops / 4 bottoms /
// 8 acc incl. 3× null). `rg` is the RNG source: the thief's look is seeded
// with mulberry32 (NOT the main rnd() stream — HTML thiefSync L1759), so
// spawning a thief never changes the crime/quest RNG stream. `police` is
// the uniform variant (unused by the thief).
function randLook(rg, police) {
    const t = ['tee_white', 'tee_red', 'tee_blue', 'tee_black', 'tee_green', 'shirt_blue', 'shirt_stripe', 'hoodie_gray', 'hoodie_yellow', 'aodai_white', 'aodai_red'];
    const b = ['jeans_blue', 'pants_black', 'shorts_khaki', 'skirt_black'];
    const a = [undefined, undefined, undefined, 'nonla', 'cap', 'glasses', 'helmet', 'scarf'];
    const f = rg || Math.random;
    const pk = (arr) => arr[Math.floor(f() * arr.length)];
    if (police)
        return { skin: Math.floor(f() * 4), hair: 0, hairC: 0, top: 'police', bottom: 'police', acc: 'police' };
    return {
        skin: Math.floor(f() * 6),
        hair: Math.floor(f() * 6),
        hairC: Math.floor(f() * 6),
        top: pk(t),
        bottom: pk(b),
        acc: pk(a),
    };
}
const constants_js_1 = require("./constants.js");
//# sourceMappingURL=clothes.js.map