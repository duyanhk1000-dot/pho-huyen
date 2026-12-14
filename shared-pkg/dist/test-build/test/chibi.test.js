"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Chibi — skeleton + skin character renderer + Appearance spec.
// Run: npm test (in packages/shared).
//
// The pixel checks are ported from the v3 design mockup's self-checks
// (~/workspace/your_files/vh-chibi/draw_game_characters.py): face skin,
// eyes, mouth, blush, wrinkles and one distinctive prop/hat pixel per
// character, on the 36×60 design grid. The outline + downsample checks
// run on the 20×32 in-world sprite renderChibiSprite returns.
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const appearance_js_1 = require("../src/appearance.js");
const chibi_js_1 = require("../src/chibi.js");
const clothes_js_1 = require("../src/clothes.js");
const T0 = 1700000000000;
function freshSim() {
    const sim = new index_js_1.Sim({ now: () => T0 });
    sim.newState('Test');
    const S = sim.getState();
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
    return sim;
}
function gridOf(ap, frame = 0, front = true, designGrid) {
    const g = new chibi_js_1.ChibiGrid(chibi_js_1.CHIBI_GRID_W, chibi_js_1.CHIBI_GRID_H);
    (0, chibi_js_1.drawChibi)(g, ap, frame, front, designGrid);
    return g;
}
// ── Appearance spec ─────────────────────────────────────────────────────────
(0, node_test_1.test)('chibi: DEFAULT_APPEARANCE is the old plain look (white tee + jeans)', () => {
    strict_1.default.equal(appearance_js_1.DEFAULT_APPEARANCE.top.style, 'tee');
    strict_1.default.equal(appearance_js_1.DEFAULT_APPEARANCE.top.color, 'white');
    strict_1.default.equal(appearance_js_1.DEFAULT_APPEARANCE.bottom.style, 'pants');
    strict_1.default.equal(appearance_js_1.DEFAULT_APPEARANCE.bottom.color, 'blue');
    strict_1.default.equal(appearance_js_1.DEFAULT_APPEARANCE.shoes, 'sneakers');
    strict_1.default.equal(appearance_js_1.DEFAULT_APPEARANCE.hat, 'none');
    strict_1.default.equal(appearance_js_1.DEFAULT_APPEARANCE.bag, 'none');
    strict_1.default.equal(appearance_js_1.DEFAULT_APPEARANCE.prop, 'none');
    strict_1.default.equal(appearance_js_1.DEFAULT_APPEARANCE.design, null);
    strict_1.default.equal(appearance_js_1.DEFAULT_APPEARANCE.glasses, false);
    // Skin index 0 (the old default) is the lightest tone.
    strict_1.default.equal(appearance_js_1.DEFAULT_APPEARANCE.skin, 'light');
});
(0, node_test_1.test)('chibi: normalizeAppearance defaults garbage / partial / old saves', () => {
    strict_1.default.deepEqual((0, appearance_js_1.normalizeAppearance)(undefined), appearance_js_1.DEFAULT_APPEARANCE);
    strict_1.default.deepEqual((0, appearance_js_1.normalizeAppearance)(null), appearance_js_1.DEFAULT_APPEARANCE);
    strict_1.default.deepEqual((0, appearance_js_1.normalizeAppearance)({}), appearance_js_1.DEFAULT_APPEARANCE);
    strict_1.default.deepEqual((0, appearance_js_1.normalizeAppearance)('nonsense'), appearance_js_1.DEFAULT_APPEARANCE);
    strict_1.default.deepEqual((0, appearance_js_1.normalizeAppearance)(42), appearance_js_1.DEFAULT_APPEARANCE);
    // An old save carries no appearance at all — it must load as plain.
    const oldSaveLike = { name: 'Test', ver: 9, look: { ...clothes_js_1.DEFAULT_LOOK } };
    strict_1.default.deepEqual((0, appearance_js_1.normalizeAppearance)(oldSaveLike.appearance), appearance_js_1.DEFAULT_APPEARANCE);
    // Partial objects fill the rest; bad values fall back per-field.
    const partial = (0, appearance_js_1.normalizeAppearance)({
        skin: 'dark', hair: 'nope', hairColor: 'red',
        top: { style: 'robe', color: 'purple', sleeves: 'long' },
        shoes: 'heels', bag: 'backpack', bagColor: 'red', design: 'a1',
    });
    strict_1.default.equal(partial.skin, 'dark');
    strict_1.default.equal(partial.hair, 'short'); // bad value → default
    strict_1.default.equal(partial.hairColor, 'red');
    strict_1.default.equal(partial.top.style, 'robe');
    strict_1.default.equal(partial.top.color, 'purple');
    strict_1.default.equal(partial.top.sleeves, 'long');
    strict_1.default.equal(partial.shoes, 'heels');
    strict_1.default.equal(partial.bag, 'backpack');
    strict_1.default.equal(partial.design, 'a1');
    strict_1.default.equal(partial.bottom.style, 'pants'); // untouched default
    // Unknown nested values fall back too.
    const badTop = (0, appearance_js_1.normalizeAppearance)({ top: { style: 'cape', color: 'gold' } });
    strict_1.default.equal(badTop.top.style, 'tee');
    strict_1.default.equal(badTop.top.color, 'white');
});
(0, node_test_1.test)('chibi: Appearance survives a JSON round-trip (saves + presence)', () => {
    const ap = appearance_js_1.CHARACTER_APPEARANCES['ba-hoa'];
    const back = (0, appearance_js_1.normalizeAppearance)(JSON.parse(JSON.stringify(ap)));
    strict_1.default.deepEqual(back, ap);
    const fromJson = (0, appearance_js_1.appearanceFromJson)(JSON.stringify(ap));
    strict_1.default.deepEqual(fromJson, ap);
    strict_1.default.equal((0, appearance_js_1.appearanceFromJson)(null), null);
    strict_1.default.equal((0, appearance_js_1.appearanceFromJson)(''), null);
    strict_1.default.equal((0, appearance_js_1.appearanceFromJson)('{broken'), null);
    strict_1.default.deepEqual((0, appearance_js_1.appearanceFromJson)('{}'), appearance_js_1.DEFAULT_APPEARANCE);
});
(0, node_test_1.test)('chibi: all 16 designed characters are valid, distinct faces', () => {
    strict_1.default.equal(appearance_js_1.CHARACTER_IDS.length, 16);
    const faces = new Set();
    const full = new Set();
    for (const id of appearance_js_1.CHARACTER_IDS) {
        const ap = appearance_js_1.CHARACTER_APPEARANCES[id];
        strict_1.default.ok(ap, id + ' must have an appearance');
        // normalize() is the identity on every designed spec.
        strict_1.default.deepEqual((0, appearance_js_1.normalizeAppearance)(ap), ap, id + ' must already be normalised');
        faces.add(JSON.stringify(ap.face));
        full.add(JSON.stringify(ap));
    }
    strict_1.default.equal(faces.size, 16, 'every character must have a distinct face');
    strict_1.default.equal(full.size, 16, 'every character spec must differ overall');
});
(0, node_test_1.test)('chibi: appearanceFromLook keeps the old visual identity', () => {
    // Police uniform → navy blazer + police hat.
    const police = (0, appearance_js_1.appearanceFromLook)({ skin: 2, hair: 0, top: 'police', bottom: 'police' });
    strict_1.default.equal(police.top.style, 'blazer');
    strict_1.default.equal(police.top.color, 'navy');
    strict_1.default.equal(police.hat, 'police');
    strict_1.default.equal(police.bottom.color, 'navy');
    // Known cloth ids map style + nearest colour.
    const red = (0, appearance_js_1.appearanceFromLook)({ skin: 1, hair: 1, hairC: 1, top: 'aodai_red', bottom: 'skirt_black' });
    strict_1.default.equal(red.top.style, 'robe');
    strict_1.default.equal(red.top.color, 'red');
    strict_1.default.equal(red.bottom.style, 'skirt');
    strict_1.default.equal(red.bottom.color, 'black');
    strict_1.default.equal(red.hairColor, 'brown'); // hairC 1 → brown
    strict_1.default.equal(red.skin, 'medium'); // skin index 1 → medium
    // Unknown ids fall back to the plain look, never throw.
    const unknown = (0, appearance_js_1.appearanceFromLook)({ skin: 0, hair: 0, top: 'nope', bottom: 'nope' });
    strict_1.default.equal(unknown.top.style, 'tee');
    strict_1.default.equal(unknown.bottom.style, 'pants');
    // Accessories map (the old renderer dropped acc entirely).
    strict_1.default.equal((0, appearance_js_1.appearanceFromLook)({ top: 'tee_white', bottom: 'jeans_blue', acc: 'nonla' }).hat, 'nonla');
    strict_1.default.equal((0, appearance_js_1.appearanceFromLook)({ top: 'tee_white', bottom: 'jeans_blue', acc: 'helmet' }).hat, 'helmet');
    strict_1.default.equal((0, appearance_js_1.appearanceFromLook)({ top: 'tee_white', bottom: 'jeans_blue', acc: 'glasses' }).glasses, true);
    strict_1.default.equal((0, appearance_js_1.appearanceFromLook)({ top: 'tee_white', bottom: 'jeans_blue', acc: 'scarf' }).prop, 'shawl');
    // Design id rides through.
    strict_1.default.equal((0, appearance_js_1.appearanceFromLook)({ top: 'tee_white', bottom: 'jeans_blue', design: 'a9' }).design, 'a9');
    strict_1.default.equal((0, appearance_js_1.appearanceFromLook)(undefined).skin, 'light');
    strict_1.default.equal((0, appearance_js_1.appearanceFromLook)(null).top.style, 'tee');
    // Hair colour without hairC is deterministic per look.
    const a = (0, appearance_js_1.hashHairColor)({ skin: '1', hair: '2', top: 'tee_red', bottom: 'jeans_blue' });
    const b = (0, appearance_js_1.hashHairColor)({ skin: '1', hair: '2', top: 'tee_red', bottom: 'jeans_blue' });
    strict_1.default.equal(a, b);
});
(0, node_test_1.test)('chibi: syncClothingAppearance touches only clothing slots', () => {
    const ap = {
        ...appearance_js_1.CHARACTER_APPEARANCES['ba-lan'],
        top: { style: 'tee', color: 'white', apron: null, sleeves: 'short' },
    };
    (0, appearance_js_1.syncClothingAppearance)(ap, { skin: 1, hair: 2, hairC: 1, top: 'aodai_red', bottom: 'skirt_black', acc: 'nonla', design: 'd7' });
    strict_1.default.equal(ap.top.style, 'robe');
    strict_1.default.equal(ap.bottom.style, 'skirt');
    strict_1.default.equal(ap.hat, 'nonla');
    strict_1.default.equal(ap.design, 'd7');
    // Face, hair, skin, prop (the rent book) survive the change.
    strict_1.default.equal(ap.face.eyes, 'small');
    strict_1.default.equal(ap.face.wrinkle, true);
    strict_1.default.equal(ap.hair, 'bun');
    strict_1.default.equal(ap.skin, 'medium');
    strict_1.default.equal(ap.prop, 'book');
});
// ── Renderer pixels (ported from the mockup's self-checks) ──────────────────
const EYE = '#1A1A1A';
const EYE_HI = '#FFFFFF';
const MOUTH = '#8C4A2B';
const MOUTH_DARK = '#5A140C';
(0, node_test_1.test)('chibi: every character draws its own face (eyes / mouth / blush / wrinkles)', () => {
    const eyeCheck = {
        normal: [[[15, 17], 'eye'], [[14, 16], 'hi']],
        small: [[[15, 17], 'eye'], [[14, 16], 'hi']],
        big: [[[14, 18], 'eye'], [[13, 16], 'hi']],
        narrow: [[[15, 17], 'eye'], [[14, 16], 'skin'], [[15, 18], 'skin']],
        closed: [[[15, 17], 'eye'], [[15, 18], 'eye'], [[14, 16], 'skin']],
        half: [[[15, 18], 'eye'], [[14, 17], 'hi']],
    };
    const mouthCheck = {
        smile: [17, 23, MOUTH],
        open: [17, 23, MOUTH_DARK],
        straight: [17, 23, MOUTH],
        small: [17, 23, MOUTH],
        calm: [17, 22, MOUTH],
    };
    for (const id of appearance_js_1.CHARACTER_IDS) {
        const ap = appearance_js_1.CHARACTER_APPEARANCES[id];
        const g = gridOf(ap);
        const skin = appearance_js_1.SKIN_PALETTES[ap.skin];
        strict_1.default.equal(g.get(18, 18), skin.base, id + ' face skin (18,18)');
        if (ap.glasses) {
            strict_1.default.equal(g.get(14, 16), EYE, id + ' glasses frame (14,16)');
        }
        else {
            for (const [[gx, gy], kind] of eyeCheck[ap.face.eyes]) {
                const exp = kind === 'eye' ? EYE : kind === 'hi' ? EYE_HI : skin.base;
                strict_1.default.equal(g.get(gx, gy), exp, id + ' eye ' + kind + ' (' + gx + ',' + gy + ')');
            }
        }
        const [mx, my, mexp] = mouthCheck[ap.face.mouth];
        strict_1.default.equal(g.get(mx, my), mexp, id + ' mouth (' + mx + ',' + my + ')');
        if (ap.face.blush)
            strict_1.default.equal(g.get(11, 20), '#F2A0A0', id + ' blush (11,20)');
        else
            strict_1.default.equal(g.get(11, 20), skin.light, id + ' no blush (11,20)');
        if (ap.face.wrinkle)
            strict_1.default.equal(g.get(13, 20), skin.shadow, id + ' wrinkle (13,20)');
    }
});
(0, node_test_1.test)('chibi: every character draws its distinctive prop / hat', () => {
    const checks = [
        ['ba-lan', 29, 37, '#8B2E2E'], // rent book cover
        ['anh-hung', 6, 37, '#F7F3E8'], // clipboard paper
        ['bac-tu', 18, 1, '#FFF0A0'], // nonla tip
        ['chu-sau', 31, 20, '#5D4037'], // fishing rod
        ['quan-giao', 18, 8, '#E8C84D'], // police badge
        ['ba-hoa', 5, 37, '#F0F0F0'], // pho bowl
        ['chi-nu', 12, 9, '#4A8B4A'], // headscarf
        ['chi-linh', 14, 30, '#141D30'], // blazer lapel
        ['bac-si-hong', 12, 30, '#F0F0F0'], // white coat
        ['su-thay', 12, 40, '#7A5A3A'], // robe
        ['be-na', 14, 44, '#E87AA8'], // skirt
        ['anh-kien', 14, 9, '#8B2E2E'], // beret
        ['chi-shipper', 29, 39, '#C9A227'], // delivery box
        ['anh-tho', 30, 43, '#8A8A8A'], // wrench
        ['nguoi-choi', 14, 32, '#F0F0F0'], // white tee
    ];
    for (const [id, x, y, exp] of checks) {
        const g = gridOf(appearance_js_1.CHARACTER_APPEARANCES[id]);
        strict_1.default.equal(g.get(x, y), exp, id + ' distinctive pixel (' + x + ',' + y + ')');
    }
});
(0, node_test_1.test)('chibi: walk frames lift alternate feet, standing plants both', () => {
    const ap = appearance_js_1.DEFAULT_APPEARANCE;
    const standing = gridOf(ap, 0);
    const leftUp = gridOf(ap, 1);
    const rightUp = gridOf(ap, 2);
    // Sole rows: a planted foot's sole sits at y58, a lifted foot's at y57.
    // (14,58) is under the LEFT foot only; (20,58) under the RIGHT foot only.
    strict_1.default.equal(standing.get(14, 58), '#C8C8C8');
    strict_1.default.equal(leftUp.get(14, 58), null);
    strict_1.default.equal(rightUp.get(14, 58), '#C8C8C8');
    strict_1.default.equal(standing.get(20, 58), '#C8C8C8');
    strict_1.default.equal(leftUp.get(20, 58), '#C8C8C8');
    strict_1.default.equal(rightUp.get(20, 58), null);
});
(0, node_test_1.test)('chibi: back view has no face, no design, but keeps hat + hair', () => {
    const ap = appearance_js_1.CHARACTER_APPEARANCES['ba-lan']; // bun + book + baba
    const back = gridOf(ap, 0, false);
    const skin = appearance_js_1.SKIN_PALETTES[ap.skin];
    // The eye row is plain skin from behind (no eyes, no blush).
    strict_1.default.equal(back.get(15, 17), skin.base);
    strict_1.default.equal(back.get(11, 20), skin.light);
    // Hair bun still shows on top.
    strict_1.default.equal(back.get(18, 5), '#9A9A9A');
    // A design never prints on the back.
    const backDesign = gridOf(appearance_js_1.DEFAULT_APPEARANCE, 0, false, '3'.repeat(256));
    strict_1.default.equal(backDesign.get(18, 35), '#F0F0F0', 'back view ignores the design grid');
});
// ── Outline + downsample ────────────────────────────────────────────────────
(0, node_test_1.test)('chibi: outline is 1px black on the outer silhouette only', () => {
    const g = gridOf(appearance_js_1.DEFAULT_APPEARANCE);
    // Interior hole: the 1-cell gap between the legs is enclosed by the
    // torso above and the shoes below — it must stay transparent.
    strict_1.default.equal(g.get(18, 50), null, 'leg gap must be empty before outlining');
    const n = (0, chibi_js_1.addChibiOutline)(g);
    strict_1.default.ok(n > 20, 'outline must paint a visible ring, got ' + n);
    strict_1.default.equal(g.get(18, 50), null, 'leg gap must NOT get an outline (interior hole)');
    // The cell directly above the hair is exterior + adjacent → outlined.
    strict_1.default.equal(g.get(18, 9), chibi_js_1.CHIBI_OUTLINE, 'outer silhouette gets the outline');
    // No interior detail is outlined: the face stays skin, the mouth stays.
    strict_1.default.equal(g.get(18, 18), appearance_js_1.SKIN_PALETTES.light.base);
    strict_1.default.equal(g.get(17, 23), MOUTH);
    // Every black cell touches a non-black opaque cell (1px ring, not a blob).
    for (let y = 0; y < chibi_js_1.CHIBI_GRID_H; y++) {
        for (let x = 0; x < chibi_js_1.CHIBI_GRID_W; x++) {
            if (g.get(x, y) !== chibi_js_1.CHIBI_OUTLINE)
                continue;
            const touches = (g.get(x - 1, y) !== null && g.get(x - 1, y) !== chibi_js_1.CHIBI_OUTLINE) ||
                (g.get(x + 1, y) !== null && g.get(x + 1, y) !== chibi_js_1.CHIBI_OUTLINE) ||
                (g.get(x, y - 1) !== null && g.get(x, y - 1) !== chibi_js_1.CHIBI_OUTLINE) ||
                (g.get(x, y + 1) !== null && g.get(x, y + 1) !== chibi_js_1.CHIBI_OUTLINE);
            strict_1.default.ok(touches, 'outline cell (' + x + ',' + y + ') must touch the silhouette');
        }
    }
});
(0, node_test_1.test)('chibi: renderChibiSprite is the 20×32 in-world sprite, outlined', () => {
    const sprite = (0, chibi_js_1.renderChibiSprite)(appearance_js_1.CHARACTER_APPEARANCES['bac-tu'], 2, true);
    strict_1.default.equal(sprite.w, chibi_js_1.CHIBI_SPRITE_W);
    strict_1.default.equal(sprite.h, chibi_js_1.CHIBI_SPRITE_H);
    strict_1.default.ok(sprite.opaqueCount() > 100, 'sprite must have a body, got ' + sprite.opaqueCount());
    // Content sits at (1,1): the nonla tip (36×60 (18,1) → 18×30 (9,0) →
    // sprite (10,1)) is straw, and the cell above it is the black outline.
    strict_1.default.equal(sprite.get(10, 1), '#FFF0A0');
    strict_1.default.equal(sprite.get(10, 0), chibi_js_1.CHIBI_OUTLINE);
    // Face pixel survives the downsample (not black, still skin).
    strict_1.default.equal(sprite.get(10, 10), appearance_js_1.SKIN_PALETTES.tan.base);
    // Downsample keeps the silhouette: same opaque count ballpark as the
    // 18×30 grid (no systematic loss).
    const small = (0, chibi_js_1.downsampleChibi)(gridOf(appearance_js_1.CHARACTER_APPEARANCES['bac-tu'], 2, true));
    strict_1.default.ok(Math.abs(small.opaqueCount() - (sprite.opaqueCount() - 0)) < 400);
});
// ── UGC design print (studio bug fix) ───────────────────────────────────────
function designGridWith(cells) {
    const arr = new Array(256).fill('.');
    for (const [k, v] of Object.entries(cells))
        arr[Number(k)] = v;
    return arr.join('');
}
(0, node_test_1.test)('chibi: a worn design prints on the shirt front — and only there', () => {
    // Red '3' at src (8,8) → dest (11+7, 28+7) = (18,35); white '2' at
    // src (0,0) → dest (11,28). A second red cell at src (8,6) lands on
    // grid (18,34) — an even coordinate, so it is the first opaque cell
    // of its 2×2 block and survives the downsample into the in-world
    // sprite (the torso base underneath is opaque, so odd-coordinate
    // print cells lose to it).
    const grid = designGridWith({ [8 * 16 + 8]: '3', [6 * 16 + 8]: '3', 0: '2' });
    const plain = gridOf(appearance_js_1.DEFAULT_APPEARANCE);
    const printed = gridOf(appearance_js_1.DEFAULT_APPEARANCE, 0, true, grid);
    strict_1.default.equal(plain.get(18, 35), '#F0F0F0', 'no design → plain white tee');
    strict_1.default.equal(printed.get(18, 35), '#c8372d', 'design red cell prints on the chest');
    strict_1.default.equal(printed.get(11, 28), '#f1efe6', 'design white cell prints at the corner');
    strict_1.default.notEqual(printed.get(18, 35), plain.get(18, 35));
    // The sprite (what the world actually draws) differs too.
    const plainSpr = (0, chibi_js_1.renderChibiSprite)(appearance_js_1.DEFAULT_APPEARANCE, 0, true);
    const printedSpr = (0, chibi_js_1.renderChibiSprite)(appearance_js_1.DEFAULT_APPEARANCE, 0, true, grid);
    strict_1.default.notEqual(printedSpr.get(10, 18), plainSpr.get(10, 18), 'in-world sprite shows the print');
    // Back view: no print. Robe: no print (monk robe is not a shirt) —
    // (14,35) is plain robe; (18,35) would be the red bead tassel.
    strict_1.default.equal(gridOf(appearance_js_1.DEFAULT_APPEARANCE, 0, false, grid).get(18, 35), '#F0F0F0');
    strict_1.default.equal(gridOf(appearance_js_1.CHARACTER_APPEARANCES['su-thay'], 0, true, grid).get(14, 35), '#7A5A3A');
    // A short / garbage grid is ignored, never crashes.
    strict_1.default.equal(gridOf(appearance_js_1.DEFAULT_APPEARANCE, 0, true, 'xyz').get(18, 35), '#F0F0F0');
    strict_1.default.equal(gridOf(appearance_js_1.DEFAULT_APPEARANCE, 0, true, null).get(18, 35), '#F0F0F0');
});
// ── Accessories (the old charCanvas drew none of these) ─────────────────────
(0, node_test_1.test)('chibi: equipped accessories change the character vs unequipped', () => {
    const plain = gridOf(appearance_js_1.DEFAULT_APPEARANCE);
    // Nón lá: the tip pixel appears only with the hat.
    strict_1.default.equal(plain.get(18, 1), null);
    strict_1.default.equal(gridOf({ ...appearance_js_1.DEFAULT_APPEARANCE, hat: 'nonla' }).get(18, 1), '#FFF0A0');
    // Cap: brim pixel.
    strict_1.default.equal(gridOf({ ...appearance_js_1.DEFAULT_APPEARANCE, hat: 'cap', hatColor: 'orange' }).get(12, 11), '#9A4010');
    // Helmet: dome + visor.
    strict_1.default.equal(gridOf({ ...appearance_js_1.DEFAULT_APPEARANCE, hat: 'helmet', hatColor: 'red' }).get(18, 7), '#C0392B');
    strict_1.default.equal(gridOf({ ...appearance_js_1.DEFAULT_APPEARANCE, hat: 'helmet', hatColor: 'red' }).get(18, 12), '#1A1A1A');
    // Glasses: the eye highlight becomes a dark frame.
    strict_1.default.equal(plain.get(14, 16), EYE_HI);
    strict_1.default.equal(gridOf({ ...appearance_js_1.DEFAULT_APPEARANCE, glasses: true }).get(14, 16), EYE);
    // Backpack: straps over the white tee (front; x12 is the light edge,
    // x13 the base) and the pack on the back.
    strict_1.default.equal(plain.get(12, 30), '#F0F0F0');
    strict_1.default.equal(gridOf({ ...appearance_js_1.DEFAULT_APPEARANCE, bag: 'backpack', bagColor: 'red' }).get(13, 30), '#C0392B');
    strict_1.default.equal(gridOf({ ...appearance_js_1.DEFAULT_APPEARANCE, bag: 'backpack', bagColor: 'red' }, 0, false).get(18, 32), '#C0392B');
    // Handbag in the right hand, basket at the left side, shoulder strap.
    strict_1.default.equal(gridOf({ ...appearance_js_1.DEFAULT_APPEARANCE, bag: 'handbag', bagColor: 'blue' }).get(29, 43), '#3A6BC4');
    strict_1.default.equal(gridOf({ ...appearance_js_1.DEFAULT_APPEARANCE, bag: 'basket', bagColor: 'brown' }).get(5, 45), '#5A4028');
    strict_1.default.equal(gridOf({ ...appearance_js_1.DEFAULT_APPEARANCE, bag: 'shoulder', bagColor: 'navy' }).get(16, 31), '#141D30');
    // Shoes: sneakers vs sandals differ at the foot (y57: white upper vs strap).
    strict_1.default.equal(gridOf({ ...appearance_js_1.DEFAULT_APPEARANCE, shoes: 'sneakers' }).get(14, 57), '#F0F0F0');
    strict_1.default.equal(gridOf({ ...appearance_js_1.DEFAULT_APPEARANCE, shoes: 'sandals' }).get(14, 57), '#8B5A2B');
    strict_1.default.equal(gridOf({ ...appearance_js_1.DEFAULT_APPEARANCE, shoes: 'boots' }).get(14, 56), '#3D2A1A');
});
// ── Sim integration ─────────────────────────────────────────────────────────
(0, node_test_1.test)('chibi: newState carries an appearance; old saves load with one', () => {
    const sim = freshSim();
    const S = sim.getState();
    strict_1.default.ok(S.appearance, 'newState must set appearance');
    strict_1.default.equal(S.appearance.top.style, 'tee');
    strict_1.default.equal(S.appearance.design, null);
    // An old save (no appearance field) loads and derives it from the look.
    const json = sim.serialize();
    const old = JSON.parse(json);
    delete old.appearance;
    const sim2 = new index_js_1.Sim({ now: () => T0 });
    const loaded = sim2.deserialize(JSON.stringify(old));
    strict_1.default.ok(loaded.appearance, 'old save must gain an appearance on load');
    strict_1.default.equal(loaded.appearance.top.style, 'tee');
    strict_1.default.equal(loaded.appearance.bottom.style, 'pants');
});
(0, node_test_1.test)('chibi: equip / setDesign keep the appearance in sync', () => {
    const sim = freshSim();
    const S = sim.getState();
    // Give the player a wardrobe: a red tee + nonla + a design licence.
    S.wardrobe.push('tee_red', 'nonla');
    const r1 = sim.equip('top', 'tee_red');
    strict_1.default.ok(r1.ok, r1.msg);
    strict_1.default.equal(S.appearance.top.color, 'red');
    const r2 = sim.equip('acc', 'nonla');
    strict_1.default.ok(r2.ok, r2.msg);
    strict_1.default.equal(S.appearance.hat, 'nonla');
    // Design: unapproved / unlicensed is refused and leaves it alone.
    strict_1.default.equal(sim.setDesign('nope').ok, false);
    strict_1.default.equal(S.appearance.design, null);
    S.assets.push({ id: 'a1', name: 'Test', grid: '.'.repeat(256), status: 'approved', creator: 'me' });
    S.licenses.push('a1');
    strict_1.default.ok(sim.setDesign('a1').ok);
    strict_1.default.equal(S.look.design, 'a1');
    strict_1.default.equal(S.appearance.design, 'a1');
    strict_1.default.ok(sim.setDesign(null).ok);
    strict_1.default.equal(S.appearance.design, null);
});
(0, node_test_1.test)('chibi: rosterSnapshot sends designed appearances for NPCs + staff', () => {
    const sim = freshSim();
    const snap = sim.rosterSnapshot();
    const lan = snap.npcs.find((n) => n.id === 'lan');
    strict_1.default.ok(lan?.appearance, 'Cô Lan must carry her designed appearance');
    strict_1.default.equal(lan?.appearance?.face.eyes, 'small');
    strict_1.default.equal(lan?.appearance?.prop, 'book');
    strict_1.default.equal(lan?.appearance?.top.style, 'baba');
    const warden = snap.npcs.find((n) => n.id === 'warden');
    strict_1.default.equal(warden?.appearance?.hat, 'police');
    // POI staff: Bà Hoa at the phở stall, Anh Kiên at the studio.
    const pho = snap.staff.find((s) => s.id === 'staff:pho');
    strict_1.default.equal(pho?.appearance?.prop, 'pho_bowl');
    const studio = snap.staff.find((s) => s.id === 'staff:studio');
    strict_1.default.equal(studio?.appearance?.prop, 'brush');
    strict_1.default.equal(studio?.appearance?.hat, 'beret');
    // Every human ent still carries its plain wire look too (old-client
    // fallback) — and now an appearance as well.
    strict_1.default.ok(snap.bots.length > 0 && snap.bots.every((b) => b.look && b.appearance));
    strict_1.default.ok(snap.peds.length > 0 && snap.peds.every((p) => p.look && p.appearance));
    strict_1.default.ok(snap.vendors.length > 0 && snap.vendors.every((v) => v.look && v.appearance));
    strict_1.default.ok(snap.police.length > 0 && snap.police.every((p) => p.look && p.appearance));
    strict_1.default.ok(snap.staff.length > 0 && snap.staff.every((s) => s.look && s.appearance));
    strict_1.default.ok(snap.thief?.appearance, 'the thief must carry his fixed look');
});
// ── Unlisted bots / NPCs (2026-12-08: designed, not seeded) ───────────────
(0, node_test_1.test)('chibi: all 62 hand-designed appearances are valid and distinct', () => {
    const entries = Object.entries(appearance_js_1.ALL_DESIGNED_APPEARANCES);
    strict_1.default.equal(entries.length, 62, '16 characters + 10 bots + 2 vendors + 5 police + 1 thief + 28 staff');
    const full = new Set();
    const faces = new Set();
    for (const [key, ap] of entries) {
        strict_1.default.deepEqual((0, appearance_js_1.normalizeAppearance)(ap), ap, key + ' must already be normalised');
        strict_1.default.equal(ap.design, null, key + ' carries no UGC design');
        full.add(JSON.stringify(ap));
        faces.add(JSON.stringify(ap.face));
    }
    strict_1.default.equal(full.size, 62, 'no two designed characters may share a full Appearance');
    strict_1.default.equal(faces.size, 62, 'no two designed characters may share a face');
    // The 16 are untouched: same count, same specs as before.
    strict_1.default.equal(appearance_js_1.CHARACTER_IDS.length, 16);
    strict_1.default.equal(Object.keys(appearance_js_1.BOT_APPEARANCES).length, 10);
    strict_1.default.equal(Object.keys(appearance_js_1.VENDOR_APPEARANCES).length, 2);
    strict_1.default.equal(Object.keys(appearance_js_1.POLICE_APPEARANCES).length, 5);
    strict_1.default.equal(Object.keys(appearance_js_1.STAFF_APPEARANCES).length, 28);
});
(0, node_test_1.test)('chibi: bots wear role-appropriate designed looks', () => {
    // Shipper: orange is the shipper archetype — b1 is the teal-jacket
    // shipper with a backpack + box, not a copy of Chị Shipper.
    strict_1.default.equal(appearance_js_1.BOT_APPEARANCES.b1.top.style, 'jacket');
    strict_1.default.equal(appearance_js_1.BOT_APPEARANCES.b1.top.color, 'teal');
    strict_1.default.equal(appearance_js_1.BOT_APPEARANCES.b1.bag, 'backpack');
    strict_1.default.equal(appearance_js_1.BOT_APPEARANCES.b1.prop, 'box');
    strict_1.default.notDeepEqual(appearance_js_1.BOT_APPEARANCES.b1, appearance_js_1.CHARACTER_APPEARANCES['chi-shipper']);
    // Farmer / fisherman / cashier / designer carry their tools.
    strict_1.default.equal(appearance_js_1.BOT_APPEARANCES.b4.hat, 'nonla');
    strict_1.default.equal(appearance_js_1.BOT_APPEARANCES.b4.prop, 'basket_veg');
    strict_1.default.equal(appearance_js_1.BOT_APPEARANCES.b5.prop, 'rod');
    strict_1.default.equal(appearance_js_1.BOT_APPEARANCES.b6.prop, 'brush');
    strict_1.default.equal(appearance_js_1.BOT_APPEARANCES.b7.prop, 'clipboard');
    strict_1.default.equal(appearance_js_1.BOT_APPEARANCES.b10.prop, 'book');
    strict_1.default.equal(appearance_js_1.BOT_APPEARANCES.b10.glasses, true);
    // Vendors: Bà Năm in a red áo dài with her xôi basket; Anh Tùng
    // with a bread basket for a bag.
    strict_1.default.equal(appearance_js_1.VENDOR_APPEARANCES.xoi_cart.top.style, 'robe');
    strict_1.default.equal(appearance_js_1.VENDOR_APPEARANCES.xoi_cart.top.color, 'red');
    strict_1.default.equal(appearance_js_1.VENDOR_APPEARANCES.xoi_cart.prop, 'basket_bread');
    strict_1.default.equal(appearance_js_1.VENDOR_APPEARANCES.banhmi_cart.bag, 'basket');
    // Police: same navy uniform + police hat, five different faces.
    for (const id of ['po0', 'po1', 'po2', 'po3', 'po4']) {
        const ap = appearance_js_1.POLICE_APPEARANCES[id];
        strict_1.default.equal(ap.hat, 'police', id);
        strict_1.default.equal(ap.top.style, 'blazer', id);
        strict_1.default.equal(ap.top.color, 'navy', id);
        strict_1.default.equal(ap.bottom.color, 'navy', id);
        strict_1.default.equal(ap.shoes, 'boots', id);
    }
    // Thief: dark clothes + grey cap, half-shut eyes.
    strict_1.default.equal(appearance_js_1.THIEF_APPEARANCE.hat, 'cap');
    strict_1.default.equal(appearance_js_1.THIEF_APPEARANCE.hatColor, 'grey');
    strict_1.default.equal(appearance_js_1.THIEF_APPEARANCE.top.color, 'navy');
    strict_1.default.equal(appearance_js_1.THIEF_APPEARANCE.bottom.color, 'dark');
    strict_1.default.equal(appearance_js_1.THIEF_APPEARANCE.face.eyes, 'closed');
    // Staff: every remaining role reads its job at a glance.
    strict_1.default.equal(appearance_js_1.STAFF_APPEARANCES.bunchar.prop, 'pho_bowl');
    strict_1.default.equal(appearance_js_1.STAFF_APPEARANCES.cafe.prop, 'cup');
    strict_1.default.equal(appearance_js_1.STAFF_APPEARANCES.bikeshop.hat, 'helmet');
    strict_1.default.equal(appearance_js_1.STAFF_APPEARANCES.factory.hat, 'helmet');
    strict_1.default.equal(appearance_js_1.STAFF_APPEARANCES.post.prop, 'box');
    strict_1.default.equal(appearance_js_1.STAFF_APPEARANCES.pawn.prop, 'book');
    strict_1.default.equal(appearance_js_1.STAFF_APPEARANCES.police.hat, 'police');
    strict_1.default.equal(appearance_js_1.STAFF_APPEARANCES.police.top.color, 'navy');
    strict_1.default.equal(appearance_js_1.STAFF_APPEARANCES.clothes.prop, 'shawl');
    // The 6 trà-đá stalls share the role (headscarf + apron + cup) but
    // no two vendors are identical.
    const stalls = ['tradac2_Z02', 'tradac2_Z10', 'tradac2_Z20', 'tradac2_Z21', 'tradac2_Z22', 'tradac2_Z32'];
    const stallSet = new Set(stalls.map((k) => JSON.stringify(appearance_js_1.STAFF_APPEARANCES[k])));
    strict_1.default.equal(stallSet.size, 6);
    for (const k of stalls) {
        strict_1.default.equal(appearance_js_1.STAFF_APPEARANCES[k].hat, 'headscarf', k);
        strict_1.default.ok(appearance_js_1.STAFF_APPEARANCES[k].top.apron, k + ' wears an apron');
        strict_1.default.equal(appearance_js_1.STAFF_APPEARANCES[k].prop, 'cup', k);
    }
});
(0, node_test_1.test)('chibi: resolvers never return null; unknown ids get a stable fallback', () => {
    // Harness stand-ins + unknown shops / POIs still render someone.
    strict_1.default.deepEqual((0, appearance_js_1.botAppearance)('nb0'), (0, appearance_js_1.pedAppearance)('nb0'));
    strict_1.default.deepEqual((0, appearance_js_1.botAppearance)('b1'), appearance_js_1.BOT_APPEARANCES.b1);
    strict_1.default.deepEqual((0, appearance_js_1.vendorAppearance)('xoi_cart'), appearance_js_1.VENDOR_APPEARANCES.xoi_cart);
    strict_1.default.deepEqual((0, appearance_js_1.policeAppearance)('po2'), appearance_js_1.POLICE_APPEARANCES.po2);
    const poX = (0, appearance_js_1.policeAppearance)('po9');
    strict_1.default.equal(poX.hat, 'police');
    strict_1.default.equal(poX.top.color, 'navy');
    strict_1.default.deepEqual((0, appearance_js_1.staffAppearance)('tradac2_Z02'), appearance_js_1.STAFF_APPEARANCES.tradac2_Z02);
    // A future trà-đá stall falls back to the generic trà-đá vendor.
    strict_1.default.deepEqual((0, appearance_js_1.staffAppearance)('tradac2_Z99'), appearance_js_1.STAFF_APPEARANCES.tradac2);
    strict_1.default.deepEqual((0, appearance_js_1.staffAppearance)('nope'), (0, appearance_js_1.pedAppearance)('nope'));
    // Deterministic: same id, same appearance, every call.
    strict_1.default.deepEqual((0, appearance_js_1.pedAppearance)('p7'), (0, appearance_js_1.pedAppearance)('p7'));
    strict_1.default.deepEqual((0, appearance_js_1.botAppearance)('nb3'), (0, appearance_js_1.botAppearance)('nb3'));
});
(0, node_test_1.test)('chibi: the 46 peds are deterministic, distinct, and never role-reserved', () => {
    const peds = Array.from({ length: 46 }, (_, i) => (0, appearance_js_1.pedAppearance)('p' + i));
    const full = new Set(peds.map((p) => JSON.stringify(p)));
    strict_1.default.equal(full.size, 46, 'no two peds may look identical');
    for (const p of peds) {
        strict_1.default.deepEqual((0, appearance_js_1.normalizeAppearance)(p), p, 'ped must already be normalised');
        strict_1.default.equal(p.design, null);
        strict_1.default.notEqual(p.hat, 'police', 'a ped must never read as a policeman');
        strict_1.default.notEqual(p.top.style, 'robe', 'a ped must never read as a monk');
        strict_1.default.notEqual(p.hair, 'bald', 'bald is NPC-only');
    }
    // No ped collides with any hand-designed character either.
    const designed = new Set(Object.values(appearance_js_1.ALL_DESIGNED_APPEARANCES).map((a) => JSON.stringify(a)));
    for (const p of peds)
        strict_1.default.ok(!designed.has(JSON.stringify(p)), 'ped collides with a designed character');
});
(0, node_test_1.test)('chibi: every designed + ped appearance renders a body through the chibi renderer', () => {
    for (const [key, ap] of Object.entries(appearance_js_1.ALL_DESIGNED_APPEARANCES)) {
        const sprite = (0, chibi_js_1.renderChibiSprite)(ap, 0, true);
        strict_1.default.ok(sprite.opaqueCount() > 100, key + ' must render a body, got ' + sprite.opaqueCount());
        const back = (0, chibi_js_1.renderChibiSprite)(ap, 0, false);
        strict_1.default.ok(back.opaqueCount() > 100, key + ' back view must render a body');
    }
    for (let i = 0; i < 46; i++) {
        const sprite = (0, chibi_js_1.renderChibiSprite)((0, appearance_js_1.pedAppearance)('p' + i), 0, true);
        strict_1.default.ok(sprite.opaqueCount() > 100, 'p' + i + ' must render a body');
    }
});
(0, node_test_1.test)('chibi: snapshot appearances are stable across snapshots + harness stand-ins', () => {
    const sim = freshSim();
    const a = sim.rosterSnapshot();
    const b = sim.rosterSnapshot();
    const kinds = ['bots', 'vendors', 'police', 'peds', 'staff'];
    for (const k of kinds) {
        strict_1.default.equal(a[k].length, b[k].length, k + ' count must not change between snapshots');
        for (let i = 0; i < a[k].length; i++) {
            strict_1.default.deepEqual(a[k][i].appearance, b[k][i].appearance, k + '[' + i + '] appearance must be stable');
        }
    }
    strict_1.default.deepEqual(a.thief?.appearance, b.thief?.appearance, 'thief appearance must be stable');
    // Harness stand-in bots (setNearbyBots 'nb…') still get an appearance.
    // The first 10 slots keep the real bots (b1..b10, designed looks);
    // slots past the roster become 'nb10'… stand-ins with a ped draw.
    sim.setNearbyBots(Array.from({ length: 12 }, (_, i) => ({ x: 10 + i, y: 10 })));
    const snap = sim.rosterSnapshot();
    strict_1.default.equal(snap.bots.length, 12);
    strict_1.default.ok(snap.bots.every((e) => e.appearance), 'stand-in bots must carry an appearance');
    strict_1.default.deepEqual(snap.bots[0].appearance, appearance_js_1.BOT_APPEARANCES.b1, 'b1 keeps its designed look');
    strict_1.default.deepEqual(snap.bots[10].appearance, (0, appearance_js_1.pedAppearance)('nb10'), 'nb10 gets a deterministic ped draw');
});
// ── Panel fix (2026-12-08): appearanceWithCloth + roomSnapshot ─────────────
(0, node_test_1.test)('chibi: appearanceWithCloth applies one shop item and keeps everything else', () => {
    const base = (0, appearance_js_1.normalizeAppearance)({
        ...appearance_js_1.DEFAULT_APPEARANCE,
        skin: 'tan', hair: 'bob', hairColor: 'blonde',
        face: { eyes: 'big', brows: 'raised', mouth: 'open', blush: true, wrinkle: false },
        top: { style: 'tee', color: 'red', apron: null, sleeves: 'short' },
        bottom: { style: 'pants', color: 'blue' },
        shoes: 'sneakers',
    });
    // Top: jacket changes style/colour/sleeves only.
    const jacket = (0, appearance_js_1.appearanceWithCloth)(base, 'top', 'jacket_red');
    strict_1.default.deepEqual(jacket.top, { style: 'jacket', color: 'red', apron: null, sleeves: 'long' });
    strict_1.default.equal(jacket.hair, 'bob');
    strict_1.default.equal(jacket.hairColor, 'blonde');
    strict_1.default.deepEqual(jacket.face, base.face);
    strict_1.default.deepEqual(jacket.bottom, base.bottom);
    // Bottom: skirt changes style/colour only.
    const skirt = (0, appearance_js_1.appearanceWithCloth)(base, 'bottom', 'skirt_pink');
    strict_1.default.deepEqual(skirt.bottom, { style: 'skirt', color: 'pink' });
    strict_1.default.deepEqual(skirt.top, base.top);
    // Hat: cap sets hat + hat colour, keeps the face and hair.
    const cap = (0, appearance_js_1.appearanceWithCloth)(base, 'acc', 'cap_red');
    strict_1.default.equal(cap.hat, 'cap');
    strict_1.default.equal(cap.hatColor, 'red');
    strict_1.default.equal(cap.hair, 'bob');
    strict_1.default.deepEqual(cap.face, base.face);
    // Nón lá: hat type only, no colour change needed (nonla has no colour).
    const nonla = (0, appearance_js_1.appearanceWithCloth)(base, 'acc', 'nonla');
    strict_1.default.equal(nonla.hat, 'nonla');
    strict_1.default.equal(nonla.hair, 'bob');
    // Scarf: sets the shawl prop.
    const scarf = (0, appearance_js_1.appearanceWithCloth)(base, 'acc', 'scarf');
    strict_1.default.equal(scarf.prop, 'shawl');
    // Bag / shoes.
    const bag = (0, appearance_js_1.appearanceWithCloth)(base, 'bag', 'backpack_brown');
    strict_1.default.equal(bag.bag, 'backpack');
    strict_1.default.equal(bag.bagColor, 'brown');
    strict_1.default.deepEqual(bag.top, base.top);
    const heels = (0, appearance_js_1.appearanceWithCloth)(base, 'shoes', 'heels');
    strict_1.default.equal(heels.shoes, 'heels');
    strict_1.default.equal(heels.hair, 'bob');
    // Unknown id and wrong-slot id are no-ops.
    strict_1.default.deepEqual((0, appearance_js_1.appearanceWithCloth)(base, 'top', 'no_such_item'), base);
    strict_1.default.deepEqual((0, appearance_js_1.appearanceWithCloth)(base, 'shoes', 'jacket_red'), base);
    strict_1.default.deepEqual((0, appearance_js_1.appearanceWithCloth)(base, 'nope', 'jacket_red'), base);
    // The base itself is never mutated.
    strict_1.default.equal(base.hat, 'none');
    strict_1.default.deepEqual(base.top, { style: 'tee', color: 'red', apron: null, sleeves: 'short' });
});
(0, node_test_1.test)('chibi: roomSnapshot carries the saved appearance for the wardrobe panel', () => {
    const sim = freshSim();
    const r = sim.setBasicAppearance({
        skin: 'tan', hair: 'curly', hairColor: 'brown', facePreset: 'hien',
        topStyle: 'striped', topColor: 'green', bottomStyle: 'shorts',
        bottomColor: 'grey', shoes: 'sandals',
    });
    strict_1.default.equal(r.ok, true);
    const snap = sim.roomSnapshot();
    strict_1.default.equal(snap.appearance.skin, 'tan');
    strict_1.default.equal(snap.appearance.hair, 'curly');
    strict_1.default.equal(snap.appearance.hairColor, 'brown');
    strict_1.default.deepEqual(snap.appearance.top, { style: 'striped', color: 'green', apron: null, sleeves: 'short' });
    strict_1.default.deepEqual(snap.appearance.bottom, { style: 'shorts', color: 'grey' });
    strict_1.default.equal(snap.appearance.shoes, 'sandals');
    // The look is still there too (old panels fall back to it).
    strict_1.default.ok(snap.look);
    // A fresh sim without a saved appearance still carries one (derived).
    const sim2 = freshSim();
    const snap2 = sim2.roomSnapshot();
    strict_1.default.ok(snap2.appearance);
    strict_1.default.equal(snap2.appearance.hair, (0, appearance_js_1.appearanceFromLook)(sim2.getState().look).hair);
});
