import type { Sim } from './simulation.js';
import type { Appearance } from './appearance.js';
export declare const THEME_KEY = "vh_theme";
export type ThemeName = 'pixel' | 'watercolor';
export declare const THEMES: ThemeName[];
export declare const DPR_CAP = 2;
export declare const MOVE_SEND_HZ = 10;
export declare const WORLD_SNAPSHOT_HZ = 2;
export declare const PREDICT_SNAP_TILES = 0.75;
export type ArgType = 'string' | 'number' | 'boolean' | 'number[]' | 'string[]' | 'any';
export interface ArgDef {
    k: string;
    t: ArgType;
    req?: boolean;
}
export interface ActionDef {
    method: string;
    args: ArgDef[];
    fixed?: Record<string, unknown>;
}
export declare const ACTION_DEFS: Record<string, ActionDef>;
export interface QueryDef {
    handler: string;
    args: ArgDef[];
}
export declare const QUERY_DEFS: Record<string, QueryDef>;
export declare const FIGHT_WIN_CHANCE = 0.5;
/** Server-side roll for a fight outcome. `rng` is injectable so the
 *  harness can drive the distribution deterministically. */
export declare function rollFightWin(rng?: () => number): boolean;
/** MP4: validate a client-supplied shift result BEFORE it reaches
 *  the Sim. `res` must be a plain object whose only keys are the
 *  three counters the minigames produce, each a finite number ≥ 0.
 *  The Sim still clamps each counter to the session's max (and the
 *  session check still refuses unknown/expired ids) — this check
 *  only rejects malformed shapes (strings, arrays, negatives,
 *  NaN/Infinity, unknown keys) that the Sim would otherwise coerce
 *  silently. Returns the cleaned counters (floored, as the Sim
 *  floors them anyway). */
export declare function validateShiftRes(res: unknown): {
    ok: true;
    res: {
        served?: number;
        tips?: number;
        correct?: number;
    };
} | {
    ok: false;
    msg: string;
};
export declare const ANY_ARG_VALIDATION: Record<string, string>;
export declare const MOD_ONLY_ACTIONS: ReadonlySet<string>;
export declare const DEEP_NIGHT_CLOSED_ACTIONS: ReadonlySet<string>;
/** Server action closed during 00:00–02:00 game time? */
export declare function isDeepNightClosedAction(name: string, hour: number): boolean;
export declare const TRADE_ACTIONS: ReadonlySet<string>;
export declare const FRIEND_ACTIONS: ReadonlySet<string>;
export declare const HALL_ACTIONS: ReadonlySet<string>;
/** Resolve a client-supplied bot reference to a server-side bot object.
 *  Accepts a bot id string or `{ id }`. The returned bot carries the
 *  SERVER-side daily inventory (Sim.tradeInv) — any client-supplied `inv`
 *  is discarded, so a tampered client cannot offer itself infinite goods. */
export declare function resolveTradeBot(sim: Sim, botArg: unknown): {
    ok: true;
    bot: {
        id: string;
        name: string;
        inv: Record<string, number>;
    };
} | {
    ok: false;
    msg: string;
};
/** Resolve a client-supplied bot reference for reportPlayer — the Sim only
 *  needs { id, name }; the name comes from the server roster, never from
 *  the client (a tampered client could otherwise file a report under a
 *  spoofed bot name). */
export declare function resolveReportBot(botArg: unknown): {
    ok: true;
    bot: {
        id: string;
        name: string;
    };
} | {
    ok: false;
    msg: string;
};
/** Validate one side of a tradeCommit ({ cash?, items? }) before it reaches
 *  the Sim: cash must be a finite number ≥ 0; every item id must exist in
 *  ITEMS and every qty must be a finite number ≥ 0. (Unknown ids used to
 *  throw TypeError inside botValue / ITEMS[k].n lookups.) */
