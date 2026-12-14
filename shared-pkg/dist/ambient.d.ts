export type Season = 'spring' | 'summer' | 'autumn' | 'rainy';
/** Game days per season (user order 2026-12-04 21:15: 15). */
export declare const SEASON_DAYS = 15;
/** Seasons in year order; game day 1 is summer day 1. */
export declare const SEASONS: readonly Season[];
/** Game days per year. */
export declare const YEAR_DAYS: number;
/** Season of a game day (day = floor(clock/1440) + 1, 1-based). */
export declare function seasonForDay(day: number): Season;
/** Day number inside its season (1-based). */
export declare function dayInSeason(day: number): number;
/** Rain chance in summer (Hạ, dry season, days 1–15). */
export declare const SUMMER_RAIN_RATE = 0.2;
/** Rain chance in autumn (Thu, days 16–30). */
export declare const AUTUMN_RAIN_RATE = 0.15;
/** Rain chance in spring (Xuân, days 31–45). */
export declare const SPRING_RAIN_RATE = 0.3;
/** Rain chance in the rainy season (Mùa mưa, days 46–60). */
export declare const RAINY_SEASON_RAIN_RATE = 0.6;
/** Share of weather rolls that come up rain on a game day. */
export declare function rainChanceForDay(day: number): number;
/** Consecutive rainy days that flood the streets. */
export declare const FLOOD_RAIN_STREAK_DAYS = 3;
/** Share of NON-rain weather rolls that are cloudy (keeps some cloudy
 *  days — without it every dry roll would be pure sun). */
export declare const CLOUD_SHARE = 0.25;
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
export declare function rollSeasonWeather(day: number, r: number): 'sun' | 'cloud' | 'rain';
/** Night hours, same definition as Sim.isNight() (simulation.ts). */
export declare function isNightHour(hour: number): boolean;
/** Fireflies fly only at night. */
export declare function isFireflyHour(hour: number): boolean;
/** Butterflies fly only in daylight. */
export declare function isButterflyHour(hour: number): boolean;
/**
 * HUD clock weather icon (user order 2026-12-04: "tối sẽ ko có hình mặt
 * trời, có thể để hình mặt trăng"). At night the sun is replaced by a
 * moon — weather 'sun' never shows a ☀️ after dark. Rain/cloud keep
 * their own icons (they are not a sun); an unknown weather falls back
 * to sun by day, moon by night. Uses the same night boundary as
 * Sim.isNight() (h < 5.5 || h >= 19).
 */
export declare function clockWeatherIcon(weather: string, hour: number): string;
/** Morning fog window (game hours). */
export declare function isFogHour(hour: number): boolean;
/**
 * Fireworks firing rule — OPEN DECISION, default OFF. The user has not
 * said when fireworks should fire (Tet / festival nights are the guess);
 * until he does, the burst code exists but never runs. Flip this one
 * constant when the rule is decided — do not wire fireworks to every night.
 */
export declare const FIREWORKS_ENABLED = false;
/** Centre of the 8 farm plots (Z00 tiles x 4..10, y 4/7) — the "field". */
export declare const FARM_FIELD_CENTRE: {
    x: number;
    y: number;
};
/** Fireflies/butterflies stay within this many tiles of the field centre. */
export declare const FIELD_AMBIENT_RADIUS = 4;
/** Plaza centre (Z12 origin (32,12) + local (8,6)) — the birds' orbit. */
export declare const PLAZA_CENTRE: {
    x: number;
    y: number;
};
/** Temple centre (Z25 origin (80,24) + local (8,6)) — the second bird
 *  orbit (2026-12-06 v7): birds fly over the temple grounds too.
 *  v8 (2026-12-06): the temple area is Z25 + Z35, so the centre moves
 *  to the Z25/Z35 boundary (y=36) — the middle of the combined
 *  complex — and the orbit (RX 4.5 / RY 2.5) now spans both zones. */
export declare const TEMPLE_CENTRE: {
    x: number;
    y: number;
};
/** Bird orbit radii in tiles (y smaller: the 2:1 projection foreshortens). */
export declare const BIRD_ORBIT_RX = 4.5;
export declare const BIRD_ORBIT_RY = 2.5;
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
export declare function birdMovingRight(a: number): boolean;
/**
 * Which bird frame set to draw for a travel direction. The sheet birds
 * face RIGHT, so a bird moving right draws the base frames and a bird
 * moving left draws the mirrored frames (mirrored once at load time by
 * the client). Pure, so the mapping is unit-testable — the visual
 * direction itself can only be confirmed by viewing the sheet / a probe.
 */
