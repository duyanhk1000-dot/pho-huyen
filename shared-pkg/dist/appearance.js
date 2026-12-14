"use strict";
// ===========================================================================
// @hanoi-virtual/shared — Appearance: the skeleton + skin character spec.
//
// One shared look description for EVERY character (player, NPC, vendor,
// bot, ped, police, thief). The client renderer draws any Appearance on
// ONE skeleton (see chibi.ts); the server stores it in the save
// (PlayerState.appearance) and syncs it to other clients through presence
// (lookAppearance JSON). Old saves have no appearance — normalizeAppearance
// defaults them to the plain look (white tee + jeans, the old default).
//
// Serialisable by design: only strings, booleans and small nested objects
// — it rides inside saves and the WorldEnt snapshot verbatim.
// ===========================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.BASIC_SHOES = exports.BASIC_BOTTOM_COLORS = exports.BASIC_TOP_COLORS = exports.BASIC_TOP_STYLES = exports.FACE_PRESETS = exports.ALL_DESIGNED_APPEARANCES = exports.STAFF_APPEARANCES = exports.THIEF_APPEARANCE = exports.POLICE_APPEARANCES = exports.VENDOR_APPEARANCES = exports.BOT_APPEARANCES = exports.STAFF_CHARACTER_BY_POI = exports.NPC_CHARACTER = exports.CHARACTER_APPEARANCES = exports.CHARACTER_IDS = exports.DEFAULT_APPEARANCE = exports.DESIGN_PALETTE = exports.PROP_TYPES = exports.BAG_TYPES = exports.SHOE_TYPES = exports.PANT_PALETTES = exports.PANT_COLORS = exports.BOTTOM_STYLES = exports.TOP_PALETTES = exports.TOP_COLORS = exports.TOP_STYLES = exports.HAT_TYPES = exports.DEFAULT_FACE = exports.FACE_MOUTHS = exports.FACE_BROWS = exports.FACE_EYES = exports.HAIRC_INDEX_TO_COLOR = exports.HAIR_PALETTES = exports.HAIR_COLORS = exports.HAIR_INDEX_TO_STYLE = exports.PLAYER_HAIR_STYLES = exports.HAIR_STYLES = exports.SKIN_INDEX_TO_TONE = exports.SKIN_PALETTES = exports.SKIN_TONES = void 0;
exports.normalizeAppearance = normalizeAppearance;
exports.appearanceFromJson = appearanceFromJson;
exports.hashHairColor = hashHairColor;
exports.appearanceFromLook = appearanceFromLook;
exports.appearanceWithCloth = appearanceWithCloth;
exports.syncClothingAppearance = syncClothingAppearance;
exports.pedAppearance = pedAppearance;
exports.botAppearance = botAppearance;
exports.vendorAppearance = vendorAppearance;
exports.policeAppearance = policeAppearance;
exports.staffAppearance = staffAppearance;
exports.facePresetId = facePresetId;
exports.applyBasicAppearance = applyBasicAppearance;
const clothes_js_1 = require("./clothes.js");
const constants_js_1 = require("./constants.js");
function pal(base, light, shadow, dark, hi, dark2) {
    return { base, light, shadow, dark, hi, dark2 };
}
exports.SKIN_TONES = ['light', 'medium', 'tan', 'dark'];
exports.SKIN_PALETTES = {
    light: pal('#F2C49B', '#FADCB8', '#D9A06E', '#C08A55', '#FFE0B8', '#A8723F'),
    medium: pal('#E8B07D', '#F6C89F', '#D99A5F', '#C98A4B', '#FFD9A8', '#B57A3F'),
    tan: pal('#C98A4B', '#E0A868', '#A96F35', '#8F5A28', '#F0C088', '#7A4A20'),
    dark: pal('#8A5A33', '#A87648', '#6E4525', '#5A381C', '#C08A55', '#4A2E15'),
};
/** Old 6-entry SKINS index (clothes.ts) → the 4 tones, by nearest base
 *  colour: 0 light, 1–2 medium, 3 tan, 4–5 dark. */
exports.SKIN_INDEX_TO_TONE = ['light', 'medium', 'medium', 'tan', 'dark', 'dark'];
exports.HAIR_STYLES = [
    'short', 'bob', 'bun', 'spiky', 'long', 'ponytail', 'topknot', 'curly', 'sidepart', 'bald',
];
/** The 9 styles the creation screen offers (bald is NPC-only). */
exports.PLAYER_HAIR_STYLES = [
    'short', 'bob', 'bun', 'spiky', 'long', 'ponytail', 'topknot', 'curly', 'sidepart',
];
/** Old 6-entry HAIR_NAMES index (clothes.ts) → style. */
exports.HAIR_INDEX_TO_STYLE = ['short', 'long', 'bun', 'ponytail', 'bald', 'curly'];
exports.HAIR_COLORS = ['black', 'brown', 'blonde', 'red', 'grey'];
exports.HAIR_PALETTES = {
    black: pal('#2B2B2B', '#555555', '#1A1A1A', '#1A1A1A', '#7A7A7A', '#111111'),
    brown: pal('#5D3A1A', '#7A5230', '#3D2410', '#3D2410', '#9A6B40', '#2A1808'),
    blonde: pal('#E8C84D', '#F5DE7A', '#C9A227', '#C9A227', '#FFF0A0', '#8A6D1B'),
    red: pal('#A83A2B', '#C85A48', '#7A2418', '#7A2418', '#E07A68', '#5A140C'),
    grey: pal('#9A9A9A', '#C8C8C8', '#6E6E6E', '#6E6E6E', '#D8D8D8', '#555555'),
};
/** Old 6-entry HAIRC index (clothes.ts) → colour (index 5 is blue → black,
 *  the darkest fallback). */
exports.HAIRC_INDEX_TO_COLOR = ['black', 'brown', 'red', 'blonde', 'grey', 'black'];
exports.FACE_EYES = ['normal', 'small', 'big', 'narrow', 'closed', 'half'];
exports.FACE_BROWS = ['flat', 'raised', 'angled', 'thin', 'grey'];
exports.FACE_MOUTHS = ['smile', 'open', 'straight', 'small', 'calm'];
exports.DEFAULT_FACE = { eyes: 'normal', brows: 'flat', mouth: 'smile', blush: true, wrinkle: false };
exports.HAT_TYPES = [
    'none', 'nonla', 'straw', 'cap', 'beanie', 'beret', 'police', 'headscarf', 'helmet',
];
exports.TOP_STYLES = ['tee', 'baba', 'striped', 'jacket', 'blazer', 'vest', 'coat', 'robe'];
exports.TOP_COLORS = [
    'teal', 'white', 'orange', 'green', 'navy', 'red', 'purple',
    'pink', 'yellow', 'brown', 'blue', 'grey', 'maroon',
];
exports.TOP_PALETTES = {
    teal: pal('#2E8B8B', '#4AA8A8', '#1F6B6B', '#145252', '#6FC4C4', '#0E3D3D'),
    white: pal('#F0F0F0', '#FFFFFF', '#C8C8C8', '#9A9A9A', '#FFFFFF', '#7A7A7A'),
    orange: pal('#E8722A', '#F09050', '#C85A1A', '#9A4010', '#F8A870', '#7A3010'),
    green: pal('#4A8B4A', '#6BA86B', '#357035', '#245024', '#8BC48B', '#1A3D1A'),
    navy: pal('#2B3A5C', '#4A5C8A', '#1F2A42', '#141D30', '#6B7FA8', '#0E1424'),
    red: pal('#C0392B', '#E05A48', '#9A2A1A', '#7A1E12', '#F07A68', '#5A140C'),
    purple: pal('#7A4A8B', '#9A6BA8', '#5A3570', '#422550', '#B88BC4', '#301840'),
    pink: pal('#E87AA8', '#F0A0C0', '#C85A88', '#9A4068', '#F8B8D0', '#7A3048'),
    yellow: pal('#E8C84D', '#F5DE7A', '#C9A227', '#9A7A1A', '#FFF0A0', '#7A5A10'),
    brown: pal('#7A5A3A', '#9A7A55', '#5A4028', '#3D2A18', '#B89068', '#2A1A10'),
    blue: pal('#3A6BC4', '#5A8BD8', '#2A5090', '#1A3870', '#7AA8E0', '#122850'),
    grey: pal('#8A8A8A', '#A8A8A8', '#6E6E6E', '#555555', '#C8C8C8', '#3D3D3D'),
    maroon: pal('#8B2E2E', '#A85A4A', '#6B1E1E', '#4A1414', '#C87A68', '#33100C'),
};
exports.BOTTOM_STYLES = ['pants', 'shorts', 'skirt'];
exports.PANT_COLORS = ['brown', 'black', 'blue', 'grey', 'green', 'navy', 'dark', 'pink'];
exports.PANT_PALETTES = {
    brown: pal('#5D4037', '#7A5A48', '#4A3226', '#33231A', '#96705A', '#241812'),
    black: pal('#2B2B2B', '#4A4A4A', '#1A1A1A', '#111111', '#6E6E6E', '#0A0A0A'),
    blue: pal('#3A5A8B', '#5A7AA8', '#2A4068', '#1A2A48', '#7A9AC4', '#121E30'),
    grey: pal('#6E6E6E', '#8A8A8A', '#555555', '#3D3D3D', '#A8A8A8', '#2A2A2A'),
    green: pal('#3D6B3D', '#5A8B5A', '#2A4A2A', '#1A331A', '#7AA87A', '#122412'),
    navy: pal('#2B3A5C', '#4A5C8A', '#1F2A42', '#141D30', '#6B7FA8', '#0E1424'),
    dark: pal('#3D2A1A', '#5A4028', '#2A1A10', '#1A1008', '#7A5A3A', '#120A05'),
    pink: pal('#E87AA8', '#F0A0C0', '#C85A88', '#9A4068', '#F8B8D0', '#7A3048'),
};
exports.SHOE_TYPES = ['sandals', 'sneakers', 'boots', 'heels'];
exports.BAG_TYPES = ['none', 'backpack', 'handbag', 'basket', 'shoulder'];
exports.PROP_TYPES = [
    'none', 'book', 'clipboard', 'rod', 'pho_bowl', 'basket_bread',
    'basket_veg', 'seed_bag', 'stethoscope', 'beads', 'box', 'wrench',
    'brush', 'cup', 'shawl',
];
// ── UGC design palette (HTML DPAL, L2885, verbatim) ─────────────────────────
// Index 0 is transparent ('.' = empty cell); grid chars are hex digits
// 1–f mapping to DESIGN_PALETTE[parseInt(ch, 16)]. The studio canvas, the
// design thumbnails and the chibi chest print all read this one palette.
exports.DESIGN_PALETTE = [
    '#00000000', '#2b2a33', '#f1efe6', '#c8372d', '#e3b04b', '#3f8f4a',
    '#2f6fb5', '#7a55a8', '#d9708f', '#8a5a3a', '#52a69b', '#f08a3c',
    '#8c8c94', '#9ed36a', '#8fc7ee', '#ffd9b0',
];
/** The plain look: the old default (white tee + jeans, skin index 0 =
 *  lightest tone, short black hair) — what every old save and every
 *  fallback renders. */
