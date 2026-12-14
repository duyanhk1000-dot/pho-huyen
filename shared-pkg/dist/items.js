"use strict";
// ============================================================================
// @hanoi-virtual/shared - Item Catalog (ITEMS)
// Ported verbatim from virtual-hanoi-3034e973.html lines 227-320+
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.ITEM_IDS = exports.ITEMS = void 0;
exports.getItem = getItem;
exports.getPrice = getPrice;
exports.ITEMS = {
    // ── Food ────────────────────────────────────────────────────────────────
    banhmi: { n: 'Bánh mì', e: '🥖', c: 'food', p: 15000, fx: { hunger: 30, mood: 2 } },
    xoi: { n: 'Xôi xéo', e: '🍙', c: 'food', p: 20000, fx: { hunger: 38, mood: 2 } },
    banhcuon: { n: 'Bánh cuốn', e: '🥟', c: 'food', p: 28000, fx: { hunger: 42, mood: 4 } },
    pho: { n: 'Phở bò', e: '🍜', c: 'food', p: 45000, fx: { hunger: 62, mood: 6 } },
    bunchar: { n: 'Bún chả', e: '🍲', c: 'food', p: 48000, fx: { hunger: 66, mood: 8 } },
    comtam: { n: 'Cơm tấm', e: '🍚', c: 'food', p: 40000, fx: { hunger: 58, mood: 4 } },
    nemran: { n: 'Nem rán', e: '🍤', c: 'food', p: 30000, fx: { hunger: 30, mood: 6 } },
    che: { n: 'Chè thái', e: '🍧', c: 'food', p: 15000, fx: { hunger: 10, thirst: 10, mood: 7 } },
    // ── Drinks ──────────────────────────────────────────────────────────────
    nuoc: { n: 'Nước lọc', e: '💧', c: 'drink', p: 8000, fx: { thirst: 42 } },
    tradac: { n: 'Trà đá', e: '🍵', c: 'drink', p: 5000, fx: { thirst: 32 } },
    nuocmia: { n: 'Nước mía', e: '🧃', c: 'drink', p: 12000, fx: { thirst: 36, mood: 2 } },
    caphe: { n: 'Cà phê sữa', e: '☕', c: 'drink', p: 22000, fx: { thirst: 15, energy: 18, mood: 4 } },
    tratranh: { n: 'Trà chanh', e: '🍋', c: 'drink', p: 15000, fx: { thirst: 38, mood: 3 } },
    // ── Bia hơi / Snacks (P-BIAHOI) ────────────────────────────────────────
    biahoi: { n: 'Bia hơi', e: '🍺', c: 'drink', p: 12000, fx: { thirst: 30, mood: 6 } },
    lacrang: { n: 'Lạc rang', e: '🥜', c: 'food', p: 8000, fx: { hunger: 12, mood: 2 } },
    nemchua: { n: 'Nem chua', e: '🍖', c: 'food', p: 15000, fx: { hunger: 16, mood: 4 } },
    // ── Meds ────────────────────────────────────────────────────────────────
    thuoc: { n: 'Thuốc cảm', e: '💊', c: 'med', p: 30000, fx: { health: 28 } },
    vitamin: { n: 'Vitamin C', e: '🍊', c: 'med', p: 20000, fx: { health: 10, mood: 3, stamina: 20 } },
    // ── Tools / Vehicles / Bait ────────────────────────────────────────────
    cancau: { n: 'Cần câu', e: '🎣', c: 'tool', p: 80000, pawn: true },
    moi: { n: 'Mồi câu', e: '🪱', c: 'bait', p: 500 },
    // ── Pet (P-SINKS) ───────────────────────────────────────────────────────
    vongco: { n: 'Vòng cổ thú cưng', e: '🎀', c: 'tool', p: 200000 },
    dochoi: { n: 'Đồ chơi thú cưng', e: '🎾', c: 'tool', p: 300000 },
    nhathu: { n: 'Nhà thú cưng', e: '🏠', c: 'tool', p: 1000000 },
    // ── Vehicles ───────────────────────────────────────────────────────────
    tuigiao: { n: 'Túi giao hàng', e: '🎒', c: 'tool', p: 150000, pawn: true, note: '+10% phí ship' },
    xedap: { n: 'Xe đạp', e: '🚲', c: 'vehicle', p: 1750000, pawn: true, speed: 1.35 },
    xemay: { n: 'Xe máy', e: '🛵', c: 'vehicle', p: 22500000, pawn: true, speed: 2.0 },
    xemay_hot: { n: 'Xe máy "không giấy tờ"', e: '🛵', c: 'vehicle', p: 1500000, hot: true, speed: 2.0 },
    xehoi: { n: 'Ô tô', e: '🚗', c: 'vehicle', p: 150000000, pawn: true, speed: 2.5, note: 'Cần nhà riêng + gara + đã có xe máy' },
    // ── Seeds ───────────────────────────────────────────────────────────────
    hat_rau: { n: 'Hạt rau muống', e: '🌱', c: 'seed', p: 4000, crop: 'rau' },
    hat_cachua: { n: 'Hạt cà chua', e: '🌱', c: 'seed', p: 8000, crop: 'cachua' },
    hat_dua: { n: 'Hạt dưa leo', e: '🌱', c: 'seed', p: 14000, crop: 'dua' },
    hat_ot: { n: 'Hạt ớt', e: '🌱', c: 'seed', p: 24000, crop: 'ot' },
    hat_bi: { n: 'Hạt bí đỏ', e: '🌱', c: 'seed', p: 45000, crop: 'bi' },
    // ── Crops ───────────────────────────────────────────────────────────────
    rau: { n: 'Rau muống', e: '🥬', c: 'crop', p: 6000, fx: { hunger: 14 } },
    cachua: { n: 'Cà chua', e: '🍅', c: 'crop', p: 14500, fx: { hunger: 12, thirst: 8 } },
    dua: { n: 'Dưa leo', e: '🥒', c: 'crop', p: 21500, fx: { hunger: 8, thirst: 14 } },
    ot: { n: 'Ớt chỉ thiên', e: '🌶️', c: 'crop', p: 35000, fx: { hunger: 4 } },
    bi: { n: 'Bí đỏ', e: '🎃', c: 'crop', p: 95000, fx: { hunger: 22 } },
    // ── Fish ────────────────────────────────────────────────────────────────
    caro: { n: 'Cá rô', e: '🐟', c: 'fish', p: 3000 },
    cachep: { n: 'Cá chép', e: '🐠', c: 'fish', p: 6000 },
    cadiec: { n: 'Cá diếc', e: '🐟', c: 'fish', p: 7000 },
    catre: { n: 'Cá trê', e: '🐡', c: 'fish', p: 9000 },
    catram: { n: 'Cá trắm', e: '🐡', c: 'fish', p: 10500 },
    caloc: { n: 'Cá lóc', e: '🐟', c: 'fish', p: 12000 },
    cahoi: { n: 'Cá hồi', e: '🐠', c: 'fish', p: 16500 },
    cavang: { n: 'Cá vàng hiếm', e: '✨', c: 'fish', p: 21000 },
    // ── Cooked Dishes (P-CHAINS §3A) ──────────────────────────────────────
    comcakho: { n: 'Cơm cá kho', e: '🍛', c: 'food', p: 38000, fx: { hunger: 58, mood: 4 } },
    xoica: { n: 'Xôi cá', e: '🍘', c: 'food', p: 42000, fx: { hunger: 52, mood: 3 } },
    bunca: { n: 'Bún cá', e: '🍲', c: 'food', p: 52000, fx: { hunger: 60, mood: 5 } },
    canhchua: { n: 'Canh chua cá lóc', e: '🥘', c: 'food', p: 68000, fx: { hunger: 66, mood: 6 } },
    // ── Premium Food (P-SINKS: ăn sang) ────────────────────────────────────
    comga: { n: 'Cơm gà Hải Nam', e: '🍗', c: 'food', p: 150000, fx: { hunger: 80, mood: 20 } },
    laurieu: { n: 'Lẩu riêu cua', e: '🍲', c: 'food', p: 200000, fx: { hunger: 80, mood: 20 } },
    tiechaisan: { n: 'Tiệc hải sản', e: '🦐', c: 'food', p: 250000, fx: { hunger: 80, mood: 20 } },
    // ── Furniture (size: w×d ô) ───────────────────────────────────────────
    f_ban: { n: 'Bàn gỗ', e: '🪑', c: 'furn', p: 180000, pawn: true, w: 2, d: 1, col: '#a8743d' },
    f_ghe: { n: 'Ghế mây', e: '🪑', c: 'furn', p: 60000, pawn: true, w: 1, d: 1, col: '#c99b57' },
    f_sach: { n: 'Tủ sách', e: '📚', c: 'furn', p: 220000, pawn: true, w: 1, d: 1, col: '#7a4b2a', tall: 22 },
    f_cay: { n: 'Chậu cây', e: '🪴', c: 'furn', p: 75000, pawn: true, w: 1, d: 1, col: '#3f8f4a', tall: 14 },
    f_den: { n: 'Đèn ngủ', e: '💡', c: 'furn', p: 90000, pawn: true, w: 1, d: 1, col: '#f2c94c', tall: 14, glow: true },
    f_tv: { n: 'Ti vi', e: '📺', c: 'furn', p: 650000, pawn: true, w: 2, d: 1, col: '#2b2f3a', tall: 14 },
    f_tham: { n: 'Thảm hoa', e: '🟥', c: 'furn', p: 120000, pawn: true, w: 2, d: 2, col: '#b8453a', flat: true },
    f_tranh: { n: 'Tranh phố cổ', e: '🖼️', c: 'furn', p: 140000, pawn: true, w: 1, d: 1, col: '#3e6fa8', tall: 26 },
    f_quat: { n: 'Quạt cây', e: '🌀', c: 'furn', p: 160000, pawn: true, w: 1, d: 1, col: '#cfd6dc', tall: 22 },
    f_sofa: { n: 'Ghế sofa', e: '🛋️', c: 'furn', p: 480000, pawn: true, w: 2, d: 1, col: '#2f7f78', tall: 12 },
    f_ke: { n: 'Kệ gỗ', e: '🗄️', c: 'furn', p: 120000, pawn: true, w: 1, d: 1, col: '#8a6a45', tall: 20 },
    // ── Rare / Auction Furniture (P-SINKS) ────────────────────────────────
    f_binh: { n: 'Bình gốm cổ', e: '🏺', c: 'furn', p: 900000, pawn: true, w: 1, d: 1, col: '#3f7aa8', tall: 24, rare: true },
    f_densao: { n: 'Đèn ông sao', e: '⭐', c: 'furn', p: 380000, pawn: true, w: 1, d: 1, col: '#e8584a', tall: 20, glow: true, rare: true },
    f_dongho: { n: 'Tranh Đông Hồ', e: '🐖', c: 'furn', p: 650000, pawn: true, w: 1, d: 1, col: '#c9a14a', tall: 26, rare: true },
    f_peugeot: { n: 'Xe đạp cổ Peugeot', e: '🚲', c: 'furn', p: 2000000, pawn: true, w: 1, d: 1, col: '#3a5a3a', tall: 14, rare: true },
    f_dongho_co: { n: 'Đồng hồ cũ', e: '🕰️', c: 'furn', p: 5000000, pawn: true, w: 1, d: 1, col: '#8a6a45', tall: 20, rare: true },
    f_amtusa: { n: 'Bộ ấm tử sa', e: '🫖', c: 'furn', p: 3000000, pawn: true, w: 1, d: 1, col: '#6a4a2a', tall: 14, rare: true },
    f_xemayco: { n: 'Xe máy cổ', e: '🛵', c: 'furn', p: 4000000, pawn: true, w: 2, d: 1, col: '#2f5a3a', tall: 14, rare: true },
    f_xichlo: { n: 'Xe xích lô cổ', e: '🛺', c: 'furn', p: 1000000, pawn: true, w: 2, d: 1, col: '#8a5a2a', tall: 14, rare: true },
    f_xichlo_vang: { n: 'Xe xích lô mạ vàng', e: '🛺', c: 'furn', p: 5000000, pawn: true, w: 2, d: 1, col: '#c9a14a', tall: 14, rare: true },
    // ── Luxury Furniture (×5 design price, P-SINKS) ───────────────────────
    f_beca: { n: 'Bể cá cảnh', e: '🐠', c: 'furn', p: 15000000, pawn: true, w: 2, d: 1, col: '#3f7aa8', tall: 18 },
    f_sonmai: { n: 'Tranh sơn mài', e: '🖼️', c: 'furn', p: 7500000, pawn: true, w: 1, d: 1, col: '#8a2f2f', tall: 26 },
    f_golim: { n: 'Bộ bàn ghế gỗ lim', e: '🪑', c: 'furn', p: 10000000, pawn: true, w: 2, d: 1, col: '#5a3a1a', tall: 12 },
    f_denchum: { n: 'Đèn chùm pha lê', e: '💡', c: 'furn', p: 12500000, pawn: true, w: 1, d: 1, col: '#e8d9a0', tall: 22, glow: true },
    // ── Gifts ───────────────────────────────────────────────────────────────
    hoa: { n: 'Bó hoa', e: '💐', c: 'gift', p: 45000, fx: { mood: 5 } },
    gau: { n: 'Gấu bông', e: '🧸', c: 'gift', p: 60000 },
    // ── Materials ───────────────────────────────────────────────────────────
    go: { n: 'Gỗ tấm', e: '🪵', c: 'mat', p: 9000 },
    vai: { n: 'Cuộn vải', e: '🧵', c: 'mat', p: 10000 },
    kim: { n: 'Linh kiện', e: '🔩', c: 'mat', p: 12000 },
    // Mining (2026-12-13): iron ore from the Z05 cave; 3 smelt → 1 kim.
    quang: { n: 'Quặng sắt', e: '⛏️', c: 'mat', p: 4000 },
};
/** All item IDs */
exports.ITEM_IDS = Object.keys(exports.ITEMS);
/** Get item def by ID (with fallback) */
function getItem(id) {
    return exports.ITEMS[id] ?? { n: id, e: '❓', c: 'tool', p: 0 };
}
/** Get item price with demand multiplier (server-authoritative) */
function getPrice(id, demand = 1) {
    const it = exports.ITEMS[id];
    if (!it)
        return 0;
    // P2 FIX: demand was applied TWICE (it.p * m * (demand||1) where m=demand).
    // HTML SRV.price applies it once: p = round(ITEMS[id].p * m / 500) * 500.
    return Math.max(500, Math.round(it.p * demand / 500) * 500);
}
//# sourceMappingURL=items.js.map