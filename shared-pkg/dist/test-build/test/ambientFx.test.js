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
// ============================================================================
// Ambient sprite sheets (shared/src/ambientFx.ts).
//   - every baked sheet on disk is valid: frame count, sheet size, every
//     rect on its grid, inside the sheet, unrotated;
//   - frame-from-time math loops at the sampled playback rate
//     (fish 7.5fps, bird 10fps, leaves/petals 3fps, fog 2.5fps,
//     firework 30fps);
//   - a corrupted sheet is rejected (the renderer then skips that effect
//     instead of drawing garbage).
// Run: npm test (in packages/shared).
// ============================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const fs = __importStar(require("node:fs"));
const path = __importStar(require("node:path"));
const ambientFx_js_1 = require("../src/ambientFx.js");
/** The sheet JSONs live in the client assets; find them from any build layout. */
function assetPath(name) {
    let dir = __dirname;
    for (let i = 0; i < 8; i++) {
        const cand = path.join(dir, 'packages', 'client', 'src', 'assets', name);
        if (fs.existsSync(cand))
            return cand;
        const parent = path.dirname(dir);
        if (parent === dir)
            break;
        dir = parent;
    }
    throw new Error(`${name} not found under any ancestor of ` + __dirname);
}
const ASSETS = path.dirname(assetPath(`${ambientFx_js_1.FISH_SPEC.key}.json`));
const SPECS = [
    ambientFx_js_1.FISH_SPEC,
    ambientFx_js_1.BIRD_SPEC,
    ambientFx_js_1.LEAVES_SPEC,
    ambientFx_js_1.PETALS_SPEC,
    ambientFx_js_1.LEAF_GLYPH_SPEC,
    ambientFx_js_1.PETAL_GLYPH_SPEC,
    ambientFx_js_1.FOG_SPEC,
    ambientFx_js_1.FIREWORK_SPEC,
];
for (const spec of SPECS) {
    (0, node_test_1.test)(`sheet ${spec.key}: JSON on disk is valid`, () => {
        const data = JSON.parse(fs.readFileSync(path.join(ASSETS, `${spec.key}.json`), 'utf8'));
        strict_1.default.deepEqual((0, ambientFx_js_1.validateAmbientSheet)(data, spec), []);
        strict_1.default.ok(fs.existsSync(path.join(ASSETS, `${spec.key}.png`)));
        strict_1.default.ok(spec.sheetW <= 4096 && spec.sheetH <= 4096, 'sheet fits the 4096 texture limit');
    });
}
(0, node_test_1.test)('frame math loops at the sampled playback rate', () => {
    strict_1.default.equal((0, ambientFx_js_1.ambientFrameAt)(0, ambientFx_js_1.FISH_SPEC), 0);
    strict_1.default.equal((0, ambientFx_js_1.ambientFrameAt)(1, ambientFx_js_1.FISH_SPEC), 7); // floor(1*7.5)
    strict_1.default.equal((0, ambientFx_js_1.ambientFrameAt)(4.8, ambientFx_js_1.FISH_SPEC), 0); // 36f @ 7.5fps = 4.8s loop
    strict_1.default.equal((0, ambientFx_js_1.ambientFrameAt)(10, ambientFx_js_1.LEAVES_SPEC), 0); // 30f @ 3fps = 10s loop
    strict_1.default.equal((0, ambientFx_js_1.ambientFrameAt)(1, ambientFx_js_1.LEAVES_SPEC), 3);
    strict_1.default.equal((0, ambientFx_js_1.ambientFrameAt)(12, ambientFx_js_1.FOG_SPEC), 0); // 30f @ 2.5fps = 12s loop
    strict_1.default.equal((0, ambientFx_js_1.ambientFrameAt)(2.4, ambientFx_js_1.BIRD_SPEC), 0); // 24f @ 10fps = 2.4s loop
    strict_1.default.equal((0, ambientFx_js_1.ambientFrameAt)(0, ambientFx_js_1.FIREWORK_SPEC), 0);
    strict_1.default.equal((0, ambientFx_js_1.ambientFrameAt)(3.7, ambientFx_js_1.FIREWORK_SPEC), 2); // floor(3.7*30)=111 % 109
    strict_1.default.equal((0, ambientFx_js_1.ambientFrameAt)(-5, ambientFx_js_1.FISH_SPEC), 0);
    strict_1.default.equal((0, ambientFx_js_1.ambientFrameAt)(NaN, ambientFx_js_1.FISH_SPEC), 0);
});
(0, node_test_1.test)('grid rects: first, last, and wrap', () => {
    strict_1.default.deepEqual((0, ambientFx_js_1.ambientGridRect)(0, ambientFx_js_1.FISH_SPEC), { x: 0, y: 0, w: 136, h: 80 });
    strict_1.default.deepEqual((0, ambientFx_js_1.ambientGridRect)(5, ambientFx_js_1.FISH_SPEC), { x: 680, y: 0, w: 136, h: 80 });
    strict_1.default.deepEqual((0, ambientFx_js_1.ambientGridRect)(6, ambientFx_js_1.FISH_SPEC), { x: 0, y: 80, w: 136, h: 80 });
    strict_1.default.deepEqual((0, ambientFx_js_1.ambientGridRect)(35, ambientFx_js_1.FISH_SPEC), { x: 680, y: 400, w: 136, h: 80 });
    strict_1.default.deepEqual((0, ambientFx_js_1.ambientGridRect)(36, ambientFx_js_1.FISH_SPEC), (0, ambientFx_js_1.ambientGridRect)(0, ambientFx_js_1.FISH_SPEC));
    strict_1.default.deepEqual((0, ambientFx_js_1.ambientGridRect)(108, ambientFx_js_1.FIREWORK_SPEC), {
        x: 2160,
        y: 2232,
        w: 240,
        h: 248,
    });
});
(0, node_test_1.test)('corrupted sheets are rejected', () => {
    const good = JSON.parse(fs.readFileSync(path.join(ASSETS, `${ambientFx_js_1.FISH_SPEC.key}.json`), 'utf8'));
    const wrongSize = structuredClone(good);
    wrongSize.meta.size.w = 1;
    strict_1.default.ok((0, ambientFx_js_1.validateAmbientSheet)(wrongSize, ambientFx_js_1.FISH_SPEC).length > 0);
    const short = structuredClone(good);
    short.frames = short.frames.slice(0, 5);
    strict_1.default.ok((0, ambientFx_js_1.validateAmbientSheet)(short, ambientFx_js_1.FISH_SPEC).length > 0);
    const badRect = structuredClone(good);
    badRect.frames[3].frame.x = 999;
    strict_1.default.ok((0, ambientFx_js_1.validateAmbientSheet)(badRect, ambientFx_js_1.FISH_SPEC).length > 0);
    const rotated = structuredClone(good);
    rotated.frames[0].rotated = true;
    strict_1.default.ok((0, ambientFx_js_1.validateAmbientSheet)(rotated, ambientFx_js_1.FISH_SPEC).length > 0);
    strict_1.default.deepEqual((0, ambientFx_js_1.validateAmbientSheet)(null, ambientFx_js_1.FISH_SPEC), [
        'sheet is not an object',
    ]);
    strict_1.default.deepEqual((0, ambientFx_js_1.validateAmbientSheet)({ frames: 'nope' }, ambientFx_js_1.FISH_SPEC).length > 0, true);
});
