"use strict";
// ============================================================================
// @hanoi-virtual/shared - Recipes & Crafting
// Ported from virtual-hanoi-3034e973.html
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.ITEM_CAT = exports.DAYNAMES = exports.TOPICS = exports.COOK_RECIPES = exports.CRAFT_RECIPES = void 0;
exports.getDayName = getDayName;
exports.getItemCategoryLabel = getItemCategoryLabel;
exports.CRAFT_RECIPES = [
    { id: 'ghe', out: 'f_ghe', mat: { go: 2 }, lv: 1 },
    { id: 'ban', out: 'f_ban', mat: { go: 4 }, lv: 1 },
    { id: 'tham', out: 'f_tham', mat: { vai: 4 }, lv: 2 },
    { id: 'ke', out: 'f_ke', mat: { go: 3 }, lv: 3 },
    { id: 'den', out: 'f_den', mat: { kim: 2, vai: 1 }, lv: 4 },
    { id: 'quat', out: 'f_quat', mat: { kim: 2, go: 1 }, lv: 4 },
    // P-CHAINS: sofa + TV require worker skill 5+ (energy 16)
    { id: 'sofa', out: 'f_sofa', mat: { go: 8, vai: 6 }, lv: 5 },
    { id: 'tv', out: 'f_tv', mat: { kim: 10, go: 7 }, lv: 6 },
];
exports.COOK_RECIPES = [
    { id: 'comcakho', out: 'comcakho', mat: { caro: 2, rau: 2 }, lv: 1 },
    { id: 'xoica', out: 'xoica', mat: { cachep: 1, rau: 2 }, lv: 1 },
    { id: 'bunca', out: 'bunca', mat: { cachep: 2, dua: 1 }, lv: 2 },
    { id: 'canhchua', out: 'canhchua', mat: { caloc: 1, cachua: 2 }, lv: 3, job: { fisher: 5 } },
];
// ── Constants for dialogue / UI ───────────────────────────────────────────
exports.TOPICS = [
    '🍜 Ẩm thực',
    '🎵 Âm nhạc',
    '🛵 Đi phượt',
    '📚 Sách',
    '🎮 Game',
    '🌳 Thiên nhiên',
];
exports.DAYNAMES = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];
exports.ITEM_CAT = {
    mat: 'Nguyên liệu',
    gift: 'Quà tặng',
    food: 'Đồ ăn',
    drink: 'Đồ uống',
    med: 'Thuốc',
    tool: 'Dụng cụ',
    vehicle: 'Phương tiện',
    seed: 'Hạt giống',
    crop: 'Nông sản',
    fish: 'Hải sản',
    furn: 'Nội thất',
    bait: 'Mồi câu',
};
function getDayName(day) {
    return exports.DAYNAMES[(day - 1) % 7];
}
function getItemCategoryLabel(cat) {
    return exports.ITEM_CAT[cat] || cat;
}
//# sourceMappingURL=recipes.js.map