/** Clamp value between min and max */
export declare const clamp: (v: number, a: number, b: number) => number;
/** Uniform random in [0,1) */
export declare const rnd: () => number;
/** Uniform random integer in [a,b] inclusive */
export declare const ri: (a: number, b: number) => number;
/** Pick random element from array */
export declare const pick: <T>(arr: T[]) => T;
/** Linear interpolation */
export declare const lerp: (a: number, b: number, t: number) => number;
/** Mulberry32 deterministic PRNG for seeded systems */
export declare function mulberry(seed: number): () => number;
/** FNV-1a 32-bit hash for content IDs / deterministic IDs */
export declare function strHash(s: string): number;
export declare const LOTTO_PRICE = 10000;
export declare const LOTTO_WIN_MULT = 5;
export declare const LOTTO_DRAW_HOUR = 19;
export declare const LOTTO_COUNT = 10;
export declare const DIRECT_SELL_PCT = 0.7;
export declare const PET_HUNGER_FOLLOW = 25;
export declare const PET_HUNGER_HOME = 12.5;
export declare const PET_AFF_LOSS_STARVING = 5;
export declare const PET_FIND_MIN = 500;
export declare const PET_FIND_MAX = 2000;
export declare const PET_FIND_MINS = 30;
export declare const FAINT_FEE = 50000;
export declare const EFF_FLOOR = 0.55;
export declare const DATE_PRICE = 30000;
export declare const SHOWER_PRICE = 2000;
export declare const HAG_SELL_MIN = 1.05;
export declare const HAG_SELL_MAX = 1.15;
export declare const HAG_BUY_MIN = 0.78;
export declare const HAG_BUY_SPAN = 0.14;
export declare const VEHICLE_RESALE_CAP = 0.45;
export declare const WEALTH_TAX: {
    enabled: boolean;
    rate: number;
    threshold: number;
};
/** Format number as VND string */
export declare const fm: (n: number) => string;
/** Unique ID generator */
export declare const uid: (prefix?: string) => string;
export interface GameConfig {
    startCash: number;
    taxRate: number;
    interestRate: number;
    interestCap: number;
    dayMinutes: number;
    jailMinutes: number;
    bailPerMin: number;
    fineBase: number;
    crimeCdMin: number;
    petSpeed: number;
    rentPerDay: number;
    listingFee: number;
    ugcFee: number;
    ugcRefundPct: number;
    botBudgetPerDay: number;
    walkSpeed: number;
    pauseOnMenu: boolean;
}
export declare const CFG_DEFAULT: GameConfig;
/** Mutable config (server can adjust at runtime) */
export declare const CFG: GameConfig;
export declare const BALAN_RENT_PER_DAY = 10000;
/** Bà Lan free days — the first 4 game days are rent-free (home.freeUntil
 *  = BALAN_FREE_DAYS in newState/normalize; the daily rent skips days
 *  d <= freeUntil). Bà Lan's greeting quotes this constant, so a future
 *  change cannot leave the dialog stale (the 2026-12-05 bug: the dialog
 *  still said "3 ngày / 30.000 ₫" after the rent was cut to 10.000 ₫
 *  with 4 free days). */
export declare const BALAN_FREE_DAYS = 4;
/** Minutes of game time per real second */
export declare const MPM: () => number;
/** Save format version (HTML ver 9, after the 2026-12-01 quest reorder). */
export declare const SAVE_VERSION = 9;
/**
 * Hard stat-0 block messages (HTML L708, verbatim). P2: the production
 * actions (shift/fish/craft/cook/gym/farm) refuse with these when the
 * named stat is exactly 0 — see the stats0 fix log.
 */
export declare const STAT0_MSG: Record<string, string>;
