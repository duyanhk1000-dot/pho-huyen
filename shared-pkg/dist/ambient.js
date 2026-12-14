"use strict";
// ============================================================================
// Ambient effects — PURE rules (no PIXI, no DOM, no asset imports).
// User order 2026-12-04 ("tạo bản có các hiệu ứng kia"): the 9 PixelFX
// effects, each only where it belongs. Recorded in
// ~/workspace/your_files/pixelfx-hieu-ung-thiet-ke.md.
//
//   fish-school : ONLY on DEEP water tiles (deepWaterTilesNear, inset=1 —
//                 a school centred on a rim tile spills onto the bank;
//                 falls back to plain water tiles only when no deep tile
//                 is near the player)
//   fireflies   : WHITE 1-2px, ONLY around the field (the 8 farm plots),
//                 NIGHT only
//   butterfly   : WHITE 1-2px, ONLY around the field, DAYTIME only
//   bird        : flying around the plaza (Z12)
//   leaves      : ONLY around tree trunks, autumn only
//   petals      : ONLY around tree trunks, spring only (+ pink tree leaves)
//   torch flame : REMOVED 2026-12-04 on the user's order ("sao lại để
//                 ngọn lửa trên cột đèn thế. Bỏ chức năng đó đi.") —
//                 lamp posts stay as plain props, no flame on them.
//                 Source sheets kept in ~/workspace/your_files/
//                 pixelfx-thu-hieu-ung/; nothing is bundled any more.
//   fog         : light full-screen morning overlay 05:00-08:00 (no user
//                 rule yet — sensible default)
//   fireworks   : GATE OFF by default (FIREWORKS_ENABLED) — the firing
//                 rule (Tet / festival nights) is the one open decision
//                 needing the user; do NOT make them fire every night.
//
// Fireflies/butterflies are code-drawn white dots (Texture.WHITE) — the
// round-3 sheets are blue butterflies / yellow fireflies, WRONG colours
// for the user's spec (white, 1-2px); a sprite sheet is the wrong tool
// for a 1px dot.
//
// Seasons (user order 2026-12-04 21:15 — REPLACES the 30-day
// xuân→hạ→thu→đông scheme): 15 game days per season, 60-day year,
// order from day 1: HẠ (summer, dry season, normal green trees) ->
// THU (autumn, yellow leaves) -> XUÂN (spring, cherry blossoms) ->
// MÙA MƯA (rainy season) -> repeat. The user's "1-15, 15-30, 30-45,
// 45-60" is read as 15-day blocks (1-15, 16-30, 31-45, 46-60):
// seasonForDay is the only place the length lives — change
// SEASON_DAYS and everything follows. Winter (Đông) is GONE — replaced
// by the rainy season; rainy-season trees stay normal green (like
// summer). Rain rates are per season (see below); the old "40% near
// the season change" rule is REMOVED.
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.LEAF_GLYPH_COUNT = exports.LEAF_PARTICLES_BANYAN = exports.LEAF_PARTICLES_TREE = exports.LEAF_FALL_MAX_S = exports.LEAF_FALL_MIN_S = exports.BANYAN_FALL_PX = exports.LEAF_FALL_PX = exports.LEAF_FALL_SWAY = exports.LEAF_FALL_RADIUS = exports.BIRD_ORBIT_RY = exports.BIRD_ORBIT_RX = exports.TEMPLE_CENTRE = exports.PLAZA_CENTRE = exports.FIELD_AMBIENT_RADIUS = exports.FARM_FIELD_CENTRE = exports.FIREWORKS_ENABLED = exports.CLOUD_SHARE = exports.FLOOD_RAIN_STREAK_DAYS = exports.RAINY_SEASON_RAIN_RATE = exports.SPRING_RAIN_RATE = exports.AUTUMN_RAIN_RATE = exports.SUMMER_RAIN_RATE = exports.YEAR_DAYS = exports.SEASONS = exports.SEASON_DAYS = void 0;
exports.seasonForDay = seasonForDay;
exports.dayInSeason = dayInSeason;
exports.rainChanceForDay = rainChanceForDay;
exports.rollSeasonWeather = rollSeasonWeather;
exports.isNightHour = isNightHour;
exports.isFireflyHour = isFireflyHour;
exports.isButterflyHour = isButterflyHour;
exports.clockWeatherIcon = clockWeatherIcon;
exports.isFogHour = isFogHour;
exports.birdMovingRight = birdMovingRight;
exports.birdFrameSet = birdFrameSet;
exports.treeLeafPalette = treeLeafPalette;
exports.waterTilesNear = waterTilesNear;
exports.deepWaterTilesNear = deepWaterTilesNear;
exports.pickSpots = pickSpots;
exports.leafSeed = leafSeed;
exports.leafParticle = leafParticle;
exports.leafFallCycle = leafFallCycle;
exports.leafSwayPx = leafSwayPx;
const world_js_1 = require("./world.js");
const constants_js_1 = require("./constants.js");
/** Game days per season (user order 2026-12-04 21:15: 15). */
exports.SEASON_DAYS = 15;
/** Seasons in year order; game day 1 is summer day 1. */
exports.SEASONS = [
    'summer',
    'autumn',
    'spring',
    'rainy',
];
/** Game days per year. */
exports.YEAR_DAYS = exports.SEASON_DAYS * exports.SEASONS.length;
/** Season of a game day (day = floor(clock/1440) + 1, 1-based). */
function seasonForDay(day) {
    const d = Number.isFinite(day) ? Math.max(1, Math.floor(day)) : 1;
    return exports.SEASONS[Math.floor((d - 1) / exports.SEASON_DAYS) % exports.SEASONS.length];
}
/** Day number inside its season (1-based). */
function dayInSeason(day) {
    const d = Number.isFinite(day) ? Math.max(1, Math.floor(day)) : 1;
    return ((d - 1) % exports.SEASON_DAYS) + 1;
}
// ── Season rain (user order 2026-12-04 21:15 — REPLACES the 19:33
// rules: summer 10%, 40% near the change, others 0%) ─────────────
// Per-season rain chance (share of WEATHER ROLLS that come up rain):
//   Hạ (summer, dry season) 20% | Thu (autumn) 15% |
//   Xuân (spring) 30% | Mùa mưa (rainy season) 60%.
// The Sim rolls every ~150–330 game minutes (wxNext), so over a long
// stretch ~20% of a summer's game time is rain, ~60% of the rainy
// season's. The rain SOUND needs no new code: the client audio engine
// already loops soft rain (white noise, bandpass 4200 Hz) whenever
// weather is 'rain' (ambientTargets rain 0.17, updateAmbient every
// frame) and fades it to 0 when the rain ends — verified by probe via
// the ?audiodebug=1 hook (gains().rain).
/** Rain chance in summer (Hạ, dry season, days 1–15). */
exports.SUMMER_RAIN_RATE = 0.2;
/** Rain chance in autumn (Thu, days 16–30). */
exports.AUTUMN_RAIN_RATE = 0.15;
/** Rain chance in spring (Xuân, days 31–45). */
exports.SPRING_RAIN_RATE = 0.3;
/** Rain chance in the rainy season (Mùa mưa, days 46–60). */
exports.RAINY_SEASON_RAIN_RATE = 0.6;
/** Share of weather rolls that come up rain on a game day. */
function rainChanceForDay(day) {
    switch (seasonForDay(day)) {
        case 'summer':
            return exports.SUMMER_RAIN_RATE;
        case 'autumn':
            return exports.AUTUMN_RAIN_RATE;
        case 'spring':
            return exports.SPRING_RAIN_RATE;
        case 'rainy':
            return exports.RAINY_SEASON_RAIN_RATE;
    }
}
// ── Flood rule (user order 2026-12-04 21:15, definition confirmed
// 2026-12-04 22:33) ─────────────────────────────────────────────────────
// "Cứ 3 ngày mưa liên tục sẽ gây ra ngập đường" — 3 consecutive rainy
// days flood the streets. A day counts as a RAINY day when it rained AT
// ALL during the day (flags.rainMin > 0) — the user confirmed "cứ 3
// ngày có mưa là ngập đường", so the earlier half-day rule is GONE.
// CONSEQUENCE (stated plainly, not hidden): with per-roll rain rates
// (~6 weather rolls a day) a day counts as rainy with probability
// 1-(1-p)^6 — summer ~74%, autumn ~62%, spring ~88%, rainy season
// ~99.6%. So floods happen OFTEN, even in the dry summer (a 3-day run
// lands roughly every few days in summer) and near-constantly in the
// rainy season. That is what the user ordered. The Sim accumulates the
// day's rain minutes in floodUpdate (flags.rainMin) and counts the
// streak in daily() (flags.rainStreak); both live in the save, so the
// streak survives a restart. Catch-up caveat: if one tick jumps several
// days, only the first boundary sees the accumulated minutes — the
// streak undercounts multi-day jumps (live play is exact).
/** Consecutive rainy days that flood the streets. */
exports.FLOOD_RAIN_STREAK_DAYS = 3;
/** Share of NON-rain weather rolls that are cloudy (keeps some cloudy
 *  days — without it every dry roll would be pure sun). */
