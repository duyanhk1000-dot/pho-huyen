"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Phase 9 — POI name plates (HTML drawOverlay L3345/L3348-3349).
// Before the fix the FS renderer drew name labels only for ENTITIES
// (bots/NPCs/vendors/police) — buildings/POIs got no plates at all, even
// though the POI names already existed in world.ts. These tests prove the
// shared data + math the renderer draws from: the SIGN per-type colours
// verbatim from HTML L3345, the 15-tile range with the (15-d)/4 fade past
// 11 tiles (L3348), the -min(angle-6,34) lift, the lot1 owned-shop-name
// rule (L3349), and that every non-house POI resolves a plate anchor.
// The Pixi plate() geometry itself lives in client plates.ts (reused from
// Phase 8) and is verified by the headless screenshots.
// Run: npm test (in packages/shared).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const world_js_1 = require("../src/world.js");
(0, node_test_1.test)('POI_SIGN_COLORS is verbatim from HTML L3345 (22 entries)', () => {
    strict_1.default.deepEqual({ ...world_js_1.POI_SIGN_COLORS }, {
        grocery: ['#c8372d', '#fff3b0'],
        pho: ['#e3b04b', '#8a1f19'],
        bunchar: ['#e3b04b', '#8a1f19'],
        tradac: ['#8a5a00', '#ffe9a0'],
        tradac2: ['#2f7f78', '#ffffff'],
        bakery: ['#e3b04b', '#5a2a10'],
        tea: ['#3f8f4a', '#ffffff'],
        bank: ['#174a8b', '#ffffff'],
        pawn: ['#2b2a33', '#ffd34d'],
        clinic: ['#ffffff', '#2f8f4a'],
        police: ['#2f6fb5', '#ffffff'],
        supermarket: ['#c8372d', '#ffffff'],
        vegmarket: ['#3f8f4a', '#fff3b0'],
        buyer: ['#8a5a30', '#fff3b0'],
        clothes: ['#d9708f', '#ffffff'],
        studio: ['#7a55a8', '#ffffff'],
        cafe: ['#5a3a2a', '#ffe9a0'],
        arcade: ['#d9708f', '#fff3b0'],
        foodcourt: ['#c8372d', '#fff3b0'],
        factory: ['#55555f', '#ffd34d'],
        swap: ['#e3b04b', '#5a2a10'],
        event: ['#c8372d', '#ffe9a0'],
    });
    strict_1.default.deepEqual([...world_js_1.POI_SIGN_DEFAULT], ['#174a8b', '#f3f1e8']);
});
(0, node_test_1.test)('poiSignColors: per-type colours, blue-enamel default for unlisted types', () => {
    strict_1.default.deepEqual([...(0, world_js_1.poiSignColors)('grocery')], ['#c8372d', '#fff3b0']);
    strict_1.default.deepEqual([...(0, world_js_1.poiSignColors)('pho')], ['#e3b04b', '#8a1f19']);
    strict_1.default.deepEqual([...(0, world_js_1.poiSignColors)('bank')], ['#174a8b', '#ffffff']);
    strict_1.default.deepEqual([...(0, world_js_1.poiSignColors)('clinic')], ['#ffffff', '#2f8f4a']);
    strict_1.default.deepEqual([...(0, world_js_1.poiSignColors)('clothes')], ['#d9708f', '#ffffff']);
    strict_1.default.deepEqual([...(0, world_js_1.poiSignColors)('studio')], ['#7a55a8', '#ffffff']);
    // Types with no SIGN entry (home, board, lot1, lot2, post, ...) use the default.
    strict_1.default.deepEqual([...(0, world_js_1.poiSignColors)('lot1')], ['#174a8b', '#f3f1e8']);
    strict_1.default.deepEqual([...(0, world_js_1.poiSignColors)('board')], ['#174a8b', '#f3f1e8']);
    strict_1.default.deepEqual([...(0, world_js_1.poiSignColors)('home')], ['#174a8b', '#f3f1e8']);
    strict_1.default.deepEqual([...(0, world_js_1.poiSignColors)('vending')], ['#174a8b', '#f3f1e8']);
});
(0, node_test_1.test)('poiPlateAlpha: 1 within 11 tiles, (15-d)/4 fade to 0 at 15 (HTML L3348)', () => {
    strict_1.default.equal((0, world_js_1.poiPlateAlpha)(0), 1);
    strict_1.default.equal((0, world_js_1.poiPlateAlpha)(11), 1);
    strict_1.default.equal((0, world_js_1.poiPlateAlpha)(12), 0.75);
    strict_1.default.equal((0, world_js_1.poiPlateAlpha)(13), 0.5);
    strict_1.default.equal((0, world_js_1.poiPlateAlpha)(14), 0.25);
    strict_1.default.equal((0, world_js_1.poiPlateAlpha)(15), 0);
    strict_1.default.equal((0, world_js_1.poiPlateAlpha)(16), 0);
    strict_1.default.equal((0, world_js_1.poiPlateAlpha)(100), 0);
});
(0, node_test_1.test)('poiPlateLift: -min(angle-6, 34) — capped at 34, not always 34', () => {
    strict_1.default.equal((0, world_js_1.poiPlateLift)(12), 6);
    strict_1.default.equal((0, world_js_1.poiPlateLift)(24), 18); // lot1 Z11
    strict_1.default.equal((0, world_js_1.poiPlateLift)(30), 24); // grocery Z20, pho Z11
    strict_1.default.equal((0, world_js_1.poiPlateLift)(34), 28); // supermarket Z23
    strict_1.default.equal((0, world_js_1.poiPlateLift)(40), 34); // capped
    strict_1.default.equal((0, world_js_1.poiPlateLift)(46), 34); // bank Z14
    strict_1.default.equal((0, world_js_1.poiPlateLift)(56), 34);
});
(0, node_test_1.test)('poiPlateLabel: uppercase names; lot1 shows the owned shop name (HTML L3349)', () => {
    const lot1 = world_js_1.POI_LIST.find((p) => p.type === 'lot1');
    const grocery = world_js_1.POI_LIST.find((p) => p.type === 'grocery');
    strict_1.default.equal((0, world_js_1.poiPlateLabel)(lot1), 'MẶT BẰNG SỐ 1');
    strict_1.default.equal((0, world_js_1.poiPlateLabel)(lot1, null), 'MẶT BẰNG SỐ 1');
    strict_1.default.equal((0, world_js_1.poiPlateLabel)(lot1, { owned: false, name: 'Quán nhỏ' }), 'MẶT BẰNG SỐ 1');
    strict_1.default.equal((0, world_js_1.poiPlateLabel)(lot1, { owned: true, name: 'Quán nhỏ' }), 'QUÁN NHỎ');
    strict_1.default.equal((0, world_js_1.poiPlateLabel)(lot1, { owned: true, name: 'Phở 24h' }), 'PHỞ 24H');
    // An owned shop does NOT rename any other POI.
    strict_1.default.equal((0, world_js_1.poiPlateLabel)(grocery, { owned: true, name: 'Quán nhỏ' }), 'TẠP HÓA BÀ TÁM');
    strict_1.default.equal((0, world_js_1.poiPlateLabel)(grocery), 'TẠP HÓA BÀ TÁM');
    const bank = world_js_1.POI_LIST.find((p) => p.type === 'bank');
    strict_1.default.equal((0, world_js_1.poiPlateLabel)(bank), 'NGÂN HÀNG CÂY ĐA');
});
(0, node_test_1.test)('every non-house POI resolves a plate anchor (Phase 8 plateAnchorFor)', () => {
    const nonHouse = world_js_1.POI_LIST.filter((p) => p.type !== 'house');
    // Temple expansion (2026-12-06): 46 old + 10 new (chua/bell/thap + 7 huts)
    // + v7 (2026-12-06): 2 more (second thap pagoda + phatba Lady Buddha)
    // − v9.2 (2026-12-07): 1 fewer (west pagoda removed)
    // − v9.4 (2026-12-07): 1 fewer (Z35 hut removed — no houses in the temple area)
    // − 2026-12-13: 1 fewer (Z05 hut removed — dense pine forest).
    strict_1.default.equal(nonHouse.length, 55);
    const missing = nonHouse.filter((p) => (0, world_js_1.plateAnchorFor)(p) === null);
    strict_1.default.deepEqual(missing.map((p) => p.key), []);
    // Pinned anchors (spot checks from the live POI map).
    strict_1.default.deepEqual((0, world_js_1.plateAnchorFor)(world_js_1.POI_LIST.find((p) => p.type === 'grocery')), {
        wx: 12.5, wy: 30, angle: 30,
    });
    strict_1.default.deepEqual((0, world_js_1.plateAnchorFor)(world_js_1.POI_LIST.find((p) => p.type === 'bank')), {
        wx: 69.5, wy: 18, angle: 46,
    });
    strict_1.default.deepEqual((0, world_js_1.plateAnchorFor)(world_js_1.POI_LIST.find((p) => p.type === 'lot1')), {
        wx: 20.5, wy: 22, angle: 24,
    });
});
