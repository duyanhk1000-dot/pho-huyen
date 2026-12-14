import { type LookDef } from './clothes.js';
export interface ColorPalette {
    base: string;
    light: string;
    shadow: string;
    dark: string;
    hi: string;
    dark2: string;
}
export type SkinTone = 'light' | 'medium' | 'tan' | 'dark';
export declare const SKIN_TONES: SkinTone[];
export declare const SKIN_PALETTES: Record<SkinTone, ColorPalette>;
/** Old 6-entry SKINS index (clothes.ts) → the 4 tones, by nearest base
 *  colour: 0 light, 1–2 medium, 3 tan, 4–5 dark. */
export declare const SKIN_INDEX_TO_TONE: SkinTone[];
export type HairStyle = 'short' | 'bob' | 'bun' | 'spiky' | 'long' | 'ponytail' | 'topknot' | 'curly' | 'sidepart' | 'bald';
export declare const HAIR_STYLES: HairStyle[];
/** The 9 styles the creation screen offers (bald is NPC-only). */
export declare const PLAYER_HAIR_STYLES: HairStyle[];
/** Old 6-entry HAIR_NAMES index (clothes.ts) → style. */
export declare const HAIR_INDEX_TO_STYLE: HairStyle[];
export type HairColor = 'black' | 'brown' | 'blonde' | 'red' | 'grey';
export declare const HAIR_COLORS: HairColor[];
export declare const HAIR_PALETTES: Record<HairColor, ColorPalette>;
/** Old 6-entry HAIRC index (clothes.ts) → colour (index 5 is blue → black,
 *  the darkest fallback). */
export declare const HAIRC_INDEX_TO_COLOR: HairColor[];
export type FaceEyes = 'normal' | 'small' | 'big' | 'narrow' | 'closed' | 'half';
export type FaceBrows = 'flat' | 'raised' | 'angled' | 'thin' | 'grey';
export type FaceMouth = 'smile' | 'open' | 'straight' | 'small' | 'calm';
export interface FaceSpec {
    eyes: FaceEyes;
    brows: FaceBrows;
    mouth: FaceMouth;
    blush: boolean;
    wrinkle: boolean;
}
export declare const FACE_EYES: FaceEyes[];
export declare const FACE_BROWS: FaceBrows[];
export declare const FACE_MOUTHS: FaceMouth[];
export declare const DEFAULT_FACE: FaceSpec;
export type HatType = 'none' | 'nonla' | 'straw' | 'cap' | 'beanie' | 'beret' | 'police' | 'headscarf' | 'helmet';
export declare const HAT_TYPES: HatType[];
export type TopStyle = 'tee' | 'baba' | 'striped' | 'jacket' | 'blazer' | 'vest' | 'coat' | 'robe';
export declare const TOP_STYLES: TopStyle[];
export type TopColor = 'teal' | 'white' | 'orange' | 'green' | 'navy' | 'red' | 'purple' | 'pink' | 'yellow' | 'brown' | 'blue' | 'grey' | 'maroon';
export declare const TOP_COLORS: TopColor[];
export declare const TOP_PALETTES: Record<TopColor, ColorPalette>;
export interface TopSpec {
    style: TopStyle;
    color: TopColor;
    /** Apron overlay (vendors) — null/undefined = no apron. */
    apron?: TopColor | null;
    sleeves: 'short' | 'long';
}
export type BottomStyle = 'pants' | 'shorts' | 'skirt';
export declare const BOTTOM_STYLES: BottomStyle[];
export type PantColor = 'brown' | 'black' | 'blue' | 'grey' | 'green' | 'navy' | 'dark' | 'pink';
export declare const PANT_COLORS: PantColor[];
export declare const PANT_PALETTES: Record<PantColor, ColorPalette>;
export interface BottomSpec {
    style: BottomStyle;
    color: PantColor;
}
export type ShoeType = 'sandals' | 'sneakers' | 'boots' | 'heels';
export declare const SHOE_TYPES: ShoeType[];
/** Bag slot (NEW — for the shop agent): the bag is part of the look, not
 *  an inventory item. `bagColor` reuses the top-colour names. */