exports.CLOUD_SHARE = 0.25;
/**
 * One weather roll for a game day: rain with the season's chance, else
 * cloud (CLOUD_SHARE of the dry remainder), else sun. Pure — the Sim
 * passes its one rnd() draw. This REPLACES the old HTML Markov chain for
 * the rain decision (user order: exact per-season rain rates — the HTML
 * chain rained ~18% of the time in EVERY season); the roll cadence
 * (wxNext ri(150,330)) is unchanged. The flood no longer accumulates
 * from rain (see FLOOD_RAIN_STREAK_DAYS): the streets flood only after
 * 3 consecutive rainy days, counted in Sim.daily().
 */
function rollSeasonWeather(day, r) {
    const rainP = rainChanceForDay(day);
    if (r < rainP)
        return 'rain';
    return r < rainP + (1 - rainP) * exports.CLOUD_SHARE ? 'cloud' : 'sun';
}
// ── Time gates (mirrors Sim.isNight: hour < 5.5 || hour >= 19) ─────────────
/** Night hours, same definition as Sim.isNight() (simulation.ts). */
function isNightHour(hour) {
    return hour < 5.5 || hour >= 19;
}
/** Fireflies fly only at night. */
function isFireflyHour(hour) {
    return isNightHour(hour);
}
/** Butterflies fly only in daylight. */
function isButterflyHour(hour) {
    return !isNightHour(hour);
}
/**
 * HUD clock weather icon (user order 2026-12-04: "tối sẽ ko có hình mặt
 * trời, có thể để hình mặt trăng"). At night the sun is replaced by a
 * moon — weather 'sun' never shows a ☀️ after dark. Rain/cloud keep
 * their own icons (they are not a sun); an unknown weather falls back
 * to sun by day, moon by night. Uses the same night boundary as
 * Sim.isNight() (h < 5.5 || h >= 19).
 */
