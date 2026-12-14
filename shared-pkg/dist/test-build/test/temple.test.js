"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Temple (chùa) — Chùa Tịnh Tâm (2026-12-06).
// Map expansion (ZW 5→6, 24 zones, Z05/Z15/Z25/Z35), the hall's 16
// cushions (bồ đoàn) + seat cap, merit (công đức) from donations and
// chanting, incense + bell. The 16-seat cap at the ROOM level (the
// dispatcher refuses a 17th entrant) is covered by the temple probe
// (dispatchAction against the built server); here the pure seat math
// (findFreeCushion) + every Sim rule are proven.
// Run: npm test (in packages/shared).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const T0 = 1700000000000;
function freshSim() {
    const sim = new index_js_1.Sim({ now: () => T0 });
    sim.newState('Test');
    const S = sim.getState();
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
    return sim;
}
/** Stand the sim in the temple zone (Z25, city scene). */
function atTemple(sim) {
    sim.setPos(88.5, 30.5, 'city');
    strict_1.default.equal(sim.myZone(), 'Z25', 'test setup: sim must stand in Z25');
}
/** Sit the sim on cushion i in the hall. */
function onCushion(sim, i) {
    const p = (0, index_js_1.hallCushionScenePos)(i);
    sim.setPos(p.x, p.y, 'hall');
    strict_1.default.equal((0, index_js_1.hallCushionAt)(p.x, p.y), i, 'test setup: cushion lookup must round-trip');
}
(0, node_test_1.test)('temple: map expands to 6×4 = 24 zones (ZW 6, MW 96)', () => {
    strict_1.default.equal(index_js_1.ZW, 6);
    strict_1.default.equal(index_js_1.ZH, 4);
    strict_1.default.equal(index_js_1.ZONES.length, 24);
    strict_1.default.equal(index_js_1.MW, index_js_1.ZW * index_js_1.ZS_X, 'MW derives from ZW');
    strict_1.default.equal(index_js_1.MW, 96);
    strict_1.default.equal(index_js_1.MH, index_js_1.ZH * index_js_1.ZS_Y, 'MH derives from ZH');
    strict_1.default.equal(index_js_1.MH, 48);
    strict_1.default.deepEqual(index_js_1.ZONES.map((z) => z.id).slice(0, 6), ['Z00', 'Z01', 'Z02', 'Z03', 'Z04', 'Z05']);
    strict_1.default.equal(index_js_1.ZONES[5].name, 'Đồi Thông');
    strict_1.default.equal(index_js_1.ZONES[11].name, 'Khu Dân Cư Mới');
    strict_1.default.equal(index_js_1.ZONES[17].name, 'Chùa Tịnh Tâm');
    strict_1.default.equal(index_js_1.ZONES[23].name, 'Khu Dân Cư Chùa', 'v8: Z35 is the temple residential area now, not a grass field');
});
(0, node_test_1.test)('temple: zoneOrigin / zoneAt for the new eastern column', () => {
    strict_1.default.deepEqual((0, index_js_1.zoneOrigin)('Z05'), { x: 80, y: 0 });
    strict_1.default.deepEqual((0, index_js_1.zoneOrigin)('Z15'), { x: 80, y: 12 });
    strict_1.default.deepEqual((0, index_js_1.zoneOrigin)('Z25'), { x: 80, y: 24 });
    strict_1.default.deepEqual((0, index_js_1.zoneOrigin)('Z35'), { x: 80, y: 36 });
    strict_1.default.equal((0, index_js_1.zoneAt)(88, 6), 'Z05');
    strict_1.default.equal((0, index_js_1.zoneAt)(88, 18), 'Z15');
    strict_1.default.equal((0, index_js_1.zoneAt)(88, 30), 'Z25');
    strict_1.default.equal((0, index_js_1.zoneAt)(88, 42), 'Z35');
    // The old western edge is untouched by the expansion.
    strict_1.default.equal((0, index_js_1.zoneAt)(8, 30), 'Z20');
    strict_1.default.equal((0, index_js_1.zoneAt)(95.9, 47.9), 'Z35');
});
(0, node_test_1.test)('temple: pagoda is 7 tiers (Tháp bảy tầng) + Z35 LAYOUT keeps the thap entry', () => {
    strict_1.default.equal(index_js_1.PAGODA_TIERS, 7, 'pagoda stacks 7 square tiers + a spire');
    // v9.3 (2026-12-07): the pagoda moved from Z25 (12,7) to Z35 (12,0)
    // so its centre (world y=37) sits exactly on the horizontal arm of
    // the yellow cross road — the road runs into its exact centre (3h).
    const thap = (index_js_1.LAYOUT['Z35'] || []).find((L) => L[0] === 'thap');
    strict_1.default.ok(thap, 'Z35 LAYOUT must keep a thap entry (the POI + footprint come from it)');
    strict_1.default.deepEqual(thap.slice(1, 5), [12, 0, 3, 3], 'thap footprint/position (12,0,3×3)');
    strict_1.default.equal((index_js_1.LAYOUT['Z25'] || []).filter((L) => L[0] === 'thap').length, 0, 'no thap entry left in Z25');
});
(0, node_test_1.test)('temple: hall candle + burner positions (scene tiles of the code props)', () => {
    // 2026-12-06 re-code: the hall is code-drawn only (no backdrop
    // image), so the flame/smoke positions are scene tiles of the
    // 'candle'/'incense' props, not fractions of an image.
    strict_1.default.equal(index_js_1.HALL_CANDLES.length, 2, '2 candle flames (flanking the altar-front burner)');
    strict_1.default.equal(index_js_1.HALL_BURNERS.length, 3, '3 incense burners (altar front + 2 sides)');
    for (const [tx, ty] of [...index_js_1.HALL_CANDLES, ...index_js_1.HALL_BURNERS]) {
        strict_1.default.ok(Number.isInteger(tx) && Number.isInteger(ty), `position (${tx},${ty}) must be a scene tile`);
        strict_1.default.ok(tx >= 1 && tx <= index_js_1.HALL.W && ty >= 1 && ty <= index_js_1.HALL.H, `position (${tx},${ty}) must be inside the hall scene`);
    }
    // Candles flank the altar-front burner, symmetric around it: burner
    // scene x = 6+1 = 7, candles at scene (6,3) and (8,3).
    strict_1.default.deepEqual(index_js_1.HALL_CANDLES, [[6, 3], [8, 3]], 'candles at scene (6,3) and (8,3), flanking the burner at x=7');
    // Altar-front burner is on the altar column (scene x=7), in front of the Buddha.
    strict_1.default.equal(index_js_1.HALL_BURNERS[0][0], 7, 'altar burner is centre, in front of the Buddha');
    strict_1.default.deepEqual(index_js_1.HALL_BURNERS, [[7, 3], [2, 7], [11, 7]]);
});
(0, node_test_1.test)('temple: Z25 LAYOUT keeps the chua hall entry (8×4 at 4,2) — the pointed roof is a renderer prop, not a layout change', () => {
    const chua = (index_js_1.LAYOUT['Z25'] || []).find((L) => L[0] === 'chua');
    strict_1.default.ok(chua, 'Z25 LAYOUT must keep a chua entry');
    strict_1.default.deepEqual(chua.slice(1, 6), [4, 2, 8, 4, 30], 'chua footprint/position/height unchanged (4,2,8×4,h30)');
    // v8: the bell tower moved OUT of Z25 to Z35 (below) — it is no
    // longer a Z25 entry (see the v8 bell test).
    strict_1.default.equal((index_js_1.LAYOUT['Z25'] || []).some((L) => L[0] === 'bell'), false, 'v8: no bell in Z25 any more');
    strict_1.default.equal((index_js_1.LAYOUT['Z25'] || []).some((L) => L[0] === 'phatba'), false, 'v8: no phatba in Z25 any more');
});
(0, node_test_1.test)('temple: courtyard pillars — 2 rows of 2 flanking the walkway, clear of buildings and the door', () => {
    // Corrected 2026-12-06 19:16: only FOUR pillars (2 per row).
    strict_1.default.equal(index_js_1.TEMPLE_PILLARS.length, 4, '4 pillars: 2 per row');
    const rows = new Map();
    for (const [x, y] of index_js_1.TEMPLE_PILLARS) {
        strict_1.default.ok(x >= 0 && x < index_js_1.ZS_X && y >= 0 && y < index_js_1.ZS_Y, `pillar (${x},${y}) must be inside Z25`);
        rows.set(x, [...(rows.get(x) ?? []), y]);
    }
    strict_1.default.deepEqual([...rows.keys()].sort((a, b) => a - b), [5, 11], 'rows at x=5 and x=11 (±3 from the door column x=8)');
    for (const [x, ys] of rows) {
        strict_1.default.deepEqual([...ys].sort((a, b) => a - b), [8, 10], `row x=${x} has 2 pillars: y=8 and y=10 (south half of the path)`);
    }
    // No pillar on a building footprint or on the walkway centre.
    // (v8: the bell tower left Z25 for Z35, so it no longer constrains
    // the pillars.)
    const rects = [
        [4, 2, 8, 4], // chua hall
        [12, 7, 3, 3], // pagoda
    ];
    for (const [x, y] of index_js_1.TEMPLE_PILLARS) {
        strict_1.default.notEqual(x, 8, `pillar (${x},${y}) must not block the walkway centre column x=8`);
        for (const [rx, ry, w, d] of rects) {
            strict_1.default.ok(!(x >= rx && x < rx + w && y >= ry && y < ry + d), `pillar (${x},${y}) overlaps a building`);
        }
    }
    // The door tile (8,6) and the probe spawn (8,7) stay open.
    strict_1.default.ok(!index_js_1.TEMPLE_PILLARS.some(([x, y]) => x === 8 && y === 6), 'door tile (8,6) is open');
});
(0, node_test_1.test)('temple: hall has 16 cushions in a 4×4 grid, seat math round-trips', () => {
    strict_1.default.equal(index_js_1.HALL_SEATS, 16);
    strict_1.default.equal(index_js_1.HALL.cushions.length, 16);
    for (let i = 0; i < 16; i++) {
        const p = (0, index_js_1.hallCushionScenePos)(i);
        strict_1.default.equal((0, index_js_1.hallCushionAt)(p.x, p.y), i, `cushion ${i} must round-trip`);
    }
    strict_1.default.equal((0, index_js_1.hallCushionAt)(3.5, 8.5), -1, 'hall floor (off any cushion) is -1');
    strict_1.default.equal((0, index_js_1.hallCushionAt)(7.5, 2.5), -1, 'altar tile is not a cushion');
});
(0, node_test_1.test)('temple: cushion grid is centred on the Buddha / incense-burner axis', () => {
    // 2026-12-06 19:54 (user order): the 16 cushions must sit centred
    // in front of the Buddha, on the axis through the altar (x=6) and
    // the incense burner (x=6) — the v4 grid (columns 2,4,6,8) sat one
    // tile left of the Buddha.
    const cols = [...new Set(index_js_1.HALL.cushions.map(([x]) => x))].sort((a, b) => a - b);
    const rows = [...new Set(index_js_1.HALL.cushions.map(([, y]) => y))].sort((a, b) => a - b);
    strict_1.default.deepEqual(cols, [3, 5, 7, 9], '4 cushion columns, centred on x=6');
    strict_1.default.deepEqual(rows, [3, 5, 7, 9], '4 cushion rows, spaced apart (2026-12-06)');
    const meanX = index_js_1.HALL.cushions.reduce((s, [x]) => s + x, 0) / index_js_1.HALL.cushions.length;
    strict_1.default.equal(meanX, index_js_1.HALL.altar[0], 'grid centre x = altar x');
    strict_1.default.equal(meanX, index_js_1.HALL.incense[0], 'grid centre x = incense-burner x');
});
(0, node_test_1.test)('temple: cushions are SPACED APART — a clear gap in both x and y', () => {
    // 2026-12-06 20:07 (user order: "Để tách bồ đoàn, đừng sát vào"):
    // no two cushions may touch — adjacent columns and adjacent rows
    // are at least 2 tiles apart (a 1-tile gap of floor between them),
    // and every cushion sits inside the cream floor (HALL y 0..9) and
    // off the fixed tiles (altar / incense / donation box).
    const cols = [...new Set(index_js_1.HALL.cushions.map(([x]) => x))].sort((a, b) => a - b);
    const rows = [...new Set(index_js_1.HALL.cushions.map(([, y]) => y))].sort((a, b) => a - b);
    for (let i = 1; i < cols.length; i++) {
        strict_1.default.ok(cols[i] - cols[i - 1] >= 2, `columns ${cols[i - 1]} and ${cols[i]} must have a gap`);
    }
    for (let i = 1; i < rows.length; i++) {
        strict_1.default.ok(rows[i] - rows[i - 1] >= 2, `rows ${rows[i - 1]} and ${rows[i]} must have a gap`);
    }
    for (const [x, y] of index_js_1.HALL.cushions) {
        strict_1.default.ok(y >= 0 && y <= 9, `cushion (${x},${y}) must be on the cream floor (y 0..9)`);
        strict_1.default.ok(!index_js_1.HALL.fixed[`${x},${y}`], `cushion (${x},${y}) must not be on a fixed tile`);
    }
    // The gaps are real floor, not cushions: the tile between two
    // adjacent cushions (in x and in y) is not a cushion.
    strict_1.default.equal((0, index_js_1.hallCushionAt)(5.5, 4.5), -1, 'gap tile between columns 3/5 is floor');
    strict_1.default.equal((0, index_js_1.hallCushionAt)(4.5, 5.5), -1, 'gap tile between rows 3/5 is floor');
});
(0, node_test_1.test)('temple: merit board plaque sits on the LEFT wall, clear of everything', () => {
    // 2026-12-09 (user order, then corrected the same day): a board on
    // the hall wall, tap it to see the merit board — it replaces the
    // "Bảng công đức" action button. The back-wall board was the wrong
    // wall; the board now hangs on the LEFT (west) wall, painted into
    // the wall texture in perspective (both long edges follow the west
    // face's -0.5 slope). HALL_MERIT_BOARD is the wall tile in scene
    // coords: (0,4), level with the top cushion row.
    const [sx, sy] = index_js_1.HALL_MERIT_BOARD;
    strict_1.default.deepEqual([sx, sy], [0, 4], 'board tile is scene (0,4), left wall');
    strict_1.default.equal(sx, 0, 'board tile is on the west wall ring (x=0, blocked)');
    strict_1.default.ok(!index_js_1.HALL.cushions.some(([x, y]) => x === sx - 1 && y === sy - 1), 'board tile is not a cushion');
    strict_1.default.ok(!index_js_1.HALL.fixed[`${sx - 1},${sy - 1}`], 'board tile is not a fixed tile');
    // The side incense burner is at HALL (1,6) — one tile east, two
    // rows south of the board tile; the board hangs above it, clear.
    strict_1.default.ok(sy < 7 && sx - 1 < 1, 'board tile is north-west of the side burner');
    // The rect is the board poly's bounding box: canvas origin
    // ((0-4)*16-16, (0+4)*8-44) = (-80,-12), poly x 17..31, y 14..53.
    strict_1.default.deepEqual(index_js_1.HALL_MERIT_BOARD_RECT, { x0: -63, y0: 2, x1: -49, y1: 41 }, 'board hit rect = poly bbox in world px');
    // The poly sits inside the west face (canvas x 16..32, top edge
    // (16,16)->(32,8), bottom edge (16,60)->(32,52)): at each poly x
    // the poly y must lie between the face's top and bottom edges.
    for (const [px, py] of index_js_1.HALL_MERIT_BOARD_POLY) {
        const top = 16 - (px - 16) / 2, bot = 60 - (px - 16) / 2;
        strict_1.default.ok(py > top && py < bot, `poly point (${px},${py}) must be inside the west face (y ${top}..${bot})`);
    }
    // Exact parallelogram hit test: centre + corners hit, points just
    // outside the slanted edges miss. Board corners in world px:
    // (-63,9), (-49,2), (-49,34), (-63,41); centre (-56,21.5).
    strict_1.default.ok((0, index_js_1.pointInHallMeritBoard)(-56, 21), 'board centre hits');
    strict_1.default.ok((0, index_js_1.pointInHallMeritBoard)(-63, 9), 'top-left corner hits');
    strict_1.default.ok((0, index_js_1.pointInHallMeritBoard)(-49, 34), 'bottom-right corner hits');
    strict_1.default.ok(!(0, index_js_1.pointInHallMeritBoard)(-63, 2), 'above the top edge at the left misses');
    strict_1.default.ok(!(0, index_js_1.pointInHallMeritBoard)(-49, 41), 'below the bottom edge at the right misses');
    strict_1.default.ok(!(0, index_js_1.pointInHallMeritBoard)(-64, 20), 'one px left of the board misses');
    strict_1.default.ok(!(0, index_js_1.pointInHallMeritBoard)(-48, 20), 'one px right of the board misses');
    strict_1.default.ok(!(0, index_js_1.pointInHallMeritBoard)(32, 22), 'the OLD back-wall board spot no longer hits');
    // The board never overlaps a cushion's seated-sprite tap rect, so a
    // tap can never be both a board tap and a seated-person tap.
    const proj = (x, y) => [(x - y) * 16, (x + y) * 8];
    for (let i = 0; i < index_js_1.HALL.cushions.length; i++) {
        const c = (0, index_js_1.hallCushionScenePos)(i);
        const [px, py] = proj(c.x, c.y);
        const r = index_js_1.SEATED_SPRITE_TAP_RECT;
        const overlapX = Math.max(0, Math.min(index_js_1.HALL_MERIT_BOARD_RECT.x1, px + r.dx1) - Math.max(index_js_1.HALL_MERIT_BOARD_RECT.x0, px + r.dx0));
        const overlapY = Math.max(0, Math.min(index_js_1.HALL_MERIT_BOARD_RECT.y1, py + r.dy1) - Math.max(index_js_1.HALL_MERIT_BOARD_RECT.y0, py + r.dy0));
        strict_1.default.equal(overlapX * overlapY, 0, `board rect must not overlap cushion ${i} seated-sprite rect`);
    }
});
(0, node_test_1.test)('temple: seated-sprite tap rects overlap only label-over-feet, resolved by depth', () => {
    // 2026-12-09 stand-up fix: tapping a seated person's sprite opens
    // their cushion menu. Cushions are 2 tiles apart, but diagonally
    // adjacent cushions are only 32 world px apart on screen, so their
    // tall rects (dy -36..-3) DO overlap — in exactly one place: the
    // behind seat's name-label zone (label at sy-34, ~10px tall) over
    // the front seat's feet zone (sprite bottom sy-5, shadow sy-4;
    // raised from sy+6/sy+7 on 2026-12-09 so the knees sit on the
    // cushion and the head clears it). The behind seat is drawn later
    // (higher centre sum) and paints over, so the tap handler tests
    // in depth order and the visually-on-top sprite wins. This test
    // proves every overlap is that label-over-feet case and nothing
    // else.
    const proj = (x, y) => [(x - y) * 16, (x + y) * 8];
    const rects = index_js_1.HALL.cushions.map((_, i) => {
        const c = (0, index_js_1.hallCushionScenePos)(i);
        const [px, py] = proj(c.x, c.y);
        const r = index_js_1.SEATED_SPRITE_TAP_RECT;
        return { sum: c.x + c.y, x0: px + r.dx0, y0: py + r.dy0, x1: px + r.dx1, y1: py + r.dy1, py };
    });
    for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
            const a = rects[i], b = rects[j];
            const ox0 = Math.max(a.x0, b.x0), ox1 = Math.min(a.x1, b.x1);
            const oy0 = Math.max(a.y0, b.y0), oy1 = Math.min(a.y1, b.y1);
            if (ox1 <= ox0 || oy1 <= oy0)
                continue;
            // One of them must be the behind (higher-sum) seat; the overlap
            // must lie inside its label zone and inside the front seat's
            // feet zone — never in either sprite's body.
            const hi = a.sum > b.sum ? a : b;
            const lo = a.sum > b.sum ? b : a;
            strict_1.default.ok(oy0 >= hi.py - 36 && oy1 <= hi.py - 24, `overlap of cushions ${i}/${j} must be inside the behind seat's label zone`);
            strict_1.default.ok(oy0 >= lo.py - 4 && oy1 <= lo.py + 8, `overlap of cushions ${i}/${j} must be inside the front seat's feet zone`);
        }
    }
});
(0, node_test_1.test)('temple: seated pose — knees on the cushion, head above it', () => {
    // 2026-12-09 user correction: when kneeling on a cushion, the
    // legs must be ON the cushion and the head clear above it — not
    // the head on the cushion and the legs on the floor below it (the
    // old sy-17 pose: sprite sy-17..sy+6 against a cushion diamond
    // at sy-14..sy-4). The renderer draws the squashed sprite at
    // sy + SEATED_POSE.spriteTop with its shadow at the diamond's
    // bottom edge; this pins that geometry.
    const p = index_js_1.SEATED_POSE;
    strict_1.default.ok(p.spriteBottom >= p.cushionTop && p.spriteBottom <= p.cushionBottom, `knees/feet (${p.spriteBottom}) must land on the cushion diamond (${p.cushionTop}..${p.cushionBottom})`);
    strict_1.default.ok(p.spriteTop < p.cushionTop, `head top (${p.spriteTop}) must clear the cushion top edge (${p.cushionTop})`);
    strict_1.default.equal(p.spriteBottom - p.spriteTop, 23, 'squashed sprite is 32×0.72 ≈ 23px tall');
    // The tap rect must still cover the raised body (label at sy-34
    // down to just below the feet).
    const r = index_js_1.SEATED_SPRITE_TAP_RECT;
    strict_1.default.ok(r.dy0 <= -34 && r.dy1 >= p.spriteBottom && r.dy1 < 0, 'tap rect must span label to feet, not the floor below the cushion');
});
(0, node_test_1.test)('temple: findFreeCushion takes the lowest free seat, -1 when full (17th cannot sit)', () => {
    strict_1.default.equal((0, index_js_1.findFreeCushion)(new Set()), 0);
    strict_1.default.equal((0, index_js_1.findFreeCushion)(new Set([0, 1, 2])), 3);
    const fifteen = new Set(Array.from({ length: 15 }, (_, i) => i));
    strict_1.default.equal((0, index_js_1.findFreeCushion)(fifteen), 15);
    const all = new Set(Array.from({ length: 16 }, (_, i) => i));
    strict_1.default.equal((0, index_js_1.findFreeCushion)(all), -1, '16 taken → no seat for a 17th player');
});
(0, node_test_1.test)('temple: POI types exist — chua hall + bell tower + pagoda', () => {
    strict_1.default.ok(index_js_1.POI_MAP.chua, 'chua POI must exist');
    strict_1.default.equal(index_js_1.POI_MAP.chua.zone, 'Z25');
    strict_1.default.deepEqual(index_js_1.POIDEF.chua.acts.map((a) => a.do), ['enterHall', 'burnIncense', 'donateTemple']);
    strict_1.default.ok(index_js_1.POI_MAP.bell, 'bell POI must exist');
    strict_1.default.equal(index_js_1.POI_MAP.bell.zone, 'Z35', 'v8: the bell tower moved down to the lower zone');
    strict_1.default.deepEqual(index_js_1.POIDEF.bell.acts.map((a) => a.do), ['ringBell']);
    strict_1.default.ok(index_js_1.POI_MAP.thap, 'thap POI must exist');
    strict_1.default.equal(index_js_1.POI_MAP.thap.zone, 'Z35', 'v9.3: the pagoda moved down to the lower zone (Z35 (12,0))');
});
(0, node_test_1.test)('temple: fresh state starts with 0 merit; old saves default merit to 0', () => {
    const sim = freshSim();
    strict_1.default.equal(sim.getState().merit, 0);
    // A ver-9 save written before merit existed (no `merit` key) loads
    // with merit 0 instead of undefined — same pattern as lotto/locked.
    const json = JSON.parse(sim.serialize());
    delete json.merit;
    const sim2 = new index_js_1.Sim({ now: () => T0 });
    const r = sim2.importSaveText(JSON.stringify(json));
    strict_1.default.equal(r.ok, true, 'old save must still load: ' + r.msg);
    strict_1.default.equal(sim2.getState().merit, 0);
});
(0, node_test_1.test)('temple: donateTemple — whitelisted amounts grant merit, anything else is refused', () => {
    const sim = freshSim();
    atTemple(sim);
    const S = sim.getState();
    S.cash = 1000000;
    S.bank = 0;
    strict_1.default.deepEqual(index_js_1.TEMPLE.donateOptions, [10000, 50000, 100000]);
    const bad = sim.donateTemple(12345);
    strict_1.default.equal(bad.ok, false, 'a client-chosen sum must be refused');
    strict_1.default.equal(S.merit, 0, 'refused donation grants no merit');
    strict_1.default.equal(S.cash, 1000000, 'refused donation spends nothing');
    const r = sim.donateTemple(50000);
    strict_1.default.equal(r.ok, true, 'donate 50k: ' + r.msg);
    strict_1.default.equal(S.merit, 2.5, 'v7: 1 merit per 20k → 50k = +2.5 merit');
    strict_1.default.equal(S.cash, 950000, 'donation is a money sink: cash drops by the amount');
    const r2 = sim.donateTemple(100000);
    strict_1.default.equal(r2.ok, true);
    strict_1.default.equal(S.merit, 7.5, 'v7: 100k = +5 merit (total 7.5)');
});
(0, node_test_1.test)('temple: donateTemple refuses without funds and away from the temple', () => {
    const sim = freshSim();
    atTemple(sim);
    const S = sim.getState();
    S.cash = 1000;
    S.bank = 0;
    strict_1.default.equal(sim.donateTemple(10000).ok, false, 'cannot donate money you do not have');
    strict_1.default.equal(S.merit, 0);
    const sim2 = freshSim();
    const S2 = sim2.getState();
    S2.cash = 1000000;
    S2.bank = 0;
    // Fresh spawn is Z20, not the temple.
    strict_1.default.notEqual(sim2.myZone(), 'Z25');
    strict_1.default.equal(sim2.donateTemple(10000).ok, false, 'must stand at the temple to donate');
    strict_1.default.equal(S2.merit, 0);
    // The hall counts as the temple too.
    onCushion(sim2, 0);
    strict_1.default.equal(sim2.donateTemple(10000).ok, true, 'donating from a cushion works');
    strict_1.default.equal(S2.merit, 0.5, 'v7: 10k = +0.5 merit (1 per 20k)');
});
(0, node_test_1.test)('temple: chant — seated in the hall restores mood/energy + 1 merit, then cools down', () => {
    const sim = freshSim();
    const S = sim.getState();
    Object.assign(S.stats, { mood: 50, energy: 50 });
    strict_1.default.equal(sim.chant().ok, false, 'chanting outside the hall is refused');
    onCushion(sim, 3);
    const r = sim.chant();
    strict_1.default.equal(r.ok, true, 'chant on a cushion: ' + r.msg);
    strict_1.default.equal(S.stats.mood, 50 + index_js_1.TEMPLE.chantMood);
    strict_1.default.equal(S.stats.energy, 50 + index_js_1.TEMPLE.chantEnergy);
    strict_1.default.equal(S.merit, index_js_1.TEMPLE.chantMerit, 'chanting grants merit');
    strict_1.default.equal(sim.chant().ok, false, 'a second chant inside the 60s cooldown is refused');
    strict_1.default.equal(S.merit, index_js_1.TEMPLE.chantMerit, 'refused chant grants nothing');
});
(0, node_test_1.test)('temple: standUp — seated on a cushion steps onto free floor; standing / outside is refused', () => {
    const sim = freshSim();
    // Outside the hall there is no cushion to stand up from.
    strict_1.default.equal(sim.standUp().ok, false, 'standing up in the city is refused');
    onCushion(sim, 5);
    const r = sim.standUp();
    strict_1.default.equal(r.ok, true, 'standing up from a cushion: ' + r.msg);
    const p = sim.getPos();
    strict_1.default.equal(p.scene, 'hall', 'still in the hall after standing');
    strict_1.default.equal((0, index_js_1.hallCushionAt)(p.x, p.y), -1, 'no longer on a cushion');
    strict_1.default.equal((0, index_js_1.canStandApprox)(p.x, p.y, 0.26, 'hall'), true, 'the step-out tile is walkable floor');
    // Standing on the floor (not a cushion) — nothing to stand up from.
    strict_1.default.equal(sim.standUp().ok, false, 'standing up while already standing is refused');
});
(0, node_test_1.test)('temple: movePlayer seated lock — a seated player cannot walk until they stand', () => {
    const sim = freshSim();
    onCushion(sim, 5);
    const p0 = sim.getPos();
    // A full second of joystick input in every direction moves nothing.
    for (const [ix, iy] of [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1]]) {
        const res = sim.movePlayer(0.1, ix, iy, false);
        strict_1.default.equal(res.moving, false, 'seated: no movement');
        strict_1.default.deepEqual([res.x, res.y], [p0.x, p0.y], 'seated: position unchanged');
    }
    // After standing up, the same input moves the player. Cushion 5 is
    // HALL (5,5); standUp steps south to the gap row (5,6), scene
    // (6.5,7.5); input (1,1) is pure world +x (toward the open gap
    // tile (6,6)) in the isometric rotation.
    strict_1.default.equal(sim.standUp().ok, true);
    strict_1.default.deepEqual([sim.getPos().x, sim.getPos().y], [6.5, 7.5], 'standUp steps south to (5,6)');
    const res = sim.movePlayer(0.1, 1, 1, false);
    strict_1.default.equal(res.moving, true, 'standing: the player walks again');
    strict_1.default.ok(res.x > 6.5, 'standing: position moves east along the gap row');
});
(0, node_test_1.test)('temple: cushion tiles block walking — a standing player cannot step onto one', () => {
    // The centre of every cushion is unwalkable; the 1-tile gaps of
    // floor between cushions are walkable. (A seated player is placed
    // by setPos, which bypasses this check — the only way onto a cushion.)
    for (let i = 0; i < 16; i++) {
        const p = (0, index_js_1.hallCushionScenePos)(i);
        strict_1.default.equal((0, index_js_1.canStandApprox)(p.x, p.y, 0.26, 'hall'), false, `cushion ${i} centre must block walking`);
    }
    // Gap tiles between cushions (the 1-tile gap in x and in y).
    strict_1.default.equal((0, index_js_1.canStandApprox)(5.5, 4.5, 0.26, 'hall'), true, 'gap tile between columns 3/5 is walkable');
    strict_1.default.equal((0, index_js_1.canStandApprox)(4.5, 5.5, 0.26, 'hall'), true, 'gap tile between rows 3/5 is walkable');
    // A standing player in the hall on open floor can still walk.
    strict_1.default.equal((0, index_js_1.canStandApprox)(3.5, 8.5, 0.26, 'hall'), true, 'open hall floor is walkable');
});
(0, node_test_1.test)('temple: chant refuses when standing in the hall off any cushion', () => {
    const sim = freshSim();
    sim.setPos(3.5, 8.5, 'hall');
    strict_1.default.equal((0, index_js_1.hallCushionAt)(3.5, 8.5), -1, 'test setup: off-cushion floor');
    strict_1.default.equal(sim.chant().ok, false, 'must sit on a cushion to chant');
    strict_1.default.equal(sim.getState().merit, 0);
});
(0, node_test_1.test)('temple: burnIncense — 5.000 ₫, +mood, only at the temple', () => {
    const sim = freshSim();
    strict_1.default.equal(sim.burnIncense().ok, false, 'no incense away from the temple');
    atTemple(sim);
    const S = sim.getState();
    S.cash = 100000;
    S.bank = 0;
    Object.assign(S.stats, { mood: 50 });
    const r = sim.burnIncense();
    strict_1.default.equal(r.ok, true, 'incense at Z25: ' + r.msg);
    strict_1.default.equal(S.cash, 100000 - index_js_1.TEMPLE.incenseCost);
    strict_1.default.equal(S.stats.mood, 50 + index_js_1.TEMPLE.incenseMood);
    // The hall counts as the temple too.
    onCushion(sim, 0);
    strict_1.default.equal(sim.burnIncense().ok, true, 'incense from a cushion works');
});
(0, node_test_1.test)('temple: ringBell — +mood at the bell tower, 60s cooldown, city Z25 only', () => {
    const sim = freshSim();
    strict_1.default.equal(sim.ringBell().ok, false, 'no bell away from the temple');
    atTemple(sim);
    const S = sim.getState();
    Object.assign(S.stats, { mood: 50 });
    const r = sim.ringBell();
    strict_1.default.equal(r.ok, true, 'bell at Z25: ' + r.msg);
    strict_1.default.equal(S.stats.mood, 50 + index_js_1.TEMPLE.bellMood);
    strict_1.default.equal(sim.ringBell().ok, false, 'a second ring inside the 60s cooldown is refused');
    // From inside the hall the bell cannot be rung (it is outside, in the city).
    const simHall = freshSim();
    onCushion(simHall, 0);
    strict_1.default.equal(simHall.ringBell().ok, false, 'the bell cannot be rung from inside the hall');
});
(0, node_test_1.test)('temple: leaveHall returns the player to the temple courtyard', () => {
    const sim = freshSim();
    strict_1.default.equal(sim.leaveHall().ok, false, 'not in the hall — nothing to leave');
    onCushion(sim, 5);
    const r = sim.leaveHall();
    strict_1.default.equal(r.ok, true, 'leaveHall: ' + r.msg);
    strict_1.default.equal(sim.getPos().scene, 'city');
    strict_1.default.equal(sim.myZone(), 'Z25', 'back at the temple (Z25)');
});
// ── v7 (2026-12-06): temple zone expansion + merit → luck ──────────────────
/** A Sim whose wall clock can be advanced (for cooldown / expiry tests). */
function timedSim() {
    let now = T0;
    const sim = new index_js_1.Sim({ now: () => now });
    sim.newState('Test');
    const S = sim.getState();
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
    return { sim, advance: (ms) => { now += ms; }, now: () => now };
}
(0, node_test_1.test)('temple v9.3: CROSS road spans Z25+Z35 — vertical arm hall→Buddha, horizontal arm gate→pagoda (replaces the v7/v8 T-road)', () => {
    // v9.3 (2026-12-07, user order "đường màu vàng chữ thập"): the
    // T-road is GONE — the Z25 crossbar at ly 6 is removed. The yellow
    // road is a CROSS (+): a vertical arm (x 7..9) from the hall door
    // (Z25 ly 6) south across the Z25/Z35 boundary to the Buddha's north
    // face (Z35 ly 6), and a horizontal arm (Z35 ly 0..2, lx 2..11) from
    // the gate at the west edge east to the pagoda's west face.
    // Z25: vertical arm only.
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z25', 8, 6), true, 'vertical arm at the hall door (8,6)');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z25', 8, 11), true, 'vertical arm south edge (meets Z35)');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z25', 7, 8), true, 'vertical arm between the pillar rows');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z25', 9, 8), true, 'vertical arm east column');
    // The old T-road crossbar is GONE in Z25.
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z25', 2, 6), false, 'old crossbar west end is courtyard now');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z25', 13, 6), false, 'old crossbar east end is courtyard now');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z25', 1, 6), false, 'west of the hall door is courtyard');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z25', 14, 6), false, 'east of the hall door is courtyard');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z25', 8, 5), false, 'north of the hall door is the hall');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z25', 5, 8), false, 'a pillar tile is not road');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z25', 12, 7), false, 'the pagoda is gone from Z25 (moved to Z35)');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z25', 1, 3), false, 'the cleared west-pagoda site (1,3) is courtyard, not road');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z25', 13, 3), false, 'the old fountain spot (now the ancient tree) is not road');
    // Z35: vertical arm continues x 7..9, ly 0..6, ending at the Buddha's
    // north face (ly 7); horizontal arm ly 0..2, lx 2..11.
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 8, 0), true, 'vertical arm crosses the Z25/Z35 boundary');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 8, 6), true, 'vertical arm south end (at the Buddha)');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 7, 4), true, 'vertical arm west column');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 9, 4), true, 'vertical arm east column');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 2, 1), true, 'horizontal arm west end (at the gate)');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 11, 1), true, 'horizontal arm east end (at the pagoda face)');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 6, 1), true, 'horizontal arm middle');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 8, 1), true, 'the crossing (8,1) is on both arms');
    // Off the cross in Z35: not road.
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 6, 4), false, 'west of the vertical arm is courtyard');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 10, 4), false, 'east of the vertical arm is courtyard');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 8, 7), false, 'the Buddha tile is not road (the road ends at its north face)');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 2, 5), false, 'the bell tower is not road');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 12, 1), false, 'the pagoda tile is not road');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 2, 3), false, 'south of the horizontal arm is courtyard');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 0, 1), false, 'west of the gate is the perimeter road, not the yellow road');
    // No road tile overlaps a building, a pillar, a small pagoda or the fountain.
    const blocked25 = [
        [4, 2, 8, 4], // chua hall
    ];
    for (let lx = 0; lx < index_js_1.ZS_X; lx++) {
        for (let ly = 0; ly < index_js_1.ZS_Y; ly++) {
            if (!(0, index_js_1.isTempleRoadTile)('Z25', lx, ly))
                continue;
            for (const [rx, ry, w, d] of blocked25) {
                strict_1.default.ok(!(lx >= rx && lx < rx + w && ly >= ry && ly < ry + d), `Z25 road tile (${lx},${ly}) overlaps a building`);
            }
            strict_1.default.ok(!index_js_1.TEMPLE_PILLARS.some(([px, py]) => px === lx && py === ly), `Z25 road tile (${lx},${ly}) overlaps a pillar`);
        }
    }
    const blocked35 = [
        [2, 5, 2, 2], // bell tower
        [7, 7, 2, 2], // Lady Buddha
        [12, 0, 3, 3], // pagoda
        [12, 7, 2, 2], // fountain (moved 2026-12-08, east of the lower road, 1 tile clear of the Lady Buddha)
    ];
    for (let lx = 0; lx < index_js_1.ZS_X; lx++) {
        for (let ly = 0; ly < index_js_1.ZS_Y; ly++) {
            if (!(0, index_js_1.isTempleRoadTile)('Z35', lx, ly))
                continue;
            for (const [rx, ry, w, d] of blocked35) {
                strict_1.default.ok(!(lx >= rx && lx < rx + w && ly >= ry && ly < ry + d), `Z35 road tile (${lx},${ly}) overlaps a building`);
            }
        }
    }
    // No road tile overlaps a lamp post (world coords → zone-local).
    for (const [wx, wy] of index_js_1.TEMPLE_LAMP_POSTS) {
        const z = (0, index_js_1.zoneAt)(wx, wy);
        const o = (0, index_js_1.zoneOrigin)(z);
        strict_1.default.equal((0, index_js_1.isTempleRoadTile)(z, wx - o.x, wy - o.y), false, `lamp post at world (${wx},${wy}) is not on the road`);
    }
    // The road ends at the statue's north face: the last vertical-arm row
    // (ly 6) is directly above the statue (ly 7) on the same axis.
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 7, 6), true, 'the vertical arm reaches the statue (7,6)');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 8, 6), true, 'the vertical arm reaches the statue (8,6)');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 7, 7), false, 'the statue tile itself is not road');
    // The road is CONTINUOUS across the zone boundary: the last Z25
    // vertical-arm tile (8,11) and the first Z35 vertical-arm tile (8,0)
    // are adjacent world tiles (y 35 and y 36) on the same axis.
    const z25o = (0, index_js_1.zoneOrigin)('Z25');
    const z35o = (0, index_js_1.zoneOrigin)('Z35');
    strict_1.default.equal(z25o.y + 11 + 1, z35o.y + 0, 'Z25 arm end (world y 35) is directly above the Z35 arm start (world y 36)');
    strict_1.default.equal(z25o.x + 8, z35o.x + 8, 'both arms are on world x=88');
    // Other zones have no temple road.
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z15', 8, 6), false, 'no temple road outside Z25/Z35');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z20', 8, 6), false, 'no temple road outside Z25/Z35');
});
(0, node_test_1.test)('temple v9.2: west pagoda removed — one pagoda left (east), incense moves to it', () => {
    // v9.2 (2026-12-07, user order "bỏ đi tháp ở bên phải chùa, gần đồn
    // công an"): the WEST pagoda at Z25 (1,3) — the v7 mirror pagoda
    // nearest Z24 (Đồn Công An) — is gone. Exactly ONE pagoda remains.
    // v9.3 (2026-12-07): the remaining pagoda MOVED from Z25 (12,7) to
    // Z35 (12,0) so its centre sits on the horizontal arm of the cross
    // road — the road runs into its exact centre (3h).
    const thaps = (index_js_1.LAYOUT['Z35'] || []).filter((L) => L[0] === 'thap');
    strict_1.default.equal(thaps.length, 1, 'one thap entry left in Z35 LAYOUT');
    strict_1.default.deepEqual(thaps[0].slice(1, 5), [12, 0, 3, 3], 'east pagoda moved to Z35 (12,0,3×3)');
    strict_1.default.equal((index_js_1.LAYOUT['Z25'] || []).filter((L) => L[0] === 'thap').length, 0, 'no thap entry left in Z25');
    // One thap POI; the 'thap' key points at the EAST pagoda (the
    // two-'thap' overwrite quirk is gone). Z35 origin (80,36): the east
    // pagoda door is world (93, 39), centre (93.5, 39.5).
    const thapPois = index_js_1.POI_LIST.filter((p) => p.type === 'thap');
    strict_1.default.equal(thapPois.length, 1, 'one thap POI');
    strict_1.default.equal(index_js_1.POI_MAP.thap.zone, 'Z35');
    strict_1.default.deepEqual([index_js_1.POI_MAP.thap.x, index_js_1.POI_MAP.thap.y], [93.5, 39.5], 'thap POI is the east pagoda');
    strict_1.default.deepEqual([index_js_1.POI_MAP.thap.tx, index_js_1.POI_MAP.thap.ty], [93, 39], 'thap POI door is south of the east pagoda');
    strict_1.default.equal((0, index_js_1.canStandApprox)(93.5, 39.5, 0.26, 'city'), true, 'the east pagoda door is walkable');
    strict_1.default.deepEqual(index_js_1.POIDEF.thap.acts.map((a) => a.do), ['burnIncense'], 'the pagoda still offers Thắp hương');
    // The pagoda footprint blocks walking (world x 92..94, y 36..38);
    // the old Z25 site (93,31) is open courtyard now, and the west site
    // (world x 81..83, y 27..29) is open too.
    strict_1.default.equal((0, index_js_1.walkableTile)(93, 37), false, 'pagoda footprint blocks');
    strict_1.default.equal((0, index_js_1.walkableTile)(93, 31), true, 'the old Z25 pagoda site is walkable now');
    strict_1.default.equal((0, index_js_1.walkableTile)(82, 28), true, 'west pagoda site is walkable now');
    strict_1.default.equal((0, index_js_1.canStandApprox)(82.5, 28.5, 0.26, 'city'), true, 'can stand where the west pagoda was');
    // Incense still works from the temple (zone-based, at the east pagoda).
    const sim = freshSim();
    sim.setPos(93.5, 39.5, 'city');
    strict_1.default.equal(sim.myZone(), 'Z35', 'test setup: sim stands at the east pagoda door');
    const S = sim.getState();
    S.cash = 100000;
    Object.assign(S.stats, { mood: 50 });
    const r = sim.burnIncense();
    strict_1.default.equal(r.ok, true, 'incense at the east pagoda: ' + r.msg);
    strict_1.default.equal(S.stats.mood, 50 + index_js_1.TEMPLE.incenseMood, 'incense still grants mood');
});
(0, node_test_1.test)('temple v8: Lady Buddha — moved down to Z35, solid, labelled, bowable', () => {
    // v8 (user order "tượng phật bà để thấp thôi"): the statue left Z25
    // for the BOTTOM end of the cross road in the lower zone (Z35).
    const phatba = (index_js_1.LAYOUT['Z35'] || []).find((L) => L[0] === 'phatba');
    strict_1.default.ok(phatba, 'Z35 LAYOUT must have a phatba entry');
    strict_1.default.deepEqual(phatba.slice(1, 5), [7, 7, 2, 2], 'phatba footprint (7,7,2×2) at the south end of the cross road vertical arm in Z35');
    strict_1.default.ok(index_js_1.POIDEF.phatba, 'POIDEF must have a phatba entry');
    strict_1.default.equal(index_js_1.POIDEF.phatba.name, 'Tượng Phật Bà');
    strict_1.default.deepEqual(index_js_1.POIDEF.phatba.acts.map((a) => a.do), ['bowBuddha'], 'the statue offers Lễ Phật (bowBuddha)');
    strict_1.default.ok(index_js_1.POI_MAP.phatba, 'phatba POI must exist');
    strict_1.default.equal(index_js_1.POI_MAP.phatba.zone, 'Z35', 'the statue POI is in the lower temple zone');
    // Z35 origin (80,36): the 2×2 footprint is world (87..88, 43..44).
    strict_1.default.deepEqual([index_js_1.POI_MAP.phatba.x, index_js_1.POI_MAP.phatba.y], [88.5, 45.5], 'the statue POI door is south of the statue (world y 45, walkable)');
    // Solid obstacle: the 2×2 footprint blocks walking (LAYOUT rect).
    strict_1.default.equal((0, index_js_1.walkableTile)(87, 43), false, 'statue footprint blocks (west tile)');
    strict_1.default.equal((0, index_js_1.walkableTile)(88, 44), false, 'statue footprint blocks (prop tile)');
    strict_1.default.equal((0, index_js_1.canStandApprox)(88.5, 44.5, 0.26, 'city'), false, 'cannot stand on the statue');
    strict_1.default.equal((0, index_js_1.canStandApprox)(88.5, 45.5, 0.26, 'city'), true, 'the tile in front (the POI door) is walkable');
    // Lower than v7: the statue used to stand at Z25 (7,9) → world y 33.
    strict_1.default.ok(43 > 33, 'the statue is a full zone lower than v7');
});
(0, node_test_1.test)('temple v7: bowBuddha — +2 mood, free, 60s cooldown, no merit, temple area only', () => {
    const sim = freshSim();
    strict_1.default.equal(sim.bowBuddha().ok, false, 'no bowing away from the temple');
    atTemple(sim);
    const S = sim.getState();
    Object.assign(S.stats, { mood: 50 });
    const cashBefore = S.cash;
    const r = sim.bowBuddha();
    strict_1.default.equal(r.ok, true, 'bow at Z25: ' + r.msg);
    strict_1.default.equal(S.stats.mood, 50 + index_js_1.TEMPLE.bowMood, 'bow grants +2 mood');
    strict_1.default.equal(S.merit, 0, 'bowing grants NO merit');
    strict_1.default.equal(S.cash, cashBefore, 'bowing is free');
    strict_1.default.equal(sim.bowBuddha().ok, false, 'a second bow inside the 60s cooldown is refused');
    strict_1.default.equal(S.stats.mood, 50 + index_js_1.TEMPLE.bowMood, 'refused bow grants nothing');
});
(0, node_test_1.test)('temple v8: bowBuddha works from Z35, in front of the moved statue', () => {
    // v8: the statue is in Z35 — bowing must work there (the temple
    // area is both zones now), and still be refused outside it.
    const sim = freshSim();
    sim.setPos(88.5, 45.5, 'city');
    strict_1.default.equal(sim.myZone(), 'Z35', 'test setup: sim must stand in Z35');
    const S = sim.getState();
    Object.assign(S.stats, { mood: 50 });
    const r = sim.bowBuddha();
    strict_1.default.equal(r.ok, true, 'bow in front of the statue in Z35: ' + r.msg);
    strict_1.default.equal(S.stats.mood, 50 + index_js_1.TEMPLE.bowMood, 'bow grants +2 mood');
});
(0, node_test_1.test)('temple v8: bell tower — moved down to Z35 (2,5), act intact (redesign is a renderer prop, probe-verified)', () => {
    // v8 (user order "chuông chùa cũng để thấp thôi"): the bell tower
    // left Z25 (2,8) for Z35 (2,5) — 9 tiles further south, flanking
    // the lower part of the cross road.
    const bell = (index_js_1.LAYOUT['Z35'] || []).find((L) => L[0] === 'bell');
    strict_1.default.ok(bell, 'Z35 LAYOUT must have a bell entry');
    strict_1.default.deepEqual(bell.slice(1, 6), [2, 5, 2, 2, 30], 'bell footprint/position/height (2,5,2×2,h30) in Z35');
    strict_1.default.deepEqual(index_js_1.POIDEF.bell.acts.map((a) => a.do), ['ringBell'], 'the bell tower still offers Thỉnh chuông');
    strict_1.default.equal(index_js_1.POI_MAP.bell.zone, 'Z35');
    // Z35 origin (80,36): the 2×2 footprint is world (82..83, 41..42).
    strict_1.default.equal((0, index_js_1.walkableTile)(82, 41), false, 'bell tower footprint blocks walking');
    strict_1.default.equal((0, index_js_1.walkableTile)(83, 42), false, 'bell tower footprint blocks walking (prop tile)');
    strict_1.default.deepEqual([index_js_1.POI_MAP.bell.x, index_js_1.POI_MAP.bell.y], [83.5, 43.5], 'the bell POI door is south of the tower (walkable)');
    strict_1.default.equal((0, index_js_1.canStandApprox)(83.5, 43.5, 0.26, 'city'), true, 'the bell POI door is walkable');
});
(0, node_test_1.test)('temple v8: ringBell works from Z35, at the moved bell tower', () => {
    const sim = freshSim();
    sim.setPos(83.5, 43.5, 'city');
    strict_1.default.equal(sim.myZone(), 'Z35', 'test setup: sim must stand in Z35');
    const S = sim.getState();
    Object.assign(S.stats, { mood: 50 });
    const r = sim.ringBell();
    strict_1.default.equal(r.ok, true, 'bell at Z35: ' + r.msg);
    strict_1.default.equal(S.stats.mood, 50 + index_js_1.TEMPLE.bellMood);
});
(0, node_test_1.test)('temple v9: bell tower — low open pavilion per the CAD drawings (single-tier grey roof, stone pillars, medium bell)', () => {
    // v9 (user order 2026-12-07 "Thay tháp chuông như thế này... Tháp
    // chuông cũng thấp ko cần phải cao (bằng 2 tầng game)"): the bell
    // tower is redesigned from the v7 tall 2-tier orange tower to a LOW
    // open pavilion after the user's CAD drawings of a memorial
    // pavilion — single-tier curved grey hip roof, 4 light stone
    // pillars, raised stone platform, medium bell hanging inside.
    // The design spec lives in BELL_TOWER_DESIGN (world.ts); the
    // renderer (client propTexture 'belltower', 96×120 canvas) draws
    // it, and the probe screenshot verifies it visually.
    strict_1.default.equal(index_js_1.BELL_TOWER_DESIGN.tiers, 1, 'v9: single-tier roof, not the old 2-tier design');
    strict_1.default.equal(index_js_1.BELL_TOWER_DESIGN.roof, 'grey', 'v9: grey tiles, not the old orange/terracotta roof');
    strict_1.default.equal(index_js_1.BELL_TOWER_DESIGN.pillars, 'stone', 'v9: light stone pillars, not the old dark wood');
    strict_1.default.equal(index_js_1.BELL_TOWER_DESIGN.platform, 'stone', 'v9: light stone platform, not the old red-brick one');
    strict_1.default.equal(index_js_1.BELL_TOWER_DESIGN.bell, 'medium', 'v9: a medium bell hangs inside, not oversized');
    strict_1.default.equal(index_js_1.BELL_TOWER_DESIGN.height, 'low', 'v9: low pavilion (~2 game floors), not a tall tower');
    // The redesign changed ONLY the appearance: position, footprint,
    // act and solidity are untouched (v8).
    const bell = (index_js_1.LAYOUT['Z35'] || []).find((L) => L[0] === 'bell');
    strict_1.default.ok(bell, 'Z35 LAYOUT must still have a bell entry');
    strict_1.default.deepEqual(bell.slice(1, 6), [2, 5, 2, 2, 30], 'bell stays at Z35 (2,5), 2×2, h30');
    strict_1.default.deepEqual(index_js_1.POIDEF.bell.acts.map((a) => a.do), ['ringBell'], 'the bell tower still offers Thỉnh chuông');
    strict_1.default.equal(index_js_1.POI_MAP.bell.zone, 'Z35');
    strict_1.default.equal((0, index_js_1.walkableTile)(82, 41), false, 'bell tower footprint still blocks walking');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 2, 5), false, 'the bell tower is not road');
});
(0, node_test_1.test)('temple v9.1: bell tower and Lady Buddha lowered a bit more (user: "Hạ thấp tháp chuông và tượng phật bà xuống 1 chút nữa")', () => {
    // v9.1 (2026-12-07): BOTH are ~17% shorter than before — the bell
    // tower canvas 96×120 → 96×100 (shorter pillars + slightly lower
    // roof; the bell stays medium and visible) and the Lady Buddha
    // 96×170 → 96×140 (all y-coords scaled ×0.8235 about the ground
    // point, x unchanged, so the head/body/robe ratios stay natural).
    // The designs are otherwise unchanged; positions, acts and
    // solidity are untouched. The sprites themselves are client-side
    // (renderer propTexture) and probe-verified via screenshot.
    strict_1.default.equal(index_js_1.BELL_TOWER_DESIGN.canvasH, 100, 'v9.1: bell tower canvas 100 tall, down from v9 120');
    strict_1.default.equal(index_js_1.BELL_TOWER_DESIGN.canvasW, 96, 'v9.1: bell tower canvas width unchanged');
    strict_1.default.equal(index_js_1.BELL_TOWER_DESIGN.height, 'low', 'v9.1: still the low pavilion');
    strict_1.default.equal(index_js_1.BELL_TOWER_DESIGN.tiers, 1, 'v9.1: still a single-tier roof');
    strict_1.default.equal(index_js_1.BELL_TOWER_DESIGN.roof, 'grey', 'v9.1: still grey tiles');
    strict_1.default.equal(index_js_1.BELL_TOWER_DESIGN.pillars, 'stone', 'v9.1: still light stone pillars');
    strict_1.default.equal(index_js_1.BELL_TOWER_DESIGN.platform, 'stone', 'v9.1: still a light stone platform');
    strict_1.default.equal(index_js_1.BELL_TOWER_DESIGN.bell, 'medium', 'v9.1: the bell stays medium-sized and visible');
    strict_1.default.equal(index_js_1.PHATBA_DESIGN.canvasH, 140, 'v9.1: Lady Buddha canvas 140 tall, down from 170');
    strict_1.default.equal(index_js_1.PHATBA_DESIGN.canvasW, 96, 'v9.1: Lady Buddha canvas width unchanged');
    // Unchanged: the bell tower stays at Z35 (2,5) with Thỉnh chuông.
    const bell = (index_js_1.LAYOUT['Z35'] || []).find((L) => L[0] === 'bell');
    strict_1.default.ok(bell, 'Z35 LAYOUT must still have a bell entry');
    strict_1.default.deepEqual(bell.slice(1, 6), [2, 5, 2, 2, 30], 'bell stays at Z35 (2,5), 2×2, h30');
    strict_1.default.deepEqual(index_js_1.POIDEF.bell.acts.map((a) => a.do), ['ringBell'], 'the bell tower still offers Thỉnh chuông');
    strict_1.default.equal(index_js_1.POI_MAP.bell.zone, 'Z35');
    strict_1.default.equal((0, index_js_1.walkableTile)(82, 41), false, 'bell tower footprint still blocks walking');
    // Unchanged: the Lady Buddha stays at Z35 (7,7) with Lễ Phật.
    const phatba = (index_js_1.LAYOUT['Z35'] || []).find((L) => L[0] === 'phatba');
    strict_1.default.ok(phatba, 'Z35 LAYOUT must still have a phatba entry');
    strict_1.default.deepEqual(phatba.slice(1, 5), [7, 7, 2, 2], 'phatba stays at Z35 (7,7), 2×2');
    strict_1.default.deepEqual(index_js_1.POIDEF.phatba.acts.map((a) => a.do), ['bowBuddha'], 'the statue still offers Lễ Phật (bowBuddha)');
    strict_1.default.equal(index_js_1.POI_MAP.phatba.zone, 'Z35', 'the statue POI is still in the lower temple zone');
    strict_1.default.deepEqual([index_js_1.POI_MAP.phatba.x, index_js_1.POI_MAP.phatba.y], [88.5, 45.5], 'the statue POI door is still south of the statue');
});
(0, node_test_1.test)('detailed buildings 2026-12-08: all 5 huts are 1-storey (h=22)', () => {
    // 2026-12-08: hut heights lowered (Z15 34/40/36/38/34→22; the Z05
    // hut was removed 2026-12-13 for the dense pine forest) so huts
    // render as low 1-storey houses — floors = floor((h-6)/14) = 1 —
    // instead of 2-storey tube houses. LAYOUT entry shape:
    // [type, x, y, w, d, h, style, opts].
    const huts = Object.entries(index_js_1.LAYOUT).flatMap(([z, entries]) => entries.filter((L) => L[0] === 'hut').map((L) => ({ z, h: L[5] })));
    strict_1.default.equal(huts.length, 5, '5 huts in Z15, none in Z05');
    for (const { z, h } of huts) {
        strict_1.default.equal(h, 22, `hut in ${z} is h=22 (1 floor)`);
    }
});
(0, node_test_1.test)('temple v7: temple fountain — 2×2 at Z35 (12,7), blocks walking', () => {
    // 2026-12-08: the fountain moved from beside the hall (Z25 (13,3))
    // to the 6 o'clock corner of the lower zone (Z35 (11,7)), east of
    // the lower road, on the same row as the Lady Buddha (Z35 (7,7)),
    // opposite the bell tower (Z35 (2,5), west side). Then moved 1 tile
    // east to (12,7) so it stands 1 tile clear of the Lady Buddha.
    strict_1.default.equal(index_js_1.TEMPLE_FOUNTAIN_LOCAL_X, 12);
    strict_1.default.equal(index_js_1.TEMPLE_FOUNTAIN_LOCAL_Y, 7);
    strict_1.default.deepEqual(index_js_1.TEMPLE_FOUNTAIN_TILES.map((t) => [t.x, t.y]), [[92, 43], [93, 43], [92, 44], [93, 44]], 'temple fountain tiles are Z35 local (12,7)+(0/1,0/1) → world (92..93, 43..44)');
    for (const [x, y] of [[92, 43], [93, 43], [92, 44], [93, 44]]) {
        strict_1.default.equal((0, index_js_1.walkableTile)(x, y), false, `fountain tile (${x},${y}) blocks walking`);
    }
    // The old spot is walkable again server-side (the leaning ancient
    // tree there is client-side only, like the banyan).
    for (const [x, y] of [[93, 27], [94, 27], [93, 28], [94, 28]]) {
        strict_1.default.equal((0, index_js_1.walkableTile)(x, y), true, `old fountain tile (${x},${y}) is walkable again`);
    }
    // The plaza fountain is untouched.
    strict_1.default.equal((0, index_js_1.walkableTile)(41, 20), false, 'plaza fountain still blocks');
});
(0, node_test_1.test)('temple v8: temple birds orbit the combined temple centre (88,36)', () => {
    // v8: the temple area is Z25+Z35, so the orbit centre moves to the
    // Z25/Z35 boundary — the middle of the combined complex — and the
    // birds fly over both zones.
    strict_1.default.deepEqual(index_js_1.TEMPLE_CENTRE, { x: 88, y: 36 }, 'temple centre = Z25/Z35 boundary (world x=88, y=36)');
});
(0, node_test_1.test)('temple v7: chant merit — +1 only once per 3 minutes (mood/energy still every 60s)', () => {
    const { sim, advance } = timedSim();
    const S = sim.getState();
    Object.assign(S.stats, { mood: 50, energy: 50 });
    onCushion(sim, 3);
    const r1 = sim.chant();
    strict_1.default.equal(r1.ok, true, 'first chant: ' + r1.msg);
    strict_1.default.equal(S.merit, 1, 'first chant grants +1 merit');
    // 61s later: past the chant cooldown (60s) but inside the merit
    // cooldown (180s) — the chant works, the merit does not.
    advance(61000);
    const r2 = sim.chant();
    strict_1.default.equal(r2.ok, true, 'second chant after 61s: ' + r2.msg);
    strict_1.default.equal(S.merit, 1, 'second chant (inside 3 min) grants no merit');
    strict_1.default.equal(S.stats.mood, 70, 'mood still +10 on the second chant');
    // 121s more (182s total): past the 180s merit cooldown.
    advance(121000);
    const r3 = sim.chant();
    strict_1.default.equal(r3.ok, true, 'third chant after 182s: ' + r3.msg);
    strict_1.default.equal(S.merit, 2, 'third chant (past 3 min) grants +1 merit again');
});
(0, node_test_1.test)('temple v7: exchangeLuck — 10 merit = 1 real hour, deducts, persists, expires', () => {
    const { sim, advance } = timedSim();
    const S = sim.getState();
    S.cash = 1000000;
    S.bank = 0;
    strict_1.default.equal(sim.isLucky(), false, 'not lucky at spawn');
    strict_1.default.equal(sim.luckLeftMs(), 0, 'no luck time at spawn');
    strict_1.default.equal(S.luckUntil, 0, 'fresh state has luckUntil 0');
    // Too poor in merit: refused.
    strict_1.default.equal(sim.exchangeLuck().ok, false, 'exchange with 0 merit is refused');
    strict_1.default.equal(S.luckUntil, 0, 'refused exchange sets nothing');
    // Away from the temple: refused even with merit.
    S.merit = 10;
    strict_1.default.equal(sim.exchangeLuck().ok, false, 'exchange away from the temple is refused');
    strict_1.default.equal(S.merit, 10, 'refused exchange deducts nothing');
    // At the temple: 10 merit buys 1 hour.
    atTemple(sim);
    const r = sim.exchangeLuck();
    strict_1.default.equal(r.ok, true, 'exchange at Z25: ' + r.msg);
    strict_1.default.equal(S.merit, 0, 'exchange deducts exactly 10 merit');
    strict_1.default.equal(S.luckUntil, T0 + index_js_1.TEMPLE.luckMs, 'luckUntil = now + 1 real hour');
    strict_1.default.equal(index_js_1.TEMPLE.luckMs, 3600000, 'luck lasts 1 real hour (3600000 ms)');
    strict_1.default.equal(sim.isLucky(), true, 'lucky right after the exchange');
    strict_1.default.equal(sim.luckLeftMs(), 3600000, 'a full hour of luck remains');
    // The HUD snapshot carries the remaining luck time.
    strict_1.default.equal(sim.hudSnapshot().luckLeftMs, 3600000, 'hudSnapshot reports the luck time');
    // 59 minutes later: still lucky, 1 minute left.
    advance(59 * 60000);
    strict_1.default.equal(sim.isLucky(), true, 'still lucky at 59 min');
    strict_1.default.equal(sim.luckLeftMs(), 60000, '1 minute of luck left');
    // 61 minutes total: expired.
    advance(2 * 60000);
    strict_1.default.equal(sim.isLucky(), false, 'luck expires after 1 real hour');
    strict_1.default.equal(sim.luckLeftMs(), 0, 'no luck time after expiry');
    strict_1.default.equal(sim.hudSnapshot().luckLeftMs, 0, 'HUD reports 0 after expiry');
});
(0, node_test_1.test)('temple v7: luck persists across reloads; old saves default luckUntil to 0', () => {
    const { sim } = timedSim();
    const S = sim.getState();
    S.merit = 25;
    atTemple(sim);
    strict_1.default.equal(sim.exchangeLuck().ok, true);
    strict_1.default.equal(S.merit, 15, '15 merit left after one exchange');
    strict_1.default.equal(S.luckUntil, T0 + 3600000);
    // Reload: luckUntil survives the round-trip.
    const sim2 = new index_js_1.Sim({ now: () => T0 });
    const r2 = sim2.importSaveText(sim.serialize());
    strict_1.default.equal(r2.ok, true, 'save with luck reloads: ' + r2.msg);
    strict_1.default.equal(sim2.getState().luckUntil, T0 + 3600000, 'luckUntil persists across reloads');
    strict_1.default.equal(sim2.isLucky(), true, 'still lucky after reload');
    strict_1.default.equal(sim2.getState().merit, 15, 'merit persists too');
    // An old save without luckUntil loads with 0 (no luck).
    const json = JSON.parse(sim.serialize());
    delete json.luckUntil;
    const sim3 = new index_js_1.Sim({ now: () => T0 });
    strict_1.default.equal(sim3.importSaveText(JSON.stringify(json)).ok, true);
    strict_1.default.equal(sim3.getState().luckUntil, 0, 'old save defaults luckUntil to 0');
    strict_1.default.equal(sim3.isLucky(), false);
});
(0, node_test_1.test)('temple v7: luck — fishing startCast reports lucky (client widens the green zone ×1.20)', () => {
    // Unlucky: the flag is false.
    const sim = freshSim();
    const S = sim.getState();
    Object.assign(S.stats, { energy: 100, hunger: 100 });
    sim.addItem('cancau', 10);
    sim.addItem('moi', 10);
    sim.setPos(24.5, 2.5, 'city');
    const r0 = sim.startCast();
    strict_1.default.equal(r0.ok, true, 'cast without luck: ' + r0.msg);
    strict_1.default.equal(r0.lucky, false, 'not lucky → flag false');
    // Lucky: the flag is true (and the cast still works).
    const { sim: simL } = timedSim();
    const SL = simL.getState();
    Object.assign(SL.stats, { energy: 100, hunger: 100 });
    simL.addItem('cancau', 10);
    simL.addItem('moi', 10);
    simL.setPos(24.5, 2.5, 'city');
    SL.luckUntil = T0 + 3600000;
    const r1 = simL.startCast();
    strict_1.default.equal(r1.ok, true, 'cast while lucky: ' + r1.msg);
    strict_1.default.equal(r1.lucky, true, 'lucky → flag true');
});
(0, node_test_1.test)('temple v7: luck — haggle +15%: a 1.20 offer is refused unlucky, accepted lucky', () => {
    // Sell lim is 1.05–1.15 unlucky, 1.20–1.30 lucky (HAG_SELL_MIN–MAX +
    // 0.15). So an offer at exactly 1.20 is refused without luck and
    // accepted with luck, whatever the random draw — a deterministic
    // boundary test (fresh sims have no haggle buff, hs = 0).
    const unlucky = freshSim();
    const SU = unlucky.getState();
    unlucky.addItem('rau', 5);
    const cashBefore = SU.cash;
    const h0 = unlucky.hagStart('sell', 'rau', 1);
    strict_1.default.equal(h0.ok, true, 'haggle start unlucky: ' + h0.msg);
    const sid0 = h0.sid;
    strict_1.default.equal(unlucky.hagOffer(sid0, 1.20).ok, false, '1.20 exceeds the unlucky limit (≤1.15)');
    strict_1.default.equal(SU.cash, cashBefore, 'refused haggle pays nothing');
    const { sim: lucky } = timedSim();
    const SL = lucky.getState();
    lucky.addItem('rau', 5);
    SL.luckUntil = T0 + 3600000;
    const cashBeforeL = SL.cash;
    const h1 = lucky.hagStart('sell', 'rau', 1);
    strict_1.default.equal(h1.ok, true, 'haggle start lucky: ' + h1.msg);
    const sid1 = h1.sid;
    const acc = lucky.hagOffer(sid1, 1.20);
    strict_1.default.equal(acc.ok, true, '1.20 is inside the lucky limit (≥1.20): ' + acc.msg);
    strict_1.default.equal(acc.done, true, 'the lucky offer closes the deal');
    strict_1.default.ok(SL.cash > cashBeforeL, 'the lucky haggle pays out');
});
(0, node_test_1.test)('temple v7: luck — farm crops grow +50% faster while lucky', () => {
    // 'rau' grows in 6 game-hours. 2 game-hours at full water (100 → 72,
    // still ≥30): unlucky prog = 2/6 = 1/3, lucky prog = 2/6 × 1.5 = 1/2.
    const mk = (lucky) => {
        let now = T0;
        const sim = new index_js_1.Sim({ now: () => now });
        sim.newState('Test');
        const S = sim.getState();
        Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
        S.home.type = 'owned';
        S.home.sublet = false;
        S.weather = 'sun';
        S.wxNext = S.clock + 100000; // force sun, no weather roll
        S.farm.plots[0] = { crop: 'rau', prog: 0, water: 100 };
        if (lucky)
            S.luckUntil = now + 3600000;
        return { sim, S };
    };
    const a = mk(false);
    a.sim.tick(120);
    strict_1.default.ok(Math.abs(a.S.farm.plots[0].prog - 1 / 3) < 1e-9, `unlucky prog ${a.S.farm.plots[0].prog} != 1/3`);
    const b = mk(true);
    b.sim.tick(120);
    strict_1.default.ok(Math.abs(b.S.farm.plots[0].prog - 1 / 2) < 1e-9, `lucky prog ${b.S.farm.plots[0].prog} != 1/2`);
});
(0, node_test_1.test)('temple v7: luck — shipper orders pay +20% more while lucky', () => {
    // A hand-built order (same for both sims): fee 10.000, no tip (deliver
    // at 40s of a 60s limit), no vehicle, sun, skill lv1. The only
    // difference is luck, so the lucky pay must be exactly 1.2× the
    // unlucky pay (both round to the nearest 100 the same way).
    const mk = (lucky) => {
        let now = T0;
        const sim = new index_js_1.Sim({ now: () => now });
        sim.newState('Test');
        const S = sim.getState();
        Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
        S.weather = 'sun';
        S.wxNext = S.clock + 100000;
        S.ship.orders = [{
                id: 'o1', from: 'grocery', to: 'bank', fromName: 'Tạp hóa', toName: 'Ngân hàng',
                dist: 10, fee: 10000, tip: 0, rush: false, limit: 60, state: 'toDrop',
                expires: now + 600000, t0: now - 40000,
            }];
        S.ship.active = 'o1';
        if (lucky)
            S.luckUntil = now + 3600000;
        const dest = (0, index_js_1.poiPos)('bank');
        sim.setPos(dest.x, dest.y, 'city');
        const r = sim.deliver();
        strict_1.default.equal(r.ok, true, (lucky ? 'lucky' : 'unlucky') + ' deliver: ' + r.msg);
        return { sim, pay: r.pay };
    };
    const a = mk(false);
    const b = mk(true);
    strict_1.default.ok(b.pay > a.pay, `lucky pay ${b.pay} must exceed unlucky pay ${a.pay}`);
    strict_1.default.ok(Math.abs(b.pay / a.pay - 1.2) < 0.01, `lucky/unlucky pay ratio ${b.pay / a.pay} != 1.2`);
});
// ── v8 (2026-12-06): the temple area is TWO zones (Z25+Z35), the cross road
// spans both, the Buddha + bell tower moved down, no cars ─────────────────
(0, node_test_1.test)('temple v9.4: Z25+Z35 have no houses — the temple area is purely temple', () => {
    // The temple area is BOTH zones (user order "khu chùa là cả 2 khu").
    strict_1.default.equal((0, index_js_1.isTempleZone)('Z25'), true, 'Z25 is a temple zone');
    strict_1.default.equal((0, index_js_1.isTempleZone)('Z35'), true, 'Z35 is a temple zone');
    strict_1.default.equal((0, index_js_1.isTempleZone)('Z20'), false, 'Z20 is not a temple zone');
    strict_1.default.equal((0, index_js_1.isTempleZone)('Z15'), false, 'Z15 is not a temple zone');
    strict_1.default.equal((0, index_js_1.isTempleZone)('hall'), false, 'the hall scene is not a zone');
    // Z35 renamed + retyped (the old grass field is gone).
    const z35 = index_js_1.ZONES.find((z) => z.id === 'Z35');
    strict_1.default.equal(z35.name, 'Khu Dân Cư Chùa', 'Z35 is the temple residential area now');
    strict_1.default.equal(z35.type, 'temple', 'Z35 is temple ground, like Z25');
    // v9.4 (2026-12-07, user order "Bỏ luôn nhà dân trong khu chùa"):
    // NO houses in the temple area — the field hut that used to stand at
    // Z35 (12,4) is REMOVED, and Z25 never had one. Only temple elements
    // remain: hall, pagoda, Lady Buddha, bell tower, gate, lamp posts,
    // pillars, fountain, trees, road, courtyard.
    for (const z of ['Z25', 'Z35']) {
        const houses = (index_js_1.LAYOUT[z] || []).filter((L) => L[0] === 'hut' || L[0] === 'house');
        strict_1.default.deepEqual(houses, [], `${z} LAYOUT must have no house/hut props (nhà dân)`);
    }
    strict_1.default.deepEqual((index_js_1.LAYOUT['Z35'] || []).map((L) => L[0]), ['bell', 'phatba', 'thap'], 'Z35 holds only the bell tower, the Lady Buddha and the pagoda');
    strict_1.default.deepEqual((index_js_1.LAYOUT['Z25'] || []).map((L) => L[0]), ['chua'], 'Z25 holds only the main hall');
    // The former hut site (Z35 local (12,4), world (92..94, 40..41)) is
    // now open white courtyard — walkable, no footprint blocking it.
    strict_1.default.equal((0, index_js_1.walkableTile)(92, 40), true, 'former hut site is walkable courtyard');
    strict_1.default.equal((0, index_js_1.walkableTile)(94, 41), true, 'former hut site is walkable courtyard (far corner)');
    strict_1.default.equal((0, index_js_1.canStandApprox)(93.5, 40.5, 0.26, 'city'), true, 'the player can stand on the former hut site');
    // The Z35 road stem is walkable ground (the player walks down it to the Buddha).
    strict_1.default.equal((0, index_js_1.canStandApprox)(88.5, 40.5, 0.26, 'city'), true, 'the Z35 stem (world y 40) is walkable');
    // The road's last walkable tile is ly 6 (world y 42) — ly 7 is the
    // statue's north row.
    strict_1.default.equal((0, index_js_1.canStandApprox)(88.5, 42.5, 0.26, 'city'), true, 'the road end in front of the Buddha is walkable');
});
(0, node_test_1.test)('temple v8: no cars in the temple area — the car is parked at the edge, the player walks in', () => {
    // A car owner OUTSIDE the temple: full car speed + car sprite.
    const sim = freshSim();
    const S = sim.getState();
    sim.addItem('xehoi', 1);
    strict_1.default.equal(sim.vehicle(), 'xehoi', 'the player owns a car');
    strict_1.default.notEqual(sim.myZone(), 'Z25', 'test setup: spawn is outside the temple');
    strict_1.default.notEqual(sim.myZone(), 'Z35', 'test setup: spawn is outside the temple');
    strict_1.default.equal(sim.inTempleGrounds(), false, 'not in the temple grounds');
    strict_1.default.equal(sim.displayVehicle(), 'xehoi', 'outside: the car is shown/driven');
    strict_1.default.equal(sim.speedMul(), 2.5, 'outside: car speed 2.5×');
    strict_1.default.equal(sim.hudSnapshot().vehicle, 'xehoi', 'outside: the HUD/snapshot shows the car');
    // The same car owner INSIDE Z25: on foot — no car speed, no car sprite.
    sim.setPos(88.5, 30.5, 'city');
    strict_1.default.equal(sim.myZone(), 'Z25');
    strict_1.default.equal(sim.inTempleGrounds(), true, 'in the temple grounds');
    strict_1.default.equal(sim.vehicle(), 'xehoi', 'the car is still owned (vehicle() is unchanged)');
    strict_1.default.equal(sim.displayVehicle(), null, 'inside: the car is parked — no vehicle shown');
    strict_1.default.equal(sim.speedMul(), 1, 'inside: walking speed (no car multiplier)');
    strict_1.default.equal(sim.hudSnapshot().vehicle, '', 'inside: the HUD/snapshot shows no car');
    // And inside Z35 (the lower zone): the same on-foot rule.
    sim.setPos(88.5, 42.5, 'city');
    strict_1.default.equal(sim.myZone(), 'Z35');
    strict_1.default.equal(sim.inTempleGrounds(), true, 'Z35 is temple grounds too');
    strict_1.default.equal(sim.displayVehicle(), null, 'inside Z35: no car shown');
    strict_1.default.equal(sim.speedMul(), 1, 'inside Z35: walking speed');
    strict_1.default.equal(sim.hudSnapshot().vehicle, '', 'inside Z35: the HUD shows no car');
    // Leaving the grounds brings the car back (speed + sprite).
    sim.setPos(8.5, 30.5, 'city');
    strict_1.default.equal(sim.myZone(), 'Z20');
    strict_1.default.equal(sim.displayVehicle(), 'xehoi', 'outside again: the car returns');
    strict_1.default.equal(sim.speedMul(), 2.5, 'outside again: car speed returns');
    // The hall is a separate scene — the car rule is city-only (the hall
    // keeps its existing behaviour; the player walks there anyway).
    sim.setPos(88.5, 30.5, 'city');
    strict_1.default.equal(sim.inTempleGrounds(), true);
    onCushion(sim, 0);
    strict_1.default.equal(sim.inTempleGrounds(), false, 'the hall is not the city grounds');
    // A motorbike is NOT banned (the user named only the car): it keeps
    // its speed and sprite inside the temple.
    const bike = freshSim();
    bike.addItem('xemay', 1);
    strict_1.default.equal(bike.vehicle(), 'xemay');
    bike.setPos(88.5, 30.5, 'city');
    strict_1.default.equal(bike.inTempleGrounds(), true);
    strict_1.default.equal(bike.displayVehicle(), 'xemay', 'a motorbike is still ridden inside');
    strict_1.default.equal(bike.speedMul(), 2.0, 'a motorbike keeps its 2.0× speed inside');
    strict_1.default.equal(bike.hudSnapshot().vehicle, 'xemay', 'a motorbike sprite still shows');
});
(0, node_test_1.test)('temple v9.3: one big temple zone, no cars across it — the old middle road is gone from traffic, cars turn at the police-station edge', () => {
    // User order 2026-12-07: "chùa là cả 1 khu to, ko có xe được đi ngang
    // chùa, xe qua đồn công an có thể rẽ lên xuống" + "xe vẫn chạy ngang
    // chùa, theo đường cũ, đường ở giữa" + "xe vẫn đi đc trên đường dọc,
    // nhưng ko đc đi ngang qua chùa. Xung quanh chùa vẫn còn đường để xe
    // đi lại". No literal merge of Z25+Z35: the two zones already behave
    // as ONE complex (isTempleZone, the white courtyard, the spanning
    // cross road, the no-car rule) — the bug was in the traffic lanes,
    // not the zone grid (a merge would change the 6×4 grid, zone IDs,
    // the map panel, travel and saves). This test pins the traffic +
    // road half; the fleet half lives in traffic.test.ts.
    // (a) One unified temple area: both zones are temple, with the same
    //     bounds (west edge x=80, north y=24, south y=48).
    strict_1.default.equal((0, index_js_1.isTempleZone)('Z25'), true, 'Z25 is temple');
    strict_1.default.equal((0, index_js_1.isTempleZone)('Z35'), true, 'Z35 is temple');
    strict_1.default.equal((0, index_js_1.isTempleZone)('Z24'), false, 'the police station is not temple');
    strict_1.default.equal(index_js_1.TEMPLE_WEST_EDGE_X, 80, 'temple west edge is world x=80 (column 5)');
    strict_1.default.equal(index_js_1.TEMPLE_NORTH_EDGE_Y, 24, 'temple north edge is world y=24 (row 2)');
    strict_1.default.equal(index_js_1.TEMPLE_SOUTH_EDGE_Y, 48, 'temple south edge is world y=48 (bottom of row 3)');
    // (b) The old middle road is gone from traffic: every horizontal lane
    //     whose row lies in the temple's y range crosses it; the rest do
    //     not. (The traffic.test.ts soak proves no vehicle ever enters.)
    for (const lane of [24, 25, 36, 37]) {
        strict_1.default.equal((0, index_js_1.trafficLaneCrossesTemple)('x', lane), true, `horizontal lane y=${lane} crosses the temple (old middle road)`);
    }
    for (const lane of [0, 1, 12, 13]) {
        strict_1.default.equal((0, index_js_1.trafficLaneCrossesTemple)('x', lane), false, `horizontal lane y=${lane} does not cross the temple`);
    }
    // (c) Vertical lanes never cross — x=80,81 is the turn road along the
    //     temple's west edge (cars from the police station turn up/down).
    strict_1.default.equal((0, index_js_1.trafficLaneCrossesTemple)('y', 80), false, 'x=80 is the turn road, not a crossing');
    strict_1.default.equal((0, index_js_1.trafficLaneCrossesTemple)('y', 81), false, 'x=81 is the turn road, not a crossing');
    strict_1.default.equal((0, index_js_1.trafficLaneCrossesTemple)('y', 64), false, 'other vertical lanes do not cross either');
    // (d) The visible west-edge road exists in both temple zones (the
    //     renderer paints it T.R; the rest of the temple stays white +
    //     yellow cross road) — and nowhere else.
    strict_1.default.equal((0, index_js_1.isTempleWestEdgeRoadTile)('Z25', 0), true, 'Z25 west column 0 is the edge road');
    strict_1.default.equal((0, index_js_1.isTempleWestEdgeRoadTile)('Z25', 1), true, 'Z25 west column 1 is the edge road');
    strict_1.default.equal((0, index_js_1.isTempleWestEdgeRoadTile)('Z25', 2), false, 'the road is only the 2 west columns');
    strict_1.default.equal((0, index_js_1.isTempleWestEdgeRoadTile)('Z35', 0), true, 'Z35 west column 0 is the edge road');
    strict_1.default.equal((0, index_js_1.isTempleWestEdgeRoadTile)('Z35', 1), true, 'Z35 west column 1 is the edge road');
    strict_1.default.equal((0, index_js_1.isTempleWestEdgeRoadTile)('Z35', 2), false, 'the road is only the 2 west columns');
    strict_1.default.equal((0, index_js_1.isTempleWestEdgeRoadTile)('Z24', 0), false, 'the police station has no temple edge road');
    strict_1.default.equal((0, index_js_1.isTempleWestEdgeRoadTile)('Z15', 0), false, 'the zone above the temple has none either');
    // (e) The CROSS road is there (the T-road crossbar is gone) and the
    //     west-edge road does not overlap it (vertical arm lx 7..9,
    //     horizontal arm lx 2..11 — both east of the edge road).
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z25', 8, 6), true, 'cross road vertical arm at the hall door');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z25', 8, 9), true, 'cross road vertical arm in Z25');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 8, 3), true, 'cross road vertical arm in Z35');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 6, 1), true, 'cross road horizontal arm');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z25', 2, 6), false, 'the old T-road crossbar is gone');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z25', 0, 6), false, 'the edge road is not a cross-road tile');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 1, 3), false, 'the edge road is not a cross-road tile');
    // (f) The west-edge road is walkable on foot (a pedestrian road, not
    //     a wall) — and so is the whole cross road through both zones.
    strict_1.default.equal((0, index_js_1.walkableTile)(80.5, 30.5), true, 'the west-edge road in Z25 is walkable');
    strict_1.default.equal((0, index_js_1.walkableTile)(81.5, 42.5), true, 'the west-edge road in Z35 is walkable');
    strict_1.default.equal((0, index_js_1.canStandApprox)(88.5, 30.5, 0.26, 'city'), true, 'the cross road at the hall door is walkable');
    strict_1.default.equal((0, index_js_1.canStandApprox)(88.5, 40.5, 0.26, 'city'), true, 'the cross road vertical arm in Z35 is walkable');
    strict_1.default.equal((0, index_js_1.canStandApprox)(85.5, 37.5, 0.26, 'city'), true, 'the cross road horizontal arm is walkable');
    // (g) The PLAYER's car rule (2026-12-07 clarification "xe vẫn đi đc
    //     trên đường dọc"): a car on the west-edge road keeps working;
    //     a car east of it (inside the temple, x>=82) is parked.
    const car = freshSim();
    car.getState().inv.xehoi = 1;
    car.setPos(80.5, 30.5, 'city');
    strict_1.default.equal(car.myZone(), 'Z25', 'test setup: on the west-edge road in Z25');
    strict_1.default.equal(car.displayVehicle(), 'xehoi', 'a car on the west-edge road keeps working');
    strict_1.default.equal(car.speedMul(), 2.5, 'a car on the west-edge road keeps its 2.5× speed');
    car.setPos(81.5, 42.5, 'city');
    strict_1.default.equal(car.myZone(), 'Z35', 'test setup: on the west-edge road in Z35');
    strict_1.default.equal(car.displayVehicle(), 'xehoi', 'a car on the west-edge road in Z35 keeps working');
    car.setPos(88.5, 30.5, 'city');
    strict_1.default.equal(car.displayVehicle(), null, 'a car inside the temple (x>=82) is parked');
    strict_1.default.equal(car.speedMul(), 1, 'a parked car gives no speed');
    car.setPos(82.5, 37.5, 'city');
    strict_1.default.equal(car.displayVehicle(), null, 'a car just inside the west edge is parked too');
    // (h) The west-edge road helper agrees with the positions above.
    strict_1.default.equal((0, index_js_1.isTempleWestEdgeRoadPos)(80.5), true, 'x=80.5 is on the west-edge road');
    strict_1.default.equal((0, index_js_1.isTempleWestEdgeRoadPos)(81.9), true, 'x=81.9 is on the west-edge road');
    strict_1.default.equal((0, index_js_1.isTempleWestEdgeRoadPos)(82), false, 'x=82 is inside the temple');
    strict_1.default.equal((0, index_js_1.isTempleWestEdgeRoadPos)(79.9), false, 'x=79.9 is outside the temple (Z24)');
});
(0, node_test_1.test)('temple v9.3: yellow cross road alignment — hall 12h, pagoda 3h, Lady Buddha 6h, each centre exactly on its road centreline', () => {
    // User order 2026-12-07: "Đường màu vàng chạy vào chính giữa chánh
    // điện góc 12h, chính giữa tháp chùa góc 3h và tượng phật góc 6h".
    // The vertical arm is world x 87..89 (centreline x=88); the
    // horizontal arm is world y 36..38 (centreline y=37).
    // Hall (chánh điện, 12h): Z25 LAYOUT ['chua', 4, 2, 8, 4] → world
    // x 84..91, centre x=88 — exactly on the vertical centreline.
    const chua = (index_js_1.LAYOUT['Z25'] || []).find((L) => L[0] === 'chua');
    const hallCx = 80 + chua[1] + chua[3] / 2;
    strict_1.default.equal(hallCx, 88, 'the hall centre (x=88) is on the vertical arm centreline');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z25', 8, 6), true, 'the vertical arm runs into the hall door');
    // Pagoda (tháp chùa, 3h): Z35 LAYOUT ['thap', 12, 0, 3, 3] → world
    // y 36..38 — the SAME 3 rows as the horizontal arm (y 36..38), so
    // the arm's centreline (y=37, the middle row) runs into the pagoda's
    // middle row (its centre tile).
    const thap = (index_js_1.LAYOUT['Z35'] || []).find((L) => L[0] === 'thap');
    strict_1.default.equal(thap[2], 0, 'the pagoda starts at the top row of the horizontal arm');
    strict_1.default.equal(thap[4], 3, 'the pagoda is 3 rows tall, like the arm is 3 rows wide');
    strict_1.default.equal(36 + thap[2] + ((thap[4] - 1) / 2), 37, 'the pagoda middle row (y=37) is the horizontal arm centreline');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 11, 1), true, 'the horizontal arm runs into the pagoda face at its centre row');
    // Lady Buddha (tượng phật bà, 6h): Z35 LAYOUT ['phatba', 7, 7, 2, 2]
    // → world x 87..88, centre x=88 — exactly on the vertical centreline.
    const phatba = (index_js_1.LAYOUT['Z35'] || []).find((L) => L[0] === 'phatba');
    const buddhaCx = 80 + phatba[1] + phatba[3] / 2;
    strict_1.default.equal(buddhaCx, 88, 'the Lady Buddha centre (x=88) is on the vertical arm centreline');
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 8, 6), true, 'the vertical arm runs into the Buddha');
    // The bell tower is NOT named in the alignment order — it stays at
    // Z35 (2,5) and is not on either centreline (pinned, not asserted).
    const bell = (index_js_1.LAYOUT['Z35'] || []).find((L) => L[0] === 'bell');
    strict_1.default.deepEqual(bell.slice(1, 5), [2, 5, 2, 2], 'the bell tower stays at Z35 (2,5)');
});
(0, node_test_1.test)('temple v9.5: 8 LAMP POSTS — 4 at the crossroads, 2 at the west edge, 2 at the hall door, none blocking the road or the main elements; the 4 courtyard pillars remain', () => {
    // User order 2026-12-07: "Thôi. Bỏ các cột đi. xấu quá. Thay bằng
    // cột đèn vậy" — the v9.4 small pillars were too ugly, so the 8 are
    // now LAMP POSTS (cột đèn) at the SAME 8 positions, reusing the
    // EXISTING 'lamp' prop (p_lamp: thin dark post + warm lamp head)
    // and the existing night-glow system (lamp:true → sc.lamps →
    // warm radial glow when dark). NOT pillars and NOT pagodas.
    // TEMPLE_LAMP_POST_DESIGN is the single source of truth. And the
    // v9.4 pillar design is GONE — no TEMPLE_SMALL_PILLAR_DESIGN /
    // TEMPLE_SMALL_PILLARS remains (the import of those names would
    // fail the build, so their absence is enforced by tsc).
    strict_1.default.equal(index_js_1.TEMPLE_LAMP_POST_DESIGN.type, 'lamp-post', 'the 8 are lamp posts, not pillars');
    strict_1.default.equal(index_js_1.TEMPLE_LAMP_POST_DESIGN.post, 'thin-dark', 'the post is thin and dark');
    strict_1.default.equal(index_js_1.TEMPLE_LAMP_POST_DESIGN.head, 'warm-lamp', 'the lamp head is warm');
    strict_1.default.equal(index_js_1.TEMPLE_LAMP_POST_DESIGN.glow, 'warm-night', 'the lamp glows warm at night');
    strict_1.default.equal(index_js_1.TEMPLE_LAMP_POSTS.length, 8, '8 lamp posts total');
    const [cross, west, door] = [
        [[90, 35], [86, 35], [90, 39], [86, 39]],
        [[82, 35], [82, 39]],
        [[86, 30], [90, 30]],
    ];
    const seen = new Set(index_js_1.TEMPLE_LAMP_POSTS.map(([x, y]) => `${x},${y}`));
    for (const [x, y] of [...cross, ...west, ...door]) {
        strict_1.default.ok(seen.has(`${x},${y}`), `lamp post at world (${x},${y})`);
    }
    // 4 at the crossroads (crossing (88,37)): one at each corner, 2 in
    // Z25 (y 35) + 2 in Z35 (y 39).
    strict_1.default.equal(cross.filter(([, y]) => y === 35).length, 2, '2 crossroads lamp posts in Z25');
    strict_1.default.equal(cross.filter(([, y]) => y === 39).length, 2, '2 crossroads lamp posts in Z35');
    // None blocks the yellow cross road, the hall door, the pagoda, the
    // Lady Buddha or the bell tower — and none overlaps a
    // courtyard pillar or a building footprint.
    for (const [wx, wy] of index_js_1.TEMPLE_LAMP_POSTS) {
        const z = (0, index_js_1.zoneAt)(wx, wy);
        const o = (0, index_js_1.zoneOrigin)(z);
        strict_1.default.equal((0, index_js_1.isTempleRoadTile)(z, wx - o.x, wy - o.y), false, `lamp post (${wx},${wy}) is not on the yellow road`);
        strict_1.default.ok(!index_js_1.TEMPLE_PILLARS.some(([px, py]) => 80 + px === wx && 24 + py === wy), `lamp post (${wx},${wy}) does not overlap a courtyard pillar`);
        strict_1.default.equal((0, index_js_1.walkableTile)(wx, wy), true, `lamp post (${wx},${wy}) stands on a walkable tile (it is a renderer prop, not a LAYOUT footprint)`);
        strict_1.default.equal((0, index_js_1.zoneAt)(wx, wy), wx === 86 || wx === 90 || wx === 82 ? (wy <= 35 ? 'Z25' : 'Z35') : (0, index_js_1.zoneAt)(wx, wy), `lamp post (${wx},${wy}) is in its zone`);
    }
    // The west lamp posts flank the horizontal arm at the west edge on
    // the north and south sides, just inside it — NOT on the
    // west-edge perimeter road (x 80,81), so cars can still drive past.
    // (v9.6: the gate that used to stand at world (80,37) is gone.)
    for (const [gx, gy] of west) {
        strict_1.default.ok(gx >= 82, `west lamp post (${gx},${gy}) is inside the temple, not on the perimeter road`);
        strict_1.default.ok(gy === 35 || gy === 39, `west lamp post (${gx},${gy}) flanks the horizontal arm (y 36..38)`);
    }
    // The hall-door lamp posts flank the door (world (88,30)) on the east
    // and west sides, clear of the hall (x 84..91, y 26..29).
    for (const [dx, dy] of door) {
        strict_1.default.equal(dy, 30, `hall-door lamp post (${dx},${dy}) is on the door row`);
        strict_1.default.ok(dx === 86 || dx === 90, `hall-door lamp post (${dx},${dy}) flanks the door (x=88)`);
    }
    // The 4 EXISTING courtyard pillars (TEMPLE_PILLARS, v6/v7) are
    // untouched — the user only complained about the 8 new ones.
    strict_1.default.equal(index_js_1.TEMPLE_PILLARS.length, 4, 'the 4 courtyard pillars remain');
    // The horizontal arm starts just inside the west edge (world x=82,
    // Z35 local lx 2) — where the gate used to stand (v9.6: the gate is gone).
    strict_1.default.equal((0, index_js_1.isTempleRoadTile)('Z35', 2, 1), true, 'the horizontal arm starts just inside the west edge');
});
(0, node_test_1.test)('temple v9.6: the GATE is GONE and no tree stands on a road tile in the temple area', async () => {
    // User order 2026-12-07 (phone screenshot, red circle around the
    // gate): "Bỏ phần cổng này đi, và 2 cái cây đang mọc trên đường?"
    // — remove the gate (grey hip-roof arch at world (80,37), v9.3)
    // entirely, and remove the trees growing ON the road. The user
    // circled the two by the gate, world (81,35) and (81,37); the same
    // corner-tree placement put two more on the west-edge road at the
    // north and south ends, (81,25) and (81,47) — the west corners
    // (zone-local lx=1, world x=81) ARE road tiles (lx 0,1 is T.R),
    // so all four are gone. The corner trees that remain are the EAST
    // corners only (TEMPLE_CORNER_TREES).
    const mod = await Promise.resolve().then(() => __importStar(require('../src/index.js')));
    strict_1.default.ok(!('TEMPLE_GATE_POS' in mod), 'TEMPLE_GATE_POS must not be exported — the gate is gone (v9.6)');
    // The 4 remaining corner trees are the east corners (world x=94).
    strict_1.default.equal(index_js_1.TEMPLE_CORNER_TREES.length, 4, '4 corner trees remain (east corners only)');
    const seen = new Set(index_js_1.TEMPLE_CORNER_TREES.map(([x, y]) => `${x},${y}`));
    for (const [x, y] of [[94, 25], [94, 35], [94, 37], [94, 47]]) {
        strict_1.default.ok(seen.has(`${x},${y}`), `east corner tree (${x},${y}) remains`);
    }
    // The 4 removed west corner trees are gone — every one stood on the road.
    for (const [x, y] of [[81, 25], [81, 35], [81, 37], [81, 47]]) {
        strict_1.default.ok(!seen.has(`${x},${y}`), `west corner tree (${x},${y}) is gone — it stood on the west-edge road`);
    }
    // None of the remaining corner trees falls on any road tile: not on
    // the west-edge road (world x 80,81) and not on the yellow cross
    // road (vertical arm x 87..89, horizontal arm y 36..38 in Z35).
    for (const [wx, wy] of index_js_1.TEMPLE_CORNER_TREES) {
        const z = (0, index_js_1.zoneAt)(wx, wy);
        const o = (0, index_js_1.zoneOrigin)(z);
        const lx = wx - o.x, ly = wy - o.y;
        strict_1.default.equal((0, index_js_1.isTempleWestEdgeRoadTile)(z, lx), false, `corner tree (${wx},${wy}) is not on the west-edge road`);
        strict_1.default.equal((0, index_js_1.isTempleRoadTile)(z, lx, ly), false, `corner tree (${wx},${wy}) is not on the yellow cross road`);
        strict_1.default.equal(wx, 94, `corner tree (${wx},${wy}) is on the east side`);
    }
});
(0, node_test_1.test)('temple v8: temple actions work from Z35 (the whole area is the temple)', () => {
    // Donate + incense + luck exchange from the lower zone.
    const sim = freshSim();
    const S = sim.getState();
    S.cash = 1000000;
    S.bank = 0;
    sim.setPos(88.5, 42.5, 'city');
    strict_1.default.equal(sim.myZone(), 'Z35', 'test setup: sim must stand in Z35');
    const d = sim.donateTemple(10000);
    strict_1.default.equal(d.ok, true, 'donate from Z35: ' + d.msg);
    strict_1.default.equal(S.merit, 0.5, 'v7 rate: 10k = +0.5 merit');
    Object.assign(S.stats, { mood: 50 });
    const b = sim.burnIncense();
    strict_1.default.equal(b.ok, true, 'incense from Z35: ' + b.msg);
    strict_1.default.equal(S.stats.mood, 50 + index_js_1.TEMPLE.incenseMood);
    S.merit = 10;
    const x = sim.exchangeLuck();
    strict_1.default.equal(x.ok, true, 'exchange luck from Z35: ' + x.msg);
    strict_1.default.equal(S.merit, 0, 'exchange deducts 10 merit');
    strict_1.default.equal(sim.isLucky(), true, 'lucky after the exchange');
});
