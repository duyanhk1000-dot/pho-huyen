"use strict";
// ============================================================================
// @hanoi-virtual/shared - Constants & Config
// Ported from virtual-hanoi-3034e973.html (CFG_DEFAULT, helpers)
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.STAT0_MSG = exports.SAVE_VERSION = exports.MPM = exports.BALAN_FREE_DAYS = exports.BALAN_RENT_PER_DAY = exports.CFG = exports.CFG_DEFAULT = exports.uid = exports.fm = exports.WEALTH_TAX = exports.VEHICLE_RESALE_CAP = exports.HAG_BUY_SPAN = exports.HAG_BUY_MIN = exports.HAG_SELL_MAX = exports.HAG_SELL_MIN = exports.SHOWER_PRICE = exports.DATE_PRICE = exports.EFF_FLOOR = exports.FAINT_FEE = exports.PET_FIND_MINS = exports.PET_FIND_MAX = exports.PET_FIND_MIN = exports.PET_AFF_LOSS_STARVING = exports.PET_HUNGER_HOME = exports.PET_HUNGER_FOLLOW = exports.DIRECT_SELL_PCT = exports.LOTTO_COUNT = exports.LOTTO_DRAW_HOUR = exports.LOTTO_WIN_MULT = exports.LOTTO_PRICE = exports.lerp = exports.pick = exports.ri = exports.rnd = exports.clamp = void 0;
exports.mulberry = mulberry;
exports.strHash = strHash;
/** Clamp value between min and max */
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
exports.clamp = clamp;
/** Uniform random in [0,1) */
const rnd = () => Math.random();
exports.rnd = rnd;
/** Uniform random integer in [a,b] inclusive */
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
exports.ri = ri;
/** Pick random element from array */
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
exports.pick = pick;
/** Linear interpolation */
const lerp = (a, b, t) => a + (b - a) * t;
exports.lerp = lerp;
/** Mulberry32 deterministic PRNG for seeded systems */
function mulberry(seed) {
    return function () {
        seed |= 0;
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
/** FNV-1a 32-bit hash for content IDs / deterministic IDs */
function strHash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}
// ── Xổ số (number-picking lottery, 2026-12-03 — replaces the old veso
// tiered lottery) ──────────────────────────────────────────────────────────
// Price per number, win multiplier per matching ticket, draw hour (game
// time), numbers drawn per day. EV is 0.5× stake by design (money sink);
// do NOT "fix" the payout.
exports.LOTTO_PRICE = 10000;
exports.LOTTO_WIN_MULT = 5;
exports.LOTTO_DRAW_HOUR = 19;
exports.LOTTO_COUNT = 10;
// ── Direct sale to Chú Đạt (protocol sellNPC fixed pct, HTML BUYER_PCT) ──
// Bán thẳng được 70% giá gốc, không tính giờ chợ (mặc cả mới tính marketMul).
exports.DIRECT_SELL_PCT = 0.7;
// ── Pet hunger/affection (HTML tickPets L1500) ─────────────────────────────
exports.PET_HUNGER_FOLLOW = 25; // hunger/hour while following
exports.PET_HUNGER_HOME = 12.5; // hunger/hour at home
exports.PET_AFF_LOSS_STARVING = 5; // affection/hour at hunger 0
exports.PET_FIND_MIN = 500; // cat find: min ₫ per find
exports.PET_FIND_MAX = 2000; // cat find: max ₫ per find
exports.PET_FIND_MINS = 30; // game-minutes between finds
// ── Faint fee (HTML: spend(fee,'medical','faint'), fee = min(50k, cash+bank))
exports.FAINT_FEE = 50000;
// ── Earning-efficiency floor (eff(): stats below 20 drag it down, min 55%)
exports.EFF_FLOOR = 0.55;
// ── Date price (HTML SRV.dateStart L2276: paid date, 30.000 ₫)
exports.DATE_PRICE = 30000;
// ── Shower water price (HTML: spend(2000,'utility','shower'))
exports.SHOWER_PRICE = 2000;
// ── Haggle limits (HTML SRV.hagStart L2184) ───────────────────────────────
exports.HAG_SELL_MIN = 1.05; // sell limit floor (× marketMul base)
exports.HAG_SELL_MAX = 1.15; // sell limit ceiling
exports.HAG_BUY_MIN = 0.78; // buy limit floor (× freshPrice base)
exports.HAG_BUY_SPAN = 0.14; // buy limit span (ceiling 0.92)
// ── Vehicle resale cap (buyPrice): the 7 flippable items (incl. all 3
// vehicles) never resell above 45% of ref, whatever rate the buyer offers.
// NOTE: the bike shop's buyback rate is 50%, but the cap wins — a xe máy
// resells for 10.125.000 ₫ (45%), NOT 11.250.000 ₫ (50%).
exports.VEHICLE_RESALE_CAP = 0.45;
// P-SINKS: wealth tax — 0.2%/day on (cash + bank) above 10M.
// ⚠️ VETO FLAG: approved only via the SRS recommendation, not an explicit yes.
// Removing the tax is one line (the wealthTaxDay() call in sinksDay()).
exports.WEALTH_TAX = { enabled: true, rate: 0.002, threshold: 10000000 };
/** Format number as VND string */
const fm = (n) => Math.round(n).toLocaleString('vi-VN') + ' ₫';
exports.fm = fm;
/** Unique ID generator */
const uid = (prefix = 'id') => prefix + '_' + Math.random().toString(36).slice(2, 9);
exports.uid = uid;
exports.CFG_DEFAULT = {
    startCash: 500000,
    taxRate: 0.05,
    interestRate: 0.008,
    interestCap: 5000000,
    dayMinutes: 24,
    jailMinutes: 20,
    bailPerMin: 2500,
    fineBase: 30000,
    crimeCdMin: 5,
    petSpeed: 0.9,
    rentPerDay: 30000,
    listingFee: 2000,
    ugcFee: 20000,
    ugcRefundPct: 0.5,
    botBudgetPerDay: 1000000,
    walkSpeed: 3.0,
    pauseOnMenu: true,
};
/** Mutable config (server can adjust at runtime) */
exports.CFG = { ...exports.CFG_DEFAULT };
// Bà Lan room rent — FIXED 10.000 ₫/day (user order 2026-12-04 21:40:
// "30k x30 ngày là 1 tháng game tận 9tr, giảm xuống chỉ 10k 1 ngày thôi").
// Deliberately separate from CFG.rentPerDay (30k), which stays as the base
// the apartment tier scales from (1.8x = 54k). TIERS[0] and the TIPS catalog
// both quote this one constant, so the tip never teaches a stale number.
exports.BALAN_RENT_PER_DAY = 10000;
/** Bà Lan free days — the first 4 game days are rent-free (home.freeUntil
 *  = BALAN_FREE_DAYS in newState/normalize; the daily rent skips days
 *  d <= freeUntil). Bà Lan's greeting quotes this constant, so a future
 *  change cannot leave the dialog stale (the 2026-12-05 bug: the dialog
 *  still said "3 ngày / 30.000 ₫" after the rent was cut to 10.000 ₫
 *  with 4 free days). */
exports.BALAN_FREE_DAYS = 4;
/** Minutes of game time per real second */
const MPM = () => 1440 / (exports.CFG.dayMinutes * 60);
exports.MPM = MPM;
/** Save format version (HTML ver 9, after the 2026-12-01 quest reorder). */
exports.SAVE_VERSION = 9;
/**
 * Hard stat-0 block messages (HTML L708, verbatim). P2: the production
 * actions (shift/fish/craft/cook/gym/farm) refuse with these when the
 * named stat is exactly 0 — see the stats0 fix log.
 */
exports.STAT0_MSG = {
    hunger: 'Đói quá, ăn gì đã rồi hãy làm.',
    thirst: 'Khát quá, uống gì đã rồi hãy chạy.',
    energy: 'Bạn kiệt sức rồi — ăn uống rồi về phòng trọ ngủ một giấc đi.',
    mood: 'Tâm trạng đang tệ quá — đi dạo hoặc ăn món ngon cho khuây khỏa đã.',
    hygiene: 'Người bạn bốc mùi quá — tắm rửa ở phòng trọ trước đã.',
};
//# sourceMappingURL=constants.js.map