function clockWeatherIcon(weather, hour) {
    if (weather === 'rain')
        return '🌧️';
    if (weather === 'cloud')
        return '⛅';
    return isNightHour(hour) ? '🌙' : '☀️';
}
/** Morning fog window (game hours). */
function isFogHour(hour) {
    return hour >= 5 && hour < 8;
}
// ── Fireworks gate ──────────────────────────────────────────────────────────
/**
 * Fireworks firing rule — OPEN DECISION, default OFF. The user has not
 * said when fireworks should fire (Tet / festival nights are the guess);
 * until he does, the burst code exists but never runs. Flip this one
 * constant when the rule is decided — do not wire fireworks to every night.
 */
exports.FIREWORKS_ENABLED = false;
// ── Places ──────────────────────────────────────────────────────────────────
/** Centre of the 8 farm plots (Z00 tiles x 4..10, y 4/7) — the "field". */
exports.FARM_FIELD_CENTRE = { x: 7.5, y: 5.5 };
/** Fireflies/butterflies stay within this many tiles of the field centre. */
exports.FIELD_AMBIENT_RADIUS = 4;
/** Plaza centre (Z12 origin (32,12) + local (8,6)) — the birds' orbit. */
exports.PLAZA_CENTRE = { x: 40, y: 18 };
/** Temple centre (Z25 origin (80,24) + local (8,6)) — the second bird
 *  orbit (2026-12-06 v7): birds fly over the temple grounds too.
 *  v8 (2026-12-06): the temple area is Z25 + Z35, so the centre moves
 *  to the Z25/Z35 boundary (y=36) — the middle of the combined
 *  complex — and the orbit (RX 4.5 / RY 2.5) now spans both zones. */