export declare function birdFrameSet(movingRight: boolean): 'base' | 'mirrored';
/** One leaf palette: dark (back blob) / mid (main) / light (highlights). */
export interface LeafPalette {
    dark: string;
    mid: string;
    light: string;
}
/**
 * Leaf palette for a tree variant (0..2) in a season. Summer returns the
 * game's existing greens (unchanged); spring is pink, autumn is yellow;
 * the rainy season keeps the summer greens (normal green trees — the
 * user gave the rainy season no leaf rule, and it is not winter).
 */
export declare function treeLeafPalette(season: Season, variant: number): LeafPalette | null;
/**
 * Water tiles whose centre is within `r` tiles of (x, y). The lake (Z22)
 * and the pond (Z01 Ao Sen) are the only water; an empty list means the
 * player is nowhere near water and no fish spawn.
 */
export declare function waterTilesNear(x: number, y: number, r: number): {
    x: number;
    y: number;
}[];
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
export declare function deepWaterTilesNear(x: number, y: number, r: number, inset?: number): {
    x: number;
    y: number;
}[];
/**
 * Deterministically pick up to `count` distinct tiles from a list
 * (seeded mulberry — same seed, same spots, so fish don't jump around
 * every frame; re-pick only when the seed changes).
 */
export declare function pickSpots(tiles: readonly {
    x: number;
    y: number;
}[], count: number, seed: number): {
    x: number;
    y: number;
}[];
/** Spawn offset from the trunk, tiles — the fall column is ~1 tile wide. */
export declare const LEAF_FALL_RADIUS = 0.5;
/** Horizontal sway amplitude, tiles (a fraction of a tile). */
export declare const LEAF_FALL_SWAY = 0.2;
/** Canopy -> ground fall distance, screen px (p_tree sprite 32x44, leaf
 * blob top y≈8 -> 36px; p_banyan 96x88, blob top y≈10 -> 78px). */
export declare const LEAF_FALL_PX = 36;
export declare const BANYAN_FALL_PX = 78;
/** Fall duration range, seconds (per particle, from its seed). */
export declare const LEAF_FALL_MIN_S = 3;
export declare const LEAF_FALL_MAX_S = 5;
/** Particles per tree (ordinary / banyan). */
export declare const LEAF_PARTICLES_TREE = 3;
export declare const LEAF_PARTICLES_BANYAN = 5;
/** Glyphs per leaf/petal atlas (prep-leaf-glyphs.py). */
export declare const LEAF_GLYPH_COUNT = 8;
/** Deterministic uint32 seed for one (tree, slot) particle. */
export declare function leafSeed(x: number, y: number, slot: number): number;
export interface LeafParticle {
    /** Spawn offset from the trunk, tiles (|dx|+|dy| <= LEAF_FALL_RADIUS). */
    dx: number;
    dy: number;
    /** Fall duration, seconds (LEAF_FALL_MIN_S..LEAF_FALL_MAX_S). */
    duration: number;
    /** Glyph index in the atlas (0..glyphCount-1). */
    glyph: number;
    /** Phase for sway + stagger, radians (0..2π). */
    phase: number;
    /** Base rotation, radians (-0.5..0.5). */
    rot: number;
}
/**
 * Deterministic particle state from a seed (mulberry stream — same seed,
 * same particle, so a tree's petals don't jump around every frame).
 * The spawn offset is projected onto the |dx|+|dy| <= RADIUS diamond so
 * the particle starts inside the canopy blob (24px wide on screen), not
 * at a far corner of the square.
 */
export declare function leafParticle(seed: number, glyphCount: number): LeafParticle;
/**
 * Fall progress for a particle age (seconds): wraps at the duration, so
 * a particle that reaches the ground respawns at the canopy. Returns the
 * 0..1 progress and how far it has dropped in screen px (0..canopyPx).
 */
export declare function leafFallCycle(ageSec: number, durationSec: number, canopyPx: number): {
    progress: number;
    dropPx: number;
};
/**
 * Horizontal sway in screen px at a particle age (bounded by
 * ±LEAF_FALL_SWAY tiles = ±3.2px; 1 world tile is 16px on screen x).
 */
export declare function leafSwayPx(ageSec: number, phase: number): number;
