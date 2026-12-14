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
// Animated plaza fountain (PixelFX sheet) — tests.
//   - the sheet JSON on disk is valid: 60 frames @ 30fps = a 2s loop, every
//     frame rect 120x104 inside the 960x832 sheet, matching the 8-column
//     grid (the renderer refuses the sheet and falls back to the old static
//     sprite when this fails — the plaza is never left empty);
//   - frame-from-time math (floor(t*30) % 60, looping);
//   - placement is the plaza-centre spot (moved 2026-12-04): Z12 local
//     (9,8) -> world (41,20), 2x2 blocked footprint, pivot (60,96) =
//     bottom-centre ground point; the footprint blocks movement in the
//     shared rule (walkableTile) so nobody can stand on the fountain, and
//     the old spot (40.5,18.5) — the Z12 map-travel target — is walkable.
// Run: npm test (in packages/shared).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const fs = __importStar(require("node:fs"));
const path = __importStar(require("node:path"));
const index_js_1 = require("../src/index.js");
const world_js_1 = require("../src/world.js");
/** The sheet JSON lives in the client assets; find it from any build layout. */
function readSheetJson() {
    let dir = __dirname;
    for (let i = 0; i < 8; i++) {
        const cand = path.join(dir, 'packages', 'client', 'src', 'assets', 'fountain-square.json');
        if (fs.existsSync(cand))
            return JSON.parse(fs.readFileSync(cand, 'utf8'));
        const parent = path.dirname(dir);
        if (parent === dir)
            break;
        dir = parent;
    }
    throw new Error('fountain-square.json not found under any ancestor of ' + __dirname);
}
(0, node_test_1.test)('fountain: sheet JSON on disk is valid (60f @ 30fps, rects in bounds, on-grid)', () => {
    const data = readSheetJson();
    strict_1.default.deepEqual((0, index_js_1.validateFountainSheet)(data), []);
    strict_1.default.equal(data.meta.size.w, index_js_1.FOUNTAIN_SHEET_W);
    strict_1.default.equal(data.meta.size.h, index_js_1.FOUNTAIN_SHEET_H);
    strict_1.default.equal(data.meta.pixelfx.fps, index_js_1.FOUNTAIN_FPS);
    strict_1.default.equal(data.meta.pixelfx.frames, index_js_1.FOUNTAIN_FRAMES);
    strict_1.default.equal(data.frames.length, index_js_1.FOUNTAIN_FRAMES);
    // 60 frames @ 30fps = a 2s loop.
    strict_1.default.equal(index_js_1.FOUNTAIN_FRAMES / index_js_1.FOUNTAIN_FPS, 2);
    for (let i = 0; i < data.frames.length; i++) {
        const r = data.frames[i].frame;
        strict_1.default.equal(r.w, index_js_1.FOUNTAIN_FRAME_W, `frame ${i} width`);
        strict_1.default.equal(r.h, index_js_1.FOUNTAIN_FRAME_H, `frame ${i} height`);
        strict_1.default.ok(r.x >= 0 && r.y >= 0, `frame ${i} inside sheet`);
        strict_1.default.ok(r.x + r.w <= index_js_1.FOUNTAIN_SHEET_W && r.y + r.h <= index_js_1.FOUNTAIN_SHEET_H, `frame ${i} inside sheet`);
        strict_1.default.deepEqual(r, (0, index_js_1.fountainGridRect)(i), `frame ${i} on the 8-column grid`);
        strict_1.default.equal(data.frames[i].rotated, false, `frame ${i} unrotated`);
    }
});
(0, node_test_1.test)('fountain: frame-from-time — floor(t*30) % 60, looping', () => {
    const cases = [
        [0, 0],
        [1 / 30, 1],
        [0.5, 15],
        [1.999, 59],
        [2, 0], // loop point
        [2.5, 15],
        [61.5, 45], // 1845 frames % 60
        [-1, 0], // negative clamps to 0
        [Number.NaN, 0],
        [Number.POSITIVE_INFINITY, 0],
    ];
    for (const [t, want] of cases) {
        strict_1.default.equal((0, index_js_1.fountainFrameAt)(t), want, `t=${t}`);
    }
});
(0, node_test_1.test)('fountain: placement is the plaza-centre spot — Z12 local (9,8) -> world (41,20), 2x2 blocks', () => {
    strict_1.default.equal(index_js_1.FOUNTAIN_ZONE, 'Z12');
    strict_1.default.equal(index_js_1.FOUNTAIN_LOCAL_X, 9);
    strict_1.default.equal(index_js_1.FOUNTAIN_LOCAL_Y, 8);
    // Moved 2026-12-04 (user order): 7 o'clock +2 tiles (+wy), 4 o'clock
    // +1 tile (+wx), from local (8,6) / world (40,18).
    const o = (0, world_js_1.zoneOrigin)('Z12');
    strict_1.default.deepEqual({ x: o.x + index_js_1.FOUNTAIN_LOCAL_X, y: o.y + index_js_1.FOUNTAIN_LOCAL_Y }, { x: 41, y: 20 });
    strict_1.default.deepEqual([...index_js_1.FOUNTAIN_BLOCK_OFFSETS], [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
    ]);
    // Exactly the 2x2 square, no duplicates, no strays.
    const seen = new Set(index_js_1.FOUNTAIN_BLOCK_OFFSETS.map(([x, y]) => `${x},${y}`));
    strict_1.default.equal(seen.size, 4);
    for (const [x, y] of index_js_1.FOUNTAIN_BLOCK_OFFSETS) {
        strict_1.default.ok(x === 0 || x === 1, `offset x=${x}`);
        strict_1.default.ok(y === 0 || y === 1, `offset y=${y}`);
    }
});
(0, node_test_1.test)('fountain: the 2x2 footprint resolves to world tiles (41,20),(42,20),(41,21),(42,21)', () => {
    strict_1.default.deepEqual([...world_js_1.FOUNTAIN_TILES].sort((a, b) => a.x - b.x || a.y - b.y), [
        { x: 41, y: 20 },
        { x: 41, y: 21 },
        { x: 42, y: 20 },
        { x: 42, y: 21 },
    ]);
    strict_1.default.ok((0, world_js_1.isFountainTile)(41, 20));
    strict_1.default.ok((0, world_js_1.isFountainTile)(42.7, 21.2), 'fractional coords floor to the tile');
    strict_1.default.ok(!(0, world_js_1.isFountainTile)(40, 18), 'old spot is no longer a fountain tile');
    strict_1.default.ok(!(0, world_js_1.isFountainTile)(41, 22));
});
(0, node_test_1.test)('fountain: solid obstacle — the 2x2 is unwalkable, the old spot is walkable again', () => {
    for (const [x, y] of [
        [41, 20],
        [42, 20],
        [41, 21],
        [42, 21],
    ]) {
        strict_1.default.equal((0, world_js_1.walkableTile)(x, y), false, `fountain tile (${x},${y}) must block`);
        strict_1.default.equal((0, world_js_1.walkableTile)(x + 0.5, y + 0.5), false, `centre of (${x},${y}) must block`);
        strict_1.default.equal((0, world_js_1.canStandApprox)(x + 0.5, y + 0.5, 0.26, 'city'), false);
    }
    // Old footprint (40,18),(41,18),(40,19),(41,19): plaza pavement, free now.
    for (const [x, y] of [
        [40, 18],
        [41, 18],
        [40, 19],
        [41, 19],
    ]) {
        strict_1.default.equal((0, world_js_1.walkableTile)(x, y), true, `old tile (${x},${y}) must be walkable`);
    }
});
(0, node_test_1.test)('fountain: the Z12 map-travel target (40.5,18.5) is standable again', () => {
    // startMapTravel walks to zoneOrigin('Z12') + (8.5, 6.5); the move frees
    // it from the fountain footprint, so the known Z12 travel failure (the
    // waypoint cancelling after 5s) should clear — probe to confirm live.
    strict_1.default.equal((0, world_js_1.canStandApprox)(40.5, 18.5, 0.26, 'city'), true);
    strict_1.default.equal((0, world_js_1.walkableTile)(40, 18), true);
});
(0, node_test_1.test)('fountain: pivot is the bottom-centre ground point, scale starts at 1:1', () => {
    strict_1.default.equal(index_js_1.FOUNTAIN_ORIGIN_X, 60);
    strict_1.default.equal(index_js_1.FOUNTAIN_ORIGIN_Y, 96);
    strict_1.default.equal(index_js_1.FOUNTAIN_FRAME_W, 120);
    strict_1.default.equal(index_js_1.FOUNTAIN_FRAME_H, 104);
    strict_1.default.equal(index_js_1.FOUNTAIN_SCALE, 1);
});
(0, node_test_1.test)('fountain: invalid sheets are rejected', () => {
    strict_1.default.ok((0, index_js_1.validateFountainSheet)(null).length > 0);
    strict_1.default.ok((0, index_js_1.validateFountainSheet)({}).length > 0);
    const good = readSheetJson();
    const wrongFps = JSON.parse(JSON.stringify(good));
    wrongFps.meta.pixelfx.fps = 24;
    strict_1.default.ok((0, index_js_1.validateFountainSheet)(wrongFps).length > 0);
    const short = JSON.parse(JSON.stringify(good));
    short.frames = short.frames.slice(0, 30);
    short.meta.pixelfx.frames = 30;
    strict_1.default.ok((0, index_js_1.validateFountainSheet)(short).length > 0);
    const outOfBounds = JSON.parse(JSON.stringify(good));
    outOfBounds.frames[7].frame.x = 900;
    strict_1.default.ok((0, index_js_1.validateFountainSheet)(outOfBounds).length > 0);
});