export type BagType = 'none' | 'backpack' | 'handbag' | 'basket' | 'shoulder';
export declare const BAG_TYPES: BagType[];
export type BagColor = TopColor;
/** Distinctive prop (role item, held/worn). 'none' = no prop. */
export type PropType = 'none' | 'book' | 'clipboard' | 'rod' | 'pho_bowl' | 'basket_bread' | 'basket_veg' | 'seed_bag' | 'stethoscope' | 'beads' | 'box' | 'wrench' | 'brush' | 'cup' | 'shawl';
export declare const PROP_TYPES: PropType[];
export declare const DESIGN_PALETTE: string[];
export interface Appearance {
    skin: SkinTone;
    hair: HairStyle;
    hairColor: HairColor;
    face: FaceSpec;
    hat: HatType;
    /** Colour for cap / beanie / beret / police / headscarf / helmet.
     *  Ignored for nonla / straw (fixed straw colours) and 'none'. */
    hatColor: TopColor;
    glasses: boolean;
    top: TopSpec;
    bottom: BottomSpec;
    shoes: ShoeType;
    bag: BagType;
    bagColor: BagColor;
    /** Distinctive role prop (rent book, fishing rod, …). */
    prop: PropType;
    /** Worn UGC design asset id (S.look.design) — null = plain shirt.
     *  The 16×16 GRID is not stored here; the client resolves the id to a
     *  grid from panelState.assets and passes it to the renderer. */
    design: string | null;
}
/** The plain look: the old default (white tee + jeans, skin index 0 =
 *  lightest tone, short black hair) — what every old save and every
 *  fallback renders. */
export declare const DEFAULT_APPEARANCE: Appearance;
/**
 * Validate + fill an Appearance. Accepts anything (old saves, wire data,
 * partial objects): unknown fields fall back to DEFAULT_APPEARANCE, so an
 * old save with no appearance at all normalises to the plain look.
 */
export declare function normalizeAppearance(input?: unknown): Appearance;
/**
 * Parse an Appearance from a JSON string (presence lookAppearance).
 * Returns null when the text is missing or not valid JSON — the caller
 * falls back to appearanceFromLook / the default.
 */
export declare function appearanceFromJson(text: string | null | undefined): Appearance | null;
/** Deterministic hair-colour draw for wire looks (no hairC field): the
 *  same FNV-1a hash over the same 4-field wire JSON resolveLook used, so
 *  every entity keeps the hair colour it already had. The hash input is
 *  normalised to {skin, hair, top, bottom} (string fields, that key
 *  order) — the preview and the world hash the same string now (the old
 *  code hashed whatever key order the caller built, so the wardrobe
 *  preview could disagree with the world). */
export declare function hashHairColor(look: {
    skin?: string | number;
    hair?: string | number;
    top?: string;
    bottom?: string;
} | undefined): HairColor;
/**
 * Bridge from the old LookDef / wire look to an Appearance. Used for the
 * player (whose save still carries a LookDef), bots, peds, vendors without
 * a designed appearance, police and the thief — everything that only has
 * a {skin, hair, top, bottom} look keeps its old visual identity, now
 * drawn by the chibi renderer.
 */
export declare function appearanceFromLook(look?: {
    skin?: string | number;
    hair?: string | number;
    hairC?: string | number;
    top?: string;
    bottom?: string;
    acc?: string;
    bag?: string | null;
    shoes?: string | null;
    design?: string | null;
} | null): Appearance;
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
export declare function appearanceWithCloth(appearance: Appearance, slot: string, id: string): Appearance;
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
export declare function syncClothingAppearance(appearance: Appearance, look: LookDef): Appearance;
export type CharacterId = 'ba-lan' | 'anh-hung' | 'bac-tu' | 'chu-sau' | 'quan-giao' | 'nguoi-choi' | 'ba-hoa' | 'ba-tam' | 'chi-nu' | 'chi-linh' | 'bac-si-hong' | 'su-thay' | 'be-na' | 'anh-kien' | 'chi-shipper' | 'anh-tho';
export declare const CHARACTER_IDS: CharacterId[];
export declare const CHARACTER_APPEARANCES: Record<CharacterId, Appearance>;
/** Quest-NPC id (NPCDEF) → designed character. */
export declare const NPC_CHARACTER: Record<string, CharacterId>;
/** POI key (STAFF_TYPES) → designed shopkeeper, for the door staff. */
export declare const STAFF_CHARACTER_BY_POI: Record<string, CharacterId>;
export declare const BOT_APPEARANCES: Record<string, Appearance>;
export declare const VENDOR_APPEARANCES: Record<string, Appearance>;
export declare const POLICE_APPEARANCES: Record<string, Appearance>;
export declare const THIEF_APPEARANCE: Appearance;
export declare const STAFF_APPEARANCES: Record<string, Appearance>;
export declare function pedAppearance(id: string): Appearance;
/** Bot id → designed look, or a deterministic ped-style draw for harness
 *  stand-ins (setNearbyBots 'nb0'…) that have no designed entry. */
