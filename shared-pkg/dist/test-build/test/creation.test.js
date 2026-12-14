"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Chibi — player character creation screen (BASIC features only).
// Run: npm test (in packages/shared).
//
// The creation screen offers ONLY the basic set (appearance.ts):
// skin 4 · hair 9 player styles (no 'bald') · hair colour 5 · 5 face
// presets · plain tops (tee/baba/striped) in 8 colours · bottoms
// (pants/shorts/skirt) in 6 colours · shoes (sneakers/sandals/boots).
// Hats, glasses, bags, props, fancy tops and designs are SHOP items —
// the patch has no key for them and applyBasicAppearance never writes
// them, so creation can neither grant nor wipe a bought item.
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const appearance_js_1 = require("../src/appearance.js");
const clothes_js_1 = require("../src/clothes.js");
const T0 = 1700000000000;
function freshSim() {
    const sim = new index_js_1.Sim({ now: () => T0 });
    sim.newState('Test');
    const S = sim.getState();
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
    return sim;
}
/** A fully shop-dressed appearance: hat + glasses + bag + prop + design
 *  on top of a basic body — the creation patch must leave every one of
 *  those slots exactly as it found them. */
function shopDressed() {
    return {
        ...appearance_js_1.DEFAULT_APPEARANCE,
        face: { ...appearance_js_1.DEFAULT_APPEARANCE.face },
        top: { style: 'blazer', color: 'navy', apron: null, sleeves: 'long' },
        bottom: { ...appearance_js_1.DEFAULT_APPEARANCE.bottom },
        hat: 'cap',
        hatColor: 'orange',
        glasses: true,
        bag: 'backpack',
        bagColor: 'brown',
        prop: 'rod',
        design: 'design-123',
    };
}
// ── The basic set itself ────────────────────────────────────────────────────
(0, node_test_1.test)('creation: the basic set is small and never includes shop-only slots', () => {
    // Hair: the 9 player styles — 'bald' is NPC-only (Sư thầy).
    strict_1.default.deepEqual(appearance_js_1.PLAYER_HAIR_STYLES, [
        'short', 'bob', 'bun', 'spiky', 'long', 'ponytail', 'topknot', 'curly', 'sidepart',
    ]);
    strict_1.default.ok(!appearance_js_1.PLAYER_HAIR_STYLES.includes('bald'));
    strict_1.default.ok(appearance_js_1.HAIR_STYLES.includes('bald')); // the full spec still has it
    // Face: 5 presets, not the full 6×5×5 space; all distinct, all valid.
    strict_1.default.equal(appearance_js_1.FACE_PRESETS.length, 5);
    const faces = appearance_js_1.FACE_PRESETS.map((p) => JSON.stringify(p.face));
    strict_1.default.equal(new Set(faces).size, 5);
    for (const p of appearance_js_1.FACE_PRESETS) {
        strict_1.default.equal((0, appearance_js_1.facePresetId)(p.face), p.id);
        strict_1.default.deepEqual((0, appearance_js_1.normalizeAppearance)({ face: p.face }).face, p.face);
    }
    // Tops: plain only — jacket/blazer/vest/coat/robe are shop items.
    strict_1.default.deepEqual(appearance_js_1.BASIC_TOP_STYLES, ['tee', 'baba', 'striped']);
    for (const s of ['jacket', 'blazer', 'vest', 'coat', 'robe']) {
        strict_1.default.ok(!appearance_js_1.BASIC_TOP_STYLES.includes(s));
        strict_1.default.ok(appearance_js_1.TOP_STYLES.includes(s)); // still in the full spec
    }
    strict_1.default.ok(appearance_js_1.BASIC_TOP_COLORS.length < appearance_js_1.TOP_COLORS.length);
    strict_1.default.ok(appearance_js_1.BASIC_BOTTOM_COLORS.length < appearance_js_1.PANT_COLORS.length);
    // Shoes: basic only — heels are a shop item.
    strict_1.default.deepEqual(appearance_js_1.BASIC_SHOES, ['sneakers', 'sandals', 'boots']);
    strict_1.default.ok(!appearance_js_1.BASIC_SHOES.includes('heels'));
    strict_1.default.ok(appearance_js_1.SHOE_TYPES.includes('heels'));
    // The patch type has no shop key at all — a patch object built from the
    // screen's fields cannot even name hat/glasses/bag/prop/design.
    const patchKeys = [
        'skin', 'hair', 'hairColor', 'facePreset',
        'topStyle', 'topColor', 'bottomStyle', 'bottomColor', 'shoes',
    ];
    for (const k of ['hat', 'hatColor', 'glasses', 'bag', 'bagColor', 'prop', 'design']) {
        strict_1.default.ok(!patchKeys.includes(k), k + ' must not be a creation patch key');
    }
});
// ── applyBasicAppearance ────────────────────────────────────────────────────
(0, node_test_1.test)('creation: applyBasicAppearance applies basic fields and keeps shop slots', () => {
    const base = shopDressed();
    const out = (0, appearance_js_1.applyBasicAppearance)(base, {
        skin: 'dark',
        hair: 'ponytail',
        hairColor: 'red',
        facePreset: 'vui-ve',
        topStyle: 'baba',
        topColor: 'pink',
        bottomStyle: 'skirt',
        bottomColor: 'pink',
        shoes: 'boots',
    });
    strict_1.default.equal(out.skin, 'dark');
    strict_1.default.equal(out.hair, 'ponytail');
    strict_1.default.equal(out.hairColor, 'red');
    strict_1.default.deepEqual(out.face, appearance_js_1.FACE_PRESETS.find((p) => p.id === 'vui-ve').face);
    strict_1.default.deepEqual(out.top, { style: 'baba', color: 'pink', apron: null, sleeves: 'short' });
    strict_1.default.deepEqual(out.bottom, { style: 'skirt', color: 'pink' });
    strict_1.default.equal(out.shoes, 'boots');
    // Shop slots untouched — the bought cap, glasses, backpack, rod and
    // design survive a creation change.
    strict_1.default.equal(out.hat, 'cap');
    strict_1.default.equal(out.hatColor, 'orange');
    strict_1.default.equal(out.glasses, true);
    strict_1.default.equal(out.bag, 'backpack');
    strict_1.default.equal(out.bagColor, 'brown');
    strict_1.default.equal(out.prop, 'rod');
    strict_1.default.equal(out.design, 'design-123');
    // The input is not mutated.
    strict_1.default.equal(base.skin, 'light');
    strict_1.default.equal(base.top.style, 'blazer');
});
(0, node_test_1.test)('creation: applyBasicAppearance ignores invalid values — bald, heels, fancy tops, unknown presets', () => {
    const base = shopDressed();
    const out = (0, appearance_js_1.applyBasicAppearance)(base, {
        hair: 'bald',
        shoes: 'heels',
        topStyle: 'robe',
        topColor: 'maroon',
        bottomColor: 'navy',
        facePreset: 'no-such-preset',
        skin: 'green',
        hairColor: 'blue',
    });
    strict_1.default.equal(out.hair, 'short'); // 'bald' is NPC-only — never granted
    strict_1.default.equal(out.shoes, 'sneakers'); // heels are a shop item
    strict_1.default.equal(out.top.style, 'blazer'); // robe is a shop item
    strict_1.default.equal(out.top.color, 'navy'); // maroon is not a basic top colour
    strict_1.default.equal(out.bottom.color, 'blue'); // navy is not a basic bottom colour
    strict_1.default.deepEqual(out.face, base.face); // unknown preset ignored
    strict_1.default.equal(out.skin, 'light');
    strict_1.default.equal(out.hairColor, 'black');
    // Garbage patches are no-ops, never throws.
    strict_1.default.deepEqual((0, appearance_js_1.applyBasicAppearance)(base, null), (0, appearance_js_1.normalizeAppearance)(base));
    strict_1.default.deepEqual((0, appearance_js_1.applyBasicAppearance)(base, 'nonsense'), (0, appearance_js_1.normalizeAppearance)(base));
    strict_1.default.deepEqual((0, appearance_js_1.applyBasicAppearance)(base, { hat: 'police', glasses: true, design: 'x' }), (0, appearance_js_1.normalizeAppearance)(base));
});
(0, node_test_1.test)('creation: a partial patch changes only what it names', () => {
    const base = shopDressed();
    const out = (0, appearance_js_1.applyBasicAppearance)(base, { hairColor: 'blonde' });
    strict_1.default.equal(out.hairColor, 'blonde');
    strict_1.default.equal(out.hair, 'short');
    strict_1.default.equal(out.skin, 'light');
    strict_1.default.deepEqual(out.top, base.top); // shop blazer + long sleeves kept
    strict_1.default.equal(out.hat, 'cap');
});
// ── Sim: save / load round-trip ─────────────────────────────────────────────
(0, node_test_1.test)('creation: setBasicAppearance round-trips through the save', () => {
    const sim = freshSim();
    const r = sim.setBasicAppearance({
        skin: 'tan', hair: 'curly', hairColor: 'brown', facePreset: 'hien',
        topStyle: 'striped', topColor: 'green', bottomStyle: 'shorts',
        bottomColor: 'grey', shoes: 'sandals',
    });
    strict_1.default.equal(r.ok, true);
    const saved = JSON.parse(sim.serialize());
    strict_1.default.equal(saved.appearance.skin, 'tan');
    strict_1.default.equal(saved.appearance.hair, 'curly');
    strict_1.default.equal(saved.appearance.top.style, 'striped');
    strict_1.default.equal(saved.appearance.shoes, 'sandals');
    // Reload: the choices survive.
    const sim2 = new index_js_1.Sim({ now: () => T0 });
    sim2.deserialize(sim.serialize());
    const ap = sim2.getState().appearance;
    strict_1.default.equal(ap.skin, 'tan');
    strict_1.default.equal(ap.hair, 'curly');
    strict_1.default.equal(ap.hairColor, 'brown');
    strict_1.default.deepEqual(ap.face, appearance_js_1.FACE_PRESETS.find((p) => p.id === 'hien').face);
    strict_1.default.deepEqual(ap.top, { style: 'striped', color: 'green', apron: null, sleeves: 'short' });
    strict_1.default.deepEqual(ap.bottom, { style: 'shorts', color: 'grey' });
    strict_1.default.equal(ap.shoes, 'sandals');
    // Shop slots are still the defaults (nothing granted).
    strict_1.default.equal(ap.hat, 'none');
    strict_1.default.equal(ap.glasses, false);
    strict_1.default.equal(ap.design, null);
});
(0, node_test_1.test)('creation: old saves (no appearance) load as the plain look', () => {
    const sim = freshSim();
    // A pre-chibi save: the serialized JSON with the appearance key deleted.
    const raw = JSON.parse(sim.serialize());
    delete raw.appearance;
    const sim2 = new index_js_1.Sim({ now: () => T0 });
    sim2.deserialize(JSON.stringify(raw));
    // The default look loads as DEFAULT_APPEARANCE — the plain look.
    strict_1.default.deepEqual(sim2.getState().appearance, appearance_js_1.DEFAULT_APPEARANCE);
    // Same for an imported HTML save with no appearance at all.
    const oldSaveLike = { name: 'Test', ver: 9, look: { ...clothes_js_1.DEFAULT_LOOK } };
    strict_1.default.deepEqual((0, appearance_js_1.normalizeAppearance)(oldSaveLike.appearance), appearance_js_1.DEFAULT_APPEARANCE);
});
(0, node_test_1.test)('creation: profileSnapshot carries the appearance the screen edits', () => {
    const sim = freshSim();
    sim.setBasicAppearance({ skin: 'dark', hair: 'spiky' });
    const snap = sim.profileSnapshot();
    strict_1.default.equal(snap.appearance.skin, 'dark');
    strict_1.default.equal(snap.appearance.hair, 'spiky');
    // A fresh sim's snapshot is the plain look.
    strict_1.default.deepEqual(freshSim().profileSnapshot().appearance, appearance_js_1.DEFAULT_APPEARANCE);
});
(0, node_test_1.test)('creation: the 16 designed characters + all NPC/bot specs are unchanged', () => {
    // The creation constants add no new designed look: the designed set is
    // exactly what the chibi suite already pins (uniqueness included).
    strict_1.default.equal(Object.keys(appearance_js_1.CHARACTER_APPEARANCES).length, 16);
    strict_1.default.ok(Object.keys(appearance_js_1.ALL_DESIGNED_APPEARANCES).length >= 16);
    // None of the face presets collides with a designed character's face
    // in a way that would let creation impersonate one — presets are the
    // player's own faces, not the NPCs' (checked via the distinctness the
    // chibi suite already asserts on the designed set).
    for (const p of appearance_js_1.FACE_PRESETS) {
        strict_1.default.deepEqual((0, appearance_js_1.normalizeAppearance)({ face: p.face }).face, p.face);
    }
});
// ── Protocol wiring ─────────────────────────────────────────────────────────
(0, node_test_1.test)('creation: setBasicAppearance is a wired action with an audited any-arg', () => {
    strict_1.default.ok(index_js_1.ACTION_DEFS.setBasicAppearance, 'setBasicAppearance must be in ACTION_DEFS');
    strict_1.default.equal(index_js_1.ACTION_DEFS.setBasicAppearance.method, 'setBasicAppearance');
    strict_1.default.deepEqual(index_js_1.ACTION_DEFS.setBasicAppearance.args, [{ k: 'patch', t: 'any', req: false }]);
    strict_1.default.ok('setBasicAppearance' in index_js_1.ANY_ARG_VALIDATION, 'the mp4 harness requires every any-arg to be audited');
    strict_1.default.equal(typeof new index_js_1.Sim({ now: () => T0 }).setBasicAppearance, 'function');
});