exports.DEFAULT_APPEARANCE = {
    skin: 'light',
    hair: 'short',
    hairColor: 'black',
    face: { ...exports.DEFAULT_FACE },
    hat: 'none',
    hatColor: 'blue',
    glasses: false,
    top: { style: 'tee', color: 'white', apron: null, sleeves: 'short' },
    bottom: { style: 'pants', color: 'blue' },
    shoes: 'sneakers',
    bag: 'none',
    bagColor: 'brown',
    prop: 'none',
    design: null,
};
// ── Validation / normalisation ──────────────────────────────────────────────
function inSet(v, set, fallback) {
    return typeof v === 'string' && set.includes(v) ? v : fallback;
}
function normalizeFace(f) {
    const o = (f && typeof f === 'object' ? f : {});
    return {
        eyes: inSet(o.eyes, exports.FACE_EYES, exports.DEFAULT_FACE.eyes),
        brows: inSet(o.brows, exports.FACE_BROWS, exports.DEFAULT_FACE.brows),
        mouth: inSet(o.mouth, exports.FACE_MOUTHS, exports.DEFAULT_FACE.mouth),
        blush: typeof o.blush === 'boolean' ? o.blush : exports.DEFAULT_FACE.blush,
        wrinkle: typeof o.wrinkle === 'boolean' ? o.wrinkle : exports.DEFAULT_FACE.wrinkle,
    };
}
function normalizeTop(t) {
    const o = (t && typeof t === 'object' ? t : {});
    return {
        style: inSet(o.style, exports.TOP_STYLES, 'tee'),
        color: inSet(o.color, exports.TOP_COLORS, 'white'),
        apron: o.apron == null ? null : inSet(o.apron, exports.TOP_COLORS, 'white'),
        sleeves: o.sleeves === 'long' ? 'long' : 'short',
    };
}
function normalizeBottom(b) {
    const o = (b && typeof b === 'object' ? b : {});
    return {
        style: inSet(o.style, exports.BOTTOM_STYLES, 'pants'),
        color: inSet(o.color, exports.PANT_COLORS, 'blue'),
    };
}
/**
 * Validate + fill an Appearance. Accepts anything (old saves, wire data,
 * partial objects): unknown fields fall back to DEFAULT_APPEARANCE, so an
 * old save with no appearance at all normalises to the plain look.
 */
function normalizeAppearance(input) {
    const o = (input && typeof input === 'object' ? input : {});
    return {
        skin: inSet(o.skin, exports.SKIN_TONES, exports.DEFAULT_APPEARANCE.skin),
        hair: inSet(o.hair, exports.HAIR_STYLES, exports.DEFAULT_APPEARANCE.hair),
        hairColor: inSet(o.hairColor, exports.HAIR_COLORS, exports.DEFAULT_APPEARANCE.hairColor),
        face: normalizeFace(o.face),
        hat: inSet(o.hat, exports.HAT_TYPES, exports.DEFAULT_APPEARANCE.hat),
        hatColor: inSet(o.hatColor, exports.TOP_COLORS, exports.DEFAULT_APPEARANCE.hatColor),
        glasses: o.glasses === true,
        top: normalizeTop(o.top),
        bottom: normalizeBottom(o.bottom),
        shoes: inSet(o.shoes, exports.SHOE_TYPES, exports.DEFAULT_APPEARANCE.shoes),
        bag: inSet(o.bag, exports.BAG_TYPES, exports.DEFAULT_APPEARANCE.bag),
        bagColor: inSet(o.bagColor, exports.TOP_COLORS, exports.DEFAULT_APPEARANCE.bagColor),
        prop: inSet(o.prop, exports.PROP_TYPES, exports.DEFAULT_APPEARANCE.prop),
        design: typeof o.design === 'string' && o.design ? o.design : null,
    };
}
/**
 * Parse an Appearance from a JSON string (presence lookAppearance).
 * Returns null when the text is missing or not valid JSON — the caller
 * falls back to appearanceFromLook / the default.
 */