exports.TEMPLE_CENTRE = { x: 88, y: 36 };
/** Bird orbit radii in tiles (y smaller: the 2:1 projection foreshortens). */
exports.BIRD_ORBIT_RX = 4.5;
exports.BIRD_ORBIT_RY = 2.5;
/**
 * Bird facing on the plaza orbit (user order 2026-12-04 21:21 — "bay
 * giật lùi"). The orbit is wx = PLAZA_CENTRE.x + RX·cos(a),
 * wy = PLAZA_CENTRE.y + RY·sin(a), and the screen projection is 2:1,
 * sx = (wx − wy)·16, so the SCREEN-x velocity is
 * dsx/dt ∝ −RX·sin(a) − RY·cos(a). The old client test (sin(a) < 0) was
 * the WORLD-x velocity and faced the bird backwards for ~16% of the
 * orbit (a ∈ (2.635,3.142) and (5.776,6.283)), flipping at the wrong
 * moments. The sheet birds face RIGHT (head + yellow beak on the
 * right, tail on the left — verified 2026-12-04 from
 * bird-ambient.png frame 0, cropped 4x: beak at the right edge), so
 * moving right uses the BASE frames and moving left the mirrored ones.
 * The old code assumed the sheet faced left and had the sets swapped,
 * so every bird flew facing away from its motion (phone probe
 * 2026-12-04, 8/8 observations backwards).
 */
function birdMovingRight(a) {
    return -exports.BIRD_ORBIT_RX * Math.sin(a) - exports.BIRD_ORBIT_RY * Math.cos(a) > 0;
}
/**
 * Which bird frame set to draw for a travel direction. The sheet birds
 * face RIGHT, so a bird moving right draws the base frames and a bird
 * moving left draws the mirrored frames (mirrored once at load time by
 * the client). Pure, so the mapping is unit-testable — the visual
 * direction itself can only be confirmed by viewing the sheet / a probe.
 */
function birdFrameSet(movingRight) {
    return movingRight ? 'base' : 'mirrored';
}
const SUMMER_PALETTES = [
    { dark: '#2d6e3a', mid: '#3f8f4a', light: '#58ad5c' },
    { dark: '#32773e', mid: '#4a9a52', light: '#6bbb64' },
    { dark: '#4b7a2a', mid: '#6a9a3a', light: '#8abb4e' },
];
const SPRING_PALETTES = [
    { dark: '#c95a7e', mid: '#e78aa8', light: '#f2a9c0' },
    { dark: '#d45f86', mid: '#ec93ae', light: '#f6b3c6' },
    { dark: '#bd5278', mid: '#e0809f', light: '#efa2b8' },
];
const AUTUMN_PALETTES = [
    { dark: '#a8760e', mid: '#d9a41f', light: '#f2c94c' },
    { dark: '#b07d10', mid: '#e0aa24', light: '#f5cf55' },
    { dark: '#9c6d0c', mid: '#cf9a1a', light: '#eec243' },
];
/**
 * Leaf palette for a tree variant (0..2) in a season. Summer returns the
 * game's existing greens (unchanged); spring is pink, autumn is yellow;
 * the rainy season keeps the summer greens (normal green trees — the
 * user gave the rainy season no leaf rule, and it is not winter).
 */