export declare function checkTradeSide(side: unknown): {
    ok: true;
} | {
    ok: false;
    msg: string;
};
export declare function checkArgType(t: ArgType, v: unknown): boolean;
export declare function cleanArgs(def: ActionDef | QueryDef, payload: Record<string, unknown>): {
    ok: true;
    args: unknown[];
} | {
    ok: false;
    msg: string;
};
export interface WorldEnt {
    id: string;
    kind: 'bot' | 'npc' | 'vendor' | 'police' | 'pet' | 'thief' | 'staff' | 'ped' | 'traffic';
    x: number;
    y: number;
    fd?: number;
    fl?: boolean;
    moving?: boolean;
    anim?: number;
    label?: string;
    cart?: string;
    /** B2 (G-2.1): speech-bubble line (HTML bubble(), say/sayT) — present
     *  only while sayT > 0; the client draws the bubble above the label.
     *  Bots/vendors/police/peds/thief carry it (the sim sets say/sayT);
     *  NPCs and pets never bubble in the HTML, so they carry neither. */
    say?: string;
    sayT?: number;
    look?: {
        skin?: string;
        hair?: string;
        top?: string;
        bottom?: string;
    };
    /** Chibi (2026-12-08): the full skeleton + skin Appearance. Every
     *  human entity carries one now (quest NPCs + POI shopkeepers wear
     *  their designed looks; bots / vendors / police / thief wear theirs;
     *  peds wear a deterministic per-id draw). The client draws it when
     *  present and falls back to appearanceFromLook (look) otherwise. */
    appearance?: Appearance;
    flee?: boolean;
    /** Phase 12: moving-traffic vehicle shape (kind 'traffic' only) — the
     *  renderer picks trafficTexture(kind, col, axis) from these, so cars
     *  and motorbikes keep their HTML kind/colour/axis instead of all
     *  drawing as one generic red moto. */
    vehKind?: 'car' | 'moto';
    vehCol?: string;
    vehAxis?: 'x' | 'y';
    /** Part B fix B3 (G-5.2): wild/owned pet shape (kind 'pet' only) —
     *  the HTML pet carries species + colour (spawnEntities L2617); the
     *  renderer picks petTexture(species, col) from these instead of
     *  drawing every pet as the same orange cat. */
    species?: 'dog' | 'cat';
    petCol?: string;
}
export interface WorldSnapshot {
    bots: WorldEnt[];
    vendors: WorldEnt[];
    police: WorldEnt[];
    pets: WorldEnt[];
    thief: WorldEnt | null;
    npcs: WorldEnt[];
    /** Phase 7: the 46 generic pedestrians (kind 'ped'), distinct from the
     *  4 named NPCs (kind 'npc'). */
    peds: WorldEnt[];
    /** Phase 12: the moving traffic vehicles (kind 'traffic') — HTML
     *  spawnEntities (user file L2623-2624) spawns 40 (ids v0..v39); the
     *  sim moves and snapshots only the first WORLD.tcount of them (user
     *  file L2784-2786 + L3211: 16 normally, 40 in rush, ×0.8 in rain).
     *  Decorative only: the HTML has no traffic-accident system and
     *  neither does the FS. */
    traffic: WorldEnt[];
    /** Part B fix B3 (G-5.1): the shop staff (kind 'staff') — HTML
     *  spawnEntities L2604-2606 spawns one named attendant at every
     *  STAFF_TYPES POI door (34 in the FS: 39 POIs minus the 3 whose
     *  attendant is a named NPC minus gym/black, whose door-side tiles
     *  fail walkableTile — see simulation.ts resetWorld). They stand at
     *  the door (HTML WORLD.update only animates them) and carry the
     *  POIDEF `who` name + a seeded look, like peds. */
    staff: WorldEnt[];
    /** Part B fix B9 (G-4.19): the 6 parked mopeds (HTML WORLD.build
     *  L2498, Z30/Z34) — `avail` is false while the bike is on its
     *  post-attempt watch (Sim moped cdUntil vs playSec: 30 s after a
     *  failed lockpick, 300 s after a successful steal). The client taps
     *  only available bikes (HTML pickAt L3397 skips cd>0); the renderer
     *  still draws all six. */
    mopeds: {
        id: string;
        x: number;
        y: number;
        avail: boolean;
    }[];
    t: number;
}
