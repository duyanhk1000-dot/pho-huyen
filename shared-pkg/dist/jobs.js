"use strict";
// ============================================================================
// @hanoi-virtual/shared - Crops, Fish, Jobs, Skills
// Ported from virtual-hanoi-3034e973.html
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.SKILL_IDS = exports.JOB_IDS = exports.xpNeed = exports.MAXLV = exports.SKILLS = exports.JOBS = exports.NOTE_COL = exports.NOTES = exports.BIZ_MENU = exports.DISHES = exports.FISHES = exports.CROPS = void 0;
exports.pickFishLevel = pickFishLevel;
exports.pickGoldLevel = pickGoldLevel;
exports.pickFishInLevel = pickFishInLevel;
const constants_js_1 = require("./constants.js");
exports.CROPS = {
    rau: { n: 'Rau muống', e: '🥬', seed: 'hat_rau', lvl: 1, grow: 6, yield: [3, 5], col: '#4fa33a' },
    cachua: { n: 'Cà chua', e: '🍅', seed: 'hat_cachua', lvl: 2, grow: 10, yield: [3, 4], col: '#d4402f' },
    dua: { n: 'Dưa leo', e: '🥒', seed: 'hat_dua', lvl: 3, grow: 14, yield: [3, 5], col: '#5fb04a' },
    ot: { n: 'Ớt chỉ thiên', e: '🌶️', seed: 'hat_ot', lvl: 4, grow: 18, yield: [3, 4], col: '#e0452d' },
    bi: { n: 'Bí đỏ', e: '🎃', seed: 'hat_bi', lvl: 5, grow: 24, yield: [2, 3], col: '#e08a2d' },
};
exports.FISHES = [
    { id: 'caro', lvl: 1, w: 60 },
    { id: 'cachep', lvl: 1, w: 30 },
    { id: 'cadiec', lvl: 2, w: 40 },
    { id: 'catre', lvl: 3, w: 25 },
    { id: 'catram', lvl: 4, w: 20 },
    { id: 'caloc', lvl: 5, w: 15 },
    { id: 'cahoi', lvl: 6, w: 10 },
    { id: 'cavang', lvl: 7, w: 5 },
];
// ── Fishing redesign (2026-12-03, user spec; rates revised 2026-12-04) ──────
// The pool is picked LEVEL-first, then a fish within that level (two rnd()
// draws, level first). GREEN zone: own level 40%, level+1 5%, the remaining
// 55% split among ALL lower levels (lv−1 down to lv1) proportionally to
// each level's TOTAL w weight. Edges: lv1 has no lower levels, so the 55%
// folds into own (95% own / 5% lv2); lv7 has no +1, so the 5% folds into
// own (45% own / 55% lower). Levels clamp to [1,7] (lv8+ fishes the lv7
// rule). GOLD zone (pickGoldLevel): 50% own level / 50% level+1; at lv7
// (no +1) 100% own level. Pure helpers taking the draw fn so tests can
// drive them deterministically; finishCast passes the shared rnd().
function pickFishLevel(lv, r) {
    const c = (0, constants_js_1.clamp)(lv, 1, 7);
    const x = r();
    const own = c === 1 ? 0.95 : c === 7 ? 0.45 : 0.4;
    if (x < own)
        return c;
    // At lv7 the +1 slice folds into own (up = 0); at lv1 it is the only
    // other slice. The rescale below MUST use this same `up` — using the
    // literal 0.05 at lv7 would map the [0.45, 0.5) range onto lv1.
    const up = c === 7 ? 0 : 0.05;
    if (x < own + up)
        return c + 1;
    if (c === 1)
        return 2; // No lower levels; x fell in the +1 slice.
    // Lower levels: the remaining 55% split by each level's total w.
    let tot = 0;
    const lowers = [];
    for (let L = 1; L < c; L++) {
        const w = exports.FISHES.filter((f) => f.lvl === L).reduce((s, f) => s + f.w, 0);
        lowers.push({ lvl: L, w });
        tot += w;
    }
    // x is in [own+up, 1): rescale into the lower split. Default to the
    // last (highest) lower level so a float edge lands on c−1, not on lv1.
    let y = ((x - own - up) / (1 - own - up)) * tot;
    let pick = lowers[lowers.length - 1].lvl;
    for (const e of lowers) {
        y -= e.w;
        if (y <= 0) {
            pick = e.lvl;
            break;
        }
    }
    return pick;
}
/** Gold zone: 50% own level / 50% level+1; lv7 has no +1, so 100% own. */
function pickGoldLevel(lv, r) {
    const c = (0, constants_js_1.clamp)(lv, 1, 7);
    if (c === 7)
        return 7;
    return r() < 0.5 ? c : c + 1;
}
/** Pick one fish of the given level by its w weight (one rnd() draw). */
function pickFishInLevel(lv, r) {
    const pool = exports.FISHES.filter((f) => f.lvl === lv);
    const tot = pool.reduce((s, f) => s + f.w, 0);
    let x = r() * tot;
    let f = pool[0];
    for (const p of pool) {
        x -= p.w;
        if (x <= 0) {
            f = p;
            break;
        }
    }
    return f;
}
exports.DISHES = [
    { id: 'pho', n: 'Phở', e: '🍜' },
    { id: 'bun', n: 'Bún chả', e: '🍲' },
    { id: 'cuon', n: 'Bánh cuốn', e: '🥟' },
    { id: 'nem', n: 'Nem rán', e: '🍤' },
    { id: 'tra', n: 'Trà đá', e: '🍵' },
    { id: 'cf', n: 'Cà phê', e: '☕' },
    { id: 'che', n: 'Chè', e: '🍧' },
    { id: 'com', n: 'Cơm tấm', e: '🍚' },
];
exports.BIZ_MENU = [
    { id: 'tradac', n: 'Trà đá', e: '🍵', ref: 8000, cost: 2500, w: 5 },
    { id: 'caphe', n: 'Cà phê sữa', e: '☕', ref: 22000, cost: 7000, w: 4 },
    { id: 'banhmi', n: 'Bánh mì', e: '🥖', ref: 18000, cost: 6000, w: 3 },
    { id: 'nuocmia', n: 'Nước mía', e: '🧃', ref: 12000, cost: 4000, w: 3 },
    // P-CHAINS: own items (from player inventory)
    { id: 'rau', n: 'Rau muống', e: '🥬', ref: 7000, cost: 4000, w: 3, own: true },
    { id: 'cachua', n: 'Cà chua', e: '🍅', ref: 16500, cost: 10000, w: 3, own: true },
    { id: 'caro', n: 'Cá rô', e: '🐟', ref: 7000, cost: 4000, w: 2, own: true },
    // P-CHAINS2: cooked dishes & high-end furniture
    { id: 'comcakho', n: 'Cơm cá kho', e: '🍛', ref: 38000, cost: 16000, w: 3, own: true },
    { id: 'xoica', n: 'Xôi cá', e: '🍘', ref: 42000, cost: 16500, w: 3, own: true },
    { id: 'bunca', n: 'Bún cá', e: '🍲', ref: 52000, cost: 32000, w: 3, own: true },
    { id: 'canhchua', n: 'Canh chua cá lóc', e: '🥘', ref: 68000, cost: 41000, w: 3, own: true },
    { id: 'f_sofa', n: 'Ghế sofa', e: '🛋️', ref: 480000, cost: 132000, w: 1, own: true },
    { id: 'f_tv', n: 'Ti vi', e: '📺', ref: 650000, cost: 183000, w: 1, own: true },
];
exports.NOTES = [500000, 200000, 100000, 50000, 20000, 10000, 5000, 2000, 1000];
exports.NOTE_COL = {
    500000: '#3aa7c9',
    200000: '#b5482f',
    100000: '#4c9a5b',
    50000: '#d9708f',
    20000: '#3f6fc4',
    10000: '#b8883a',
    5000: '#7a55a8',
    2000: '#8c8c6a',
    1000: '#9a9a9a',
};
exports.JOBS = {
    worker: {
        n: 'Công nhân xưởng',
        e: '🏭',
        skill: 'congnhan',
        where: 'Nhà máy cơ khí Thịnh Vượng',
        desc: 'Kiểm tra sản phẩm trên dây chuyền: đạt thì cho qua, lỗi thì loại. Được lương và nguyên liệu để chế tác.',
        unlock: {
            2: 'Dây chuyền nhanh hơn, lương cao hơn',
            3: 'Chế tác Kệ gỗ',
            4: 'Chế tác Đèn ngủ, Quạt cây',
            5: 'Chế tác Ghế sofa',
            6: 'Chế tác Ti vi',
        },
    },
    shipper: {
        n: 'Shipper',
        e: '🛵',
        skill: 'giaohang',
        where: 'Bến xe phía Bắc / Kho giao hàng số 2',
        desc: 'Nhận đơn → lấy hàng → giao đúng địa chỉ trước khi hết giờ. Trời mưa phí cao hơn.',
        unlock: {
            2: 'Đơn xa hơn, phí cao hơn',
            3: 'Đơn có tip',
            5: 'Đơn hỏa tốc (thưởng lớn)',
        },
    },
    waiter: {
        n: 'Phục vụ bàn',
        e: '🍜',
        skill: 'phucvu',
        where: 'Phở Gánh Bà Hoa, Bún chả Ông Bảy',
        desc: 'Nhớ món khách gọi, bưng đúng món ra đúng bàn trước khi khách hết kiên nhẫn.',
        unlock: {
            2: 'Thêm 1 bàn',
            4: 'Thêm 1 bàn, khách kiên nhẫn ít hơn',
            6: 'Khách VIP tip lớn',
        },
    },
    cashier: {
        n: 'Thu ngân',
        e: '🧾',
        skill: 'banhang',
        where: 'Siêu thị Sao Vàng',
        desc: 'Quét hàng, tính tiền và thối lại đúng số tiền cho khách.',
        unlock: {
            2: 'Giỏ hàng nhiều món hơn',
            4: 'Khách trả bằng tờ lớn',
            6: 'Hoa hồng cao',
        },
    },
    farmer: {
        n: 'Nông dân',
        e: '🌱',
        skill: 'trongtrot',
        where: 'Ruộng Rau Đồng Xanh',
        desc: 'Gieo hạt → tưới nước → thu hoạch. Cấp cao mở loại cây giá trị cao.',
        unlock: {
            2: 'Cà chua',
            3: 'Dưa leo',
            4: 'Ớt chỉ thiên',
            5: 'Bí đỏ',
        },
    },
    fisher: {
        n: 'Ngư dân',
        e: '🎣',
        skill: 'cauca',
        where: 'Ao Sen Làng, Hồ Trung Tâm',
        desc: 'Thả câu, chờ cá cắn, giật đúng nhịp. Cấp cao câu được cá quý.',
        unlock: {
            2: 'Cá diếc',
            3: 'Cá trê',
            4: 'Cá trắm',
            5: 'Cá lóc',
            6: 'Cá hồi',
            7: 'Cá vàng hiếm',
        },
    },
    // ── Woodcutting (2026-12-10, user order "Tạo khu rừng và game nhỏ của
    // chặt gỗ đi"): free-form job like fisher (no shifts). Chopping happens
    // in Z05 Đồi Thông; the mini-game is axe-drop on a sliding log
    // (woodcut.ts). Wood ('go', 9.000đ) still sells at the workshop shop
    // too — chopping is an extra source, never a replacement.
    woodcutter: {
        n: 'Tiều phu',
        e: '🪓',
        skill: 'chatgo',
        where: 'Đồi Thông',
        desc: 'Chặt thông trên Đồi Thông lấy gỗ tấm. Rìu rơi trúng vạch xanh thì được gỗ, trúng vạch vàng (cấp 3+) thì được gấp đôi.',
        unlock: {
            2: 'Vạch xanh rộng hơn',
            3: 'Vạch vàng giữa thân cây (được 2 gỗ)',
            5: 'Vạch xanh rộng hơn nữa',
            7: 'Vạch vàng rộng hơn',
        },
    },
    // ── Mining (2026-12-13, user order: both mini-games in Z05 Đồi
    // Thông, mine cave in the NE corner; numbers locked 2026-12-11):
    // free-form job like fisher/woodcutter (no shifts). Đào-vàng style
    // drill in the cave (mining.ts); ore ('quang') smelts 3 → 1 linh
    // kiện at the cave furnace. The shop still sells kim too — mining
    // is an extra source, never a replacement.
    miner: {
        n: 'Thợ mỏ',
        e: '⛏️',
        skill: 'daomo',
        where: 'Hang mỏ Đồi Thông',
        desc: 'Khoan trong hang mỏ ở góc Đồi Thông: mũi khoan đung đưa, chạm để thả xuống kéo quặng lên. Quặng sắt luyện thành linh kiện ở lò cạnh hang.',
        unlock: {
            2: 'Mũi khoan thép, kéo nhanh hơn',
            3: 'Quặng vàng ở sâu nhiều hơn',
            5: 'Khoan hiện đại có đèn',
            7: 'Khoan tối tân, quặng to dưới đáy hầm',
        },
    },
    owner: {
        n: 'Chủ quán nhỏ',
        e: '🏪',
        skill: 'kinhdoanh',
        where: 'Mặt bằng cho thuê, Phố Bánh Cuốn',
        desc: 'Thuê mặt bằng, nhập hàng, đặt giá, thuê nhân viên và theo dõi lãi lỗ.',
        unlock: {
            2: 'Thuê được 1 nhân viên',
            4: 'Thuê được 2 nhân viên',
        },
    },
};
exports.SKILLS = {
    congnhan: 'Công nhân',
    suckhoe: 'Thể lực',
    giaohang: 'Giao hàng',
    phucvu: 'Phục vụ',
    banhang: 'Bán hàng',
    trongtrot: 'Trồng trọt',
    cauca: 'Câu cá',
    chatgo: 'Chặt gỗ',
    daomo: 'Đào mỏ',
    kinhdoanh: 'Kinh doanh',
    kheotay: 'Khéo tay',
    nauan: 'Nấu ăn',
};
exports.MAXLV = 10;
const xpNeed = (lv) => 30 + 25 * lv * lv;
exports.xpNeed = xpNeed;
exports.JOB_IDS = Object.keys(exports.JOBS);
exports.SKILL_IDS = Object.keys(exports.SKILLS);
//# sourceMappingURL=jobs.js.map