function appearanceFromJson(text) {
    if (!text)
        return null;
    try {
        return normalizeAppearance(JSON.parse(text));
    }
    catch {
        return null;
    }
}
// ── Old look → Appearance ───────────────────────────────────────────────────
// Nearest palette base colour (RGB distance) for a cloth hex — the bridge
// from the old CLOTHES hex colours to the new named palettes.
function hexRgb(hex) {
    const m = /^#([0-9a-fA-F]{6})$/.exec(hex.trim());
    if (!m)
        return null;
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function nearestColor(hex, palettes, fallback) {
    const rgb = hexRgb(hex);
    if (!rgb)
        return fallback;
    let best = fallback;
    let bestD = Infinity;
    for (const k of Object.keys(palettes)) {
        const p = hexRgb(palettes[k].base);
        if (!p)
            continue;
        const d = (p[0] - rgb[0]) ** 2 + (p[1] - rgb[1]) ** 2 + (p[2] - rgb[2]) ** 2;
        if (d < bestD) {
            bestD = d;
            best = k;
        }
    }
    return best;
}
const CLOTH_TOP_STYLE = {
    tee: 'tee', hoodie: 'jacket', shirt: 'baba', aodai: 'robe',
    jacket: 'jacket', blazer: 'blazer', vest: 'vest', coat: 'coat',
    robe: 'robe', striped: 'striped',
};
const CLOTH_BOTTOM_STYLE = {
    pants: 'pants', shorts: 'shorts', skirt: 'skirt',
};
/** Deterministic hair-colour draw for wire looks (no hairC field): the
 *  same FNV-1a hash over the same 4-field wire JSON resolveLook used, so
 *  every entity keeps the hair colour it already had. The hash input is
 *  normalised to {skin, hair, top, bottom} (string fields, that key
 *  order) — the preview and the world hash the same string now (the old
 *  code hashed whatever key order the caller built, so the wardrobe
 *  preview could disagree with the world). */
function hashHairColor(look) {
    if (!look)
        return 'black';
    const wire = {};
    if (look.skin !== undefined)
        wire.skin = String(look.skin);
    if (look.hair !== undefined)
        wire.hair = String(look.hair);
    if (look.top !== undefined)
        wire.top = String(look.top);
    if (look.bottom !== undefined)
        wire.bottom = String(look.bottom);
    const s = JSON.stringify(wire);
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return exports.HAIRC_INDEX_TO_COLOR[(h >>> 0) % exports.HAIRC_INDEX_TO_COLOR.length];
}
/**
 * Bridge from the old LookDef / wire look to an Appearance. Used for the
 * player (whose save still carries a LookDef), bots, peds, vendors without
 * a designed appearance, police and the thief — everything that only has
 * a {skin, hair, top, bottom} look keeps its old visual identity, now
 * drawn by the chibi renderer.
 */
function appearanceFromLook(look) {
    const ap = {
        ...exports.DEFAULT_APPEARANCE,
        face: { ...exports.DEFAULT_FACE },
        top: { ...exports.DEFAULT_APPEARANCE.top },
        bottom: { ...exports.DEFAULT_APPEARANCE.bottom },
    };
    if (!look)
        return ap;
    // Skin: numeric index → tone; '#rrggbb' → nearest tone base.
    if (typeof look.skin === 'number') {
        ap.skin = exports.SKIN_INDEX_TO_TONE[look.skin % exports.SKIN_INDEX_TO_TONE.length] ?? 'medium';
    }
    else if (typeof look.skin === 'string') {
        const n = parseInt(look.skin, 10);
        if (!Number.isNaN(n) && String(n) === look.skin.trim()) {
            ap.skin = exports.SKIN_INDEX_TO_TONE[n % exports.SKIN_INDEX_TO_TONE.length] ?? 'medium';
        }
        else if (/^#[0-9a-fA-F]{6}$/.test(look.skin)) {
            ap.skin = nearestColor(look.skin, exports.SKIN_PALETTES, 'medium');
        }
    }
    // Hair style: numeric index → style.
    if (look.hair !== undefined) {
        const n = typeof look.hair === 'number' ? look.hair : parseInt(String(look.hair), 10);
        if (!Number.isNaN(n))
            ap.hair = exports.HAIR_INDEX_TO_STYLE[n % exports.HAIR_INDEX_TO_STYLE.length] ?? 'short';
    }
    // Hair colour: explicit index wins, else the deterministic hash draw.
    if (look.hairC !== undefined) {
        const n = typeof look.hairC === 'number' ? look.hairC : parseInt(String(look.hairC), 10);
        if (!Number.isNaN(n))
            ap.hairColor = exports.HAIRC_INDEX_TO_COLOR[n % exports.HAIRC_INDEX_TO_COLOR.length] ?? 'black';
        else
            ap.hairColor = hashHairColor(look);
    }
    else {
        ap.hairColor = hashHairColor(look);
    }
    // Top / bottom: police uniform is a blazer + police hat.
    const topId = look.top || 'tee_white';
    const botId = look.bottom || 'jeans_blue';
    if (topId === 'police' || botId === 'police') {
        ap.top = { style: 'blazer', color: 'navy', apron: null, sleeves: 'long' };
        ap.bottom = { style: 'pants', color: 'navy' };
        ap.hat = 'police';
        ap.hatColor = 'navy';
    }
    else {
        const topDef = clothes_js_1.CLOTHES[topId];
        if (topDef) {
            ap.top = {
                style: CLOTH_TOP_STYLE[topDef.style] ?? 'tee',
                color: nearestColor(topDef.col, exports.TOP_PALETTES, 'white'),
                apron: null,
                // Tee / vest / striped are short-sleeved; everything else
                // (jacket, blazer, coat, robe, baba) is long-sleeved.
                sleeves: topDef.style === 'tee' || topDef.style === 'vest' || topDef.style === 'striped' ? 'short' : 'long',
            };
        }
        const botDef = clothes_js_1.CLOTHES[botId];
        if (botDef) {
            ap.bottom = {
                style: CLOTH_BOTTOM_STYLE[botDef.style] ?? 'pants',
                color: nearestColor(botDef.col, exports.PANT_PALETTES, 'blue'),
            };
        }
    }
    // Accessory: the old wire never carried acc, but LookDef does — map it
    // when present (this is what makes nón lá / mũ / kính visible in-world
    // instead of panel-only, the old charCanvas bug). The mapping is
    // style-driven from CLOTHES, so every shop hat maps the same way:
    // the hat type comes from the style, the hat colour from the cloth
    // hex (exact palette bases in clothes.ts resolve to themselves).
    // Unknown / role-only acc ids (e.g. 'police' — no CLOTHES entry) map
    // to nothing, exactly as before.
    if (look.acc) {
        const accDef = clothes_js_1.CLOTHES[look.acc];
        const accStyle = accDef?.style;
        if (accStyle === 'nonla') {
            ap.hat = 'nonla';
        }
        else if (accStyle === 'straw') {
            ap.hat = 'straw';
        }
        else if (accStyle === 'cap' || accStyle === 'beanie' || accStyle === 'beret'
            || accStyle === 'police' || accStyle === 'headscarf' || accStyle === 'helmet') {
            ap.hat = accStyle;
            ap.hatColor = nearestColor(accDef.col, exports.TOP_PALETTES, 'blue');
        }
        else if (accStyle === 'glasses') {
            ap.glasses = true;
        }
        else if (accStyle === 'scarf') {
            ap.prop = 'shawl';
        }
    }
    // Shop bag / shoes (LookDef bag / shoes slots, 2026-12-08): the bag
    // type + colour and the shoe type ride the same bridge, so a bought
    // bag / pair of heels shows in-world and in every preview that reads
    // appearanceFromLook. A mismatched id (wrong slot) maps to nothing.
    if (look.bag) {
        const bagDef = clothes_js_1.CLOTHES[look.bag];
        if (bagDef?.slot === 'bag' && exports.BAG_TYPES.includes(bagDef.style)) {
            ap.bag = bagDef.style;
            ap.bagColor = nearestColor(bagDef.col, exports.TOP_PALETTES, 'brown');
        }
    }
    if (look.shoes) {
        const shoeDef = clothes_js_1.CLOTHES[look.shoes];
        if (shoeDef?.slot === 'shoes' && exports.SHOE_TYPES.includes(shoeDef.style)) {
            ap.shoes = shoeDef.style;
        }
    }
    if (typeof look.design === 'string' && look.design)
        ap.design = look.design;
    return ap;
}
/**
 * Apply ONE clothes item onto an Appearance (clothes-shop try-on): returns
 * a copy with only that slot changed — skin, hair, face and the other
 * slots are preserved. The per-slot mapping is exactly appearanceFromLook's:
 * it is computed by probing appearanceFromLook with a minimal look that
 * carries only that slot, then copying just the slot's fields across. An
 * unknown id, or an id for the wrong slot, maps to nothing (the copy is
 * unchanged). The scarf rule mirrors syncClothingAppearance: a scarf sets
 * the shawl prop, any other acc clears it again only if it is the shawl.
 */
function appearanceWithCloth(appearance, slot, id) {
    const base = normalizeAppearance(appearance);
    const ap = {
        ...base,
        face: { ...base.face },
        top: { ...base.top },
        bottom: { ...base.bottom },
    };
    // Unknown id, or an id for the wrong slot, maps to nothing — the copy
    // is unchanged. (Without this guard the probe's defaults would reset
    // the slot: an unknown top would fall back to the white tee.)
    if (clothes_js_1.CLOTHES[id]?.slot !== slot)
        return ap;
    const probe = appearanceFromLook({ [slot]: id });
    if (slot === 'top') {
        ap.top = probe.top;
    }
    else if (slot === 'bottom') {
        ap.bottom = probe.bottom;
    }
    else if (slot === 'acc') {
        ap.hat = probe.hat;
        ap.hatColor = probe.hatColor;
        ap.glasses = probe.glasses;
        if (probe.prop === 'shawl')
            ap.prop = 'shawl';
        else if (ap.prop === 'shawl')
            ap.prop = 'none';
    }
    else if (slot === 'bag') {
        ap.bag = probe.bag;
        ap.bagColor = probe.bagColor;
    }
    else if (slot === 'shoes') {
        ap.shoes = probe.shoes;
    }
    return ap;
}
/**
 * Sync ONLY the clothing-derived slots of an Appearance from a LookDef
 * (top, bottom, hat, glasses, scarf-prop, design, bag, shoes). Used by Sim.equip /
 * setDesign so wearing a new shirt/hat never wipes the face, hair, skin
 * or bag the creation screen chose. The scarf rule: acc 'scarf' sets the
 * shawl prop; any other acc clears it again only if it is the shawl.
 * The bag / shoes rule: look.bag / look.shoes === undefined (an old
 * save that never touched the slot) leaves the worn bag / shoes alone;
 * null (unequipped via equip) or an id applies through
 * appearanceFromLook — so equipping a hat never drops a worn bag, and
 * unequipping the bag never touches the hat.
 */
function syncClothingAppearance(appearance, look) {
    const fresh = appearanceFromLook(look);
    appearance.top = fresh.top;
    appearance.bottom = fresh.bottom;
    appearance.hat = fresh.hat;
    appearance.hatColor = fresh.hatColor;
    appearance.glasses = fresh.glasses;
    appearance.design = fresh.design;
    if (look.acc === 'scarf')
        appearance.prop = 'shawl';
    else if (appearance.prop === 'shawl')
        appearance.prop = 'none';
    if (look.bag !== undefined) {
        // Null (unequipped) or a real bag id applies; a mismatched id
        // (wrong slot — equip() refuses it, normalizeLook drops it on load)
        // never wipes the worn bag.
        if (look.bag === null || clothes_js_1.CLOTHES[look.bag]?.slot === 'bag') {
            appearance.bag = fresh.bag;
            appearance.bagColor = fresh.bagColor;
        }
    }
    if (look.shoes !== undefined) {
        if (look.shoes === null || clothes_js_1.CLOTHES[look.shoes]?.slot === 'shoes') {
            appearance.shoes = fresh.shoes;
        }
    }
    return appearance;
}
exports.CHARACTER_IDS = [
    'ba-lan', 'anh-hung', 'bac-tu', 'chu-sau', 'quan-giao', 'nguoi-choi',
    'ba-hoa', 'ba-tam', 'chi-nu', 'chi-linh', 'bac-si-hong', 'su-thay',
    'be-na', 'anh-kien', 'chi-shipper', 'anh-tho',
];
function face(eyes, brows, mouth, blush, wrinkle = false) {
    return { eyes, brows, mouth, blush, wrinkle };
}
function top(style, color, apron = null, sleeves = 'short') {
    return { style, color, apron, sleeves };
}
function bottom(style, color) {
    return { style, color };
}
exports.CHARACTER_APPEARANCES = {
    // Cô Lan — Chủ nhà trọ: tóc búi bạc, áo bà ba tím, khăn choàng, sổ thu tiền nhà.
    'ba-lan': {
        skin: 'medium', hair: 'bun', hairColor: 'grey',
        face: face('small', 'grey', 'smile', true, true),
        hat: 'none', hatColor: 'blue', glasses: false,
        top: top('baba', 'purple'), bottom: bottom('pants', 'brown'),
        shoes: 'sandals', bag: 'none', bagColor: 'brown', prop: 'book', design: null,
    },
    // Anh Hùng — Điều phối bến xe: mũ cam, áo gile cam, bảng kẹp đơn ship.
    'anh-hung': {
        skin: 'tan', hair: 'short', hairColor: 'black',
        face: face('normal', 'raised', 'smile', false),
        hat: 'cap', hatColor: 'orange', glasses: false,
        top: top('vest', 'orange'), bottom: bottom('pants', 'navy'),
        shoes: 'sneakers', bag: 'none', bagColor: 'brown', prop: 'clipboard', design: null,
    },
    // Bác Tư — Nông dân: nón lá, áo xanh lá, ủng, túi hạt giống.
    'bac-tu': {
        skin: 'tan', hair: 'short', hairColor: 'grey',
        face: face('small', 'grey', 'small', false, true),
        hat: 'nonla', hatColor: 'blue', glasses: false,
        top: top('tee', 'green'), bottom: bottom('pants', 'brown'),
        shoes: 'boots', bag: 'none', bagColor: 'brown', prop: 'seed_bag', design: null,
    },
    // Chú Sáu — Chủ chòi câu: mũ rơm, cần câu, áo xanh dương.
    'chu-sau': {
        skin: 'tan', hair: 'short', hairColor: 'grey',
        face: face('half', 'grey', 'calm', false, true),
        hat: 'straw', hatColor: 'blue', glasses: false,
        top: top('tee', 'blue'), bottom: bottom('pants', 'grey'),
        shoes: 'sandals', bag: 'none', bagColor: 'brown', prop: 'rod', design: null,
    },
    // Quản giáo — Công an trực tù: mũ công an, đồng phục xanh navy, huy hiệu vàng.
    'quan-giao': {
        skin: 'medium', hair: 'short', hairColor: 'black',
        face: face('narrow', 'angled', 'straight', false),
        hat: 'police', hatColor: 'navy', glasses: false,
        top: top('blazer', 'navy', null, 'long'), bottom: bottom('pants', 'navy'),
        shoes: 'boots', bag: 'none', bagColor: 'brown', prop: 'none', design: null,
    },
    // Người chơi — mặc định: áo trắng, quần xanh.
    'nguoi-choi': { ...exports.DEFAULT_APPEARANCE, face: { ...exports.DEFAULT_FACE } },
    // Bà Hoa — Phở Gánh Bà Hoa: búi tóc đen, tạp dề trắng, bát phở bốc khói.
    'ba-hoa': {
        skin: 'medium', hair: 'bun', hairColor: 'black',
        face: face('half', 'grey', 'open', true, true),
        hat: 'none', hatColor: 'blue', glasses: false,
        top: top('tee', 'teal', 'white'), bottom: bottom('pants', 'brown'),
        shoes: 'sandals', bag: 'none', bagColor: 'brown', prop: 'pho_bowl', design: null,
    },
    // Bà Tám — Tạp hóa Bà Tám: tóc bob bạc, áo bà ba nâu, giỏ bánh mì.
    'ba-tam': {
        skin: 'light', hair: 'bob', hairColor: 'grey',
        face: face('half', 'grey', 'smile', true, true),
        hat: 'none', hatColor: 'blue', glasses: false,
        top: top('baba', 'brown', 'grey'), bottom: bottom('pants', 'grey'),
        shoes: 'sandals', bag: 'none', bagColor: 'brown', prop: 'basket_bread', design: null,
    },
    // Chị Nụ — Sạp rau Chợ Gạo: khăn xanh, tạp dề xanh, giỏ rau.
    'chi-nu': {
        skin: 'medium', hair: 'long', hairColor: 'black',
        face: face('normal', 'thin', 'small', true),
        hat: 'headscarf', hatColor: 'green', glasses: false,
        top: top('tee', 'green', 'green'), bottom: bottom('pants', 'dark'),
        shoes: 'sandals', bag: 'none', bagColor: 'brown', prop: 'basket_veg', design: null,
    },
    // Chị Linh — Ngân hàng Cây Đa: búi tóc nâu, vest navy, giày cao gót.
    'chi-linh': {
        skin: 'light', hair: 'bun', hairColor: 'brown',
        face: face('normal', 'flat', 'small', false),
        hat: 'none', hatColor: 'blue', glasses: false,
        top: top('blazer', 'navy', null, 'long'), bottom: bottom('pants', 'navy'),
        shoes: 'heels', bag: 'none', bagColor: 'brown', prop: 'none', design: null,
    },
    // Bác sĩ Hồng — Phòng khám Hồng Ngọc: áo blouse trắng, ống nghe, kính.
    'bac-si-hong': {
        skin: 'light', hair: 'short', hairColor: 'black',
        face: face('normal', 'flat', 'calm', false),
        hat: 'none', hatColor: 'blue', glasses: true,
        top: top('coat', 'white', null, 'long'), bottom: bottom('pants', 'grey'),
        shoes: 'sneakers', bag: 'none', bagColor: 'brown', prop: 'stethoscope', design: null,
    },
    // Sư thầy — Chánh Điện Tịnh Tâm: đầu trọc, áo cà sa nâu, tràng hạt.
    'su-thay': {
        skin: 'medium', hair: 'bald', hairColor: 'black',
        face: face('closed', 'flat', 'calm', false),
        hat: 'none', hatColor: 'blue', glasses: false,
        top: top('robe', 'brown', null, 'long'), bottom: bottom('pants', 'brown'),
        shoes: 'sandals', bag: 'none', bagColor: 'brown', prop: 'beads', design: null,
    },
    // Bé Na — Trà chanh Phố Xưa: đuôi ngựa, váy hồng, ly trà chanh.
    'be-na': {
        skin: 'light', hair: 'ponytail', hairColor: 'black',
        face: face('big', 'raised', 'open', true),
        hat: 'none', hatColor: 'blue', glasses: false,
        top: top('tee', 'yellow', 'yellow'), bottom: bottom('skirt', 'pink'),
        shoes: 'sneakers', bag: 'none', bagColor: 'brown', prop: 'cup', design: null,
    },
    // Anh Kiên — Xưởng Thiết Kế Pixel: mũ nồi, kính, áo sọc, cọ vẽ.
    // (Face fix: the mockup gave him Anh Hùng's exact face — normal /
    // raised / smile, no blush. His brows are thin here so all 16 faces
    // are distinct, as the spec requires; his glasses still mark him.)
    'anh-kien': {
        skin: 'medium', hair: 'sidepart', hairColor: 'black',
        face: face('normal', 'thin', 'smile', false),
        hat: 'beret', hatColor: 'maroon', glasses: true,
        top: top('striped', 'red'), bottom: bottom('pants', 'blue'),
        shoes: 'sneakers', bag: 'none', bagColor: 'brown', prop: 'brush', design: null,
    },
    // Chị Shipper — Shipper: mũ cam, áo khoác cam, thùng hàng.
    'chi-shipper': {
        skin: 'medium', hair: 'bun', hairColor: 'brown',
        face: face('normal', 'raised', 'open', true),
        hat: 'cap', hatColor: 'orange', glasses: false,
        top: top('jacket', 'orange', null, 'long'), bottom: bottom('pants', 'black'),
        shoes: 'sneakers', bag: 'none', bagColor: 'brown', prop: 'box', design: null,
    },
    // Anh Thợ — Công nhân xưởng: mũ xanh, áo sọc đỏ, cờ lê.
    'anh-tho': {
        skin: 'tan', hair: 'short', hairColor: 'black',
        face: face('normal', 'angled', 'straight', false),
        hat: 'cap', hatColor: 'blue', glasses: false,
        top: top('striped', 'red'), bottom: bottom('pants', 'blue'),
        shoes: 'boots', bag: 'none', bagColor: 'brown', prop: 'wrench', design: null,
    },
};
/** Quest-NPC id (NPCDEF) → designed character. */
exports.NPC_CHARACTER = {
    lan: 'ba-lan',
    hung: 'anh-hung',
    tu: 'bac-tu',
    sau: 'chu-sau',
    warden: 'quan-giao',
};
/** POI key (STAFF_TYPES) → designed shopkeeper, for the door staff. */
exports.STAFF_CHARACTER_BY_POI = {
    grocery: 'ba-tam',
    pho: 'ba-hoa',
    vegmarket: 'chi-nu',
    bank: 'chi-linh',
    clinic: 'bac-si-hong',
    tea: 'be-na',
    studio: 'anh-kien',
};
// ── Appearances for the bots / NPCs NOT in the 16 ───────────────────────────
// Designed 2026-12-08 (user: "với bot và npc chưa liệt kê thì tự nghĩ
// hình ảnh"). Every hand-designed spec below is a full Appearance —
// distinct from every other one in this file (see chibi.test.ts) —
// role-appropriate where it matters (police = police hat + navy uniform,
// thief = dark clothes + cap, vendors = apron + basket / bowl).
//
// Coverage:
//   BOT_APPEARANCES    b1..b10 (the VH_Bots roster — shipper, waitress,
//                      café owner, farmer, fisherman, 2 designers,
//                      cashier, 2 strollers).
//   VENDOR_APPEARANCES xoi_cart (Bà Năm xôi) + banhmi_cart (Anh Tùng).
//   POLICE_APPEARANCES po0..po4 (same navy uniform, distinct faces).
//   THIEF_APPEARANCE   the one recurring thief (fixed look — no name,
//                      no identity, so the same silhouette is
//                      recognisable every respawn).
//   STAFF_APPEARANCES  the 22 remaining door-staff roles (POI key →
//                      look), incl. one entry per trà-đá stall
//                      (tradac2_Z02 / _Z10 / _Z20 / _Z21 / _Z22 / _Z32 —
//                      same role, different vendor each) plus a generic
//                      'tradac2' fallback for any future stall.
//   pedAppearance()    the 46 generic peds (p0..p45): no hand design —
//                      a deterministic draw from the ped id, so the
//                      same ped looks the same every session and never
//                      changes mid-frame.
// Resolvers (botAppearance / vendorAppearance / policeAppearance /
// staffAppearance) always return an Appearance — a designed one for a
// known id, a deterministic fallback for harness stand-ins (nb0…,
// unknown shops / POIs) — so rosterSnapshot() can attach `appearance`
// to every bot / vendor / police / thief / ped / staff ent, and the
// client draws all of them through the chibi renderer.
exports.BOT_APPEARANCES = {
    // b1 MinhShipper — Shipper: mũ lưỡi trai navy, áo khoác teal, ba lô + thùng hàng.
    b1: {
        skin: 'tan', hair: 'spiky', hairColor: 'black',
        face: face('small', 'angled', 'straight', false),
        hat: 'cap', hatColor: 'navy', glasses: false,
        top: top('jacket', 'teal', null, 'long'), bottom: bottom('pants', 'black'),
        shoes: 'sneakers', bag: 'backpack', bagColor: 'brown', prop: 'box', design: null,
    },
    // b2 Lan_HàNội — Phục vụ: tóc bob nâu, áo hồng + tạp dề trắng, ly nước.
    b2: {
        skin: 'light', hair: 'bob', hairColor: 'brown',
        face: face('big', 'raised', 'smile', true),
        hat: 'none', hatColor: 'blue', glasses: false,
        top: top('tee', 'pink', 'white'), bottom: bottom('pants', 'grey'),
        shoes: 'sandals', bag: 'none', bagColor: 'brown', prop: 'cup', design: null,
    },
    // b3 TuấnCafe — Chủ quán cà phê: kính, vest nâu, ly cà phê.
    b3: {
        skin: 'medium', hair: 'sidepart', hairColor: 'brown',
        face: face('normal', 'raised', 'calm', false),
        hat: 'none', hatColor: 'blue', glasses: true,
        top: top('blazer', 'brown', null, 'long'), bottom: bottom('pants', 'brown'),
        shoes: 'sneakers', bag: 'shoulder', bagColor: 'brown', prop: 'cup', design: null,
    },
    // b4 BốngNôngDân — Nông dân: nón lá, đuôi ngựa, áo vàng, giỏ rau.
    b4: {
        skin: 'medium', hair: 'ponytail', hairColor: 'black',
        face: face('small', 'flat', 'smile', true),
        hat: 'nonla', hatColor: 'blue', glasses: false,
        top: top('tee', 'yellow'), bottom: bottom('pants', 'green'),
        shoes: 'boots', bag: 'none', bagColor: 'brown', prop: 'basket_veg', design: null,
    },
    // b5 HảiCâuCá — Ngư dân: mũ xanh, áo sọc xanh, quần đùi, cần câu.
    b5: {
        skin: 'dark', hair: 'short', hairColor: 'black',
        face: face('narrow', 'angled', 'small', false),
        hat: 'cap', hatColor: 'blue', glasses: false,
        top: top('striped', 'blue'), bottom: bottom('shorts', 'grey'),
        shoes: 'sandals', bag: 'none', bagColor: 'brown', prop: 'rod', design: null,
    },
    // b6 Thảo_Pixel — Nhà thiết kế: tóc xoăn đỏ, mũ nồi tím, cọ vẽ.
    b6: {
        skin: 'light', hair: 'curly', hairColor: 'red',
        face: face('normal', 'thin', 'open', true),
        hat: 'beret', hatColor: 'purple', glasses: false,
        top: top('jacket', 'purple', null, 'long'), bottom: bottom('pants', 'black'),
        shoes: 'sneakers', bag: 'none', bagColor: 'brown', prop: 'brush', design: null,
    },
    // b7 ĐạtThuNgân — Thu ngân: mũ xanh lá, gile xanh, bảng kẹp.
    b7: {
        skin: 'medium', hair: 'short', hairColor: 'brown',
        face: face('half', 'raised', 'small', false),
        hat: 'cap', hatColor: 'green', glasses: false,
        top: top('vest', 'green'), bottom: bottom('pants', 'grey'),
        shoes: 'sneakers', bag: 'shoulder', bagColor: 'grey', prop: 'clipboard', design: null,
    },
    // b8 QuânĂnVặt — Dạo phố: mũ len vàng, tóc xoăn, ba lô vàng.
    b8: {
        skin: 'tan', hair: 'curly', hairColor: 'black',
        face: face('big', 'flat', 'open', true),
        hat: 'beanie', hatColor: 'yellow', glasses: false,
        top: top('tee', 'orange'), bottom: bottom('shorts', 'blue'),
        shoes: 'sneakers', bag: 'backpack', bagColor: 'yellow', prop: 'none', design: null,
    },
    // b9 Vy_Handmade — Nhà thiết kế: tóc dài vàng, khăn hồng, áo bà ba hồng, váy xám.
    b9: {
        skin: 'light', hair: 'long', hairColor: 'blonde',
        face: face('small', 'thin', 'smile', true),
        hat: 'headscarf', hatColor: 'pink', glasses: false,
        top: top('baba', 'pink'), bottom: bottom('skirt', 'grey'),
        shoes: 'heels', bag: 'handbag', bagColor: 'pink', prop: 'none', design: null,
    },
    // b10 HưngBấtĐộngSản — Môi giới: tóc rẽ ngôi bạc, kính, vest xám, sổ hợp đồng.
    b10: {
        skin: 'light', hair: 'sidepart', hairColor: 'grey',
        face: face('narrow', 'grey', 'straight', false, true),
        hat: 'none', hatColor: 'blue', glasses: true,
        top: top('blazer', 'grey', null, 'long'), bottom: bottom('pants', 'black'),
        shoes: 'sneakers', bag: 'shoulder', bagColor: 'brown', prop: 'book', design: null,
    },
};
exports.VENDOR_APPEARANCES = {
    // Bà Năm xôi — áo dài đỏ, tóc búi bạc, nón lá, giỏ xôi.
    xoi_cart: {
        skin: 'medium', hair: 'bun', hairColor: 'grey',
        face: face('closed', 'grey', 'smile', false, true),
        hat: 'nonla', hatColor: 'blue', glasses: false,
        top: top('robe', 'red', null, 'long'), bottom: bottom('skirt', 'black'),
        shoes: 'sandals', bag: 'none', bagColor: 'brown', prop: 'basket_bread', design: null,
    },
    // Anh Tùng bánh mì — tóc dựng, mũ teal, áo xanh, giỏ bánh mì.
    banhmi_cart: {
        skin: 'light', hair: 'spiky', hairColor: 'black',
        face: face('half', 'raised', 'open', true),
        hat: 'cap', hatColor: 'teal', glasses: false,
        top: top('tee', 'blue'), bottom: bottom('shorts', 'brown'),
        shoes: 'sneakers', bag: 'basket', bagColor: 'brown', prop: 'none', design: null,
    },
};
function policeUniform(faceSpec, skin, hair, hairColor, glasses) {
    return {
        skin, hair, hairColor, face: faceSpec,
        hat: 'police', hatColor: 'navy', glasses,
        top: top('blazer', 'navy', null, 'long'), bottom: bottom('pants', 'navy'),
        shoes: 'boots', bag: 'none', bagColor: 'brown', prop: 'none', design: null,
    };
}
exports.POLICE_APPEARANCES = {
    po0: policeUniform(face('normal', 'flat', 'straight', false), 'medium', 'short', 'black', false),
    po1: policeUniform(face('half', 'angled', 'straight', false), 'tan', 'short', 'brown', false),
    po2: policeUniform(face('narrow', 'flat', 'straight', false), 'dark', 'spiky', 'black', true),
    po3: policeUniform(face('big', 'flat', 'straight', false), 'light', 'sidepart', 'brown', false),
    po4: policeUniform(face('small', 'grey', 'straight', false, true), 'medium', 'short', 'grey', true),
};
// The thief: dark navy jacket + dark trousers, grey cap pulled low,
// half-shut eyes — the same silhouette every respawn, so players learn
// to spot him. (No name, no identity — the seeded wire look still rides
// along as the fallback for old clients.)
exports.THIEF_APPEARANCE = {
    skin: 'tan', hair: 'spiky', hairColor: 'black',
    face: face('closed', 'angled', 'straight', false),
    hat: 'cap', hatColor: 'grey', glasses: false,
    top: top('jacket', 'navy', null, 'long'), bottom: bottom('pants', 'dark'),
    shoes: 'sneakers', bag: 'shoulder', bagColor: 'grey', prop: 'none', design: null,
};
exports.STAFF_APPEARANCES = {
    // Ông Bảy — Bún Chả Ông Bảy: mũ rơm, áo nâu + tạp dề trắng, bát bún chả.
    bunchar: {
        skin: 'tan', hair: 'short', hairColor: 'grey',
        face: face('half', 'flat', 'open', false, true),
        hat: 'straw', hatColor: 'blue', glasses: false,
        top: top('tee', 'brown', 'white'), bottom: bottom('pants', 'grey'),
        shoes: 'sandals', bag: 'none', bagColor: 'brown', prop: 'pho_bowl', design: null,
    },
    // Chú Lâm — Quán Bia Hơi: mũ nâu, áo vàng, cốc bia.
    tradac: {
        skin: 'medium', hair: 'short', hairColor: 'black',
        face: face('normal', 'flat', 'open', false),
        hat: 'cap', hatColor: 'brown', glasses: false,
        top: top('tee', 'yellow'), bottom: bottom('pants', 'blue'),
        shoes: 'sandals', bag: 'none', bagColor: 'brown', prop: 'cup', design: null,
    },
    // Chú Đạt — Thu mua nông sản: mũ rơm, áo khoác nâu, giỏ rau.
    buyer: {
        skin: 'tan', hair: 'sidepart', hairColor: 'grey',
        face: face('narrow', 'grey', 'small', false, true),
        hat: 'straw', hatColor: 'blue', glasses: false,
        top: top('jacket', 'brown', null, 'long'), bottom: bottom('pants', 'dark'),
        shoes: 'boots', bag: 'shoulder', bagColor: 'brown', prop: 'basket_veg', design: null,
    },
    // Chị Vân — Mốt Phố: mũ nồi hồng, tóc bob vàng, áo sọc hồng, khăn choàng.
    clothes: {
        skin: 'light', hair: 'bob', hairColor: 'blonde',
        face: face('big', 'thin', 'smile', true),
        hat: 'beret', hatColor: 'pink', glasses: false,
        top: top('striped', 'pink'), bottom: bottom('skirt', 'blue'),
        shoes: 'heels', bag: 'handbag', bagColor: 'pink', prop: 'shawl', design: null,
    },
    // Chú Mộc — Nội thất Gỗ Việt: mũ nâu, áo nâu + tạp dề xám, cờ lê.
    furniture: {
        skin: 'tan', hair: 'short', hairColor: 'brown',
        face: face('normal', 'angled', 'calm', false),
        hat: 'cap', hatColor: 'brown', glasses: false,
        top: top('tee', 'brown', 'grey'), bottom: bottom('pants', 'brown'),
        shoes: 'boots', bag: 'none', bagColor: 'brown', prop: 'wrench', design: null,
    },
    // Bạn Minh — Cà phê Phố Gốm: tóc xoăn nâu, áo teal + tạp dề trắng, ly cà phê.
    cafe: {
        skin: 'light', hair: 'curly', hairColor: 'brown',
        face: face('half', 'raised', 'smile', true),
        hat: 'none', hatColor: 'blue', glasses: false,
        top: top('tee', 'teal', 'white'), bottom: bottom('pants', 'black'),
        shoes: 'sneakers', bag: 'none', bagColor: 'brown', prop: 'cup', design: null,
    },
    // Chú Tín — Cầm đồ Tín Nghĩa: tóc búi cao, kính, vest đỏ rượu, sổ cầm đồ.
    pawn: {
        skin: 'medium', hair: 'topknot', hairColor: 'black',
        face: face('small', 'flat', 'straight', false, true),
        hat: 'none', hatColor: 'blue', glasses: true,
        top: top('blazer', 'maroon', null, 'long'), bottom: bottom('pants', 'black'),
        shoes: 'sneakers', bag: 'none', bagColor: 'brown', prop: 'book', design: null,
    },
    // Anh bưu tá — Bưu điện: mũ xanh lá, áo khoác xanh, ba lô + thùng bưu kiện.
    post: {
        skin: 'tan', hair: 'short', hairColor: 'black',
        face: face('small', 'flat', 'smile', false),
        hat: 'cap', hatColor: 'green', glasses: false,
        top: top('jacket', 'green', null, 'long'), bottom: bottom('pants', 'navy'),
        shoes: 'sneakers', bag: 'backpack', bagColor: 'green', prop: 'box', design: null,
    },
    // Chị Mai — Kho Giao Hàng Số 2: tóc búi đen, mũ cam, gile cam, thùng hàng.
    depot2: {
        skin: 'medium', hair: 'bun', hairColor: 'black',
        face: face('normal', 'thin', 'calm', false),
        hat: 'cap', hatColor: 'orange', glasses: false,
        top: top('vest', 'orange'), bottom: bottom('pants', 'grey'),
        shoes: 'sneakers', bag: 'shoulder', bagColor: 'orange', prop: 'box', design: null,
    },
    // Chị Thu — Siêu thị Sao Vàng: đuôi ngựa nâu, áo đỏ + tạp dề trắng.
    supermarket: {
        skin: 'light', hair: 'ponytail', hairColor: 'brown',
        face: face('half', 'thin', 'smile', true),
        hat: 'none', hatColor: 'blue', glasses: false,
        top: top('tee', 'red', 'white'), bottom: bottom('pants', 'blue'),
        shoes: 'sneakers', bag: 'shoulder', bagColor: 'red', prop: 'none', design: null,
    },
    // Đồn trưởng — Đồn Công An: mũ công an, đồng phục navy, râu bạc (nhăn + tóc rẽ ngôi đen).
    police: policeUniform(face('narrow', 'angled', 'calm', false, true), 'medium', 'sidepart', 'black', false),
    // Môi giới Hưng — Nhà mặt ngõ: mũ đỏ rượu, vest đỏ rượu, sổ nhà đất.
    estate: {
        skin: 'tan', hair: 'short', hairColor: 'black',
        face: face('half', 'flat', 'small', false),
        hat: 'cap', hatColor: 'maroon', glasses: false,
        top: top('blazer', 'maroon', null, 'long'), bottom: bottom('pants', 'grey'),
        shoes: 'sneakers', bag: 'shoulder', bagColor: 'maroon', prop: 'book', design: null,
    },
    // Chú Thành — Xe máy Thịnh Vượng: mũ bảo hiểm đỏ, áo khoác đỏ, cờ lê.
    bikeshop: {
        skin: 'tan', hair: 'short', hairColor: 'grey',
        face: face('half', 'grey', 'small', false, true),
        hat: 'helmet', hatColor: 'red', glasses: false,
        top: top('jacket', 'red', null, 'long'), bottom: bottom('pants', 'black'),
        shoes: 'boots', bag: 'none', bagColor: 'brown', prop: 'wrench', design: null,
    },
    // Cô Nga — Bánh mì Cô Nga: tóc búi vàng, khăn trắng, áo trắng + tạp dề hồng, giỏ bánh.
    bakery: {
        skin: 'light', hair: 'bun', hairColor: 'blonde',
        face: face('normal', 'raised', 'small', true),
        hat: 'headscarf', hatColor: 'white', glasses: false,
        top: top('tee', 'white', 'pink'), bottom: bottom('skirt', 'brown'),
        shoes: 'sandals', bag: 'none', bagColor: 'brown', prop: 'basket_bread', design: null,
    },
    // MC Hội chợ — Sân khấu Hồ Sen: tóc dựng vàng, mũ vàng, áo khoác vàng.
    event: {
        skin: 'medium', hair: 'spiky', hairColor: 'blonde',
        face: face('big', 'angled', 'open', true),
        hat: 'cap', hatColor: 'yellow', glasses: false,
        top: top('jacket', 'yellow', null, 'long'), bottom: bottom('pants', 'blue'),
        shoes: 'sneakers', bag: 'shoulder', bagColor: 'yellow', prop: 'none', design: null,
    },
    // Bác quản lý — Góc trao đổi: nón lá, áo bà ba xám, giỏ.
    swap: {
        skin: 'tan', hair: 'short', hairColor: 'grey',
        face: face('small', 'flat', 'calm', false, true),
        hat: 'nonla', hatColor: 'blue', glasses: false,
        top: top('baba', 'grey'), bottom: bottom('pants', 'brown'),
        shoes: 'sandals', bag: 'basket', bagColor: 'brown', prop: 'none', design: null,
    },
    // Quản đốc Tám — Nhà máy cơ khí: mũ bảo hiểm vàng, gile vàng, bảng kẹp.
    factory: {
        skin: 'dark', hair: 'short', hairColor: 'black',
        face: face('narrow', 'flat', 'calm', false),
        hat: 'helmet', hatColor: 'yellow', glasses: false,
        top: top('vest', 'yellow'), bottom: bottom('pants', 'dark'),
        shoes: 'boots', bag: 'none', bagColor: 'brown', prop: 'clipboard', design: null,
    },
    // Bạn trực quầy — Khu giải trí: tóc dựng đỏ, mũ len tím, áo sọc tím, ba lô tím.
    arcade: {
        skin: 'light', hair: 'spiky', hairColor: 'red',
        face: face('big', 'thin', 'open', true),
        hat: 'beanie', hatColor: 'purple', glasses: false,
        top: top('striped', 'purple'), bottom: bottom('shorts', 'pink'),
        shoes: 'sneakers', bag: 'backpack', bagColor: 'purple', prop: 'none', design: null,
    },
    // Quầy ẩm thực — Khu ẩm thực: khăn cam, áo cam + tạp dề trắng, bát phở.
    foodcourt: {
        skin: 'medium', hair: 'bob', hairColor: 'black',
        face: face('small', 'thin', 'open', true),
        hat: 'headscarf', hatColor: 'orange', glasses: false,
        top: top('tee', 'orange', 'white'), bottom: bottom('pants', 'dark'),
        shoes: 'sandals', bag: 'none', bagColor: 'brown', prop: 'pho_bowl', design: null,
    },
    // Cô bán hoa — Quầy hoa Công viên: tóc dài nâu, mũ rơm, áo hồng, váy xanh, giỏ hoa.
    florist: {
        skin: 'light', hair: 'long', hairColor: 'brown',
        face: face('small', 'raised', 'smile', true),
        hat: 'straw', hatColor: 'blue', glasses: false,
        top: top('tee', 'pink'), bottom: bottom('skirt', 'green'),
        shoes: 'sandals', bag: 'basket', bagColor: 'pink', prop: 'none', design: null,
    },
    // Bác bảo vệ — Ban quản lý: mũ navy, áo khoác navy, đồng phục bảo vệ.
    quanly: {
        skin: 'tan', hair: 'short', hairColor: 'grey',
        face: face('narrow', 'grey', 'calm', false, true),
        hat: 'cap', hatColor: 'navy', glasses: false,
        top: top('jacket', 'navy', null, 'long'), bottom: bottom('pants', 'navy'),
        shoes: 'boots', bag: 'none', bagColor: 'brown', prop: 'none', design: null,
    },
    // Cô bán trà đá — generic fallback (any future trà-đá stall): khăn teal, áo teal + tạp dề.
    tradac2: {
        skin: 'light', hair: 'bob', hairColor: 'black',
        face: face('normal', 'thin', 'smile', true),
        hat: 'headscarf', hatColor: 'teal', glasses: false,
        top: top('tee', 'teal', 'white'), bottom: bottom('pants', 'grey'),
        shoes: 'sandals', bag: 'none', bagColor: 'brown', prop: 'cup', design: null,
    },
    // Cô bán trà đá — the 6 live stalls (same role, a different vendor each).
    tradac2_Z02: {
        skin: 'medium', hair: 'ponytail', hairColor: 'black',
        face: face('small', 'thin', 'calm', true),
        hat: 'headscarf', hatColor: 'teal', glasses: false,
        top: top('tee', 'teal', 'white'), bottom: bottom('pants', 'blue'),
        shoes: 'sandals', bag: 'none', bagColor: 'brown', prop: 'cup', design: null,
    },
    tradac2_Z10: {
        skin: 'medium', hair: 'long', hairColor: 'black',
        face: face('half', 'thin', 'open', true),
        hat: 'headscarf', hatColor: 'green', glasses: false,
        top: top('tee', 'green', 'white'), bottom: bottom('pants', 'dark'),
        shoes: 'sandals', bag: 'none', bagColor: 'brown', prop: 'cup', design: null,
    },
    tradac2_Z20: {
        skin: 'tan', hair: 'ponytail', hairColor: 'brown',
        face: face('small', 'raised', 'open', true),
        hat: 'headscarf', hatColor: 'yellow', glasses: false,
        top: top('tee', 'yellow', 'white'), bottom: bottom('pants', 'blue'),
        shoes: 'sandals', bag: 'none', bagColor: 'brown', prop: 'cup', design: null,
    },
    tradac2_Z21: {
        skin: 'light', hair: 'bun', hairColor: 'brown',
        face: face('big', 'thin', 'calm', true),
        hat: 'headscarf', hatColor: 'pink', glasses: false,
        top: top('tee', 'pink', 'white'), bottom: bottom('pants', 'grey'),
        shoes: 'sandals', bag: 'none', bagColor: 'brown', prop: 'cup', design: null,
    },
    tradac2_Z22: {
        skin: 'medium', hair: 'bob', hairColor: 'brown',
        face: face('normal', 'flat', 'open', true),
        hat: 'headscarf', hatColor: 'purple', glasses: false,
        top: top('tee', 'purple', 'white'), bottom: bottom('pants', 'brown'),
        shoes: 'sandals', bag: 'none', bagColor: 'brown', prop: 'cup', design: null,
    },
    tradac2_Z32: {
        skin: 'dark', hair: 'short', hairColor: 'black',
        face: face('half', 'flat', 'calm', false),
        hat: 'headscarf', hatColor: 'red', glasses: false,
        top: top('tee', 'red', 'white'), bottom: bottom('pants', 'dark'),
        shoes: 'sandals', bag: 'none', bagColor: 'brown', prop: 'cup', design: null,
    },
};
// ── Deterministic appearances for the generic crowd ─────────────────────────
// The 46 peds (p0..p45) get no hand design — pedAppearance(id) draws every
// slot from mulberry(strHash(id)), so the same ped id always renders the
// same character (stable across sessions, never re-drawn per snapshot),
// while two peds almost never collide. Role-reserved slots are excluded:
// no police hat, no robe (monk), no bald (NPC-only) — a ped must never
// read as a policeman, a monk or Sư thầy. No UGC design (null).
const PED_HAIR = [
    'short', 'bob', 'bun', 'spiky', 'long', 'ponytail', 'topknot', 'curly', 'sidepart',
];
const PED_HATS = ['nonla', 'straw', 'cap', 'beanie', 'beret', 'headscarf', 'helmet'];
const PED_TOP_STYLES = ['tee', 'baba', 'striped', 'jacket', 'blazer', 'vest', 'coat'];
const PED_PROPS = [
    'book', 'rod', 'cup', 'box', 'basket_bread', 'basket_veg', 'seed_bag', 'brush', 'wrench', 'shawl',
];
const PED_BAGS = ['backpack', 'handbag', 'basket', 'shoulder'];
function pedAppearance(id) {
    const rg = (0, constants_js_1.mulberry)((0, constants_js_1.strHash)(id));
    const pick = (arr) => arr[Math.floor(rg() * arr.length)];
    const topStyle = pick(PED_TOP_STYLES);
    return {
        skin: pick(exports.SKIN_TONES),
        hair: pick(PED_HAIR),
        hairColor: pick(exports.HAIR_COLORS),
        face: {
            eyes: pick(exports.FACE_EYES),
            brows: pick(exports.FACE_BROWS),
            mouth: pick(exports.FACE_MOUTHS),
            blush: rg() < 0.5,
            wrinkle: rg() < 0.25,
        },
        hat: rg() < 0.55 ? 'none' : pick(PED_HATS),
        hatColor: pick(exports.TOP_COLORS),
        glasses: rg() < 0.15,
        top: {
            style: topStyle,
            color: pick(exports.TOP_COLORS),
            apron: (topStyle === 'tee' || topStyle === 'baba') && rg() < 0.25 ? pick(exports.TOP_COLORS) : null,
            sleeves: rg() < 0.5 ? 'short' : 'long',
        },
        bottom: { style: pick(exports.BOTTOM_STYLES), color: pick(exports.PANT_COLORS) },
        shoes: pick(exports.SHOE_TYPES),
        bag: rg() < 0.6 ? 'none' : pick(PED_BAGS),
        bagColor: pick(exports.TOP_COLORS),
        prop: rg() < 0.6 ? 'none' : pick(PED_PROPS),
        design: null,
    };
}
/** Bot id → designed look, or a deterministic ped-style draw for harness
 *  stand-ins (setNearbyBots 'nb0'…) that have no designed entry. */
function botAppearance(id) {
    return exports.BOT_APPEARANCES[id] ?? pedAppearance(id);
}
/** Vendor shop key → designed look, or a deterministic fallback. */
function vendorAppearance(shop) {
    return exports.VENDOR_APPEARANCES[shop] ?? pedAppearance(shop);
}
/** Police id → designed officer; an unknown id still gets the navy
 *  uniform + police hat (face/hair drawn deterministically from the id). */
function policeAppearance(id) {
    if (exports.POLICE_APPEARANCES[id])
        return exports.POLICE_APPEARANCES[id];
    const ped = pedAppearance(id);
    return {
        ...ped,
        hat: 'police',
        hatColor: 'navy',
        top: { style: 'blazer', color: 'navy', apron: null, sleeves: 'long' },
        bottom: { style: 'pants', color: 'navy' },
        shoes: 'boots',
        prop: 'none',
    };
}
/** Staff POI key → designed look. Exact POI key first (tradac2_Z02…),
 *  then the base POI type (tradac2 → the generic trà-đá vendor, so a
 *  future stall still reads as a trà-đá vendor), then a deterministic
 *  draw from the key — never null, so every staff member renders. */
function staffAppearance(poiKey) {
    if (exports.STAFF_APPEARANCES[poiKey])
        return exports.STAFF_APPEARANCES[poiKey];
    const base = poiKey.split('_')[0];
    if (exports.STAFF_APPEARANCES[base])
        return exports.STAFF_APPEARANCES[base];
    return pedAppearance(poiKey);
}
/** Every hand-designed appearance in this file (16 characters + the bot /
 *  vendor / police / thief / staff designs above) — the uniqueness test
 *  walks this one list. */
exports.ALL_DESIGNED_APPEARANCES = {
    ...exports.CHARACTER_APPEARANCES,
    ...Object.fromEntries(Object.entries(exports.BOT_APPEARANCES).map(([k, v]) => ['bot:' + k, v])),
    ...Object.fromEntries(Object.entries(exports.VENDOR_APPEARANCES).map(([k, v]) => ['vendor:' + k, v])),
    ...Object.fromEntries(Object.entries(exports.POLICE_APPEARANCES).map(([k, v]) => ['police:' + k, v])),
    thief: exports.THIEF_APPEARANCE,
    ...Object.fromEntries(Object.entries(exports.STAFF_APPEARANCES).map(([k, v]) => ['staff:' + k, v])),
};
exports.FACE_PRESETS = [
    { id: 'mac-dinh', label: 'Mặc định', face: { eyes: 'normal', brows: 'flat', mouth: 'smile', blush: true, wrinkle: false } },
    { id: 'vui-ve', label: 'Vui vẻ', face: { eyes: 'big', brows: 'raised', mouth: 'open', blush: true, wrinkle: false } },
    { id: 'hien', label: 'Hiền lành', face: { eyes: 'small', brows: 'flat', mouth: 'smile', blush: true, wrinkle: false } },
    { id: 'nghiem', label: 'Nghiêm nghị', face: { eyes: 'narrow', brows: 'angled', mouth: 'straight', blush: false, wrinkle: false } },
    { id: 'thu-thai', label: 'Thư thái', face: { eyes: 'closed', brows: 'flat', mouth: 'calm', blush: false, wrinkle: false } },
];
/** Preset id whose face exactly matches `face` (null = a non-preset
 *  face, e.g. a designed NPC's — the creation screen then highlights no
 *  preset and leaves the face alone unless the player picks one). */
function facePresetId(face) {
    const p = exports.FACE_PRESETS.find((x) => x.face.eyes === face.eyes && x.face.brows === face.brows &&
        x.face.mouth === face.mouth && x.face.blush === face.blush &&
        x.face.wrinkle === face.wrinkle);
    return p ? p.id : null;
}
/** Plain tops only — jacket / blazer / vest / coat / robe are shop items. */
exports.BASIC_TOP_STYLES = ['tee', 'baba', 'striped'];
/** A small plain palette — the other 5 top colours are shop items. */
exports.BASIC_TOP_COLORS = [
    'white', 'blue', 'green', 'red', 'yellow', 'pink', 'teal', 'orange',
];
/** A small plain palette — navy / dark are shop-only here. */
exports.BASIC_BOTTOM_COLORS = [
    'blue', 'black', 'brown', 'grey', 'green', 'pink',
];
/** Basic shoes only — heels are a shop item. */
exports.BASIC_SHOES = ['sneakers', 'sandals', 'boots'];
/**
 * Apply a basic-creation patch to an Appearance. Pure: returns a new
 * Appearance, validates every field against the BASIC sets above and
 * ignores anything invalid (including 'bald' hair, 'heels', fancy top
 * styles and unknown face presets). Shop slots — hat, hatColor,
 * glasses, bag, bagColor, prop, design — are copied through untouched,
 * as is the top's apron when a basic top is NOT chosen (choosing a
 * basic top clears the apron: aprons come with shop/vendor tops).
 */
function applyBasicAppearance(base, patch) {
    const ap = normalizeAppearance(base);
    const out = {
        ...ap,
        face: { ...ap.face },
        top: { ...ap.top },
        bottom: { ...ap.bottom },
    };
    const p = (patch && typeof patch === 'object' ? patch : {});
    if (typeof p.skin === 'string' && exports.SKIN_TONES.includes(p.skin)) {
        out.skin = p.skin;
    }
    if (typeof p.hair === 'string' && exports.PLAYER_HAIR_STYLES.includes(p.hair)) {
        out.hair = p.hair;
    }
    if (typeof p.hairColor === 'string' && exports.HAIR_COLORS.includes(p.hairColor)) {
        out.hairColor = p.hairColor;
    }
    if (typeof p.facePreset === 'string') {
        const preset = exports.FACE_PRESETS.find((x) => x.id === p.facePreset);
        if (preset)
            out.face = { ...preset.face };
    }
    const topStyle = typeof p.topStyle === 'string' && exports.BASIC_TOP_STYLES.includes(p.topStyle)
        ? p.topStyle : null;
    const topColor = typeof p.topColor === 'string' && exports.BASIC_TOP_COLORS.includes(p.topColor)
        ? p.topColor : null;
    if (topStyle || topColor) {
        out.top = {
            style: topStyle ?? out.top.style,
            color: topColor ?? out.top.color,
            apron: null,
            sleeves: 'short',
        };
    }
    if (typeof p.bottomStyle === 'string' && exports.BOTTOM_STYLES.includes(p.bottomStyle)) {
        out.bottom = { ...out.bottom, style: p.bottomStyle };
    }
    if (typeof p.bottomColor === 'string' && exports.BASIC_BOTTOM_COLORS.includes(p.bottomColor)) {
        out.bottom = { ...out.bottom, color: p.bottomColor };
    }
    if (typeof p.shoes === 'string' && exports.BASIC_SHOES.includes(p.shoes)) {
        out.shoes = p.shoes;
    }
    return out;
}
//# sourceMappingURL=appearance.js.map