"use strict";
// ============================================================================
// @hanoi-virtual/shared - Game State Types & Authoritative Simulation (SRV)
// Ported from virtual-hanoi-3034e973.html (SRV object, lines 620-1860+)
//
// P1: the sim is a class — one Sim instance per player/room. The P0
// module-level `S` is gone (it made every joined client share one wallet).
// Every method aliases `const S = this.s` and the body reads S exactly like
// the HTML reads its module-level S, so ported logic stays line-identical.
// Game rules live here with NO engine import (no pixi.js, no @colyseus/*,
// no DOM) — testable with `node --test`.
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.Sim = exports.MoveAnomalyTracker = exports.MOVE_FLAG_THRESHOLD = exports.MOVE_FLAG_WINDOW_MS = exports.MOVE_VIOLATIONS_TO_KICK = exports.MOVE_VIOLATION_WINDOW_MS = exports.MOVE_MAX_TAP_DIST = exports.MOVE_SPEED_TOLERANCE = exports.QDEF = exports.TIERS = exports.NPC_LOOKS = exports.VENDOR_LOOKS = exports.TRAFFIC_COLORS = exports.TRAFFIC_COUNT = exports.DEEP_NIGHT_PED_COUNT = exports.LATE_NIGHT_PED_COUNT = exports.LATE_NIGHT_END_HOUR = exports.LATE_NIGHT_START_HOUR = exports.PED_COUNT = exports.BOT_EAT_PRICE = exports.BUFF_LABEL = exports.ECON_LABEL = exports.no = exports.ok = exports.JAIL_CELL = exports.JAIL_RELEASE_SPOT = exports.JAIL_SPOT = exports.STAT_KEYS = void 0;
exports.scoreBotGoals = scoreBotGoals;
exports.pickBotGoal = pickBotGoal;
exports.isLateNightHour = isLateNightHour;
exports.activePedCount = activePedCount;
exports.seededLook = seededLook;
exports.lookWire = lookWire;
exports.moveStep = moveStep;
exports.maxMoveStep = maxMoveStep;
exports.checkMoveStep = checkMoveStep;
exports.clampTapTarget = clampTapTarget;
const constants_js_1 = require("./constants.js");
const items_js_1 = require("./items.js");
const clothes_js_1 = require("./clothes.js");
const recipes_js_1 = require("./recipes.js");
const jobs_js_1 = require("./jobs.js");
const world_js_1 = require("./world.js");
const ambient_js_1 = require("./ambient.js");
const tips_js_1 = require("./tips.js");
const clothes_js_2 = require("./clothes.js");
const appearance_js_1 = require("./appearance.js");
const save_js_1 = require("./save.js");
const woodcut_js_1 = require("./woodcut.js");
const mining_js_1 = require("./mining.js");
const pathfind_js_1 = require("./pathfind.js");
exports.STAT_KEYS = ['hunger', 'thirst', 'energy', 'health', 'mood', 'hygiene', 'stamina'];
// Jail cell geometry (HTML WORLD.jailSpot / releaseSpot, Z24 origin (64,24)):
// jail yard local tiles lx 10..15, ly 3..9, edges are 'bars' props. The FS
// has no bars collision — the cell IS the movePlayer clamp rect below.
exports.JAIL_SPOT = { x: 76.5, y: 30.5 };
exports.JAIL_RELEASE_SPOT = { x: 69.5, y: 31.5 };
exports.JAIL_CELL = { x0: 75, x1: 79, y0: 28, y1: 33 };
const ok = (msg = '', extra) => Object.assign({ ok: true, msg }, extra || {});
exports.ok = ok;
const no = (msg) => ({ ok: false, msg });
exports.no = no;
// ═══════════════════════════════════════════════════════════════════════════
// Module data (verbatim from the HTML)
// ═══════════════════════════════════════════════════════════════════════════
// P-CHAINS2: Vietnamese labels for the economy table (HTML L788).
exports.ECON_LABEL = {
    biz_sale: 'Bán ở quán', market_sale: 'Bán trên sàn', bounty: 'Thưởng bắt trộm',
    interest: 'Lãi ngân hàng', quest: 'Nhiệm vụ', daily: 'Nhiệm vụ ngày',
    pet_find: 'Mèo nhặt tiền', pickpocket: 'Móc túi', crime_pet: 'Bán thú trộm',
    crime_vehicle: 'Bán xe trộm', crime_loot: 'Trộm cắp', sublease: 'Cho thuê lại',
    swap_sale: 'Đổi đồ', contest_prize: 'Thi thiết kế', trade_in: 'Bán lại đồ',
    start_cash: 'Vốn ban đầu', sell: 'Bán đồ', biz_lease: 'Thuê quán',
    wholesale: 'Nhập hàng quán', rent: 'Thuê nhà', utility: 'Điện nước',
    shower: 'Tắm', medical: 'Khám bệnh', clinic: 'Khám bệnh', fine: 'Tiền phạt',
    bail: 'Bảo lãnh', arrest: 'Bị bắt', faint: 'Ngất xỉu', moving: 'Chuyển nhà',
    entertain: 'Giải trí', date: 'Hẹn hò', shop_buy: 'Mua đồ', npc_buy: 'Mua đồ NPC',
    market_buy: 'Mua trên sàn', listing_fee: 'Phí đăng sàn', tax: 'Thuế',
    wage_paid: 'Lương nhân viên', burglary: 'Bị trộm', fight_loss: 'Đánh nhau thua',
    jail: 'Ở tù', surrender: 'Đầu thú', pawn_loan: 'Cầm đồ', pawn_redeem: 'Chuộc đồ',
    auction: 'Đấu giá', blackmarket: 'Chợ đen', house: 'Mua nhà', property: 'Nhà đất',
    trade_out: 'Giao dịch', tier: 'Đổi phòng', arrears: 'Trả nợ nhà',
    submit: 'Nộp bài', contest_fee: 'Phí thi', ugc_fee: 'Phí thiết kế',
    swap_buy: 'Đổi đồ', crime_fight: 'Đánh nhau', food: 'Ăn uống', buy: 'Mua đồ',
    deposit: 'Gửi ngân hàng', withdraw: 'Rút ngân hàng', donation: 'Quyên góp',
    sponsorship: 'Tài trợ hội chợ', wealth_tax: 'Thuế tài sản',
    lottery: 'Xổ số (mua vé)', lottery_win: 'Xổ số (trúng)',
    biz_upgrade: 'Nâng cấp quán', apartment: 'Mua căn hộ',
    apartment_rent: 'Tiền thuê căn hộ', car_maint: 'Bảo trì ô tô',
    bike_maint: 'Bảo trì xe máy', branch_fee: 'Phí chi nhánh',
    mine: 'Đào mỏ',
};
// P3: thief-catch buff labels (HTML BUFF_LABEL, L784).
exports.BUFF_LABEL = {
    discount: 'Giảm giá mua hàng',
    sellup: 'Tăng giá bán hàng',
    haggle: 'Mặc cả dễ hơn',
};
/** Price of a bot meal (ITEMS.banhmi.p — the bot eats what the player eats). */
exports.BOT_EAT_PRICE = items_js_1.ITEMS.banhmi.p;
/** NPC smartness — utility scores for one bot (pure, exported for tests).
 * Eat 90/55 by hunger (+15 at meal hours), Work 80/45 by cash (+15 in the
 * 6–17h day, +15 more when too broke to eat), Rest 85/40 by energy (+20 at
 * night 21–5h), Wander always 25. 'Dạo phố' bots have no job, so Work is 0;
 * a bot that cannot afford a meal scores Eat 0 (it must work first). */
function scoreBotGoals(hunger, energy, cash, job, hour) {
    const meal = (hour >= 7 && hour < 9) || (hour >= 11 && hour < 13) || (hour >= 18 && hour < 20);
    const dayWork = hour >= 6 && hour < 17;
    const night = hour >= 21 || hour < 5;
    let eat = 0;
    if (hunger < 35)
        eat = 90;
    else if (hunger < 55)
        eat = 55;
    if (eat > 0 && meal)
        eat += 15;
    if (cash < exports.BOT_EAT_PRICE)
        eat = 0;
    let work = 0;
    if (job !== 'Dạo phố') {
        if (cash < 20000)
            work = 80;
        else if (cash < 40000)
            work = 45;
        if (work > 0 && dayWork)
            work += 15;
        if (cash < exports.BOT_EAT_PRICE)
            work += 15;
    }
    let rest = 0;
    if (energy < 25)
        rest = 85;
    else if (energy < 45)
        rest = 40;
    if (rest > 0 && night)
        rest += 20;
    return { eat, work, rest, wander: 25 };
}
/** NPC smartness — pick the winning goal. On a tie the bot KEEPS its
 * current goal (no flip-flopping); with no current goal the priority
 * order eat > work > rest > wander breaks the tie deterministically. */
function pickBotGoal(scores, current) {
    const best = Math.max(scores.eat, scores.work, scores.rest, scores.wander);
    if (current && scores[current] === best)
        return current;
    for (const g of ['eat', 'work', 'rest', 'wander']) {
        if (scores[g] === best)
            return g;
    }
    return 'wander';
}
/** Phase 7: pedestrian count (HTML spawnEntities L2610: `for i<46`). */
exports.PED_COUNT = 46;
/**
 * Late-night hours (user order 2026-12-04: "buổi tối muộn (từ 22h đến
 * 4h sáng) đường phố vắng vẻ hơn"). 22:00–04:00 game time.
 */
exports.LATE_NIGHT_START_HOUR = 22;
exports.LATE_NIGHT_END_HOUR = 4;
/** True during the late-night window (22:00–04:00 game time). */
function isLateNightHour(hour) {
    return hour >= exports.LATE_NIGHT_START_HOUR || hour < exports.LATE_NIGHT_END_HOUR;
}
/**
 * Visible peds late at night: 12 of the 46 (~26%) stay out; the rest
 * are home. "Vắng vẻ hơn", not empty — a few late-night wanderers is
 * the point. The full 46 still spawn and wander server-side (the
 * pickpocket pool and the world RNG stream are unchanged); only the
 * roster the client draws is capped (rosterSnapshot), so the count
 * follows the clock with no world rebuild.
 */
exports.LATE_NIGHT_PED_COUNT = 12;
/**
 * Deep-night hours (user order 2026-12-04 19:29: "Đêm khuya từ 0h đến
 * 2h, cho rất vắng") — the 00:00–02:00 window sits INSIDE the 22:00–04:00
 * window, so the stricter cap wins there: only 3 of the 46 peds stay out
 * (~7% — "rất vắng", not empty). Same rosterSnapshot-cap mechanism as
 * the late-night rule: the full 46 still spawn and wander server-side
 * (pickpocket pool + RNG untouched), only the roster the client draws is
 * capped, so the count follows the clock with no world rebuild.
 */
exports.DEEP_NIGHT_PED_COUNT = 3;
/** How many peds the roster shows at a given game hour. */
function activePedCount(hour) {
    if ((0, world_js_1.isDeepNightHour)(hour))
        return exports.DEEP_NIGHT_PED_COUNT;
    return isLateNightHour(hour) ? exports.LATE_NIGHT_PED_COUNT : exports.PED_COUNT;
}
/** Phase 12: traffic count (HTML spawnEntities user file L2623: `for i<40`). */
exports.TRAFFIC_COUNT = 40;
/** Phase 12: vehicle body colours (HTML spawnEntities L2622, in order). */
exports.TRAFFIC_COLORS = ['#c8372d', '#2f6fb5', '#e3b04b', '#3f8f4a', '#2b2a33', '#d9708f', '#f1efe6'];
// ── Phase 5: distinct, STABLE looks for ambient entities ──────────────────
// Before this, rosterSnapshot() sent no look for bots/vendors/police/NPCs,
// so the client fell back to the same default (skin 0 / hair 0 / tee_white
// / jeans_blue) for everyone — identical characters. Looks are assigned
// ONCE at spawn (resetWorld, seeded world stream) or fixed per identity,
// stored on the entity, and only serialised by rosterSnapshot — never
// re-randomised per snapshot, so nobody changes shirts every 100 ms.
// Wire shape: protocol WorldEnt.look is string fields; the client parses
// skin/hair as numeric-string indices and top/bottom as cloth ids
// (resolveLook, renderer.ts), police iff top === 'police'.
/** Fixed looks for the two pushcart vendors, matching their identities. */
exports.VENDOR_LOOKS = {
    // Bà Năm xôi — older woman, red áo dài + black skirt, hair in a bun.
    xoi_cart: { skin: 1, hair: 2, hairC: 1, top: 'aodai_red', bottom: 'skirt_black' },
    // Anh Tùng bánh mì — young man, blue tee + khaki shorts.
    banhmi_cart: { skin: 0, hair: 0, hairC: 0, top: 'tee_blue', bottom: 'shorts_khaki' },
};
/** Fixed looks for the four quest NPCs, matching their identities. */
exports.NPC_LOOKS = {
    // Cô Lan, landlady — white áo dài + black skirt, long hair.
    lan: { skin: 1, hair: 1, hairC: 1, top: 'aodai_white', bottom: 'skirt_black' },
    // Anh Hùng, depot coordinator — blue shirt + black trousers.
    hung: { skin: 2, hair: 0, hairC: 0, top: 'shirt_blue', bottom: 'pants_black' },
    // Bác Tư, farmer — green tee + khaki shorts, buzz cut.
    tu: { skin: 3, hair: 4, hairC: 2, top: 'tee_green', bottom: 'shorts_khaki' },
    // Chú Sáu, fishing-hut owner — grey hoodie + jeans.
    sau: { skin: 2, hair: 0, hairC: 0, top: 'hoodie_gray', bottom: 'jeans_blue' },
    // Quản giáo, jail warden — police uniform (top/bottom 'police').
    warden: { skin: 2, hair: 0, hairC: 0, top: 'police', bottom: 'police' },
};
/** Deterministic look for an id (fallback for harness-built entities that
 * carry no stored look, e.g. setNearbyBots() stand-ins): same id → same look. */
function seededLook(id) {
    return (0, clothes_js_2.randLook)((0, constants_js_1.mulberry)((0, constants_js_1.strHash)(id)));
}
/** Convert a stored LookDef to the protocol wire shape (string fields). */
function lookWire(look) {
    return { skin: String(look.skin), hair: String(look.hair), top: look.top, bottom: look.bottom };
}
// Housing tiers (HTML L2148-2155). Rent is a function (tier 1 scales with CFG).
// Bà Lan's rent is BALAN_RENT_PER_DAY (fixed 10.000 ₫/day, user order
// 2026-12-04 21:40) — deliberately NOT CFG.rentPerDay, so the apartment
// below keeps its 54.000 ₫ (1.8x the old 30k base) instead of being dragged
// down to 18k.
exports.TIERS = [
    { n: 'Phòng trọ Bà Lan', rent: () => constants_js_1.BALAN_RENT_PER_DAY, cap: 24, sleep: 0, desc: 'Phòng nhỏ, rẻ, đủ ngủ.' },
    { n: 'Căn hộ tập thể cũ', rent: () => Math.round(constants_js_1.CFG.rentPerDay * 1.8 / 1000) * 1000, cap: 30, sleep: 4, desc: 'Rộng hơn, có ban công, ngủ dậy tinh thần tốt hơn (+4).' },
    { n: 'Nhà riêng mặt ngõ', rent: () => 0, cap: 36, sleep: 8, desc: 'Của bạn, không tiền thuê, ngủ ngon nhất (+8).' },
    { n: 'Biệt thự', rent: () => 0, cap: 60, sleep: 12, desc: 'Biệt thự riêng, không tiền thuê, ngủ ngon nhất (+12), cho thuê lại 2 phòng.' },
];
exports.QDEF = {};
world_js_1.QUESTS.forEach(q => { exports.QDEF[q.id] = q; });
world_js_1.DAILY.forEach(q => { exports.QDEF[q.id] = q; });
// ═══════════════════════════════════════════════════════════════════════════
// P6 — pure player-movement step (HTML WORLD.movePlayer, L2793-2810).
//
// Exported so the client predictor can import the exact same math the
// server runs: no Sim state, no RNG. `pos` is the live tile position;
// (ix, iy) is the SCREEN-space input (keyboard/joystick, magnitude ≤ 1);
// `run` is the ALREADY-RESOLVED run flag — the Sim clears it when stamina
// or thirst is 0 (the stat-0 rule lives in Sim.movePlayer, not here);
// `speed` is the base tiles/s (CFG.walkSpeed * speedMul(); run ×1.5 is
// applied here); `canStand` answers "can the player stand at (x, y) with
// radius r?" for the axis-separated collision (HTML canStand, r = 0.26).
// Returns the new position, the ground-space direction (mx, my) for facing,
// `moving` (a direction was held — true even when fully blocked, exactly
// like the HTML's `moving = mx||my`), and `moved` (Manhattan displacement,
// for the HTML's blocked-nav clear: moved < step*0.2 → drop the nav target).
// ═══════════════════════════════════════════════════════════════════════════
function moveStep(pos, ix, iy, run, dt, speed, canStand) {
    let mx = 0, my = 0;
    if (ix || iy) {
        const l = Math.hypot(ix, iy) || 1;
        const u = ix / l, v = iy / l;
        mx = (u + v) / Math.SQRT2;
        my = (v - u) / Math.SQRT2;
    }
    const moving = !!(mx || my);
    let x = pos.x, y = pos.y;
    if (moving) {
        const sp = run ? speed * 1.5 : speed;
        const st = sp * dt;
        const dx = mx * st, dy = my * st;
        const r = 0.26;
        const ox = x, oy = y;
        if (canStand(x + dx, y, r))
            x += dx;
        if (canStand(x, y + dy, r))
            y += dy;
        return { x, y, moving, mx, my, moved: Math.abs(x - ox) + Math.abs(y - oy) };
    }
    return { x, y, moving: false, mx: 0, my: 0, moved: 0 };
}
// ═══════════════════════════════════════════════════════════════════════════
// MP1 — room-side movement validation (multiplayer policy, NOT Sim rules).
//
// Pure helpers so the headless harness can test them without a room. The
//   room applies them around Sim.movePlayer: a step further than the legal
// maximum for one tick is a tampered client (or a desync), never a legal
// move — the room snaps the player back to the last legal position.
// ═══════════════════════════════════════════════════════════════════════════
/** Tolerance added to the legal per-tick distance (tiles) — covers
 *  float rounding and the 100 ms tick jitter, not real extra speed. */
exports.MOVE_SPEED_TOLERANCE = 0.5;
/** A tap-to-move target further than this from the player is clamped
 *  (a tap across the map is a UI accident, not a teleport). */
exports.MOVE_MAX_TAP_DIST = 30;
/** Speed violations inside this window count toward a kick. */
exports.MOVE_VIOLATION_WINDOW_MS = 60000;
/** Violations in one window before the room kicks the client. */
exports.MOVE_VIOLATIONS_TO_KICK = 3;
/** MP4: sustained-violation window for the mod-review flag (1 hour). */
exports.MOVE_FLAG_WINDOW_MS = 3600_000;
/** MP4: violations per account inside MOVE_FLAG_WINDOW_MS before the
 *  account is flagged for mod review (>10/hour, plan §5.2). Flag only —
 *  no auto-kick in this phase (kick is a user decision). */
exports.MOVE_FLAG_THRESHOLD = 10;
/** MP4: windowed movement-anomaly counting (pure — no server, no Sim).
 *  The room feeds it one record per speed violation (SharedWorld
 *  applyMove); the tracker keeps per-account timestamps inside the
 *  1-hour window and raises one flag when an account crosses
 *  MOVE_FLAG_THRESHOLD. The flag fires ONCE per crossing (at count
 *  threshold+1); further violations in the same window only update
 *  the count/lastAt on the open flag. A new window starts a new flag. */
class MoveAnomalyTracker {
    constructor() {
        this.perAccount = new Map();
        this._flags = [];
    }
    /** Record one violation for an account at `nowMs`. Returns the
     *  account's violation count inside the window, and the flag if
     *  this record raised a NEW one (null otherwise). */
    record(accountId, nowMs) {
        const list = (this.perAccount.get(accountId) ?? []).filter((t) => nowMs - t <= exports.MOVE_FLAG_WINDOW_MS);
        list.push(nowMs);
        this.perAccount.set(accountId, list);
        const count = list.length;
        if (count === exports.MOVE_FLAG_THRESHOLD + 1) {
            const flag = {
                accountId,
                violations: count,
                firstAt: list[0],
                lastAt: nowMs,
            };
            this._flags.push(flag);
            return { count, flag };
        }
        const open = [...this._flags].reverse().find((f) => f.accountId === accountId);
        if (open && count > exports.MOVE_FLAG_THRESHOLD) {
            open.violations = count;
            open.lastAt = nowMs;
        }
        return { count, flag: null };
    }
    /** Violations for one account inside the window at `nowMs`. */
    count(accountId, nowMs) {
        return (this.perAccount.get(accountId) ?? []).filter((t) => nowMs - t <= exports.MOVE_FLAG_WINDOW_MS).length;
    }
    /** All flags raised so far (copies — the dashboard must not mutate them). */
    flags() {
        return this._flags.map((f) => ({ ...f }));
    }
}
exports.MoveAnomalyTracker = MoveAnomalyTracker;
/** Legal displacement for one tick: walkSpeed × speedMul × (run ? 1.5 : 1)
 *  × dt, plus tolerance. `speedMul` is the Sim's own value (vehicle,
 *  weather, flood, stats) — the check can never be stricter than the
 *  movement it guards. */
function maxMoveStep(speedMul, run, dt) {
    return constants_js_1.CFG.walkSpeed * speedMul * (run ? 1.5 : 1) * dt + exports.MOVE_SPEED_TOLERANCE;
}
/** Check one applied step. Returns the travelled distance and the legal
 *  maximum so the room can log the overshoot (telemetry counter only —
 *  no names or positions in the log). */
function checkMoveStep(prev, next, speedMul, run, dt) {
    const dist = Math.hypot(next.x - prev.x, next.y - prev.y);
    const max = maxMoveStep(speedMul, run, dt);
    // 1e-9 float-noise guard on the boundary (3.0 * 0.1 + 0.5 is
    // 0.80000000000000004 in doubles, while a 0.8-tile step measures
    // 0.8000000000000007) — the boundary is a policy line, not a measurement.
    return { ok: dist <= max + 1e-9, dist, max };
}
/** Clamp a tap-to-move target to the map bounds and to at most
 *  MOVE_MAX_TAP_DIST tiles from the player. Never throws. B4 (G-1.1):
 *  the room scene is ROOM.W+2 × ROOM.H+2, so a room tap clamps to the
 *  room bounds, not the city map — otherwise a tap on the room's top
 *  row / left column (y < 1 or x < 1) is dragged to (1, 1). */
function clampTapTarget(px, py, tx, ty, maxDist = exports.MOVE_MAX_TAP_DIST, bounds) {
    const b = bounds ?? { minX: 1, maxX: world_js_1.MW - 2, minY: 1, maxY: world_js_1.MH - 2 };
    let x = Math.max(b.minX, Math.min(b.maxX, tx));
    let y = Math.max(b.minY, Math.min(b.maxY, ty));
    const d = Math.hypot(x - px, y - py);
    if (d > maxDist) {
        const k = maxDist / d;
        x = px + (x - px) * k;
        y = py + (y - py) * k;
    }
    return { x, y };
}
// ═══════════════════════════════════════════════════════════════════════════
// The authoritative sim — one instance per player (P1)
// ═══════════════════════════════════════════════════════════════════════════
class Sim {
    constructor(opts = {}) {
        this.s = null;
        this.cb = {};
        // Flood grid, built by the world builder (P6) from LAYOUT the same way
        // WORLD.build does (floodTiles: Uint8Array(MW*MH)). Null until built —
        // floodAt() is false and the flood branch of speedMul() is inert.
        this.floodTiles = null;
        // ── P7: offline catch-up flag (HTML SRV._catchUp, L2003) ─────────────────
        // Set only while catchUp() runs its ticks. The HTML guards thiefTick /
        // burgTick with it (L1604, L1782); the FS mirrors that, AND also skips
        // playTick inside tick() while set — in the HTML, playSec advances in
        // GAME.loop, which never runs during a load-time catch-up, so the
        // play-time clocks (wanted, jail, thief cooldown, pet respawn) must not
        // advance here either.
        this._catchUp = false;
        // ── Session maps (P2) ─────────────────────────────────────────────────────
        // The HTML keeps SHIFTS/CASTS/EXS as module-level objects; the Sim keeps
        // them per-instance so two Sims stay independent (same pattern as P1's
        // per-client Sim). Structural deviation — recorded in the P2 fix log.
        this.shifts = new Map();
        this.casts = new Map();
        this.exs = new Map();
        // Woodcutting sessions (2026-12-10): one live chop at a time per Sim,
        // same per-instance pattern as casts. The tree id rides the session so
        // finishChop never trusts a client-supplied tree.
        this.chops = new Map();
        // Mining sessions (2026-12-13): one live mine session per Sim, free-
        // form (startMine → haul repeatedly → closeMine). The field is
        // server-generated and rides the session — the client reports only
        // the hauled item index. `last` = wall-clock ms of startMine / the
        // last accepted haul / refill (the MINE_MIN_MS floor reads it).
        this.mines = new Map();
        // The SHARED mine stock (one MineStock for the whole server). The
        // room injects its singleton via attachMineStock on join; a Sim
        // without one (tests, harnesses) lazily gets its own full stock.
        this.mineStock = null;
        this.mineOnChange = null;
        // ── Haggle sessions (P4) ─────────────────────────────────────────────────
        // The HTML keeps HG as a module-level object; the Sim keeps it per
        // instance (same pattern as P2's session maps).
        this.hag = new Map();
        // Moderator hold on the UGC auto-approval queue (HTML SRV.modHold — a
        // runtime UI flag, NOT save state; P6 wires it to the mod panel).
        this.modHold = false;
        // ── Part B fix B11 (G-3.4): pause-on-menu ─────────────────────────────
        // HTML CFG.pauseOnMenu (L220, default true): GAME.loop skips SRV.tick /
        // WORLD.update / CHAT.botTick while a menu is open, but SRV.playTick
        // keeps running (playSec still accumulates — a jail sentence keeps
        // burning while the player reads a panel). The FS room is the loop: a
        // paused sim skips tick()/worldTick() and gets playTick(1) only.
        // Runtime-only, like modHold (never serialized — a reload resumes
        // unpaused, like the HTML). Set by the 'menuPause' action.
        this.menuPausedFlag = false;
        // ── AFK freeze (user decision 2026-12-03) ─────────────────────────────
        // While the player is away (tab hidden, or no gameplay input for ~5
        // min) the SURVIVAL decay freezes: hunger/thirst/energy/hygiene/mood
        // stop draining, health stops falling, and faint() cannot fire — so a
        // phone left locked in a pocket no longer bleeds 50k per faint. The
        // WORLD keeps running (farm, rent, day rollover, weather) — only the
        // survival tick is frozen. Runtime-only, like menuPausedFlag (never
        // serialized: a reload resumes un-away, the client re-sends its
        // visibility state on join, and the server re-derives away from input
        // silence). Set by the 'away' action.
        this.awayFlag = false;
        // ── P5 runtime world (bots, vendors, police) ─────────────────────────────
        // Built by resetWorld() on newState/deserialize — never written into the
        // save (HTML WORLD.spawnEntities, same rule). Positions are the authority
        // for the proximity rules (exercise mates, entertain friends, police
        // distance, chat zones); P6 renders them.
        this.bots = [];
        this.vendors = [];
        this.police = [];
        // Phase 7: generic pedestrians (HTML WORLD.peds) — built by resetWorld(),
        // never saved, wandered by pedsTick() from worldTick().
        this.peds = [];
        // Phase 12: moving traffic (HTML WORLD.traffic) — built by resetWorld(),
        // never saved, moved by trafficTick() from worldTick().
        this.traffic = [];
        // Part B fix B12 (D1): HTML WORLD.tcount (user file L2554, starts 16)
        // — how many of the 40 spawned vehicles actually move/are drawn — and
        // the WORLD.tt ramp timer (user file L2784–2786). Runtime-only, reset
        // with the traffic roster in resetWorld(), never saved.
        this.tcount = 16;
        this.trafficTt = 0;
        // Ambient chatter timer (HTML CHAT.t, starts at 6s — module-level in the
        // HTML, NOT save state; the FS keeps it as a runtime field, same rule).
        this.chatT = 6;
        // NPC smartness: per-tip cooldown — last game DAY a tip was spoken to
        // this player (runtime-only; a tip may be shared again the next day).
        this.tipLast = {};
        // Spam cooldown for chat sends (HTML UI.chat.last, Date.now()-based).
        this.lastChatMs = 0;
        // ── P3 runtime world (wild pets, mopeds, police distance, thief) ─────────
        // The HTML keeps these as WORLD entities; the Sim keeps the rule-relevant
        // slice (see WildPet/MopedState above). Rebuilt by resetWorld() on
        // newState/deserialize — never written into the save.
        this.wild = [];
        this.mopeds = [];
        // Part B fix B3: shop staff (G-5.1) + adopted pets (owned-pet follow).
        this.staff = [];
        this.owned = [];
        // Distance to the nearest police NPC, in tiles (HTML WORLD.policeDist —
        // 99 when no police are near). P5 wires the real patrol roster, so the
        // default is now COMPUTED from it; setPoliceDist() remains as a test /
        // server override (the P3 harness injects the HTML's distance this way —
        // an override, once set, wins until cleared with setPoliceDist(null)).
        this.policeDistOverride = null;
        // Thief movement state (HTML: the thief entity's path/wait in WORLD.update).
        // The sim moves the thief in straight lines (no A* grid until P6); the
        // RNG draw counts mirror the HTML ped loop (pick + wait) exactly.
        this.thiefTarget = null;
        this.thiefWaitT = 0;
        this.thiefNav = { x: 0, y: 0 };
        this.barkCd = {};
        this.thiefSpawned = false;
        this.thiefLookCache = null;
        /** B2 (G-2.1): the thief's "❗" bubble (HTML thiefDiscover L1652 /
         *  thiefBurglarDiscover L1718: e.say='❗', e.sayT=5). Runtime-only on
         *  purpose: the HTML keeps say/sayT on the WORLD entity, NOT in
         *  S.thief, so the bubble must not enter the save (the P7 save-parity
         *  tests pin S.thief field-for-field against the HTML). Set on
         *  discover, decayed in thiefTick, read by rosterSnapshot. */
        this.thiefSay = '';
        this.thiefSayT = 0;
        // P8: live bot trade inventories, key `${botId}@${day}` — runtime-only,
        // NOT saved (see tradeInv). One entry per bot+day, pruned on day change.
        this.tradeTaken = new Map();
        // ── Position: live vs saved (HTML L620 vs L649) ─────────────────────────
        // The HTML keeps TWO positions: SRV.pos is the LIVE position (updated by
        // setPos and by movement; read by nearPoi, speedMul's flood branch,
        // exerciseFinish, canCrimeHere...), while S.pos is only the SAVED snapshot
        // (written at serialize, L1922: copy.pos = {...SRV.pos}). P1 collapsed
        // them into S.pos ("S.pos live + saved" deviation, flagged for veto).
        // P2 fixes it: the Sim holds the live pos here; S.pos is the snapshot.
        this.live = { x: 0, y: 0, scene: 'city' };
        // ── P6: player movement (HTML WORLD.movePlayer L2793-2810) ───────────────
        // Tap-to-move target (tiles, city scene). Straight-line steering only —
        // DEVIATION: the HTML navTo() runs A* (WORLD.navTo/astar) over the scene
        // grid; the FS has no scene grid yet, so P6 steers straight at the target
        // and lets the collision slide drop the target when blocked (same
        // straight-line acceptance as P5's bots).
        this.navT = null;
        this.nowFn = opts.now || Date.now;
        this.worldSeed = opts.worldSeed ?? 4242;
        this.wrng = (0, constants_js_1.mulberry)(this.worldSeed);
        // Part B fix B3: the staff/pet stream (see the pet-RNG note below).
        this.petRng = (0, constants_js_1.mulberry)(this.worldSeed + 7919);
    }
    /** Wall-clock ms (injected in tests, real Date.now() on the server). */
    now() {
        return this.nowFn();
    }
    /** Local uniform random in [0,1). */
    wrnd() {
        return this.wrng();
    }
    /** Local uniform random in [0,1) from the pet stream. */
    prnd() {
        return this.petRng();
    }
    /** Local pick (same shape as the shared pick(), on the world stream). */
    wpick(arr) {
        return arr[Math.floor(this.wrng() * arr.length)];
    }
    /** Local random integer in [a,b] inclusive. */
    wri(a, b) {
        return a + Math.floor(this.wrng() * (b - a + 1));
    }
    /** P6: hold/release the UGC auto-approval queue (moderator panel). */
    setModHold(v) { this.modHold = v; }
    /** Called by the 'menuPause' action (client menu open/close). */
    setMenuPause(v) {
        this.menuPausedFlag = !!v;
        return (0, exports.ok)('');
    }
    /** True while the client has a menu open (and pause-on-menu is on). */
    menuPaused() {
        return this.menuPausedFlag;
    }
    /** Called by the 'away' action (client visibility / idle timer). */
    setAway(v) {
        this.awayFlag = !!v;
        return (0, exports.ok)('');
    }
    /** True while the client reports the player away. */
    away() {
        return this.awayFlag;
    }
    // ── Nearby bots (P2 hook, P5 wires the real roster) ──────────────────────
    // exerciseFinish counts WORLD.bots within 10 tiles (morning-group bonus)
    // and entertain counts nearby FRIENDS within 12 tiles. The roster below
    // is the real source now. setNearbyBots() REPLACES the roster with exactly
    // the given bots — mirroring the HTML harness's `WORLD.bots = [...]`
    // wholesale replacement: the first N roster bots are placed at the given
    // positions (keeping their ids/names, so friend matching still works)
    // and the rest are dropped for this sim's lifetime (resetWorld rebuilds
    // the full roster on the next newState/deserialize). The server never
    // calls it; it exists so the harness can stage a controlled world.
    setNearbyBots(bots) {
        this.bots = bots.map((b, i) => {
            const e = this.bots[i];
            if (e)
                return { ...e, x: b.x, y: b.y, tx: b.x, ty: b.y, moving: false, wait: 30, tgtKey: null };
            return { id: 'nb' + i, name: '', look: seededLook('nb' + i), x: b.x, y: b.y, tx: b.x, ty: b.y, tgtKey: null, wait: 30, moving: false, say: '', sayT: 0, speed: 2.2, hunger: 70, energy: 80, cash: 40000, goal: null };
        });
    }
    /** Bots within r tiles of the player (HTML: WORLD.bots filter). */
    botsNear(r) {
        return this.bots.filter((b) => Math.hypot(b.x - this.live.x, b.y - this.live.y) < r);
    }
    /** NPC smartness — harness hook (same pattern as setNearbyBots): patch one
     * live bot's needs/goal/position for tests. Returns false for unknown ids.
     * The server never calls it. */
    stageBot(id, patch) {
        const e = this.bots.find((b) => b.id === id);
        if (!e)
            return false;
        Object.assign(e, patch);
        return true;
    }
    /** FRIEND bots within r tiles of the player (HTML SRV.entertain). */
    friendsNear(r) {
        const S = this.s;
        if (!S)
            return [];
        return this.botsNear(r).filter((b) => S.social.friends.includes(b.id));
    }
    /** NPC smartness: the tip context for this player right now. */
    tipCtx() {
        const S = this.s;
        const st = S.stats;
        return {
            hour: this.hour(), rush: this.rush(), rain: S.weather === 'rain',
            flooded: this.flooded(), dow: this.dow(), day: this.day(),
            lowStats: st.hunger < 40 || st.thirst < 40 || st.energy < 40,
        };
    }
    /** The simulated-player roster — a copy, for the harness / P6. */
    botsRoster() {
        return this.bots.map((b) => ({ ...b }));
    }
    /** The pushcart-vendor roster — a copy, for the harness / P6. */
    vendorsRoster() {
        return this.vendors.map((v) => ({ ...v }));
    }
    /** The police patrol roster — a copy, for the harness / P6. */
    policeRoster() {
        return this.police.map((p) => ({ ...p, wp: p.wp.map((w) => ({ ...w })) }));
    }
    /** Phase 7: the pedestrian roster — a copy, for the harness / P6. */
    pedsRoster() {
        return this.peds.map((p) => ({ ...p }));
    }
    /** Phase 12: the moving-traffic roster — a copy, for the harness / P6. */
    trafficRoster() {
        return this.traffic.map((v) => ({ ...v }));
    }
    /** Part B fix B12 (D1): the live HTML WORLD.tcount — how many of the
     *  40 spawned vehicles are currently moving/drawn (16 normally, 40 in
     *  rush, ×0.8 in rain, ramping ±1 per 0.25 s). */
    trafficCount() {
        return this.tcount;
    }
    /** Static NPC positions (HTML WORLD.spawnEntities: Cô Lan by the room
     * door, Hùng/Tư/Sáu by their POI's staff spot). P6 renders the NPCs here;
     * talk() fires the quest event (no proximity gate — the HTML dialog has
     * none either; the client only offers the act near the POI).
     * MP1: Cô Lan stands 2.5 tiles LEFT of the room door, not right — the
     * HTML spot (+2.5) lands at (9.0, 31.0), 0.71 tiles from the spawn
     * centre (8.5, 31.5), i.e. on top of every fresh spawn. The mirrored
     * spot (4.0, 31.0) is 4.53 tiles away and the same distance from the
     * door. Flagged for the user's veto (see the MP1 fix log). */
    npcPositions() {
        const list = Object.entries(world_js_1.NPC_POI).map(([id, poi]) => {
            const p = (0, world_js_1.poiPos)(poi);
            // Cô Lan stands 2.5 tiles left of the room door (MP1 — was right,
            // which put her on the spawn point); the men stand 1.5 tiles left
            // of their POI door, all half a tile down (HTML spawnEntities
            // L2606-2612, mirrored for Cô Lan only).
            const dx = id === 'lan' ? -2.5 : -1.5;
            // Phase 5: fixed look per NPC identity (stable across restarts).
            return { id, name: world_js_1.NPCDEF[id].name, x: (p ? p.x : 0) + dx, y: (p ? p.y : 0) + 0.5, poi, look: exports.NPC_LOOKS[id] || seededLook(id) };
        });
        // VH jail warden (2026-12-03): seated at a desk INSIDE the cell at
        // (76.8, 28.8), just north of his desk (LAYOUT Z24, world tile
        // (78, 30)). No POI anchors him — the police POI sits outside the
        // cell's move clamp (x 75–79), so he gets a fixed spot here instead
        // of an NPC_POI entry (which would also wrongly suppress the police
        // POI's staff). 1.73 tiles from the jail spawn (76.5, 30.5), so the
        // dialog opens at once on tap. NPCs never wander — he stays seated.
        list.push({ id: 'warden', name: world_js_1.NPCDEF.warden.name, x: 76.8, y: 28.8, poi: 'jail', look: exports.NPC_LOOKS.warden || seededLook('warden') });
        return list;
    }
    setPoliceDist(d) {
        this.policeDistOverride = d;
    }
    policeDist() {
        if (this.policeDistOverride != null)
            return this.policeDistOverride;
        if (!this.police.length || this.live.scene !== 'city')
            return 99;
        let m = 99;
        for (const p of this.police)
            m = Math.min(m, Math.hypot(p.x - this.live.x, p.y - this.live.y));
        return m;
    }
    /** The wild (unowned) pet roster — a copy, for the harness / P6. */
    wildPets() {
        return this.wild.map((p) => ({ ...p }));
    }
    /** Part B fix B3 (owned-pet follow): the adopted pets as snapshot
     *  entries (kind 'pet', live follow/home positions) — shared by
     *  rosterSnapshot() and the server's multi-player broadcast merge
     *  (each owner's pet lives in their own sim; see server index.ts). */
    ownedPetEnts() {
        return this.ownedPets().map((p) => ({
            id: p.id, kind: 'pet', x: p.x, y: p.y, moving: p.moving,
            label: p.name, species: p.species, petCol: p.col,
        }));
    }
    /** Part B fix B3 (G-5.1): the shop-staff roster — a copy, for the harness. */
    staffRoster() {
        return this.staff.map((s) => ({ ...s }));
    }
    /** Part B fix B3 (owned-pet follow): the adopted-pet roster — a copy. */
    ownedPets() {
        return this.owned.map((p) => ({ ...p }));
    }
    /** The parked-moped pool — a copy, for the harness / P6. */
    parkedMopeds() {
        return this.mopeds.map((m) => ({ ...m }));
    }
    setCallbacks(cb) {
        Object.assign(this.cb, cb);
    }
    getState() {
        return this.s;
    }
    setState(state) {
        this.s = state;
    }
    /** P6 fills the flood grid (same patches WORLD.build marks). */
    setFloodTiles(tiles) {
        this.floodTiles = tiles;
    }
    // ── Notes / change notifications ──────────────────────────────────────────
    note(msg, kind = 'info') {
        if (this.cb.onNote)
            this.cb.onNote(msg, kind);
    }
    /** Xổ số: same toast + sys chat line as note(), but delivered to the
     *  drawing player ONLY (the room routes onNoteSelf to the caller).
     *  Falls back to the broadcast note when no onNoteSelf is wired
     *  (unit tests, single-player harnesses). */
    noteSelf(msg, kind = 'info') {
        if (this.cb.onNoteSelf)
            this.cb.onNoteSelf(msg, kind);
        else
            this.note(msg, kind);
    }
    changed() {
        if (this.cb.onChange)
            this.cb.onChange();
    }
    // ── Ledger (double-entry bookkeeping, HTML L667-699) ─────────────────────
    acct(n) {
        return n === 'cash' || n === 'bank' || n === 'till';
    }
    post(o) {
        const st = this.s;
        if (!st)
            return (0, exports.no)('State not initialized');
        const gross = Math.round(o.gross);
        const tax = Math.round(o.tax || 0);
        if (!(gross > 0))
            return (0, exports.no)('Số tiền không hợp lệ.');
        if (o.idem && st.idem[o.idem])
            return { ok: false, dup: true, msg: 'Giao dịch này đã được xử lý trước đó.' };
        if (this.acct(o.from) && st[o.from] < gross)
            return (0, exports.no)('Không đủ tiền.');
        const net = gross - tax;
        // Anti-clone: a spend out of an account burns the locked pool first
        // (locked money spends normally at NPCs/rent/fees). Internal moves
        // (cash↔bank↔till) and transfers (fromFree, or the transfer types
        // trade_out/trade_rollback) never touch locked — a transfer of free
        // money must not convert locked money into free money.
        const isTransfer = o.fromFree === true || o.type === 'trade_out' || o.type === 'trade_rollback';
        if (this.acct(o.from) && o.to === 'sys' && !isTransfer) {
            const lockedIn = o.from === 'cash'
                ? Math.min(st.locked || 0, st.cash)
                : o.from === 'bank'
                    ? Math.max(0, (st.locked || 0) - Math.min(st.locked || 0, st.cash))
                    : 0;
            st.locked = Math.max(0, (st.locked || 0) - Math.min(lockedIn, gross));
        }
        if (this.acct(o.from))
            st[o.from] -= gross;
        if (this.acct(o.to))
            st[o.to] += net;
        if (o.toLocked && this.acct(o.to)) {
            st.locked = Math.min(st.cash + st.bank, (st.locked || 0) + net);
        }
        if (o.idem) {
            st.idem[o.idem] = 1;
            st.idemQ.push(o.idem);
            if (st.idemQ.length > 3000)
                delete st.idem[st.idemQ.shift()];
        }
        const e = {
            id: ++st.txn,
            t: Math.floor(st.clock),
            from: o.from,
            to: o.to,
            gross,
            tax,
            net,
            type: o.type,
            ref: o.ref || '',
            idem: o.idem || '',
        };
        st.ledger.push(e);
        const A = this.acct(o.from), B = this.acct(o.to);
        if (!A && B) {
            st.econ.src[o.type] = (st.econ.src[o.type] || 0) + gross;
            if (tax)
                st.econ.snk.tax = (st.econ.snk.tax || 0) + tax;
        }
        else if (A && !B) {
            st.econ.snk[o.type] = (st.econ.snk[o.type] || 0) + gross;
        }
        if (st.ledger.length > 1500) {
            const rm = st.ledger.splice(0, 500);
            rm.forEach(r => {
                ['cash', 'bank', 'till'].forEach(k => {
                    if (r.to === k)
                        st.base[k] += r.net;
                    if (r.from === k)
                        st.base[k] -= r.gross;
                });
            });
        }
        this.changed();
        // P8: economy telemetry hook — every successful ledger posting is
        // reported to the server (dashboard data). The callback is optional;
        // the harness and single-player paths leave it unset, so this is a
        // no-op there. Fires only on success (dup/funds refusals above return
        // before reaching here), so telemetry never double-counts.
        this.cb.onEcon?.({ type: o.type, gross, tax, from: o.from, to: o.to });
        return (0, exports.ok)('', { e });
    }
    reconcile() {
        const st = this.s;
        if (!st)
            return {};
        const r = {};
        ['cash', 'bank', 'till'].forEach(k => {
            let v = st.base[k];
            st.ledger.forEach(e => {
                if (e.to === k)
                    v += e.net;
                if (e.from === k)
                    v -= e.gross;
            });
            r[k] = { ledger: v, balance: st[k], ok: v === st[k] };
        });
        return r;
    }
    earn(amt, type, ref, idem, tax = 0, to = 'cash', toLocked = false) {
        return amt > 0 ? this.post({ from: 'sys', to, gross: amt, tax, type, ref, idem, toLocked }) : (0, exports.ok)();
    }
    /** Anti-clone (2026-12-03): an earning whose value stays bound — the
     * proceeds of selling a bound unit to an NPC. The cash is spendable
     * but never transferable, exactly like the starter money. */
    earnLocked(amt, type, ref, idem, tax = 0, to = 'cash') {
        return this.earn(amt, type, ref, idem, tax, to, true);
    }
    // ---- Anti-clone (2026-12-03): locked/free/bound views ------------------
    /** Locked money sitting in cash (the part of `locked` that is in cash). */
    lockedCash() {
        const st = this.s;
        if (!st)
            return 0;
        return Math.max(0, Math.min(st.locked || 0, st.cash));
    }
    /** Locked money sitting in the bank (the rest of the locked pool). */
    lockedBank() {
        const st = this.s;
        if (!st)
            return 0;
        return Math.max(0, (st.locked || 0) - Math.min(st.locked || 0, st.cash));
    }
    /** Transferable cash: cash minus the locked part sitting in cash. */
    freeCash() {
        const st = this.s;
        if (!st)
            return 0;
        return Math.max(0, st.cash - this.lockedCash());
    }
    /** How many units of an item are bound (bought with locked money). */
    boundOf(id) {
        const st = this.s;
        if (!st)
            return 0;
        return Math.max(0, Math.min(st.boundInv?.[id] || 0, st.inv[id] || 0));
    }
    /** How many units of an item are free to gift/trade. */
    unboundOf(id) {
        const st = this.s;
        if (!st)
            return 0;
        return Math.max(0, (st.inv[id] || 0) - this.boundOf(id));
    }
    /** Reclassify up to `amt` of free money as locked (capped at total
     * wealth). Used when a bound unit is sold to an NPC and the free
     * portion of the proceeds must stay locked — e.g. a swap sale whose
     * bound part cannot be separated into its own earn() call. */
    lockAmount(amt) {
        const st = this.s;
        if (!st)
            return;
        st.locked = Math.min(st.cash + st.bank, (st.locked || 0) + Math.max(0, Math.round(amt)));
    }
    /** The exact locked amount a spend of `gross` out of `acct` would burn
     * (locked-first). Buy paths use it to decide how many purchased units
     * are bound. Does not mutate state. */
    lockedBurnFor(acct, gross) {
        const st = this.s;
        if (!st)
            return 0;
        const lockedIn = acct === 'cash'
            ? Math.min(st.locked || 0, st.cash)
            : acct === 'bank'
                ? Math.max(0, (st.locked || 0) - Math.min(st.locked || 0, st.cash))
                : 0;
        return Math.max(0, Math.min(lockedIn, gross));
    }
    spend(amt, type, ref, idem) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        amt = Math.round(amt);
        if (amt <= 0)
            return (0, exports.ok)();
        if (S.cash + S.bank < amt)
            return (0, exports.no)('Bạn không đủ tiền (' + (0, constants_js_1.fm)(amt) + ').');
        if (S.cash >= amt)
            return this.post({ from: 'cash', to: 'sys', gross: amt, type, ref, idem });
        const c = S.cash;
        if (c > 0)
            this.post({ from: 'cash', to: 'sys', gross: c, type, ref, idem: idem ? idem + ':c' : '' });
        return this.post({ from: 'bank', to: 'sys', gross: amt - c, type, ref, idem: idem ? idem + ':b' : '' });
    }
    money() {
        return this.s ? this.s.cash + this.s.bank : 0;
    }
    taxOf(amt) {
        return Math.floor(amt * constants_js_1.CFG.taxRate);
    }
    // ── Time helpers (HTML L660-666, L2036-2042) ─────────────────────────────
    day() {
        return this.s ? Math.floor(this.s.clock / 1440) + 1 : 1;
    }
    hour() {
        return this.s ? (this.s.clock % 1440) / 60 : 7;
    }
    hhmm() {
        if (!this.s)
            return '07:00';
        const m = Math.floor(this.s.clock % 1440);
        return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
    }
    isNight() {
        const h = this.hour();
        return h < 5.5 || h >= 19;
    }
    dayName() {
        return recipes_js_1.DAYNAMES[this.dow()];
    }
    dow() {
        return (this.day() - 1) % 7; // 0=Mon ... 6=Sun
    }
    isWeekend() {
        return this.dow() >= 5;
    }
    rush() {
        const h = this.hour();
        return (h >= 7 && h < 8.5) || (h >= 17 && h < 18.5);
    }
    rushMul() {
        return this.rush() ? 1.3 : 1;
    }
    flooded() {
        return (this.s?.flood || 0) >= 0.35;
    }
    eventOpen() {
        return this.isWeekend() && this.hour() >= 8 && this.hour() < 20;
    }
    /** The live position (HTML SRV.pos) — what the player is actually at. */
    getPos() {
        return this.live;
    }
    // ── Position (server-validated) ───────────────────────────────────────────
    /** HTML SRV.setPos (L698): moves the LIVE position (not the saved S.pos). */
    setPos(x, y, scene) {
        this.live.x = x;
        this.live.y = y;
        this.live.scene = scene;
    }
    /** Tap-to-move target (tiles, city scene). Cleared on arrival, on manual input, or when blocked. */
    setNavTarget(x, y) {
        this.navT = { x, y };
    }
    /** Current tap-to-move target, or null. */
    navTarget() {
        return this.navT ? { ...this.navT } : null;
    }
    /** P6 standable check for the player — all 4 corners at radius r must be
     * walkable (HTML canStand). City: walkableApprox over the LAYOUT building
     * rects (the same approximation the client predictor uses) PLUS the
     * per-tile water grid (P6-WATER: HTML blk water tiles — the LAYOUT rects
     * never covered the lakes). Room: inside the 9×8 room and off the fixed
     * furniture tiles — DEVIATION: the HTML room has its own blk grid, which
     * the FS has no copy of yet, so the furniture is approximated by its
     * ROOM.fixed tiles.
     * Legacy escape: a player whose CURRENT position already overlaps water
     * (any corner on a water tile — a pre-fix save stranded on the lake, or
     * a step out of it whose trailing corner still overlaps) may step
     * anywhere until the current position is water-free again; otherwise
     * they could never walk out, because every position within 0.26 tiles
     * of the shore on the land side is unstandable by the corner rule.
     * Blocking resumes the moment the current position is water-free — and
     * an approaching player stops exactly there, so the hatch can never let
     * a land player step IN (the stop position passed the same check). */
    canStandAt(x, y, r) {
        // P6: single implementation lives in world.ts (canStandApprox) — the
        // client predictor imports the same function. canStandApprox now
        // includes the water grid, so the legacy escape hatch (a position
        // already overlapping water may step until water-free) must run
        // FIRST — otherwise the hatch's own walk-out step would be refused
        // by the water check it is meant to bypass.
        if (this.live.scene === 'city' && !(0, world_js_1.canStandApprox)(this.live.x, this.live.y, r, 'city'))
            return true; // legacy solid escape (water/building/cave/fountain)
        if (!(0, world_js_1.canStandApprox)(x, y, r, this.live.scene))
            return false;
        // B4 (G-1.1): the HTML room blocks placed, non-flat deco in sc.blk
        // (buildRoom L2575: `if (!it.flat) cells...blk = 1`). canStandApprox
        // cannot know the deco (pure function of coords), so the Sim checks
        // it here — server-authoritative only; the client predictor does not
        // know the deco list and may step a toe onto a placed item before
        // the server snaps it back (same class of mismatch as water before
        // P6-WATER). Scene coords → ROOM coords (−1, the wall offset).
        if (this.live.scene === 'room' && this.s) {
            for (const d of this.s.home.deco) {
                if (items_js_1.ITEMS[d.item]?.flat)
                    continue;
                const cells = this.decoFootprint(d.item, d.x, d.y, d.rot);
                for (const cx of [x - r, x + r])
                    for (const cy of [y - r, y + r]) {
                        if (cells.includes((Math.floor(cx) - 1) + ',' + (Math.floor(cy) - 1)))
                            return false;
                    }
            }
            return true;
        }
        if (this.live.scene !== 'city')
            return true;
        return !(0, world_js_1.waterBlocksAt)(x, y, r);
    }
    /** HTML WORLD.movePlayer (L2793-2810), ported verbatim. Input (ix, iy) is
     * screen-space; the ground vector is mx=(u+v)/√2, my=(v-u)/√2. Speed is
     * CFG.walkSpeed * speedMul(); run ×1.5 only when stamina>0 AND thirst>0
     * (else run=false — the stat-0 rule). Axis-separated collision, r=0.26.
     * When idle the nav target steers straight-line (see setNavTarget).
     * DEVIATIONS: (1) no full scene blk grid — collision uses walkableApprox
     * (LAYOUT rects) in the city and the ROOM.fixed approximation in the
     * room (B4: room coords are SCENE coords now, fixed lookup at −1;
     * placed non-flat deco also blocks, via canStandAt above — HTML
     * buildRoom blk); the HTML blocks per-tile blk. Water IS per-tile now (P6-WATER:
     * the two lake/pond ellipses), and the fountain 2x2 is per-tile too
     * (2026-12-04 fix: FOUNTAIN_TILES in walkableTile); the remaining blk
     * tiles (banyan props, jail bars, random decor trees) are still approximated.
     * (2) Nav is straight-line, no A*. (3) setFace/P.anim are
     * render-only — the client derives facing from the returned (mx, my) /
     * position deltas; the Sim keeps no facing/anim state. */
    movePlayer(dt, ix, iy, run) {
        const S = this.s;
        const pos = { x: this.live.x, y: this.live.y };
        if (!S)
            return { ...pos, moving: false, mx: 0, my: 0 };
        // Temple hall sit/stand (2026-12-06): a player seated on a cushion
        // cannot walk until they stand up ("người đứng lên đc"). Seated ==
        // standing on a cushion tile in the hall (position-based, no flag).
        // Drop any stale nav target so it cannot fire after they stand.
        if (this.live.scene === 'hall' && (0, world_js_1.hallCushionAt)(pos.x, pos.y) >= 0) {
            this.navT = null;
            return { ...pos, moving: false, mx: 0, my: 0 };
        }
        let sx = ix, sy = iy;
        if (!ix && !iy && this.navT) {
            const dx = this.navT.x - pos.x, dy = this.navT.y - pos.y;
            const d = Math.hypot(dx, dy);
            if (d < 0.18) {
                this.navT = null;
            }
            else {
                // Nav waypoints are already ground-space: convert the ground
                // direction back to screen-space input (the inverse of moveStep's
                // (u+v)/√2 rotation), so moveStep's rotation restores it exactly.
                const mx = dx / d, my = dy / d;
                sx = (mx - my) / Math.SQRT2;
                sy = (mx + my) / Math.SQRT2;
            }
        }
        else if (ix || iy) {
            this.navT = null; // manual input clears the nav target (HTML: WORLD.nav=null)
        }
        // P-STATS0: stamina 0 or thirst 0 → cannot run (HTML: run=false).
        const effRun = run && S.stats.stamina > 0 && S.stats.thirst > 0;
        const speed = constants_js_1.CFG.walkSpeed * this.speedMul();
        const res = moveStep(pos, sx, sy, effRun, dt, speed, (x, y, r) => this.canStandAt(x, y, r));
        // VH jail 3-choice (Part A confinement): the FS has no bars collision,
        // so a jailed player's stepped position is clamped into the cell rect
        // (x [75,79], y [28,33]) — the clamp IS the cell. Jailed in the room
        // scene cannot happen (arrest teleports to the city cell), so the
        // clamp only applies in the city.
        if (S.jail && this.live.scene === 'city') {
            res.x = (0, constants_js_1.clamp)(res.x, exports.JAIL_CELL.x0, exports.JAIL_CELL.x1);
            res.y = (0, constants_js_1.clamp)(res.y, exports.JAIL_CELL.y0, exports.JAIL_CELL.y1);
        }
        // Blocked while navigating → drop the target (HTML: moved < st*.2 → nav=null).
        if (this.navT) {
            const st = (effRun ? speed * 1.5 : speed) * dt;
            if (res.moved < st * 0.2)
                this.navT = null;
        }
        this.setPos(res.x, res.y, this.live.scene);
        this.stamina(dt, res.moving && effRun);
        return { x: res.x, y: res.y, moving: res.moving, mx: res.mx, my: res.my };
    }
    /** HTML WORLD.floodAt (L2637): tile is a flood tile AND flood >= 0.35. */
    floodAt(x, y) {
        if (!this.floodTiles)
            return false;
        const tx = Math.floor(x), ty = Math.floor(y);
        return tx >= 0 && ty >= 0 && tx < world_js_1.MW && ty < world_js_1.MH &&
            this.floodTiles[ty * world_js_1.MW + tx] === 1 && (this.s?.flood || 0) >= 0.35;
    }
    /** HTML SRV.sessionStart (L630): marks the active minigame session. */
    sessionStart(kind, id) {
        const S = this.s;
        if (!S)
            return;
        S.session = { kind, day: this.day() };
        if (id)
            S.session[kind] = id;
    }
    /** HTML SRV.sessionEnd (L631): clears the session only if it matches. */
    sessionEnd(kind, id) {
        const S = this.s;
        if (!S)
            return;
        if (S.session && S.session.kind === kind && (!id || S.session[kind] === id))
            S.session = null;
    }
    // ── Survival Stats & Effects (HTML L704-760) ─────────────────────────────
    addStat(k, v) {
        const S = this.s;
        if (!S)
            return;
        S.stats[k] = (0, constants_js_1.clamp)(S.stats[k] + v, 0, 100);
    }
    eff() {
        const S = this.s;
        if (!S)
            return 1;
        const s = S.stats;
        let e = 1;
        if (s.hunger < 20)
            e -= 0.12;
        if (s.thirst < 20)
            e -= 0.12;
        if (s.energy < 20)
            e -= 0.15;
        if (s.mood < 20)
            e -= 0.06;
        if (s.health < 30)
            e -= 0.1;
        if (s.hygiene < 15)
            e -= 0.03;
        return (0, constants_js_1.clamp)(e, constants_js_1.EFF_FLOOR, 1);
    }
    vehicle() {
        const S = this.s;
        if (!S)
            return null;
        return S.inv.xehoi > 0 ? 'xehoi' : S.inv.xemay > 0 ? 'xemay' : S.inv.xedap > 0 ? 'xedap' : null;
    }
    /** In the temple grounds (city scene, Z25/Z35)? v8 (2026-12-06): the
     *  two zones are one large temple complex, pedestrian-only. */
    inTempleGrounds() {
        return this.live.scene === 'city' && (0, world_js_1.isTempleZone)(this.myZone());
    }
    /** The vehicle to show and to drive with. A car cannot drive into
     *  the temple area (user order 2026-12-06: "ô tô ko đi đc vào giữa
     *  z25 và z35") — inside the grounds the player is on foot, so the
     *  car is parked at the edge: no car speed (speedMul) and no car
     *  sprite (hudSnapshot / presence). The owned vehicle is untouched
     *  (vehicle() still returns it), so leaving the grounds brings the
     *  car back. Motorbikes and bicycles are not banned (the user named
     *  only the car) and keep working inside.
     *  v9.3 (2026-12-07, user clarification "xe vẫn đi đc trên đường
     *  dọc, nhưng ko đc đi ngang qua chùa"): the exception — a car on
     *  the VERTICAL road along the temple's west edge (world x 80,81,
     *  Z24/Z34) keeps working (the player can drive up/down it); the
     *  dismount triggers only once the player is EAST of that road
     *  (x>=82), i.e. inside the temple grounds proper. The temple
     *  actions still use inTempleGrounds() (zone-based), so the player
     *  standing on the west-edge road is in the temple ZONE but keeps
     *  the car — the acts only fire at their POI doors (all east of
     *  x=82), so this is not a hole. */
    displayVehicle() {
        const v = this.vehicle();
        if (v === 'xehoi' && this.inTempleGrounds() && !(0, world_js_1.isTempleWestEdgeRoadPos)(this.live.x))
            return null;
        return v;
    }
    speedMul() {
        const S = this.s;
        if (!S)
            return 1;
        let m = 1;
        // v8: displayVehicle() is the vehicle actually being ridden — in
        // the temple grounds a car is parked, so the player walks (and the
        // rain/flood branches below treat them as on foot too).
        const v = this.displayVehicle();
        if (v)
            m *= items_js_1.ITEMS[v].speed || 1;
        if (S.carry && S.carry.type === 'pet')
            m *= constants_js_1.CFG.petSpeed;
        if (S.stats.energy < 15)
            m *= 0.85;
        if (S.stats.thirst <= 0)
            m *= 0.75; // P-STATS0: khát 0 đi chậm thêm 25%
        if (S.weather === 'rain' && v !== 'xehoi')
            m *= 0.95; // P-SINKS: ô tô đi mưa không chậm
        if ((S.flood || 0) >= 0.35 && this.live.scene === 'city' && this.floodAt(this.live.x, this.live.y)) {
            m *= (v === 'xehoi' ? 0.95 : v === 'xemay' ? 0.9 : 0.55);
        }
        return m;
    }
    stamina(dt, running) {
        const S = this.s;
        if (!S)
            return;
        // AFK freeze: a nav target may still be walking the player while
        // away, but no survival stat moves.
        if (this.awayFlag)
            return;
        const s = S.stats;
        // P-STATS0: khát 0 thì không hồi thể lực
        const regen = s.thirst <= 0 ? 0 : (s.hunger > 15 ? 8 : 3) * (1 + 0.06 * (this.skillLv('suckhoe') - 1));
        s.stamina = (0, constants_js_1.clamp)(s.stamina + (running ? -16 : regen) * dt, 0, 100);
    }
    tickStats(dtm) {
        const S = this.s;
        if (!S)
            return;
        // AFK freeze (user decision 2026-12-03): while away the survival
        // decay is frozen entirely — no drain, no warnings, no faint. Farm,
        // rent and the day clock keep running in tick(); only this function
        // is skipped.
        if (this.awayFlag)
            return;
        const s = S.stats;
        const k = dtm / 60;
        s.hunger -= 3.4 * k;
        s.thirst -= 4.2 * k;
        s.energy -= 2.3 * k;
        s.hygiene -= 1.8 * k;
        let md = -0.9;
        if (s.hunger < 25 || s.thirst < 25)
            md -= 1.2;
        if (s.hygiene < 25)
            md -= 0.6;
        s.mood += md * k;
        if (s.hunger <= 0)
            s.health -= 5 * k; // P-STATS0: đói 0 tụt sức khỏe −5/h
        else if (s.hunger < 8 || s.thirst < 8)
            s.health -= 2.4 * k;
        else if (s.hunger > 45 && s.thirst > 45 && s.energy > 30)
            s.health += 0.9 * k;
        exports.STAT_KEYS.forEach(x => s[x] = (0, constants_js_1.clamp)(s[x], 0, 100));
        const L = {
            hunger: 'Bạn đang đói! Hãy ăn gì đó.',
            thirst: 'Bạn khát nước! Hãy uống gì đó.',
            energy: 'Bạn rất mệt — về phòng trọ ngủ nhé.',
            health: 'Sức khỏe thấp! Nghỉ ngơi hoặc đi phòng khám.',
            mood: 'Tinh thần sa sút. Đi dạo công viên hoặc ăn món ngon xem.',
            hygiene: 'Bạn cần tắm rửa (ở phòng trọ).',
        };
        const LC = {
            hunger: 'NGUY KỊCH: Bạn đói lả rồi! Ăn ngay nếu không sẽ ngất.',
            thirst: 'NGUY KỊCH: Bạn khát khô cổ! Uống nước ngay.',
            energy: 'NGUY KỊCH: Bạn kiệt sức! Về phòng trọ ngủ ngay.',
            health: 'NGUY KỊCH: Sức khỏe nguy kịch! Đi phòng khám ngay.',
            mood: 'NGUY KỊCH: Tinh thần sụp đổ! Đi dạo hoặc ăn món ngon ngay.',
            hygiene: 'NGUY KỊCH: Bạn bốc mùi nặng! Tắm rửa ở phòng trọ ngay.',
        };
        for (const x in L) {
            const key = x;
            if (s[key] < 10) {
                if (S.warn[key] !== 2) {
                    S.warn[key] = 2;
                    this.note(LC[key], 'warn');
                }
            }
            else if (s[key] < 25) {
                if (!S.warn[key]) {
                    S.warn[key] = 1;
                    this.note(L[key], 'warn');
                }
            }
            else if (s[key] >= 38) {
                S.warn[key] = 0;
            }
            if (s[key] >= 10 && S.warn[key] === 2)
                S.warn[key] = 1;
        }
        if (s.health <= 0)
            this.faint();
    }
    faint() {
        const S = this.s;
        if (!S)
            return;
        const fee = Math.min(constants_js_1.FAINT_FEE, S.cash + S.bank);
        // HTML: spend(fee,'medical','faint') — NO idem key (P0 added 'faint:'+day,
        // which would make a 2nd faint the same day free — fixed in P1).
        if (fee > 0)
            this.spend(fee, 'medical', 'faint');
        Object.assign(S.stats, { hunger: 55, thirst: 55, health: 45, energy: 50 });
        this.note('Bạn ngất xỉu và được đưa vào phòng khám. Phí cấp cứu ' + (0, constants_js_1.fm)(fee) + ' (không mất tài sản khác).', 'warn');
        if (this.cb.onTeleport)
            this.cb.onTeleport('clinic');
    }
    // ── Sleep & Shower (HTML L747-758) ───────────────────────────────────────
    sleep() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (S.home.locked)
            return (0, exports.no)('Phòng đã bị khóa vì nợ tiền nhà.');
        if (S.stats.energy > 90)
            return (0, exports.no)('Bạn chưa buồn ngủ (năng lượng còn cao).');
        // Sleep advances 8 game hours via tick (farm, shop, rent, new day all run).
        this.tick(8 * 60 / (0, constants_js_1.MPM)());
        Object.assign(S.stats, {
            energy: 100,
            health: (0, constants_js_1.clamp)(S.stats.health + 12, 0, 100),
            mood: (0, constants_js_1.clamp)(S.stats.mood + 6 + this.tierInfo().sleep, 0, 100),
            hunger: (0, constants_js_1.clamp)(S.stats.hunger - 10, 0, 100),
            thirst: (0, constants_js_1.clamp)(S.stats.thirst - 10, 0, 100),
            stamina: 100,
        });
        this.event('sleep', 'home');
        return (0, exports.ok)('Bạn ngủ một giấc ngon lành. (Đã qua 8 giờ game)');
    }
    shower() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (S.home.locked)
            return (0, exports.no)('Phòng đã bị khóa.');
        // HTML: spend(SHOWER_PRICE,'utility','shower') — NO idem key (P0 added
        // 'shower:'+day, which made a 2nd shower the same day fail — fixed in P1).
        const r = this.spend(constants_js_1.SHOWER_PRICE, 'utility', 'shower');
        if (!r.ok)
            return r;
        S.stats.hygiene = 100;
        this.addStat('mood', 3);
        return (0, exports.ok)('Tắm xong, sảng khoái! (tiền nước ' + (0, constants_js_1.fm)(constants_js_1.SHOWER_PRICE) + ')');
    }
    // ── Room enter / leave (HTML WORLD.enterRoom / leaveRoom L2813-2820,
    // UI.homeEnter L3790) ────────────────────────────────────────────────
    // B4 (G-1.1): the FS had no room scene — the home POI's act slept
    // directly. Entering now moves the LIVE position into the room scene
    // (scene coords, verbatim from the HTML: spawn at the exit,
    // ROOM.exit[0]+1.5 = 8.5, y 2.6) and leaving puts the player back at
    // the home door (tx+.5, ty+1.5). Sleep still works — it is now reached
    // from the room bed instead of the street, and the sim's sleep() is
    // unchanged (same energy gate, same 8h tick, same 'sleep' event, so
    // the t5/c8 quest flow is untouched).
    /** HTML WORLD.enterRoom (L2813) via UI.homeEnter (L3790). */
    enterRoom() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (this.live.scene === 'room')
            return (0, exports.no)('Bạn đã ở trong phòng.');
        if (S.home.locked)
            return (0, exports.no)('Phòng đã bị khóa vì nợ tiền nhà.');
        this.navT = null;
        this.setPos(world_js_1.ROOM.exit[0] + 1.5, 2.6, 'room');
        // HTML homeEnter rent reminder (toast in the HTML; folded into the
        // reply here — the client toasts every ok msg).
        if (S.home.arrears === 0 && S.home.type === 'rental' && this.day() > S.home.freeUntil) {
            return (0, exports.ok)('Về phòng trọ. Tiền thuê ' + (0, constants_js_1.fm)(this.tierInfo().rent()) + '/ngày, tự trừ mỗi sáng.');
        }
        return (0, exports.ok)('Về phòng trọ.');
    }
    /** HTML WORLD.leaveRoom (L2820). */
    leaveRoom() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (this.live.scene !== 'room')
            return (0, exports.no)('Bạn không ở trong phòng.');
        const h = world_js_1.POI_MAP.home;
        this.navT = null;
        if (h)
            this.setPos(h.tx + .5, h.ty + 1.5, 'city');
        else
            this.setPos(8.5, 31.5, 'city'); // fallback: Z20 spawn (never hit — home always exists)
        return (0, exports.ok)('Ra ngoài.');
    }
    // ── Temple (chùa) — hall, chant, donate, incense, bell (2026-12-06) ────
    // The hall is a shared scene ('hall') like the room scene, but every
    // player in it sits on a cushion (max 16, enforced at entry by the
    // room — see server/src/actions.ts enterHall). Entering positions the
    // player on a free cushion; leaving returns them to the temple POI.
    // Donations are a money sink (server-whitelisted amounts only, never a
    // client-chosen sum); merit is prestige, not money.
    /** Leave the hall back to the temple courtyard (city, Z25). */
    leaveHall() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (this.live.scene !== 'hall')
            return (0, exports.no)('Bạn không ở trong chánh điện.');
        const h = world_js_1.POI_MAP.chua;
        this.navT = null;
        if (h)
            this.setPos(h.tx + .5, h.ty + 1.5, 'city');
        else
            this.setPos(88.5, 31.5, 'city'); // fallback: Z25 centre (never hit — chua always exists)
        return (0, exports.ok)('Ra khỏi chánh điện.');
    }
    /** Luck (may mắn, v7): true while the exchanged luck buff is active
     *  (luckUntil is a wall-clock ms timestamp, 1 real hour per exchange). */
    isLucky() {
        const S = this.s;
        return !!S && (S.luckUntil || 0) > this.now();
    }
    /** Remaining luck time (ms), 0 when not lucky. Feeds the HUD tag. */
    luckLeftMs() {
        const S = this.s;
        if (!S)
            return 0;
        return Math.max(0, (S.luckUntil || 0) - this.now());
    }
    /** Chant (tụng kinh) while seated on a cushion in the hall. The client
     *  shows a ~12s progress bar first; the server enforces the seat, the
     *  hall, and a 60s cooldown, then restores mood/energy. Merit (v7):
     *  +1 only once per 3 minutes (a separate merit cooldown, so ~20
     *  merit/hour max from chanting); a chant inside that window still
     *  restores mood/energy, it just grants no merit. */
    chant() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (this.live.scene !== 'hall')
            return (0, exports.no)('Bạn phải ở trong chánh điện để tụng kinh.');
        if ((0, world_js_1.hallCushionAt)(this.live.x, this.live.y) < 0)
            return (0, exports.no)('Hãy ngồi lên một bồ đoàn để tụng kinh.');
        if ((S.flags.chant || 0) > this.now())
            return (0, exports.no)('Bạn vừa tụng xong, nghỉ một lát đã.');
        S.flags.chant = this.now() + world_js_1.TEMPLE.chantCooldownMs;
        this.addStat('mood', world_js_1.TEMPLE.chantMood);
        this.addStat('energy', world_js_1.TEMPLE.chantEnergy);
        let meritMsg = '';
        if ((S.flags.chantMerit || 0) <= this.now()) {
            S.flags.chantMerit = this.now() + world_js_1.TEMPLE.chantMeritCooldownMs;
            S.merit = (S.merit || 0) + world_js_1.TEMPLE.chantMerit;
            meritMsg = ', công đức +1';
        }
        this.event('chant', 'hall');
        return (0, exports.ok)('Tụng kinh xong, tâm an (+' + world_js_1.TEMPLE.chantMood + ' tinh thần, +' + world_js_1.TEMPLE.chantEnergy + ' năng lượng' + meritMsg + ').');
    }
    /** Stand up from a cushion in the hall (2026-12-06, sit/stand).
     *  The player must be seated — standing on a cushion tile in the
     *  hall. Moves them to a nearby free floor tile (not a cushion, not
     *  a fixed tile, walkable), so they can walk again. Prefers the tile
     *  just south of the cushion (toward the exit / open floor), then
     *  the other neighbours. The seat frees as soon as they leave it
     *  (occupancy is position-based, via hallCushionAt). */
    standUp() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (this.live.scene !== 'hall')
            return (0, exports.no)('Bạn không ở trong chánh điện.');
        const seat = (0, world_js_1.hallCushionAt)(this.live.x, this.live.y);
        if (seat < 0)
            return (0, exports.no)('Bạn đang đứng, không ngồi trên bồ đoàn nào.');
        const c = world_js_1.HALL.cushions[seat];
        // Neighbours of the cushion, south first (toward the exit).
        const dirs = [
            [0, 1], [0, -1], [1, 0], [-1, 0],
            [1, 1], [-1, 1], [1, -1], [-1, -1],
        ];
        for (const [dx, dy] of dirs) {
            const hx = c[0] + dx, hy = c[1] + dy;
            if (hx < 0 || hy < 0 || hx >= world_js_1.HALL.W || hy >= world_js_1.HALL.H)
                continue;
            if (world_js_1.HALL.fixed[`${hx},${hy}`])
                continue;
            if ((0, world_js_1.hallCushionAt)(hx + 1.5, hy + 1.5) >= 0)
                continue;
            const sx = hx + 1.5, sy = hy + 1.5;
            if (!(0, world_js_1.canStandApprox)(sx, sy, 0.26, 'hall'))
                continue;
            this.navT = null;
            this.setPos(sx, sy, 'hall');
            return (0, exports.ok)('Bạn đứng dậy khỏi bồ đoàn.');
        }
        return (0, exports.no)('Không có chỗ trống để đứng dậy.');
    }
    /** Donate to the temple (cúng dường) in the hall or at the temple (the
     *  temple area, Z25/Z35 — v8: the two zones are one complex). The
     *  amount must be one of the server-whitelisted options — a
     *  client-chosen sum is refused, so merit can never be bought for an
     *  arbitrary amount. (Named donateTemple: donate() is the fame
     *  donation — 500k = +5 fame.) */
    donateTemple(a) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (this.live.scene !== 'hall' && !(0, world_js_1.isTempleZone)(this.myZone()))
            return (0, exports.no)('Bạn phải ở chùa mới cúng dường được.');
        if (!world_js_1.TEMPLE.donateOptions.includes(a))
            return (0, exports.no)('Số tiền cúng dường không hợp lệ.');
        const paid = this.spend(a, 'donate', 'temple');
        if (!paid.ok)
            return paid;
        // Merit (v7): 1 merit per 20.000 ₫ — so the 10k option grants 0.5
        // merit and the 50k option 2.5 (merit is a float; the exchange
        // below needs a whole 10). The options themselves are unchanged.
        const merit = (a / 20000) * world_js_1.TEMPLE.meritPer20k;
        S.merit = (S.merit || 0) + merit;
        this.event('donate', 'temple');
        return (0, exports.ok)('Cúng dường ' + (0, constants_js_1.fm)(a) + ', công đức +' + merit + '.');
    }
    /** Burn incense (thắp hương) in the hall or at the temple/pagoda (the temple area, Z25/Z35). */
    burnIncense() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (this.live.scene !== 'hall' && !(0, world_js_1.isTempleZone)(this.myZone()))
            return (0, exports.no)('Bạn phải ở chùa mới thắp hương được.');
        const paid = this.spend(world_js_1.TEMPLE.incenseCost, 'incense', 'temple');
        if (!paid.ok)
            return paid;
        this.addStat('mood', world_js_1.TEMPLE.incenseMood);
        this.event('incense', 'temple');
        return (0, exports.ok)('Thắp hương cầu an, tâm trạng +' + world_js_1.TEMPLE.incenseMood + '.');
    }
    /** Ring the temple bell (thỉnh chuông) at the bell tower (Z35, city — v8: the tower moved down to the lower zone). */
    ringBell() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (this.live.scene !== 'city' || !(0, world_js_1.isTempleZone)(this.myZone()))
            return (0, exports.no)('Bạn phải đứng ở chùa mới thỉnh chuông được.');
        if ((S.flags.bell || 0) > this.now())
            return (0, exports.no)('Chuông vừa thỉnh, đợi một lát đã.');
        S.flags.bell = this.now() + world_js_1.TEMPLE.bellCooldownMs;
        this.addStat('mood', world_js_1.TEMPLE.bellMood);
        this.event('bell', 'temple');
        return (0, exports.ok)('Tiếng chuông vang xa, tâm an +' + world_js_1.TEMPLE.bellMood + '.');
    }
    /** Exchange merit for luck (v7): 10 merit = 1 REAL hour of luck.
     *  Server-side validation (merit ≥ 10, deduct 10, luckUntil = now +
     *  1h). Must be at the temple (hall or the temple area, Z25/Z35).
     *  The luck buff persists
     *  across reloads (luckUntil is in the save). Re-exchanging while
     *  lucky is allowed — it extends the buff from now (not stacked). */
    exchangeLuck() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (this.live.scene !== 'hall' && !(0, world_js_1.isTempleZone)(this.myZone()))
            return (0, exports.no)('Bạn phải ở chùa mới đổi công đức được.');
        const merit = S.merit || 0;
        if (merit < world_js_1.TEMPLE.luckCost)
            return (0, exports.no)('Cần ' + world_js_1.TEMPLE.luckCost + ' công đức để đổi 1 giờ may mắn (bạn có ' + merit + ').');
        S.merit = merit - world_js_1.TEMPLE.luckCost;
        S.luckUntil = this.now() + world_js_1.TEMPLE.luckMs;
        this.event('luck', 'temple');
        return (0, exports.ok)('Đã đổi ' + world_js_1.TEMPLE.luckCost + ' công đức lấy 1 giờ may mắn! 🍀');
    }
    /** Bow to the Lady Buddha (Lễ Phật, v7): +2 mood, free, 60s cooldown.
     *  No merit — merit comes only from donate/chant. Must stand in the
     *  temple area (Z35, city, v8: the statue moved down to the lower
     *  zone); the POI act only shows near the statue. */
    bowBuddha() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (this.live.scene !== 'city' || !(0, world_js_1.isTempleZone)(this.myZone()))
            return (0, exports.no)('Bạn phải đứng trước tượng Phật Bà mới lễ được.');
        if ((S.flags.bow || 0) > this.now())
            return (0, exports.no)('Bạn vừa lễ xong, nghỉ một lát đã.');
        S.flags.bow = this.now() + world_js_1.TEMPLE.bowCooldownMs;
        this.addStat('mood', world_js_1.TEMPLE.bowMood);
        this.event('bow', 'temple');
        return (0, exports.ok)('Lễ Phật Bà, tâm an +' + world_js_1.TEMPLE.bowMood + '.');
    }
    // ── Room decoration (HTML SRV.placeDeco / moveDeco / removeDeco
    // L1194-1206 + footprint / occupied) ─────────────────────────────────
    // B4 (G-1.1): the HTML HAS real sim mechanics here (not UI-only) —
    // cap, ownership, bounds, and collision against the fixed furniture
    // + other placed deco + the exit tiles — so they are ported verbatim
    // (same refusal strings). Deco ids are uid('d') like the HTML.
    /** HTML footprint (L1189): ROOM cells a rotated item covers. */
    decoFootprint(item, x, y, rot = 0) {
        const d = items_js_1.ITEMS[item];
        if (!d)
            return [];
        const w = rot % 2 ? (d.d ?? 1) : (d.w ?? 1);
        const dd = rot % 2 ? (d.w ?? 1) : (d.d ?? 1);
        const c = [];
        for (let i = 0; i < w; i++)
            for (let j = 0; j < dd; j++)
                c.push((x + i) + ',' + (y + j));
        return c;
    }
    /** HTML occupied() (L1192): fixed furniture + placed deco + exit tiles. */
    decoOccupied(except) {
        const S = this.s;
        const o = {};
        for (const k in world_js_1.ROOM.fixed)
            o[k] = 1;
        if (S)
            for (const d of S.home.deco) {
                if (d.id !== except)
                    for (const k of this.decoFootprint(d.item, d.x, d.y, d.rot))
                        o[k] = 1;
            }
        o[world_js_1.ROOM.exit[0] + ',0'] = 1;
        o[world_js_1.ROOM.exit[0] + ',1'] = 1;
        return o;
    }
    /** HTML SRV.placeDeco (L1194). */
    placeDeco(item, x, y, rot = 0) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (S.home.locked)
            return (0, exports.no)('Phòng bị khóa.');
        if (!this.has(item))
            return (0, exports.no)('Bạn không có món này trong túi.');
        if (S.home.deco.length >= this.decoCap())
            return (0, exports.no)('Phòng đã đầy (tối đa ' + this.decoCap() + ' món).');
        const cells = this.decoFootprint(item, x, y, rot), occ = this.decoOccupied();
        for (const k of cells) {
            const [a, b] = k.split(',').map(Number);
            if (a < 0 || b < 0 || a >= world_js_1.ROOM.W || b >= world_js_1.ROOM.H)
                return (0, exports.no)('Vật phẩm vượt ngoài phòng.');
            if (occ[k])
                return (0, exports.no)('Vị trí bị chặn.');
        }
        this.takeItem(item);
        S.home.deco.push({ id: (0, constants_js_1.uid)('d'), item, x, y, rot });
        return (0, exports.ok)('Đã đặt ' + items_js_1.ITEMS[item].n + '.');
    }
    /** HTML SRV.moveDeco (L1201). */
    moveDeco(id, x, y, rot) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const d = S.home.deco.find(z => z.id === id);
        if (!d)
            return (0, exports.no)('Không tìm thấy.');
        const occ = this.decoOccupied(id);
        for (const k of this.decoFootprint(d.item, x, y, rot)) {
            const [a, b] = k.split(',').map(Number);
            if (a < 0 || b < 0 || a >= world_js_1.ROOM.W || b >= world_js_1.ROOM.H || occ[k])
                return (0, exports.no)('Vị trí bị chặn.');
        }
        d.x = x;
        d.y = y;
        d.rot = rot;
        return (0, exports.ok)();
    }
    /** HTML SRV.removeDeco (L1206). */
    removeDeco(id) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const d = S.home.deco.find(z => z.id === id);
        if (!d)
            return (0, exports.no)('Không tìm thấy.');
        S.home.deco = S.home.deco.filter(z => z !== d);
        this.addItem(d.item);
        return (0, exports.ok)('Đã cất ' + items_js_1.ITEMS[d.item].n + ' vào túi.');
    }
    /** Read-only room snapshot for the decorate / wardrobe panels
     * (query 'roomState'): placed deco + owned clothes + current look +
     * current appearance. The wardrobe panel draws the avatar from the
     * appearance (2026-12-08 panel fix) — the look alone cannot carry the
     * creation screen's hair styles / colours / faces. */
    roomSnapshot() {
        const S = this.s;
        return {
            deco: S ? S.home.deco.map(d => ({ ...d })) : [],
            wardrobe: S ? [...S.wardrobe] : [],
            look: S ? { ...S.look } : { ...clothes_js_1.DEFAULT_LOOK },
            appearance: S
                ? (0, appearance_js_1.normalizeAppearance)(S.appearance)
                : { ...appearance_js_1.DEFAULT_APPEARANCE, face: { ...appearance_js_1.DEFAULT_APPEARANCE.face }, top: { ...appearance_js_1.DEFAULT_APPEARANCE.top }, bottom: { ...appearance_js_1.DEFAULT_APPEARANCE.bottom } },
        };
    }
    // ── Inventory Helpers (HTML L760-772) ────────────────────────────────────
    has(id, q = 1) {
        return this.s ? (this.s.inv[id] || 0) >= q : false;
    }
    /** Anti-clone (2026-12-03): `bound` = how many of the added units were
     * paid for with locked money. Bound units cannot be gifted/traded;
     * selling one to an NPC pays the proceeds back into locked. */
    addItem(id, q = 1, bound = 0) {
        const S = this.s;
        if (!S)
            return;
        S.inv[id] = (S.inv[id] || 0) + q;
        if (bound > 0) {
            S.boundInv = S.boundInv || {};
            S.boundInv[id] = Math.min(S.inv[id], (S.boundInv[id] || 0) + bound);
        }
        if (q > 0)
            this.changed();
    }
    /** Anti-clone (2026-12-03): take `q` units and report how many of them
     * were bound. Uniform convention: takes consume UNBOUND units first,
     * bound last (player-friendly — using a bound item never wastes a free
     * one, and a bound unit can never convert into free money this way).
     * pool 'unbound' refuses when the unbound count is short — the
     * trade/gift paths use it so a bound unit can never be sent. */
    takeCount(id, q = 1, pool = 'any') {
        const S = this.s;
        if (!S)
            return { ok: false, bound: 0 };
        const have = S.inv[id] || 0;
        if (have < q)
            return { ok: false, bound: 0 };
        const boundHave = this.boundOf(id);
        const unboundHave = have - boundHave;
        if (pool === 'unbound' && unboundHave < q)
            return { ok: false, bound: 0 };
        // Unbound first: bound units are taken only when unbound runs out.
        const boundTaken = Math.max(0, q - unboundHave);
        S.inv[id] -= q;
        if (S.inv[id] <= 0)
            delete S.inv[id];
        if (boundTaken > 0 && S.boundInv) {
            S.boundInv[id] = Math.max(0, (S.boundInv[id] || 0) - boundTaken);
            if (S.boundInv[id] <= 0)
                delete S.boundInv[id];
        }
        this.changed();
        return { ok: true, bound: boundTaken };
    }
    takeItem(id, q = 1, pool = 'any') {
        return this.takeCount(id, q, pool).ok;
    }
    useItem(id) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const it = items_js_1.ITEMS[id];
        if (!it || !it.fx)
            return (0, exports.no)('Không dùng được vật phẩm này.');
        if (!this.takeItem(id))
            return (0, exports.no)('Bạn không có vật phẩm này.');
        for (const [k, v] of Object.entries(it.fx))
            this.addStat(k, v);
        this.event(it.c === 'drink' ? 'drink' : 'eat', id);
        return (0, exports.ok)('Đã dùng ' + it.n + '.');
    }
    // ── Skill & Job Levels (HTML L856-875) ───────────────────────────────────
    lvObj(o, k) {
        return o[k] || (o[k] = { lv: 1, xp: 0 });
    }
    skillLv(skill) {
        const S = this.s;
        if (!S)
            return 1;
        return this.lvObj(S.skills, skill).lv;
    }
    jobLv(job) {
        const S = this.s;
        if (!S)
            return 1;
        return this.lvObj(S.jobs, job).lv;
    }
    charLv() {
        const S = this.s;
        if (!S)
            return 1;
        // HTML SRV.charLv: 1 + floor(sqrt(charXp / 25)) — the ONLY player level
        // in the game (per-job levels are separate). P1 uses this for the room
        // schema; no formula was invented.
        return 1 + Math.floor(Math.sqrt(S.charXp / 25));
    }
    addXpTo(o, k, amt, label) {
        const r = this.lvObj(o, k);
        if (r.lv >= jobs_js_1.MAXLV)
            return;
        r.xp += amt;
        while (r.lv < jobs_js_1.MAXLV && r.xp >= (0, jobs_js_1.xpNeed)(r.lv)) {
            r.xp -= (0, jobs_js_1.xpNeed)(r.lv);
            r.lv++;
            this.note(label + ' lên cấp ' + r.lv + '!', 'good');
        }
    }
    // HTML SRV.grantXp(job, base, inst): XP with a fatigue factor + an
    // idempotency key for one-off grants. P0's flat grantXp(skill, amount)
    // did not exist in the HTML — replaced, not kept.
    grantXp(job, base, inst) {
        const S = this.s;
        if (!S)
            return 0;
        if (inst) {
            if (S.xpDone[inst])
                return 0;
            S.xpDone[inst] = 1;
        }
        const sk = jobs_js_1.JOBS[job] ? jobs_js_1.JOBS[job].skill : job;
        const f = (0, constants_js_1.clamp)(1 - Math.max(0, (S.fat[sk] || 0) - 6) * 0.08, 0.3, 1);
        S.fat[sk] = (S.fat[sk] || 0) + 2;
        const x = Math.max(1, Math.round(base * f));
        if (jobs_js_1.JOBS[job])
            this.addXpTo(S.jobs, job, x, jobs_js_1.JOBS[job].n);
        this.addXpTo(S.skills, sk, Math.max(1, Math.round(x * 0.7)), 'Kỹ năng ' + jobs_js_1.SKILLS[sk]);
        S.charXp += x;
        return x;
    }
    skillMul(sk) {
        return 1 + 0.03 * (this.skillLv(sk) - 1);
    }
    // ── Fame & Buffs (HTML L814-835) ──────────────────────────────────────────
    // P-CHAINS2: 6 fame ranks with permanent buy/sell perks; stacking rule is
    // MAX with the 7-day catch buff, never added. P4 reuses these for the
    // market/shop; P2 needs them for buyPrice (sellNPC).
    fameRank(f) {
        const S = this.s;
        const fame = f == null ? (S?.fame || 0) : f;
        const ranks = [0, 10, 30, 60, 100, 150];
        let r = 0;
        for (let i = 0; i < ranks.length; i++)
            if (fame >= ranks[i])
                r = i;
        return r;
    }
    famePerk(f) {
        const r = this.fameRank(f);
        // P4 FIX (P2 bug): the sell perks were [0,.01,.02,.03,.04,.06] — the
        // HTML FAME_RANKS (L814) are sell 0 / 0 / .02 / .03 / .05 / .06
        // (rank 10 gives NO sell bonus; rank 100 gives .05, not .04).
        return { buy: [0, .02, .04, .06, .08, .10][r], sell: [0, 0, .02, .03, .05, .06][r] };
    }
    /** HTML SRV.buffStrength (L803): one random buff, decaying over 7 days.
     * P4 FIX: the P1/P2 version mapped the call-site kind ('buy') to the buff
     * type ('discount') and hardcoded .15/.10 — but price()/freshPrice() call
     * with 'discount', which matched NOTHING, so the discount buff NEVER
     * applied in the FS. The HTML takes the buff TYPE directly and reads
     * S.buff.base (set at catch: .15 discount/sellup, .10 haggle). Mirrored
     * here, including the HTML's expiry side effect (buff := null + note). */
    buffStrength(type) {
        const S = this.s;
        if (!S || !S.buff)
            return 0;
        const el = this.day() - S.buff.dayStart;
        if (el >= 7) {
            S.buff = null;
            this.note('✨ Hiệu ứng danh vọng đã hết.', 'info');
            return 0;
        }
        if (type && S.buff.type !== type)
            return 0;
        return S.buff.base * Math.max(0, 1 - el / 7);
    }
    /** HTML SRV.bump (L777): demand drift, clamped [0.8, 1.35]. */
    bump(id, v) {
        const S = this.s;
        if (!S)
            return;
        S.demand[id] = (0, constants_js_1.clamp)((S.demand[id] || 1) * (1 + v), .8, 1.35);
    }
    // ── NPC Sale Price (HTML SRV.buyPrice L780, sellNPC L838) ────────────────
    // buyPrice is what an NPC pays the player (pct of ref, demand-adjusted).
    // The 0.45× cap on 7 flippable items is the audit-fix for the luxury
    // arbitrage (late-game S2-2): fame-150 discount + haggle resale.
    buyPrice(id, pct) {
        const S = this.s;
        if (!S)
            return 0;
        if (id === 'moi')
            return 0; // bait is a no-cash fallback — never sellable
        if (['xehoi', 'f_beca', 'f_sonmai', 'f_golim', 'f_denchum', 'xemay', 'xedap'].includes(id))
            pct = Math.min(pct, constants_js_1.VEHICLE_RESALE_CAP);
        let p = Math.max(500, Math.round(items_js_1.ITEMS[id].p * pct * (S.demand[id] || 1) / 500) * 500);
        const s = Math.max(this.buffStrength('sellup'), this.famePerk().sell);
        if (s > 0)
            p = Math.round(p * (1 + s) / 500) * 500;
        return p;
    }
    sellNPC(id, q, pct) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const pb = this.paroleEarningBlock();
        if (pb)
            return pb;
        if (!this.has(id, q))
            return (0, exports.no)('Bạn không đủ ' + items_js_1.ITEMS[id].n + '.');
        const amt = this.buyPrice(id, pct) * q;
        // Anti-clone (2026-12-03): unbound units are taken first, so the
        // bound units sold are exactly takeCount's report. Bound proceeds
        // go back into LOCKED (otherwise the alt sells the item and trades
        // the cash — the same hole); unbound proceeds are free, as today.
        const taken = this.takeCount(id, q);
        if (!taken.ok)
            return (0, exports.no)('Bạn không đủ ' + items_js_1.ITEMS[id].n + '.');
        this.bump(id, -.004 * q);
        const boundAmt = Math.round(amt * taken.bound / q);
        const freeAmt = amt - boundAmt;
        if (boundAmt > 0)
            this.earnLocked(boundAmt, 'npc_buy', id);
        if (freeAmt > 0)
            this.earn(freeAmt, 'npc_buy', id);
        this.event('sell', id, q);
        return (0, exports.ok)('Bán được ' + (0, constants_js_1.fm)(amt) + '.');
    }
    /** Part B fix B8 (G-3.1): sell back to a SHOP at its own buyback rate
     * (HTML UI.shop L3532: SRV.sellNPC(k, 1, sh.buyback)). This is NOT the
     * 0.7 BUYER_PCT of the protocol sellNPC action — that rate belongs to
     * Chú Đạt / the market board (HTML L3701), and the dispatcher hardcodes
     * it server-side. The shop rate comes from SHOPS, never the client:
     * the shop must exist, carry a buyback rate, and actually sell the
     * item (the HTML sell tab only lists sh.items the player holds). */
    sellToShop(shopId, id, q) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const pb = this.paroleEarningBlock();
        if (pb)
            return pb;
        const sh = world_js_1.SHOPS[shopId];
        if (!sh)
            return (0, exports.no)('Không có cửa hàng này.');
        if (typeof sh.buyback !== 'number')
            return (0, exports.no)('Cửa hàng này không thu mua lại.');
        if (!(sh.items || []).includes(id))
            return (0, exports.no)('Cửa hàng này không thu mua món này.');
        return this.sellNPC(id, q, sh.buyback);
    }
    // ── Shop Price & Buying (HTML SRV.price L778, SRV.buy L826) ─────────────
    // price() is what the player PAYS at a shop: demand-adjusted ref, drink
    // +5% on sunny days, ×5 for the SHOPMUL5 furniture set, then the MAX of
    // the 7-day catch-buff discount and the fame buy perk (never added).
    price(id) {
        const S = this.s;
        if (!S)
            return 0;
        let m = S.demand[id] || 1;
        if (items_js_1.ITEMS[id].c === 'drink' && S.weather === 'sun')
            m *= 1.05;
        // Fishing tuning C10 (user order 2026-12-04): the shop floor is 500, not
        // 1000, so bait (ref 500) actually sells for 500₫. Moi is the only item
        // with ref < 2000, and no other item's discounted price can round below
        // 1000 at any plausible discount — so this changes nothing else.
        let p = Math.max(500, Math.round(items_js_1.ITEMS[id].p * m / 500) * 500);
        if (world_js_1.SHOPMUL5.has(id))
            p *= 5;
        const d = Math.max(this.buffStrength('discount'), this.famePerk().buy);
        if (d > 0)
            p = Math.max(500, Math.round(p * (1 - d) / 500) * 500);
        return p;
    }
    /** HTML SRV.freshPrice (L2168): morning-market buy price (1.15× ref). */
    freshPrice(id) {
        const S = this.s;
        if (!S)
            return 0;
        let p = Math.round(items_js_1.ITEMS[id].p * (S.demand[id] || 1) * 1.15 / 500) * 500;
        const d = Math.max(this.buffStrength('discount'), this.famePerk().buy);
        if (d > 0)
            p = Math.max(500, Math.round(p * (1 - d) / 500) * 500);
        return p;
    }
    /** HTML SRV.marketMul (L2165): morning +12% / midday 1.0 / late −8%. */
    marketMul() {
        const h = this.hour();
        return h >= 5 && h < 11 ? 1.12 : h < 17 ? 1 : .92;
    }
    /** HTML SRV.marketLabel (L2166): the market's time-of-day price label. */
    marketLabel() {
        const h = this.hour();
        return h >= 5 && h < 11 ? 'Chợ sáng: giá thu mua +12%' : h < 17 ? 'Giá thu mua bình thường' : 'Chợ chiều muộn: giá thu mua −8%';
    }
    buy(shopId, id, q = 1) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const sh = world_js_1.SHOPS[shopId];
        if (!sh || !(sh.items || []).includes(id))
            return (0, exports.no)('Cửa hàng không bán món này.');
        // P-SINKS: car / luxury-furniture gates.
        if (id === 'xehoi') {
            q = 1;
            if (this.has('xehoi'))
                return (0, exports.no)('Bạn đã có ô tô.');
            if (S.home.type !== 'owned' && S.home.type !== 'villa')
                return (0, exports.no)('Cần có nhà riêng trước (mua ở Môi giới Hưng).');
            if (!S.home.garage)
                return (0, exports.no)('Cần có gara ô tô trước (mua ở Môi giới Hưng, 25.000.000 ₫).');
            if (!this.has('xemay'))
                return (0, exports.no)('Cần đã có xe máy trước.');
        }
        if (['f_beca', 'f_sonmai', 'f_golim', 'f_denchum'].includes(id) && (S.home.type !== 'owned' && S.home.type !== 'villa'))
            return (0, exports.no)('Nội thất xa xỉ cần có nhà riêng mới bày được.');
        const need = this.price(id) * q;
        // Anti-clone (2026-12-03): snapshot the whole locked pool BEFORE the
        // spend (spend() draws cash first, then bank — cash-only would miss a
        // bank-funded burn). The locked-funded part becomes bound units.
        const lockedBefore = S.locked || 0;
        const r = this.spend(need, 'shop_buy', shopId + ':' + id);
        if (!r.ok)
            return r;
        const lockedBurned = Math.max(0, lockedBefore - (S.locked || 0));
        const boundUnits = lockedBurned > 0 ? Math.round(q * lockedBurned / need) : 0;
        this.bump(id, .004 * q);
        if (sh.eat && items_js_1.ITEMS[id].fx) {
            for (let i = 0; i < q; i++) {
                const it = items_js_1.ITEMS[id];
                for (const k in it.fx)
                    this.addStat(k, it.fx[k] || 0);
                this.event(it.c === 'drink' ? 'drink' : 'eat', id);
            }
            return (0, exports.ok)('Đã dùng ' + q + ' × ' + items_js_1.ITEMS[id].n + ' (' + (0, constants_js_1.fm)(need) + ').');
        }
        this.addItem(id, q, boundUnits);
        this.event('buy', id, q);
        return (0, exports.ok)('Đã mua ' + q + ' × ' + items_js_1.ITEMS[id].n + ' (' + (0, constants_js_1.fm)(need) + ').');
    }
    /** HTML SRV.buyCloth (L844): fame-gated clothing purchase. */
    buyCloth(id) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const c = clothes_js_2.CLOTHES[id];
        if (!c)
            return (0, exports.no)('Không có món này.');
        if (S.wardrobe.includes(id))
            return (0, exports.no)('Bạn đã có món này.');
        if (c.fame && (S.fame || 0) < c.fame)
            return (0, exports.no)('Cần danh vọng ≥ ' + c.fame + ' mới mua được ' + c.n + ' (bạn có ' + (S.fame || 0) + ').');
        const r = this.spend(c.p, 'shop_buy', 'cloth:' + id);
        if (!r.ok)
            return r;
        S.wardrobe.push(id);
        return (0, exports.ok)('Đã mua ' + c.n + '. Mặc trong Túi đồ → Tủ đồ.');
    }
    /** HTML SRV.equip (L850): wear an owned clothing item (null = take off). */
    equip(slot, id) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (id && !S.wardrobe.includes(id))
            return (0, exports.no)('Bạn chưa sở hữu món này.');
        // Shop accessories (2026-12-08): the slot must be a real clothing
        // slot and the item must belong to it — wearing a top id in the bag
        // slot (or any invented slot) would silently wipe the worn item
        // when syncClothingAppearance re-derives the look.
        if (!['top', 'bottom', 'acc', 'bag', 'shoes'].includes(slot))
            return (0, exports.no)('Ngăn đồ không hợp lệ.');
        if (id && clothes_js_2.CLOTHES[id]?.slot !== slot)
            return (0, exports.no)('Món này không mặc được ở ngăn này.');
        S.look[slot] = id || null;
        // Chibi (2026-12-08): keep the worn look in sync — the shirt / hat /
        // glasses the player just put on must show in-world, not just in the
        // wardrobe panel (the old charCanvas never drew acc at all).
        if (S.appearance)
            (0, appearance_js_1.syncClothingAppearance)(S.appearance, S.look);
        return (0, exports.ok)();
    }
    /** HTML SRV.setDesign (L854): wear an approved design licence (null = off). */
    setDesign(aid) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (aid && !S.licenses.includes(aid))
            return (0, exports.no)('Bạn chưa có giấy phép dùng thiết kế này.');
        const a = aid && S.assets.find(x => x.id === aid);
        if (a && a.status !== 'approved')
            return (0, exports.no)('Thiết kế chưa được duyệt hoặc đã bị gỡ.');
        S.look.design = aid || null;
        // Chibi (2026-12-08): the design id rides the Appearance, so the
        // presence sync carries it to every client (the renderer resolves
        // the id to its 16×16 grid from panelState.assets).
        if (S.appearance)
            S.appearance.design = aid || null;
        return (0, exports.ok)();
    }
    /** Chibi character creation (2026-12-08): apply the creation screen's
     *  BASIC patch to S.appearance. Free — basic features are not shop
     *  items. applyBasicAppearance validates every field against the basic
     *  sets and never touches the shop slots (hat, glasses, bag, prop,
     *  design), so re-opening creation cannot grant or wipe a bought item.
     *  The save + presence sync pick the new appearance up unchanged
     *  (serialize carries S.appearance; the room mirrors it as
     *  lookAppearance). */
    setBasicAppearance(patch) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        S.appearance = (0, appearance_js_1.applyBasicAppearance)(S.appearance, patch);
        return (0, exports.ok)('Đã lưu ngoại hình mới.');
    }
    /** HTML SRV.gossipActive (L824): the post-catch gossip window is open. */
    gossipActive() {
        const S = this.s;
        return !!S && S.gossipUntil > this.day();
    }
    /** Pet affection accessor (HTML SRV.petAff, L2244). P3 owns the pet systems. */
    petAff(id) {
        const S = this.s;
        if (!S)
            return { v: 0, day: 0, gained: 0, owned: false };
        if (!S.petAff)
            S.petAff = {};
        return S.petAff[id] || (S.petAff[id] = { v: 0, day: 0, gained: 0, owned: false });
    }
    // ── New State Factory (HTML SRV.newState, L631-655) ──────────────────────
    newState(name, look = {}) {
        const t0 = 7 * 60; // 07:00
        const normalizedLook = (0, clothes_js_2.normalizeLook)(look);
        this.live = { x: 0, y: 0, scene: 'city' }; // SRV.pos starts at the origin
        this.s = {
            ver: constants_js_1.SAVE_VERSION,
            flood: 0,
            ev: null,
            name,
            look: normalizedLook,
            appearance: (0, appearance_js_1.appearanceFromLook)(normalizedLook),
            id: (0, constants_js_1.uid)('u'),
            savedAt: 0,
            clock: t0,
            weather: 'sun',
            wxNext: t0 + 170,
            lastHr: Math.floor(t0 / 60),
            lastDay: 1,
            playSec: 0,
            cash: 0,
            bank: 0,
            till: 0,
            // Anti-clone (2026-12-03): the starter 500k is LOCKED — spendable,
            // not transferable. Set to startCash right below, after the post.
            locked: 0,
            ledger: [],
            base: { cash: 0, bank: 0, till: 0 },
            idem: {},
            idemQ: [],
            txn: 0,
            econ: { src: {}, snk: {} },
            econHist: [],
            stats: { hunger: 88, thirst: 88, energy: 95, health: 100, mood: 75, hygiene: 85, stamina: 100 },
            warn: {},
            charXp: 0,
            skills: {},
            jobs: {},
            fat: {},
            xpDone: {},
            inv: {},
            // Anti-clone (2026-12-03): per-item bound counts, parallel to inv.
            boundInv: {},
            wardrobe: ['tee_white', 'jeans_blue'],
            licenses: [],
            qi: [],
            daily: [],
            cnt: { ship: 0, serve: 0, cashier: 0, harvest: 0, fish: 0, crime: 0 },
            demand: {},
            farm: { plots: Array.from({ length: 8 }, () => ({ crop: null, prog: 0, water: 0 })), water: 0 },
            woodcut: {},
            ship: { orders: [], active: null, lastGen: 0 },
            contracts: [],
            postings: [],
            biz: {
                owned: false, name: 'Quán nhỏ', stock: {}, price: {}, open: true,
                staff: [], cands: [], rep: 1, log: [], sales: 0, rev: 0, cost: 0, wages: 0, dayRev: 0, upg: false,
            },
            mk: { listings: [] },
            assets: [],
            subs: [],
            reports: [],
            apts: 0,
            branch2: { owned: false },
            fameDonated: 0,
            merit: 0,
            luckUntil: 0,
            sponsorWeek: -1,
            lotto: { day: 0, tickets: [], drawnDay: 0, numbers: [], pending: null, lastResult: null },
            auctionWon: {},
            pawn: [],
            home: { type: 'rental', freeUntil: constants_js_1.BALAN_FREE_DAYS, arrears: 0, locked: false, deco: [], sublet: false, garage: false },
            wanted: { lvl: 0, playSec: 0, reason: '' },
            jail: null,
            arrestPending: null,
            parole: null,
            carry: null,
            hot: 0,
            crimeCd: {},
            tradeCd: {},
            crimeLog: [],
            social: { friends: [], blocked: [], rel: {} },
            petAff: {},
            petRespawn: [],
            petExtra: [],
            petRespawnSeq: 0,
            burg: { active: false, startPlaySec: 0, holdSec: 0, totalSec: 0, cap: 0, guarded: false, acc: 0, cdUntil: 0, report: 0, loss: 0 },
            thief: {
                active: true, mode: 'wander', x: 0, y: 0, crime: null, loot: 0,
                stolenPet: null, stolenMoped: null, fleeT: 0, farT: 0, cdUntil: 0,
                acc: 0, lvl: 5, catches: 0, burgLoss: 0, attempts: {}, successes: {},
            },
            fame: 0,
            buff: null,
            gossipUntil: 0,
            thiefLog: [],
            pos: { x: 0, y: 0, scene: 'city' },
            audit: [],
            bizBudget: Math.floor(constants_js_1.CFG.botBudgetPerDay / 2),
            mkBudget: constants_js_1.CFG.botBudgetPerDay - Math.floor(constants_js_1.CFG.botBudgetPerDay / 2),
            session: null,
            flags: {},
        };
        this.post({ from: 'sys', to: 'cash', gross: constants_js_1.CFG.startCash, type: 'start_cash', ref: 'new_character', idem: 'start_cash' });
        // Anti-clone (2026-12-03): the whole starter grant is locked — it
        // spends normally at NPCs/rent/fees but can never be traded or stolen.
        this.s.locked = constants_js_1.CFG.startCash;
        this.s.inv.banhmi = 1;
        this.genDailies();
        this.genPostings();
        this.genOrders(true);
        this.seedMarket();
        this.genCands();
        this.note('Chào mừng ' + name + '! Bạn nhận ' + (0, constants_js_1.fm)(constants_js_1.CFG.startCash) + ' tiền ảo khởi nghiệp.', 'good');
        this.resetWorld(); // P3: wild pets + mopeds (no RNG — deterministic from S)
        return this.s;
    }
    // ── Daily / Order / Market Generation ────────────────────────────────────
    // genDailies is P1 (quests). genPostings / genOrders are P2; seedMarket /
    // genCands are P4 (newState calls them).
    genDailies() {
        const S = this.s;
        if (!S)
            return;
        S.qi = S.qi.filter(q => !q.daily);
        const pool = world_js_1.DAILY.slice().sort(() => (0, constants_js_1.rnd)() - 0.5).slice(0, 3);
        pool.forEach(d => S.qi.push({ id: d.id, key: d.id + '@' + this.day(), state: 'active', p: 0, daily: true }));
        this.unlockQuests();
    }
    /** HTML genPostings (L1020): 4 job postings (waiter/cashier contracts). */
    genPostings() {
        const S = this.s;
        if (!S)
            return;
        const emp = ['Phở Gánh Bà Hoa', 'Bún Chả Ông Bảy', 'Siêu thị Sao Vàng', 'Quán TuấnCafe (người chơi)', 'Cà phê Phố Gốm', 'Tạp hóa Bà Tám'];
        S.postings = [];
        for (let i = 0; i < 4; i++) {
            const job = (0, constants_js_1.pick)(['waiter', 'cashier']);
            S.postings.push({ id: (0, constants_js_1.uid)('p'), employer: (0, constants_js_1.pick)(emp), job, wage: (0, constants_js_1.ri)(8, 14) * 1000, shifts: 3, minLv: job === 'waiter' ? 1 : (0, constants_js_1.ri)(1, 2) });
        }
    }
    /** HTML SRV.acceptPosting (L1030): take a job posting as a contract. */
    acceptPosting(id) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const p = S.postings.find(x => x.id === id);
        if (!p)
            return (0, exports.no)('Tin tuyển dụng đã đóng.');
        if (S.contracts.filter(c => c.status === 'active').length >= 2)
            return (0, exports.no)('Bạn chỉ giữ tối đa 2 hợp đồng cùng lúc.');
        if (S.contracts.some(c => c.status === 'active' && c.job === p.job))
            return (0, exports.no)('Bạn đang có hợp đồng cùng nghề.');
        if (this.jobLv(p.job) < p.minLv)
            return (0, exports.no)('Cần cấp nghề ' + p.minLv + '.');
        S.contracts.push({ id: (0, constants_js_1.uid)('ct'), employer: p.employer, job: p.job, wage: p.wage, left: p.shifts, total: p.shifts, status: 'active', day: this.day() });
        S.postings = S.postings.filter(x => x !== p);
        return (0, exports.ok)('Đã ký hợp đồng với ' + p.employer + '. Mỗi ca làm hoàn tất được thêm ' + (0, constants_js_1.fm)(p.wage) + '.');
    }
    /** HTML genOrders (L923): keep 4 available shipper orders. */
    genOrders(first = false) {
        const S = this.s;
        if (!S)
            return;
        const lv = this.jobLv('shipper');
        const from = (0, world_js_1.shipFrom)(), to = (0, world_js_1.shipTo)();
        if (!from.length || !to.length)
            return;
        if (!first)
            S.ship.orders = S.ship.orders.filter(o => o.state !== 'avail' || o.expires > this.now());
        const avail = S.ship.orders.filter(o => o.state === 'avail').length;
        let n = avail;
        while (n < 4) {
            const pa = (0, constants_js_1.pick)(from), pb = (0, constants_js_1.pick)(to);
            if (!pa || !pb)
                break;
            const a = (0, world_js_1.poiPos)(pa.key), b = (0, world_js_1.poiPos)(pb.key);
            if (!a || !b)
                continue;
            const dist = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
            const maxD = lv < 2 ? 60 : lv < 3 ? 85 : 130;
            if (dist > maxD || dist < 14)
                continue;
            const rush = lv >= 5 && (0, constants_js_1.rnd)() < .25;
            const tip = lv >= 3 && (0, constants_js_1.rnd)() < .5 ? (0, constants_js_1.ri)(2, 6) * 1000 : 0;
            const base = 5000 + Math.round(dist * 220) + (lv >= 2 ? 800 : 0);
            const fee = Math.round(base * (rush ? 1.7 : 1) / 100) * 100;
            const limit = Math.round(dist / (constants_js_1.CFG.walkSpeed * 0.9) * (rush ? .7 : 1) + 26);
            S.ship.orders.push({
                id: (0, constants_js_1.uid)('o'), from: pa.key, to: pb.key, fromName: pa.name, toName: pb.name,
                dist, fee, tip, rush, limit, state: 'avail', expires: this.now() + 9 * 60000,
            });
            n++;
        }
    }
    /** HTML SRV.takeOrder (L938): take an available order (shipper). */
    takeOrder(id) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const o = S.ship.orders.find(x => x.id === id);
        if (!o)
            return (0, exports.no)('Đơn hàng không còn.');
        if (S.ship.active)
            return (0, exports.no)('Bạn đang giao một đơn khác.');
        if (o.state !== 'avail')
            return (0, exports.no)('Đơn này đã có người nhận.');
        if (S.stats.energy <= 0)
            return (0, exports.no)(constants_js_1.STAT0_MSG.energy);
        if (S.stats.hunger <= 0)
            return (0, exports.no)(constants_js_1.STAT0_MSG.hunger);
        if (S.stats.energy < 8)
            return (0, exports.no)('Bạn quá mệt để giao hàng.');
        // Shipper time fix (user order 2026-12-05 "thời gian shipper đang ít
        // quá"): the genOrders limit counts ONLY the pickup→drop-off leg, so a
        // far pickup was impossible on foot (the 26s slack covers ~78 tiles;
        // the map is 80×48, a far pickup can be ~128 tiles / ~43s away). Add
        // the player's walk to the pickup into the limit at takeOrder time:
        // same Manhattan metric as genOrders' dist, same walkSpeed × 0.9
        // factor; the rush ×0.7 factor stays on the delivery leg only, the
        // +26s slack is unchanged. Only meaningful in the city scene — in the
        // room the live pos is room-scene coords, not world tiles, so there
        // the genOrders limit stands.
        const p = this.live.scene === 'city' ? (0, world_js_1.poiPos)(o.from) : null;
        if (p) {
            const d0 = Math.abs(p.x - this.live.x) + Math.abs(p.y - this.live.y);
            o.limit = Math.round(o.dist / (constants_js_1.CFG.walkSpeed * 0.9) * (o.rush ? 0.7 : 1) + d0 / (constants_js_1.CFG.walkSpeed * 0.9) + 26);
        }
        o.state = 'toPickup';
        o.t0 = this.now();
        S.ship.active = o.id;
        this.note('Đã nhận đơn: ' + o.fromName + ' → ' + o.toName + ' (' + (0, constants_js_1.fm)(o.fee) + ').', 'info');
        return (0, exports.ok)('Đã nhận đơn.');
    }
    /** HTML SRV.pickup (L947): collect the parcel at the pickup POI. */
    pickup() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const o = S.ship.orders.find(x => x.id === S.ship.active);
        if (!o || o.state !== 'toPickup')
            return (0, exports.no)('Không có đơn cần lấy hàng.');
        if (!this.nearPoi(o.from, 3.4))
            return (0, exports.no)('Chưa đến điểm lấy hàng.');
        o.state = 'toDrop';
        o.tp = this.now();
        this.note('Đã lấy hàng, giao đến ' + o.toName + '.', 'info');
        return (0, exports.ok)('Đã lấy hàng.');
    }
    /** HTML SRV.deliver (L952): deliver the parcel; pay is server-side. */
    deliver() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const pb = this.paroleEarningBlock();
        if (pb)
            return pb;
        const o = S.ship.orders.find(x => x.id === S.ship.active);
        if (!o || o.state !== 'toDrop')
            return (0, exports.no)('Không có đơn cần giao.');
        if (!this.nearPoi(o.to, 3.4))
            return (0, exports.no)('Chưa đến điểm giao hàng.');
        const el = (this.now() - o.t0) / 1000; // t0 is set by takeOrder before 'toDrop'
        if (el > o.limit) {
            this.failOrder('Quá thời gian giao hàng.');
            return (0, exports.no)('Quá thời gian giao hàng, đơn đã bị hủy.');
        }
        const minT = o.dist / (constants_js_1.CFG.walkSpeed * 2.4);
        if (el < minT)
            return (0, exports.no)('Đơn giao nhanh bất thường — hệ thống từ chối thanh toán.');
        const v = this.vehicle();
        const vm = v === 'xemay' ? 2 : v === 'xedap' ? 1.3 : v === 'xehoi' ? 2 : 1;
        // Luck (v7): orders pay +20% more while lucky (the fee-derived pay
        // ×1.20; the fast-delivery tip is unchanged).
        let pay = o.fee * this.eff() * this.skillMul('giaohang') * vm * (S.weather === 'rain' ? 1.25 : 1) * this.rushMul() * (this.isLucky() ? 1.2 : 1);
        const bonus = el < o.limit * .6 ? o.tip : 0;
        pay = Math.round((pay + bonus) / 100) * 100;
        this.earn(pay, 'wage:shipper', o.id, 'job:' + o.id);
        this.grantXp('shipper', 12 + (o.rush ? 8 : 0), 'x:' + o.id);
        this.event('ship', 'ok');
        this.event('anyjob', 'shipper');
        S.ship.orders = S.ship.orders.filter(x => x.id !== o.id);
        S.ship.active = null;
        this.genOrders();
        this.note('Giao hàng xong, nhận ' + (0, constants_js_1.fm)(pay) + (bonus ? ' (gồm thưởng nhanh ' + (0, constants_js_1.fm)(bonus) + ')' : '') + '.', 'good');
        return (0, exports.ok)('Giao hàng xong.', { pay });
    }
    /** HTML SRV.failOrder (L966): an active order failed — remove + regen. */
    failOrder(why) {
        const S = this.s;
        if (!S)
            return;
        if (S.ship.active) {
            S.ship.orders = S.ship.orders.filter(o => o.id !== S.ship.active);
            S.ship.active = null;
            this.genOrders();
        }
        this.changed();
        this.note('Đơn hàng thất bại: ' + why, 'warn');
    }
    /** HTML SRV.nearPoi (L2643): player is within r tiles of a POI. */
    nearPoi(key, r = 3.2) {
        if (this.live.scene !== 'city')
            return false;
        const p = (0, world_js_1.poiPos)(key);
        if (!p)
            return false;
        return Math.hypot(p.x - this.live.x, p.y - this.live.y) <= r;
    }
    // ── Phone-test batch (2026-12-02): touch rules ─────────────────────────
    // Plot actions need the player within 1.5 tiles of the plot centre and
    // water actions within 1.5 tiles of any water tile. The HTML has no
    // server-side check for these (single-player — the UI gate is the whole
    // rule); the FS is multiplayer, so the server enforces the same touch
    // rule the client shows, and a forged far-away action is refused
    // cleanly instead of applying.
    /** Player is within r tiles of plot i's centre (city scene only). */
    nearPlot(i, r = 1.5) {
        if (this.live.scene !== 'city')
            return false;
        const c = (0, world_js_1.farmPlotCentre)(i);
        if (!c)
            return false;
        return Math.hypot(c.x - this.live.x, c.y - this.live.y) <= r;
    }
    /** Player is within r tiles of any water tile (city scene only). */
    nearWater(r = 1.5) {
        if (this.live.scene !== 'city')
            return false;
        return (0, world_js_1.nearWater)(this.live.x, this.live.y, r);
    }
    // ── Farming (HTML L1034-1079) ─────────────────────────────────────────────
    /** HTML SRV.plant (L1034): sow a seed on plot i. */
    plant(i, crop) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (!this.nearPlot(i))
            return (0, exports.no)('Đứng gần thửa ruộng mới gieo hạt được.');
        if (S.stats.energy <= 0)
            return (0, exports.no)(constants_js_1.STAT0_MSG.energy);
        const p = S.farm.plots[i];
        if (!p || p.crop)
            return (0, exports.no)('Thửa ruộng đang có cây.');
        const c = jobs_js_1.CROPS[crop];
        if (this.jobLv('farmer') < c.lvl)
            return (0, exports.no)('Cần cấp Nông dân ' + c.lvl + ' để trồng ' + c.n + '.');
        if (!this.takeItem(c.seed))
            return (0, exports.no)('Bạn không có ' + items_js_1.ITEMS[c.seed].n + '.');
        Object.assign(p, { crop, prog: 0, water: 70, dryNoted: false });
        this.addStat('stamina', -4);
        return (0, exports.ok)('Đã gieo ' + c.n + '. Nhớ tưới nước!');
    }
    /** HTML SRV.water (L1042): water plot i (1 unit from the can, max 8). */
    water(i) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (!this.nearPlot(i))
            return (0, exports.no)('Đứng gần thửa ruộng mới tưới nước được.');
        if (S.stats.energy <= 0)
            return (0, exports.no)(constants_js_1.STAT0_MSG.energy);
        const p = S.farm.plots[i];
        if (!p || !p.crop)
            return (0, exports.no)('Chưa có cây để tưới.');
        if (p.prog >= 1)
            return (0, exports.no)('Cây đã chín, thu hoạch thôi!');
        // P-SYNCA (2026-11-30): watering costs 1 unit from the can (max 8,
        // refilled at a lake/pond). Manual watering in rain still fills to 100.
        if ((S.farm.water || 0) < 1)
            return (0, exports.no)('Hết nước tưới! Ra hồ/ao lấy nước (đứng gần mặt nước → nút 💧 Lấy nước).');
        S.farm.water--;
        p.water = 100;
        this.addStat('stamina', -3);
        this.addStat('thirst', -1);
        return (0, exports.ok)('Đã tưới nước. (Bình còn ' + (S.farm.water || 0) + '/8)');
    }
    /** HTML SRV.fetchWater (L1050): refill the can to 8 at any lake/pond.
     * Phone-test batch (2026-12-02): the server now enforces the touch
     * rule too — within 1.5 tiles of any water tile (nearWater), not just
     * the UI gate. HTML SRV has no check; the FS adds it so a forged
     * client cannot refill from across the map. */
    fetchWater() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (!S.farm)
            S.farm = { plots: Array.from({ length: 8 }, () => ({ crop: null, prog: 0, water: 0 })), water: 0 };
        if (!this.nearWater())
            return (0, exports.no)('Đứng gần mặt nước mới lấy nước được.');
        if ((S.farm.water || 0) >= 8)
            return (0, exports.ok)('Bình nước đã đầy (8/8).');
        S.farm.water = 8;
        return (0, exports.ok)('Đã lấy đầy nước (8/8) — đủ tưới cả 8 thửa một vòng.');
    }
    /** HTML SRV.harvest (L1058): harvest plot i (hunger 0 → half yield). */
    harvest(i) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const pb = this.paroleEarningBlock();
        if (pb)
            return pb;
        if (!this.nearPlot(i))
            return (0, exports.no)('Đứng gần thửa ruộng mới thu hoạch được.');
        if (S.stats.energy <= 0)
            return (0, exports.no)(constants_js_1.STAT0_MSG.energy);
        const p = S.farm.plots[i];
        if (!p || !p.crop || p.prog < 1)
            return (0, exports.no)('Cây chưa chín.');
        const c = jobs_js_1.CROPS[p.crop], lv = this.skillLv('trongtrot');
        let q = (0, constants_js_1.ri)(c.yield[0], c.yield[1]) + (lv >= 4 && (0, constants_js_1.rnd)() < .4 ? 1 : 0);
        if (S.stats.hunger <= 0)
            q = Math.max(1, Math.floor(q / 2)); // P-STATS0: đói 0 thu hoạch chỉ được một nửa
        this.addItem(p.crop, q);
        const id = 'h:' + (0, constants_js_1.uid)('x');
        this.grantXp('farmer', 6 + c.lvl * 2, id);
        // P-SYNCA: seed saving 30% — max 1 seed/harvest, same type, no duping
        // (1 seed in → ≤1 seed out, expected 0.3, so it cannot multiply seeds).
        let kept = '';
        if ((0, constants_js_1.rnd)() < .3) {
            this.addItem(c.seed, 1);
            kept = ' Giữ lại được 1 ' + items_js_1.ITEMS[c.seed].n + '!';
        }
        Object.assign(p, { crop: null, prog: 0, water: 0, dryNoted: false });
        this.addStat('stamina', -5);
        this.addStat('hunger', -2);
        this.event('harvest', c.n, q);
        this.event('anyjob', 'farmer');
        return (0, exports.ok)('Thu hoạch ' + q + ' × ' + c.n + '!' + kept + (S.stats.hunger <= 0 ? ' Đói quá nên chỉ thu được một nửa.' : ''));
    }
    // ── Jobs: Shifts (HTML L977-1019) ─────────────────────────────────────────
    // The minigames stay client-side interactions; the pay is computed here
    // server-side from the sim (client only sends the minigame result).
    /** HTML SRV.startShift (L977): open a shift session (waiter/cashier/worker). */
    startShift(job) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const pb = this.paroleEarningBlock();
        if (pb)
            return pb;
        if (S.stats.energy <= 0)
            return (0, exports.no)(constants_js_1.STAT0_MSG.energy);
        if (S.stats.hunger <= 0)
            return (0, exports.no)(constants_js_1.STAT0_MSG.hunger);
        if (S.stats.energy < 8)
            return (0, exports.no)('Bạn quá mệt để làm việc.');
        const lv = this.jobLv(job);
        let params;
        if (job === 'waiter')
            params = { tables: lv >= 4 ? 5 : lv >= 2 ? 4 : 3, customers: 6 + Math.min(lv, 4), patience: Math.max(9, 17 - lv), vip: lv >= 6 ? 1 : 0 };
        else if (job === 'cashier')
            params = { customers: 5, maxItems: lv >= 2 ? 5 : 3, bigNotes: lv >= 4 ? 1 : 0 };
        else if (job === 'worker')
            params = { items: 10 + Math.min(lv, 4) * 2, speed: Math.max(1.6, 2.8 - lv * .15) };
        else
            return (0, exports.no)('Nghề không hợp lệ.');
        const id = (0, constants_js_1.uid)('sh');
        const sess = { id, job, t0: this.now(), params };
        this.shifts.set(id, sess);
        this.sessionStart('shift', id);
        return (0, exports.ok)('', { inst: sess });
    }
    /** MP4: report one out-of-range minigame result to the room
     *  (telemetry `minigameAnomalies`). Detection only — the caller
     *  still clamps/refuses the value itself. */
    anomaly(kind) {
        this.cb.onAnomaly?.(kind);
    }
    /** HTML SRV.finishShift (L988): close a shift; pay from the sim. */
    finishShift(id, res) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const pb = this.paroleEarningBlock();
        if (pb)
            return pb;
        // MP4: a malformed result (the dispatcher normally refuses these
        // first via validateShiftRes) is refused here too — the old code
        // would have coerced it silently (res.served on null throws).
        if (typeof res !== 'object' || res === null || Array.isArray(res)) {
            this.anomaly('finishShift');
            return (0, exports.no)('Kết quả ca làm không hợp lệ.');
        }
        const s = this.shifts.get(id);
        if (!s)
            return (0, exports.no)('Phiên làm việc không tồn tại.');
        this.shifts.delete(id);
        this.sessionEnd('shift', id);
        const el = (this.now() - s.t0) / 1000;
        let pay = 0, xp = 0, good = 0;
        if (s.job === 'waiter') {
            // MP4: a counter above the session's max is an anomaly (a forged
            // result) — still clamped to the max, never paid above it.
            if ((res.served || 0) > s.params.customers || (res.tips || 0) > s.params.customers * (s.params.vip ? 1500 : 800))
                this.anomaly('finishShift');
            good = (0, constants_js_1.clamp)(Math.floor(res.served || 0), 0, s.params.customers);
            if (el < good * 3.5)
                return (0, exports.no)('Kết quả bị từ chối (hoàn thành quá nhanh).');
            const tips = (0, constants_js_1.clamp)(Math.floor(res.tips || 0), 0, good * (s.params.vip ? 1500 : 800));
            pay = good * (800 + this.jobLv('waiter') * 60) + tips;
            xp = good * 3;
            this.event('serve', 'ok', good);
        }
        else if (s.job === 'worker') {
            if ((res.correct || 0) > s.params.items)
                this.anomaly('finishShift');
            good = (0, constants_js_1.clamp)(Math.floor(res.correct || 0), 0, s.params.items);
            if (el < good * 1.2)
                return (0, exports.no)('Kết quả bị từ chối (hoàn thành quá nhanh).');
            pay = good * (450 + this.jobLv('worker') * 45);
            xp = good * 2;
            this.event('anyjob', 'worker');
            // P1-1 fix (2026-11-29): workshop materials no longer drop for sure —
            // only a 25% chance of 1 item when good>=3.
            const nm = (good >= 3 && (0, constants_js_1.rnd)() < .25) ? 1 : 0;
            for (let i = 0; i < nm; i++)
                this.addItem((0, constants_js_1.pick)(['go', 'go', 'vai', 'kim']));
            if (nm)
                this.note('Nhận ' + nm + ' nguyên liệu từ xưởng (xem Túi đồ).', 'good');
        }
        else {
            if ((res.correct || 0) > s.params.customers)
                this.anomaly('finishShift');
            good = (0, constants_js_1.clamp)(Math.floor(res.correct || 0), 0, s.params.customers);
            if (el < good * 4.5)
                return (0, exports.no)('Kết quả bị từ chối (hoàn thành quá nhanh).');
            // P-CHAINS (2026-11-30): cashier pay = good×(1500+lv×200)×1.05^lv
            // (BOTH buffs — the user correction "ngu ngân" = CASHIER, not fisherman).
            pay = good * (1500 + this.jobLv('cashier') * 200) * Math.pow(1.05, this.jobLv('cashier'));
            xp = good * 3;
            this.event('cashier', 'ok', good);
        }
        const sk = jobs_js_1.JOBS[s.job].skill;
        pay = Math.round(pay * this.eff() * this.skillMul(sk) / 100) * 100;
        let ct = ''; // job contract: extra wage per shift
        const c = S.contracts.find(k => k.status === 'active' && k.job === s.job);
        if (c && good > 0) {
            const w = c.wage;
            this.earn(w, 'wage:contract', c.id, 'ct:' + c.id + ':' + id);
            c.left--;
            ct = ' +' + (0, constants_js_1.fm)(w) + ' lương hợp đồng';
            if (c.left <= 0) {
                c.status = 'done';
                this.note('Hoàn thành hợp đồng với ' + c.employer + '!', 'good');
                S.charXp += 20;
            }
        }
        if (pay > 0)
            this.earn(pay, 'wage:' + s.job, id, 'job:' + id);
        const x = this.grantXp(s.job, xp + 4, 'x:' + id);
        this.addStat('energy', -5);
        this.addStat('hunger', -3);
        this.addStat('thirst', -4);
        if (good > 0)
            this.event('anyjob', s.job);
        return (0, exports.ok)('Hết ca! ' + good + ' lượt đạt · +' + (0, constants_js_1.fm)(pay) + ct + ' · +' + x + ' XP', { pay });
    }
    // ── Fishing (HTML startCast L1082, finishCast L1094) ─────────────────────
    // The rhythm interaction is client-side; the catch/pay outcome is computed
    // here server-side from the sim (client sends the hit flag).
    /** HTML SRV.startCast (L1082): start a fishing cast (needs rod + bait).
     * Phone-test batch (2026-12-02): the server now enforces the touch
     * rule too — within 1.5 tiles of any water tile (nearWater). HTML SRV
     * has no check; the FS adds it so a forged client cannot cast from
     * across the map. The check sits AFTER the rod/bait/stat refusals so
     * their messages keep their existing wording. */
    startCast() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const pb = this.paroleEarningBlock();
        if (pb)
            return pb;
        if (!this.has('cancau'))
            return (0, exports.no)('Bạn cần cần câu.');
        if (!this.has('moi'))
            return (0, exports.no)('Bạn cần mồi câu (chế từ cá rô).');
        if (S.stats.energy <= 0)
            return (0, exports.no)(constants_js_1.STAT0_MSG.energy);
        if (S.stats.hunger <= 0)
            return (0, exports.no)(constants_js_1.STAT0_MSG.hunger);
        if (S.stats.energy < 6)
            return (0, exports.no)('Bạn quá mệt.');
        if (!this.nearWater())
            return (0, exports.no)('Đứng gần mặt nước mới câu cá được.');
        this.takeItem('moi');
        const id = (0, constants_js_1.uid)('c');
        this.casts.set(id, { t0: this.now() });
        this.sessionStart('cast', id);
        // Fishing redesign (2026-12-03): the canonical fisher level is
        // jobLv('fisher'). grantXp('fisher', x) gives only 0.7x to the cauca
        // skill, so skillLv('cauca') runs behind jobLv('fisher') and must not
        // be returned here — the client sizes its zone/needle/gold from this
        // lv, and the server pool below uses the same jobLv, so both agree.
        // Luck (v7): the client widens the green zone ×1.20 while lucky.
        return (0, exports.ok)('', { id, lv: this.jobLv('fisher'), lucky: this.isLucky() });
    }
    /** HTML SRV.finishCast (L1094): resolve a cast (hit = client rhythm hit).
     * Fishing redesign (2026-12-03, user spec; rates revised 2026-12-04):
     * the pool is picked LEVEL-first (pickFishLevel: green zone — own 40%,
     * lv+1 5%, remaining 55% split among ALL lower levels by total w;
     * lv1 → 95% own / 5% lv2, lv7 → 45% own / 55% lower; lv clamped to
     * [1,7] so lv8+ fishes the lv7 rule), then one fish within that level
     * by w weight (pickFishInLevel) — two rnd() draws, level first, fish
     * second. `gold` (optional, client-reported): a hit in the gold zone
     * draws its own level (pickGoldLevel: 50% own / 50% lv+1; lv7 always
     * own). The client decides gold, same trust model as the existing
     * client-reported `hit`: the server never sees the zone. A miss
     * ignores gold. */
    finishCast(id, hit, gold) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const c = this.casts.get(id);
        if (!c)
            return (0, exports.no)('Lượt câu không tồn tại.');
        this.casts.delete(id);
        this.sessionEnd('cast', id);
        const el = this.now() - c.t0;
        if (el < 1800)
            return (0, exports.no)('Câu quá nhanh, cá chưa kịp cắn.');
        // HTML: the break only removes the rod + notes — the cast STILL resolves
        // (a hit still catches a fish). P2 first wrote this as an early return,
        // which skipped the fish-pick draw and desynced the RNG stream after
        // the first break (fish-hour identity failed: caro 270/111 vs 264/117).
        if ((0, constants_js_1.rnd)() < 1 / 200 && this.takeItem('cancau'))
            this.note('Cần câu của bạn đã gãy! Mua cần mới ở Chòi Chú Sáu.', 'warn');
        if (!hit) {
            this.addStat('energy', -1);
            return (0, exports.ok)('Cá thoát mất rồi…', { fish: null });
        }
        const lv = (0, constants_js_1.clamp)(this.jobLv('fisher'), 1, 7);
        // Gold draws its own level (50% own / 50% lv+1; lv7 always own), so
        // both paths consume two draws (level + in-level fish).
        const targetLv = gold ? (0, jobs_js_1.pickGoldLevel)(lv, constants_js_1.rnd) : (0, jobs_js_1.pickFishLevel)(lv, constants_js_1.rnd);
        const f = (0, jobs_js_1.pickFishInLevel)(targetLv, constants_js_1.rnd);
        this.addItem(f.id);
        this.grantXp('fisher', 5 + Math.floor(items_js_1.ITEMS[f.id].p / 12000), 'x:' + id);
        this.addStat('energy', -2);
        this.addStat('stamina', -3);
        this.event('fish', f.id);
        this.event('anyjob', 'fisher');
        return (0, exports.ok)('Câu được ' + items_js_1.ITEMS[f.id].n + '!', { fish: f.id });
    }
    // ── Woodcutting (2026-12-10, user order "Tạo khu rừng và game nhỏ của
    // chặt gỗ đi") ──────────────────────────────────────────────────────────
    // The axe-drop interaction is client-side (log slides, tap to drop);
    // the session/tree/wood outcome is computed here server-side from the
    // sim, following the startCast/finishCast pattern. Trees are PER-SIM
    // (each player's Sim has its own copy of the 8 Z05 pines — the wild-pets
    // pattern, NOT a globally shared forest). A tree takes CHOP_PER_TREE
    // successful chops, then becomes a stump and regrows after
    // REGROW_GAME_MIN game-minutes (1 game day on S.clock).
    /** One tree's state. Lazily regrows an expired stump (left back to 3)
     *  so every reader sees the same state; a corrupt record (left ≤ 0 with
     *  no stump time) is treated as freshly felled. */
    woodTreeState(treeId) {
        const S = this.s;
        if (!S)
            return { left: woodcut_js_1.CHOP_PER_TREE, isStump: false, regrowInMin: 0 };
        if (!S.woodcut)
            S.woodcut = {};
        const rec = S.woodcut[treeId] || (S.woodcut[treeId] = { left: woodcut_js_1.CHOP_PER_TREE, stumpUntil: 0 });
        if (rec.stumpUntil > 0 && S.clock >= rec.stumpUntil) {
            rec.left = woodcut_js_1.CHOP_PER_TREE;
            rec.stumpUntil = 0;
        }
        if (rec.left <= 0 && rec.stumpUntil <= 0) {
            rec.left = 0;
            rec.stumpUntil = S.clock + woodcut_js_1.REGROW_GAME_MIN;
        }
        const isStump = rec.left <= 0 && rec.stumpUntil > 0;
        return {
            left: Math.max(0, rec.left),
            isStump,
            regrowInMin: isStump ? Math.max(0, Math.ceil(rec.stumpUntil - S.clock)) : 0,
        };
    }
    /** All 8 Z05 trees, for the client (rides farmSnapshot's `woodcut`
     *  field — see woodcutSnapshot below). */
    woodcutSnapshot() {
        const out = {};
        for (const t of world_js_1.CHOP_TREES)
            out[t.id] = this.woodTreeState(t.id);
        return out;
    }
    /** Start a chop on one Z05 pine. Mirrors startCast: parole block first,
     *  then the energy gate, then the touch rule — here city scene + Z05 +
     *  within 2 tiles of the tree centre (world x = 80 + lx, y = ly).
     *  Returns the chop session id + the canonical jobLv('woodcutter'),
     *  which the client uses to size its blue/gold marks (chopZoneHalf). */
    startChop(treeId) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const pb = this.paroleEarningBlock();
        if (pb)
            return pb;
        if (S.stats.energy <= 0)
            return (0, exports.no)(constants_js_1.STAT0_MSG.energy);
        if (this.live.scene !== 'city')
            return (0, exports.no)('Bạn phải ở trong thành phố mới chặt gỗ được.');
        if (this.myZone() !== 'Z05')
            return (0, exports.no)('Bạn phải đến Đồi Thông mới chặt gỗ được.');
        const tree = world_js_1.CHOP_TREES.find((t) => t.id === treeId);
        if (!tree)
            return (0, exports.no)('Không có cây thông này.');
        const o = (0, world_js_1.zoneOrigin)('Z05');
        const d = Math.hypot(o.x + tree.lx + 0.5 - this.live.x, tree.ly + 0.5 - this.live.y);
        if (d > 2)
            return (0, exports.no)('Đứng gần cây thông mới chặt được.');
        const st = this.woodTreeState(treeId);
        if (st.isStump)
            return (0, exports.no)('Cây này đã thành gốc, đợi nó mọc lại đã.');
        // A live session on the SAME tree: hand its id back instead of
        // refusing — the first reply may have been lost on a laggy link,
        // and refusing would deadlock the panel (server holds a session
        // the client never learned). A session on another tree refuses.
        for (const [sid, sess] of this.chops) {
            if (sess.treeId === treeId)
                return (0, exports.ok)('', { id: sid, lv: this.jobLv('woodcutter'), treeId });
            return (0, exports.no)('Bạn đang chặt gỗ rồi.');
        }
        const id = (0, constants_js_1.uid)('w');
        this.chops.set(id, { t0: this.now(), treeId });
        this.sessionStart('chop', id);
        return (0, exports.ok)('', { id, lv: this.jobLv('woodcutter'), treeId });
    }
    /** Resolve a chop (hit/perfect = the client mini-game's report).
     *  Minimum elapsed CHOP_MIN_MS (500 ms) since startChop — a forged
     *  instant finish is refused. Wood is computed SERVER-side with
     *  chopWood(hit, perfect, lv): a perfect claimed below Lv 3 is demoted
     *  to a normal 1-wood hit, a miss is always 0 — the client never sends
     *  a wood count. XP follows the fishing formula (chopXp: 5 XP for
     *  1 wood, 6 XP for a perfect 2-wood hit). On a hit the tree loses one
     *  chop; at 0 it becomes a stump until S.clock + REGROW_GAME_MIN. */
    finishChop(id, hit, perfect) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const c = this.chops.get(id);
        if (!c)
            return (0, exports.no)('Lượt chặt không tồn tại.');
        this.chops.delete(id);
        this.sessionEnd('chop', id);
        const el = this.now() - c.t0;
        if (el < woodcut_js_1.CHOP_MIN_MS)
            return (0, exports.no)('Chặt quá nhanh.');
        const lv = (0, constants_js_1.clamp)(this.jobLv('woodcutter'), 1, 7);
        if (!hit) {
            this.addStat('energy', -woodcut_js_1.CHOP_ENERGY_MISS);
            return (0, exports.ok)('Chặt trượt rồi…', { wood: 0, left: this.woodTreeState(c.treeId).left });
        }
        const wood = (0, woodcut_js_1.chopWood)(hit, !!perfect, lv);
        this.addItem(woodcut_js_1.WOOD_ITEM_ID, wood);
        this.grantXp('woodcutter', (0, woodcut_js_1.chopXp)(wood), 'x:' + id);
        this.addStat('energy', -woodcut_js_1.CHOP_ENERGY_HIT);
        this.addStat('stamina', -woodcut_js_1.CHOP_STAMINA_HIT);
        if (!S.woodcut)
            S.woodcut = {};
        const rec = S.woodcut[c.treeId] || (S.woodcut[c.treeId] = { left: woodcut_js_1.CHOP_PER_TREE, stumpUntil: 0 });
        rec.left = Math.max(0, (rec.left ?? woodcut_js_1.CHOP_PER_TREE) - 1);
        if (rec.left <= 0)
            rec.stumpUntil = S.clock + woodcut_js_1.REGROW_GAME_MIN;
        this.event('anyjob', 'woodcutter');
        const left = this.woodTreeState(c.treeId).left;
        return (0, exports.ok)(wood >= 2 ? 'Chặt trúng giữa thân! +' + wood + ' gỗ tấm.' : 'Chặt được 1 gỗ tấm.', { wood, left });
    }
    // ── Mining (2026-12-13, user order: both mini-games in Z05 Đồi
    // Thông, mine cave in the NE corner; numbers locked 2026-12-11) ────
    // Đào-vàng style: the drill swings client-side, the field/session/
    // stock/award are computed here. Unlike woodcutting (per-Sim trees)
    // the ore stock is SHARED across the whole server with real-time
    // recovery (mining.ts MineStock) — the room injects one singleton
    // into every Sim. Free-form session: startMine → finishHaul as many
    // times as the player likes → closeMine; refillMineField deals a
    // fresh field without leaving the cave.
    /** Inject the server-wide shared mine stock (+ a change hook the
     *  room uses to persist it). Called by the room on join. */
    attachMineStock(stock, onChange) {
        this.mineStock = stock;
        this.mineOnChange = onChange || null;
    }
    /** The shared stock, or this Sim's own lazily-created full stock
     *  when none was attached (tests / single-player harnesses). */
    mineStockOrCreate() {
        if (!this.mineStock)
            this.mineStock = new mining_js_1.MineStock(mining_js_1.MINE_CAP, this.now());
        return this.mineStock;
    }
    /** Shared stock for the client (rides farmSnapshot's `mine` field):
     *  whole ore currently in the ground + the cap. */
    mineSnapshot() {
        return { stock: Math.floor(this.mineStockOrCreate().available(this.now())), cap: mining_js_1.MINE_CAP };
    }
    /** Touch rule for the cave + furnace: city scene + Z05 + within 2.5
     *  tiles of the cave centre (94.5, 3.0). Returns the refusal or null. */
    mineTouchBlock() {
        if (this.live.scene !== 'city')
            return (0, exports.no)('Bạn phải ở trong thành phố mới đào mỏ được.');
        if (this.myZone() !== 'Z05')
            return (0, exports.no)('Bạn phải đến Đồi Thông mới đào mỏ được.');
        const c = (0, world_js_1.mineCaveCenter)();
        if (Math.hypot(c.x - this.live.x, c.y - this.live.y) > 2.5)
            return (0, exports.no)('Đứng gần hang mỏ mới đào được.');
        return null;
    }
    /** Open a mining session at the Z05 cave. Mirrors startChop: parole
     *  block first, then the energy gate, then the touch rule. The
     *  server generates the field from the player's miner level and the
     *  CURRENT shared stock (the field's ore sum never exceeds it), and
     *  returns it with the level/health the client needs to run the
     *  swinging drill (drillSwingMs / pullSpeedPx). */
    startMine() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const pb = this.paroleEarningBlock();
        if (pb)
            return pb;
        if (S.stats.energy <= 0)
            return (0, exports.no)(constants_js_1.STAT0_MSG.energy);
        const tb = this.mineTouchBlock();
        if (tb)
            return tb;
        if (this.mines.size > 0)
            return (0, exports.no)('Bạn đang đào mỏ rồi.');
        const lv = this.jobLv('miner');
        const stock = this.mineStockOrCreate();
        const avail = Math.floor(stock.available(this.now()));
        const field = (0, mining_js_1.genMineField)(lv, avail, constants_js_1.rnd);
        const id = (0, constants_js_1.uid)('m');
        this.mines.set(id, { last: this.now(), field, taken: new Set() });
        this.sessionStart('mine', id);
        return (0, exports.ok)('', {
            id,
            lv,
            health: S.stats.health,
            stock: avail,
            cap: mining_js_1.MINE_CAP,
            field: field.map((f) => ({ ...f })),
            oreBag: S.inv[mining_js_1.ORE_ITEM_ID] || 0,
        });
    }
    /** Resolve one haul (idx = the field item the drill grabbed, −1 =
     *  empty pull). Minimum MINE_MIN_MS since startMine / the last haul
     *  / refill — a too-fast haul is refused WITHOUT consuming the item
     *  or ending the session (unlike finishChop, which deletes its
     *  session: here the panel just retries). Ore is taken from the
     *  SHARED stock, so a haul can award less than the item's ore when
     *  another player drained the mine in the meantime; junk/gold cash
     *  is paid immediately. Costs mirror woodcutting: hit −2 energy
     *  −3 stamina, empty −1 energy; at 0 energy hauling stops (the
     *  session stays open so the panel can close cleanly). */
    finishHaul(id, idx) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const sess = this.mines.get(id);
        if (!sess)
            return (0, exports.no)('Phiên đào mỏ không tồn tại.');
        if (this.now() - sess.last < mining_js_1.MINE_MIN_MS)
            return (0, exports.no)('Kéo quá nhanh.');
        if (S.stats.energy <= 0)
            return (0, exports.no)(constants_js_1.STAT0_MSG.energy);
        const stock = this.mineStockOrCreate();
        const left = () => sess.field.length - sess.taken.size;
        if (idx === -1) {
            sess.last = this.now();
            this.addStat('energy', -mining_js_1.MINE_ENERGY_EMPTY);
            return (0, exports.ok)('Kéo lên tay không…', {
                kind: null, ore: 0, cash: 0,
                stock: Math.floor(stock.available(this.now())),
                left: left(), health: S.stats.health, oreBag: S.inv[mining_js_1.ORE_ITEM_ID] || 0,
            });
        }
        if (!Number.isInteger(idx) || idx < 0 || idx >= sess.field.length)
            return (0, exports.no)('Không có vật này trong hầm.');
        if (sess.taken.has(idx))
            return (0, exports.no)('Vật này đã kéo lên rồi.');
        const kind = sess.field[idx].kind;
        const def = mining_js_1.MINE_ITEMS[kind];
        sess.taken.add(idx);
        sess.last = this.now();
        let oreTaken = 0;
        if (def.ore > 0) {
            oreTaken = stock.take(def.ore, this.now());
            if (oreTaken > 0)
                this.addItem(mining_js_1.ORE_ITEM_ID, oreTaken);
            if (this.mineOnChange)
                this.mineOnChange();
        }
        if (def.cash > 0)
            this.earn(def.cash, 'mine', kind);
        this.addStat('energy', -mining_js_1.MINE_ENERGY_HIT);
        this.addStat('stamina', -mining_js_1.MINE_STAMINA_HIT);
        this.grantXp('miner', (0, mining_js_1.haulXp)(kind), 'x:' + (0, constants_js_1.uid)('m'));
        this.event('anyjob', 'miner');
        const parts = [];
        if (oreTaken > 0)
            parts.push('+' + oreTaken + ' quặng sắt');
        else if (def.ore > 0)
            parts.push('hầm đã hết quặng');
        if (def.cash > 0)
            parts.push('+' + (0, constants_js_1.fm)(def.cash));
        return (0, exports.ok)('Kéo lên ' + def.n + '! ' + parts.join(', ') + '.', {
            kind, ore: oreTaken, cash: def.cash,
            stock: Math.floor(stock.available(this.now())),
            left: left(), health: S.stats.health, oreBag: S.inv[mining_js_1.ORE_ITEM_ID] || 0,
        });
    }
    /** Deal a fresh field for the live session (respecting the current
     *  shared stock) and reset the haul timer. */
    refillMineField(id) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const sess = this.mines.get(id);
        if (!sess)
            return (0, exports.no)('Phiên đào mỏ không tồn tại.');
        const stock = this.mineStockOrCreate();
        const avail = Math.floor(stock.available(this.now()));
        sess.field = (0, mining_js_1.genMineField)(this.jobLv('miner'), avail, constants_js_1.rnd);
        sess.taken = new Set();
        sess.last = this.now();
        return (0, exports.ok)('', { field: sess.field.map((f) => ({ ...f })), stock: avail, cap: mining_js_1.MINE_CAP });
    }
    /** End the mining session (panel closed / left the cave). */
    closeMine(id) {
        if (!this.s)
            return (0, exports.no)('State not initialized');
        if (!this.mines.delete(id))
            return (0, exports.no)('Phiên đào mỏ không tồn tại.');
        this.sessionEnd('mine', id);
        return (0, exports.ok)('Đã rời hang mỏ.');
    }
    /** Smelt at the furnace by the cave: 3 quang → 1 kim, −2 energy,
     *  instant. Bound rule mirrors craft(): a kim smelted from any bound
     *  ore is bound. Same touch rule as the cave (the furnace is within
     *  the 2.5-tile ring). */
    smeltOre() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const pb = this.paroleEarningBlock();
        if (pb)
            return pb;
        if (S.stats.energy <= 0)
            return (0, exports.no)(constants_js_1.STAT0_MSG.energy);
        if (S.stats.energy < mining_js_1.SMELT_ENERGY)
            return (0, exports.no)('Bạn quá mệt.');
        const tb = this.mineTouchBlock();
        if (tb)
            return tb;
        if (!this.has(mining_js_1.ORE_ITEM_ID, mining_js_1.SMELT_ORE))
            return (0, exports.no)('Cần ' + mining_js_1.SMELT_ORE + ' quặng sắt để luyện 1 linh kiện.');
        const t = this.takeCount(mining_js_1.ORE_ITEM_ID, mining_js_1.SMELT_ORE);
        this.addItem('kim', 1, t.bound > 0 ? 1 : 0);
        this.addStat('energy', -mining_js_1.SMELT_ENERGY);
        this.grantXp('miner', 3, 'x:' + (0, constants_js_1.uid)('s'));
        this.event('anyjob', 'miner');
        return (0, exports.ok)('Luyện xong 1 linh kiện! 🔩', {
            oreBag: S.inv[mining_js_1.ORE_ITEM_ID] || 0,
            kimBag: S.inv.kim || 0,
        });
    }
    // ── Crafting & Cooking (HTML SRV.craft L2317, cook L2336, craftBait L2353)
    /** HTML SRV.craft (L2317): craft an item (8 recipes, energy ≥16). */
    craft(rid) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const r = recipes_js_1.CRAFT_RECIPES.find(x => x.id === rid);
        if (!r)
            return (0, exports.no)('Không có công thức này.');
        if (this.jobLv('worker') < r.lv)
            return (0, exports.no)('Cần cấp Công nhân ' + r.lv + ' để chế tác món này.');
        // P-CHAINS (2026-11-30): crafting energy 4 → 16 (gate <16).
        if (S.stats.energy <= 0)
            return (0, exports.no)(constants_js_1.STAT0_MSG.energy);
        if (S.stats.hunger <= 0)
            return (0, exports.no)(constants_js_1.STAT0_MSG.hunger);
        if (S.stats.energy < 16)
            return (0, exports.no)('Bạn quá mệt.');
        for (const k in r.mat)
            if (!this.has(k, r.mat[k]))
                return (0, exports.no)('Thiếu nguyên liệu: ' + items_js_1.ITEMS[k].n + ' ×' + r.mat[k] + '.');
        // Anti-clone (2026-12-03): the product inherits bound when ANY input
        // unit was bound (a bound sofa crafted from bound wood is still bound).
        let anyBound = false;
        for (const k in r.mat) {
            const t = this.takeCount(k, r.mat[k]);
            if (t.bound > 0)
                anyBound = true;
        }
        this.addItem(r.out, 1, anyBound ? 1 : 0);
        this.addStat('energy', -16);
        this.addStat('stamina', -6);
        this.grantXp('worker', 6, 'x:' + (0, constants_js_1.uid)('c'));
        // P0-2 fix (2026-11-29): crafting takes 30 game-min (60 for lv5+ recipes).
        const mins = r.lv >= 5 ? 60 : 30;
        this.tick(mins / (0, constants_js_1.MPM)());
        this.event('craft', r.out);
        this.event('anyjob', 'worker');
        return (0, exports.ok)('Chế tác xong ' + items_js_1.ITEMS[r.out].e + ' ' + items_js_1.ITEMS[r.out].n + '! (mất ' + mins + ' phút)');
    }
    /** HTML SRV.cook (L2336): cook a dish in the rented room (4 recipes).
     * Mirror of craft: energy 16 + 30 game-min. grantXp('nauan') raises only
     * the skill (there is no Nấu ăn job). */
    cook(rid) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const r = recipes_js_1.COOK_RECIPES.find(x => x.id === rid);
        if (!r)
            return (0, exports.no)('Không có công thức này.');
        if (this.skillLv('nauan') < r.lv)
            return (0, exports.no)('Cần cấp Nấu ăn ' + r.lv + ' để nấu món này.');
        if (r.job)
            for (const j in r.job)
                if (this.jobLv(j) < r.job[j])
                    return (0, exports.no)('Cần cấp ' + jobs_js_1.JOBS[j].n + ' ' + r.job[j] + ' để nấu món này.');
        if (S.stats.energy <= 0)
            return (0, exports.no)(constants_js_1.STAT0_MSG.energy);
        if (S.stats.hunger <= 0)
            return (0, exports.no)(constants_js_1.STAT0_MSG.hunger);
        if (S.stats.energy < 16)
            return (0, exports.no)('Bạn quá mệt.');
        for (const k in r.mat)
            if (!this.has(k, r.mat[k]))
                return (0, exports.no)('Thiếu nguyên liệu: ' + items_js_1.ITEMS[k].n + ' ×' + r.mat[k] + '.');
        // Anti-clone (2026-12-03): the dish inherits bound when ANY input
        // unit was bound (same rule as craft()).
        let anyBound = false;
        for (const k in r.mat) {
            const t = this.takeCount(k, r.mat[k]);
            if (t.bound > 0)
                anyBound = true;
        }
        this.addItem(r.out, 1, anyBound ? 1 : 0);
        this.addStat('energy', -16);
        this.addStat('stamina', -6);
        this.grantXp('nauan', 6, 'x:' + (0, constants_js_1.uid)('c'));
        this.tick(30 / (0, constants_js_1.MPM)());
        this.event('cook', r.out);
        return (0, exports.ok)('Nấu xong ' + items_js_1.ITEMS[r.out].e + ' ' + items_js_1.ITEMS[r.out].n + '! (mất 30 phút)');
    }
    /** HTML SRV.craftBait (L2353): 1 cá rô → 2 mồi, 10 game-min, no energy.
     * Does NOT call event('craft') — it must not count toward the "Thợ chế
     * tác" quest (c5/d_craft). Bait sells for 0 (see buyPrice). */
    craftBait() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (!this.has('caro', 1))
            return (0, exports.no)('Bạn cần 1 cá rô để chế mồi.');
        // Anti-clone (2026-12-03): bait made from a bound cá rô is bound too
        // (moi trades at botValue 0.8×500, so unbound bait would launder).
        const t = this.takeCount('caro', 1);
        this.addItem('moi', 2, t.bound > 0 ? 2 : 0);
        this.tick(10 / (0, constants_js_1.MPM)());
        return (0, exports.ok)('Chế được 2 × Mồi câu từ 1 cá rô! (mất 10 phút)');
    }
    // ── Gym / Exercise (HTML SRV.exerciseStart L2227, exerciseFinish L2235) ──
    /** HTML SRV.exerciseStart (L2227): start exercising (energy ≥15, hunger ≥12). */
    exerciseStart() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (S.stats.energy <= 0)
            return (0, exports.no)(constants_js_1.STAT0_MSG.energy);
        if (S.stats.energy < 15)
            return (0, exports.no)('Bạn quá mệt để tập.');
        if (S.stats.hunger < 12)
            return (0, exports.no)('Đói quá, ăn gì đã rồi hãy tập.');
        const id = (0, constants_js_1.uid)('ex');
        this.exs.set(id, { t0: this.now() });
        this.sessionStart('ex', id);
        return (0, exports.ok)('', { id });
    }
    /** HTML SRV.exerciseFinish (L2235): resolve an exercise session. */
    exerciseFinish(id, score) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const e = this.exs.get(id);
        if (!e)
            return (0, exports.no)('Buổi tập không tồn tại.');
        this.exs.delete(id);
        this.sessionEnd('ex', id);
        const el = (this.now() - e.t0) / 1000;
        if (el < 8)
            return (0, exports.no)('Tập quá nhanh, chưa có tác dụng.');
        // MP4: a score outside [0,1] (or non-finite) is a forged result —
        // still clamped to [0,1] below, never applied above the max.
        if (typeof score !== 'number' || !Number.isFinite(score) || score < 0 || score > 1)
            this.anomaly('exerciseFinish');
        score = (0, constants_js_1.clamp)(+score || 0, 0, 1);
        const h = this.hour();
        const morning = h >= 5 && h < 9.5;
        // P5: the roster is real now — mates come from the sim's own bots.
        // (setNearbyBots still works as a placement override for the harness.)
        const mates = this.botsNear(10).length;
        const mul = (morning ? 1.3 : 1) * (1 + Math.min(mates, 3) * .08);
        const hm = Math.round(7 * score * mul), mm = Math.round((8 * score + (mates >= 2 ? 4 : 0)) * mul);
        this.addStat('health', hm);
        this.addStat('mood', mm);
        this.addStat('stamina', 12);
        this.addStat('energy', -7);
        this.addStat('hunger', -6);
        this.addStat('thirst', -8);
        this.grantXp('suckhoe', 4 + Math.round(score * 8), 'x:' + id);
        this.event('exercise', 'ok');
        return (0, exports.ok)('Tập xong! Sức khỏe +' + hm + ', tinh thần +' + mm + '.');
    }
    // ── Rest (HTML SRV.rest L2024) ────────────────────────────────────────────
    // Short rest: +4 energy, +35 stamina, +3 mood; 5-min real cooldown.
    // The grind bots use it (rest when energy<8, else sleep). Not a P1 method.
    /** HTML SRV.rest (L2024): short rest (5-min real cooldown). */
    rest() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if ((S.flags.rest || 0) > this.now())
            return (0, exports.no)('Bạn vừa nghỉ xong, đợi một lát.');
        S.flags.rest = this.now() + 300000;
        this.addStat('stamina', 35);
        this.addStat('mood', 3);
        this.addStat('energy', 4);
        return (0, exports.ok)('Nghỉ một lát, hồi sức chút.');
    }
    // HTML SRV.entertain (L2360-2378, verbatim): karaoke 50k / claw 20k /
    // cinema 80k. Energy<5 blocks karaoke and claw (NOT cinema); the score
    // is clamped to [0,1]. Karaoke mood is +(12+round(score*18)) +4 when a
    // friend is nearby, and costs 4 energy + 6 thirst; cinema is a flat +20
    // mood and costs 3 energy + 4 hunger. Claw gives mood +2 ALWAYS (before
    // the flip), the win is rnd() < (score>.6 ? .5 : .15) and awards a teddy
    // bear — and fires NO 'entertain' event (only karaoke/cinema do).
    entertain(kind, score = 0.5) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        // MP4: the HTML rejects an unknown kind (fee lookup fails, L2360);
        // the FS used to treat ANY kind as claw at the cinema price (80k).
        // An unknown kind is refused, never priced as something else.
        if (kind !== 'karaoke' && kind !== 'claw' && kind !== 'cinema')
            return (0, exports.no)('Dịch vụ không hợp lệ.');
        const price = kind === 'karaoke' ? 50000 : kind === 'claw' ? 20000 : 80000;
        if (S.stats.energy < 5 && kind !== 'cinema')
            return (0, exports.no)('Bạn quá mệt.');
        const r = this.spend(price, 'entertain', kind);
        if (!r.ok)
            return r;
        // MP4: a score outside [0,1] (or non-finite) is a forged result —
        // still clamped to [0,1] below, never applied above the max. (The
        // claw win itself is server-rolled from the clamped score.)
        if (typeof score !== 'number' || !Number.isFinite(score) || score < 0 || score > 1)
            this.anomaly('entertain');
        score = (0, constants_js_1.clamp)(+score || 0, 0, 1);
        const fr = this.friendsNear(12).length;
        if (kind === 'karaoke') {
            const m = 12 + Math.round(score * 18) + (fr ? 4 : 0);
            this.addStat('mood', m);
            this.addStat('energy', -4);
            this.addStat('thirst', -6);
            this.event('entertain', kind);
            return (0, exports.ok)('Hát xong, tinh thần +' + m + '!');
        }
        if (kind === 'cinema') {
            this.addStat('mood', 20);
            this.addStat('energy', -3);
            this.addStat('hunger', -4);
            this.event('entertain', kind);
            return (0, exports.ok)('Phim hay quá! Tinh thần +20.');
        }
        this.addStat('mood', 2);
        if ((0, constants_js_1.rnd)() < (score > 0.6 ? 0.5 : 0.15)) {
            this.addItem('gau', 1);
            return (0, exports.ok)('🧸 Gắp được gấu bông! Tặng người thương hoặc bán lại ở Quầy hoa Công viên (24.000 ₫).', { win: true });
        }
        return (0, exports.ok)('Hụt rồi… thử lại nhé.');
    }
    // ── Part B fix B6 (G-4.5): Clinic heal ──────────────────────────────────
    // HTML SRV.clinicHeal (L2020), verbatim: 50.000 ₫ ('medical'/'clinic'),
    // health AND stamina to 100, mood +4. The FS had the fee label in the
    // ledger ('clinic: Khám bệnh') but no method and no protocol entry, so
    // the clinic act could never fire — this is the missing half of G-4.5.
    /** HTML SRV.clinicHeal (L2020): full heal for 50.000 ₫. */
    clinicHeal() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const r = this.spend(50000, 'medical', 'clinic');
        if (!r.ok)
            return r;
        S.stats.health = 100;
        S.stats.stamina = 100;
        this.addStat('mood', 4);
        return (0, exports.ok)('Bác sĩ đã khám và chữa. Sức khỏe hồi phục hoàn toàn.');
    }
    // ── Part B fix B6: small-panel snapshot ─────────────────────────────────
    // One read-only query for the four panels whose data lives outside the
    // Colyseus RoomState (pawn tickets, branch-2 ownership, carried stolen
    // goods / hot bikes, rent arrears). statusSnapshot is NOT extended — a
    // P6 test deep-equals its shape. All amounts are display-only; the
    // actions themselves (redeem / buyBranch / sellStolen / payArrears)
    // price server-side, so a stale snapshot can never move money.
    /** B6: pawn tickets + branch-2 + stolen goods + rent arrears, one shot.
     * B7 extends it (same query, backward-compatible additions) with the
     * data the five big panels need and the Colyseus RoomState does not
     * carry: the own shop (biz + till), the housing state (home tier /
     * sublet / garage, apartments, fame donated), and the UGC studio state
     * (submitted designs + the player's approved designs). All amounts are
     * display-only; the actions price server-side, so a stale snapshot can
     * never move money. */
    panelStateSnapshot() {
        const S = this.s;
        const none = {
            pawn: [], branch2Owned: false,
            carry: null, hot: 0,
            arrears: 0, arrearsDue: 0, locked: false,
            till: 0,
            biz: {
                owned: false, name: '', open: true, rep: 1, sales: 0, upg: false,
                price: {}, stock: {},
                staff: [], cands: [], maxStaff: 0, log: [],
            },
            home: { type: 'rental', tier: 0, sublet: false, garage: false },
            apts: 0, fameDonated: 0,
            subs: [],
            assets: [],
        };
        if (!S)
            return none;
        const b = S.biz;
        return {
            pawn: S.pawn.map((p) => ({ ...p })),
            branch2Owned: !!(S.branch2 && S.branch2.owned),
            carry: S.carry && S.carry.type === 'pet'
                ? { name: S.carry.name ?? 'thú cưng', value: S.carry.value ?? 0 }
                : null,
            hot: S.hot,
            arrears: S.home.arrears,
            // Same formula as payArrears (HTML L1209): arrears × tier rent +
            // 20.000 ₫ unlock fee when locked. Display only.
            arrearsDue: S.home.arrears * this.tierInfo().rent() + (S.home.locked ? 20000 : 0),
            locked: !!S.home.locked,
            till: S.till,
            biz: {
                owned: b.owned, name: b.name, open: b.open, rep: b.rep, sales: b.sales,
                upg: b.upg, price: { ...b.price }, stock: { ...b.stock },
                staff: b.staff.map((s) => ({ ...s })), cands: b.cands.map((c) => ({ ...c })),
                maxStaff: this.bizMaxStaff(),
                log: b.log.map((l) => ({ ...l })),
            },
            home: {
                type: S.home.type, tier: S.home.tier || 0,
                sublet: !!S.home.sublet, garage: !!S.home.garage,
            },
            apts: S.apts || 0,
            fameDonated: S.fameDonated || 0,
            subs: S.subs.map((s) => ({ id: s.id, name: s.name, grid: s.grid, state: s.state, reason: s.reason })),
            assets: S.assets
                .filter((a) => a.creator === 'me' && a.status === 'approved')
                .map((a) => ({ id: a.id, name: a.name, grid: a.grid })),
        };
    }
    // HTML seedMarket (L1393): 4 seeded UGC design listings + 6 bot item
    // listings. The local mulberry(77) PRNG is created but never used by the
    // HTML (dead variable, carried over as a comment only); prices/ids draw
    // from the shared stream (ri/uid), so newState RNG identity holds.
    seedMarket() {
        const S = this.s;
        if (!S)
            return;
        const mk = S.mk.listings;
        const dn = [['Áo Phố Xưa', 'b6'], ['Áo Hồ Sen', 'b6'], ['Áo Sao Vàng', 'b9'], ['Áo Ngõ Nhỏ', 'b9']];
        dn.forEach(([n, by], i) => {
            const g = this.designGrid(i + 3);
            const a = { id: 'a_seed' + i, creator: by, creatorName: world_js_1.BOTS.find(b => b.id === by).name, name: n, grid: g, status: 'approved', ver: 1, created: 0 };
            S.assets.push(a);
            mk.push({ id: (0, constants_js_1.uid)('l'), seller: by, sellerName: a.creatorName, kind: 'ugc', ref: a.id, name: n, price: (0, constants_js_1.ri)(3, 12) * 10000, qty: 999, status: 'active', created: 0 });
        });
        [['f_cay', 'b5', 70000, 3], ['f_ghe', 'b10', 55000, 2], ['caro', 'b5', 11000, 8], ['rau', 'b4', 7000, 12], ['f_tranh', 'b6', 150000, 2], ['cachua', 'b4', 10000, 10]].forEach(([r, by, p, q]) => {
            mk.push({ id: (0, constants_js_1.uid)('l'), seller: by, sellerName: world_js_1.BOTS.find(b => b.id === by).name, kind: 'item', ref: r, name: items_js_1.ITEMS[r].n, price: p, qty: q, status: 'active', created: 0 });
        });
    }
    /** HTML genCands (L1149): 3 random staff candidates from 6 names. */
    genCands() {
        const S = this.s;
        if (!S)
            return;
        S.biz.cands = ['Hoa', 'Nam', 'Linh', 'Phúc', 'Trang', 'Đức'].sort(() => (0, constants_js_1.rnd)() - .5).slice(0, 3).map(n => ({ id: (0, constants_js_1.uid)('c'), name: n + ' (bot nhân viên)', wage: (0, constants_js_1.ri)(12, 18) * 1000, skill: (0, constants_js_1.ri)(1, 4) }));
    }
    // ── Tier / Fame Info ─────────────────────────────────────────────────────
    tierInfo() {
        const S = this.s;
        if (!S)
            return exports.TIERS[0];
        return exports.TIERS[S.home.type === 'villa' ? 3 : S.home.type === 'owned' ? 2 : (S.home.tier || 0)];
    }
    decoCap() {
        const S = this.s;
        if (!S)
            return exports.TIERS[0].cap;
        return this.tierInfo().cap + (S.home.garage ? 4 : 0);
    }
    // ── Event System → Quests (HTML L876-901) ───────────────────────────────
    event(ev, key, n = 1) {
        const S = this.s;
        if (!S)
            return;
        S.cnt[ev] = (S.cnt[ev] || 0) + n;
        S.qi.forEach(q => {
            if (q.state !== 'active')
                return;
            const g = exports.QDEF[q.id].goal;
            if (g.ev === ev && (!g.key || g.key === key)) {
                // (g.sum?n:1)*(g.sum?1:n) is always n — kept verbatim from the HTML.
                q.p = Math.min(g.n, (q.p || 0) + (g.sum ? n : 1) * (g.sum ? 1 : n));
                if (q.p >= g.n) {
                    q.state = 'done';
                    this.note('Nhiệm vụ hoàn thành: ' + exports.QDEF[q.id].title + ' — vào Sổ nhiệm vụ để nhận thưởng.', 'quest');
                }
            }
        });
        this.changed();
    }
    unlockQuests() {
        const S = this.s;
        if (!S)
            return;
        world_js_1.QUESTS.forEach(d => {
            if (S.qi.find(q => q.id === d.id))
                return;
            if (!d.after || S.qi.find(q => q.id === d.after)?.state === 'claimed') {
                const q = { id: d.id, key: d.id, state: 'active', p: 0 };
                S.qi.push(q);
                // P1-7: a house is a one-time purchase — if the player already owns
                // one when the quest opens (bought early, or an old save), complete
                // it at once, or the quest would be stuck forever (the house cannot
                // be bought twice).
                // KNOWN HTML QUIRK (carried over verbatim): this only checks
                // type==='owned'. A villa owner (type==='villa') unlocking c1 does
                // NOT auto-complete, and buyHouse refuses when already owned while
                // buyVilla fires event('house','villa') which does not match the
                // goal key 'buy' — that edge can strand c1. Flagged, not fixed here.
                if (d.goal.ev === 'house' && S.home.type === 'owned') {
                    q.p = d.goal.n;
                    q.state = 'done';
                }
            }
        });
    }
    claimQuest(key) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const pb = this.paroleEarningBlock();
        if (pb)
            return pb;
        const q = S.qi.find(x => x.key === key);
        if (!q || q.state !== 'done')
            return (0, exports.no)('Chưa thể nhận thưởng.');
        const d = exports.QDEF[q.id];
        q.state = 'claimed';
        if (d.reward.cash)
            this.earn(d.reward.cash, 'quest', q.id, 'quest:' + key);
        if (d.reward.xp) {
            S.charXp += d.reward.xp;
        }
        this.unlockQuests();
        this.note('Nhận thưởng: ' + (d.reward.cash ? (0, constants_js_1.fm)(d.reward.cash) : '') + (d.reward.xp ? ' +' + d.reward.xp + ' XP' : ''), 'good');
        return (0, exports.ok)();
    }
    questTarget() {
        const S = this.s;
        if (!S)
            return null;
        const q = S.qi.find(x => x.state === 'active' && !x.daily && exports.QDEF[x.id].at);
        return q ? { q, def: exports.QDEF[q.id] } : null;
    }
    // ── Social (P5) ──────────────────────────────────────────────────────────
    // HTML SRV social (L2237-2362), CHAT (L3663-3696) and UI.quests (L3278-3304).
    // The sim owns the rules and the state; the client (P6) renders the
    // dialogs, chat box and quest panel from questState()/talk() results.
    // ── Talk to an NPC (HTML UI.dialog L3341-3380: the dialog fires
    // SRV.event('talk', id) and then shows the NPCDEF tree) ──────────────────
    // No proximity check here — the HTML dialog has none either; the client
    // only offers the act when the player is near the NPC (P6). The event
    // fires first (t1 completes when the player talks to Cô Lan), then the
    // tree is returned for the client to render.
    talk(npcId) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const def = world_js_1.NPCDEF[npcId];
        if (!def)
            return (0, exports.no)('Không có nhân vật này.');
        this.event('talk', npcId);
        return (0, exports.ok)('', { npc: { name: def.name, role: def.role, e: def.e }, tree: def.tree });
    }
    // ── Friends & blocks (HTML SRV.friendReq L1354, block/unblock L1358) ────
    /** HTML SRV.friendReq: 85% accept, but ok() is returned even on no-reply
     * (the 15% branch is not an error). Messages verbatim. The HTML takes
     * the bot OBJECT; the FS takes the id (same rules). */
    friendReq(botId) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const b = world_js_1.BOTS.find((x) => x.id === botId);
        if (!b)
            return (0, exports.no)('Không có người chơi này.');
        if (S.social.friends.includes(botId))
            return (0, exports.no)('Đã là bạn bè.');
        if (this.isBlocked(botId))
            return (0, exports.no)('Bạn đã chặn người này.');
        if ((0, constants_js_1.rnd)() < 0.85) {
            S.social.friends.push(botId);
            return (0, exports.ok)(b.name + ' đã chấp nhận lời mời kết bạn!');
        }
        return (0, exports.ok)(b.name + ' chưa phản hồi lời mời.');
    }
    /** HTML SRV.block: blocking also UNFRIENDS the bot. Already-blocked is
     * not an error (the HTML just returns ok again). */
    block(botId) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (!S.social.blocked.includes(botId))
            S.social.blocked.push(botId);
        S.social.friends = S.social.friends.filter((x) => x !== botId);
        return (0, exports.ok)('Đã chặn.');
    }
    unblock(botId) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        S.social.blocked = S.social.blocked.filter((b) => b !== botId);
        return (0, exports.ok)('Đã bỏ chặn.');
    }
    /** HTML SRV.isBlocked (L2238). */
    isBlocked(botId) {
        const S = this.s;
        return !!S && S.social.blocked.includes(botId);
    }
    // ── Relationships (HTML SRV.rel L2239, relTitle L2239, topicFav L2274,
    // topicReact L2275 — all verbatim) ────────────────────────────────────────
    /** HTML SRV.rel: the {score, d, g, gd} object, created on first use. */
    rel(botId) {
        const S = this.s;
        if (!S)
            return { score: 0, d: 0, g: 0, gd: 0 };
        const r = S.social.rel[botId] || { score: 0, d: 0, g: 0, gd: 0 };
        S.social.rel[botId] = r;
        return r;
    }
    /** HTML SRV.relTitle: takes the SCORE (the FS takes the bot id — same
     * thresholds, same strings): ≥70 'Người thương ❤️', ≥30 'Thân thiết',
     * ≥8 'Quen biết', else 'Mới quen'. */
    relTitle(botId) {
        const s = this.rel(botId).score;
        if (s >= 70)
            return 'Người thương ❤️';
        if (s >= 30)
            return 'Thân thiết';
        if (s >= 8)
            return 'Quen biết';
        return 'Mới quen';
    }
    /** HTML SRV.topicFav: the bot's favourite topic INDEX (0-5), by strHash
     * of the bot id — an index, not the topic string. */
    topicFav(botId) {
        return (0, constants_js_1.strHash)(botId) % 6;
    }
    /** HTML SRV.topicReact: circular distance on the 6-topic ring (0 →
     * 'love', 1 either way round → 'ok', else 'meh'). Pure — no state
     * change; the gains (love 15 / ok 8 / meh 3) are summed by dateFinish. */
    topicReact(botId, topicIdx) {
        const f = this.topicFav(botId);
        const d = Math.min(Math.abs(topicIdx - f), 6 - Math.abs(topicIdx - f));
        return d === 0 ? 'love' : d === 1 ? 'ok' : 'meh';
    }
    // ── NPC smartness (2026-12-03, option 2): bot grudges ────────────────────
    /** The bot's ACTIVE grudge against this player, or null. Lazy expiry:
     * past untilDay the entry is deleted on read. Persists in the save
     * (S.social.grudge) — a bot remembers the player across restarts. */
    grudgeOf(botId) {
        const S = this.s;
        if (!S)
            return null;
        const g = (S.social.grudge || {})[botId];
        if (!g)
            return null;
        if (g.untilDay < this.day()) {
            delete (S.social.grudge || {})[botId];
            return null;
        }
        return g;
    }
    /** The cold line a grudging bot shows (deterministic by bot + day). */
    grudgeColdLine(botId) {
        return world_js_1.GRUDGE_COLD_LINES[(0, constants_js_1.strHash)(botId + ':' + this.day()) % world_js_1.GRUDGE_COLD_LINES.length];
    }
    /** The grudge refusal message shared by gift/date/DM/trade. */
    grudgeRefusal(botId) {
        const b = world_js_1.BOTS.find((x) => x.id === botId);
        return (b ? b.name : 'Người này') + ' vẫn còn giận — "' + this.grudgeColdLine(botId) + '"';
    }
    // ── B5 (G-4.2): bot-card snapshot ─────────────────────────────────────────
    /** Bot-card data for the client (HTML UI.botCard L4555): job from the
     * BOTS roster, friend/rel/blocked from this sim. Read-only — no state
     * change, no ledger write. Unknown bot id → { ok: false } (the client
     * falls back to the snapshot name + cached friend set). NPC smartness
     * adds: grudge + coldLine (while the bot remembers the pickpocket) and
     * tip (the rel ≥ 30 perk — a deterministic tip from this bot). */
    botCardSnapshot(botId) {
        const S = this.s;
        if (!S)
            return { ok: false, msg: 'State not initialized' };
        const b = world_js_1.BOTS.find((x) => x.id === botId);
        if (!b)
            return { ok: false, msg: 'Không có người này trong thành phố.' };
        const r = this.rel(botId);
        const grudge = !!this.grudgeOf(botId);
        return {
            id: b.id,
            name: b.name,
            job: b.job,
            isFriend: S.social.friends.includes(botId),
            relTitle: this.relTitle(botId),
            score: r.score,
            blocked: this.isBlocked(botId),
            grudge,
            coldLine: grudge ? this.grudgeColdLine(botId) : undefined,
            tip: r.score >= 30 ? (0, tips_js_1.tipForBotCard)(botId, this.day()) ?? undefined : undefined,
        };
    }
    // ── Dating (HTML SRV.dateStart L2276, dateFinish L2289) ─────────────────
    /** Date gates, in HTML order: mood ≤0 (stat-0), hygiene ≤0 (stat-0),
     * must be friends, zone type must be park/lake/plaza, once per day
     * (rel.d). The date is PAID (30,000₫); the day is stamped at payment
     * time AND the started flag is set, so closing the modal mid-date still
     * counts as dated today and dateFinish can verify payment. */
    dateStart(botId) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const b = world_js_1.BOTS.find((x) => x.id === botId);
        if (!b)
            return (0, exports.no)('Không có người này.');
        if (S.stats.mood <= 0)
            return (0, exports.no)(constants_js_1.STAT0_MSG.mood);
        if (S.stats.hygiene <= 0)
            return (0, exports.no)(constants_js_1.STAT0_MSG.hygiene);
        if (!S.social.friends.includes(botId))
            return (0, exports.no)('Hãy kết bạn trước khi hẹn hò.');
        if (this.grudgeOf(botId))
            return (0, exports.no)(this.grudgeRefusal(botId));
        const zt = (world_js_1.ZONES.find((z) => z.id === this.myZone()) || {}).type;
        if (zt !== 'park' && zt !== 'lake' && zt !== 'plaza')
            return (0, exports.no)('Hãy hẹn ở công viên, hồ hoặc quảng trường.');
        const r = this.rel(botId);
        if (r.d === this.day())
            return (0, exports.no)('Hôm nay bạn đã hẹn ' + b.name + ' rồi, mai gặp lại nhé.');
        const p = this.spend(constants_js_1.DATE_PRICE, 'date', botId);
        if (!p.ok)
            return p;
        // P2-1 fix: mark the day at payment time AND set the started flag.
        r.d = this.day();
        S.flags['dateStart:' + botId] = this.day();
        return (0, exports.ok)('Hai người gọi hai ly trà chanh (' + (0, constants_js_1.fm)(constants_js_1.DATE_PRICE) + ').');
    }
    /** HTML SRV.dateFinish: takes the up-to-3 picked topic INDICES. REQUIRES
     * the dateStart flag for today (else the free +15–45 exploit); the flag
     * is CONSUMED (deleted) so a date cannot be finished twice. Gain = the
     * sum of topicReact gains over picks.slice(0,3) (love 15 / ok 8 / meh 3);
     * the score is NOT capped at 100; mood += round(tot/2.5); the date day
     * is (re-)stamped; event('date','ok') fires; the message names the new
     * relationship title when it changed. */
    dateFinish(botId, picks) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const b = world_js_1.BOTS.find((x) => x.id === botId);
        if (!b)
            return (0, exports.no)('Không có người này.');
        if ((S.flags['dateStart:' + botId] || 0) !== this.day())
            return (0, exports.no)('Buổi hẹn chưa bắt đầu — hãy bắt đầu buổi hẹn (30.000 ₫) trước đã.');
        delete S.flags['dateStart:' + botId];
        const r = this.rel(botId);
        let tot = 0;
        picks.slice(0, 3).forEach((t) => {
            const k = this.topicReact(botId, t);
            tot += k === 'love' ? 15 : k === 'ok' ? 8 : 3;
        });
        const old = this.relTitle(botId);
        r.score += tot;
        r.d = this.day();
        this.addStat('mood', Math.round(tot / 2.5));
        this.event('date', 'ok');
        const nw = this.relTitle(botId);
        return (0, exports.ok)('Buổi hẹn kết thúc! +' + tot + ' điểm thân thiết' + (nw !== old ? ' — mối quan hệ: ' + nw + '!' : '.'), { gain: tot });
    }
    // ── Gifts (HTML SRV.gift L2301) ──────────────────────────────────────────
    /** Friends only, only hoa (flower) and gau (teddy bear), max 2 gifts per
     * day per bot (the g counter resets when gd != today); gau +14, hoa +10,
     * mood +3. The score is NOT capped at 100. Any other item is refused. */
    gift(botId, itemId) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const b = world_js_1.BOTS.find((x) => x.id === botId);
        if (!b)
            return (0, exports.no)('Không có người này.');
        if (!S.social.friends.includes(botId))
            return (0, exports.no)('Chỉ tặng quà cho bạn bè.');
        if (this.grudgeOf(botId))
            return (0, exports.no)(this.grudgeRefusal(botId));
        if (itemId !== 'hoa' && itemId !== 'gau')
            return (0, exports.no)('Món này không hợp để làm quà.');
        const r = this.rel(botId);
        if (r.gd !== this.day()) {
            r.gd = this.day();
            r.g = 0;
        }
        if (r.g >= 2)
            return (0, exports.no)('Hôm nay bạn tặng quà nhiều rồi.');
        // Anti-clone (2026-12-03): a bound unit cannot be gifted — đồ mua
        // bằng tiền khóa có hình 🔒, không tặng được.
        if (this.unboundOf(itemId) < 1)
            return (0, exports.no)(this.has(itemId, 1) ? 'Món này đang bị khóa — đồ mua bằng tiền khóa không tặng được.' : 'Bạn không có món này.');
        if (!this.takeItem(itemId, 1, 'unbound'))
            return (0, exports.no)('Bạn không có món này.');
        r.g++;
        const p = itemId === 'gau' ? 14 : 10;
        r.score += p;
        this.addStat('mood', 3);
        return (0, exports.ok)(b.name + ' rất vui! +' + p + ' điểm thân thiết (' + this.relTitle(botId) + ').', { gain: p });
    }
    // ── Player→player gifts (MP3 — port of gift() above, plan §4.2) ─────────
    // The bot gift() is NOT touched (its behaviour stays byte-for-byte
    // identical, proved by the existing P5 tests). These two methods are
    // the two halves of a real-player gift, driven by FriendBook
    // (shared/src/friends.ts), which owns the cross-player checks
    // (recipient online, blocked either way) the Sim cannot see.
    //
    // Locked numbers, same as the bot gift: friends only, hoa/gau only,
    // max 2/day per recipient (the giver's rel g/gd counters), gau +14 /
    // hoa +10, mood +3 for the giver. The gain is applied to BOTH sides'
    // rel[peer] — a real relationship is two-sided (the bot path only
    // has one side).
    //
    // Ledger: each half writes a gift_out / gift_in entry (gross = the
    // item's ref price, from 'sys' to 'sys' — no money moves). The entry
    // is pushed DIRECTLY, not via post(): post() would fire onEcon and
    // the room telemetry would count the item's price as money 'spent'
    // (telemetry.record treats any non-CREATE from as spent), which
    // would inflate the money-spent aggregates with value that never
    // left the economy. A direct push keeps the audit trail (the entry
    // is in the ledger, visible to reconcile/audit) without touching
    // econ src/snk or telemetry. reconcile() is unaffected (it only
    // folds entries to/from cash/bank/till) and the serialize ledger
    // trim folds sys→sys entries with no balance effect.
    recordGiftLedger(type, peerId, itemId) {
        const S = this.s;
        if (!S)
            return;
        const price = items_js_1.ITEMS[itemId] ? items_js_1.ITEMS[itemId].p : 0;
        S.ledger.push({
            id: ++S.txn,
            t: Math.floor(S.clock),
            from: 'sys',
            to: 'sys',
            gross: price,
            tax: 0,
            net: price,
            type,
            ref: peerId,
            idem: (0, constants_js_1.uid)('gift'),
        });
        this.changed();
    }
    /** MP3 giver side: friends check, hoa/gau check, 2/day cap, takeItem,
     *  rel += gain, mood +3, ledger gift_out. Messages match the bot
     *  gift's where the rule is the same. */
    giftPlayerGive(peerId, itemId) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (!S.social.friends.includes(peerId))
            return (0, exports.no)('Chỉ tặng quà cho bạn bè.');
        if (itemId !== 'hoa' && itemId !== 'gau')
            return (0, exports.no)('Món này không hợp để làm quà.');
        const r = this.rel(peerId);
        if (r.gd !== this.day()) {
            r.gd = this.day();
            r.g = 0;
        }
        if (r.g >= 2)
            return (0, exports.no)('Hôm nay bạn tặng quà nhiều rồi.');
        // Anti-clone (2026-12-03): a bound unit cannot be gifted — đồ mua
        // bằng tiền khóa có hình 🔒, không tặng được.
        if (this.unboundOf(itemId) < 1)
            return (0, exports.no)(this.has(itemId, 1) ? 'Món này đang bị khóa — đồ mua bằng tiền khóa không tặng được.' : 'Bạn không có món này.');
        if (!this.takeItem(itemId, 1, 'unbound'))
            return (0, exports.no)('Bạn không có món này.');
        r.g++;
        const p = itemId === 'gau' ? 14 : 10;
        r.score += p;
        this.addStat('mood', 3);
        this.recordGiftLedger('gift_out', peerId, itemId);
        return (0, exports.ok)('Đã tặng quà! +' + p + ' điểm thân thiết (' + this.relTitle(peerId) + ').', { gain: p });
    }
    /** MP3 receiver side: the item lands in the bag and the recipient's
     *  rel[peerId] rises by the same gain, ledger gift_in. Cannot fail
     *  (addItem never refuses) — the room calls it only after the giver
     *  half succeeded, so no rollback path is needed. */
    giftPlayerReceive(peerId, itemId, gain) {
        const S = this.s;
        if (!S)
            return;
        this.addItem(itemId, 1);
        this.rel(peerId).score += gain;
        this.recordGiftLedger('gift_in', peerId, itemId);
    }
    // ── Gossip (HTML SRV.gossip L2307-2315, verbatim) ────────────────────────
    // Cooldown 45s real time (flags.gs = Date.now()+45000), mood +3, then
    // one branch: <.3 market tip (best-demand crop/fish — top of the sorted
    // list half the time, a random crop/fish the other half — with the
    // price-trend wording), <.6 hot shipper order (genOrders() tops the pool
    // up, then the first available NON-hot order is marked hot=true and its
    // fee is raised ×1.4 in place — the order stays in S.ship.orders; the
    // message names the DESTINATION), <.8 weekend message, else one of the
    // 6 lines. The 'gossip' event fires on every call; the returned message
    // carries the '🗣 ' prefix, exactly as the HTML returns it.
    gossip() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if ((S.flags.gs || 0) > this.now())
            return (0, exports.no)('Mọi người đang bận, chờ một lát rồi hóng tiếp nhé.');
        S.flags.gs = this.now() + 45000;
        this.addStat('mood', 3);
        let msg = '';
        const r = (0, constants_js_1.rnd)();
        if (r < 0.3) {
            const ids = Object.keys(items_js_1.ITEMS).filter((k) => items_js_1.ITEMS[k].c === 'crop' || items_js_1.ITEMS[k].c === 'fish').sort((a, b) => (S.demand[b] || 1) - (S.demand[a] || 1));
            const k = (0, constants_js_1.rnd)() < 0.5 ? ids[0] : (0, constants_js_1.pick)(ids);
            const d = S.demand[k] || 1;
            msg = 'Nghe nói ' + items_js_1.ITEMS[k].n + ' dạo này ' + (d >= 1.02 ? 'đang được giá' : d <= 0.98 ? 'hơi rớt giá' : 'giá ổn định') + ' ở chợ (×' + d.toFixed(2) + ').';
        }
        else if (r < 0.6) {
            this.genOrders();
            const o = S.ship.orders.find((x) => x.state === 'avail' && !x.hot);
            if (o) {
                o.hot = true;
                o.fee = Math.round(o.fee * 1.4 / 100) * 100;
                msg = 'Có người kể "' + o.toName + '" đang chờ đơn gấp, trả hậu hĩnh — ghé bến xe xem đơn 🔥!';
            }
            else {
                msg = 'Hôm nay chưa có tin nóng về đơn hàng.';
            }
        }
        else if (r < 0.8) {
            msg = this.isWeekend() ? 'Cuối tuần này Hồ Sen náo nhiệt lắm, nghe nói có cả đấu giá đồ cổ!' : 'Nghe bảo thứ 7 này Hồ Sen có hội chợ, đấu giá đồ hiếm đấy.';
        }
        else {
            msg = (0, constants_js_1.pick)(world_js_1.GOSSIP_LINES);
        }
        this.event('gossip', 'ok');
        return (0, exports.ok)('🗣 ' + msg, { msg: '🗣 ' + msg });
    }
    // ── Chat (HTML CHAT.send L3663-3681, CHAT.botTick L3682-3695) ─────────────
    /** Send a chat line. Global/zone chat sets the player's bubble only (the
     * HTML sets UI.say and shows the bubble) and fires no quest event.
     * DM: the bot must exist; the once-per-bot-per-day flag 'dmday'+day+botId
     * fires event('chat','dm') (d_chat quest); the reply delay is drawn from
     * the SHARED stream (1200+rnd()*1800ms) and returned so the caller can
     * schedule chatReply() after it. A blocked DM is NOT refused — like the
     * HTML (which logs the line and silently schedules no reply) it returns
     * ok() with NO delayMs, so the client logs the line and expects no
     * reply. Spam cooldown 1200ms (HTML UI.chat.last), via the injected
     * clock; the sim also enforces the HTML's 120-char maxlength. */
    sendChat(ch, text, peerId) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (ch !== 'global' && ch !== 'zone' && ch !== 'dm')
            return (0, exports.no)('Kênh chat không hợp lệ.');
        if (this.now() - this.lastChatMs < 1200)
            return (0, exports.no)('Đừng spam tin nhắn.');
        if (!text.trim() || text.length > 120)
            return (0, exports.no)('Tin nhắn không hợp lệ.');
        this.lastChatMs = this.now();
        if (ch === 'dm') {
            const b = world_js_1.BOTS.find((x) => x.id === peerId);
            if (!b)
                return (0, exports.no)('Không có người này.');
            if (this.isBlocked(peerId))
                return (0, exports.ok)('Đã gửi cho ' + b.name + '.');
            if (this.grudgeOf(peerId))
                return (0, exports.no)(this.grudgeRefusal(peerId));
            const delayMs = 1200 + (0, constants_js_1.rnd)() * 1800;
            if (!S.flags['dmday' + this.day() + peerId]) {
                S.flags['dmday' + this.day() + peerId] = 1;
                this.event('chat', 'dm');
            }
            return (0, exports.ok)('Đã gửi cho ' + b.name + '.', { delayMs });
        }
        // P6 fix (smoke-test catch): the player's own global/zone line must
        // reach the room — the HTML renders it locally (single-player), the FS
        // broadcasts it via onChat like the ambient bot lines (chatTick).
        // Without this, other players never saw what you typed.
        if (this.cb.onChat)
            this.cb.onChat(ch, S.name, text);
        return (0, exports.ok)('Đã gửi.');
    }
    /** The DM reply line (HTML: the setTimeout callback picks from the 5
     * canned replies + pick(bot.say) — 2 shared-stream draws; the delay was
     * drawn by sendChat). Returns '' when the bot does not exist. */
    chatReply(peerId) {
        const b = world_js_1.BOTS.find((x) => x.id === peerId);
        if (!b)
            return '';
        return (0, constants_js_1.pick)([...world_js_1.CHAT_REPLIES, (0, constants_js_1.pick)(b.say)]);
    }
    // ── Quest presentation state (HTML UI.quests L3278-3304) ─────────────────
    /** Everything the client needs for the quest panel, in the HTML's four
     * sections (main / daily / contracts / done) plus a chapter summary.
     * main: non-daily quests that are active or done-but-unclaimed (with
     * def, progress p/n and the claimable flag); daily: today's 3 dailies
     * (same shape); contracts: active shipper contracts (left/total);
     * done: titles of claimed non-daily quests; chapters: per-chapter
     * totals, claimed/done counts and the active quest id. */
    questState() {
        const S = this.s;
        if (!S)
            return { main: [], daily: [], contracts: [], done: [], chapters: [] };
        const main = S.qi.filter((q) => !q.daily && (q.state === 'active' || q.state === 'done')).map((q) => {
            const d = exports.QDEF[q.id];
            return { id: q.id, key: q.key, title: d.title, p: q.p, n: d.goal.n, state: q.state, claimable: q.state === 'done', reward: d.reward };
        });
        // Dailies carry no day field — the day is in the key (id@day, P1).
        const daily = S.qi.filter((q) => q.daily && q.key === q.id + '@' + this.day()).map((q) => {
            const d = exports.QDEF[q.id];
            return { id: q.id, key: q.key, title: d.title, p: q.p, n: d.goal.n, state: q.state, claimable: q.state === 'done', reward: d.reward };
        });
        // Contracts: the HTML card shows the employer + job emoji, shifts left
        // and the per-shift wage (XP comes from the job level of working the
        // shift, not from the contract itself).
        const contracts = S.contracts.filter((c) => c.status === 'active').map((c) => ({ id: c.id, employer: c.employer, job: c.job, jobName: (jobs_js_1.JOBS[c.job] || {}).n || c.job, jobEmoji: (jobs_js_1.JOBS[c.job] || {}).e || '', left: c.left, total: c.total, pay: c.wage }));
        const done = S.qi.filter((q) => !q.daily && q.state === 'claimed').map((q) => exports.QDEF[q.id].title);
        const chapters = [];
        for (const q of S.qi.filter((x) => !x.daily)) {
            const def = exports.QDEF[q.id];
            const ch = def.ch ?? '';
            let row = chapters.find((c) => c.ch === ch);
            if (!row) {
                row = { ch, total: 0, claimed: 0, done: 0, activeId: null };
                chapters.push(row);
            }
            row.total++;
            if (q.state === 'claimed')
                row.claimed++;
            else if (q.state === 'done')
                row.done++;
            else if (q.state === 'active' && !row.activeId)
                row.activeId = q.id;
        }
        return { main, daily, contracts, done, chapters };
    }
    // ── P6: read-only snapshot helpers ────────────────────────────────────────
    // No behaviour change, no ledger writes — pure reads for the server's
    // 'query' handler and the 'world' broadcast. All return copies.
    // ── Phase 11: job postings (HTML UI.board L2049) ───────────────────────
    // Today's 4 postings (genPostings), enriched with the job name/emoji so
    // the board panel never hard-codes job display data. The client signs a
    // contract via the 'acceptPosting' action (protocol.ts); the panel
    // re-queries after signing (the accepted posting leaves the list).
    postingsSnapshot() {
        const S = this.s;
        if (!S)
            return [];
        return S.postings.map((p) => ({
            id: p.id,
            employer: p.employer,
            job: p.job,
            jobName: (jobs_js_1.JOBS[p.job] || {}).n || p.job,
            jobEmoji: (jobs_js_1.JOBS[p.job] || {}).e || '',
            wage: p.wage,
            shifts: p.shifts,
            minLv: p.minLv,
        }));
    }
    /** Ship orders: the active order + the available pool (HTML S.ship). */
    ordersSnapshot() {
        const S = this.s;
        if (!S)
            return { active: null, available: [] };
        const ao = this.activeOrder();
        return {
            active: ao ? { ...ao } : null,
            available: S.ship.orders.filter((o) => o.state === 'avail').map((o) => ({ ...o })),
        };
    }
    /** Farm: the 8 plots + the watering-can stock (HTML S.farm).
     *  Woodcutting rides the same polled snapshot (the client polls query
     *  'farm' every 30 s with the HUD poll, every 4 s while on the farm):
     *  `woodcut` maps each CHOP_TREES id to { left, isStump, regrowInMin }
     *  (regrowInMin = game-minutes until the stump regrows, 0 when
     *  standing) — the client agent reads the tree states from here, there
     *  is no separate 'woodcut' query. Mining rides it too (2026-12-13):
     *  `mine` = { stock, cap }, the SHARED ore stock for the cave HUD. */
    farmSnapshot() {
        const S = this.s;
        if (!S)
            return { plots: [], water: 0, woodcut: {}, mine: this.mineSnapshot() };
        return {
            plots: S.farm.plots.map((p) => ({
                crop: p.crop,
                name: p.crop ? (jobs_js_1.CROPS[p.crop] ? jobs_js_1.CROPS[p.crop].n : p.crop) : null,
                prog: p.prog,
                water: p.water,
            })),
            water: S.farm.water || 0,
            woodcut: this.woodcutSnapshot(),
            mine: this.mineSnapshot(),
        };
    }
    /** Market: live listings + the bot market budget (HTML S.mk / S.mkBudget). */
    marketList() {
        const S = this.s;
        if (!S)
            return { listings: [], mkBudget: 0 };
        return { listings: S.mk.listings.map((l) => ({ ...l })), mkBudget: S.mkBudget || 0 };
    }
    /** Ambient-entity snapshot in the protocol.ts WorldSnapshot shape (the
     * server 'world' broadcast, ~2 Hz). Positions are tiles, city scene.
     * Part B fix B3: wild pets now send their LIVE positions (they wander
     * in petsTick) with species + colour, and adopted pets ride along too
     * (they follow the player / stay home — the sim stores their live
     * position in this.owned). The thief has no fixed name/look
     * (thief-name fix): only the seeded pedestrian look is sent, and only
     * while active.
     * Phase 5: every bot/vendor/police/NPC now carries its look (stored at
     * spawn / fixed per identity — never re-randomised here), so the client
     * no longer falls back to the same default look for everyone. Pets are
     * animals and carry no human look (the renderer draws species/colour). */
    rosterSnapshot() {
        // B2 (G-2.1): the sim already sets say/sayT on bots (chatTick),
        // vendors, police ('Đứng lại!'), peds (pickpocket victim) and the
        // thief ('❗' on discover) — but the snapshot carried none of it, so
        // the client could never draw a bubble. The spread sends the bubble
        // only while it is live (sayT>0, non-empty line); NPCs/pets never
        // bubble in the HTML (drawOverlay L3352-3372 has no branch for them).
        const saySpread = (say, sayT) => sayT > 0 && say ? { say, sayT } : {};
        const bots = this.botsRoster().map((b) => ({
            id: b.id, kind: 'bot', x: b.x, y: b.y, moving: b.moving, label: b.name,
            look: lookWire(b.look || seededLook(b.id)),
            // Chibi (2026-12-08): the 10 VH_Bots wear their designed
            // appearances (botAppearance falls back to a deterministic
            // ped-style draw for harness stand-ins like 'nb0').
            appearance: (0, appearance_js_1.botAppearance)(b.id),
            ...saySpread(b.say, b.sayT),
        }));
        const vendors = this.vendorsRoster().map((v) => ({
            id: v.shop, kind: 'vendor', x: v.x, y: v.y, moving: v.moving, label: v.name, cart: v.cart,
            look: lookWire(v.look || exports.VENDOR_LOOKS[v.shop] || seededLook(v.shop)),
            // Chibi (2026-12-08): Bà Năm xôi + Anh Tùng bánh mì, designed.
            appearance: (0, appearance_js_1.vendorAppearance)(v.shop),
            ...saySpread(v.say, v.sayT),
        }));
        const police = this.policeRoster().map((p) => ({
            // B2 (G-2.2): HTML draws "🚓 Công an" over police (drawOverlay
            // L3360, blue #8fc7ee — the colour is the renderer's job, the
            // label rides here so it renders at all).
            id: p.id, kind: 'police', x: p.x, y: p.y, label: '🚓 Công an',
            look: lookWire(p.look || (0, clothes_js_2.randLook)((0, constants_js_1.mulberry)((0, constants_js_1.strHash)(p.id)), true)),
            // Chibi (2026-12-08): po0..po4 — same navy uniform, distinct faces.
            appearance: (0, appearance_js_1.policeAppearance)(p.id),
            ...saySpread(p.say, p.sayT),
        }));
        const pets = [
            // Part B fix B3 (G-5.2): live x/y + species + colour — the renderer
            // draws each pet as its own species/colour instead of one orange cat.
            ...this.wildPets().map((p) => ({
                id: p.id, kind: 'pet', x: p.x, y: p.y, moving: p.moving,
                label: p.name, species: p.species, petCol: p.col,
            })),
            // Part B fix B3 (owned-pet follow, audit §5.11): adopted pets ride
            // in the same array — the client draws them like any pet, at their
            // live follow/home position. (Pet tap UI is G-4.13, out of scope.)
            ...this.ownedPetEnts(),
        ];
        const th = this.s ? this.s.thief : null;
        let thief = null;
        if (th && th.active && th.mode !== 'gone') {
            const look = this.thiefLook();
            thief = {
                id: 'thief', kind: 'thief', x: th.x, y: th.y, flee: th.mode === 'flee',
                // Phase 5: full seeded look (was top/bottom only — skin/hair
                // defaulted to 0, so the thief always had the default face).
                ...(look ? { look: lookWire(look) } : {}),
                // Chibi (2026-12-08): one fixed thief look (dark navy jacket,
                // grey cap, half-shut eyes) — the same silhouette every
                // respawn, so players learn to spot him.
                appearance: appearance_js_1.THIEF_APPEARANCE,
                // B2 (G-2.1): the "❗" bubble (thiefDiscover/thiefBurglarDiscover
                // — runtime-only fields, never in the save).
                ...saySpread(this.thiefSay, this.thiefSayT),
            };
        }
        const npcs = this.npcPositions().map((n) => ({
            id: n.id, kind: 'npc', x: n.x, y: n.y, label: n.name,
            look: lookWire(n.look || exports.NPC_LOOKS[n.id] || seededLook(n.id)),
            // Chibi (2026-12-08): the 5 quest NPCs wear their designed
            // appearances (distinct faces, hats, props) instead of a seeded look.
            ...(appearance_js_1.NPC_CHARACTER[n.id] ? { appearance: appearance_js_1.CHARACTER_APPEARANCES[appearance_js_1.NPC_CHARACTER[n.id]] } : {}),
        }));
        // Phase 7: the 46 pedestrians — kind 'ped' keeps them distinguishable
        // from named NPCs (kind 'npc') and bots; no label, so the client draws
        // the character with its look but no floating name (HTML peds show a
        // name only in the interaction list, not as a world label).
        // Late night (22:00–04:00): only the first activePedCount peds are
        // shown — the streets are more deserted (see LATE_NIGHT_PED_COUNT).
        // The live roster (pedsRoster) still holds all 46.
        const peds = this.pedsRoster().slice(0, activePedCount(this.hour())).map((p) => ({
            id: p.id, kind: 'ped', x: p.x, y: p.y, moving: p.moving,
            look: lookWire(p.look || seededLook(p.id)),
            // Chibi (2026-12-08): deterministic per-id appearance — the same
            // ped looks the same every session, never re-drawn per snapshot.
            appearance: (0, appearance_js_1.pedAppearance)(p.id),
            ...saySpread(p.say, p.sayT),
        }));
        // Phase 12: the moving traffic vehicles. x/y are derived from the
        // axis/lane/p triple exactly like the HTML draw loop (user file
        // L3211): axis 'x' → (p, lane+0.5), axis 'y' → (lane+0.5, p).
        // kind/colour/axis ride along so the client draws the real vehicle,
        // not a placeholder. Part B fix B12 (D1): the HTML draw loop gates
        // on WORLD.tcount (L3211), so only the first tcount of the 40
        // spawned vehicles are snapshotted — the rest are parked off-screen
        // until the ramp brings them in (trafficTick).
        const traffic = this.trafficRoster().slice(0, this.tcount).map((v) => ({
            id: v.id, kind: 'traffic',
            x: v.axis === 'x' ? v.p : v.lane + 0.5,
            y: v.axis === 'x' ? v.lane + 0.5 : v.p,
            moving: true, vehKind: v.kind, vehCol: v.col, vehAxis: v.axis,
        }));
        // Part B fix B3 (G-5.1): shop staff — standing attendants with the
        // POIDEF `who` name + seeded look; fd 0 (front, HTML fd:true).
        // The label renders yellow + within 4 tiles on the client (B2's
        // label code + the HTML L3368-3369 rule — see renderer drawEntity).
        const staff = this.staffRoster().map((s) => ({
            id: s.id, kind: 'staff', x: s.x, y: s.y, label: s.name,
            look: lookWire(s.look), fd: 0, fl: s.fl,
            // Chibi (2026-12-08): the 7 designed shopkeepers wear their
            // designed appearances; the other 22 roles wear theirs too
            // (staffAppearance: exact POI key → base type → deterministic
            // fallback — never null, so every staff member renders).
            appearance: appearance_js_1.STAFF_CHARACTER_BY_POI[s.poi]
                ? appearance_js_1.CHARACTER_APPEARANCES[appearance_js_1.STAFF_CHARACTER_BY_POI[s.poi]]
                : (0, appearance_js_1.staffAppearance)(s.poi),
        }));
        // Part B fix B9 (G-4.19): parked mopeds ride the snapshot so the
        // client can tap them — HTML WORLD.build L2498 (6 bikes, Z30/Z34)
        // + pickAt L3397 (cd>0 bikes are untappable). `avail` is the live
        // cooldown (Sim moped cdUntil vs playSec); the renderer still draws
        // all six (the HTML draws the prop unconditionally too).
        const mopeds = this.mopeds.map((m) => ({
            id: m.id, x: m.x, y: m.y, avail: (this.s?.playSec || 0) >= m.cdUntil,
        }));
        return { bots, vendors, police, pets, thief, npcs, peds, traffic, staff, mopeds, t: this.now() };
    }
    // ── Bank & Rent Arrears (HTML L903-908, L1205-1211) ─────────────────────
    deposit(a) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        a = Math.round(a);
        if (!(a > 0))
            return (0, exports.no)('Nhập số tiền hợp lệ.');
        const r = this.post({ from: 'cash', to: 'bank', gross: a, type: 'deposit' });
        if (!r.ok)
            return r;
        this.event('deposit', 'bank', a);
        return (0, exports.ok)('Đã gửi ' + (0, constants_js_1.fm)(a) + '.');
    }
    withdraw(a) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        a = Math.round(a);
        if (!(a > 0))
            return (0, exports.no)('Nhập số tiền hợp lệ.');
        const r = this.post({ from: 'bank', to: 'cash', gross: a, type: 'withdraw' });
        return r.ok ? (0, exports.ok)('Đã rút ' + (0, constants_js_1.fm)(a) + '.') : r;
    }
    interestPreview() {
        const S = this.s;
        if (!S)
            return 0;
        return Math.floor(Math.min(S.bank, constants_js_1.CFG.interestCap) * constants_js_1.CFG.interestRate);
    }
    // ── Part B fix B11 (G-3.5): bank panel data (HTML UI.bank L3730) ───────
    // Interest rate + cap + tomorrow's preview (interestPreview, the sim's
    // rule — never a client-computed number) plus the last 8 ledger rows
    // that touch cash or the bank, in the HTML's filter and order
    // (filter from/to cash|bank, slice(-8), reversed). The client renders
    // the TYPEVN/ECON_LABEL text and the +/−/⇄ sign from from/to.
    bankSnapshot() {
        const S = this.s;
        if (!S)
            return { rate: constants_js_1.CFG.interestRate, cap: constants_js_1.CFG.interestCap, preview: 0, ledger: [] };
        const rows = S.ledger
            .filter((e) => e.from === 'cash' || e.to === 'cash' || e.from === 'bank' || e.to === 'bank')
            .slice(-8)
            .reverse()
            .map((e) => ({ type: e.type, tax: e.tax, gross: e.gross, net: e.net, from: e.from, to: e.to }));
        return { rate: constants_js_1.CFG.interestRate, cap: constants_js_1.CFG.interestCap, preview: this.interestPreview(), ledger: rows };
    }
    payArrears() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const due = S.home.arrears * this.tierInfo().rent() + (S.home.locked ? 20000 : 0);
        const r = this.spend(due, 'rent', 'arrears');
        if (!r.ok)
            return r;
        S.home.arrears = 0;
        S.home.locked = false;
        return (0, exports.ok)('Đã trả ' + (0, constants_js_1.fm)(due) + '. Phòng được mở lại.');
    }
    // ── Pawn (HTML SRV.pawnValue/pawnItem/redeem, L908-925) ──────────────────
    // Pawn value is 45% of ref; redeem costs loan + 10% fee within 3 game days.
    pawnValue(id) {
        return Math.floor(items_js_1.ITEMS[id].p * .45);
    }
    pawnItem(id) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (!items_js_1.ITEMS[id] || !items_js_1.ITEMS[id].pawn)
            return (0, exports.no)('Tiệm không nhận món này.');
        // Anti-clone (2026-12-03): a bound unit can be pawned, but the loan
        // stays locked (otherwise pawn → trade the cash = the same hole).
        // Unbound-first take: the pawned unit is bound only when no unbound
        // unit is left. The ticket remembers it for redeem().
        const taken = this.takeCount(id, 1);
        if (!taken.ok)
            return (0, exports.no)('Bạn không có món này.');
        const loan = this.pawnValue(id), fee = Math.floor(loan * .1);
        S.pawn.push({ id: (0, constants_js_1.uid)('pw'), item: id, loan, fee, due: this.day() + 3, bound: taken.bound > 0 });
        if (taken.bound > 0)
            this.earnLocked(loan, 'pawn_loan', id);
        else
            this.earn(loan, 'pawn_loan', id);
        return (0, exports.ok)('Cầm ' + items_js_1.ITEMS[id].n + ' nhận ' + (0, constants_js_1.fm)(loan) + '. Chuộc trong 3 ngày game với ' + (0, constants_js_1.fm)(loan + fee) + '.');
    }
    redeem(pid) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const p = S.pawn.find(x => x.id === pid);
        if (!p)
            return (0, exports.no)('Không tìm thấy phiếu cầm.');
        const r = this.spend(p.loan + p.fee, 'pawn_redeem', p.item, 'redeem:' + pid);
        if (!r.ok)
            return r;
        S.pawn = S.pawn.filter(x => x !== p);
        // Anti-clone (2026-12-03): a bound pawn ticket redeems as a bound unit.
        this.addItem(p.item, 1, p.bound ? 1 : 0);
        return (0, exports.ok)('Đã chuộc ' + items_js_1.ITEMS[p.item].n + '.');
    }
    // ── Main Tick (HTML SRV.tick, L1800-1812) ────────────────────────────────
    tick(dt) {
        const S = this.s;
        if (!S)
            return;
        // P1 DEVIATION (documented): the HTML advances playSec in GAME.loop via
        // SRV.playTick(dt). The FS has no GAME.loop — the server tick IS the
        // loop, so playTick is folded in here (same effect, same numbers).
        // P7: except during catchUp() — the HTML load-time catch-up runs
        // SRV.tick directly, bypassing the loop, so playSec stays frozen there.
        if (!this._catchUp)
            this.playTick(dt);
        const dtm = dt * (0, constants_js_1.MPM)();
        S.clock += dtm;
        this.tickStats(dtm);
        this.tickFarm(dtm);
        this.tickPets(dtm);
        this.petRespawnTick(); // P3: respawn due pets (HTML: WORLD.update, per frame)
        this.burgTick(dt);
        this.thiefTick(dt);
        this.weather();
        this.floodUpdate(dtm);
        this.eventTick();
        // Fatigue decay
        Object.keys(S.fat).forEach(k => { S.fat[k] = Math.max(0, S.fat[k] - dtm * 0.5); });
        // Hourly events
        const hr = Math.floor(S.clock / 60);
        while (S.lastHr < hr) {
            S.lastHr++;
            this.hourly();
        }
        // Daily events
        const d = this.day();
        // Rent-debt guard (user order 2026-12-04 21:38): a big day-jump (old save,
        // server paused for days) must not create phantom rent debt — one
        // catch-up runs at most 2 days of daily(), so it can add at most
        // 2 arrears (never locks a clean room) and at most 2 days of charges.
        // Normal play crosses one day at a time, so this never triggers there.
        if (d - S.lastDay > 2)
            S.lastDay = d - 2;
        while (S.lastDay < d) {
            S.lastDay++;
            this.daily();
        }
        this.jailTick();
        this.paroleTick();
        this.ugcTick();
        // Order timeout (P2 owns orders; activeOrder is ported, failOrder too)
        const ao = this.activeOrder();
        if (ao && ao.t0 != null && this.now() - ao.t0 > ao.limit * 1000) {
            this.failOrder('Quá thời gian giao hàng.');
        }
        this.wanted();
    }
    hourly() {
        const S = this.s;
        if (!S)
            return;
        this.hourEvents();
        for (const k in S.demand)
            S.demand[k] += (1 - S.demand[k]) * 0.05;
        this.seasonTick(); // P-CHAINS2: pin event demand after reversion
        this.bizHour();
        this.mkHour();
    }
    daily() {
        const S = this.s;
        if (!S)
            return;
        // Rain streak -> flood (user order 2026-12-04 21:15, definition
        // confirmed 2026-12-04 22:33): "cứ 3 ngày mưa liên tục sẽ gây ra
        // ngập đường". flags.rainMin holds the rain minutes of the day that
        // just ended (accumulated in floodUpdate); the day counts as rainy
        // when it rained AT ALL during the day (rainMin > 0) — the user
        // confirmed "cứ 3 ngày có mưa là ngập đường". The streak lives in
        // the save (flags.rainStreak), so it survives a restart. When it
        // reaches FLOOD_RAIN_STREAK_DAYS the streets flood (S.flood = 1);
        // the water recedes on dry weather in floodUpdate. The note fires
        // once per flood (guarded by the flood level).
        {
            const endedRainy = (S.flags.rainMin || 0) > 0;
            const streak = endedRainy ? (S.flags.rainStreak || 0) + 1 : 0;
            S.flags.rainStreak = streak;
            S.flags.rainMin = 0;
            if (streak >= ambient_js_1.FLOOD_RAIN_STREAK_DAYS && (S.flood || 0) < 0.35) {
                S.flood = 1;
                this.note('🌊 Mưa 3 ngày liên tiếp! Một số ngõ (Ngõ Khởi Đầu, Ngõ Cây Đa, Phố Cổ, Khu Trọ, Chợ Gạo) bắt đầu ngập — đi bộ rất chậm, xe máy lội tốt hơn.', 'warn');
            }
        }
        // P-CHAINS2: snapshot the ledger at end of day (pushed BEFORE the new
        // day's transactions: interest, shop fees... belong to the new day).
        if (!S.econHist)
            S.econHist = [];
        S.econHist.push({ day: this.day() - 1, src: { ...S.econ.src }, snk: { ...S.econ.snk } });
        if (S.econHist.length > 8)
            S.econHist.shift();
        // P-CHAINS2: season start/end notes
        {
            const d = this.day(), p = d - 1;
            if (this.tetActive(d) && !this.tetActive(p)) {
                this.note('🧧 Tết đến! Cầu món nấu tăng mạnh (×1,30) đến hết ngày ' + (d + (45 - ((d - 1) % 60)) - 1) + ' — nấu món bán rất được giá.', 'quest');
            }
            if (!this.tetActive(d) && this.tetActive(p)) {
                this.note('🧧 Đã hết Tết, cầu món nấu trở lại bình thường.', 'info');
            }
            if (this.weekendMarketActive(d) && !this.weekendMarketActive(p)) {
                this.note('🎪 Cuối tuần: phiên chợ đông khách, cầu nông sản và cá tươi tăng (×1,15).', 'quest');
            }
        }
        // P2-10: bot budgets split — shop 300k + market 300k/day (total 600k).
        S.bizBudget = Math.floor(constants_js_1.CFG.botBudgetPerDay / 2);
        S.mkBudget = constants_js_1.CFG.botBudgetPerDay - S.bizBudget;
        // Bank interest: idempotent per day (FR-CORE-033)
        const i = this.interestPreview();
        if (i > 0) {
            const r = this.earn(i, 'interest', 'day' + this.day(), 'int:' + this.day());
            if (r.ok)
                this.note('Lãi ngân hàng hôm nay: +' + (0, constants_js_1.fm)(i), 'good');
        }
        this.homeDay();
        this.bizDay();
        this.sinksDay();
        S.pawn = S.pawn.filter(p => {
            if (this.day() > p.due) {
                this.note('Phiếu cầm ' + items_js_1.ITEMS[p.item].n + ' quá hạn, tiệm đã thanh lý.', 'warn');
                return false;
            }
            return true;
        });
        this.genDailies();
        this.genPostings();
        this.genOrders();
        S.contracts = S.contracts.filter(c => c.status === 'active' || this.day() - (c.day || 0) < 4);
        this.note('Sang ngày ' + this.day() + '. Nhiệm vụ hằng ngày đã làm mới.');
        this.changed();
    }
    hourEvents() {
        const S = this.s;
        if (!S)
            return;
        // P-SINKS-AUDITFIX (D1): use the hour being processed, not the final
        // clock — sleeping 8h past 19h still runs the 19h lottery draw.
        const hh = S.lastHr % 24;
        if (hh === 7 || hh === 17) {
            this.note('🚦 Giờ cao điểm! Đường đông xe cộ, phí ship ×1.3 đến ' + (hh === 7 ? '8:30' : '18:30') + '.', 'quest');
        }
        if (this.isWeekend() && hh === 8) {
            this.note('🎪 Hội chợ cuối tuần ở Quảng Trường Hồ Sen đã mở: đấu giá đồ hiếm và thi thiết kế áo!', 'quest');
        }
        if (hh === constants_js_1.LOTTO_DRAW_HOUR)
            this.drawLotto(Math.floor(S.lastHr / 24) + 1);
    }
    // ── Xổ số (number-picking lottery, 2026-12-03) ───────────────────────────
    // Replaces the old veso tiered lottery entirely: no veso item, no
    // tiered prizes, no auto-pay, no daily cap. The player picks numbers
    // 00–99 (lottoBuy, 10.000 ₫/number, any quantity); the daily 19h draw
    // picks 10 DISTINCT numbers; each matching ticket wins ×5 (50.000 ₫)
    // as a PENDING claim at the quán nước / cửa hàng (lottoClaim) — the
    // winnings are never auto-paid. Unclaimed winnings expire at the next
    // day's draw. EV is 0.5× stake by design (money sink).
    /** The 10 drawn numbers for a game day — deterministic from the day
     *  (mulberry(strHash('lotto:'+day))), so every player sees THE SAME 10
     *  numbers on the same day with no server coordination. Sorted
     *  ascending for display. Uses its own seeded PRNG — NEVER the shared
     *  Math.random stream (see the desync note at ~line 1188). */
    static lottoNumbersForDay(day) {
        const rng = (0, constants_js_1.mulberry)((0, constants_js_1.strHash)('lotto:' + day));
        const pool = Array.from({ length: 100 }, (_, i) => i);
        for (let i = 0; i < constants_js_1.LOTTO_COUNT; i++) {
            const j = i + Math.floor(rng() * (100 - i));
            const t = pool[i];
            pool[i] = pool[j];
            pool[j] = t;
        }
        return pool.slice(0, constants_js_1.LOTTO_COUNT).sort((a, b) => a - b);
    }
    /** Buy tickets: number `n` (00–99) × quantity `q`, 10.000 ₫ per number.
     *  Buying at/after 19h is for the NEXT day's draw. Fixed price — no
     *  demand bump (unlike shop buy). Server-side validation only: the
     *  client never computes a price or a payout. */
    lottoBuy(n, q) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (!Number.isInteger(n) || n < 0 || n > 99)
            return (0, exports.no)('Chọn một số từ 00 đến 99.');
        if (!Number.isInteger(q) || q < 1)
            return (0, exports.no)('Chọn ít nhất 1 vé.');
        if (!S.lotto)
            S.lotto = { day: 0, tickets: [], drawnDay: 0, numbers: [], pending: null, lastResult: null };
        const target = this.hour() >= constants_js_1.LOTTO_DRAW_HOUR ? this.day() + 1 : this.day();
        if (S.lotto.day !== target) {
            S.lotto.day = target;
            S.lotto.tickets = [];
        }
        const need = constants_js_1.LOTTO_PRICE * q;
        const r = this.spend(need, 'lottery', 'lotto:' + target + ':' + n);
        if (!r.ok)
            return r;
        const t = S.lotto.tickets.find((x) => x.n === n);
        if (t)
            t.q += q;
        else
            S.lotto.tickets.push({ n, q });
        this.changed();
        return (0, exports.ok)('Đã mua ' + q + ' vé số ' + String(n).padStart(2, '0') + ' cho kỳ ngày ' + target + ' (' + (0, constants_js_1.fm)(need) + ').');
    }
    /** Claim pending winnings from the last draw (quán nước / cửa hàng).
     *  The win is paid via the ledger with a day-scoped idem key
     *  ('lotto-win:'+day) so a double-submit can never pay twice. While
     *  paroled, claiming is an earning action and is refused (like every
     *  other earning action); buying tickets is spending and stays allowed. */
    lottoClaim() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const pb = this.paroleEarningBlock();
        if (pb)
            return pb;
        if (!S.lotto || !S.lotto.pending)
            return (0, exports.no)('Không có tiền thưởng chờ nhận.');
        const { day, amount } = S.lotto.pending;
        const r = this.earn(amount, 'lottery_win', 'lottery', 'lotto-win:' + day);
        if (!r.ok)
            return r;
        S.lotto.pending = null;
        this.changed();
        return (0, exports.ok)('Đã nhận thưởng xổ số ngày ' + day + ': +' + (0, constants_js_1.fm)(amount) + '.');
    }
    /** Read-only status for the lottery panel / results board: today's
     *  target day, tickets held, last draw (numbers + own result), pending
     *  claim. Prices come from the server — the client never computes them. */
    lottoStatus() {
        const S = this.s;
        if (!S) {
            return {
                price: constants_js_1.LOTTO_PRICE, mult: constants_js_1.LOTTO_WIN_MULT, drawHour: constants_js_1.LOTTO_DRAW_HOUR, count: constants_js_1.LOTTO_COUNT,
                day: this.day(), targetDay: this.day(), tickets: [],
                drawnDay: 0, numbers: [], pending: null, lastResult: null,
            };
        }
        if (!S.lotto)
            S.lotto = { day: 0, tickets: [], drawnDay: 0, numbers: [], pending: null, lastResult: null };
        const targetDay = this.hour() >= constants_js_1.LOTTO_DRAW_HOUR ? this.day() + 1 : this.day();
        return {
            price: constants_js_1.LOTTO_PRICE, mult: constants_js_1.LOTTO_WIN_MULT, drawHour: constants_js_1.LOTTO_DRAW_HOUR, count: constants_js_1.LOTTO_COUNT,
            day: this.day(), targetDay,
            tickets: S.lotto.day === targetDay ? S.lotto.tickets.map((t) => ({ ...t })) : [],
            drawnDay: S.lotto.drawnDay, numbers: [...S.lotto.numbers],
            pending: S.lotto.pending ? { ...S.lotto.pending } : null,
            lastResult: S.lotto.lastResult ? { ...S.lotto.lastResult } : null,
        };
    }
    /** The daily 19h draw (hourEvents hook). Settles this player's tickets
     *  for `day`: a matching number wins LOTTO_WIN_MULT × stake per ticket.
     *  Winnings become a PENDING claim (never auto-paid); an unclaimed
     *  pending from an earlier day expires here. The draw numbers are
     *  day-seeded (identical for every player); the room announcement is
     *  gated once-per-day server-side (onLottoDraw), while the player's
     *  own win/loss goes out as a PRIVATE note (onNoteSelf) so the room
     *  chat is not spammed once per online player. Returns the draw. */
    drawLotto(day) {
        const S = this.s;
        const zero = { day: day || this.day(), numbers: [], win: 0, played: 0 };
        if (!S)
            return zero;
        if (!S.lotto)
            S.lotto = { day: 0, tickets: [], drawnDay: 0, numbers: [], pending: null, lastResult: null };
        day = day || this.day();
        if (S.lotto.drawnDay === day)
            return zero; // already drawn today
        const numbers = Sim.lottoNumbersForDay(day);
        S.lotto.drawnDay = day;
        S.lotto.numbers = numbers;
        // Unclaimed winnings from an earlier day expire at this draw.
        if (S.lotto.pending && S.lotto.pending.day !== day)
            S.lotto.pending = null;
        const played = S.lotto.day === day ? S.lotto.tickets.reduce((a, t) => a + t.q, 0) : 0;
        let win = 0;
        if (S.lotto.day === day) {
            for (const t of S.lotto.tickets) {
                if (numbers.includes(t.n))
                    win += t.q * constants_js_1.LOTTO_PRICE * constants_js_1.LOTTO_WIN_MULT;
            }
            S.lotto.tickets = [];
        }
        S.lotto.lastResult = { day, win };
        if (win > 0)
            S.lotto.pending = { day, amount: win };
        this.changed();
        if (this.cb.onLottoDraw)
            this.cb.onLottoDraw(day, numbers);
        const nums = numbers.map((n) => String(n).padStart(2, '0')).join(' · ');
        if (win > 0) {
            this.noteSelf('🎉 Xổ số ngày ' + day + ': ' + nums + ' — bạn trúng ' + (0, constants_js_1.fm)(win) + '! Đến quán nước hoặc cửa hàng nhận thưởng.', 'win');
        }
        else if (played > 0) {
            this.noteSelf('🎰 Xổ số ngày ' + day + ': ' + nums + ' — vé của bạn không trúng số nào. Mai mua lại nhé.', 'info');
        }
        return { day, numbers, win, played };
    }
    // ── Weather / Flood / Season (HTML L1477-1499, L1814-1845, L2044-2051) ──
    // Weather (user order 2026-12-04 21:15 — per-season rain rates, see
    // rollSeasonWeather in ambient.ts: summer 20%, autumn 15%, spring 30%,
    // rainy season 60%). The old HTML weather() (L1477) was a Markov chain
    // with fixed thresholds (sun-case cloud .2 / rain .25) that rained
    // ~18% of the time in EVERY season. The user replaced that with exact
    // rates. The roll cadence (wxNext ri(150,330) game minutes) is
    // unchanged, and the roll still draws exactly one rnd() per tick.
    weather() {
        const S = this.s;
        if (!S || S.clock < S.wxNext)
            return;
        S.weather = (0, ambient_js_1.rollSeasonWeather)(this.day(), (0, constants_js_1.rnd)());
        S.wxNext = S.clock + (0, constants_js_1.ri)(150, 330);
    }
    floodUpdate(dtm) {
        const S = this.s;
        if (!S)
            return;
        // Rain minutes for the flood streak (see daily()): a day counts as
        // rainy when it rained at all (rainMin > 0) — user-confirmed
        // 2026-12-04 22:33.
        if (S.weather === 'rain') {
            S.flags.rainMin = (S.flags.rainMin || 0) + dtm;
        }
        // The streets flood ONLY after 3 consecutive rainy days (user order
        // 2026-12-04 21:15) — rain alone no longer raises the water (the old
        // dtm/40 accumulation flooded on any single shower). Once flooded,
        // the water recedes only on dry weather (dtm/120 per dry minute).
        const f0 = S.flood || 0;
        if (f0 > 0 && S.weather !== 'rain') {
            S.flood = (0, constants_js_1.clamp)(f0 - dtm / 120, 0, 1);
        }
        if (f0 >= 0.2 && (S.flood || 0) < 0.2) {
            this.note('Nước đã rút, các ngõ đi lại bình thường.', 'info');
            S.flags.fw = 0;
        }
    }
    tetActive(d) {
        // Tet = end of spring (user order 2026-12-04 22:33): days 40-45 of
        // each 60-day year (spring is days 31-45), repeating every year.
        return ((d - 1) % 60) >= 39 && ((d - 1) % 60) < 45;
    }
    weekendMarketActive(d) {
        return ((d - 1) % 7) >= 5; // Sat-Sun (day 6-7)
    }
    seasonTick() {
        const S = this.s;
        if (!S)
            return;
        const d = this.day();
        if (this.tetActive(d)) {
            for (const id of TET_DISHES)
                S.demand[id] = 1.30;
        }
        if (this.weekendMarketActive(d)) {
            for (const id of WK_FRESH)
                S.demand[id] = 1.15;
        }
    }
    // ── Wealth Tax & Sinks (HTML L1846-1868) ────────────────────────────────
    wealthTaxDay() {
        const S = this.s;
        if (!constants_js_1.WEALTH_TAX.enabled || !S)
            return 0;
        const base = Math.max(0, S.cash + S.bank - constants_js_1.WEALTH_TAX.threshold);
        const tax = Math.floor(base * constants_js_1.WEALTH_TAX.rate);
        if (tax <= 0)
            return 0;
        // HTML: spend(tax,'wealth_tax','tax:'+day) — NO idem key (P0 added
        // 'wealth:'+day; removed in P1 — daily() already runs once per day).
        const r = this.spend(tax, 'wealth_tax', 'tax:' + this.day());
        if (r.ok)
            this.note('💸 Thuế tài sản hôm nay: −' + (0, constants_js_1.fm)(tax) + ' (0,2% phần tài sản vượt 10 triệu).', 'warn');
        return tax;
    }
    sinksDay() {
        const S = this.s;
        if (!S)
            return;
        this.wealthTaxDay();
        // Maintenance: car 40k/day, motorbike 10k/day (base price, NOT ×5)
        if (S.inv.xehoi > 0)
            this.spend(40000, 'car_maint', 'car:' + this.day());
        if (S.inv.xemay > 0)
            this.spend(10000, 'bike_maint', 'bike:' + this.day());
        // Branch 2 fee: 40k/day
        if (S.branch2 && S.branch2.owned)
            this.spend(40000, 'branch_fee', 'branch2:' + this.day());
        // Apartment rent: 60k/day/apt, ~80% occupied
        for (let i = 0; i < (S.apts || 0); i++) {
            if ((0, constants_js_1.rnd)() < 0.8)
                this.earn(60000, 'apartment_rent', 'apt:' + this.day() + ':' + i);
        }
        // Pet toy: +5 affection/day for adopted pets with a toy (P3 owns pets;
        // the shape is fixed here so sinksDay is complete).
        if (S.petAff) {
            for (const id in S.petAff) {
                const a = S.petAff[id];
                if (a && a.owned && a.toy)
                    a.v = Math.min(100, a.v + 5);
            }
        }
    }
    homeDay() {
        const S = this.s;
        if (!S)
            return;
        const d = this.day();
        // P-SINKS: villa sublets 2 rooms (18k each, ~80% occupied), house 1.
        if (S.home.type === 'owned' || S.home.type === 'villa') {
            if (S.home.sublet) {
                const rooms = S.home.type === 'villa' ? 2 : 1;
                for (let i = 0; i < rooms; i++) {
                    if ((0, constants_js_1.rnd)() < 0.8)
                        this.earn(18000, 'sublease', 'daily', 'sub:' + d + ':' + i);
                }
            }
            return;
        }
        if (d <= S.home.freeUntil)
            return;
        const r = this.spend(this.tierInfo().rent(), 'rent', 'day' + d, 'rent:' + d);
        // A dup (already paid this day — same idem key across a catch-up) is
        // NOT a missed rent: without this, a solvent player would gain a phantom
        // arrears mark from the second daily() of one catch-up (same convention
        // as p2ptrade's `!r.ok && !r.dup`).
        if (!r.ok && !r.dup) {
            S.home.arrears++;
            this.note('Không đủ tiền thuê phòng (nợ ' + S.home.arrears + ' ngày).', 'warn');
            if (S.home.arrears >= 3 && !S.home.locked) {
                S.home.locked = true;
                this.note('Phòng trọ bị khóa! Tới Cô Lan hoặc vào cửa để trả nợ.', 'warn');
            }
        }
    }
    // ── Economy Summary (HTML SRV.econSummary, L793-803) ───────────────────
    econSummary() {
        const S = this.s;
        const empty = { src: {}, snk: {} };
        if (!S)
            return { all: empty, today: empty, week: empty };
        const src = S.econ.src || {};
        const snk = S.econ.snk || {};
        const sub = (a, b) => {
            const o = {};
            for (const k in a)
                o[k] = (a[k] || 0) - (b[k] || 0);
            return o;
        };
        const hist = S.econHist || [];
        const last = hist.length ? hist[hist.length - 1] : null;
        const week = hist.length >= 7 ? hist[hist.length - 7] : hist[0];
        return {
            all: { src, snk },
            today: last ? { src: sub(src, last.src), snk: sub(snk, last.snk) } : { src: { ...src }, snk: { ...snk } },
            week: week ? { src: sub(src, week.src), snk: sub(snk, week.snk) } : { src: { ...src }, snk: { ...snk } },
        };
    }
    // ── Part B fix B11 (G-3.6): full profile dossier (HTML UI.profile ─────
    // L3564) ────────────────────────────────────────────────────────────────
    // The old client profile rendered only the scalars the room schema
    // mirrors (name/level/xp/fame/stats/skills). The dossier needs the rest
    // from the Sim: avatar look, assets, jobs (+next unlock), friends,
    // pets, fame (rank/perks/buff/next rank), legal record and the econ
    // table (econSummary). Every figure comes from the sim/server — the
    // client renders labels only. Real-player (acc_) friends are NOT
    // resolved here (the Sim stores ids only; the friends panel owns
    // names/online state) — only bot friends appear, like the HTML.
    profileSnapshot() {
        const S = this.s;
        const none = {
            name: '', charLv: 1, day: 1, effPct: 100,
            look: { ...clothes_js_1.DEFAULT_LOOK },
            appearance: { ...appearance_js_1.DEFAULT_APPEARANCE, face: { ...appearance_js_1.DEFAULT_APPEARANCE.face }, top: { ...appearance_js_1.DEFAULT_APPEARANCE.top }, bottom: { ...appearance_js_1.DEFAULT_APPEARANCE.bottom } },
            stats: {},
            assets: { cash: 0, bank: 0, till: 0, bizOwned: false, homeType: 'rental', homeLocked: false, garage: false, apts: 0, hasCar: false, bizUpg: false },
            jobs: [],
            otherSkills: [],
            friends: [],
            blocked: [],
            pets: [],
            fame: { points: 0, title: this.fameTitle(0), rankTitle: this.fameTitle(0), buyPct: 0, sellPct: 0, catches: 0, donated: 0, buff: null, next: { title: this.fameTitle(10), points: 10, need: 10, catches: 1 } },
            legal: null,
            econ: { all: { src: {}, snk: {} }, today: { src: {}, snk: {} }, week: { src: {}, snk: {} } },
        };
        if (!S)
            return none;
        const jobs = Object.keys(jobs_js_1.JOBS).map((k) => {
            const j = jobs_js_1.JOBS[k];
            const r = S.jobs[k] || { lv: 1, xp: 0 };
            const s = S.skills[j.skill] || { lv: 1, xp: 0 };
            const nx = Object.keys(j.unlock).map(Number).find((l) => l > r.lv);
            return {
                id: k, emoji: j.e, name: j.n, lv: r.lv, xp: r.xp, xpNeed: (0, jobs_js_1.xpNeed)(r.lv),
                skillName: jobs_js_1.SKILLS[j.skill] || j.skill, skillLv: s.lv,
                nextLv: nx ?? null, nextText: nx != null ? j.unlock[nx] : null,
                maxed: r.lv >= jobs_js_1.MAXLV,
            };
        });
        const otherSkills = [];
        const kt = S.skills.kheotay;
        if (kt)
            otherSkills.push({ name: 'Khéo tay', lv: kt.lv });
        const friends = S.social.friends
            .map((id) => world_js_1.BOTS.find((b) => b.id === id))
            .filter((b) => !!b)
            .map((b) => ({ name: b.name, job: b.job, relTitle: this.relTitle(b.id) }));
        const blocked = S.social.blocked
            .map((id) => world_js_1.BOTS.find((b) => b.id === id))
            .filter((b) => !!b)
            .map((b) => ({ name: b.name }));
        const pets = this.ownedPets().map((p) => {
            const a = this.petAff(p.id);
            return {
                name: p.name, species: p.species, aff: a.v, affTitle: this.petAffTitle(a.v),
                mode: (a.mode || 'follow'),
                hunger: Math.round(a.hunger == null ? 100 : a.hunger),
                collar: !!a.collar, toy: !!a.toy, house: !!a.house,
            };
        });
        const f = S.fame || 0;
        const fp = this.famePerk(f);
        const FAME_POINTS = [0, 10, 30, 60, 100, 150];
        const nextF = FAME_POINTS.find((x) => x > f);
        const buffPct = this.buffStrength('');
        const buff = buffPct > 0 && S.buff
            ? {
                label: exports.BUFF_LABEL[S.buff.type] ?? S.buff.type,
                pct: Math.round(buffPct * 100),
                daysLeft: Math.max(0, 7 - (this.day() - S.buff.dayStart)),
            }
            : null;
        return {
            name: S.name,
            charLv: this.charLv(),
            day: this.day(),
            effPct: Math.round(this.eff() * 100),
            look: { ...S.look },
            appearance: (0, appearance_js_1.normalizeAppearance)(S.appearance),
            stats: { ...S.stats },
            assets: {
                cash: S.cash, bank: S.bank, till: S.till, bizOwned: S.biz.owned,
                homeType: S.home.type, homeLocked: !!S.home.locked, garage: !!S.home.garage,
                apts: S.apts || 0, hasCar: (S.inv.xehoi || 0) > 0, bizUpg: !!S.biz.upg,
            },
            jobs,
            otherSkills,
            friends,
            blocked,
            pets,
            fame: {
                points: f,
                title: this.fameTitle(f),
                rankTitle: this.fameTitle(f),
                buyPct: Math.round(fp.buy * 100),
                sellPct: Math.round(fp.sell * 100),
                catches: (S.thief && S.thief.catches) || 0,
                donated: S.fameDonated || 0,
                buff,
                next: nextF != null
                    ? { title: this.fameTitle(nextF), points: nextF, need: nextF - f, catches: Math.ceil((nextF - f) / 10) }
                    : null,
            },
            legal: S.crimeLog.length
                ? { total: S.crimeLog.length, arrests: S.crimeLog.filter((c) => c.k === 'arrest').length }
                : null,
            econ: this.econSummary(),
        };
    }
    // ── P6: HUD status snapshot (read-only) ───────────────────────────────────
    // Everything UI.hud (HTML L3709) shows that the room schema does NOT
    // mirror: wanted level, jail, carried pet, room locked, eff, rush/flood/
    // event flags and the active thief-catch buff. The client polls this via
    // the 'status' query (cheap, ~30s + after actions). No ledger writes.
    statusSnapshot() {
        const S = this.s;
        const none = {
            wanted: 0, wantedReason: '', fineSurrender: 0,
            jail: false, jailLeftMs: 0, jailReason: '', jailFine: 0,
            arrestPending: null,
            parole: null,
            carry: null,
            locked: false, eff: 1, rush: false, flooded: false,
            eventOpen: false, isNight: false, buff: null,
            freeCash: 0, lockedCash: 0,
        };
        if (!S)
            return none;
        let buff = null;
        for (const t of ['discount', 'sellup', 'haggle']) {
            const v = this.buffStrength(t);
            if (v > 0 && (!buff || v * 100 > buff.pct)) {
                buff = { type: t, label: exports.BUFF_LABEL[t] ?? t, pct: Math.round(v * 100) };
            }
        }
        const wl = this.wanted();
        const ap = S.arrestPending;
        return {
            wanted: wl,
            wantedReason: wl > 0 ? (S.wanted.reason || '') : '',
            // Part B fix B11 (G-4.11): the police panel's surrender price —
            // fineFor(wanted, surrender=true), display only; the server prices
            // the real surrenderFine() call.
            fineSurrender: wl > 0 ? this.fineFor(wl, true) : 0,
            jail: !!S.jail,
            jailLeftMs: this.jailLeft(),
            // Part B fix B11 (G-4.11): the jail panel's reason + fine already
            // paid (HTML UI.jailPanel L3826: reason + 'Đã nộp phạt').
            jailReason: S.jail ? (S.jail.reason || '') : '',
            jailFine: S.jail ? (S.jail.fine || 0) : 0,
            // VH jail 3-choice: the pending arrest (server-priced choices) +
            // the parole remainder, for the choice panel + HUD tag.
            arrestPending: ap
                ? {
                    fine: ap.fine, minutes: ap.minutes, reason: ap.reason,
                    parolePrice: ap.fine,
                    fullPrice: ap.fine + ap.minutes * constants_js_1.CFG.bailPerMin,
                    canAffordParole: S.cash + S.bank >= ap.fine,
                    canAffordFull: S.cash + S.bank >= ap.fine + ap.minutes * constants_js_1.CFG.bailPerMin,
                }
                : null,
            parole: S.parole ? { leftMs: this.paroleLeft(), reason: S.parole.reason } : null,
            carry: S.carry && S.carry.type === 'pet' ? (S.carry.name ?? 'thú cưng') : null,
            locked: !!S.home.locked,
            eff: this.eff(),
            rush: this.rush(),
            flooded: this.flooded(),
            eventOpen: this.eventOpen(),
            isNight: this.isNight(),
            buff,
            // Anti-clone (2026-12-03): transferable cash + locked cash, for
            // the HUD 🔒 badge (totals stay the main numbers).
            freeCash: this.freeCash(),
            lockedCash: this.lockedCash(),
        };
    }
    // ── HUD fix (2026-12-03): own HUD snapshot (read-only) ─────────────────
    // The room schema mirrors the PRIMARY sim's cash/bank/stats/zone, so a
    // non-primary client's HUD showed the FIRST player's money (probe:
    // B's HUD showed A's exact cash while B's save held 500,000). The
    // server sends this snapshot to each client directly ('hud' message,
    // 1 Hz + right after their actions + on join) — the same per-client
    // pattern as myBag/statusSnapshot, never broadcast, so one player's
    // money is never visible to another client. Same sources as
    // syncState() (getState + live pos + zoneAt), but from THIS sim.
    // Copies of skills/inv — the caller must never mutate live state.
    hudSnapshot() {
        const S = this.s;
        const none = {
            cash: 0, bank: 0, locked: 0,
            day: 1, hour: 7, minute: 0, clock: 0, weather: 'sun',
            zone: 'Z20', zoneName: 'Z20',
            hunger: 100, thirst: 100, energy: 100, health: 100,
            mood: 100, hygiene: 100, stamina: 100,
            skills: {}, inv: {},
            vehicle: '', bizOwned: 0, bizName: '', spd: 1, luckLeftMs: 0,
        };
        if (!S)
            return none;
        const lp = this.getPos();
        const zid = this.myZone();
        const skills = {};
        for (const [k, v] of Object.entries(S.skills))
            skills[k] = v.lv;
        return {
            cash: S.cash,
            bank: S.bank,
            locked: S.locked || 0,
            day: this.day(),
            hour: Math.floor(this.hour()),
            minute: Math.floor(S.clock % 60),
            clock: S.clock,
            weather: S.weather,
            zone: zid,
            zoneName: zid === 'room' ? 'Phòng trọ' : zid === 'hall' ? 'Chánh Điện' : (world_js_1.ZONES.find((z) => z.id === zid)?.name ?? zid),
            hunger: S.stats.hunger,
            thirst: S.stats.thirst,
            energy: S.stats.energy,
            health: S.stats.health,
            mood: S.stats.mood,
            hygiene: S.stats.hygiene,
            stamina: S.stats.stamina,
            skills,
            inv: { ...S.inv },
            vehicle: this.displayVehicle() ?? '',
            bizOwned: S.biz?.owned ? 1 : 0,
            bizName: S.biz?.name ?? '',
            spd: this.speedMul(),
            luckLeftMs: this.luckLeftMs(),
        };
    }
    // ── MP2: own bag for the P2P trade modal (read-only) ───────────────────
    // The room schema mirrors the PRIMARY sim's cash/inventory (HUD), so a
    // non-primary client cannot read its own bag from the schema. The trade
    // modal fetches this instead (query 'myBag'). A copy of inv — the
    // caller must never mutate the live state through it.
    myBag() {
        const S = this.s;
        // Anti-clone (2026-12-03): the trade/gift/inventory panels need the
        // free/locked split and the per-item bound counts (for the 🔒 badges
        // and the "chuyển được" line). A copy of inv/boundInv — the caller
        // must never mutate the live state through it.
        return {
            cash: S ? S.cash : 0,
            freeCash: this.freeCash(),
            locked: S ? (S.locked || 0) : 0,
            inv: S ? { ...S.inv } : {},
            boundInv: S ? { ...(S.boundInv || {}) } : {},
        };
    }
    // ── Save / Load (HTML L1918-1999) ────────────────────────────────────────
    serialize() {
        const S = this.s;
        if (!S)
            return '';
        // NOTE: CFG is deliberately NOT written into the save (cfg-fix,
        // 2026-11-30) — a poisoned save must not be able to raise startCash or
        // zero the tax rate. The FS save never carries CFG either.
        const copy = { ...S };
        copy.ledger = S.ledger.slice(-250);
        // Fold the trimmed part of the ledger into base so reconcile() stays exact.
        const cut = S.ledger.slice(0, -250);
        const base = { ...S.base };
        cut.forEach(r => {
            ['cash', 'bank', 'till'].forEach(k => {
                if (r.to === k)
                    base[k] += r.net;
                if (r.from === k)
                    base[k] -= r.gross;
            });
        });
        copy.base = base;
        copy.savedAt = Date.now();
        copy.pos = { ...this.live }; // HTML L1922: the save snapshots the LIVE pos
        copy.idemQ = S.idemQ.slice(-400);
        const idem = {};
        copy.idemQ.forEach(k => { idem[k] = 1; });
        copy.idem = idem;
        return JSON.stringify(copy);
    }
    deserialize(str) {
        const s = JSON.parse(str);
        if (!s || !s.name || s.ver == null)
            throw new Error('bad');
        this.migrate(s);
        this.s = s;
        // VH jail 3-choice: ver-9 saves written before this feature lack the
        // new fields (migrate early-returns for ver>=9) — default them here.
        if (this.s.arrestPending == null)
            this.s.arrestPending = null;
        if (this.s.parole == null)
            this.s.parole = null;
        // Xổ số (2026-12-03): ver-9 saves written before the new game lack
        // S.lotto (same early-return) — default it here, and drop the old
        // veso lottery state + tickets from pre-change saves.
        if (this.s.lotto == null)
            this.s.lotto = { day: 0, tickets: [], drawnDay: 0, numbers: [], pending: null, lastResult: null };
        delete this.s.lottery;
        if (this.s.inv && typeof this.s.inv === 'object')
            delete this.s.inv.veso;
        // Woodcutting (2026-12-10): ver-9 saves written before this feature
        // lack S.woodcut — default to {} (empty = all 8 trees standing).
        if (this.s.woodcut == null)
            this.s.woodcut = {};
        // Temple (2026-12-06): ver-9 saves written before the temple lack
        // S.merit — default it to 0 here (same pattern as lotto/locked above).
        if (this.s.merit == null)
            this.s.merit = 0;
        // Temple luck (2026-12-06 v7): saves written before luck lack
        // S.luckUntil — default to 0 (no luck).
        if (this.s.luckUntil == null)
            this.s.luckUntil = 0;
        // Anti-clone (2026-12-03): ver-9 saves written before this feature
        // lack S.locked / S.boundInv. Migration: locked = what the player has
        // NOT yet spent of the 500k starter grant — locked = max(0, 500k −
        // total spent to sys), where "spent" is the lifetime econ.snk sum.
        // The 'tax' bucket is excluded: post() records snk[type] += gross AND
        // snk.tax += tax for the same move, so summing it would double-count
        // tax (tax on earnings was never the player's spending). Clamp to
        // total wealth (a save with missing econ still loads sensibly).
        // The user's own account spent ~529k → locked 0 (all free); a fresh
        // bot account spent 0 → locked 500k.
        if (this.s.locked == null) {
            const snk = (this.s.econ && this.s.econ.snk) || {};
            const spent = Object.keys(snk).reduce((a, k) => a + (k === 'tax' ? 0 : (snk[k] || 0)), 0);
            this.s.locked = Math.max(0, Math.min(constants_js_1.CFG.startCash - spent, (this.s.cash || 0) + (this.s.bank || 0)));
        }
        // Bound items: pre-change saves have no bound units (nothing was ever
        // bought with locked money, because locked money did not exist). Clamp
        // any stray bound counts to actual holdings so a poisoned save cannot
        // claim bound units it does not own.
        if (this.s.boundInv == null || typeof this.s.boundInv !== 'object')
            this.s.boundInv = {};
        const boundInv = this.s.boundInv;
        const inv = this.s.inv;
        Object.keys(boundInv).forEach(k => {
            const b = Math.max(0, Math.min(boundInv[k] || 0, inv[k] || 0));
            if (b > 0)
                boundInv[k] = b;
            else
                delete boundInv[k];
        });
        this.resetWorld(); // P3: rebuild the runtime roster/mopeds from the save
        const S = this.s;
        // The loaded save's pos becomes the live position (HTML: the game
        // restores the player at the saved spot on load).
        this.live = { ...S.pos };
        // VH jail 3-choice (Part A): a jailed save loads INSIDE the cell —
        // GAME.start teleports to jail if S.jail on load (HTML).
        if (S.jail) {
            this.live = { x: exports.JAIL_SPOT.x, y: exports.JAIL_SPOT.y, scene: 'city' };
            S.pos = { x: exports.JAIL_SPOT.x, y: exports.JAIL_SPOT.y, scene: 'city' };
        }
        S.look = { design: null, ...S.look };
        // Chibi (2026-12-08): old saves have no appearance — derive it from
        // the look (same plain look as before); a save that already carries
        // one keeps it, validated.
        if (!S.appearance || typeof S.appearance !== 'object') {
            S.appearance = (0, appearance_js_1.appearanceFromLook)(S.look);
        }
        else {
            S.appearance = (0, appearance_js_1.normalizeAppearance)(S.appearance);
            S.appearance.design = typeof S.look.design === 'string' ? S.look.design : null;
        }
        const off = Math.min(30 * 60, Math.max(0, (Date.now() - (s.savedAt || Date.now())) / 1000));
        S.flags.offline = Math.round(off);
        // P2-5 fix: a save written mid-session counts as abandoning the session
        // on reload (no pay/reward, session gone). Flagged by session day.
        if (S.session) {
            const k = S.session.kind;
            const lbl = { shift: 'làm việc', cast: 'câu cá', ex: 'tập thể dục', hag: 'mặc cả' }[k] || k;
            S.flags['abandoned_' + k] = S.session.day;
            this.note('Phiên ' + lbl + ' dở dang đã bị hủy vì bạn tải lại trang — không nhận lương/thưởng.', 'warn');
            S.session = null;
        }
        return S;
    }
    // P-QUEST (2026-12-01): chapter-1 reorder — c1 'Mua nhà riêng' moved from
    // right after t6 to the end (after c8). Old saves sitting on c1 (house
    // unbought) are remapped to the first unmet chapter quest in the new
    // order, progress seeded from the global counters S.cnt.
    migrateQuestOrder(s) {
        const qi = s.qi || [];
        const c1 = qi.find(q => q.id === 'c1');
        if (!c1 || c1.state !== 'active')
            return;
        if (QUEST_CH1.some(id => qi.find(q => q.id === id)))
            return;
        s.qi = qi.filter(q => q.id !== 'c1');
        for (const id of QUEST_CH1) {
            const g = exports.QDEF[id].goal;
            const cnt = s.cnt || {};
            const p = Math.min(g.n, cnt[g.ev] || 0);
            if (p >= g.n)
                s.qi.push({ id, key: id, state: 'done', p });
            else {
                s.qi.push({ id, key: id, state: 'active', p });
                break;
            }
        }
    }
    migrate(s) {
        if (s.ver >= 9)
            return s;
        if (s.ver >= 8) {
            this.migrateQuestOrder(s);
            s.ver = 9;
            return s;
        }
        if (s.bizBudget == null || s.mkBudget == null) {
            const rem = s.botBudget != null ? s.botBudget : constants_js_1.CFG.botBudgetPerDay;
            s.bizBudget = Math.floor(rem / 2);
            s.mkBudget = rem - s.bizBudget;
        }
        delete s.botBudget;
        const D = {
            tradeCd: {}, crimeCd: {}, pawn: [], swaps: null, swapDay: 0, playSec: 0,
            session: null, flags: {}, petAff: {}, petRespawn: [], petExtra: [],
            petRespawnSeq: 0,
            burg: { active: false, startPlaySec: 0, holdSec: 0, totalSec: 0, cap: 0, guarded: false, acc: 0, cdUntil: 0, report: 0, loss: 0 },
            thief: { active: true, mode: 'wander', x: 0, y: 0, crime: null, loot: 0, stolenPet: null, stolenMoped: null, fleeT: 0, farT: 0, cdUntil: 0, acc: 0, lvl: 5, catches: 0, burgLoss: 0, attempts: {}, successes: {} },
            fame: 0, buff: null, gossipUntil: 0, thiefLog: [], crimeLog: [], reports: [],
            subs: [], assets: [], contracts: [], postings: [], daily: [], audit: [],
            idem: {}, idemQ: [], ledger: [], txn: 0,
            cnt: { ship: 0, serve: 0, cashier: 0, harvest: 0, fish: 0, crime: 0 },
            demand: {}, econ: { src: {}, snk: {} }, econHist: [], apts: 0,
            branch2: { owned: false }, fameDonated: 0, sponsorWeek: -1,
            lotto: { day: 0, tickets: [], drawnDay: 0, numbers: [], pending: null, lastResult: null }, auctionWon: {},
            woodcut: {},
        };
        for (const k in D)
            if (s[k] == null)
                s[k] = D[k];
        // Xổ số (2026-12-03): the old veso lottery is gone — drop its state
        // and any veso tickets a pre-change save still carries (the item no
        // longer exists, so the tickets are void).
        delete s.lottery;
        if (s.inv && typeof s.inv === 'object')
            delete s.inv.veso;
        if (s.wanted == null)
            s.wanted = { lvl: 0, playSec: 0, reason: '' };
        if (s.arrestPending == null)
            s.arrestPending = null;
        if (s.parole == null)
            s.parole = null;
        if (s.home == null)
            s.home = { type: 'rental', freeUntil: constants_js_1.BALAN_FREE_DAYS, arrears: 0, locked: false, deco: [], sublet: false };
        if (s.home.garage == null)
            s.home.garage = false;
        if (s.farm == null)
            s.farm = { plots: Array.from({ length: 8 }, () => ({ crop: null, prog: 0, water: 0 })) };
        if (s.farm.water == null)
            s.farm.water = 0;
        if (s.woodcut == null)
            s.woodcut = {};
        if (s.ship == null)
            s.ship = { orders: [], active: null, lastGen: 0 };
        if (s.biz == null)
            s.biz = { owned: false, name: 'Quán nhỏ', stock: {}, price: {}, open: true, staff: [], cands: [], rep: 1, log: [], sales: 0, rev: 0, cost: 0, wages: 0, dayRev: 0 };
        if (s.biz.upg == null)
            s.biz.upg = false;
        if (s.mk == null)
            s.mk = { listings: [] };
        if (s.social == null)
            s.social = { friends: [], blocked: [], rel: {} };
        // MP3: pendingReqs is deliberately NOT defaulted here. The field is
        // optional and ABSENT means empty (the room reads it with ?? []):
        // defaulting it to [] would put an FS-only key into every fresh
        // state and every migrated save, and the identity harnesses prove
        // the HTML has no such key (".social.pendingReqs FS=[] HTML=
        // undefined" — full-save parity + projection identity fail). The
        // field appears in a save ONLY while a request is actually pending
        // (written by the room's syncPendingPersistence), never by default.
        if (s.stats == null)
            s.stats = { hunger: 88, thirst: 88, energy: 95, health: 100, mood: 75, hygiene: 85, stamina: 100 };
        if (s.pos == null)
            s.pos = { x: 0, y: 0, scene: 'city' };
        s.ver = 8;
        this.migrateQuestOrder(s);
        s.ver = 9;
        return s;
    }
    // ── P7: save-code export / import / offline catch-up ─────────────────────
    // Mirrors the HTML load flow (GAME.loadJSON, L4188-4192: deserialize,
    // then catchUp) and the PERSIST code flow (L3963: base64 save code).
    /** HTML PERSIST.code: base64 of the serialized save (copy-paste fallback). */
    exportSaveCode() {
        return (0, save_js_1.encodeSaveCode)(this.serialize());
    }
    /** Small public summary of the loaded state (title screen / settings). */
    saveInfo() {
        const S = this.s;
        if (!S)
            return null;
        return (0, save_js_1.summarizeSave)(S);
    }
    /**
     * P7: explicit save — returns the save code. The room persists the sim
     * to the server store and mirrors the code to the caller's local storage
     * (the 'saved' message); the Sim itself never touches a disk or a key.
     */
    saveNow() {
        return (0, exports.ok)('Đã lưu game.', { code: this.exportSaveCode() });
    }
    /**
     * P7: import a save from its base64 code (the HTML "Nhập mã lưu" flow).
     * Decodes, validates, loads and runs the offline catch-up. The current
     * state is left untouched on ANY failure.
     */
    importSaveCode(code) {
        if (typeof code !== 'string' || !code.trim())
            return (0, exports.no)('Chưa dán mã lưu.');
        let text;
        try {
            text = (0, save_js_1.decodeSaveCode)(code);
        }
        catch {
            return (0, exports.no)('Mã lưu không hợp lệ (không giải mã được).');
        }
        return this.importSaveText(text);
    }
    /**
     * P7: import a save from its raw JSON text (localStorage / server store).
     * Validates first (name, version), then deserializes + normalizes the
     * look + runs the offline catch-up — exactly the HTML GAME.loadJSON
     * order (deserialize, then catchUp). Returns no(...) and keeps the old
     * state on any failure.
     */
    importSaveText(text) {
        const v = (0, save_js_1.validateSaveText)(text);
        if (!v.ok)
            return (0, exports.no)(v.reason);
        const prevState = this.s;
        const prevLive = { ...this.live };
        try {
            this.deserialize(text);
        }
        catch {
            this.s = prevState;
            this.live = prevLive;
            return (0, exports.no)('Mã lưu không hợp lệ (dữ liệu bị lỗi).');
        }
        const S = this.s;
        if (!S) {
            this.s = prevState;
            this.live = prevLive;
            return (0, exports.no)('Mã lưu không hợp lệ.');
        }
        // Import-time normalization (save-shape parity, P7): the HTML leaves
        // look as {design:null} and falls back lazily at render; the FS
        // normalizes eagerly in newState, so an imported HTML save gets the
        // same treatment here (same rendered result, no crash on missing
        // fields). A save that already carries a full look is unchanged.
        S.look = (0, clothes_js_2.normalizeLook)(S.look || {});
        // Chibi (2026-12-08): same treatment as deserialize — an imported
        // HTML save has no appearance, so it derives from the look.
        if (!S.appearance || typeof S.appearance !== 'object') {
            S.appearance = (0, appearance_js_1.appearanceFromLook)(S.look);
        }
        else {
            S.appearance = (0, appearance_js_1.normalizeAppearance)(S.appearance);
            S.appearance.design = typeof S.look.design === 'string' ? S.look.design : null;
        }
        this.catchUp();
        const info = this.saveInfo();
        return (0, exports.ok)(`Đã tải dữ liệu của ${S.name} (ngày ${info ? info.day : 1}, ${(0, constants_js_1.fm)(S.cash)}).`);
    }
    /**
     * P7: offline catch-up (HTML SRV.catchUp, L2001-2009). GAME.loadJSON runs
     * this right after deserialize: the world advances up to 12 game-hours
     * for the time away (capped; <20s away = nothing), then the stats are
     * blended 35% toward the post-catch-up values so a long absence does not
     * drain the player to zero. One step = tick(60) = 1 game-hour.
     * The HTML sets SRV._catchUp around the loop (thief stays away, the
     * burglary in progress stands still); the FS mirrors it with the
     * _catchUp flag — which ALSO freezes playSec (see tick()), because the
     * HTML catch-up never runs the GAME.loop's playTick.
     */
    catchUp() {
        const S = this.s;
        if (!S)
            return;
        const off = S.flags.offline || 0;
        if (off < 20)
            return;
        const steps = Math.min(12, Math.floor(off / (constants_js_1.CFG.dayMinutes * 60 / 24)));
        const keep = { ...S.stats };
        this._catchUp = true; // P-PETS2-GUARD: đang chạy bù thì trộm không tới, vụ đang dở cũng đứng yên
        try {
            for (let i = 0; i < steps; i++)
                this.tick(constants_js_1.CFG.dayMinutes * 60 / 24);
        }
        finally {
            this._catchUp = false;
        }
        Object.keys(S.stats).forEach((k) => {
            S.stats[k] = Math.round((0, constants_js_1.lerp)(keep[k], S.stats[k], 0.35));
        });
        if (steps)
            this.note('Trong lúc bạn vắng mặt, thế giới trôi qua ~' + steps + ' giờ game (cửa hàng, ruộng vẫn hoạt động có giới hạn).');
    }
    // ── Wanted / Play Time (HTML L1268-1281) ────────────────────────────────
    // P1-8: wanted time counts PLAY time only (playSec, accumulated while the
    // game runs — not Date.now(), so closing the tab does not burn it off).
    playTick(dt) {
        const S = this.s;
        if (!S)
            return;
        S.playSec = (S.playSec || 0) + dt;
        if (S.wanted && S.wanted.lvl > 0 && S.wanted.playSec > 0) {
            S.wanted.playSec = Math.max(0, S.wanted.playSec - dt);
            if (S.wanted.playSec <= 0) {
                S.wanted.lvl = 0;
                this.note('Lệnh truy nã đã hết hạn.');
            }
        }
    }
    // ── P5 world population ticks ─────────────────────────────────────────────
    // The HTML runs all of these per frame inside WORLD.update (real seconds);
    // the FS server calls worldTick() from its frame loop, next to thiefMove()
    // and checkDogBark() (same pattern as P3) — NOT from tick(), so the
    // P1–P4 harnesses (which never run a frame loop) are unaffected. All
    // draws here are LOCAL (wrnd/wpick) — see the world-RNG note above.
    // Movement is straight-line toward the target (no A* grid until P6); the
    // state machines (wait → pick → walk → wait) mirror the HTML loops.
    /** One frame of world life (bots, vendors, police, ambient chatter). */
    worldTick(dt) {
        if (!this.s)
            return;
        if (this.live.scene !== 'city')
            return;
        this.botsTick(dt);
        this.vendorsTick(dt);
        this.policeTick(dt);
        this.chatTick(dt);
        // Phase 7: peds run LAST on purpose — bots/vendors/police/chat draw
        // from the world stream before them, so their sequences (and every
        // pre-existing test that pins them) are bit-identical to before.
        this.pedsTick(dt);
        // Phase 12: traffic runs after the peds — it draws no RNG, so its
        // position in the tick order cannot change any other sequence.
        this.trafficTick(dt);
        // Part B fix B3: pets run last — they draw from the pet stream, so
        // their sequences cannot change any earlier one either.
        this.petsTick(dt);
    }
    /** Part B fix B3 — HTML WORLD.update pet loop (L2714-2745), split in
     *  two: wild pets wander around their home-zone centre; owned pets
     *  follow the player or stay home, per S.petAff mode. Speeds are the
     *  HTML's (wild 1.4, owned 3.2); waits are 2+rnd()*4 between walks
     *  (wild) and 2+rnd()*4 (home). Movement is straight-line via
     *  stepToward (no A* — the same accepted deviation as bots/peds);
     *  a water-blocked leg is abandoned and the pet waits, like a ped.
     *  The dog-bark warning is NOT here — checkDogBark() already owns
     *  it (called per frame by the server, next to worldTick). */
    petsTick(dt) {
        for (const e of this.wild) {
            if (e.moving) {
                if (this.stepToward(e, e.tx, e.ty, 1.4, dt))
                    e.moving = false;
                continue;
            }
            e.wait -= dt;
            if (e.wait > 0)
                continue;
            const t = this.pickPetSpot(e.homeX, e.homeY, e.wr, e.x, e.y);
            e.tx = t.x;
            e.ty = t.y;
            e.moving = true;
            e.wait = 2 + this.prnd() * 4;
        }
        if (!this.s)
            return;
        const P = this.live;
        for (const e of this.owned) {
            const a = this.s.petAff[e.id];
            if (!a || !a.owned)
                continue; // stale entry (runaway) — resetWorld rebuilds
            if ((a.mode || 'follow') === 'home') {
                // Home mode (HTML L2722-2731): teleport to the room door once,
                // then wander within 1.5 tiles of home, wait 2-4 s, speed 3.2.
                if (!e.atHome) {
                    const h = (0, world_js_1.poiPos)('home');
                    if (h) {
                        e.x = h.x;
                        e.y = h.y + 1;
                        e.tx = e.x;
                        e.ty = e.y;
                    }
                    e.atHome = true;
                    e.moving = false;
                }
                if (e.moving) {
                    if (this.stepToward(e, e.tx, e.ty, 3.2, dt))
                        e.moving = false;
                    continue;
                }
                e.wait -= dt;
                if (e.wait > 0)
                    continue;
                const t = this.pickPetSpot(e.x, e.y, 1.5, e.x, e.y);
                e.tx = t.x;
                e.ty = t.y;
                e.moving = true;
                e.wait = 2 + this.prnd() * 4;
                continue;
            }
            // Follow mode (HTML L2732-2743): a starving pet (hunger 0) stands
            // still until fed; otherwise it teleports beside the player once,
            // then re-paths to the player every 0.6 s while farther than 2.2.
            if ((a.hunger == null ? 100 : a.hunger) <= 0) {
                e.moving = false;
                continue;
            }
            if (!e.placed) {
                e.x = P.x + 1;
                e.y = P.y;
                e.tx = e.x;
                e.ty = e.y;
                e.placed = true;
                e.moving = false;
            }
            e.atHome = false;
            const d = Math.hypot(e.x - P.x, e.y - P.y);
            if (d > 2.2) {
                e.rep -= dt;
                if (e.rep <= 0) {
                    e.rep = 0.6;
                    e.tx = P.x;
                    e.ty = P.y;
                    e.moving = true;
                }
            }
            if (e.moving && this.stepToward(e, e.tx, e.ty, 3.2, dt))
                e.moving = false;
        }
    }
    /** HTML randWalkTile (L2588): a random walkable tile within radius r
     *  of (cx, cy) — uniform square ±r, up to 30 tries. The FS checks
     *  walkableApprox (bounds/buildings/water, like the ped spawn) plus
     *  wanderTargetOk from (fx, fy) (no water crossing, no walking
     *  through the spawn keep-clear circle — an entity already inside
     *  the circle may pick any target, so home-mode pets by the room
     *  door can still wander). Draws from the pet stream (2 per
     *  attempt, like the HTML's 2 rnd() draws). Fallback: the centre. */
    pickPetSpot(cx, cy, r, fx, fy) {
        for (let i = 0; i < 30; i++) {
            const x = Math.floor(cx + (this.prnd() * 2 - 1) * r) + 0.5;
            const y = Math.floor(cy + (this.prnd() * 2 - 1) * r) + 0.5;
            if (!this.walkableApprox(x, y))
                continue;
            if (!this.wanderTargetOk(fx, fy, x, y))
                continue;
            return { x, y };
        }
        return { x: cx, y: cy };
    }
    /** Part B fix B12 (D1): HTML WORLD.update traffic loop (user file
     *  L2784–2786), verbatim. Only the first WORLD.tcount of the 40 spawned
     *  vehicles move (and are drawn — the HTML draw loop L3211 gates on
     *  tcount too, so the snapshot carries only the visible ones):
     *  tcount starts at 16 and ramps ±1 per 0.25 s toward
     *  Math.round((rush ? 40 : 16) × (rain ? 0.8 : 1)); in rush hour the
     *  moving vehicles run at ×0.55 speed. Rush is SRV.rush() (L2039):
     *  07:00–08:30 or 17:00–18:30. */
    trafficTick(dt) {
        const rush = this.rush();
        const wx = this.s?.weather === 'rain' ? 0.8 : 1;
        const tgt = Math.round((rush ? 40 : 16) * wx);
        this.trafficTt -= dt;
        if (this.trafficTt <= 0) {
            this.trafficTt = 0.25;
            if (this.tcount < tgt)
                this.tcount++;
            else if (this.tcount > tgt)
                this.tcount--;
        }
        const sp = rush ? 0.55 : 1;
        for (let i = 0; i < this.tcount && i < this.traffic.length; i++) {
            const v = this.traffic[i];
            v.p += v.dir * v.speed * sp * dt;
            // v9.6 (2026-12-07, user order "các xe khi đi đến nơi thì biến
            // mất vì sao? sao ko sửa thành các xe đi đến thì đi lên hoặc
            // xuống dọc chùa?"): a temple-crossing horizontal lane is a
            // DEAD-END at the temple's west edge (x=79) — it does NOT wrap
            // there. The v9.3 wrap (p>79 → p=2) TELEPORTED the car back to
            // the map's west edge, which is the "disappearance" the user
            // saw. Now an eastbound car reaching the temple TURNS onto the
            // north–south road along the temple's west edge (x=80 northbound
            // / x=81 southbound — by vehicle id parity, even ids north, odd
            // ids south, so the turn splits evenly and draws NO RNG, keeping
            // the world stream bit-identical) and drives up/down; once on
            // the vertical road it wraps at the map edge like any other
            // vertical lane. A westbound car reaching the map's west edge
            // U-turns and drives back east (it will turn at the temple on
            // its next eastbound trip) instead of teleporting to x=79. No
            // car ever teleports on a temple lane. Other lanes keep the
            // HTML wrap (p>lim → 2, p<2 → lim).
            if (v.axis === 'x' && (0, world_js_1.trafficLaneCrossesTemple)('x', v.lane)) {
                if (v.p > v.lim) {
                    const north = Number(v.id.slice(1)) % 2 === 0;
                    const yRow = v.lane; // the car's y position becomes its p on the vertical road
                    v.axis = 'y';
                    v.lane = north ? world_js_1.TEMPLE_WEST_EDGE_X : world_js_1.TEMPLE_WEST_EDGE_X + 1;
                    v.p = yRow;
                    v.dir = north ? -1 : 1;
                    v.lim = world_js_1.MH - 2;
                }
                else if (v.p < 2) {
                    v.p = 2;
                    v.dir = 1;
                }
            }
            else {
                const lim = v.lim;
                if (v.p > lim)
                    v.p = 2;
                if (v.p < 2)
                    v.p = lim;
            }
        }
    }
    /** Advance one entity toward (tx, ty) at `speed` tiles/s along BFS
     * legs (findWalkPath — same standability as the player: buildings,
     * water, fountains, mine cave/furnace all block). Returns true on
     * arrival (exact target when standable, else its nearest walkable
     * tile) or when no route exists (caller drops the leg and repicks —
     * never a permanent stuck). Moving targets (police pursuit, pet
     * follow) repath at most every 0.5s when the target moved >0.75
     * tiles. An entity starting inside a solid (legacy spawn) walks
     * out to the first leg; blocking resumes once standable. */
    stepToward(e, tx, ty, speed, dt) {
        const dist = Math.hypot(tx - e.x, ty - e.y);
        if (dist <= 0.01) {
            e.path = undefined;
            return true;
        }
        e.pathAge = (e.pathAge ?? 0) + dt;
        const targetMoved = e.pathTx === undefined || Math.hypot(tx - e.pathTx, ty - (e.pathTy ?? ty)) > 0.75;
        if (!e.path || e.path.length === 0 || (targetMoved && (e.pathAge ?? 0) >= 0.5)) {
            const legs = (0, pathfind_js_1.findWalkPath)({ x: e.x, y: e.y }, { x: tx, y: ty }, { avoidSpawnKeepClear: true });
            if (!legs || legs.length === 0) {
                e.path = undefined;
                return true;
            }
            e.path = legs;
            e.pathTx = tx;
            e.pathTy = ty;
            e.pathAge = 0;
        }
        let budget = speed * dt;
        while (budget > 0 && e.path && e.path.length > 0) {
            const wp = e.path[0];
            const dx = wp.x - e.x, dy = wp.y - e.y;
            const d = Math.hypot(dx, dy);
            if (d <= 0.01) {
                e.path.shift();
                continue;
            }
            const mv = Math.min(budget, d);
            const nx = e.x + (dx / d) * mv, ny = e.y + (dy / d) * mv;
            const escaping = !(0, world_js_1.canStandApprox)(e.x, e.y, 0.26, 'city');
            if (escaping || (0, world_js_1.canStandApprox)(nx, ny, 0.26, 'city')) {
                e.x = nx;
                e.y = ny;
                budget -= mv;
                if (mv >= d)
                    e.path.shift();
                continue;
            }
            // Corner clip (sampled leg vs 4-corner rule): axis-slide, else
            // abandon the leg so the caller repicks instead of wedging.
            let slid = false;
            for (const [cx, cy] of [[nx, e.y], [e.x, ny]]) {
                if (Math.hypot(cx - e.x, cy - e.y) > 0.001 && (0, world_js_1.canStandApprox)(cx, cy, 0.26, 'city')) {
                    budget -= Math.hypot(cx - e.x, cy - e.y);
                    e.x = cx;
                    e.y = cy;
                    slid = true;
                    break;
                }
            }
            if (!slid) {
                e.path = undefined;
                return true;
            }
        }
        if (!e.path || e.path.length === 0) {
            e.path = undefined;
            return true;
        }
        return false;
    }
    /** MP1: a wander target is legal iff its tile is at least
     *  SPAWN_KEEP_CLEAR from the spawn centre AND the straight-line walk
     *  there does not cross the keep-clear circle (a target on the far
     *  side would otherwise walk the entity straight through the spawn).
     *  An entity already standing inside the circle may pick any target —
     *  it is walking out, not in. P6-WATER: a target on a water tile is
     *  never legal (bots/vendors/thief pick POI doors or walkable tiles, so
     *  this is a backstop — the straight-line leg itself is guarded by
     *  stepToward / thiefMove). */
    wanderTargetOk(fx, fy, tx, ty) {
        if ((0, world_js_1.isWaterTile)(tx, ty))
            return false;
        if ((0, world_js_1.nearSpawnKeepClear)(tx, ty))
            return false;
        if (!(0, world_js_1.nearSpawnKeepClear)(fx, fy) && (0, world_js_1.pathCrossesSpawnKeepClear)(fx, fy, tx, ty))
            return false;
        return true;
    }
    /** NPC smartness (2026-12-03, option 1): utility-scored bot life.
     * Every decision (when the bot arrives or its dwell ends) scores Eat /
     * Work / Rest / Wander from the bot's needs + the hour (scoreBotGoals)
     * and walks to a PURPOSEFUL destination — no more pure-random wandering.
     * Needs decay by game clock (1 game-min ≈ 1 real-sec); activity effects
     * apply when the dwell at the destination ends. RNG parity: the old
     * random POI pick + wait draw run FIRST on every decision (same draws),
     * then a goal overrides the target — so the world stream (vendors,
     * police, peds, chat) stays bit-identical to the pre-smartness bot. */
    botsTick(dt) {
        for (const e of this.bots) {
            if (e.sayT > 0)
                e.sayT -= dt;
            // Needs decay by game clock (MPM() game-min per real-sec → hours).
            const gh = (dt * (0, constants_js_1.MPM)()) / 60;
            e.hunger = (0, constants_js_1.clamp)(e.hunger - 3 * gh, 0, 100);
            e.energy = (0, constants_js_1.clamp)(e.energy - 2 * gh, 0, 100);
            if (e.moving) {
                if (this.stepToward(e, e.tx, e.ty, e.speed, dt))
                    e.moving = false;
                continue;
            }
            e.wait -= dt;
            if (e.wait > 0)
                continue;
            // Dwell finished: complete the pending activity (bot-internal only —
            // no ledger, no player economy).
            const prevGoal = e.goal;
            if (prevGoal === 'eat') {
                e.hunger = (0, constants_js_1.clamp)(e.hunger + 30, 0, 100);
                e.cash = Math.max(0, e.cash - exports.BOT_EAT_PRICE);
            }
            else if (prevGoal === 'work') {
                const d0 = world_js_1.BOTS.find((b) => b.id === e.id);
                e.cash += world_js_1.BOT_WAGE[d0?.job || ''] || 0;
            }
            else if (prevGoal === 'rest') {
                e.energy = (0, constants_js_1.clamp)(e.energy + 40, 0, 100);
            }
            e.goal = null;
            // Score the next activity (ties keep the just-finished goal).
            // NOTE: botsTick deliberately does NOT set say/sayT here — speech
            // bubbles belong to chatTick (B2 pins exactly one talking bot per
            // chatTick); the bot's purpose shows in where it walks instead.
            const def = world_js_1.BOTS.find((b) => b.id === e.id);
            const job = def?.job || 'Dạo phố';
            const goal = pickBotGoal(scoreBotGoals(e.hunger, e.energy, e.cash, job, this.hour()), prevGoal);
            // RNG-parity pick (same draws as the old wander loop).
            const pool = world_js_1.POI_LIST.filter((q) => q.type !== 'house' || this.wrnd() < 0.2);
            let p = null;
            for (let i = 0; i < 10 && pool.length; i++) {
                const cand = this.wpick(pool);
                if (this.wanderTargetOk(e.x, e.y, cand.x, cand.y + 1)) {
                    p = cand;
                    break;
                }
            }
            if (!p) {
                e.wait = 1;
                continue;
            }
            const dwellDraw = 3 + this.wrnd() * 8; // same draw as before
            let tx = p.x, ty = p.y + 1, tgtKey = p.key, dwell = dwellDraw;
            if (goal === 'eat') {
                const f = this.nearestFoodPoi(e.x, e.y);
                if (f) {
                    tx = f.x;
                    ty = f.y + 1;
                    tgtKey = f.key;
                }
                dwell = 20;
            }
            else if (goal === 'work') {
                const wk = world_js_1.POI_MAP[world_js_1.BOT_JOB_POI[job]];
                if (wk) {
                    tx = wk.x;
                    ty = wk.y + 1;
                    tgtKey = wk.key;
                }
                dwell = 60;
            }
            else if (goal === 'rest') {
                const r = this.nearestRestPoi(e.x, e.y);
                if (r) {
                    tx = r.x;
                    ty = r.y + 1;
                    tgtKey = r.key;
                }
                dwell = 60;
            }
            if (!this.wanderTargetOk(e.x, e.y, tx, ty)) {
                tx = p.x;
                ty = p.y + 1;
                tgtKey = p.key;
            }
            e.goal = goal;
            e.tx = tx;
            e.ty = ty;
            e.tgtKey = tgtKey;
            e.moving = true;
            e.wait = dwell;
        }
    }
    /** Nearest food POI (pho/bunchar/bakery/foodcourt/cafe) — deterministic. */
    nearestFoodPoi(x, y) {
        let best = null;
        let bd = Infinity;
        for (const p of world_js_1.POI_LIST) {
            if (!world_js_1.BOT_FOOD_POI_TYPES.includes(p.type))
                continue;
            const d = Math.hypot(p.x - x, p.y - y);
            if (d < bd) {
                bd = d;
                best = p;
            }
        }
        return best;
    }
    /** Nearest park (Z32) / plaza (Z12) POI for a rest — deterministic. */
    nearestRestPoi(x, y) {
        let best = null;
        let bd = Infinity;
        for (const p of world_js_1.POI_LIST) {
            if (p.zone !== 'Z32' && p.zone !== 'Z12')
                continue;
            const d = Math.hypot(p.x - x, p.y - y);
            if (d < bd) {
                bd = d;
                best = p;
            }
        }
        return best;
    }
    /** Phase 7 — HTML WORLD.update ped loop (L2689-2695): wander within 16
     * tiles, wait 1+rnd()*4 between walks, speed 1.1–1.8. Straight-line
     * legs via stepToward (no A* — same accepted deviation as bots/thief);
     * a water-blocked leg is abandoned (stepToward returns true) and the
     * ped waits, so peds never walk on water (Phase 2). Targets are picked
     * like the HTML randWalkTile: uniform square ±16, up to 30 tries,
     * walkableTile + wanderTargetOk (spawn keep-clear); no tile in 30
     * tries → wait 1s (HTML fallback). */
    pedsTick(dt) {
        for (const e of this.peds) {
            if (e.sayT > 0)
                e.sayT -= dt;
            if (e.moving) {
                if (this.stepToward(e, e.tx, e.ty, e.speed, dt))
                    e.moving = false;
                continue;
            }
            e.wait -= dt;
            if (e.wait > 0)
                continue;
            let placed = false;
            for (let i = 0; i < 30; i++) {
                const x = e.x + (this.wrnd() * 2 - 1) * 16;
                const y = e.y + (this.wrnd() * 2 - 1) * 16;
                if (!this.walkableApprox(x, y))
                    continue;
                if (!this.wanderTargetOk(e.x, e.y, x, y))
                    continue;
                e.tx = x;
                e.ty = y;
                e.moving = true;
                placed = true;
                break;
            }
            e.wait = placed ? 1 + this.wrnd() * 4 : 1;
        }
    }
    /** HTML WORLD.update vendor loop (L2699-2705): wander within 10 tiles of
     * the current spot, wait 2+rnd()*5 between walks, speed 1.2. The HTML
     * picks a walkable tile (randWalkTile, needs the scene grid); the sim
     * approximates walkability with the LAYOUT building rects + map border
     * (30 tries, then wait 1 — same fallback as randWalkTile). */
    vendorsTick(dt) {
        for (const e of this.vendors) {
            if (e.sayT > 0)
                e.sayT -= dt;
            if (e.moving) {
                if (this.stepToward(e, e.tx, e.ty, e.speed, dt))
                    e.moving = false;
                continue;
            }
            e.wait -= dt;
            if (e.wait > 0)
                continue;
            let placed = false;
            for (let i = 0; i < 30; i++) {
                const a = this.wrnd() * Math.PI * 2, r = this.wrnd() * 10;
                const x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r;
                if (!this.walkableApprox(x, y))
                    continue;
                // MP1: never target — or walk through — the spawn keep-clear circle.
                if (!this.wanderTargetOk(e.x, e.y, x, y))
                    continue;
                e.tx = x;
                e.ty = y;
                e.moving = true;
                placed = true;
                break;
            }
            e.wait = placed ? 2 + this.wrnd() * 5 : 1;
        }
    }
    /** Approximate walkability without the scene grid: inside the map and
     * outside every LAYOUT building rect (P6-WATER: also outside the two
     * lake/pond ellipses — the HTML blocks water tiles too, and farm dirt /
     * plots are walkable in the HTML, so they stay walkable here). */
    walkableApprox(x, y) {
        // P6: single implementation lives in world.ts (walkableTile) — the
        // client predictor imports the same function, so server and client
        // collision can never drift apart. walkableTile already excludes
        // water tiles (P6-WATER), so no extra check is needed here.
        return (0, world_js_1.walkableTile)(x, y);
    }
    /** HTML WORLD.update police loop (L2749-2755): patrol the waypoint loop
     * at 2.0 tiles/s; when wanted and close (d < 9+wl*2) pursue at
     * 3.4+wl*.3 — and arrest on contact (d < 1.15, same as the HTML's
     * frame-start distance check). Back to patrol when the warrant lapses,
     * the player is jailed, or the distance exceeds 22 tiles.
     * VH jail 3-choice (2026-12-03): contact does NOT jail immediately —
     * it creates S.arrestPending and the officer waits in st='arrest'
     * ('Đứng lại!') until the player picks a choice (resolveArrest). Walk
     * away (d > 3) and the officer re-pursues; the warrant is NOT cleared
     * while pending, so the next contact waits again. A lapsed warrant
     * clears a pending arrest; a resolved choice returns the officer to
     * patrol. */
    policeTick(dt) {
        const S = this.s;
        if (!S)
            return;
        const wl = this.wanted();
        const jailed = !!S.jail;
        const paroled = !!S.parole;
        for (const e of this.police) {
            if (e.sayT > 0)
                e.sayT -= dt;
            const d = Math.hypot(e.x - this.live.x, e.y - this.live.y);
            // Waiting on a choice: warrant lapsed → drop the pending arrest;
            // choice resolved → back to patrol; player walked away → re-pursue.
            if (e.st === 'arrest') {
                if (!S.arrestPending || wl <= 0 || jailed || paroled) {
                    // Warrant lapsed: wanted() already toasted the expiry above.
                    if (S.arrestPending && wl <= 0)
                        S.arrestPending = null;
                    e.st = 'patrol';
                    e.speed = 2;
                    continue;
                }
                if (d > 3) {
                    e.st = 'pursue';
                    e.say = 'Đứng lại!';
                    e.sayT = 2;
                }
                continue;
            }
            if (wl > 0 && !jailed && !paroled && d < 9 + wl * 2 && e.st !== 'pursue') {
                e.st = 'pursue';
                e.say = 'Đứng lại!';
                e.sayT = 2;
            }
            if (e.st === 'pursue') {
                e.speed = 3.4 + wl * 0.3;
                this.stepToward(e, this.live.x, this.live.y, e.speed, dt);
                if (d < 1.15 && wl > 0 && !jailed && !paroled) {
                    e.st = 'arrest';
                    e.speed = 2;
                    e.say = 'Đứng lại!';
                    e.sayT = 2;
                    if (!S.arrestPending) {
                        const lvl = Math.max(1, wl);
                        S.arrestPending = {
                            fine: this.fineFor(lvl, false),
                            minutes: constants_js_1.CFG.jailMinutes,
                            reason: S.wanted.reason || 'vi phạm',
                            lvl,
                        };
                        this.note('Công an đã bắt được bạn — hãy chọn cách giải quyết.', 'crime');
                        this.changed();
                    }
                }
                else if (wl <= 0 || d > 22 || jailed || paroled) {
                    e.st = 'patrol';
                    e.speed = 2;
                }
            }
            else {
                e.speed = 2;
                const w = e.wp[e.wi];
                if (this.stepToward(e, w.x, w.y, e.speed, dt))
                    e.wi = (e.wi + 1) % e.wp.length;
            }
        }
    }
    /** HTML CHAT.botTick (L3682-3695): every 8+rnd()*14s (first after 6s) a
     * bot says one of its lines (zone channel if it shares the player's zone
     * and a coin flip passes, else global); while the post-catch gossip
     * window is open, half the time the line is a thief-catch gossip line
     * from a nearby bot instead. Lines flow out through onChat (the server
     * broadcasts them); the say bubble is set on the entity either way. */
    chatTick(dt) {
        const S = this.s;
        if (!S)
            return;
        this.chatT -= dt;
        if (this.chatT > 0)
            return;
        this.chatT = 8 + this.wrnd() * 14;
        if (this.gossipActive() && this.wrnd() < 0.5) {
            const near = this.bots.filter((b) => !this.isBlocked(b.id) && Math.hypot(b.x - this.live.x, b.y - this.live.y) < 12);
            const pool = near.length ? near : this.bots.filter((b) => !this.isBlocked(b.id));
            if (pool.length) {
                const eb = this.wpick(pool);
                const line = this.wpick(world_js_1.THIEF_GOSSIP).replace('{name}', S.name);
                eb.say = line;
                eb.sayT = 5;
                if (this.cb.onChat)
                    this.cb.onChat('zone', eb.name, line);
                return;
            }
        }
        if (!this.bots.length)
            return;
        const e = this.wpick(this.bots);
        if (!e || this.isBlocked(e.id))
            return;
        const def = world_js_1.BOTS.find((b) => b.id === e.id);
        if (!def)
            return;
        // The say draw runs FIRST, exactly as before — grudge/tip lines
        // override it below, so the world stream stays bit-identical.
        let line = this.wpick(def.say);
        // Grudge: a bot you pickpocketed talks cold about you instead of
        // chatting (deterministic line by bot + day — no RNG consumed).
        if (this.grudgeOf(e.id)) {
            line = world_js_1.GRUDGE_GOSSIP[(0, constants_js_1.strHash)(e.id + ':' + this.day()) % world_js_1.GRUDGE_GOSSIP.length].replace('{name}', S.name);
        }
        else {
            // Tip: at most one per chatTick, only when the context matches and
            // the per-tip 1-day cooldown expired (pickTipForBot is deterministic
            // — it draws no RNG, so the stream stays bit-identical).
            const tip = (0, tips_js_1.pickTipForBot)(e.id, this.tipCtx(), this.tipLast);
            if (tip) {
                line = tip.text;
                this.tipLast[tip.id] = this.day();
            }
        }
        const same = this.zoneAt(e.x, e.y) === this.myZone();
        e.say = line;
        e.sayT = 5;
        if (this.cb.onChat)
            this.cb.onChat(same && this.wrnd() < 0.5 ? 'zone' : 'global', e.name, line);
    }
    wanted() {
        const S = this.s;
        if (!S)
            return 0;
        if (S.wanted.until) {
            // Old save: `until` is a Date.now() deadline — convert to play time left.
            if (Date.now() > S.wanted.until) {
                S.wanted.lvl = 0;
                S.wanted.until = 0;
            }
            else {
                S.wanted.playSec = (S.wanted.until - Date.now()) / 1000;
                delete S.wanted.until;
            }
        }
        if (S.wanted.lvl && (S.wanted.playSec || 0) <= 0) {
            S.wanted.lvl = 0;
            this.note('Lệnh truy nã đã hết hạn.');
        }
        return S.wanted.lvl;
    }
    // ── Stubs for later phases (P2/P3/P4 own these systems) ─────────────────
    // They exist so tick()/hourly()/daily() run the full HTML call order now.
    // P-SYNCA (2026-11-30): water drains 14%/game-hour when dry; rain
    // FREEZES the water meter (neither rises nor falls) but crops keep
    // growing — rain counts as watering. Manual watering in rain still
    // fills to 100 (see water()).
    // P-FARMDRY (2026-12-03, user rule — deliberate deviation from HTML,
    // which grows at full speed for any water > 0): below 30 the crop
    // grows at HALF speed and the player is notified once per dry episode
    // (latch on the plot, re-armed when watered back above 30); at water 0
    // the crop STOPS growing but does NOT die; watering resumes growth at
    // the speed matching the new level. Rain still counts as watering
    // (2026-11-30 decision): full growth, meter frozen — the dry rules
    // below apply only to this non-rain branch. Growth is integrated
    // across the 30 / 0 thresholds so a long tick (e.g. 6 game-hours in
    // one call) behaves exactly like per-minute ticks.
    tickFarm(dtm) {
        const S = this.s;
        if (!S)
            return;
        const raining = S.weather === 'rain';
        // Luck (v7): crops grow +50% faster while lucky (progress ×1.5).
        const luckMul = this.isLucky() ? 1.5 : 1;
        S.farm.plots.forEach((p, i) => {
            if (!p.crop || p.prog >= 1)
                return;
            const grow = jobs_js_1.CROPS[p.crop].grow;
            if (raining) {
                p.prog = Math.min(1, p.prog + dtm / 60 / grow * luckMul);
                return;
            }
            const DRAIN_PER_MIN = 14 / 60; // water % per game-minute
            let mins = dtm;
            let fullMins = 0, halfMins = 0;
            let w = p.water;
            if (w >= 30) {
                fullMins = Math.min(mins, (w - 30) / DRAIN_PER_MIN);
                mins -= fullMins;
                w -= fullMins * DRAIN_PER_MIN;
            }
            if (mins > 0 && w > 0) {
                halfMins = Math.min(mins, w / DRAIN_PER_MIN);
                mins -= halfMins;
                w -= halfMins * DRAIN_PER_MIN;
            }
            // Remaining mins (if any) are at water 0: no growth, crop lives.
            p.prog = Math.min(1, p.prog + (fullMins + halfMins * 0.5) / 60 / grow * luckMul);
            // Round to 6dp: exact-threshold values (e.g. 100 − 5h×14 = 30) must
            // land exactly on 30, not 29.999999999999996 — the <30 latch below
            // and the client display both read the boundary literally.
            p.water = Math.max(0, Math.round((p.water - dtm * DRAIN_PER_MIN) * 1e6) / 1e6);
            if (p.water < 30) {
                if (!p.dryNoted) {
                    p.dryNoted = true;
                    this.note('💧 ' + jobs_js_1.CROPS[p.crop].n + ' ở thửa ' + (i + 1) + ' sắp khô (độ ẩm ' + Math.round(p.water) + '%) — cây chỉ lớn bằng một nửa, hết nước thì ngừng lớn. Tưới nước ngay!', 'warn');
                }
            }
            else {
                p.dryNoted = false;
            }
        });
    }
    // ── P3: pets / burglary / thief / jail tick systems ───────────────────────
    // Ported verbatim from the HTML (tickPets L1500, burgTick L1602, thiefTick
    // L1780, jailTick L1350). The FS tick() is the GAME.loop (P1): these run
    // once per tick call, same order as SRV.tick.
    // HTML tickPets (L1500): hunger drains 25/h following / 12.5/h at home;
    // hunger 0 → affection −5/h; home mode → affection −(1 or 2)/h (house item
    // halves it); runaway at affection 0 (home only); following cats find
    // 500–2,000₫ per 30 game-min (ledger pet_find); following gives +1 mood/h.
    tickPets(dtm) {
        const S = this.s;
        if (!S || !S.petAff)
            return;
        const k = dtm / 60; // game-hours
        let following = false;
        for (const id in S.petAff) {
            const a = S.petAff[id];
            if (!a.owned)
                continue;
            const mode = a.mode || 'follow';
            if (a.hunger == null)
                a.hunger = 100;
            const drain = mode === 'follow' ? constants_js_1.PET_HUNGER_FOLLOW : constants_js_1.PET_HUNGER_HOME;
            const prevH = a.hunger;
            a.hunger = (0, constants_js_1.clamp)(a.hunger - drain * k, 0, 100);
            if (prevH > 0 && a.hunger <= 0)
                this.note('🐾 ' + this.petName(id) + ' đói quá rồi! Cho nó ăn cá để nó tiếp tục đi theo bạn.', 'warn');
            if (a.hunger <= 0)
                a.v = Math.max(0, a.v - constants_js_1.PET_AFF_LOSS_STARVING * k);
            else if (mode === 'home')
                a.v = Math.max(0, a.v - (a.house ? 1 : 2) * k);
            if (mode === 'home' && a.v <= 0) {
                this.runawayPet(id);
                continue;
            }
            if (mode === 'follow' && a.hunger > 0 && this.live.scene === 'city') {
                following = true;
                if (a.species === 'cat') {
                    a.findT = (a.findT || 0) + dtm;
                    // VH jail 3-choice: while paroled the cat's find payout is
                    // SUPPRESSED — findT resets with no pay and no note, so no
                    // burst-pay lands after parole ends.
                    if (this.isParoled()) {
                        a.findT = 0;
                    }
                    else
                        while (a.findT >= constants_js_1.PET_FIND_MINS) {
                            a.findT -= constants_js_1.PET_FIND_MINS;
                            const amt = (0, constants_js_1.ri)(constants_js_1.PET_FIND_MIN, constants_js_1.PET_FIND_MAX);
                            this.earn(amt, 'pet_find', id);
                            this.note('🐈 ' + this.petName(id) + ' nhặt được ' + (0, constants_js_1.fm)(amt) + '!', 'good');
                        }
                }
            }
        }
        if (following)
            this.addStat('mood', 1 * k);
    }
    // HTML runawayPet (L1491): affection 0 at home → the pet leaves (affection
    // reset to 10, hunger 100), cancels any pending respawn entry for it, and
    // goes back to its old zone as a wild pet again.
    runawayPet(id) {
        const S = this.s;
        if (!S)
            return;
        const a = S.petAff[id];
        if (!a)
            return;
        const nm = this.petName(id);
        a.owned = false;
        a.mode = null;
        a.v = 10;
        a.hunger = 100;
        a.findT = 0;
        // Part B fix B3: the runaway leaves the owned roster (petsTick
        // skips stale entries, but the snapshot would still render it).
        this.owned = this.owned.filter((p) => p.id !== id);
        if (S.petRespawn)
            S.petRespawn = S.petRespawn.filter((r) => r.petId !== id);
        const info = this.petDef(id);
        if (info && !this.wild.some((p) => p.id === id)) {
            const rec = S.petExtra.find((r) => r.id === id);
            const orig = world_js_1.PET_ORIGINALS.find((p) => p.id === id);
            const col = rec ? rec.col : orig ? orig.col : '#d9a35b';
            const o = (0, world_js_1.zoneOrigin)(info.zoneId || 'Z32');
            const hx = (o ? o.x : 0) + 8.5, hy = (o ? o.y : 0) + 6.5;
            // Part B fix B3: live fields — the runaway restarts at its home
            // centre and wanders from there (petsTick).
            this.wild.push({
                id, name: info.name, species: info.species, zoneId: info.zoneId, col,
                wr: info.zoneId === 'Z32' ? 5.5 : 4,
                homeX: hx, homeY: hy, x: hx, y: hy, tx: hx, ty: hy, wait: this.prnd() * 3, moving: false,
            });
        }
        this.note('💔 ' + nm + ' đã bỏ đi vì bạn bỏ bê nó quá lâu... (yêu thích về 0, giờ nó lại lang thang ở khu cũ)', 'warn');
        this.changed();
    }
    // HTML WORLD.petRespawnTick (L2653): (1) re-add petExtra replacements that
    // are missing from the wild roster; (2) when a respawn entry comes due
    // (600 real play-seconds after adoption/theft), spawn a NEW pet of the
    // same species at the old zone with the first unused pool name + a random
    // pool colour, and record it in petExtra.
    // FS DEVIATION (flagged): the HTML places the pet with randWalkTile
    // (2 draws per attempt, up to 30 attempts) on the walkable grid; the FS
    // has no grid until P6, so it places the pet at the zone centre and
    // consumes exactly 2 draws (randWalkTile's first attempt) + the colour
    // pick, matching the HTML's common case (first attempt succeeds). If the
    // HTML retries, the streams diverge by 2 draws per extra attempt — the
    // harness re-seeds after respawn events. Position is render-only.
    petRespawnTick() {
        const S = this.s;
        if (!S)
            return;
        for (const rec of S.petExtra || []) {
            if (this.wild.some((p) => p.id === rec.id))
                continue;
            const o = (0, world_js_1.zoneOrigin)(rec.zoneId || 'Z32');
            if (!o)
                continue;
            (0, constants_js_1.rnd)();
            (0, constants_js_1.rnd)(); // randWalkTile attempt 1 (x, y) — position is render-only
            const hx = o.x + 8.5, hy = o.y + 6.5;
            this.wild.push({
                id: rec.id, name: rec.name, species: rec.species, zoneId: rec.zoneId,
                col: rec.col || '#d9a35b', wr: rec.zoneId === 'Z32' ? 5.5 : 4,
                homeX: hx, homeY: hy, x: hx, y: hy, tx: hx, ty: hy, wait: this.prnd() * 3, moving: false,
            });
        }
        if (!S.petRespawn || !S.petRespawn.length)
            return;
        const now = S.playSec || 0;
        for (const r of S.petRespawn.slice()) {
            if (now < r.duePlaySec)
                continue;
            const o = (0, world_js_1.zoneOrigin)(r.zoneId || 'Z32');
            if (!o)
                continue;
            (0, constants_js_1.rnd)();
            (0, constants_js_1.rnd)(); // randWalkTile attempt 1 (x, y)
            S.petRespawn = S.petRespawn.filter((x) => x !== r);
            const pool = r.species === 'dog' ? world_js_1.PET_DOG_NAMES : world_js_1.PET_CAT_NAMES;
            const used = new Set(this.wild.map((p) => p.name));
            for (const id in S.petAff) {
                if (S.petAff[id].owned) {
                    const d = this.petDef(id);
                    if (d)
                        used.add(d.name);
                }
            }
            const nm = pool.find((n) => !used.has(n)) || ((r.species === 'dog' ? 'Cún' : 'Miu') + ' ' + (0, constants_js_1.ri)(2, 99));
            const id = 'petR' + (S.petRespawnSeq = (S.petRespawnSeq || 0) + 1);
            const col = (0, constants_js_1.pick)(world_js_1.PET_COLS);
            const hx2 = o.x + 8.5, hy2 = o.y + 6.5;
            this.wild.push({
                id, name: nm, species: r.species, zoneId: r.zoneId, col,
                wr: r.zoneId === 'Z32' ? 5.5 : 4, homeX: hx2, homeY: hy2,
                x: hx2, y: hy2, tx: hx2, ty: hy2, wait: this.prnd() * 3, moving: false,
            });
            if (!S.petExtra)
                S.petExtra = [];
            S.petExtra.push({ id, name: nm, species: r.species, zoneId: r.zoneId, col });
            const zoneName = (world_js_1.ZONES.find((z) => z.id === r.zoneId) || { name: '' }).name;
            this.note('🐾 Một chú ' + (r.species === 'dog' ? 'chó' : 'mèo') + ' mới (' + nm + ') xuất hiện ở ' + zoneName + '!', 'good');
            this.changed();
        }
    }
    // HTML burgTick (L1602): while away from home, accumulate real play
    // seconds (dt<=1 only — sleep/craft/catch-up ticks do NOT count); every
    // 60s roll 3% for a burglary (24 game-hour cooldown). While a burglary
    // runs, coming home interrupts it (or discovers the burglar thief); if
    // the full hold+theft time elapses it completes. A pending loss report
    // fires the note on the next return home.
    // P7: the HTML also returns early when SRV._catchUp (L1604) — mirrored
    // here. (The dt>1 guard alone would already skip the roll, but the
    // _catchUp guard also covers the report/home-return branch below.)
    burgTick(dt) {
        const S = this.s;
        if (!S)
            return;
        if (this._catchUp)
            return;
        if (!S.burg)
            S.burg = { active: false, startPlaySec: 0, holdSec: 0, totalSec: 0, cap: 0, guarded: false, acc: 0, cdUntil: 0, report: 0, loss: 0 };
        const b = S.burg;
        if (!b.active) {
            if (b.report > 0 && this.isBackHome()) {
                this.note('🏠 Nhà bạn đã bị trộm viếng thăm! Mất ' + (0, constants_js_1.fm)(b.report) + '.', 'warn');
                b.report = 0;
                this.changed();
            }
            if (!this.isAwayFromHome()) {
                b.acc = 0;
                return;
            }
            if (dt > 1)
                return;
            b.acc = (b.acc || 0) + dt;
            if (b.acc < 60)
                return;
            b.acc -= 60;
            if ((S.playSec || 0) < (b.cdUntil || 0))
                return;
            if ((0, constants_js_1.rnd)() < 0.03)
                this.burgStart();
            return;
        }
        if (this.isBackHome()) {
            if (S.thief && S.thief.mode === 'burglar') {
                this.thiefBurglarDiscover();
                return;
            }
            this.burgInterrupt();
            return;
        }
        const el = (S.playSec || 0) - b.startPlaySec;
        if (el >= b.holdSec + b.totalSec)
            this.burgComplete();
    }
    // HTML thiefTick (L1780): a 'gone' thief returns to wandering after its
    // 1-day cooldown; a wandering thief in the city accumulates real play
    // seconds (dt<=1 only) and rolls once per game-hour: pet 15% / pickpocket
    // 10% / vehicle 5% (30% total). The FS also lazily spawns the thief on
    // the first live tick (the HTML spawns it in WORLD.update via thiefSync).
    // P7: the HTML returns early when SRV._catchUp (L1782) — mirrored here.
    // The dt>1 guard alone would skip the roll, but NOT the 'gone' ->
    // 'wander' resume above it, which must also stay frozen during catch-up.
    thiefTick(dt) {
        const S = this.s;
        if (!S || !S.thief)
            return;
        if (this._catchUp)
            return;
        const t = S.thief;
        // B2 (G-2.1): decay the thief's "❗" bubble — placed before the
        // mode early-returns below, because the bubble is set exactly when
        // the thief STARTS fleeing, and thiefTick returns early in flee mode.
        if (this.thiefSayT > 0)
            this.thiefSayT -= dt;
        if (t.mode === 'gone' && t.active) {
            if ((S.playSec || 0) >= (t.cdUntil || 0)) {
                t.mode = 'wander';
                t.crime = null;
                this.thiefSay = '';
                this.thiefSayT = 0;
                this.changed();
            }
            return;
        }
        if (!t.active || t.mode !== 'wander')
            return;
        if (this.live.scene !== 'city')
            return;
        if (dt > 1)
            return;
        this.ensureThiefSpawned(); // live ticks only — a sleep/craft tick must not spend spawn draws
        t.acc = (t.acc || 0) + dt;
        if (t.acc < 60)
            return;
        t.acc -= 60;
        const r = (0, constants_js_1.rnd)();
        if (r < 0.15)
            this.thiefTryCrime('pet');
        else if (r < 0.25)
            this.thiefTryCrime('pickpocket');
        else if (r < 0.30)
            this.thiefTryCrime('vehicle');
    }
    // HTML jailTick (L1350): release when the sentence (playSec-based) ends.
    jailTick() {
        const S = this.s;
        if (!S)
            return;
        if (S.jail) {
            this.jailNorm();
            if ((S.playSec || 0) >= (S.jail.untilPlaySec || 0)) {
                S.jail = null;
                // Part A: release teleports OUT of the cell to the release spot
                // (HTML releaseSpot = Z24 origin + (5.5, 7.5)).
                this.setPos(exports.JAIL_RELEASE_SPOT.x, exports.JAIL_RELEASE_SPOT.y, 'city');
                this.note('Bạn đã mãn hạn tù. Hãy làm lại cuộc đời!', 'good');
                if (this.cb.onTeleport)
                    this.cb.onTeleport('release');
                this.changed();
            }
        }
    }
    // ── Marketplace & UGC (HTML seedMarket L1393, mkBuy L1431, mkList L1439,
    // mkListAsset L1448, mkCancel L1454, reportListing L1457, modReport L1462,
    // mkHour L1464, ugcSubmit L1410, ugcFinish L1416, ugcTick L1421, modUgc L1428)
    /** HTML mkRef (L1392): the reference price a listing is judged against. */
    mkRef(l) {
        return l.kind === 'ugc' ? 60000 : items_js_1.ITEMS[l.ref].p;
    }
    /** HTML SRV.mkBuy (L1431): buy a market listing (no self-buy — anti wash). */
    mkBuy(id) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const l = S.mk.listings.find(x => x.id === id);
        if (!l || l.status !== 'active' || l.qty < 1)
            return (0, exports.no)('Mặt hàng không còn bán.');
        if (l.seller === 'me')
            return (0, exports.no)('Không thể tự mua hàng của chính mình (chống wash trading).');
        if (l.kind === 'ugc') {
            const a = S.assets.find(x => x.id === l.ref);
            if (!a || a.status !== 'approved')
                return (0, exports.no)('Thiết kế đã bị gỡ.');
            if (S.licenses.includes(l.ref))
                return (0, exports.no)('Bạn đã có giấy phép thiết kế này.');
        }
        const lockedBefore = S.locked || 0;
        const r = this.spend(l.price, 'market_buy', l.ref, 'mk:' + l.id + ':' + (S.txn + 1));
        if (!r.ok)
            return r;
        // Anti-clone (2026-12-03): a 1-unit purchase paid with any locked
        // money is bound (same round() rule as buy(): any locked share binds
        // the unit). UGC licences have no bound concept — they are not
        // transferable items.
        const lockedBurned = Math.max(0, lockedBefore - (S.locked || 0));
        if (l.kind === 'ugc')
            S.licenses.push(l.ref);
        else {
            this.addItem(l.ref, 1, lockedBurned > 0 ? 1 : 0);
            l.qty--;
            if (l.qty <= 0)
                l.status = 'sold';
        }
        return (0, exports.ok)('Đã mua ' + l.name + ' với ' + (0, constants_js_1.fm)(l.price) + '.');
    }
    /** HTML SRV.mkList (L1439): list an item. Fee 2,000; 5% seller tax on
     * sale; price limits 0.2×–5× ref; max 10 active listings; no hot items. */
    mkList(itemId, price, qty) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const pb = this.paroleEarningBlock();
        if (pb)
            return pb;
        if (!items_js_1.ITEMS[itemId])
            return (0, exports.no)('Vật phẩm không hợp lệ.');
        if (items_js_1.ITEMS[itemId].hot)
            return (0, exports.no)('Đồ "nóng" không đăng bán trên sàn được — chỉ bán ở chợ đen (Cậu Ba).');
        price = Math.round(price);
        qty = Math.floor(qty);
        if (!(qty > 0) || !this.has(itemId, qty))
            return (0, exports.no)('Bạn không đủ số lượng.');
        const p = items_js_1.ITEMS[itemId].p;
        if (price < p * .2 || price > p * 5)
            return (0, exports.no)('Giá cực đoan (cho phép ' + (0, constants_js_1.fm)(p * .2) + ' – ' + (0, constants_js_1.fm)(p * 5) + ').');
        if (S.mk.listings.filter(l => l.seller === 'me' && l.status === 'active').length >= 10)
            return (0, exports.no)('Tối đa 10 tin đăng.');
        const r = this.spend(constants_js_1.CFG.listingFee, 'listing_fee', itemId);
        if (!r.ok)
            return r;
        // Anti-clone (2026-12-03): the listing remembers how many of its
        // units are bound (takeCount takes unbound first). A bound unit's
        // sale proceeds go back into locked (mkHour); cancelling returns the
        // units with their bound flags (mkCancel).
        const taken = this.takeCount(itemId, qty);
        if (!taken.ok)
            return (0, exports.no)('Bạn không đủ số lượng.');
        S.mk.listings.push({ id: (0, constants_js_1.uid)('l'), seller: 'me', sellerName: S.name, kind: 'item', ref: itemId, name: items_js_1.ITEMS[itemId].n, price, qty, status: 'active', created: this.day(), bound: taken.bound });
        return (0, exports.ok)('Đã đăng bán. Phí đăng ' + (0, constants_js_1.fm)(constants_js_1.CFG.listingFee) + '. Thuế 5% trừ vào tiền bạn nhận khi bán.');
    }
    /** HTML SRV.mkListAsset (L1448): list a design licence. Fee 10,000
     * (= listingFee ×5); price 10k–400k; one active listing per design. */
    mkListAsset(aid, price) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const pb = this.paroleEarningBlock();
        if (pb)
            return pb;
        const a = S.assets.find(x => x.id === aid && x.creator === 'me');
        if (!a || a.status !== 'approved')
            return (0, exports.no)('Thiết kế chưa đủ điều kiện đăng bán.');
        price = Math.round(price);
        if (price < 10000 || price > 400000)
            return (0, exports.no)('Giá cho phép 10.000 – 400.000 ₫.');
        if (S.mk.listings.some(l => l.ref === aid && l.status === 'active'))
            return (0, exports.no)('Thiết kế này đang được bán.');
        const r = this.spend(constants_js_1.CFG.listingFee * 5, 'listing_fee', aid);
        if (!r.ok)
            return r;
        S.mk.listings.push({ id: (0, constants_js_1.uid)('l'), seller: 'me', sellerName: S.name, kind: 'ugc', ref: aid, name: a.name, price, qty: 999, status: 'active', created: this.day() });
        return (0, exports.ok)('Đã đăng bán giấy phép thiết kế (mô hình mặc định: người mua nhận giấy phép sử dụng, bạn giữ quyền tác giả).');
    }
    mkCancel(id) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const l = S.mk.listings.find(x => x.id === id && x.seller === 'me' && x.status === 'active');
        if (!l)
            return (0, exports.no)('Không tìm thấy.');
        l.status = 'cancelled';
        // Anti-clone (2026-12-03): the returned units keep their bound flags.
        if (l.kind === 'item')
            this.addItem(l.ref, l.qty, l.bound || 0);
        return (0, exports.ok)('Đã hủy tin đăng.');
    }
    reportListing(id, reason) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const l = S.mk.listings.find(x => x.id === id);
        if (!l)
            return (0, exports.no)('Không tìm thấy.');
        S.reports.push({ id: (0, constants_js_1.uid)('rp'), kind: 'listing', target: id, name: l.name + ' (' + l.sellerName + ')', reason, status: 'open', day: this.day() });
        return (0, exports.ok)('Đã gửi báo cáo. Điều hành viên sẽ xem xét.');
    }
    /** HTML SRV.reportPlayer (L1360): report a bot/player to the moderators. */
    reportPlayer(bot, reason) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        S.reports.push({ id: (0, constants_js_1.uid)('rp'), kind: 'player', target: bot.id, name: bot.name, reason, status: 'open', day: this.day() });
        return (0, exports.ok)('Đã gửi báo cáo tới điều hành viên.');
    }
    /** HTML SRV.modReport (L1462): uphold = take the listing down (and
     * suspend the design); dismiss = close the report. */
    modReport(id, uphold) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const r = S.reports.find(x => x.id === id);
        if (!r || r.status !== 'open')
            return (0, exports.no)('Báo cáo đã đóng.');
        r.status = uphold ? 'upheld' : 'dismissed';
        if (uphold && r.kind === 'listing') {
            const l = S.mk.listings.find(x => x.id === r.target);
            if (l) {
                l.status = 'suspended';
                const a = S.assets.find(x => x.id === l.ref);
                if (a && a.creator !== 'me') {
                    a.status = 'suspended';
                    if (S.look.design === a.id)
                        S.look.design = null;
                }
            }
        }
        this.audit('mod_report', { id, uphold });
        return (0, exports.ok)(uphold ? 'Đã gỡ nội dung vi phạm.' : 'Đã bác bỏ báo cáo.');
    }
    mkHour() {
        const S = this.s;
        if (!S)
            return;
        S.mk.listings.forEach(l => {
            if (l.seller !== 'me' || l.status !== 'active')
                return;
            const r = l.price / this.mkRef(l);
            const p = (0, constants_js_1.clamp)(.4 - (r - 1) * .55, 0, .4) * (l.kind === 'ugc' ? .7 : 1);
            if ((0, constants_js_1.rnd)() < p && S.mkBudget >= l.price) {
                const tax = Math.floor(l.price * constants_js_1.CFG.taxRate);
                // Anti-clone (2026-12-03): sales take unbound units first, so the
                // sold unit is bound exactly when every remaining unit is bound
                // (l.qty <= l.bound). A bound sale's net proceeds go back into
                // locked; an unbound sale is free, as today.
                const boundUnit = l.kind === 'item' && l.qty <= (l.bound || 0);
                this.post({ from: 'sys', to: 'cash', gross: l.price, tax, type: 'market_sale', ref: l.ref, toLocked: boundUnit });
                S.mkBudget -= l.price;
                if (l.kind === 'item') {
                    if (boundUnit)
                        l.bound = Math.max(0, (l.bound || 0) - 1);
                    l.qty--;
                    if (l.qty <= 0)
                        l.status = 'sold';
                }
                this.note('Đã bán "' + l.name + '" trên sàn: nhận ' + (0, constants_js_1.fm)(l.price - tax) + ' (thuế ' + (0, constants_js_1.fm)(tax) + ').', 'good');
            }
        });
        // Bots list new stock occasionally (0.9–1.4× ref, 2–6 qty).
        if ((0, constants_js_1.rnd)() < .12 && S.mk.listings.filter(l => l.seller !== 'me' && l.status === 'active' && l.kind === 'item').length < 10) {
            const r = (0, constants_js_1.pick)(['rau', 'cachua', 'caro', 'cachep', 'f_cay', 'f_ghe']);
            const by = (0, constants_js_1.pick)(world_js_1.BOTS);
            const p = Math.round(items_js_1.ITEMS[r].p * (.9 + (0, constants_js_1.rnd)() * .5) / 500) * 500;
            S.mk.listings.push({ id: (0, constants_js_1.uid)('l'), seller: by.id, sellerName: by.name, kind: 'item', ref: r, name: items_js_1.ITEMS[r].n, price: p, qty: (0, constants_js_1.ri)(2, 6), status: 'active', created: this.day() });
        }
    }
    // ── UGC design studio (HTML designGrid L1402, ugcSubmit L1410,
    // ugcFinish L1416, ugcTick L1421, modUgc L1428, SRV.audit L1429)
    /** HTML designGrid (L1402): a deterministic 16×16 design from a seed. */
    designGrid(seed) {
        const r = (0, constants_js_1.mulberry)(seed * 991);
        const g = [];
        const cols = '123456789abcdef';
        const base = cols[Math.floor(r() * 15)], acc = cols[Math.floor(r() * 15)];
        const kind = seed % 4;
        for (let y = 0; y < 16; y++)
            for (let x = 0; x < 16; x++) {
                let c = '.';
                if (kind === 0) {
                    if ((x + y) % 4 === 0)
                        c = base;
                    if (y >= 7 && y <= 8)
                        c = acc;
                }
                else if (kind === 1) {
                    const d = Math.hypot(x - 7.5, y - 7.5);
                    if (d < 5)
                        c = d < 3 ? acc : base;
                }
                else if (kind === 2) {
                    if (x % 5 === 2)
                        c = base;
                    if (y % 5 === 2)
                        c = acc;
                }
                else {
                    if (x >= 5 && x <= 10 && y >= 3 && y <= 12) {
                        c = (x === 5 || x === 10 || y === 3 || y === 12) ? base : acc;
                    }
                }
                g.push(c);
            }
        return g.join('');
    }
    /** HTML design similarity (L1407): fraction of equal cells (0–1). */
    designSim(a, b) {
        let s = 0;
        for (let i = 0; i < 256; i++)
            if (a[i] === b[i])
                s++;
        return s / 256;
    }
    ugcQuote() {
        return { fee: constants_js_1.CFG.ugcFee, refund: constants_js_1.CFG.ugcRefundPct };
    }
    ugcSubmit(name, grid) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const pb = this.paroleEarningBlock();
        if (pb)
            return pb;
        name = (name || '').trim();
        if (name.length < 3 || name.length > 24)
            return (0, exports.no)('Tên thiết kế dài 3–24 ký tự.');
        if (!/^[.0-9a-f]{256}$/.test(grid))
            return (0, exports.no)('Dữ liệu thiết kế không hợp lệ (chỉ nhận ảnh raster 16×16 theo bảng màu).');
        const n = [...grid].filter(c => c !== '.').length;
        if (n < 14)
            return (0, exports.no)('Thiết kế quá ít chi tiết (tối thiểu 14 ô màu).');
        if (n > 235)
            return (0, exports.no)('Thiết kế phủ kín gần hết khung. Hãy để lại phần trống.');
        if (S.subs.filter(s => s.state === 'processing' || s.state === 'review').length >= 3)
            return (0, exports.no)('Bạn có quá nhiều bản đang chờ duyệt.');
        const r = this.spend(constants_js_1.CFG.ugcFee, 'ugc_fee', 'submit');
        if (!r.ok)
            return r;
        S.subs.unshift({ id: (0, constants_js_1.uid)('sub'), name, grid, state: 'processing', t0: this.now(), fee: constants_js_1.CFG.ugcFee, reason: '' });
        return (0, exports.ok)('Đã gửi thiết kế. Hệ thống đang quét định dạng…');
    }
    ugcFinish(s, approve, reason = '') {
        const S = this.s;
        if (!S)
            return;
        if (approve) {
            const a = { id: (0, constants_js_1.uid)('as'), creator: 'me', creatorName: S.name, name: s.name, grid: s.grid, status: 'approved', ver: 1, created: this.day() };
            S.assets.push(a);
            S.licenses.push(a.id);
            s.state = 'approved';
            s.asset = a.id;
            this.note('Thiết kế "' + s.name + '" đã được duyệt! Mặc thử hoặc đăng bán trên sàn.', 'good');
        }
        else {
            s.state = 'rejected';
            s.reason = reason;
            const rf = Math.floor(s.fee * constants_js_1.CFG.ugcRefundPct);
            if (rf > 0)
                this.earn(rf, 'ugc_refund', s.id, 'refund:' + s.id);
            this.note('Thiết kế "' + s.name + '" bị từ chối: ' + reason + ' (hoàn ' + (0, constants_js_1.fm)(rf) + ')', 'warn');
        }
        this.changed();
    }
    ugcTick() {
        const S = this.s;
        if (!S)
            return;
        S.subs.forEach(s => {
            const el = (this.now() - s.t0) / 1000;
            if (s.state === 'processing' && el > 8) {
                s.state = 'review';
                const dup = S.assets.find(a => a.creator !== 'me' && a.status === 'approved' && this.designSim(a.grid, s.grid) >= .92);
                if (dup) {
                    this.ugcFinish(s, false, 'Giống thiết kế "' + dup.name + '" của ' + dup.creatorName + ' (nghi sao chép).');
                }
            }
            else if (s.state === 'review' && el > 28 && !this.modHold)
                this.ugcFinish(s, true);
        });
    }
    /** HTML SRV.modUgc (L1428): moderator decision on a review-stage design. */
    modUgc(id, approve, reason) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const s = S.subs.find(x => x.id === id);
        if (!s || s.state !== 'review')
            return (0, exports.no)('Không ở trạng thái chờ duyệt.');
        this.ugcFinish(s, approve, reason || 'Vi phạm chính sách nội dung.');
        this.audit('mod_ugc', { id, approve });
        return (0, exports.ok)();
    }
    /** HTML SRV.audit (L1429): moderator audit log (max 60 entries). */
    audit(a, p) {
        const S = this.s;
        if (!S)
            return;
        S.audit.unshift({ t: this.day() + ' ' + this.hhmm(), a, p: JSON.stringify(p || {}) });
        if (S.audit.length > 60)
            S.audit.pop();
    }
    // ── Part B fix B11 (G-3.4): admin / mod dashboard data ─────────────────
    // (HTML UI.admin L3980). READ-ONLY by design: the 2026-11-30 cfg fix
    // made CFG server-owned (a poisoned save must never rewrite balance),
    // so the cfg tab DISPLAYS the 13 HTML admin fields but never edits
    // them — a change needs a server deploy. The eco tab is reconcile() +
    // the econ sources/sinks + NPC demand; the mod tab is the open reports
    // + review-stage UGC + the auto-approval hold; the log tab is the audit
    // trail. Gated mod-only by the dispatcher (like 'telemetry').
    modStateSnapshot() {
        const S = this.s;
        const none = {
            cfg: {},
            reconcile: {},
            ledgerCount: 0,
            econSrc: {}, econSnk: {},
            srcTotal: 0, snkTotal: 0,
            demand: {},
            reports: [],
            review: [],
            modHold: false,
            audit: [],
        };
        if (!S)
            return none;
        // The HTML admin cfg field list (L3983), verbatim keys.
        const cfgFields = ['taxRate', 'interestRate', 'interestCap', 'dayMinutes', 'jailMinutes', 'bailPerMin', 'fineBase', 'petSpeed', 'rentPerDay', 'listingFee', 'ugcFee', 'ugcRefundPct', 'botBudgetPerDay'];
        const cfg = {};
        cfgFields.forEach((k) => { cfg[k] = constants_js_1.CFG[k]; });
        const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
        return {
            cfg,
            reconcile: this.reconcile(),
            ledgerCount: S.ledger.length,
            econSrc: { ...(S.econ.src || {}) },
            econSnk: { ...(S.econ.snk || {}) },
            srcTotal: sum(S.econ.src || {}),
            snkTotal: sum(S.econ.snk || {}),
            demand: { ...(S.demand || {}) },
            reports: S.reports.filter((r) => r.status === 'open').map((r) => ({ id: r.id, name: r.name, kind: r.kind, reason: r.reason })),
            review: S.subs.filter((s) => s.state === 'review').map((s) => ({ id: s.id, name: s.name, grid: s.grid })),
            modHold: this.modHold,
            audit: S.audit.map((a) => ({ ...a })),
        };
    }
    // ── Direct Trade (HTML SRV.botValue L1363, SRV.tradeCommit L1364) ───────
    // Two-party atomic trade. 5% tax on the cash the player sends. The bot's
    // cash comes from the MARKET budget (S.mkBudget, 300k/day) — a direct
    // trade is a player↔bot sale on the market. No hot items. 60 game-min
    // cooldown per bot. Fairness: give >= 90% of get (bot value at 0.8× ref).
    botValue(o) {
        // P8: unknown item ids contribute 0 (a tampered client used to make
        // botValue throw TypeError on an unknown key; the dispatcher also
        // rejects unknown ids before they reach here — defense in depth).
        return (o.cash || 0) + Object.keys(o.items || {}).reduce((s, k) => s + (items_js_1.ITEMS[k] ? items_js_1.ITEMS[k].p * .8 * (o.items || {})[k] : 0), 0);
    }
    /** P8: the server-side daily trade inventory for one bot.
     *
     * Returns the LIVE object for this bot+day (generated deterministically
     * by tradeInvFor, see world.ts). The dispatcher passes this object —
     * never a client-supplied inv — to tradeCommit, so tradeCommit's
     * mutations deplete the stock within the day, exactly like the HTML
     * (L3846). Runtime-only: not part of the save (the HTML's bot.inv is
     * not saved either; it regenerates when the day changes). */
    tradeInv(botId) {
        const key = botId + '@' + this.day();
        let inv = this.tradeTaken.get(key);
        if (!inv) {
            for (const k of [...this.tradeTaken.keys()])
                if (k !== key)
                    this.tradeTaken.delete(k);
            inv = (0, world_js_1.tradeInvFor)(botId, this.day());
            this.tradeTaken.set(key, inv);
        }
        return inv;
    }
    tradeCommit(bot, mine, theirs) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const pb = this.paroleEarningBlock();
        if (pb)
            return pb;
        if (this.grudgeOf(bot.id))
            return (0, exports.no)(this.grudgeRefusal(bot.id));
        const out = mine.cash || 0, tax = this.taxOf(out);
        if (S.cash < out + tax)
            return (0, exports.no)('Không đủ tiền mặt (cần ' + (0, constants_js_1.fm)(out + tax) + ' gồm thuế).');
        // Anti-clone (2026-12-03): a trade is a TRANSFER — only free (earned)
        // cash may leave, never the locked starter money. A bot trade would
        // otherwise launder locked cash into free trade_in cash + items
        // (the bot pays from mkBudget). Same for items: bound units refused.
        if (this.freeCash() < out + tax)
            return (0, exports.no)('Tiền khởi nghiệp đang bị khóa — chỉ giao dịch được bằng tiền tự kiếm (chuyển được ' + (0, constants_js_1.fm)(this.freeCash()) + ', đang khóa ' + (0, constants_js_1.fm)(this.lockedCash()) + ').');
        for (const k in mine.items || {})
            if (this.unboundOf(k) < (mine.items || {})[k])
                return (0, exports.no)(this.has(k, (mine.items || {})[k]) ? items_js_1.ITEMS[k].n + ' đang bị khóa — đồ mua bằng tiền khóa không giao dịch được.' : 'Bạn không đủ ' + items_js_1.ITEMS[k].n + '.');
        for (const k in mine.items || {})
            if (items_js_1.ITEMS[k] && items_js_1.ITEMS[k].hot)
                return (0, exports.no)('Không giao dịch đồ "nóng" — chỉ bán ở chợ đen (Cậu Ba).');
        const give = this.botValue(mine), get = this.botValue(theirs);
        if (!give && !get)
            return (0, exports.no)('Hai bên chưa đặt gì vào giao dịch.');
        if (give < get * .9)
            return (0, exports.no)(bot.name + ' từ chối: "Chưa công bằng, thêm chút nữa đi bạn."');
        for (const k in theirs.items || {})
            if ((bot.inv[k] || 0) < (theirs.items || {})[k])
                return (0, exports.no)(bot.name + ' không còn đủ ' + items_js_1.ITEMS[k].n + ' để đổi.');
        if ((theirs.cash || 0) > S.mkBudget)
            return (0, exports.no)(bot.name + ' không đủ ngân sách sàn hôm nay (ngân sách sàn còn ' + (0, constants_js_1.fm)(S.mkBudget) + ').');
        S.tradeCd = S.tradeCd || {};
        const cdUntil = S.tradeCd[bot.id] || 0;
        if (S.clock < cdUntil)
            return (0, exports.no)('Vừa giao dịch với ' + bot.name + ' xong, thử lại sau ' + Math.ceil(cdUntil - S.clock) + ' phút game.');
        const key = (0, constants_js_1.uid)('tr');
        if (out > 0) {
            // Anti-clone: fromFree — this is a transfer of free cash; the
            // post() type check (trade_out) already skips the locked burn, but
            // the flag makes the intent explicit at the call site.
            const r = this.post({ from: 'cash', to: 'sys', gross: out + tax, type: 'trade_out', ref: bot.id, idem: key + ':o', fromFree: true });
            if (!r.ok)
                return r;
            if (tax)
                S.econ.snk.tax = (S.econ.snk.tax || 0) + tax;
        }
        if (theirs.cash) {
            this.earn(theirs.cash, 'trade_in', bot.id, key + ':i');
            S.mkBudget -= theirs.cash;
        }
        for (const k in mine.items || {})
            this.takeItem(k, (mine.items || {})[k], 'unbound');
        for (const k in theirs.items || {})
            this.addItem(k, (theirs.items || {})[k]);
        for (const k in theirs.items || {}) {
            bot.inv[k] -= (theirs.items || {})[k];
            if (bot.inv[k] <= 0)
                delete bot.inv[k];
        }
        S.tradeCd[bot.id] = S.clock + 60;
        return (0, exports.ok)('Giao dịch thành công với ' + bot.name + '!' + (tax ? ' (thuế ' + (0, constants_js_1.fm)(tax) + ')' : ''));
    }
    // ── Swap Corner (HTML genSwaps L2214, SRV.swaps L2216, swapAccept L2218)
    // 4 offers/day (6 on weekends): bot buys at 0.55–0.70× ref (rounded DOWN
    // to 500 so 0.70× is a hard cap), bot sells at 0.8–1.1× ref, or item swap.
    genSwaps() {
        const S = this.s;
        if (!S)
            return;
        const out = [];
        S.swapDay = this.day();
        const pool = ['rau', 'cachua', 'dua', 'caro', 'cachep', 'banhmi', 'nuocmia', 'f_cay', 'f_ghe', 'go', 'vai', 'hat_rau', 'hat_cachua'];
        const n = 4 + (this.isWeekend() ? 2 : 0);
        for (let i = 0; i < n; i++) {
            const b = (0, constants_js_1.pick)(world_js_1.BOTS), a = (0, constants_js_1.pick)(pool), q = (0, constants_js_1.ri)(1, 4), t = (0, constants_js_1.rnd)();
            let o;
            if (t < .4)
                o = { type: 'buy', item: a, q, price: Math.floor(items_js_1.ITEMS[a].p * (.55 + (0, constants_js_1.rnd)() * .15) * q / 500) * 500 };
            else if (t < .75)
                o = { type: 'sell', item: a, q, price: Math.round(items_js_1.ITEMS[a].p * (.8 + (0, constants_js_1.rnd)() * .3) * q / 500) * 500 };
            else {
                const c = (0, constants_js_1.pick)(pool.filter(x => x !== a));
                o = { type: 'swap', item: a, q, want: c, wq: Math.max(1, Math.round(q * items_js_1.ITEMS[a].p / items_js_1.ITEMS[c].p)) };
            }
            Object.assign(o, { id: (0, constants_js_1.uid)('sw'), bot: b.name, done: false });
            out.push(o);
        }
        S.swaps = out;
    }
    swaps() {
        const S = this.s;
        if (!S)
            return [];
        if (!S.swaps || S.swapDay !== this.day())
            this.genSwaps();
        return S.swaps || [];
    }
    swapAccept(id) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const pb = this.paroleEarningBlock();
        if (pb)
            return pb;
        const o = this.swaps().find(x => x.id === id);
        if (!o || o.done)
            return (0, exports.no)('Tin này đã có người nhận.');
        if (o.type === 'buy') {
            if (!this.has(o.item, o.q))
                return (0, exports.no)('Bạn không đủ ' + items_js_1.ITEMS[o.item].n + '.');
            // Anti-clone (2026-12-03): a bound unit sold to the bot pays its
            // share back into locked (single earn + reclassify, so the ledger
            // keeps one swap_sale entry and the tax math stays identical).
            const taken = this.takeCount(o.item, o.q);
            if (!taken.ok)
                return (0, exports.no)('Bạn không đủ ' + items_js_1.ITEMS[o.item].n + '.');
            const tax = this.taxOf(o.price || 0);
            this.earn(o.price || 0, 'swap_sale', o.id, 'sw:' + o.id, tax);
            if (taken.bound > 0)
                this.lockAmount(Math.round(((o.price || 0) - tax) * taken.bound / o.q));
            o.done = true;
            this.event('swap', 'ok');
            return (0, exports.ok)('Bán cho ' + o.bot + ' được ' + (0, constants_js_1.fm)((o.price || 0) - tax) + ' (thuế ' + (0, constants_js_1.fm)(tax) + ').');
        }
        if (o.type === 'sell') {
            // Anti-clone (2026-12-03): the locked-funded share of this
            // purchase becomes bound units (same round() rule as buy()).
            const lockedBefore = S.locked || 0;
            const r = this.spend(o.price || 0, 'swap_buy', o.id, 'sw:' + o.id);
            if (!r.ok)
                return r;
            const lockedBurned = Math.max(0, lockedBefore - (S.locked || 0));
            const boundUnits = lockedBurned > 0 ? Math.round(o.q * lockedBurned / (o.price || 1)) : 0;
            this.addItem(o.item, o.q, boundUnits);
            o.done = true;
            this.event('swap', 'ok');
            return (0, exports.ok)('Mua của ' + o.bot + ' ' + o.q + ' × ' + items_js_1.ITEMS[o.item].n + ' với ' + (0, constants_js_1.fm)(o.price || 0) + '.');
        }
        if (!this.has(o.want || '', o.wq || 0))
            return (0, exports.no)('Bạn cần ' + (o.wq || 0) + ' × ' + items_js_1.ITEMS[o.want || ''].n + ' để đổi.');
        // Anti-clone (2026-12-03): an item swap inherits bound — if ANY
        // given unit was bound, ALL received units are bound.
        const given = this.takeCount(o.want || '', o.wq || 0);
        if (!given.ok)
            return (0, exports.no)('Bạn cần ' + (o.wq || 0) + ' × ' + items_js_1.ITEMS[o.want || ''].n + ' để đổi.');
        this.addItem(o.item, o.q, given.bound > 0 ? o.q : 0);
        o.done = true;
        this.event('swap', 'ok');
        return (0, exports.ok)('Đổi xong với ' + o.bot + '!');
    }
    // ── Haggle (HTML SRV.hagStart L2184, hagOffer L2198, hagAccept L2211)
    // 1 successful haggle per item per game day (P1-4 fix); 30s sulk cooldown
    // after 3 failed tries; 3 tries per session. Sell: base = buyPrice at
    // 0.7× marketMul, lim 1.05–1.15 (HAG_SELL_MIN–MAX). Buy: base = freshPrice,
    // lim 0.78–0.92. The 7-day catch buff widens the limit (sell +hs, buy −hs).
    hagStart(mode, id, qty) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (S.stats.mood <= 0)
            return (0, exports.no)(constants_js_1.STAT0_MSG.mood);
        if (S.stats.hygiene <= 0)
            return (0, exports.no)(constants_js_1.STAT0_MSG.hygiene);
        if ((S.flags['hgOk' + mode + id] || 0) === this.day())
            return (0, exports.no)('Hôm nay đã mặc cả thành công món này rồi — quay lại ngày mai.');
        if (this.now() < (S.flags['hg' + mode + id] || 0))
            return (0, exports.no)('Người bán đang dỗi, chờ một lát rồi mặc cả lại.');
        qty = Math.max(1, Math.floor(qty));
        let base, lim;
        if (mode === 'sell') {
            if (!this.has(id, qty))
                return (0, exports.no)('Bạn không đủ hàng.');
            base = this.buyPrice(id, .7 * this.marketMul());
            lim = constants_js_1.HAG_SELL_MIN + (0, constants_js_1.rnd)() * (constants_js_1.HAG_SELL_MAX - constants_js_1.HAG_SELL_MIN);
        }
        else {
            base = this.freshPrice(id);
            lim = constants_js_1.HAG_BUY_MIN + (0, constants_js_1.rnd)() * constants_js_1.HAG_BUY_SPAN;
        }
        const hs = this.buffStrength('haggle');
        if (hs > 0) {
            if (mode === 'sell')
                lim += hs;
            else
                lim = Math.max(.5, lim - hs);
        }
        // Luck (v7): +15% easier — the same limit-widening the catch buff
        // uses (sell +0.15, buy −0.15), so a lucky haggle accepts a 15-point
        // better price. (The brief's "capped at 95%" is a success-chance
        // cap; this haggle has no % roll — the limit is the mechanism, and
        // hagOffer still clamps the offer to [.5, 1.6].)
        if (this.isLucky()) {
            if (mode === 'sell')
                lim += 0.15;
            else
                lim = Math.max(.5, lim - 0.15);
        }
        const sid = (0, constants_js_1.uid)('hg');
        this.hag.set(sid, { mode, id, qty, base, lim, tries: 3, t0: this.now() });
        this.sessionStart('hag', sid);
        return (0, exports.ok)('', { sid, base, tries: 3 });
    }
    hagOffer(sid, m) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const g = this.hag.get(sid);
        if (!g)
            return (0, exports.no)('Phiên mặc cả đã kết thúc.');
        m = (0, constants_js_1.clamp)(m, .5, 1.6);
        const sell = g.mode === 'sell';
        // VH jail 3-choice: parole blocks SELL haggles (earning); BUY haggles
        // are spending and stay allowed.
        if (sell) {
            const pb = this.paroleEarningBlock();
            if (pb)
                return pb;
        }
        const good = sell ? m <= g.lim : m >= g.lim;
        if (good) {
            const amt = Math.max(500, Math.round(g.base * m * g.qty / 500) * 500);
            this.hag.delete(sid);
            this.sessionEnd('hag', sid);
            if (sell) {
                // Anti-clone (2026-12-03): bound units sold pay their share
                // back into locked (same split as sellNPC).
                const taken = this.takeCount(g.id, g.qty);
                if (!taken.ok)
                    return (0, exports.no)('Hàng đã không còn.');
                const boundAmt = Math.round(amt * taken.bound / g.qty);
                const freeAmt = amt - boundAmt;
                if (boundAmt > 0)
                    this.earnLocked(boundAmt, 'npc_buy', g.id);
                if (freeAmt > 0)
                    this.earn(freeAmt, 'npc_buy', g.id);
                this.bump(g.id, -.004 * g.qty);
            }
            else {
                // Anti-clone (2026-12-03): the locked-funded share of this
                // purchase becomes bound units (same round() rule as buy()).
                const lockedBefore = S.locked || 0;
                const r = this.spend(amt, 'shop_buy', 'fresh:' + g.id);
                if (!r.ok)
                    return r;
                const lockedBurned = Math.max(0, lockedBefore - (S.locked || 0));
                const boundUnits = lockedBurned > 0 ? Math.round(g.qty * lockedBurned / amt) : 0;
                this.addItem(g.id, g.qty, boundUnits);
                this.bump(g.id, .004 * g.qty);
            }
            S.flags['hgOk' + g.mode + g.id] = this.day();
            this.event('haggle', 'ok');
            const ref = Math.round(g.base * g.qty / 500) * 500, gain = sell ? amt - ref : ref - amt;
            return (0, exports.ok)('Chốt giá ' + (0, constants_js_1.fm)(amt) + (gain > 0 ? ' — được lợi ' + (0, constants_js_1.fm)(gain) + ' nhờ mặc cả!' : ''), { done: true, amt });
        }
        g.tries--;
        if (g.tries <= 0) {
            this.hag.delete(sid);
            this.sessionEnd('hag', sid);
            S.flags['hg' + g.mode + g.id] = this.now() + 30000;
            return (0, exports.no)(sell ? 'Người mua lắc đầu bỏ đi.' : 'Chị bán hàng quay đi, không bán nữa.');
        }
        const near = Math.abs(m - g.lim) < .1;
        // HTML returns {ok:false,msg,tries} here; the FS Result type carries no
        // extra fields on failure, so the remaining tries ride in the message.
        return (0, exports.no)((near ? 'Gần được rồi, thêm chút nữa!' : 'Chưa được đâu, ' + (sell ? 'cao' : 'thấp') + ' quá!') + ' (còn ' + g.tries + ' lượt)');
    }
    hagAccept(sid) {
        return this.hagOffer(sid, 1);
    }
    // ── Auction & Contest (HTML EVS L2078, RARE L2079, eventDaily L2079,
    // settleLot L2094, eventTick L2102, SRV.bid L2114, contestEnter L2127,
    // judgeContest L2134, scoreDesign L2121)
    lots() {
        return this.evs().lots;
    }
    contest() {
        return this.evs().contest;
    }
    evs() {
        const S = this.s;
        if (!S.ev)
            S.ev = { lots: [], contest: null };
        return S.ev;
    }
    eventDaily() {
        const S = this.s;
        if (!S)
            return;
        const e = this.evs(), d = this.day();
        if (e.contest && !e.contest.judged && e.contest.day < d)
            this.judgeContest(e.contest);
        e.lots = e.lots.filter(l => l.day === d);
        if (!this.isWeekend()) {
            if (e.contest && e.contest.day !== d) {
                e.last = e.contest.result ? e.contest : e.last;
                e.contest = null;
            }
            return;
        }
        if (!e.lots.length) {
            const base = (d - 1) * 1440, won = S.auctionWon || {};
            // P-SINKS: a won lot leaves the pool forever (one-time only); the
            // super-lot is the last Sunday 18h lot only (dow 6 = Sunday).
            const pool = world_js_1.RARE.filter(r => !r.superlot && !won[r.ref]).sort(() => (0, constants_js_1.rnd)() - .5).slice(0, 3);
            const superlot = (this.dow() === 6) ? world_js_1.RARE.find(r => r.superlot && !won[r.ref]) : null;
            [10, 14, 18].forEach((hh, i) => {
                const r = (i === 2 && superlot) ? superlot : pool[i];
                if (!r)
                    return;
                const start = base + hh * 60;
                e.lots.push({
                    id: (0, constants_js_1.uid)('lot'), day: d, kind: r.kind, ref: r.ref, name: r.name, e: r.e, value: r.value, super: !!r.superlot,
                    start, end: start + 60, bid: Math.round(r.value * .4 / 5000) * 5000, bidder: null,
                    limits: [0, 1, 2].map(() => Math.round(r.value * (.6 + (0, constants_js_1.rnd)() * .9) / 5000) * 5000), nextBot: 0, done: false, out: '',
                });
            });
        }
        if (!e.contest || e.contest.day !== d) {
            const themes = ['Phố cổ', 'Hồ Sen mùa hạ', 'Mùa thu Phố Huyện', 'Phở & cà phê phố'];
            const ent = [0, 1, 2, 3, 4].map(i => {
                const b = world_js_1.BOTS[(i * 3 + d) % world_js_1.BOTS.length];
                return { id: 'bot' + i, name: b.name, grid: this.designGrid(d * 7 + i), score: Math.round(45 + (0, constants_js_1.rnd)() * 43) };
            });
            e.contest = { day: d, theme: themes[d % themes.length], entries: ent, mine: null, judged: false, result: null };
        }
    }
    settleLot(l) {
        const S = this.s;
        if (!S)
            return;
        l.done = true;
        if (l.bidder === 'me') {
            // Anti-clone (2026-12-03): a won item lot paid with any locked
            // money is bound (1 unit — same rule as mkBuy). Wardrobe lots
            // have no bound concept (clothes are not transferable).
            const lockedBefore = S.locked || 0;
            const r = this.spend(l.bid, 'auction', l.id, 'auc:' + l.id);
            if (r.ok) {
                const lockedBurned = Math.max(0, lockedBefore - (S.locked || 0));
                if (l.kind === 'item')
                    this.addItem(l.ref, 1, lockedBurned > 0 ? 1 : 0);
                else if (!S.wardrobe.includes(l.ref))
                    S.wardrobe.push(l.ref);
                l.out = 'won';
                S.charXp += 15;
                this.note('🏆 Bạn thắng đấu giá "' + l.name + '" với ' + (0, constants_js_1.fm)(l.bid) + '!', 'win');
            }
            else {
                l.out = 'fail';
                this.note('Bạn không đủ tiền thanh toán "' + l.name + '" — mất quyền sở hữu.', 'warn');
            }
        }
        else
            l.out = l.bidder ? 'bot' : 'unsold';
        // P-SINKS: a won lot leaves the pool; an unsold lot stays for next week.
        if (l.out === 'won' || l.out === 'bot') {
            S.auctionWon = S.auctionWon || {};
            S.auctionWon[l.ref] = 1;
        }
    }
    eventTick() {
        const S = this.s;
        if (!S)
            return;
        const e = this.evs(), d = this.day();
        if (S.lastEvDay !== d) {
            S.lastEvDay = d;
            this.eventDaily();
        }
        const now = this.now();
        e.lots.forEach(l => {
            if (l.done)
                return;
            if (S.clock >= l.end) {
                this.settleLot(l);
                return;
            }
            if (S.clock >= l.start && now >= l.nextBot) {
                l.nextBot = now + (0, constants_js_1.ri)(2500, 7500);
                if (l.bidder && l.bidder !== 'me' && (0, constants_js_1.rnd)() < .7)
                    return;
                const mx = Math.max(...l.limits), nb = l.bidder ? Math.ceil(l.bid * (1.05 + (0, constants_js_1.rnd)() * .08) / 5000) * 5000 : l.bid;
                if (nb <= mx) {
                    const wasMe = l.bidder === 'me', nm = (0, constants_js_1.pick)(world_js_1.BOTS).name;
                    l.bid = nb;
                    l.bidder = nm;
                    if (wasMe)
                        this.note('Bạn bị ' + nm + ' trả giá cao hơn cho "' + l.name + '": ' + (0, constants_js_1.fm)(nb) + '.', 'warn');
                }
            }
        });
        const c = e.contest;
        if (c && !c.judged && c.day === d && this.hour() >= 19)
            this.judgeContest(c);
    }
    /** HTML SRV.bid (L2114): bid on a lot — must be at Z12 during fair hours. */
    bid(lotId, amount) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const l = this.evs().lots.find(x => x.id === lotId);
        if (!l || l.done)
            return (0, exports.no)('Phiên đấu giá đã kết thúc.');
        if (S.clock < l.start)
            return (0, exports.no)('Phiên này chưa bắt đầu.');
        if (!this.eventOpen() || this.myZone() !== 'Z12')
            return (0, exports.no)('Bạn phải có mặt tại Quảng Trường Hồ Sen trong giờ hội chợ.');
        amount = Math.round(amount / 1000) * 1000;
        const min = l.bidder ? Math.ceil(l.bid * 1.05 / 5000) * 5000 : l.bid;
        if (amount < min)
            return (0, exports.no)('Giá tối thiểu lúc này là ' + (0, constants_js_1.fm)(min) + '.');
        if (S.cash + S.bank < amount)
            return (0, exports.no)('Bạn không đủ tiền để trả giá ' + (0, constants_js_1.fm)(amount) + '.');
        l.bid = amount;
        l.bidder = 'me';
        return (0, exports.ok)('Bạn đang dẫn đầu với ' + (0, constants_js_1.fm)(amount) + '. Tiền chỉ bị trừ nếu bạn thắng.');
    }
    /** HTML SRV.contestEnter (L2127): enter an approved own design (10k fee). */
    contestEnter(aid) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (S.stats.mood <= 0)
            return (0, exports.no)(constants_js_1.STAT0_MSG.mood);
        const c = this.evs().contest;
        if (!c || !this.eventOpen())
            return (0, exports.no)('Cuộc thi chỉ nhận bài trong giờ hội chợ cuối tuần.');
        if (this.hour() >= 18.5)
            return (0, exports.no)('Đã hết hạn nhận bài (trước 18:30).');
        if (c.mine)
            return (0, exports.no)('Hôm nay bạn đã dự thi rồi.');
        const a = S.assets.find(x => x.id === aid && x.creator === 'me' && x.status === 'approved');
        if (!a)
            return (0, exports.no)('Chỉ thiết kế do bạn tạo và đã được duyệt mới dự thi được.');
        const r = this.spend(10000, 'contest_fee', aid, 'cf:' + c.day);
        if (!r.ok)
            return r;
        c.mine = { asset: aid, name: a.name, grid: a.grid };
        return (0, exports.ok)('Đã nộp "' + a.name + '". Kết quả công bố lúc 19:00.');
    }
    judgeContest(c) {
        const S = this.s;
        if (!S)
            return;
        c.judged = true;
        const list = c.entries.map(x => ({ name: x.name, grid: x.grid, score: x.score, me: false, rank: 0 }));
        if (c.mine)
            list.push({ name: S.name + ' — ' + c.mine.name, grid: c.mine.grid, score: this.scoreDesign(c.mine.grid) + Math.round((0, constants_js_1.rnd)() * 10), me: true, rank: 0 });
        list.sort((a, b) => b.score - a.score);
        list.forEach((x, i) => { x.rank = i + 1; });
        const prizes = [300000, 150000, 80000];
        const me = list.find(x => x.me);
        let prize = 0;
        if (me && me.rank <= 3) {
            prize = prizes[me.rank - 1];
            this.earn(prize, 'contest_prize', 'day' + c.day, 'cp:' + c.day);
            S.charXp += 25;
            this.note('🏅 Thi thiết kế áo: bạn đứng hạng ' + me.rank + '! Thưởng ' + (0, constants_js_1.fm)(prize), 'win');
        }
        else if (me)
            this.note('Thi thiết kế áo: bạn xếp hạng ' + me.rank + '/' + list.length + '. Cố gắng lần sau nhé!');
        c.result = { list, prize };
        this.evs().last = c;
    }
    /** HTML SRV.scoreDesign (L2121): design score (colours + symmetry + fill). */
    scoreDesign(g) {
        const cells = [...g], filled = cells.filter(c => c !== '.').length, cols = new Set(cells.filter(c => c !== '.')).size;
        let sym = 0, tot = 0;
        for (let y = 0; y < 16; y++)
            for (let x = 0; x < 8; x++) {
                tot++;
                if (g[y * 16 + x] === g[y * 16 + 15 - x])
                    sym++;
            }
        const f = filled / 256, fill = f >= .3 && f <= .65 ? 25 : Math.max(0, 25 - Math.abs(f - .47) * 70);
        return Math.round(Math.min(cols, 6) * 5 + sym / tot * 35 + fill);
    }
    // ── P3: pets + thief + crime actions ───────────────────────────────────────
    // Ported from the HTML (SRV.pet* L2244-2270, SRV.stealPet L1290,
    // burg* L1542-1630, thief* L1649-1800, crime L1279-1350). Where the HTML
    // reads WORLD entities, the FS reads the runtime roster (this.wild /
    // this.mopeds) rebuilt by resetWorld().
    // Rebuild the runtime world population from S (HTML WORLD.build + the
    // petRespawnTick sync). Called at the end of newState() and in
    // deserialize() after migrate(). Consumes NO RNG — the roster is fully
    // determined by the tables + S. NOTE: reads S.petAff[id]?.owned directly
    // (never this.petAff(id)) so a fresh state keeps petAff {} like the HTML.
    resetWorld() {
        const S = this.s;
        this.mopeds = world_js_1.MOPED_DEFS.map((m) => ({ ...m, cdUntil: 0 }));
        this.wild = [];
        // Part B fix B3: staff + owned pets are rebuilt here too.
        this.staff = [];
        this.owned = [];
        this.barkCd = {};
        this.thiefTarget = null;
        this.thiefWaitT = 0;
        this.thiefSpawned = false;
        this.thiefLookCache = null;
        this.thiefSay = '';
        this.thiefSayT = 0;
        // P5: rebuild the world population from a fresh local stream (mirrors
        // the HTML spawnEntities opening with a fresh mulberry(4242) — the
        // shared rule stream is never touched by the spawn).
        this.wrng = (0, constants_js_1.mulberry)(this.worldSeed);
        // Part B fix B3: the staff/pet stream restarts here too (same rule).
        this.petRng = (0, constants_js_1.mulberry)(this.worldSeed + 7919);
        this.bots = world_js_1.BOTS.map((b) => {
            const p = this.wpick(world_js_1.POI_LIST.filter((q) => q.type !== 'house'));
            const wait = this.wrnd() * 3;
            // Phase 5: look drawn AFTER the position/wait draws, so spawn spots
            // and waits are unchanged; the look is stored once and never redrawn.
            // NPC smartness: needs + wallet seeded from the bot id (strHash —
            // NO wrnd() draw, so vendor/police/ped sequences after this are
            // bit-identical to before).
            const seed = (0, constants_js_1.strHash)(b.id);
            return { id: b.id, name: b.name, look: (0, clothes_js_2.randLook)(this.wrng), x: p.tx + 0.5, y: p.ty + 1.5, tx: p.tx + 0.5, ty: p.ty + 1.5, tgtKey: p.key, wait, moving: false, say: '', sayT: 0, speed: 2.2, hunger: 60 + (seed % 21), energy: 70 + (seed % 21), cash: 30000 + (seed % 31) * 1000, goal: null };
        });
        this.vendors = world_js_1.VENDOR_DEFS.map((v) => {
            const o = (0, world_js_1.zoneOrigin)(v.zone);
            const x = (o ? o.x : 0) + 8.5, y = (o ? o.y : 0) + 6.5;
            // Phase 5: fixed look per vendor identity — no RNG draw, so the
            // world stream after this point is unchanged.
            return { name: v.name, shop: v.shop, look: exports.VENDOR_LOOKS[v.shop] || seededLook(v.shop), say: v.say, icon: v.icon, goods: v.goods, cart: v.cart, zone: v.zone, x, y, tx: x, ty: y, wait: this.wrnd() * 3, moving: false, sayT: 0, speed: 1.2 };
        });
        this.police = world_js_1.POLICE_ROUTES.map((wp, i) => ({
            id: 'po' + i, look: (0, clothes_js_2.randLook)(this.wrng, true), x: wp[0].x, y: wp[0].y, wp: wp.map((w) => ({ ...w })), wi: 0, st: 'patrol', speed: 2.0, say: '', sayT: 0,
        }));
        // Phase 7: 46 generic pedestrians (HTML spawnEntities L2610,
        // WORLD.peds). Drawn AFTER bots/vendors/police, so their world-stream
        // draws — and therefore their looks/positions — are bit-identical to
        // before this phase. Spawn mirrors HTML randWalkTile(sc, rg()*MW,
        // rg()*MH, MW): up to 30 tries at a uniform random tile across the
        // 80x48 city, accepted iff walkableTile (in bounds, not a building
        // rect, not water — the FS walkability approximation; the HTML also
        // excludes farm (F) and dirt (D) ground, which the FS has no grid
        // for — see the Phase 7 fix log). A tile inside the MP1 spawn
        // keep-clear circle is rejected so no ped sits on a fresh player's
        // spawn point. Fallback (all 30 tries failed): linear scan from a
        // random offset for the first walkable tile, so the roster is always
        // exactly 46. wait starts at wrnd()*3 (HTML mkEnt default);
        // speed 1.1+wrnd()*0.7 (HTML 1.1+rg()*.7).
        this.peds = [];
        for (let i = 0; i < exports.PED_COUNT; i++) {
            let placed = null;
            for (let t = 0; t < 30 && !placed; t++) {
                const tx = Math.floor(this.wrnd() * world_js_1.MW), ty = Math.floor(this.wrnd() * world_js_1.MH);
                if (!(0, world_js_1.walkableTile)(tx + 0.5, ty + 0.5))
                    continue;
                if ((0, world_js_1.nearSpawnKeepClear)(tx + 0.5, ty + 0.5))
                    continue;
                placed = { x: tx + 0.5, y: ty + 0.5 };
            }
            if (!placed) {
                const start = Math.floor(this.wrnd() * (world_js_1.MW * world_js_1.MH));
                for (let k = 0; k < world_js_1.MW * world_js_1.MH && !placed; k++) {
                    const idx = (start + k) % (world_js_1.MW * world_js_1.MH);
                    const tx = idx % world_js_1.MW, ty = Math.floor(idx / world_js_1.MW);
                    if (!(0, world_js_1.walkableTile)(tx + 0.5, ty + 0.5))
                        continue;
                    if ((0, world_js_1.nearSpawnKeepClear)(tx + 0.5, ty + 0.5))
                        continue;
                    placed = { x: tx + 0.5, y: ty + 0.5 };
                }
            }
            if (!placed)
                continue; // unreachable in practice (map is mostly walkable)
            // Phase 5 plumbing: look drawn from the world stream, stored once.
            this.peds.push({ id: 'p' + i, look: (0, clothes_js_2.randLook)(this.wrng), x: placed.x, y: placed.y, tx: placed.x, ty: placed.y, homeX: placed.x, homeY: placed.y, wait: this.wrnd() * 3, moving: false, say: '', sayT: 0, speed: 1.1 + this.wrnd() * 0.7 });
        }
        // Phase 12: 40 moving traffic vehicles (HTML WORLD.traffic,
        // spawnEntities user file L2623-2624 — the FS copy's
        // virtual-hanoi.html is an older 18-vehicle draft; the user file
        // and the brief both say 40). Drawn AFTER the peds, so every
        // earlier world-stream draw is unchanged. Spawn rule verbatim:
        // random axis; lane on a zone-boundary road (axis 'x' → a y row at
        // ri(0,ZH-1)*ZS_Y + ri(0,1), axis 'y' → an x column at
        // ri(0,ZW-1)*ZS_X + ri(0,1)); dir −1 when the lane sits exactly on
        // the zone boundary, else +1 (right-hand traffic); p uniform in
        // [2, MW-5 / MH-5); speed 2.4–4.8; moto 70% / car 30%; colour cycles
        // the 7-colour palette. Lanes are road rows/columns by construction
        // (zone boundaries), so no walkability check is needed — the HTML
        // does none either.
        this.traffic = [];
        // Part B fix B12 (D1): HTML WORLD.tcount starts at 16 (user file
        // L2554) and ramps from there in trafficTick.
        this.tcount = 16;
        this.trafficTt = 0;
        for (let i = 0; i < exports.TRAFFIC_COUNT; i++) {
            const axis = this.wrnd() < 0.5 ? 'x' : 'y';
            const lane = axis === 'x' ? this.wri(0, world_js_1.ZH - 1) * world_js_1.ZS_Y + this.wri(0, 1) : this.wri(0, world_js_1.ZW - 1) * world_js_1.ZS_X + this.wri(0, 1);
            const lo = axis === 'x' ? lane % world_js_1.ZS_Y === 0 : lane % world_js_1.ZS_X === 0;
            // v9.3 (2026-12-07, user order "ko có xe được đi ngang chùa"):
            // the temple (Z25+Z35) has NO through-road, so a horizontal lane
            // that crosses it (y 24,25,36,37 — the old middle road) ends at
            // the temple's west edge (x=80): its cars drive only west of the
            // temple. v9.6: they do NOT wrap there — an eastbound car that
            // reaches x=79 TURNS onto the north–south road (x=80/81) and
            // drives up/down instead of teleporting away (trafficTick); a
            // westbound car U-turns at the map's west edge. The vertical
            // lanes x=80,81 are NOT restricted — they run north–south along
            // the temple's west edge, the road cars from the police station
            // (Z24) turn onto to go up/down. The RNG draws are unchanged
            // (same 6 per vehicle: axis, lane×2, p, speed, kind) — only the
            // p span is rescaled for temple lanes, so the world stream stays
            // bit-identical for everything else.
            const crossesTemple = (0, world_js_1.trafficLaneCrossesTemple)(axis, lane);
            const lim = axis === 'x' ? (crossesTemple ? world_js_1.TEMPLE_WEST_EDGE_X - 1 : world_js_1.MW - 2) : world_js_1.MH - 2;
            const pSpan = axis === 'x' ? (crossesTemple ? world_js_1.TEMPLE_WEST_EDGE_X - 1 - 2 : world_js_1.MW - 5) : world_js_1.MH - 5;
            this.traffic.push({
                id: 'v' + i, axis, lane, dir: lo ? -1 : 1,
                p: 2 + this.wrnd() * pSpan, lim,
                speed: 2.4 + this.wrnd() * 2.4,
                kind: this.wrnd() < 0.7 ? 'moto' : 'car',
                col: exports.TRAFFIC_COLORS[i % exports.TRAFFIC_COLORS.length],
            });
        }
        // Part B fix B3 (G-5.1): shop staff (HTML WORLD.spawnEntities
        // L2603-2606, verbatim rule). One attendant per STAFF_TYPES POI,
        // standing beside the door: (tx+1, ty), falling back to (tx-1, ty)
        // when the first side is not walkable; skipped when neither side
        // is. The name is POIDEF[type].who; the look is drawn once from the
        // pet stream (the HTML draws randLook(rg) per staff); fl is the
        // spawn coin-flip (HTML fl: rg()<.5). Drawn AFTER traffic, so every
        // earlier world-stream draw is unchanged — staff draw from the pet
        // stream anyway. The 4 named NPCs are NOT spawned here: in the
        // HTML their POIs' staff entries ARE the NPCs (spawnEntities
        // L2606-2612 re-tags them), and the FS already renders them via
        // npcPositions() — spawning both would double them. Count: 39
        // STAFF_TYPES POIs − 3 NPC POIs (depot/farmer/rod) − gym/black
        // (both door-side tiles fail walkableTile — they sit on the
        // bottom map row, where the FS walkability margin is one tile
        // stricter than the HTML's edge blk; the HTML would place them
        // unless a per-load random scatter prop blocks the tile) = 34.
        // KNOWN LIMIT: the HTML also skips a side when a scene prop sits
        // on it (sc.objs check) — the sim has no scene-objs grid, so a
        // staff member can rarely stand on a prop tile. Visual only.
        const npcPoiKeys = new Set(Object.values(world_js_1.NPC_POI));
        for (const p of world_js_1.POI_LIST) {
            if (!world_js_1.STAFF_TYPES.has(p.type))
                continue;
            if (npcPoiKeys.has(p.key))
                continue;
            let x = p.tx + 1;
            const y = p.ty;
            if (!(0, world_js_1.walkableTile)(x + 0.5, y + 0.5))
                x = p.tx - 1;
            if (!(0, world_js_1.walkableTile)(x + 0.5, y + 0.5))
                continue;
            this.staff.push({
                id: 'staff:' + p.key, name: world_js_1.POIDEF[p.type].who, poi: p.key,
                look: (0, clothes_js_2.randLook)(this.petRng), x: x + 0.5, y: y + 0.5, fl: this.petRng() < 0.5,
            });
        }
        // NOTE: chatT is NOT reset here — the HTML CHAT.t is module-level and
        // survives a save load; only a fresh Sim starts it at 6.
        if (!S)
            return;
        const pending = new Set((S.petRespawn || []).map((r) => r.petId));
        const carriedName = S.carry && S.carry.type === 'pet' ? S.carry.name : null;
        const stolenId = S.thief && S.thief.stolenPet ? S.thief.stolenPet.id : null;
        const add = (id, name, species, zoneId, col, wr) => {
            if (S.petAff[id] && S.petAff[id].owned)
                return;
            if (pending.has(id))
                return;
            if (stolenId && id === stolenId)
                return;
            if (carriedName && name === carriedName)
                return;
            const o = (0, world_js_1.zoneOrigin)(zoneId || 'Z32');
            const hx = (o ? o.x : 0) + 8.5, hy = (o ? o.y : 0) + 6.5;
            // Part B fix B3 (G-5.2): the live position starts at a random
            // walkable tile near the home-zone centre (HTML randWalkTile,
            // spawnEntities L2617, radius 5) with mkEnt's wait (rnd()*3).
            const spawn = this.pickPetSpot(hx, hy, 5, hx, hy);
            this.wild.push({
                id, name, species, zoneId, col, wr, homeX: hx, homeY: hy,
                x: spawn.x, y: spawn.y, tx: spawn.x, ty: spawn.y, wait: this.prnd() * 3, moving: false,
            });
        };
        world_js_1.PET_ORIGINALS.forEach((p) => add(p.id, p.name, p.species, p.zoneId, p.col, p.wr));
        (S.petExtra || []).forEach((r) => add(r.id, r.name, r.species, r.zoneId, r.col, r.zoneId === 'Z32' ? 5.5 : 4));
        // Part B fix B3 (owned-pet follow): adopted pets are rebuilt from
        // S.petAff (the HTML rebuilds WORLD.pets from the save on load and
        // the update loop teleports follow-mode pets beside the player /
        // home-mode pets to the room door on their first tick — placed /
        // atHome start false here for exactly that).
        for (const id in S.petAff) {
            const a = S.petAff[id];
            if (!a.owned)
                continue;
            const d = this.petDef(id);
            if (!d)
                continue;
            this.owned.push({
                id, name: d.name, species: d.species, col: d.col,
                x: this.live.x + 1, y: this.live.y, tx: this.live.x + 1, ty: this.live.y,
                wait: 0, moving: false, placed: false, atHome: false, rep: 0,
            });
        }
    }
    /** HTML WORLD.zoneAt (L2638): the zone id containing tile (x, y). */
    zoneAt(x, y) {
        return (0, world_js_1.zoneAt)(x, y);
    }
    /**
     * The player's CURRENT zone id, honouring indoor scenes. zoneAt(x, y)
     * is a pure world lookup — it cannot tell that hall/room coordinates
     * are not city tiles. Use this (not zoneAt(live.x, live.y)) whenever
     * the question is "where is the player". Returns 'room', 'hall', or a
     * city zone id (Z00..Z35).
     */
    myZone() {
        if (this.live.scene === 'room')
            return 'room';
        if (this.live.scene === 'hall')
            return 'hall';
        return (0, world_js_1.zoneAt)(this.live.x, this.live.y);
    }
    /** HTML petName (L1490): the pet's name from the world, else 'thú cưng'. */
    petName(id) {
        const d = this.petDef(id);
        return d ? d.name : 'thú cưng';
    }
    /** Name/species/home-zone/colour lookup for a pet id (wild roster → petExtra → originals). */
    petDef(id) {
        const w = this.wild.find((p) => p.id === id);
        if (w)
            return { name: w.name, species: w.species, zoneId: w.zoneId, col: w.col };
        const rec = this.s?.petExtra.find((r) => r.id === id);
        if (rec)
            return { name: rec.name, species: rec.species, zoneId: rec.zoneId, col: rec.col || '#d9a35b' };
        const orig = world_js_1.PET_ORIGINALS.find((p) => p.id === id);
        if (orig)
            return { name: orig.name, species: orig.species, zoneId: orig.zoneId, col: orig.col };
        return null;
    }
    /** HTML SRV.petAffTitle (L2245). */
    petAffTitle(v) {
        return v >= 80 ? 'Thân như chủ ❤️' : v >= 50 ? 'Thân thiết' : v >= 20 ? 'Quen mặt' : 'Còn lạ';
    }
    // HTML SRV.petGain (L2246): petting grants affection, capped at +20/pet/day
    // and at 100 total. The 30s petting cooldown lives in the UI (UI.pet) —
    // the sim only enforces the daily cap, exactly like the HTML.
    petGain(id, n) {
        const S = this.s;
        if (!S)
            return 0;
        const a = this.petAff(id), d = this.day();
        if (a.day !== d) {
            a.day = d;
            a.gained = 0;
        }
        if ((a.gained || 0) >= 20)
            return 0;
        const g = Math.min(n, 20 - (a.gained || 0), 100 - a.v);
        if (g <= 0)
            return 0;
        a.v += g;
        a.gained = (a.gained || 0) + g;
        this.changed();
        return g;
    }
    /** HTML SRV.petCheapestFish (L2247): the cheapest fish in the bag, or null. */
    petCheapestFish() {
        const S = this.s;
        if (!S)
            return null;
        let best = null;
        jobs_js_1.FISHES.forEach((f) => {
            const n = S.inv[f.id] || 0;
            if (n > 0 && (!best || items_js_1.ITEMS[f.id].p < items_js_1.ITEMS[best].p))
                best = f.id;
        });
        return best;
    }
    /** HTML SRV.petFeed (L2248): feed the cheapest fish — +5 affection, and
     *  +30 hunger for an adopted pet. */
    petFeed(id) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const f = this.petCheapestFish();
        if (!f)
            return (0, exports.no)('Bạn không có cá. Đi câu cá rồi quay lại nhé.');
        if (!this.takeItem(f))
            return (0, exports.no)('Bạn không có cá.');
        const a = this.petAff(id);
        a.v = Math.min(100, a.v + 5);
        let h = '';
        if (a.owned) {
            a.hunger = Math.min(100, (a.hunger == null ? 100 : a.hunger) + 30);
            h = ' · Đói ' + Math.round(a.hunger) + '/100';
        }
        this.changed();
        return (0, exports.ok)('Nó ăn ngon lành 1 con ' + items_js_1.ITEMS[f].n + '! +5 yêu thích (' + a.v + '/100)' + h + '.');
    }
    /** HTML SRV.petCollar (L2252): collar 200k from Chú Sáu, max 1 per pet. */
    petCollar(id) {
        const a = this.petAff(id);
        if (!a.owned)
            return (0, exports.no)('Bạn chưa nhận nuôi nó.');
        if (a.collar)
            return (0, exports.no)('Nó đã đeo vòng cổ rồi.');
        if (!this.takeItem('vongco'))
            return (0, exports.no)('Bạn không có vòng cổ trong túi (mua ở Chú Sáu).');
        a.collar = 1;
        return (0, exports.ok)('Đã đeo vòng cổ cho ' + this.petName(id) + ' 🎀.');
    }
    /** HTML SRV.petToy (L2253): toy 300k, +5 affection/day (see sinksDay). */
    petToy(id) {
        const a = this.petAff(id);
        if (!a.owned)
            return (0, exports.no)('Bạn chưa nhận nuôi nó.');
        if (a.toy)
            return (0, exports.no)('Nó đã có đồ chơi rồi.');
        if (!this.takeItem('dochoi'))
            return (0, exports.no)('Bạn không có đồ chơi trong túi (mua ở Chú Sáu).');
        a.toy = 1;
        return (0, exports.ok)('Đã cho ' + this.petName(id) + ' đồ chơi 🎾 (+5 yêu thích mỗi ngày).');
    }
    /** HTML SRV.petHouse (L2254): pet house 1M, halves home affection decay. */
    petHouse(id) {
        const a = this.petAff(id);
        if (!a.owned)
            return (0, exports.no)('Bạn chưa nhận nuôi nó.');
        if (a.house)
            return (0, exports.no)('Nó đã có nhà thú rồi.');
        if (!this.takeItem('nhathu'))
            return (0, exports.no)('Bạn không có nhà thú trong túi (mua ở Chú Sáu).');
        a.house = 1;
        return (0, exports.ok)('Đã đặt nhà thú cho ' + this.petName(id) + ' 🏠 (ở nhà đỡ giảm yêu thích).');
    }
    // Part B fix B9 (G-4.13): HTML UI.interact k==='pet' "Vuốt ve" (L3468).
    // Petting grants +2 affection (wild, or owned + follow) or +4 (owned,
    // at home) — the +20/pet/day cap lives in petGain — and +6 mood
    // (wild) or +8 (owned). The 30s per-pet cooldown lives in the UI
    // (HTML e.cd=30); the sim only enforces the daily cap, exactly like
    // the HTML. The message mirrors the HTML toast verbatim.
    petPet(id) {
        const a = this.petAff(id);
        const own = !!a.owned;
        const g = this.petGain(id, own && (a.mode || 'follow') === 'home' ? 4 : 2);
        this.addStat('mood', own ? 8 : 6);
        this.changed();
        return (0, exports.ok)('Bạn thấy vui hơn hẳn! +' + (own ? 8 : 6) + ' tinh thần' + (g > 0 ? ' · +' + g + ' yêu thích (' + a.v + '/100)' : ' · yêu thích không tăng thêm'));
    }
    /** Part B fix B9 (G-4.13): the tap-pet panel's data (HTML UI.interact
     *  k==='pet' L3464) — name/species from the world roster, affection /
     *  owned / mode / hunger / collar / toy / house from the caller's
     *  petAff. Mirrors Sim.botCardSnapshot's shape (data or ok:false). */
    petCardSnapshot(id) {
        const S = this.s;
        if (!S)
            return { ok: false, msg: 'State not initialized' };
        const d = this.petDef(id);
        if (!d)
            return { ok: false, msg: 'Không tìm thấy thú cưng.' };
        const a = this.petAff(id);
        return {
            id, name: d.name, species: d.species, owned: !!a.owned,
            aff: a.v, affTitle: this.petAffTitle(a.v),
            mode: a.owned ? (a.mode || 'follow') : null,
            hunger: a.owned ? Math.round(a.hunger == null ? 100 : a.hunger) : 100,
            collar: !!a.collar, toy: !!a.toy, house: !!a.house,
        };
    }
    // HTML SRV.adoptPet (L2256): adoption at 80/100 affection, max 1 dog + 1
    // cat. The adopted pet leaves the wild roster and a replacement spawns
    // at the old zone after exactly 600 real play-seconds (petRespawnTick).
    adoptPet(id, mode) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const a = this.petAff(id);
        const e = this.wild.find((p) => p.id === id);
        if (a.owned)
            return (0, exports.no)('Đây đã là thú cưng của bạn rồi.');
        if (a.v < 80)
            return (0, exports.no)('Nó chưa đủ thân với bạn (' + a.v + '/100, cần 80). Vuốt ve và cho ăn thêm nhé.');
        if (!e)
            return (0, exports.no)('Không tìm thấy thú cưng.');
        const sp = e.species;
        let n = 0;
        for (const k in S.petAff) {
            const o = S.petAff[k];
            if (!o.owned)
                continue;
            const s2 = o.species || (this.petDef(k) || {}).species;
            if (s2 === sp)
                n++;
        }
        if (n >= 1)
            return (0, exports.no)('Bạn đã nuôi 1 ' + (sp === 'dog' ? 'chú chó' : 'con mèo') + ' rồi (tối đa 1 chó + 1 mèo).');
        mode = mode === 'home' ? 'home' : 'follow';
        a.owned = true;
        a.mode = mode;
        a.species = sp;
        a.homeZone = e.zoneId;
        a.hunger = 100;
        a.findT = 0;
        this.wild = this.wild.filter((p) => p.id !== id);
        // Part B fix B3: the adopted pet joins the owned roster at once
        // (placed/atHome false — petsTick teleports it beside the player /
        // to the room door on its first tick, HTML L2722/L2734).
        this.owned.push({
            id, name: e.name, species: sp, col: e.col,
            x: this.live.x + 1, y: this.live.y, tx: this.live.x + 1, ty: this.live.y,
            wait: 0, moving: false, placed: false, atHome: false, rep: 0,
        });
        if (!S.petRespawn)
            S.petRespawn = [];
        S.petRespawn.push({ petId: id, zoneId: e.zoneId, species: sp, duePlaySec: (S.playSec || 0) + 600 });
        this.changed();
        return (0, exports.ok)('Bạn đã nhận nuôi ' + e.name + '! ' + (mode === 'home' ? 'Nó sẽ ở nhà chờ bạn. Nhớ về vuốt ve và cho ăn thường xuyên nhé!' : 'Nó sẽ đi theo bạn từ giờ. Nhớ cho nó ăn thường xuyên nhé!'));
    }
    /** HTML SRV.setPetMode (L2270): switch an adopted pet follow ↔ home. */
    setPetMode(id, mode) {
        const a = this.petAff(id);
        if (!a.owned)
            return (0, exports.no)('Bạn chưa nhận nuôi nó.');
        mode = mode === 'home' ? 'home' : 'follow';
        if ((a.mode || 'follow') === mode)
            return (0, exports.no)('Nó đã ' + (mode === 'home' ? 'ở nhà' : 'đi theo bạn') + ' rồi.');
        a.mode = mode;
        this.changed();
        return (0, exports.ok)(mode === 'home' ? 'Nó sẽ ở nhà chờ bạn. Nhớ về vuốt ve và cho ăn thường xuyên nhé!' : 'Nó sẽ đi theo bạn từ giờ.');
    }
    // HTML SRV.stealPet (L1290): carry a wild pet to the fence. Success 72% —
    // the pet leaves the wild roster, respawns after 600 play-seconds, wanted
    // +2, +8 kheotay XP, affection −10 (success) / −5 (fail), wanted +1 on
    // fail. Stealing your own pet is refused; a vanished pet (already stolen
    // / respawned as another) cannot be stolen again by its old name.
    stealPet(petName) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (S.jail)
            return (0, exports.no)('Bạn đang ở trong tù.');
        const pb = this.paroleEarningBlock();
        if (pb)
            return pb;
        if (S.carry)
            return (0, exports.no)('Bạn đang mang thứ khác.');
        if (!this.canCrimeHere())
            return (0, exports.no)('Khu vực an toàn.');
        const pe = this.wild.find((p) => p.name === petName);
        if (pe && this.petAff(pe.id).owned)
            return (0, exports.no)('Đây là thú cưng của bạn rồi.');
        if (!pe)
            return (0, exports.no)('Không thấy con thú này ở đây nữa.');
        if (!this.crimeOk('pet', 20000))
            return (0, exports.no)('Chờ một lúc rồi thử lại.');
        const lose = (v) => { if (pe) {
            const a = this.petAff(pe.id);
            a.v = Math.max(0, a.v - v);
        } };
        if ((0, constants_js_1.rnd)() < 0.72) {
            this.wild = this.wild.filter((p) => p.id !== pe.id);
            if (!S.petRespawn)
                S.petRespawn = [];
            S.petRespawn.push({ petId: pe.id, zoneId: pe.zoneId, species: pe.species, duePlaySec: (S.playSec || 0) + 600 });
            const nm = pe.name;
            S.carry = { type: 'pet', name: nm, value: (0, constants_js_1.ri)(80, 120) * 1000 };
            this.addWanted(2, 'trộm thú cưng');
            this.grantXp('kheotay', 8);
            lose(10);
            return (0, exports.ok)('Bạn ẵm ' + nm + ' đi! Đưa tới Cậu Ba ở Khu Trọ Sinh Viên. Di chuyển chậm lại.');
        }
        this.addWanted(1, 'trộm thú cưng bị phát hiện');
        lose(5);
        return (0, exports.no)('Nó vùng vẫy chạy mất!');
    }
    // ── Burglary (HTML L1542-1630) ─────────────────────────────────────────────
    /** HTML SRV.homeDoor (L1542): the home door tile, or null. */
    homeDoor() {
        const p = (0, world_js_1.poiPos)('home');
        return p ? { x: p.x, y: p.y + 1 } : null;
    }
    /** HTML SRV.isAwayFromHome (L1543): in the city, >10 tiles from the door. */
    isAwayFromHome() {
        const S = this.s;
        if (!S || this.live.scene !== 'city')
            return false;
        const d = this.homeDoor();
        if (!d)
            return false;
        return Math.hypot(this.live.x - d.x, this.live.y - d.y) > 10;
    }
    /** HTML SRV.isBackHome (L1548): in the room, or in the city ≤10 tiles away. */
    isBackHome() {
        const S = this.s;
        if (!S)
            return false;
        if (this.live.scene === 'room')
            return true;
        if (this.live.scene !== 'city')
            return false;
        const d = this.homeDoor();
        if (!d)
            return false;
        return Math.hypot(this.live.x - d.x, this.live.y - d.y) <= 10;
    }
    /** HTML SRV.burgGuardPets (L1555): adopted pets staying at home. */
    burgGuardPets() {
        const S = this.s;
        const out = [];
        if (!S)
            return out;
        for (const id in S.petAff) {
            const a = S.petAff[id];
            if (a.owned && (a.mode || 'follow') === 'home')
                out.push({ id, a });
        }
        return out;
    }
    /** HTML SRV.burgHoldFor (L1560): 5s at 0 affection → 10s at 100. */
    burgHoldFor(a) {
        return 5 + (a.v || 0) / 100 * 5;
    }
    // HTML burgStart (L1561): a burglary begins — 25–35 real seconds, loss
    // capped at 8% of cash on hand (bank untouched). Guard pets hold the
    // thief (5–10s each, max 15s total) and raise the alarm at once. If the
    // thief bot is wandering, it appears in the house as the burglar.
    burgStart() {
        const S = this.s;
        if (!S)
            return;
        const b = S.burg;
        const guards = this.burgGuardPets();
        let hold = 0;
        if (guards.length)
            hold = Math.min(15, guards.reduce((s, g) => s + this.burgHoldFor(g.a), 0));
        b.active = true;
        b.startPlaySec = S.playSec || 0;
        b.holdSec = hold;
        b.totalSec = 25 + (0, constants_js_1.rnd)() * 10;
        b.cap = Math.round(S.cash * 0.08);
        b.guarded = guards.length > 0;
        if (S.thief && S.thief.mode === 'wander') {
            const d = this.homeDoor();
            if (d) {
                S.thief.active = true;
                S.thief.mode = 'burglar';
                S.thief.crime = 'house';
                S.thief.x = d.x;
                S.thief.y = d.y;
                S.thief._tele = true;
            }
        }
        if (guards.length) {
            const who = guards.map((g) => {
                const nm = this.petName(g.id);
                const sp = g.a.species || (this.petDef(g.id) || {}).species;
                return sp === 'dog' ? '🐕 ' + nm + ' sủa vang' : '🐈 ' + nm + ' cào cấu, kêu meo meo';
            }).join(' · ');
            this.note(who + ' — CÓ TRỘM TRONG NHÀ BẠN! Về nhà ngay (còn ~' + Math.round(b.holdSec + b.totalSec) + ' giây)!', 'warn');
        }
        this.changed();
    }
    // HTML burgLoss (L1580): linear loss over the theft time, capped at 8%.
    burgLoss() {
        const S = this.s;
        if (!S)
            return 0;
        const b = S.burg;
        if (!b.active)
            return 0;
        const el = (S.playSec || 0) - b.startPlaySec;
        const se = Math.max(0, el - b.holdSec);
        return Math.min(b.cap, Math.round(b.cap * se / b.totalSec));
    }
    // HTML burgInterrupt (L1588): the player returns in time — the thief
    // flees with only the loss accrued so far; 24 game-hour cooldown.
    burgInterrupt() {
        const S = this.s;
        if (!S)
            return;
        const b = S.burg;
        const loss = Math.min(this.burgLoss(), S.cash);
        b.active = false;
        b.cdUntil = (S.playSec || 0) + 24 * 60;
        if (loss > 0) {
            this.post({ from: 'cash', to: 'sys', gross: loss, type: 'burglary', ref: 'interrupt' });
            this.note('Bạn về kịp! Đuổi được tên trộm, nhưng nó đã kịp lấy ' + (0, constants_js_1.fm)(loss) + ' trước khi chạy.', 'warn');
        }
        else if (b.guarded)
            this.note('Bạn về kịp! Tên trộm chưa lấy được gì — thú cưng đã cầm chân nó đủ lâu.', 'good');
        else
            this.note('Bạn về kịp trước khi tên trộm lấy được gì!', 'good');
        if (b.report > 0) {
            this.note('🏠 Nhà bạn đã bị trộm viếng thăm trước đó! Mất ' + (0, constants_js_1.fm)(b.report) + '.', 'warn');
            b.report = 0;
        }
        this.changed();
    }
    // HTML burgComplete (L1600): the full theft time elapsed — the whole 8%
    // cap is gone. If the player has no guard pet there was no alarm, so the
    // loss is only reported (b.report) on the next return home. The burglar
    // thief vanishes for 1 day.
    burgComplete() {
        const S = this.s;
        if (!S)
            return;
        const b = S.burg;
        const loss = Math.min(b.cap, S.cash);
        b.active = false;
        b.cdUntil = (S.playSec || 0) + 24 * 60;
        if (loss > 0)
            this.post({ from: 'cash', to: 'sys', gross: loss, type: 'burglary', ref: 'complete' });
        if (loss > 0) {
            if (b.guarded)
                this.note('Trộm đã lấy đi ' + (0, constants_js_1.fm)(loss) + ' trước khi bạn về tới nhà...', 'warn');
            else
                b.report = (b.report || 0) + loss;
        }
        if (S.thief && S.thief.mode === 'burglar') {
            S.thief.mode = 'gone';
            S.thief.cdUntil = (S.playSec || 0) + 24 * 60;
            S.thief.crime = null;
        }
        this.changed();
    }
    // ── Thief bot (HTML L1649-1800) ────────────────────────────────────────────
    // HTML thiefSync (L1759): spawn the thief entity at a random non-safe,
    // non-house POI. The FS keeps the position in S.thief (no entity until
    // P6) and caches the seeded look. Draw counts mirror the HTML exactly:
    // pick (1) + mkEnt wait rnd()*3 (1). The look is seeded with mulberry32
    // (name + playSec + catches) and NEVER touches the main rnd() stream.
    // FS DEVIATION (flagged): the HTML spawns the entity in WORLD.update;
    // the FS spawns lazily on the first live thiefTick (or explicitly via
    // thiefSpawn()). The picked POI's door position is stored in S.thief —
    // the HTML keeps it on the entity only.
    thiefSpawn() {
        const S = this.s;
        if (!S || !S.thief)
            return;
        const t = S.thief;
        const ps = world_js_1.POI_LIST.filter((q) => q.type !== 'house' && !world_js_1.ZONE_SAFE.has((world_js_1.ZONES.find((z) => z.id === q.zone) || {}).type));
        const p = (0, constants_js_1.pick)(ps.length ? ps : world_js_1.POI_LIST);
        t.x = t.x || p.x;
        t.y = t.y || p.y + 1;
        this.thiefWaitT = (0, constants_js_1.rnd)() * 3; // mkEnt wait
        this.thiefTarget = null;
        this.thiefSpawned = true;
        this.thiefLookCache = this.computeThiefLook();
    }
    ensureThiefSpawned() {
        const S = this.s;
        if (!S || !S.thief)
            return;
        if (this.thiefSpawned)
            return;
        if (!S.thief.active || S.thief.mode === 'gone')
            return;
        this.thiefSpawn();
    }
    // The thief's seeded look (HTML thiefSync L1770-1773): mulberry32 over
    // (7*31-folded player name) + playSec*31 + catches*101. Same seed → same
    // look; a different respawn → a different look. NO name is ever attached.
    computeThiefLook() {
        const S = this.s;
        let hs = 7;
        const nm = (S && S.name) || '';
        for (let i = 0; i < nm.length; i++)
            hs = (hs * 31 + nm.charCodeAt(i)) | 0;
        const seed = hs + (((S && S.playSec) || 0) | 0) * 31 + ((S && S.thief && S.thief.catches) || 0) * 101;
        return (0, clothes_js_2.randLook)((0, constants_js_1.mulberry)(seed));
    }
    /** The thief's current look (a random pedestrian look, no name — the
     *  thief-name fix). Computed at spawn; recomputed on demand if the sim
     *  was loaded from a save that never cached it. */
    thiefLook() {
        const S = this.s;
        if (!S || !S.thief || !S.thief.active || S.thief.mode === 'gone')
            return null;
        if (!this.thiefLookCache)
            this.thiefLookCache = this.computeThiefLook();
        return { ...this.thiefLookCache };
    }
    // Thief movement (HTML WORLD.update ped loop + flee logic, L2685-2720):
    // wander 2.2 tiles/s toward a random non-safe POI (pick + wait 3+rnd()*8
    // on arrival, mirroring the HTML ped loop's draw counts); flee 3.5
    // tiles/s straight away from the player. Auto-catch <1 tile; escape if
    // >22 tiles for 3s or after 60s of fleeing. The server calls this once
    // per simulation second; it sub-steps in 0.1s slices so the <1-tile
    // catch check cannot jump over the player between 1s steps.
    // FS DEVIATION (flagged): straight-line movement, no A* pathfinding
    // (the FS has no walkable grid until P6) — the thief may cross walls
    // visually; positions, rates and catch/escape rules are identical.
    thiefMove(dt) {
        const S = this.s;
        if (!S || !S.thief)
            return;
        this.ensureThiefSpawned(); // never walk in from the (0,0) placeholder
        const t = S.thief;
        if (!t.active || (t.mode !== 'wander' && t.mode !== 'flee'))
            return;
        if (this.live.scene !== 'city')
            return;
        if (t._tele) {
            this.thiefTarget = null;
            this.thiefNav.path = undefined;
            t._tele = false;
        }
        let left = dt;
        while (left > 0) {
            const step = Math.min(left, 0.1);
            left -= step;
            if (t.mode === 'flee') {
                const dx = t.x - this.live.x, dy = t.y - this.live.y;
                const d = Math.hypot(dx, dy) || 1;
                // Collision (2026-12-13): flee direction is tried first, then
                // progressively rotated headings, so the thief slides around
                // buildings/water/fountains/cave instead of through them. A
                // thief already inside a solid (legacy) may step out. Cornered
                // with no standable heading = stands still; catch check below
                // still runs.
                const escaping = !(0, world_js_1.canStandApprox)(t.x, t.y, 0.26, 'city');
                const base = Math.atan2(dy / d, dx / d);
                for (const rot of [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, Math.PI]) {
                    const nx = t.x + Math.cos(base + rot) * 3.5 * step;
                    const ny = t.y + Math.sin(base + rot) * 3.5 * step;
                    if (escaping || (0, world_js_1.canStandApprox)(nx, ny, 0.26, 'city')) {
                        t.x = nx;
                        t.y = ny;
                        break;
                    }
                }
                const dd = Math.hypot(t.x - this.live.x, t.y - this.live.y);
                if (dd < 1) {
                    this.catchThief();
                    return;
                }
                t.fleeT += step;
                if (dd > 22) {
                    t.farT += step;
                    if (t.farT >= 3) {
                        this.thiefEscape();
                        return;
                    }
                }
                else
                    t.farT = 0;
                if (t.fleeT >= 60) {
                    this.thiefEscape();
                    return;
                }
            }
            else {
                if (this.thiefTarget) {
                    const dx = this.thiefTarget.x - t.x, dy = this.thiefTarget.y - t.y;
                    const d = Math.hypot(dx, dy);
                    if (d <= 0.2) {
                        this.thiefTarget = null;
                        this.thiefWaitT = 3 + (0, constants_js_1.rnd)() * 8;
                    }
                    else {
                        // BFS legs via stepToward (2026-12-13): routes around
                        // buildings/water/fountains/cave like every other NPC.
                        this.thiefNav.x = t.x;
                        this.thiefNav.y = t.y;
                        const arrived = this.stepToward(this.thiefNav, this.thiefTarget.x, this.thiefTarget.y, 2.2, step);
                        t.x = this.thiefNav.x;
                        t.y = this.thiefNav.y;
                        if (arrived) {
                            this.thiefTarget = null;
                            this.thiefWaitT = 3 + (0, constants_js_1.rnd)() * 8;
                        }
                    }
                }
                else {
                    this.thiefWaitT -= step;
                    if (this.thiefWaitT <= 0) {
                        const ps = world_js_1.POI_LIST.filter((q) => q.type !== 'house' && !world_js_1.ZONE_SAFE.has((world_js_1.ZONES.find((z) => z.id === q.zone) || {}).type));
                        const pool = ps.length ? ps : world_js_1.POI_LIST;
                        // MP1: never target — or walk through — the spawn keep-clear
                        // circle (up to 10 re-picks; if none passes, retry in 1s).
                        let p = null;
                        for (let i = 0; i < 10; i++) {
                            const cand = (0, constants_js_1.pick)(pool);
                            if (this.wanderTargetOk(t.x, t.y, cand.x, cand.y + 1)) {
                                p = cand;
                                break;
                            }
                        }
                        if (!p) {
                            this.thiefWaitT = 1;
                        }
                        else {
                            this.thiefTarget = { x: p.x, y: p.y + 1 };
                            this.thiefWaitT = 3 + (0, constants_js_1.rnd)() * 8;
                        }
                    }
                }
            }
        }
    }
    // HTML WORLD.update dog bark (L2700s): an owned following dog barks when
    // police are within 8 tiles (30s cooldown per dog). The server/P6 calls
    // this per frame with the injected police distance; the harness calls it
    // directly. Not called from tick() — the HTML runs it per frame in
    // WORLD.update, not in SRV.tick.
    checkDogBark() {
        const S = this.s;
        if (!S)
            return;
        if (this.live.scene !== 'city')
            return;
        if (this.policeDist() >= 8)
            return;
        const now = S.playSec || 0;
        for (const id in S.petAff) {
            const a = S.petAff[id];
            if (!a.owned || a.species !== 'dog' || (a.mode || 'follow') !== 'follow')
                continue;
            if ((this.barkCd[id] || 0) > now)
                continue;
            this.barkCd[id] = now + 30;
            this.note('🐕 ' + this.petName(id) + ' sủa vang cảnh báo! Công an đang ở gần!', 'warn');
        }
    }
    // HTML thiefDiscover (L1649): the thief is spotted — it flees, the ❗
    // bubble shows, the player gets the chase note.
    thiefDiscover(crime) {
        const S = this.s;
        if (!S || !S.thief)
            return;
        const t = S.thief;
        if (t.mode !== 'wander')
            return;
        t.mode = 'flee';
        t.crime = crime;
        t.fleeT = 0;
        t.farT = 0;
        // B2 (G-2.1): HTML thiefDiscover (L1652) sets the "❗" bubble on the
        // thief entity (say='❗', sayT=5) — the P3-noted bubble. Runtime-only
        // (see thiefSay above); the save never sees it.
        this.thiefSay = '❗';
        this.thiefSayT = 5;
        const what = { pickpocket: 'móc túi người đi đường', pet: 'trộm thú cưng', vehicle: 'trộm xe máy', house: 'trộm nhà' }[crime] || 'trộm cắp';
        this.note('🚨 Phát hiện tên trộm đang ' + what + '! Đuổi theo bắt hắn (chạy nhanh, hoặc chạm vào hắn rồi bấm Bắt)!', 'crime');
        this.changed();
    }
    // HTML thiefTryCrime (L1662): one crime attempt. Success rates mirror the
    // player's own skill (pickpocket 0.5+lvl*0.04, pet 72%, vehicle 60%).
    // Discovery: success → seen within 10 tiles; fail → victim shouts, seen
    // within 16 tiles. The thief never steals in a safe zone.
    // FS DEVIATION (flagged): the pet pick uses home-centre distance as the
    // approximation of the pet's wandered position (the sim stores no live
    // pet positions). The pickpocket pick is LIVE since Phase 7 (see below);
    // before that it drew a synthetic 0..45 index — same 1 pick draw, so
    // the RNG stream stays aligned either way, and the picked identity is
    // UI-only for pickpocket (the victim's say bubble).
    thiefTryCrime(type) {
        const S = this.s;
        if (!S || !S.thief)
            return;
        const t = S.thief;
        if (t.mode !== 'wander')
            return;
        const zt = (world_js_1.ZONES.find((z) => z.id === this.zoneAt(t.x, t.y)) || {}).type;
        if (world_js_1.ZONE_SAFE.has(zt))
            return;
        t.attempts[type] = (t.attempts[type] || 0) + 1;
        const discoverR = (ok) => {
            const d = Math.hypot(t.x - this.live.x, t.y - this.live.y);
            return d <= (ok ? 10 : 16);
        };
        if (type === 'pickpocket') {
            // Phase 7 — HTML thiefTryCrime (L1667-1668), verbatim: the victim is
            // a LIVE ped within 12 tiles of the thief, falling back to any ped.
            // Vendors are NOT in the pool (HTML L2595: the thief cannot
            // pickpocket vendors); bots/NPCs/police are not either. Exactly 1
            // pick draw, so the RNG stream is unchanged vs the old synthetic
            // 0..45 pick. The victim's say bubble is set like the HTML
            // (stored on the ped; B2 carries it in the snapshot, so the
            // client draws it).
            const cands = this.peds.filter((p) => Math.hypot(p.x - t.x, p.y - t.y) < 12);
            const pool = cands.length ? cands : this.peds;
            const v = pool.length ? (0, constants_js_1.pick)(pool) : null;
            if (!v)
                return;
            if ((0, constants_js_1.rnd)() < (0, constants_js_1.clamp)(0.5 + t.lvl * 0.04, 0, 0.9)) {
                const amt = (0, constants_js_1.ri)(10, 15) * 1000;
                t.loot = (t.loot || 0) + amt;
                t.successes.pickpocket = (t.successes.pickpocket || 0) + 1;
                v.say = 'Ủa? Ví tôi đâu rồi?';
                v.sayT = 3;
                if (discoverR(true))
                    this.thiefDiscover('pickpocket');
            }
            else {
                v.say = 'Có trộm! Công an ơi!';
                v.sayT = 3;
                if (discoverR(false))
                    this.thiefDiscover('pickpocket');
            }
            return;
        }
        if (type === 'pet') {
            const wild = this.wild;
            if (!wild.length)
                return;
            const cands = wild.filter((p) => Math.hypot(p.homeX - t.x, p.homeY - t.y) < 12);
            const v = (0, constants_js_1.pick)(cands.length ? cands : wild);
            if (!v)
                return;
            const a = this.petAff(v.id);
            if ((0, constants_js_1.rnd)() < 0.72) {
                this.wild = this.wild.filter((p) => p.id !== v.id);
                t.stolenPet = { id: v.id, name: v.name, species: v.species, zoneId: v.zoneId, col: v.col };
                t.successes.pet = (t.successes.pet || 0) + 1;
                a.v = Math.max(0, a.v - 10);
                if (!S.petRespawn)
                    S.petRespawn = [];
                S.petRespawn.push({ petId: v.id, zoneId: v.zoneId, species: v.species, duePlaySec: (S.playSec || 0) + 600 });
                if (discoverR(true))
                    this.thiefDiscover('pet');
            }
            else {
                a.v = Math.max(0, a.v - 5);
                if (discoverR(false))
                    this.thiefDiscover('pet');
            }
            return;
        }
        if (type === 'vehicle') {
            const cands = this.mopeds.filter((m) => (S.playSec || 0) >= m.cdUntil);
            if (!cands.length)
                return;
            const m = (0, constants_js_1.pick)(cands);
            if (!m)
                return;
            if ((0, constants_js_1.rnd)() < 0.6) {
                m.cdUntil = (S.playSec || 0) + 1800;
                t.stolenMoped = m.id;
                t.successes.vehicle = (t.successes.vehicle || 0) + 1;
                if (discoverR(true))
                    this.thiefDiscover('vehicle');
            }
            else {
                if (discoverR(false))
                    this.thiefDiscover('vehicle');
            }
            return;
        }
    }
    // HTML thiefBurglarDiscover (L1713): the player comes home mid-burglary —
    // freeze the loss accrued so far, stop the burglary, the thief flees.
    // Catching it still costs the frozen amount.
    thiefBurglarDiscover() {
        const S = this.s;
        if (!S || !S.thief)
            return;
        const b = S.burg, t = S.thief;
        b.loss = Math.min(this.burgLoss(), S.cash);
        b.active = false;
        b.cdUntil = (S.playSec || 0) + 24 * 60;
        t.mode = 'flee';
        t.crime = 'house';
        t.fleeT = 0;
        t.farT = 0;
        // B2 (G-2.1): HTML thiefBurglarDiscover (L1718) — same "❗" bubble.
        this.thiefSay = '❗';
        this.thiefSayT = 5;
        this.note('🚨 Phát hiện tên trộm trong nhà bạn! Hắn đang bỏ chạy — đuổi theo bắt hắn!', 'crime');
        if (b.report > 0) {
            this.note('🏠 Nhà bạn đã bị trộm viếng thăm trước đó! Mất ' + (0, constants_js_1.fm)(b.report) + '.', 'warn');
            b.report = 0;
        }
        this.changed();
    }
    // HTML thiefEscape (L1723): the thief gets away — a frozen burglary loss
    // is still charged (ledger 'burglary' / ref 'escaped'); the thief is gone
    // for 1 day.
    thiefEscape() {
        const S = this.s;
        if (!S || !S.thief)
            return;
        const t = S.thief;
        const crime = t.crime;
        let msg = '💨 Tên trộm chạy thoát rồi! Vụ trộm coi như thành công...';
        if (crime === 'house' && (S.burg.loss || 0) > 0) {
            const loss = Math.min(S.burg.loss, S.cash);
            S.burg.loss = 0;
            if (loss > 0) {
                this.post({ from: 'cash', to: 'sys', gross: loss, type: 'burglary', ref: 'escaped' });
                msg = '💨 Tên trộm chạy thoát! Hắn đã kịp lấy ' + (0, constants_js_1.fm)(loss) + ' trong nhà bạn.';
            }
        }
        else if (S.burg)
            S.burg.loss = 0;
        t.mode = 'gone';
        t.cdUntil = (S.playSec || 0) + 24 * 60;
        t.crime = null;
        t.stolenPet = null;
        t.stolenMoped = null;
        this.note(msg, 'warn');
        this.changed();
    }
    // HTML SRV.catchThief (L1731): catch within 4 tiles (tap + "Bắt") or <1
    // tile (auto, via thiefMove). Bounty 300k (pickpocket/pet) or 500k
    // (vehicle/house) via ledger 'bounty'; fame +10; gossip 1 game day; ONE
    // random buff (15% buy / +15% sell / +10% haggle) decaying over 7 game
    // days. The stolen pet returns to the wild roster (if <6 wild) and the
    // stolen moped returns to its spot; a frozen burglary loss is charged.
    catchThief() {
        const S = this.s;
        if (!S || !S.thief)
            return (0, exports.no)('State not initialized');
        const pb = this.paroleEarningBlock();
        if (pb)
            return pb;
        const t = S.thief;
        if (t.mode !== 'flee')
            return (0, exports.no)('Không có tên trộm nào đang chạy trốn.');
        if (Math.hypot(t.x - this.live.x, t.y - this.live.y) > 4)
            return (0, exports.no)('Hắn chạy xa quá rồi, đuổi gần hơn nữa!');
        const crime = t.crime || 'pickpocket';
        const bounty = crime === 'pickpocket' || crime === 'pet' ? 300000 : 500000;
        if (t.stolenPet) {
            const sp = t.stolenPet;
            if (S.petRespawn)
                S.petRespawn = S.petRespawn.filter((r) => r.petId !== sp.id);
            const wild = this.wild.length;
            if (wild < 6) {
                const o = (0, world_js_1.zoneOrigin)(sp.zoneId || 'Z32');
                if (o) {
                    (0, constants_js_1.rnd)();
                    (0, constants_js_1.rnd)(); // randWalkTile attempt 1 (x, y) — position is render-only
                    const hx = o.x + 8.5, hy = o.y + 6.5;
                    this.wild.push({
                        id: sp.id, name: sp.name, species: sp.species, zoneId: sp.zoneId, col: sp.col || '#d9a35b',
                        wr: sp.zoneId === 'Z32' ? 5.5 : 4, homeX: hx, homeY: hy,
                        x: hx, y: hy, tx: hx, ty: hy, wait: this.prnd() * 3, moving: false,
                    });
                }
            }
        }
        if (t.stolenMoped) {
            const m = this.mopeds.find((x) => x.id === t.stolenMoped);
            if (m)
                m.cdUntil = 0;
        }
        if (crime === 'house' && (S.burg.loss || 0) > 0) {
            const loss = Math.min(S.burg.loss, S.cash);
            if (loss > 0)
                this.post({ from: 'cash', to: 'sys', gross: loss, type: 'burglary', ref: 'caught' });
        }
        if (S.burg) {
            S.burg.loss = 0;
            S.burg.active = false;
        }
        const r = this.earn(bounty, 'bounty', 'thief:' + crime);
        if (!r.ok)
            return r;
        S.fame = (S.fame || 0) + 10;
        t.catches = (t.catches || 0) + 1;
        if (!S.thiefLog)
            S.thiefLog = [];
        S.thiefLog.push({ day: this.day(), crime, bounty });
        S.gossipUntil = this.day() + 1;
        const bt = (0, constants_js_1.pick)(['discount', 'sellup', 'haggle']);
        const base = bt === 'haggle' ? 0.10 : 0.15;
        S.buff = { type: bt, base, dayStart: this.day() };
        const bl = exports.BUFF_LABEL[bt];
        t.mode = 'gone';
        t.cdUntil = (S.playSec || 0) + 24 * 60;
        t.crime = null;
        t.stolenPet = null;
        t.stolenMoped = null;
        t.loot = 0;
        this.note('🎉 Bạn bắt được tên trộm! +' + (0, constants_js_1.fm)(bounty) + ' tiền thưởng · Danh vọng +10 (' + this.fameTitle(S.fame) + ') · Hiệu ứng: ' + bl + ' (giảm dần trong 1 tuần game)!', 'good');
        this.changed();
        return (0, exports.ok)('Bắt được tên trộm! +' + (0, constants_js_1.fm)(bounty) + ' · Danh vọng +10 · Hiệu ứng: ' + bl + '.');
    }
    // ── Police / wanted / jail / fines (HTML L1279-1350) ──────────────────────
    /** HTML SRV.fameTitle (L805). */
    fameTitle(f) {
        return f >= 150 ? 'Huyền thoại sống' : f >= 100 ? 'Vệ binh thành phố' : f >= 60 ? 'Huyền thoại Phố Huyện' : f >= 30 ? 'Hiệp sĩ Phố Huyện' : f >= 10 ? 'Người hùng khu phố' : 'Vô danh';
    }
    // HTML SRV.addWanted (L1279): wanted level is a max (never lowered by a
    // new offence), 240 game-hours of play time (240*60 playSec), with reason.
    addWanted(l, why) {
        const S = this.s;
        if (!S)
            return;
        S.wanted.lvl = Math.max(S.wanted.lvl, l);
        S.wanted.playSec = 240 * 60;
        S.wanted.reason = why;
        this.note('Bạn bị truy nã (mức ' + S.wanted.lvl + '): ' + why, 'crime');
        this.changed();
    }
    // HTML SRV.crimeOk (L1280): per-action cooldown in real wall-clock ms.
    // FS DEVIATION (flagged, same as P2's fake-clock injection): the HTML
    // reads Date.now() directly; the Sim reads the injected clock (this.now)
    // so the harness can drive both sides with one fake clock.
    crimeOk(k, cd) {
        const S = this.s;
        if (!S)
            return false;
        const t = S.crimeCd[k] || 0;
        if (this.now() < t)
            return false;
        S.crimeCd[k] = this.now() + cd;
        return true;
    }
    /** HTML SRV.canCrimeHere (L1281): crime is banned in safe zone types. */
    canCrimeHere() {
        const zt = (world_js_1.ZONES.find((z) => z.id === this.myZone()) || {}).type;
        return !world_js_1.ZONE_SAFE.has(zt);
    }
    // HTML SRV.fineFor (L1330): max(30k×lvl, 5% of cash+bank rounded to 500),
    // capped at 500k; surrendering costs 1.5× (max 750k).
    fineFor(lvl, surr) {
        const S = this.s;
        if (!S)
            return 0;
        const base = Math.max(constants_js_1.CFG.fineBase * lvl, Math.round((S.cash + S.bank) * 0.05 / 500) * 500);
        const f = Math.min(500000, base);
        return surr ? Math.round(f * 1.5 / 500) * 500 : f;
    }
    // HTML SRV.arrest (L1331): pay the fine (from cash+bank), serve
    // CFG.jailMinutes (20) of real play-seconds, lose carried goods + hot
    // bikes, wanted cleared. Teleports the player to jail (P6 renders it).
    // VH jail 3-choice (2026-12-03): arrest() is now the SHARED jail path
    // used by choice 1 (resolveArrest('jail')) — police contact no longer
    // calls it directly (policeTick creates arrestPending instead). The
    // jail-setting itself is applyJail(), shared by both callers.
    arrest() {
        const S = this.s;
        if (!S)
            return;
        if (S.jail)
            return;
        const lvl = Math.max(1, S.wanted.lvl);
        const want = this.fineFor(lvl, false);
        const pay = Math.min(want, S.cash + S.bank);
        this.applyJail(pay, S.wanted.reason || 'vi phạm');
    }
    /** Shared jail-setting (arrest + choice 1): pay the fine, serve
     * CFG.jailMinutes of play-seconds, lose carried goods + hot bikes,
     * clear wanted + any pending arrest, teleport INTO the cell
     * (JAIL_SPOT) — Part A confinement. */
    applyJail(pay, reason) {
        const S = this.s;
        if (!S)
            return;
        if (pay > 0)
            this.spend(pay, 'fine', 'arrest');
        S.jail = { start: this.now(), untilPlaySec: (S.playSec || 0) + constants_js_1.CFG.jailMinutes * 60, fine: pay, reason };
        if (S.carry)
            S.carry = null;
        if (S.hot > 0 && this.takeItem('xemay_hot', S.hot))
            S.hot = 0;
        S.wanted = { lvl: 0, playSec: 0, reason: '' };
        S.arrestPending = null;
        S.crimeLog.push({ t: this.day(), k: 'arrest' });
        this.setPos(exports.JAIL_SPOT.x, exports.JAIL_SPOT.y, 'city');
        this.note('Bạn bị bắt! Nộp phạt ' + (0, constants_js_1.fm)(pay) + ', thời gian giam ' + constants_js_1.CFG.jailMinutes + ' phút.', 'crime');
        if (this.cb.onTeleport)
            this.cb.onTeleport('jail');
        this.changed();
    }
    /** VH jail 3-choice (2026-12-03): resolve a pending arrest. Protocol
     * action 'arrestChoice' (dispatcher routes generically). Prices are
     * server-computed from the pending record — the client only sends the
     * choice, never a price.
     * - 'jail': no bail — serve the normal 20-min sentence (existing rules
     *   + Part A confinement). Fine paid like arrest() (min(fine, cash+bank)).
     * - 'parole': substitute bail — pay the arrest fine (⚠️ PRICE = THE
     *   ARREST FINE, flagged for the user's veto), stay free but restricted
     *   to NON-EARNING activities only for 20 play-minutes. Penalty
     *   minutes keep ticking on play-time; pay bail at the police station
     *   (bailParole, 2.500/min) to reduce them. At 0, full freedom returns.
     * - 'full': full bail — fine + buy out all 20 minutes at 2.500/min
     *   (fine + 50.000) → free immediately, no jail, no parole.
     * All paths clear arrestPending + wanted. Wanted is cleared ONLY here. */
    resolveArrest(choice) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const p = S.arrestPending;
        if (!p)
            return (0, exports.no)('Không có lệnh bắt nào đang chờ.');
        if (choice === 'jail') {
            const pay = Math.min(p.fine, S.cash + S.bank);
            this.applyJail(pay, p.reason);
            return (0, exports.ok)('Bạn đã chọn vào tù ' + constants_js_1.CFG.jailMinutes + ' phút.');
        }
        if (choice === 'parole') {
            if (S.cash + S.bank < p.fine)
                return (0, exports.no)('Không đủ tiền nộp phạt (' + (0, constants_js_1.fm)(p.fine) + ').');
            const r = this.spend(p.fine, 'fine', 'arrest');
            if (!r.ok)
                return r;
            S.parole = { untilPlaySec: (S.playSec || 0) + p.minutes * 60, reason: p.reason };
            S.arrestPending = null;
            S.wanted = { lvl: 0, playSec: 0, reason: '' };
            this.note('Đã bảo lãnh thế thân (' + (0, constants_js_1.fm)(p.fine) + ') — ' + p.minutes + ' phút chỉ được làm việc không kiếm tiền. Đến đồn công an nộp bảo lãnh để giảm án.', 'warn');
            this.changed();
            return (0, exports.ok)('Đã bảo lãnh thế thân — chỉ được làm việc không kiếm tiền trong ' + p.minutes + ' phút.');
        }
        if (choice === 'full') {
            const total = p.fine + p.minutes * constants_js_1.CFG.bailPerMin;
            if (S.cash + S.bank < total)
                return (0, exports.no)('Không đủ tiền bảo lãnh toàn phần (' + (0, constants_js_1.fm)(total) + ').');
            const r1 = this.spend(p.fine, 'fine', 'arrest');
            if (!r1.ok)
                return r1;
            const r2 = this.spend(p.minutes * constants_js_1.CFG.bailPerMin, 'bail', 'arrest');
            if (!r2.ok)
                return r2;
            S.arrestPending = null;
            S.wanted = { lvl: 0, playSec: 0, reason: '' };
            this.note('Đã bảo lãnh toàn phần (' + (0, constants_js_1.fm)(total) + ') — bạn được tự do ngay.', 'good');
            this.changed();
            return (0, exports.ok)('Đã bảo lãnh toàn phần — bạn được tự do ngay.');
        }
        return (0, exports.no)('Lựa chọn không hợp lệ.');
    }
    /** Is the player on substitute bail (parole)? Public — the P2P trade
     * store (SharedWorld / TradeBook) refuses trades with a paroled party. */
    isParoled() {
        const S = this.s;
        return !!S && !!S.parole;
    }
    /** Remaining parole in ms (mirrors jailLeft()). */
    paroleLeft() {
        const S = this.s;
        if (!S || !S.parole)
            return 0;
        return Math.max(0, ((S.parole.untilPlaySec || 0) - (S.playSec || 0)) * 1000);
    }
    /** Parole tick (runs in tick() next to jailTick): expiry restores full
     * freedom. Play-time only — closing the game does not burn it off. */
    paroleTick() {
        const S = this.s;
        if (!S || !S.parole)
            return;
        if ((S.playSec || 0) >= (S.parole.untilPlaySec || 0)) {
            S.parole = null;
            this.note('Đã hết thời gian bảo lãnh thế thân — bạn được tự do hoàn toàn.', 'good');
            this.changed();
        }
    }
    /** HTML SRV.bail (L1342) for parole: buy off minutes at 2.500₫/min
     * (CFG.bailPerMin), paid at the police station. Protocol action
     * 'bailParole'. */
    bailParole(m) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (!S.parole)
            return (0, exports.no)('Bạn không trong thời gian bảo lãnh thế thân.');
        m = Math.floor(m);
        const left = this.paroleLeft() / 60000;
        if (m < 1 || m > Math.ceil(left))
            return (0, exports.no)('Số phút không hợp lệ.');
        const r = this.spend(m * constants_js_1.CFG.bailPerMin, 'bail', 'parole');
        if (!r.ok)
            return r;
        S.parole.untilPlaySec = (S.parole.untilPlaySec || 0) - m * 60;
        if ((S.parole.untilPlaySec || 0) <= (S.playSec || 0)) {
            S.parole = null;
            this.note('Đã hết thời gian bảo lãnh thế thân — bạn được tự do hoàn toàn.', 'good');
        }
        else {
            this.note('Đã bảo lãnh giảm ' + m + ' phút (' + (0, constants_js_1.fm)(m * constants_js_1.CFG.bailPerMin) + ').');
        }
        this.changed();
        return (0, exports.ok)('Đã bảo lãnh giảm ' + m + ' phút (' + (0, constants_js_1.fm)(m * constants_js_1.CFG.bailPerMin) + ').');
    }
    // ── Parole earning gate ──────────────────────────────────────────────
    // A paroled player may ONLY do non-earning activities. The gate is
    // enforced SERVER-SIDE in the Sim (never just hidden in UI) at the top
    // of every earning method below. ALLOWED while paroled: walking,
    // talking/chat, watering/sowing, eating/drinking, pet play/feed (the
    // cat's find payout is suppressed, not paid later), buying (including
    // Xổ số tickets — spending, not earning), haggle-BUY,
    // bank deposit/withdraw, gifts, dating. NOT blocked (passive/system
    // income, not activities): bank interest, apartment rent, sublease,
    // UGC refunds, contest prizes for entries made BEFORE parole.
    // Xổ số CLAIMING is an earning action and IS blocked (lottoClaim calls
    // this gate); the old lottery's auto-pay no longer exists, so a win
    // simply waits unclaimed until parole ends — unless the next draw
    // expires it first.
    paroleEarningBlock() {
        const S = this.s;
        if (!S || !S.parole)
            return null;
        return (0, exports.no)('Đang trong thời gian bảo lãnh thế thân — chỉ được làm các việc không kiếm tiền.');
    }
    // HTML jailNorm (L1340): a legacy save stores the sentence as a Date.now()
    // deadline (S.jail.until) — convert once to remaining play-seconds.
    // FS DEVIATION (flagged): reads the injected clock (this.now), not
    // Date.now(), for the same fake-clock reason as crimeOk.
    jailNorm() {
        const S = this.s;
        if (!S || !S.jail)
            return;
        const j = S.jail;
        if (j.until && j.untilPlaySec == null) {
            const rem = Math.max(0, (j.until - this.now()) / 1000);
            j.untilPlaySec = (S.playSec || 0) + rem;
            delete j.until;
        }
    }
    /** HTML SRV.jailLeft (L1341): remaining sentence in ms. */
    jailLeft() {
        const S = this.s;
        if (!S || !S.jail)
            return 0;
        this.jailNorm();
        return Math.max(0, ((S.jail.untilPlaySec || 0) - (S.playSec || 0)) * 1000);
    }
    // HTML SRV.bail (L1342): buy off minutes at 2,500₫/min (CFG.bailPerMin).
    bail(m) {
        const S = this.s;
        if (!S || !S.jail)
            return (0, exports.no)('Bạn không bị giam.');
        m = Math.floor(m);
        const left = this.jailLeft() / 60000;
        if (m < 1 || m > Math.ceil(left))
            return (0, exports.no)('Số phút không hợp lệ.');
        const r = this.spend(m * constants_js_1.CFG.bailPerMin, 'bail', 'jail');
        if (!r.ok)
            return r;
        this.jailNorm();
        S.jail.untilPlaySec = (S.jail.untilPlaySec || 0) - m * 60;
        return (0, exports.ok)('Đã bảo lãnh giảm ' + m + ' phút (' + (0, constants_js_1.fm)(m * constants_js_1.CFG.bailPerMin) + ').');
    }
    // HTML SRV.surrenderFine (L1346): turn yourself in — pay 1.5× the fine,
    // clear the warrant.
    surrenderFine() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        // VH jail 3-choice: while an arrest is pending, the choice panel is
        // the only path — surrendering must not bypass it.
        if (S.arrestPending)
            return (0, exports.no)('Công an đang chờ bạn chọn cách giải quyết — hãy chọn trong bảng bắt giữ.');
        const l = this.wanted();
        if (!l)
            return (0, exports.no)('Bạn không bị truy nã.');
        const c = this.fineFor(l, true);
        const r = this.spend(c, 'fine', 'surrender');
        if (!r.ok)
            return r;
        S.wanted = { lvl: 0, playSec: 0, reason: '' };
        return (0, exports.ok)('Đã nộp phạt ' + (0, constants_js_1.fm)(c) + ' và xóa lệnh truy nã.');
    }
    // ── Part B fix B11 (G-4.11): HTML SRV.jailWork (L2012) ─────────────────
    // "Lao động công ích": −30 s of sentence, −5 energy, once per 30 real
    // seconds (S.flags.jw). The audit found no sim method at all; the
    // numbers are the HTML's (30 s / 5 energy / 30 s cooldown, energy
    // gate <6 — the HTML checks <6 but spends 5, kept verbatim). The
    // cooldown uses the injected clock (this.now), like jailNorm, so the
    // harness can drive it deterministically.
    jailWork() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (!S.jail)
            return (0, exports.no)('Bạn không bị giam.');
        if (this.now() < (S.flags.jw || 0))
            return (0, exports.no)('Nghỉ tay chút đã.');
        if (S.stats.energy < 6)
            return (0, exports.no)('Bạn quá mệt.');
        S.flags.jw = this.now() + 30000;
        this.jailNorm();
        S.jail.untilPlaySec = (S.jail.untilPlaySec || 0) - 30;
        this.addStat('energy', -5);
        return (0, exports.ok)('Lao động công ích: giảm 30 giây án.');
    }
    // ── Player crime actions (HTML L1282-1310) ────────────────────────────────
    // These are what make `wanted` reachable: without them the wanted system
    // would be dead code. They need the police distance (injected hook,
    // default 99 = no police near — the HTML's WORLD.policeDist sentinel).
    // HTML SRV.pickpocket (L1282): chance 0.5+lvl*0.04 −0.3 if police <6
    // tiles −0.08 if hygiene <20, clamped [0.15, 0.9]. Win: +10–15k (ledger
    // crime_loot), +6 kheotay XP, crime event; police <5 + 50% → wanted 1.
    // Fail: +2 XP, 60% or police <6 → wanted 1 (caught). Per-victim cooldown
    // 5 real minutes (CFG.crimeCdMin) + global 8s cooldown.
    pickpocket(victim) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (S.jail)
            return (0, exports.no)('Bạn đang ở trong tù.');
        const pb0 = this.paroleEarningBlock();
        if (pb0)
            return pb0;
        if (!this.canCrimeHere())
            return (0, exports.no)('Khu vực an toàn — không thể hành động ở đây.');
        if (!this.crimeOk('pp:' + victim, constants_js_1.CFG.crimeCdMin * 60000))
            return (0, exports.no)('Người này vừa cảnh giác, thử người khác.');
        if (!this.crimeOk('pp', 8000))
            return (0, exports.no)('Chờ chút, đừng lộ liễu quá.');
        const lv = this.skillLv('kheotay');
        const pd = this.policeDist();
        const chance = (0, constants_js_1.clamp)(0.5 + lv * 0.04 - (pd < 6 ? 0.3 : 0) - (S.stats.hygiene < 20 ? 0.08 : 0), 0.15, 0.9);
        S.crimeLog.push({ t: this.day(), k: 'pickpocket' });
        if ((0, constants_js_1.rnd)() < chance) {
            const a = (0, constants_js_1.ri)(10, 15) * 1000;
            this.earn(a, 'crime_loot', 'pickpocket');
            // NPC smartness (option 2): a pickpocketed BOT remembers — grudge
            // for 3 game days (renewed + count++ on every further success).
            // Peds ('p0'..'p45') have no memory; only roster bots hold one.
            if (world_js_1.BOTS.some((b) => b.id === victim)) {
                S.social.grudge = S.social.grudge || {};
                const prev = S.social.grudge[victim];
                S.social.grudge[victim] = { untilDay: this.day() + 3, count: (prev?.count || 0) + 1 };
            }
            this.grantXp('kheotay', 6);
            this.event('crime', 'pp');
            if (pd < 5 && (0, constants_js_1.rnd)() < 0.5)
                this.addWanted(1, 'móc túi');
            return (0, exports.ok)('Móc túi thành công +' + (0, constants_js_1.fm)(a) + '.', { win: true });
        }
        this.grantXp('kheotay', 2);
        if ((0, constants_js_1.rnd)() < 0.6 || pd < 6)
            this.addWanted(1, 'móc túi bị phát hiện');
        return (0, exports.no)('Bị phát hiện! Nạn nhân la lên.');
    }
    // HTML SRV.sellStolen (L1310): the fence (Cậu Ba) buys ONLY stolen goods —
    // a carried pet at its carried value, or a hot bike (xemay_hot) for a
    // flat 1.5M. An owned bike (inv.xemay) can never be sold as stolen: only
    // the xemay_hot item + hot counter count.
    sellStolen() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const pb = this.paroleEarningBlock();
        if (pb)
            return pb;
        if (S.carry && S.carry.type === 'pet') {
            const v = S.carry.value || 0;
            S.carry = null;
            this.earn(v, 'crime_pet', 'blackmarket');
            return (0, exports.ok)('Cậu Ba trả ' + (0, constants_js_1.fm)(v) + '.');
        }
        if (S.hot > 0 && this.takeItem('xemay_hot')) {
            S.hot--;
            this.earn(1500000, 'crime_vehicle', 'blackmarket');
            return (0, exports.ok)('Cậu Ba trả ' + (0, constants_js_1.fm)(1500000) + ' cho chiếc xe "không giấy tờ".');
        }
        return (0, exports.no)('Bạn không có gì để giao.');
    }
    /** HTML SRV.canStealVehicle (L1318): lockpicking needs Khéo tay 5. */
    canStealVehicle() {
        return this.skillLv('kheotay') >= 5;
    }
    // HTML SRV.stealVehicle (L1319): `success` is the lockpick minigame result
    // (client-side, P6). Wanted 6 either way; success → +1 hot bike
    // (xemay_hot) + 20 kheotay XP; fail → alarm, no bike.
    // Part B fix B9 (G-4.19): the outcome is the PLAYED lockpick minigame's
    // boolean again (the brief's "same reasoning as B1 shifts") — MP4's
    // server roll (STEAL_VEHICLE_CHANCE) is removed for stealVehicle only;
    // fight keeps its roll. The dispatcher passes the client's boolean
    // through cleanArgs; the Sim's gates below (kheotay ≥5, safe zone,
    // 5-min crime cooldown) are the server validation, and the moped
    // cooldown is the HTML m.cd (failOnce L4135: 30 s on ANY failed
    // attempt, even one the crime gate refuses; success L4137: 300 s, only
    // when the steal itself succeeded). Direct calls (P3 harness) still
    // pass the outcome explicitly, which is how the locked table is
    // identity-tested.
    stealVehicle(success, mopedId) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const pb = this.paroleEarningBlock();
        if (pb)
            return pb;
        if (!this.canStealVehicle())
            return (0, exports.no)('Cần kỹ năng Khéo tay cấp 5.');
        if (!this.canCrimeHere())
            return (0, exports.no)('Khu vực an toàn.');
        // The open gates above are the same ones the client checks before
        // opening the minigame, so a played attempt reaches here — a failed
        // one watches the bike for 30 s even if the crime cooldown below
        // refuses the attempt itself (HTML failOnce sets m.cd=30
        // unconditionally).
        if (!success)
            this.setMopedCd(mopedId, 30);
        if (!this.crimeOk('veh', 300000))
            return (0, exports.no)('Chủ xe đang để ý. Chờ chút.');
        this.addWanted(6, 'trộm xe');
        if (!success)
            return (0, exports.no)('Khóa kẹt! Báo động kêu inh ỏi.');
        this.addItem('xemay_hot');
        S.hot++;
        this.grantXp('kheotay', 20);
        this.setMopedCd(mopedId, 300);
        return (0, exports.ok)('Phá khóa thành công! Chiếc xe là của bạn (đang bị truy vết).');
    }
    /** Part B fix B9: HTML m.cd (MG.lockpick L4135/L4137) — the FS keeps
     *  it as a playSec timestamp (MopedState.cdUntil), like the thief's
     *  use in thiefTryCrime. An unknown / omitted id sets nothing. */
    setMopedCd(mopedId, secs) {
        if (!mopedId)
            return;
        const m = this.mopeds.find((x) => x.id === mopedId);
        if (m)
            m.cdUntil = (this.s?.playSec || 0) + secs;
    }
    // HTML SRV.fight (L1324): `win` is the fight minigame result (client-side,
    // P5/P6). Win: +3–8k (ledger crime_fight), −10 health, +5 mood. Lose:
    // −25 health, lose min(cash, 10k), −8 mood. Police <7 tiles → wanted 1.
    // NOTE (brief correction): the HTML Virtual Hanoi game has NO traffic-
    // accident system — the "accident: −30% cash, −10 HP" rule is NewLife's,
    // not VH's. It is NOT ported. VH's equivalent is the faint flow (P1).
    // MP4: this method is the RULE APPLICATION only — the dispatcher rolls
    // `win` server-side (FIGHT_WIN_CHANCE) and calls this with the rolled
    // value; direct calls (P3 harness) still pass the outcome explicitly,
    // which is how the locked table is identity-tested.
    fight(botName, win) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const pb = this.paroleEarningBlock();
        if (pb)
            return pb;
        if (!this.canCrimeHere())
            return (0, exports.no)('Khu vực an toàn — cấm đánh nhau.');
        const pd = this.policeDist();
        if (pd < 7)
            this.addWanted(1, 'gây gổ nơi công cộng');
        if (win) {
            const a = (0, constants_js_1.ri)(3, 8) * 1000;
            this.earn(a, 'crime_fight', botName);
            this.addStat('health', -10);
            this.addStat('mood', 5);
            return (0, exports.ok)('Bạn thắng ' + botName + '! +' + (0, constants_js_1.fm)(a));
        }
        this.addStat('health', -25);
        const l = Math.min(S.cash, 10000);
        if (l > 0)
            this.post({ from: 'cash', to: 'sys', gross: l, type: 'fight_loss' });
        this.addStat('mood', -8);
        return (0, exports.no)('Bạn thua ' + botName + ', mất ' + (0, constants_js_1.fm)(l) + ' và 25 sức khỏe.');
    }
    // ── P4: market + shops + fame + sinks ─────────────────────────────────────
    // ── Own Shop (HTML SRV.bizLease L1112, bizUpgrade L1119, bizBuy L1122,
    // bizStock L1136, bizPrice L1143, bizWithdraw L1148, bizMaxStaff L1150,
    // bizHire L1152, bizFire L1154, genCands L1149, bizHour L1155, bizDay L1181)
    bizLease(name) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (S.biz.owned)
            return (0, exports.no)('Bạn đã có quán.');
        name = (name || '').trim().slice(0, 22);
        if (name.length < 3)
            return (0, exports.no)('Tên quán cần ít nhất 3 ký tự.');
        const r = this.spend(1250000, 'biz_lease', 'lot1', 'biz_lease');
        if (!r.ok)
            return r;
        S.biz.owned = true;
        S.biz.name = name;
        jobs_js_1.BIZ_MENU.forEach(m => { S.biz.price[m.id] = m.ref; });
        S.biz.stock = {};
        this.grantXp('owner', 10, 'x:bizopen');
        return (0, exports.ok)('Chúc mừng! Quán "' + name + '" đã mở cửa.');
    }
    /** HTML SRV.bizUpgrade (L1119): 15M, +3 customers/hour, same 300k budget. */
    bizUpgrade() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (!S.biz.owned)
            return (0, exports.no)('Bạn chưa có quán.');
        if (S.biz.upg)
            return (0, exports.no)('Quán đã nâng cấp rồi.');
        const r = this.spend(15000000, 'biz_upgrade', 'upg');
        if (!r.ok)
            return r;
        S.biz.upg = true;
        return (0, exports.ok)('Đã nâng cấp mặt bằng lớn: khách/giờ +3. Ngân sách quán vẫn 300k/ngày.');
    }
    bizBuy(id, q) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const m = jobs_js_1.BIZ_MENU.find(x => x.id === id);
        if (!m || !S.biz.owned)
            return (0, exports.no)('Không hợp lệ.');
        // P-CHAINS: own produce/fish come from the player's bag (bizStock) —
        // never wholesale with cash, or it becomes price-flipping without
        // farming/fishing.
        if (m.own)
            return (0, exports.no)('Nông sản/cá chỉ nhập từ túi đồ của bạn (nút Nhập kho), không mua sỉ được.');
        const r = this.spend(m.cost * q, 'wholesale', 'biz:' + id);
        if (!r.ok)
            return r;
        S.biz.stock[id] = (S.biz.stock[id] || 0) + q;
        S.biz.cost += m.cost * q;
        return (0, exports.ok)('Đã nhập ' + q + ' × ' + m.n + ' (' + (0, constants_js_1.fm)(m.cost * q) + ').');
    }
    /** HTML SRV.bizStock (L1136): stock own produce/fish/dishes/furniture
     * from the bag. Free — cost is booked at the Chú Đạt price (m.cost, 0.7×
     * ref) so the profit/loss ledger matches. Defaults to the whole bag. */
    bizStock(id, q) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const m = jobs_js_1.BIZ_MENU.find(x => x.id === id);
        if (!m || !m.own || !S.biz.owned)
            return (0, exports.no)('Không hợp lệ.');
        q = Math.floor(q || 0);
        if (q <= 0)
            q = S.inv[id] || 0;
        if (q <= 0)
            return (0, exports.no)('Bạn không có ' + m.n + ' trong túi.');
        if (!this.has(id, q))
            return (0, exports.no)('Bạn không đủ ' + m.n + ' trong túi.');
        this.takeItem(id, q);
        S.biz.stock[id] = (S.biz.stock[id] || 0) + q;
        S.biz.cost += m.cost * q;
        return (0, exports.ok)('Đã nhập ' + q + ' × ' + m.n + ' vào kho quán (vốn ' + (0, constants_js_1.fm)(m.cost * q) + ').');
    }
    bizPrice(id, p) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const m = jobs_js_1.BIZ_MENU.find(x => x.id === id);
        p = Math.round(p);
        if (!(p > 0))
            return (0, exports.no)('Giá không hợp lệ.');
        if (!m)
            return (0, exports.no)('Không hợp lệ.');
        if (p < m.ref * .3 || p > m.ref * 3)
            return (0, exports.no)('Giá cực đoan (cho phép ' + (0, constants_js_1.fm)(m.ref * .3) + ' – ' + (0, constants_js_1.fm)(m.ref * 3) + ').');
        S.biz.price[id] = p;
        return (0, exports.ok)('Đã đặt giá ' + m.n + '.');
    }
    bizWithdraw() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const pb = this.paroleEarningBlock();
        if (pb)
            return pb;
        if (S.till <= 0)
            return (0, exports.no)('Két trống.');
        const a = S.till;
        const r = this.post({ from: 'till', to: 'cash', gross: a, type: 'till_withdraw' });
        return r.ok ? (0, exports.ok)('Đã rút ' + (0, constants_js_1.fm)(a) + ' từ két về ví.') : r;
    }
    bizMaxStaff() {
        const l = this.jobLv('owner');
        return l >= 4 ? 2 : l >= 2 ? 1 : 0;
    }
    bizHire(id) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (!S.biz.owned)
            return (0, exports.no)('Bạn chưa có quán.');
        if (S.biz.staff.length >= this.bizMaxStaff())
            return (0, exports.no)('Cần cấp Chủ quán cao hơn để thuê thêm (cấp 2: 1 người, cấp 4: 2 người).');
        const c = S.biz.cands.find(x => x.id === id);
        if (!c)
            return (0, exports.no)('Ứng viên không còn.');
        S.biz.staff.push(c);
        S.biz.cands = S.biz.cands.filter(x => x !== c);
        return (0, exports.ok)('Đã thuê ' + c.name + '. Lương ' + (0, constants_js_1.fm)(c.wage) + '/ngày.');
    }
    bizFire(i) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        S.biz.staff.splice(i, 1);
        return (0, exports.ok)('Đã cho nghỉ việc.');
    }
    bizHour() {
        const S = this.s;
        if (!S)
            return;
        const b = S.biz;
        if (!b.owned || !b.open)
            return;
        // P-CHAINS: old saves (shop opened before produce/fish) lack prices for
        // new items — fill the default = ref, or the new items never sell.
        jobs_js_1.BIZ_MENU.forEach(m => { if (b.price[m.id] == null)
            b.price[m.id] = m.ref; });
        const h = this.hour();
        if (h < 6 || h >= 22)
            return;
        const wx = S.weather === 'rain' ? .75 : S.weather === 'cloud' ? .92 : 1;
        const near = this.live.scene === 'city' && this.myZone() === 'Z11';
        const cap = 6 + 5 * b.staff.length + (near ? 3 : 0) + (b.upg ? 3 : 0);
        const lam = (2.6 + b.rep * .5) * wx * (near ? 1.15 : 1);
        const n = Math.min(cap, Math.round(lam * (.6 + (0, constants_js_1.rnd)() * .8)));
        for (let i = 0; i < n; i++) {
            const avail = jobs_js_1.BIZ_MENU.filter(m => (b.stock[m.id] || 0) > 0);
            if (!avail.length) {
                b.rep = (0, constants_js_1.clamp)(b.rep - .05, 0, 10);
                break;
            }
            let t = avail.reduce((s, m) => s + m.w, 0), r = (0, constants_js_1.rnd)() * t, m = avail[0];
            for (const x of avail) {
                r -= x.w;
                if (r <= 0) {
                    m = x;
                    break;
                }
            }
            const price = b.price[m.id], will = m.ref * (.85 + (0, constants_js_1.rnd)() * .55) * (1 + b.rep * .01);
            // P-STATS0: hygiene 0 — customers complain, the owner only collects
            // half the price (the daily budget still subtracts the full list
            // price, so daily revenue halves too).
            const got = S.stats.hygiene <= 0 ? Math.floor(price / 2) : price;
            if (price <= will && S.bizBudget >= price) {
                const tax = Math.floor(got * constants_js_1.CFG.taxRate);
                this.post({ from: 'sys', to: 'till', gross: got, tax, type: 'biz_sale', ref: m.id });
                b.stock[m.id]--;
                S.bizBudget -= price;
                b.rev += got - tax;
                b.dayRev += got - tax;
                b.sales++;
                b.rep = (0, constants_js_1.clamp)(b.rep + .03, 0, 10);
            }
            else if (price > m.ref * 1.6)
                b.rep = (0, constants_js_1.clamp)(b.rep - .04, 0, 10);
        }
    }
    bizDay() {
        const S = this.s;
        if (!S)
            return;
        const b = S.biz;
        if (!b.owned)
            return;
        const up = 20000;
        const r = this.spend(up, 'biz_lease', 'daily upkeep');
        b.log.unshift({ day: this.day() - 1, rev: b.dayRev, upkeep: up, wages: b.staff.reduce((s, x) => s + x.wage, 0) });
        if (b.log.length > 7)
            b.log.pop();
        b.dayRev = 0;
        b.staff = b.staff.filter(s => {
            const w = this.post({ from: S.till >= s.wage ? 'till' : (S.bank >= s.wage ? 'bank' : 'cash'), to: 'sys', gross: s.wage, type: 'wage_paid', ref: s.id });
            if (!w.ok) {
                this.note(s.name + ' nghỉ việc vì không được trả lương.', 'warn');
                return false;
            }
            b.wages += s.wage;
            return true;
        });
        if (!r.ok)
            this.note('Không đủ tiền trả phí mặt bằng quán ngày hôm nay.', 'warn');
        this.genCands();
    }
    // ── Housing & Late-Game Sinks (HTML buyHouse L1212, buyVilla L1218,
    // buyGarage L1225, buyApartment L1230, buyBranch L1235, donate L1243,
    // sponsor L1255, moveTier L2160)
    // Prices are the ×5 sink prices (user decision 2026-11-30, ×5 from the
    // bicycle upward): house 30M, villa 125M, garage 25M, apartment 60M,
    // branch 10M, shop upgrade 15M, shop lease 1.25M.
    buyHouse() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (S.home.type === 'owned' || S.home.type === 'villa')
            return (0, exports.no)('Bạn đã có nhà riêng.');
        const r = this.spend(30000000, 'property', 'house');
        if (!r.ok)
            return r;
        S.home.type = 'owned';
        S.home.arrears = 0;
        S.home.locked = false;
        this.event('house', 'buy', 1);
        return (0, exports.ok)('Chúc mừng! Bạn đã sở hữu căn nhà mặt ngõ. Không còn tiền thuê nhà.');
    }
    /** HTML SRV.buyVilla (L1218): fires event('house','villa') — NOT 'buy'.
     * KNOWN QUIRK (carried over verbatim, P4/P5 decision point): a villa
     * owner unlocking quest c1 does NOT auto-complete it (unlockQuests only
     * checks type==='owned'), and buyHouse refuses when already owned, so
     * c1 can strand. Do NOT silently fix — flag for the user. */
    buyVilla() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (S.home.type === 'villa')
            return (0, exports.no)('Bạn đã có biệt thự.');
        if (S.home.type !== 'owned')
            return (0, exports.no)('Cần có nhà riêng trước mới nâng cấp lên biệt thự.');
        const r = this.spend(125000000, 'property', 'villa');
        if (!r.ok)
            return r;
        S.home.type = 'villa';
        this.event('house', 'villa', 1);
        return (0, exports.ok)('Chúc mừng! Bạn đã sở hữu biệt thự. Trang trí tối đa 60 món, ngủ +12 tinh thần, cho thuê lại 2 phòng.');
    }
    buyGarage() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (S.home.garage)
            return (0, exports.no)('Bạn đã có gara ô tô.');
        if (S.home.type !== 'owned' && S.home.type !== 'villa')
            return (0, exports.no)('Cần có nhà riêng trước mới xây gara.');
        const r = this.spend(25000000, 'property', 'garage');
        if (!r.ok)
            return r;
        S.home.garage = true;
        return (0, exports.ok)('Đã xây gara ô tô (+4 ô trang trí). Giờ bạn có thể mua ô tô ở cửa hàng xe.');
    }
    buyApartment() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if ((S.apts || 0) >= 2)
            return (0, exports.no)('Tối đa 2 căn hộ cho thuê.');
        const r = this.spend(60000000, 'apartment', 'apartment');
        if (!r.ok)
            return r;
        S.apts = (S.apts || 0) + 1;
        return (0, exports.ok)('Đã mua căn hộ cho thuê thứ ' + S.apts + '/2. Thuê lại 60.000 ₫/ngày/căn (~80% có khách).');
    }
    buyBranch() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (S.branch2 && S.branch2.owned)
            return (0, exports.no)('Bạn đã có chi nhánh 2.');
        const r = this.spend(10000000, 'biz_lease', 'lot2', 'branch2');
        if (!r.ok)
            return r;
        S.branch2 = { owned: true };
        return (0, exports.ok)('Đã mở chi nhánh 2 ở Mặt bằng số 2. Quán thứ hai bán chung ngân sách 300k/ngày với quán chính (chỉ tiện + oai, không thêm thu nhập). Phí 40.000 ₫/ngày.');
    }
    /** HTML SRV.donate (L1243): 500k = +5 fame, cap +20 from money sources
     * (donations + sponsorship combined). */
    donate() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if ((S.fameDonated || 0) >= 20)
            return (0, exports.no)('Đã đạt trần +20 danh vọng từ tiền — bắt trộm để tăng thêm.');
        const r = this.spend(500000, 'donation', 'donate');
        if (!r.ok)
            return r;
        S.fameDonated = (S.fameDonated || 0) + 5;
        S.fame = (S.fame || 0) + 5;
        S.gossipUntil = this.day() + 1;
        return (0, exports.ok)('Đã quyên góp 500.000 ₫ cho quỹ phường. +5 danh vọng (' + S.fameDonated + '/20 từ tiền). Dân phố sẽ bàn tán về bạn 1 ngày.');
    }
    /** HTML SRV.sponsor (L1255): 5M/week = +10 fame (capped by the +20
     * money-source room). */
    sponsor() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        const wk = Math.floor((this.day() - 1) / 7);
        if (S.sponsorWeek === wk)
            return (0, exports.no)('Tuần game này bạn đã tài trợ hội chợ rồi.');
        const room = 20 - (S.fameDonated || 0);
        if (room <= 0)
            return (0, exports.no)('Đã đạt trần +20 danh vọng từ tiền — bắt trộm để tăng thêm.');
        const grant = Math.min(10, room);
        const r = this.spend(5000000, 'sponsorship', 'sponsor');
        if (!r.ok)
            return r;
        S.fameDonated = (S.fameDonated || 0) + grant;
        S.fame = (S.fame || 0) + grant;
        S.sponsorWeek = wk;
        S.gossipUntil = this.day() + 7;
        return (0, exports.ok)('Đã tài trợ hội chợ 5.000.000 ₫. Tên bạn lên bảng hội chợ, +' + grant + ' danh vọng (' + S.fameDonated + '/20 từ tiền). Dân phố bàn tán cả tuần.');
    }
    /** HTML SRV.moveTier (L2160): move between rental tiers (80k upgrade fee). */
    moveTier(t) {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (S.home.type === 'owned' || S.home.type === 'villa')
            return (0, exports.no)('Bạn đã có nhà riêng.');
        if ((S.home.tier || 0) === t)
            return (0, exports.no)('Bạn đang ở đây rồi.');
        if (S.home.locked)
            return (0, exports.no)('Hãy trả nợ tiền nhà trước.');
        const fee = t > (S.home.tier || 0) ? 80000 : 0;
        if (fee) {
            const r = this.spend(fee, 'moving', 'tier' + t);
            if (!r.ok)
                return r;
        }
        S.home.tier = t;
        return (0, exports.ok)('Bạn đã chuyển sang ' + exports.TIERS[t].n + '. Đồ đạc vẫn nguyên.');
    }
    /** B7 (G-4.15): the HTML estate panel toggles sublet with a LOCAL
     * mutation (UI.estate L4572: `S_.home.sublet = !S_.home.sublet`) — there
     * is no SRV action for it, because the HTML state lives in the page.
     * The FS state lives server-side, so the toggle needs a real action;
     * this is plumbing, not a new rule: same gate (owned/villa only),
     * same effect, persisted in the save like the HTML's. */
    setSublet() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (S.home.type !== 'owned' && S.home.type !== 'villa')
            return (0, exports.no)('Cần có nhà riêng mới cho thuê lại được.');
        S.home.sublet = !S.home.sublet;
        return (0, exports.ok)(S.home.sublet
            ? 'Đã bật cho thuê lại (+' + (S.home.type === 'villa' ? '36.000' : '18.000') + ' ₫/ngày, ~80% có khách).'
            : 'Đã tắt cho thuê lại.');
    }
    /** B7 (G-4.7): same local-mutation case as setSublet — the HTML biz
     * panel flips `b.open` in place (UI.biz L3937). The FS needs a server
     * action so the open/closed state persists and bizHour honours it. */
    bizToggleOpen() {
        const S = this.s;
        if (!S)
            return (0, exports.no)('State not initialized');
        if (!S.biz.owned)
            return (0, exports.no)('Bạn chưa có quán.');
        S.biz.open = !S.biz.open;
        return (0, exports.ok)(S.biz.open ? 'Quán đã mở cửa (6h–22h).' : 'Quán đã đóng cửa.');
    }
    activeOrder() {
        const S = this.s;
        if (!S)
            return null;
        return S.ship.orders.find(o => o.id === S.ship.active) || null;
    }
}
exports.Sim = Sim;
// ── Module constants used by Sim methods ────────────────────────────────────
const TET_DISHES = ['comcakho', 'xoica', 'bunca', 'canhchua'];
const WK_FRESH = ['rau', 'cachua', 'dua', 'ot', 'bi', 'caro', 'cachep', 'cadiec', 'catre', 'catram', 'caloc', 'cahoi', 'cavang'];
// (WEALTH_TAX lives in constants.ts now — the TIPS catalog quotes it, so
// the tax numbers and the tip text share one source of truth.)
// (HAG_SELL_MIN/MAX + HAG_BUY_MIN/SPAN live in constants.ts too.)
// P-QUEST: new chapter-1 order (c1 moved to the end).
const QUEST_CH1 = ['c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8'];
//# sourceMappingURL=simulation.js.map