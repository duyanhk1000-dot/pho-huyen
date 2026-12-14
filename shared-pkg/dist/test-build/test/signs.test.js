"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Phase 8 — street signs + house numbers (HTML L336-337, L2525, L3347, L3350).
// Before the fix the FS had NO trace of either: the sspole prop was placed
// at every zone corner but no street-name plates were ever drawn, and the
// house numbers already stored on POI_LIST.num were never rendered.
// These tests prove the shared data + fade math the renderer draws from:
// STREET_H/V verbatim, one sign per zone corner (24), the HTML fade
// formulas (street (10-d)/3 within 10 tiles, house (7-d)/2 when d < 7),
// house numbers 2-98 on untagged houses only, and the building anchors
// (plateAnchorFor) the plates hang from. The Pixi plate() geometry itself
// lives in client plates.ts and is verified by the headless screenshots.
// Run: npm test (in packages/shared).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const world_js_1 = require("../src/world.js");
(0, node_test_1.test)('STREET_H / STREET_V use the renamed Phố Huyện names (HTML L336-337 originals renamed)', () => {
    strict_1.default.deepEqual([...world_js_1.STREET_H], [
        'Phố Giấy Dó', 'Phố Nón Lá', 'Phố Cầu Đá', 'Phố Bột Gạo',
    ]);
    strict_1.default.deepEqual([...world_js_1.STREET_V], [
        'Phố Bánh Mỳ', 'Phố Chợ Gà', 'Đường Hồ Sen', 'Phố Thợ Đồng', 'Đường Mùa Xuân',
        // Temple expansion (2026-12-06): the new eastern column (Z05/Z15/Z25/Z35).
        'Đường Chùa Tịnh Tâm',
    ]);
});
(0, node_test_1.test)('SIGNS: one per zone corner (24), h by row, v by column', () => {
    strict_1.default.equal(world_js_1.SIGNS.length, 24);
    const byZone = new Map(world_js_1.SIGNS.map((s) => [s.zone, s]));
    strict_1.default.equal(byZone.size, 24);
    // Z00 corner (2,2): row 0, col 0.
    strict_1.default.deepEqual(byZone.get('Z00'), {
        x: 2, y: 2, h: 'Phố Giấy Dó', v: 'Phố Bánh Mỳ', zone: 'Z00',
    });
    // Z12 plaza corner (34,14): row 1, col 2.
    strict_1.default.deepEqual(byZone.get('Z12'), {
        x: 34, y: 14, h: 'Phố Nón Lá', v: 'Đường Hồ Sen', zone: 'Z12',
    });
    // Z22 lake corner (34,26): row 2, col 2.
    strict_1.default.deepEqual(byZone.get('Z22'), {
        x: 34, y: 26, h: 'Phố Cầu Đá', v: 'Đường Hồ Sen', zone: 'Z22',
    });
    // Z34 corner (66,38): row 3, col 4.
    strict_1.default.deepEqual(byZone.get('Z34'), {
        x: 66, y: 38, h: 'Phố Bột Gạo', v: 'Đường Mùa Xuân', zone: 'Z34',
    });
});
(0, node_test_1.test)('streetSignAlpha: HTML L3350 fade (10-d)/3, shown within 10 tiles', () => {
    strict_1.default.equal((0, world_js_1.streetSignAlpha)(0), 1);
    strict_1.default.equal((0, world_js_1.streetSignAlpha)(7), 1);
    strict_1.default.equal((0, world_js_1.streetSignAlpha)(8.5), 0.5);
    strict_1.default.equal((0, world_js_1.streetSignAlpha)(10), 0);
    strict_1.default.equal((0, world_js_1.streetSignAlpha)(11), 0);
    strict_1.default.equal((0, world_js_1.streetSignAlpha)(100), 0);
});
(0, node_test_1.test)('houseNumAlpha: HTML L3347 fade (7-d)/2, shown when d < 7', () => {
    strict_1.default.equal((0, world_js_1.houseNumAlpha)(0), 1);
    strict_1.default.equal((0, world_js_1.houseNumAlpha)(5), 1);
    strict_1.default.equal((0, world_js_1.houseNumAlpha)(6), 0.5);
    strict_1.default.equal((0, world_js_1.houseNumAlpha)(7), 0);
    strict_1.default.equal((0, world_js_1.houseNumAlpha)(100), 0);
});
(0, node_test_1.test)('house numbers: 13 untagged houses numbered 2-98, 7 tagged houses null', () => {
    const houses = world_js_1.POI_LIST.filter((p) => p.type === 'house');
    strict_1.default.equal(houses.length, 20);
    const numbered = houses.filter((p) => p.num !== null);
    const tagged = houses.filter((p) => p.num === null);
    strict_1.default.equal(numbered.length, 13);
    strict_1.default.equal(tagged.length, 7);
    for (const p of numbered) {
        strict_1.default.ok(p.num >= 2 && p.num <= 98, `${p.key} num ${p.num}`);
    }
    // Tagged houses carry a tag name (Tòa/Tháp/Dãy trọ), never a number.
    strict_1.default.ok(tagged.every((p) => /Tòa|Tháp|Dãy trọ/.test(p.name)));
    // Seeded values are stable (mulberry(20261128) in buildPoiMap).
    const first = houses.find((p) => p.key === 'h_Z02_2');
    strict_1.default.equal(first?.num, 95);
    const spawnHouse = houses.find((p) => p.key === 'h_Z20_35');
    strict_1.default.equal(spawnHouse?.num, 25);
});
(0, node_test_1.test)('plateAnchorFor: building base point + angle (HTML L3347-3348 anchor)', () => {
    const first = world_js_1.POI_LIST.find((p) => p.key === 'h_Z02_2');
    // Z02 first house: LAYOUT [house,3,3,3,3,34,...] at ox=32,oy=0 →
    // base (35+1+.5, 3+3) = (36.5, 6), angle 34.
    strict_1.default.deepEqual((0, world_js_1.plateAnchorFor)(first), { wx: 36.5, wy: 6, angle: 34 });
    // House lift is always exactly -20: every house angle is >= 30, so
    // min(angle-8, 20) = 20 for all of them.
    for (const p of world_js_1.POI_LIST.filter((x) => x.type === 'house')) {
        const a = (0, world_js_1.plateAnchorFor)(p);
        strict_1.default.equal(Math.min(a.angle - 8, 20), 20, p.key);
    }
    // Unknown zone / no matching building resolves to null.
    strict_1.default.equal((0, world_js_1.buildingOf)({ zone: 'Z99', type: 'house', tx: 0, ty: 0 }), null);
    strict_1.default.equal((0, world_js_1.plateAnchorFor)({ zone: 'Z99', type: 'house', tx: 0, ty: 0 }), null);
});