function treeLeafPalette(season, variant) {
    const v = ((Math.floor(variant) % 3) + 3) % 3;
    switch (season) {
        case 'spring':
            return SPRING_PALETTES[v];
        case 'summer':
            return SUMMER_PALETTES[v];
        case 'autumn':
            return AUTUMN_PALETTES[v];
        case 'rainy':
            return SUMMER_PALETTES[v];
    }
}
// ── Water spots (fish) ──────────────────────────────────────────────────────
/**
 * Water tiles whose centre is within `r` tiles of (x, y). The lake (Z22)
 * and the pond (Z01 Ao Sen) are the only water; an empty list means the
 * player is nowhere near water and no fish spawn.
 */
function waterTilesNear(x, y, r) {
    const out = [];
    const tx = Math.floor(x);
    const ty = Math.floor(y);
    const rr = Math.max(0, Math.floor(r));
    for (let dy = -rr; dy <= rr; dy++) {
        for (let dx = -rr; dx <= rr; dx++) {
            const cx = tx + dx;
            const cy = ty + dy;
            if (Math.hypot(cx + 0.5 - x, cy + 0.5 - y) > r)
                continue;
            if ((0, world_js_1.isWaterTile)(cx, cy))
                out.push({ x: cx, y: cy });
        }
    }
    return out;
}
/**
 * DEEP water tiles near (x, y) — water tiles whose whole `inset`
 * neighbourhood is also water (inset=1: all 8 neighbours). Fish spots
 * come from here first: a school centred on a rim tile spills its
 * 136x80px frame onto the grass/bank (user order 2026-12-04 21:17 —
 * "cá ở 2 hồ đang để hơi nhiều... bị đè cả lên trên bờ"), while a
 * school centred on a deep tile stays inside the water. Both lakes
 * have deep tiles (Z01 Ao Sen 19, Z22 Hồ Trung Tâm 13), so the
 * caller's fallback to plain waterTilesNear() only fires when the
 * player is near water but no deep tile is in range. inset=0 is plain
 * waterTilesNear().
 */
function deepWaterTilesNear(x, y, r, inset = 1) {
    const out = [];
    const tx = Math.floor(x);
    const ty = Math.floor(y);
    const rr = Math.max(0, Math.floor(r));
    const ins = Math.max(0, Math.floor(inset));
    for (let dy = -rr; dy <= rr; dy++) {
        for (let dx = -rr; dx <= rr; dx++) {
            const cx = tx + dx;
            const cy = ty + dy;
            if (Math.hypot(cx + 0.5 - x, cy + 0.5 - y) > r)
                continue;
            if (!(0, world_js_1.isWaterTile)(cx, cy))
                continue;
            let deep = true;
            for (let oy = -ins; oy <= ins && deep; oy++) {
                for (let ox = -ins; ox <= ins; ox++) {
                    if (ox === 0 && oy === 0)
                        continue;
                    if (!(0, world_js_1.isWaterTile)(cx + ox, cy + oy)) {
                        deep = false;
                        break;
                    }
                }
            }
            if (deep)
                out.push({ x: cx, y: cy });
        }
    }
    return out;
}
/**
 * Deterministically pick up to `count` distinct tiles from a list
 * (seeded mulberry — same seed, same spots, so fish don't jump around
 * every frame; re-pick only when the seed changes).
 */
function pickSpots(tiles, count, seed) {
    if (tiles.length === 0 || count <= 0)
        return [];
    const rnd = (0, constants_js_1.mulberry)(seed >>> 0);
    const pool = [...tiles];
    const out = [];
    while (pool.length > 0 && out.length < count) {
        const i = Math.floor(rnd() * pool.length);
        out.push(pool.splice(i, 1)[0]);
    }
    return out;
}
// ── Falling leaves / petals (user order 2026-12-04 14:13) ────────────────
// The first build drew the whole 320x155 sheet frame at each tree, so
// petals/leaves blanketed the whole screen. Now each particle is ONE
// glyph spawned at its own tree's canopy, falling straight down to the
// ground below it, with only a small sway. Constants + fall math live
// here (pure, node-testable); the client only places sprites.
/** Spawn offset from the trunk, tiles — the fall column is ~1 tile wide. */
exports.LEAF_FALL_RADIUS = 0.5;
/** Horizontal sway amplitude, tiles (a fraction of a tile). */
exports.LEAF_FALL_SWAY = 0.2;
/** Canopy -> ground fall distance, screen px (p_tree sprite 32x44, leaf
 * blob top y≈8 -> 36px; p_banyan 96x88, blob top y≈10 -> 78px). */
