"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ============================================================================
// Ambient effects — pure rules (shared/src/ambient.ts).
//   - seasons (user order 2026-12-04 21:15): 15 game days each, summer ->
//     autumn -> spring -> rainy season, day 1 = summer; year = 60 days,
//     wraps (day 61 = summer again); rain 20% / 15% / 30% / 60%;
//   - tree leaf palettes: summer = the game's existing greens, spring
//     pink, autumn yellow, rainy season green like summer;
//   - flood: 3 consecutive rainy days (a day counts when rain covered at
//     least half of it) flood the streets (Sim.daily, tested Sim-side in
//     season-flood.test.ts);
//   - time gates: night = Sim.isNight (h < 5.5 || h >= 19); fog 05:00-08:00;
//   - fireworks gate OFF by default (open decision);
//   - water spots: only real water tiles (Z22 lake + Z01 pond), picked
//     deterministically by seed.
// Run: npm test (in packages/shared).
// ============================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const ambient_js_1 = require("../src/ambient.js");
const constants_js_1 = require("../src/constants.js");
const world_js_1 = require("../src/world.js");
(0, node_test_1.test)('seasons: 15 days each, summer first, year wraps at 61', () => {
    strict_1.default.equal(ambient_js_1.SEASON_DAYS, 15);
    strict_1.default.equal(ambient_js_1.YEAR_DAYS, 60);
    strict_1.default.equal((0, ambient_js_1.seasonForDay)(1), 'summer');
    strict_1.default.equal((0, ambient_js_1.seasonForDay)(15), 'summer');
    strict_1.default.equal((0, ambient_js_1.seasonForDay)(16), 'autumn');
    strict_1.default.equal((0, ambient_js_1.seasonForDay)(30), 'autumn');
    strict_1.default.equal((0, ambient_js_1.seasonForDay)(31), 'spring');
    strict_1.default.equal((0, ambient_js_1.seasonForDay)(45), 'spring');
    strict_1.default.equal((0, ambient_js_1.seasonForDay)(46), 'rainy');
    strict_1.default.equal((0, ambient_js_1.seasonForDay)(60), 'rainy');
    strict_1.default.equal((0, ambient_js_1.seasonForDay)(61), 'summer');
    strict_1.default.equal((0, ambient_js_1.seasonForDay)(121), 'summer');
    strict_1.default.equal((0, ambient_js_1.dayInSeason)(1), 1);
    strict_1.default.equal((0, ambient_js_1.dayInSeason)(15), 15);
    strict_1.default.equal((0, ambient_js_1.dayInSeason)(16), 1);
    strict_1.default.equal((0, ambient_js_1.dayInSeason)(45), 15);
    strict_1.default.equal((0, ambient_js_1.dayInSeason)(60), 15);
    strict_1.default.equal((0, ambient_js_1.dayInSeason)(0), 1);
    strict_1.default.equal((0, ambient_js_1.seasonForDay)(0), 'summer');
});
(0, node_test_1.test)('tree leaves: summer greens unchanged, spring pink, autumn yellow, rainy green like summer', () => {
    const summer = (0, ambient_js_1.treeLeafPalette)('summer', 0);
    strict_1.default.deepEqual(summer, { dark: '#2d6e3a', mid: '#3f8f4a', light: '#58ad5c' });
    const spring = (0, ambient_js_1.treeLeafPalette)('spring', 0);
    strict_1.default.ok(spring.mid.toLowerCase().includes('e78') || spring.mid.startsWith('#e'));
    strict_1.default.equal((0, ambient_js_1.treeLeafPalette)('spring', 1)?.mid, '#ec93ae');
    const autumn = (0, ambient_js_1.treeLeafPalette)('autumn', 0);
    strict_1.default.equal(autumn.mid, '#d9a41f');
    // Rainy season: normal green trees, same palettes as summer.
    strict_1.default.deepEqual((0, ambient_js_1.treeLeafPalette)('rainy', 0), summer);
    strict_1.default.deepEqual((0, ambient_js_1.treeLeafPalette)('rainy', 2), (0, ambient_js_1.treeLeafPalette)('summer', 2));
    // variant wraps
    strict_1.default.deepEqual((0, ambient_js_1.treeLeafPalette)('summer', 3), (0, ambient_js_1.treeLeafPalette)('summer', 0));
});
(0, node_test_1.test)('time gates mirror Sim.isNight (h < 5.5 || h >= 19)', () => {
    strict_1.default.equal((0, ambient_js_1.isNightHour)(0), true);
    strict_1.default.equal((0, ambient_js_1.isNightHour)(5.4), true);
    strict_1.default.equal((0, ambient_js_1.isNightHour)(5.5), false);
    strict_1.default.equal((0, ambient_js_1.isNightHour)(12), false);
    strict_1.default.equal((0, ambient_js_1.isNightHour)(18.9), false);
    strict_1.default.equal((0, ambient_js_1.isNightHour)(19), true);
    strict_1.default.equal((0, ambient_js_1.isNightHour)(23), true);
    strict_1.default.equal((0, ambient_js_1.isFireflyHour)(22), true);
    strict_1.default.equal((0, ambient_js_1.isFireflyHour)(12), false);
    strict_1.default.equal((0, ambient_js_1.isButterflyHour)(12), true);
    strict_1.default.equal((0, ambient_js_1.isButterflyHour)(22), false);
    strict_1.default.equal((0, ambient_js_1.isFogHour)(4.9), false);
    strict_1.default.equal((0, ambient_js_1.isFogHour)(5), true);
    strict_1.default.equal((0, ambient_js_1.isFogHour)(7.9), true);
    strict_1.default.equal((0, ambient_js_1.isFogHour)(8), false);
    strict_1.default.equal((0, ambient_js_1.isFogHour)(12), false);
});
(0, node_test_1.test)('fireworks gate is OFF by default (open decision)', () => {
    strict_1.default.equal(ambient_js_1.FIREWORKS_ENABLED, false);
});
(0, node_test_1.test)('places: field is the 8 farm plots, plaza is Z12 centre', () => {
    strict_1.default.deepEqual(ambient_js_1.FARM_FIELD_CENTRE, { x: 7.5, y: 5.5 });
    strict_1.default.equal(ambient_js_1.FIELD_AMBIENT_RADIUS, 4);
    strict_1.default.deepEqual(ambient_js_1.PLAZA_CENTRE, { x: 40, y: 18 });
    strict_1.default.ok(ambient_js_1.BIRD_ORBIT_RX > 0 && ambient_js_1.BIRD_ORBIT_RY > 0);
});
(0, node_test_1.test)('water spots: only real water tiles, none on land', () => {
    // Z22 lake centre (world 40,30 is inside the lake ellipse).
    const lake = (0, ambient_js_1.waterTilesNear)(40, 30, 3);
    strict_1.default.ok(lake.length > 0, 'lake has water tiles');
    strict_1.default.ok(lake.every((t) => t.x >= 36 && t.x <= 44 && t.y >= 27 && t.y <= 33));
    // Z01 pond centre (world 24,6 is inside the Ao Sen ellipse).
    const pond = (0, ambient_js_1.waterTilesNear)(24, 6, 3);
    strict_1.default.ok(pond.length > 0, 'pond has water tiles');
    // Dry land: the plaza has no water.
    strict_1.default.deepEqual((0, ambient_js_1.waterTilesNear)(40, 18, 3), []);
    strict_1.default.deepEqual((0, ambient_js_1.waterTilesNear)(7.5, 5.5, 3), []);
});
(0, node_test_1.test)('deep water spots: inset=1 tiles only, both lakes have them (fish fix 2026-12-04 21:17)', () => {
    // A school centred on a rim tile spills its 136x80px frame onto the
    // bank; deep tiles (all 8 neighbours water) keep it inside the lake.
    const pond = (0, ambient_js_1.deepWaterTilesNear)(24, 6, 8);
    const lake = (0, ambient_js_1.deepWaterTilesNear)(40, 31, 8);
    strict_1.default.equal(pond.length, 19, 'Z01 Ao Sen deep tiles');
    strict_1.default.equal(lake.length, 13, 'Z22 Ho Trung Tam deep tiles');
    for (const t of [...pond, ...lake]) {
        strict_1.default.ok((0, world_js_1.isWaterTile)(t.x, t.y), 'deep tile is water');
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                strict_1.default.ok((0, world_js_1.isWaterTile)(t.x + dx, t.y + dy), `neighbour (${dx},${dy}) of deep tile (${t.x},${t.y}) is water`);
            }
        }
    }
    // Deep is a subset of plain water near the same point.
    const plain = (0, ambient_js_1.waterTilesNear)(24, 6, 8);
    strict_1.default.ok(pond.length < plain.length);
    strict_1.default.ok(pond.every((t) => plain.some((p) => p.x === t.x && p.y === t.y)));
    // inset=0 is plain water; dry land has no deep tiles.
    strict_1.default.deepEqual((0, ambient_js_1.deepWaterTilesNear)(24, 6, 8, 0), plain);
    strict_1.default.deepEqual((0, ambient_js_1.deepWaterTilesNear)(40, 18, 3), []);
});
(0, node_test_1.test)('bird facing: screen-x velocity, not world-x (bird fix 2026-12-04 21:21)', () => {
    // dsx/dt ∝ −RX·sin(a) − RY·cos(a); the old sin(a) < 0 test faced the
    // bird backwards for ~16% of the orbit. Boundaries at a ≈ 2.634 and
    // 5.776 (not π and 2π).
    strict_1.default.equal((0, ambient_js_1.birdMovingRight)(0), false); // rightmost point, heads -wy
    strict_1.default.equal((0, ambient_js_1.birdMovingRight)(Math.PI / 2), false); // bottom, heads -wx
    strict_1.default.equal((0, ambient_js_1.birdMovingRight)(Math.PI), true); // leftmost point, heads +wy
    strict_1.default.equal((0, ambient_js_1.birdMovingRight)((3 * Math.PI) / 2), true); // top, heads +wx
    // The two intervals the old test got backwards:
    strict_1.default.equal((0, ambient_js_1.birdMovingRight)(2.7), true); // old: false (sin > 0)
    strict_1.default.equal((0, ambient_js_1.birdMovingRight)(3.0), true); // old: false
    strict_1.default.equal((0, ambient_js_1.birdMovingRight)(5.9), false); // old: true (sin < 0)
    strict_1.default.equal((0, ambient_js_1.birdMovingRight)(6.0), false); // old: true
    // Just inside the old boundaries the new test agrees with the old one.
    strict_1.default.equal((0, ambient_js_1.birdMovingRight)(3.2), true);
    strict_1.default.equal((0, ambient_js_1.birdMovingRight)(5.7), true);
});
(0, node_test_1.test)('bird frame set: base faces right, mirrored faces left (bird fix 2026-12-04)', () => {
    // The sheet birds face RIGHT (head + yellow beak on the right —
    // verified from bird-ambient.png frame 0), so a bird moving right
    // draws the base frames and a bird moving left the mirrored ones.
    // The old mapping had this swapped: movingRight picked the mirrored
    // set, so every bird flew facing away from its motion (phone probe
    // 2026-12-04, 8/8 observations backwards). birdMovingRight itself is
    // unchanged — only which set a direction picks.
    strict_1.default.equal((0, ambient_js_1.birdFrameSet)(true), 'base');
    strict_1.default.equal((0, ambient_js_1.birdFrameSet)(false), 'mirrored');
    // End to end through the direction function: at the leftmost point
    // the bird heads right and must show the base (right-facing) set;
    // at the rightmost point it heads left and must show the mirror.
    strict_1.default.equal((0, ambient_js_1.birdFrameSet)((0, ambient_js_1.birdMovingRight)(Math.PI)), 'base');
    strict_1.default.equal((0, ambient_js_1.birdFrameSet)((0, ambient_js_1.birdMovingRight)(0)), 'mirrored');
});
(0, node_test_1.test)('pickSpots: deterministic per seed, distinct, capped by list size', () => {
    const tiles = [
        { x: 1, y: 1 },
        { x: 2, y: 2 },
        { x: 3, y: 3 },
        { x: 4, y: 4 },
        { x: 5, y: 5 },
    ];
    strict_1.default.deepEqual((0, ambient_js_1.pickSpots)(tiles, 2, 99), (0, ambient_js_1.pickSpots)(tiles, 2, 99));
    const picked = (0, ambient_js_1.pickSpots)(tiles, 3, 7);
    strict_1.default.equal(picked.length, 3);
    strict_1.default.equal(new Set(picked.map((t) => `${t.x},${t.y}`)).size, 3);
    strict_1.default.equal((0, ambient_js_1.pickSpots)(tiles, 99, 7).length, 5);
    strict_1.default.deepEqual((0, ambient_js_1.pickSpots)([], 2, 7), []);
    strict_1.default.deepEqual((0, ambient_js_1.pickSpots)(tiles, 0, 7), []);
});
(0, node_test_1.test)('falling leaves/petals: one glyph per tree, canopy->ground, ~1 tile wide', () => {
    // Constants (user order 2026-12-04 14:13: small canopy->ground strip
    // per tree, not a screen-wide cloud).
    strict_1.default.equal(ambient_js_1.LEAF_FALL_RADIUS, 0.5);
    strict_1.default.equal(ambient_js_1.LEAF_FALL_SWAY, 0.2);
    strict_1.default.equal(ambient_js_1.LEAF_FALL_PX, 36);
    strict_1.default.equal(ambient_js_1.BANYAN_FALL_PX, 78);
    strict_1.default.equal(ambient_js_1.LEAF_FALL_MIN_S, 3);
    strict_1.default.equal(ambient_js_1.LEAF_FALL_MAX_S, 5);
    strict_1.default.equal(ambient_js_1.LEAF_PARTICLES_TREE, 3);
    strict_1.default.equal(ambient_js_1.LEAF_PARTICLES_BANYAN, 5);
    strict_1.default.equal(ambient_js_1.LEAF_GLYPH_COUNT, 8);
    // Seeds: distinct per (tree, slot), deterministic.
    strict_1.default.notEqual((0, ambient_js_1.leafSeed)(40, 10, 0), (0, ambient_js_1.leafSeed)(40, 10, 1));
    strict_1.default.notEqual((0, ambient_js_1.leafSeed)(40, 10, 0), (0, ambient_js_1.leafSeed)(41, 10, 0));
    strict_1.default.equal((0, ambient_js_1.leafSeed)(40, 10, 0), (0, ambient_js_1.leafSeed)(40, 10, 0));
    // Every particle stays inside the fall column for every seed.
    for (let i = 0; i < 200; i++) {
        const seed = i * 7919 + 13;
        const st = (0, ambient_js_1.leafParticle)(seed, ambient_js_1.LEAF_GLYPH_COUNT);
        strict_1.default.ok(Math.abs(st.dx) <= ambient_js_1.LEAF_FALL_RADIUS, `dx ${st.dx}`);
        strict_1.default.ok(Math.abs(st.dy) <= ambient_js_1.LEAF_FALL_RADIUS, `dy ${st.dy}`);
        strict_1.default.ok(Math.abs(st.dx) + Math.abs(st.dy) <= ambient_js_1.LEAF_FALL_RADIUS + 1e-9, `spawn inside canopy diamond: |dx|+|dy| = ${Math.abs(st.dx) + Math.abs(st.dy)}`);
        strict_1.default.ok(st.duration >= ambient_js_1.LEAF_FALL_MIN_S && st.duration <= ambient_js_1.LEAF_FALL_MAX_S);
        strict_1.default.ok(st.glyph >= 0 && st.glyph < ambient_js_1.LEAF_GLYPH_COUNT);
        strict_1.default.ok(st.phase >= 0 && st.phase < Math.PI * 2);
        strict_1.default.ok(st.rot >= -0.5 && st.rot <= 0.5);
        // Same seed -> same particle (no jumping around).
        strict_1.default.deepEqual((0, ambient_js_1.leafParticle)(seed, ambient_js_1.LEAF_GLYPH_COUNT), st);
        // Sway stays small at every age.
        for (const age of [0, 1, 2.5, 7, 13.7]) {
            strict_1.default.ok(Math.abs((0, ambient_js_1.leafSwayPx)(age, st.phase)) <= ambient_js_1.LEAF_FALL_SWAY * 16 + 1e-9);
        }
    }
    // Fall cycle: starts at the canopy, reaches the ground at the duration,
    // wraps (respawns at the canopy).
    strict_1.default.deepEqual((0, ambient_js_1.leafFallCycle)(0, 4, 36), { progress: 0, dropPx: 0 });
    strict_1.default.deepEqual((0, ambient_js_1.leafFallCycle)(2, 4, 36), { progress: 0.5, dropPx: 18 });
    strict_1.default.deepEqual((0, ambient_js_1.leafFallCycle)(4, 4, 36), { progress: 0, dropPx: 0 });
    strict_1.default.deepEqual((0, ambient_js_1.leafFallCycle)(9, 4, 78), { progress: 0.25, dropPx: 19.5 });
    strict_1.default.deepEqual((0, ambient_js_1.leafFallCycle)(-1, 4, 36), { progress: 0, dropPx: 0 });
    strict_1.default.equal((0, ambient_js_1.leafSwayPx)(0, 0), 0);
    // Max horizontal extent from the trunk: spawn diamond (<=0.5 tiles) +
    // sway (<=0.2 tiles) < 1 tile — the fall column is narrow by rule.
    strict_1.default.ok(ambient_js_1.LEAF_FALL_RADIUS + ambient_js_1.LEAF_FALL_SWAY < 1);
});
(0, node_test_1.test)('season rain (user order 2026-12-04 21:15): summer 20%, autumn 15%, spring 30%, rainy season 60%', () => {
    strict_1.default.equal(ambient_js_1.SUMMER_RAIN_RATE, 0.2);
    strict_1.default.equal(ambient_js_1.AUTUMN_RAIN_RATE, 0.15);
    strict_1.default.equal(ambient_js_1.SPRING_RAIN_RATE, 0.3);
    strict_1.default.equal(ambient_js_1.RAINY_SEASON_RAIN_RATE, 0.6);
    // Summer (days 1-15, dry season): 20%.
    for (const d of [1, 8, 15])
        strict_1.default.equal((0, ambient_js_1.rainChanceForDay)(d), 0.2, 'summer day ' + d);
    // Autumn (days 16-30): 15%.
    for (const d of [16, 22, 30])
        strict_1.default.equal((0, ambient_js_1.rainChanceForDay)(d), 0.15, 'autumn day ' + d);
    // Spring (days 31-45): 30%.
    for (const d of [31, 38, 45])
        strict_1.default.equal((0, ambient_js_1.rainChanceForDay)(d), 0.3, 'spring day ' + d);
    // Rainy season (days 46-60): 60%.
    for (const d of [46, 53, 60])
        strict_1.default.equal((0, ambient_js_1.rainChanceForDay)(d), 0.6, 'rainy day ' + d);
    // Next year repeats: day 61 is summer again.
    strict_1.default.equal((0, ambient_js_1.rainChanceForDay)(61), 0.2);
    strict_1.default.equal((0, ambient_js_1.rainChanceForDay)(75), 0.2);
    strict_1.default.equal((0, ambient_js_1.rainChanceForDay)(76), 0.15);
    strict_1.default.equal((0, ambient_js_1.rainChanceForDay)(106), 0.6);
    strict_1.default.equal((0, ambient_js_1.rainChanceForDay)(120), 0.6);
    strict_1.default.equal((0, ambient_js_1.rainChanceForDay)(121), 0.2);
});
(0, node_test_1.test)('season weather roll: rain at the season rate, else cloud/sun split', () => {
    // Summer day (day 5, rain 20%): r < 0.20 rains; the dry remainder
    // splits cloud (25%) / sun (75%) — cloud band ends at
    // 0.20 + 0.80*0.25 = 0.40.
    strict_1.default.equal((0, ambient_js_1.rollSeasonWeather)(5, 0), 'rain');
    strict_1.default.equal((0, ambient_js_1.rollSeasonWeather)(5, 0.199), 'rain');
    strict_1.default.equal((0, ambient_js_1.rollSeasonWeather)(5, 0.2), 'cloud');
    strict_1.default.equal((0, ambient_js_1.rollSeasonWeather)(5, 0.399), 'cloud');
    strict_1.default.equal((0, ambient_js_1.rollSeasonWeather)(5, 0.4), 'sun');
    strict_1.default.equal((0, ambient_js_1.rollSeasonWeather)(5, 0.99), 'sun');
    // Rainy-season day (day 50, rain 60%): cloud band ends at
    // 0.60 + 0.40*0.25 = 0.70.
    strict_1.default.equal((0, ambient_js_1.rollSeasonWeather)(50, 0.599), 'rain');
    strict_1.default.equal((0, ambient_js_1.rollSeasonWeather)(50, 0.6), 'cloud');
    strict_1.default.equal((0, ambient_js_1.rollSeasonWeather)(50, 0.699), 'cloud');
    strict_1.default.equal((0, ambient_js_1.rollSeasonWeather)(50, 0.7), 'sun');
    // Autumn day (day 20, rain 15%): cloud band ends at
    // 0.15 + 0.85*0.25 = 0.3625.
    strict_1.default.equal((0, ambient_js_1.rollSeasonWeather)(20, 0.149), 'rain');
    strict_1.default.equal((0, ambient_js_1.rollSeasonWeather)(20, 0.15), 'cloud');
    strict_1.default.equal((0, ambient_js_1.rollSeasonWeather)(20, 0.362), 'cloud');
    strict_1.default.equal((0, ambient_js_1.rollSeasonWeather)(20, 0.363), 'sun');
    // Statistical check (seeded): ~20% rain in summer, ~60% in the rainy
    // season, ~15% in autumn, ~30% in spring.
    const frac = (day, n) => {
        const rnd = (0, constants_js_1.mulberry)(1234567);
        let rain = 0;
        for (let i = 0; i < n; i++)
            if ((0, ambient_js_1.rollSeasonWeather)(day, rnd()) === 'rain')
                rain++;
        return rain / n;
    };
    const summer = frac(5, 20000);
    strict_1.default.ok(summer > 0.18 && summer < 0.22, `summer rain share ${summer} should be ~0.20`);
    const rainy = frac(50, 20000);
    strict_1.default.ok(rainy > 0.58 && rainy < 0.62, `rainy-season rain share ${rainy} should be ~0.60`);
    const autumn = frac(20, 20000);
    strict_1.default.ok(autumn > 0.13 && autumn < 0.17, `autumn rain share ${autumn} should be ~0.15`);
    const spring = frac(35, 20000);
    strict_1.default.ok(spring > 0.28 && spring < 0.32, `spring rain share ${spring} should be ~0.30`);
    strict_1.default.equal(ambient_js_1.CLOUD_SHARE, 0.25);
});
(0, node_test_1.test)('flood rule constants (user orders 2026-12-04 21:15 + 22:33): 3 rainy days, any rain at all counts', () => {
    strict_1.default.equal(ambient_js_1.FLOOD_RAIN_STREAK_DAYS, 3);
});
(0, node_test_1.test)('HUD clock icon: moon at night, sun by day (user order 2026-12-04)', () => {
    // Night boundary = Sim.isNight (h < 5.5 || h >= 19): the sun must never
    // show after dark — the user saw ☀️ at 22:xx.
    strict_1.default.equal((0, ambient_js_1.clockWeatherIcon)('sun', 22), '🌙');
    strict_1.default.equal((0, ambient_js_1.clockWeatherIcon)('sun', 23.5), '🌙');
    strict_1.default.equal((0, ambient_js_1.clockWeatherIcon)('sun', 0), '🌙');
    strict_1.default.equal((0, ambient_js_1.clockWeatherIcon)('sun', 4), '🌙');
    strict_1.default.equal((0, ambient_js_1.clockWeatherIcon)('sun', 5), '🌙'); // 05:00 still night (< 5.5)
    strict_1.default.equal((0, ambient_js_1.clockWeatherIcon)('sun', 19), '🌙');
    strict_1.default.equal((0, ambient_js_1.clockWeatherIcon)('sun', 5.5), '☀️');
    strict_1.default.equal((0, ambient_js_1.clockWeatherIcon)('sun', 12), '☀️');
    strict_1.default.equal((0, ambient_js_1.clockWeatherIcon)('sun', 18.9), '☀️');
    // Rain/cloud keep their own icons day and night (they are not a sun).
    strict_1.default.equal((0, ambient_js_1.clockWeatherIcon)('rain', 22), '🌧️');
    strict_1.default.equal((0, ambient_js_1.clockWeatherIcon)('rain', 12), '🌧️');
    strict_1.default.equal((0, ambient_js_1.clockWeatherIcon)('cloud', 22), '⛅');
    strict_1.default.equal((0, ambient_js_1.clockWeatherIcon)('cloud', 12), '⛅');
    // Unknown weather falls back to sun by day, moon by night.
    strict_1.default.equal((0, ambient_js_1.clockWeatherIcon)('fog', 12), '☀️');
    strict_1.default.equal((0, ambient_js_1.clockWeatherIcon)('fog', 22), '🌙');
});