export declare function botAppearance(id: string): Appearance;
/** Vendor shop key → designed look, or a deterministic fallback. */
export declare function vendorAppearance(shop: string): Appearance;
/** Police id → designed officer; an unknown id still gets the navy
 *  uniform + police hat (face/hair drawn deterministically from the id). */
export declare function policeAppearance(id: string): Appearance;
/** Staff POI key → designed look. Exact POI key first (tradac2_Z02…),
 *  then the base POI type (tradac2 → the generic trà-đá vendor, so a
 *  future stall still reads as a trà-đá vendor), then a deterministic
 *  draw from the key — never null, so every staff member renders. */
export declare function staffAppearance(poiKey: string): Appearance;
/** Every hand-designed appearance in this file (16 characters + the bot /
 *  vendor / police / thief / staff designs above) — the uniqueness test
 *  walks this one list. */
export declare const ALL_DESIGNED_APPEARANCES: Record<string, Appearance>;
/** The 5 face presets the creation screen offers — NOT the full
 *  6×5×5 face space. Each preset is one distinct FaceSpec. */
export interface FacePreset {
    id: string;
    label: string;
    face: FaceSpec;
}
export declare const FACE_PRESETS: FacePreset[];
/** Preset id whose face exactly matches `face` (null = a non-preset
 *  face, e.g. a designed NPC's — the creation screen then highlights no
 *  preset and leaves the face alone unless the player picks one). */
export declare function facePresetId(face: FaceSpec): string | null;
/** Plain tops only — jacket / blazer / vest / coat / robe are shop items. */
export declare const BASIC_TOP_STYLES: TopStyle[];
/** A small plain palette — the other 5 top colours are shop items. */
export declare const BASIC_TOP_COLORS: TopColor[];
/** A small plain palette — navy / dark are shop-only here. */
export declare const BASIC_BOTTOM_COLORS: PantColor[];
/** Basic shoes only — heels are a shop item. */
export declare const BASIC_SHOES: ShoeType[];
/** The patch the creation screen sends (Sim.setBasicAppearance). Only
 *  basic fields exist — there is deliberately no key for hat, glasses,
 *  bag, prop or design, so no client can smuggle a shop item through
 *  the creation action. */
export interface BasicAppearancePatch {
    skin?: SkinTone;
    hair?: HairStyle;
    hairColor?: HairColor;
    /** Face preset id (FACE_PRESETS) — a full FaceSpec is never accepted. */
    facePreset?: string;
    topStyle?: TopStyle;
    topColor?: TopColor;
    bottomStyle?: BottomStyle;
    bottomColor?: PantColor;
    shoes?: ShoeType;
}
/**
 * Apply a basic-creation patch to an Appearance. Pure: returns a new
 * Appearance, validates every field against the BASIC sets above and
 * ignores anything invalid (including 'bald' hair, 'heels', fancy top
 * styles and unknown face presets). Shop slots — hat, hatColor,
 * glasses, bag, bagColor, prop, design — are copied through untouched,
 * as is the top's apron when a basic top is NOT chosen (choosing a
 * basic top clears the apron: aprons come with shop/vendor tops).
 */
export declare function applyBasicAppearance(base: Appearance, patch: unknown): Appearance;