exports.LEAF_FALL_PX = 36;
exports.BANYAN_FALL_PX = 78;
/** Fall duration range, seconds (per particle, from its seed). */
exports.LEAF_FALL_MIN_S = 3;
exports.LEAF_FALL_MAX_S = 5;
/** Particles per tree (ordinary / banyan). */
exports.LEAF_PARTICLES_TREE = 3;
exports.LEAF_PARTICLES_BANYAN = 5;
/** Glyphs per leaf/petal atlas (prep-leaf-glyphs.py). */
exports.LEAF_GLYPH_COUNT = 8;
/** Deterministic uint32 seed for one (tree, slot) particle. */
function leafSeed(x, y, slot) {
    const hx = (Math.floor(x) * 73856093) >>> 0;
    const hy = (Math.floor(y) * 19349663) >>> 0;
    const hs = (Math.floor(slot) * 83492791) >>> 0;
    return (hx ^ hy ^ hs) >>> 0;
}
/**
 * Deterministic particle state from a seed (mulberry stream — same seed,
 * same particle, so a tree's petals don't jump around every frame).
 * The spawn offset is projected onto the |dx|+|dy| <= RADIUS diamond so
 * the particle starts inside the canopy blob (24px wide on screen), not
 * at a far corner of the square.
 */
function leafParticle(seed, glyphCount) {
    const rnd = (0, constants_js_1.mulberry)(seed >>> 0);
    const gc = Math.max(1, Math.floor(glyphCount));
    let dx = (rnd() * 2 - 1) * exports.LEAF_FALL_RADIUS;
    let dy = (rnd() * 2 - 1) * exports.LEAF_FALL_RADIUS;
    const m = Math.abs(dx) + Math.abs(dy);
    if (m > exports.LEAF_FALL_RADIUS) {
        const s = exports.LEAF_FALL_RADIUS / m;
        dx *= s;
        dy *= s;
    }
    return {
        dx,
        dy,
        duration: exports.LEAF_FALL_MIN_S + rnd() * (exports.LEAF_FALL_MAX_S - exports.LEAF_FALL_MIN_S),
        glyph: Math.floor(rnd() * gc),
        phase: rnd() * Math.PI * 2,
        rot: (rnd() * 2 - 1) * 0.5,
    };
}
/**
 * Fall progress for a particle age (seconds): wraps at the duration, so
 * a particle that reaches the ground respawns at the canopy. Returns the
 * 0..1 progress and how far it has dropped in screen px (0..canopyPx).
 */
function leafFallCycle(ageSec, durationSec, canopyPx) {
    const d = Number.isFinite(durationSec) && durationSec > 0
        ? durationSec
        : exports.LEAF_FALL_MIN_S;
    const a = Number.isFinite(ageSec) ? Math.max(0, ageSec) : 0;
    const progress = (a % d) / d;
    return { progress, dropPx: progress * Math.max(0, canopyPx) };
}
/**
 * Horizontal sway in screen px at a particle age (bounded by
 * ±LEAF_FALL_SWAY tiles = ±3.2px; 1 world tile is 16px on screen x).
 */
function leafSwayPx(ageSec, phase) {
    const a = Number.isFinite(ageSec) ? Math.max(0, ageSec) : 0;
    return exports.LEAF_FALL_SWAY * 16 * Math.sin(a * 0.9 + phase);
}
//# sourceMappingURL=ambient.js.map