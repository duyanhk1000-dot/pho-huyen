"use strict";
// ============================================================================
// @hanoi-virtual/shared - World data (zones, POIs, shops, quests, layout)
// Ported verbatim from virtual-hanoi-3034e973.html (ver 9):
//   ZW/ZH/ZS L460, ZONES L461, POIDEF L470, SHOPS L519, NPCDEF L549,
//   QUESTS L564, DAILY L585, BOTS L599, ZONE_SAFE L612, ROOM L623,
//   LAYOUT L2385, BSTYLE/POI_FROM/STAFF_TYPES L2375-2400.
// Numbers, names, greetings and prices are NOT changed here — this file is
// data only. The server re-exports it (server/src/world.ts).
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.TEMPLE_LAMP_POSTS = exports.TEMPLE_LAMP_POST_DESIGN = exports.TEMPLE_SOUTH_EDGE_Y = exports.TEMPLE_NORTH_EDGE_Y = exports.TEMPLE_WEST_EDGE_X = exports.TEMPLE_PILLARS = exports.HALL_SEATS = exports.HALL = exports.ROOM = exports.ZONE_SAFE = exports.POLICE_ROUTES = exports.VENDOR_DEFS = exports.NPC_POI = exports.CHAT_REPLIES = exports.GOSSIP_LINES = exports.THIEF_GOSSIP = exports.AMBIENT_LINES = exports.RARE = exports.SHOPMUL5 = exports.MK_CHIPS = exports.MK_PROF = exports.TRADE_POOL = exports.GRUDGE_GOSSIP = exports.GRUDGE_COLD_LINES = exports.BOT_FOOD_POI_TYPES = exports.BOT_WAGE = exports.BOT_JOB_POI = exports.BOTS = exports.DAILY = exports.QUESTS = exports.NPCDEF = exports.SHOP_DEFS = exports.SHOPS = exports.DEEP_NIGHT_CLOSED_ACTS = exports.DEEP_NIGHT_OPEN_ACTS = exports.DEEP_NIGHT_END_HOUR = exports.DEEP_NIGHT_START_HOUR = exports.POIDEF = exports.Z05_SCENERY_PINES = exports.Z05_FOREST_PATH_TILES = exports.MINE_FURNACE = exports.MINE_CAVE = exports.CHOP_TREES = exports.ZONES = exports.MH = exports.MW = exports.ZS_Y = exports.ZS_X = exports.ZH = exports.ZW = void 0;
exports.MOPED_DEFS = exports.PET_COLS = exports.PET_CAT_NAMES = exports.PET_DOG_NAMES = exports.PET_ORIGINALS = exports.SPAWN_ZONE = exports.SPAWN_KEEP_CLEAR = exports.SPAWN_MAX_RING = exports.SPAWN_MIN_SEP = exports.SPAWN_CENTRE = exports.FARM_PLOT_TILES = exports.FISHING_SPOTS = exports.MINE_SOLID_TILES = exports.TEMPLE_FOUNTAIN_TILES = exports.FOUNTAIN_TILES = exports.POI_SIGN_DEFAULT = exports.POI_SIGN_COLORS = exports.SIGNS = exports.STREET_V = exports.STREET_H = exports.POI_MAP = exports.POI_LIST = exports.STAFF_TYPES = exports.LAYOUT = exports.POI_FROM = exports.BSTYLE = exports.TEMPLE = exports.SEATED_POSE = exports.SEATED_SPRITE_TAP_RECT = exports.HALL_MERIT_BOARD_RECT = exports.HALL_MERIT_BOARD_POLY = exports.HALL_MERIT_BOARD = exports.HALL_BURNERS = exports.HALL_CANDLES = exports.PHATBA_DESIGN = exports.BELL_TOWER_DESIGN = exports.PAGODA_TIERS = exports.TEMPLE_FOUNTAIN_LOCAL_Y = exports.TEMPLE_FOUNTAIN_LOCAL_X = exports.TEMPLE_FOUNTAIN_ZONE = exports.TEMPLE_CORNER_TREES = void 0;
exports.mineCaveCenter = mineCaveCenter;
exports.isDeepNightHour = isDeepNightHour;
exports.venueActOpen = venueActOpen;
exports.tradeInvFor = tradeInvFor;
exports.isTempleZone = isTempleZone;
exports.trafficLaneCrossesTemple = trafficLaneCrossesTemple;
exports.isTempleWestEdgeRoadTile = isTempleWestEdgeRoadTile;
exports.isTempleRoadTile = isTempleRoadTile;
exports.isTempleWestEdgeRoadPos = isTempleWestEdgeRoadPos;
exports.hallCushionScenePos = hallCushionScenePos;
exports.hallCushionAt = hallCushionAt;
exports.pointInHallMeritBoard = pointInHallMeritBoard;
exports.findFreeCushion = findFreeCushion;
exports.buildPoiMap = buildPoiMap;
exports.poiPos = poiPos;
exports.shipFrom = shipFrom;
exports.shipTo = shipTo;
exports.streetSignAlpha = streetSignAlpha;
exports.houseNumAlpha = houseNumAlpha;
exports.buildingOf = buildingOf;
exports.plateAnchorFor = plateAnchorFor;
exports.poiSignColors = poiSignColors;
exports.poiPlateAlpha = poiPlateAlpha;
exports.poiPlateLift = poiPlateLift;
exports.poiPlateLabel = poiPlateLabel;
exports.zoneOrigin = zoneOrigin;
exports.zoneAt = zoneAt;
exports.isWaterTile = isWaterTile;
exports.waterBlocksAt = waterBlocksAt;
exports.isFountainTile = isFountainTile;
exports.isMineSolidTile = isMineSolidTile;
exports.nearestFishingSpot = nearestFishingSpot;
exports.nearWater = nearWater;
exports.farmPlotCentre = farmPlotCentre;
exports.walkableTile = walkableTile;
exports.canStandApprox = canStandApprox;
exports.nearSpawnKeepClear = nearSpawnKeepClear;
exports.pathCrossesSpawnKeepClear = pathCrossesSpawnKeepClear;
exports.findFreeSpawn = findFreeSpawn;
const constants_js_1 = require("./constants.js");
const fountainFx_js_1 = require("./fountainFx.js");
exports.ZW = 6;
exports.ZH = 4;
exports.ZS_X = 16;
exports.ZS_Y = 12;
exports.MW = exports.ZW * exports.ZS_X;
exports.MH = exports.ZH * exports.ZS_Y;
exports.ZONES = [
    /*row0*/ { id: 'Z00', name: 'Ruộng Rau Đồng Xanh', type: 'farm' },
    { id: 'Z01', name: 'Ao Sen Làng', type: 'pond' },
    { id: 'Z02', name: 'Ngõ Cây Đa', type: 'res' },
    { id: 'Z03', name: 'Khu Tập Thể An Hòa', type: 'apt' },
    { id: 'Z04', name: 'Bến Xe Phía Bắc', type: 'bus' },
    { id: 'Z05', name: 'Đồi Thông', type: 'grove' },
    /*row1*/ { id: 'Z10', name: 'Chợ Gạo', type: 'market' },
    { id: 'Z11', name: 'Phố Bánh Cuốn', type: 'food' },
    { id: 'Z12', name: 'Quảng Trường Hồ Sen', type: 'plaza' },
    { id: 'Z13', name: 'Phố Lò Gốm', type: 'shops' },
    { id: 'Z14', name: 'Khu Dịch Vụ Trung Tâm', type: 'service' },
    { id: 'Z15', name: 'Khu Dân Cư Mới', type: 'res' },
    /*row2*/ { id: 'Z20', name: 'Ngõ Khởi Đầu', type: 'start' },
    { id: 'Z21', name: 'Phố Cổ Thợ Đồng', type: 'old' },
    { id: 'Z22', name: 'Hồ Trung Tâm', type: 'lake' },
    { id: 'Z23', name: 'Trung Tâm Thương Mại Sao Vàng', type: 'mall' },
    { id: 'Z24', name: 'Đồn Công An Quận', type: 'police' },
    { id: 'Z25', name: 'Chùa Tịnh Tâm', type: 'temple' },
    /*row3*/ { id: 'Z30', name: 'Chung Cư An Bình', type: 'tower' },
    { id: 'Z31', name: 'Kho Giao Hàng Số 2', type: 'depot' },
    { id: 'Z32', name: 'Công Viên Thanh Niên', type: 'park' },
    { id: 'Z33', name: 'Khu Trọ Sinh Viên', type: 'student' },
    { id: 'Z34', name: 'Xưởng Cơ Khí Thịnh Vượng', type: 'industry' },
    { id: 'Z35', name: 'Khu Dân Cư Chùa', type: 'temple' },
];
// ── Woodcutting trees — Z05 Đồi Thông (2026-12-10) ────────────────────────
// The 8 choppable pines (Sim.startChop / finishChop, woodcut.ts). Local
// zone coords (lx 0..15, ly 0..11); world x = 80 + lx, y = ly (Z05 is
// row 0, col 5, origin (80, 0) via zoneOrigin). Constraints kept: lx 2–13,
// ly 2–10, spread out (no two trees adjacent — min Chebyshev distance 3).
// The dense scenery forest below keeps a full 3×3 clearing around each
// one, so the axe + gold-band marker stays readable and tappable. These
// trees block movement like other trees.
exports.CHOP_TREES = [
    { id: 'pine1', lx: 2, ly: 2 },
    { id: 'pine2', lx: 12, ly: 2 },
    { id: 'pine3', lx: 2, ly: 5 },
    { id: 'pine4', lx: 12, ly: 5 },
    { id: 'pine5', lx: 2, ly: 8 },
    { id: 'pine6', lx: 5, ly: 9 },
    { id: 'pine7', lx: 9, ly: 9 },
    { id: 'pine8', lx: 13, ly: 8 },
];
// ── Mine cave — Z05 Đồi Thông NE corner (2026-12-13, user order: both
// mini-games in Z05, cave in the corner, forest around) ─────────────────
// Cave footprint local lx 13–15 × ly 2–3 (centre local (14.5, 3.0));
// the smelting furnace sits just west of the cave mouth at local
// (12, 3). Touch rule (Sim.startMine / smeltOre): city scene + zone
// Z05 + within 2.5 tiles of the cave centre (world x = 80 + lx).
exports.MINE_CAVE = { lx: 13, ly: 2, w: 3, d: 2 };
exports.MINE_FURNACE = { lx: 12, ly: 3 };
/** Cave centre in world tiles: (94.5, 3.0). */
function mineCaveCenter() {
    const o = zoneOrigin('Z05');
    return { x: o.x + exports.MINE_CAVE.lx + exports.MINE_CAVE.w / 2, y: o.y + exports.MINE_CAVE.ly + exports.MINE_CAVE.d / 2 };
}
const z05TileKey = (lx, ly) => lx + ',' + ly;
const z05PathKeys = new Set();
for (let lx = 2; lx <= 11; lx++)
    z05PathKeys.add(z05TileKey(lx, 6)); // west entrance → cave spur
for (let ly = 2; ly <= 11; ly++)
    z05PathKeys.add(z05TileKey(7, ly)); // north ↔ south entrances
for (let ly = 3; ly <= 5; ly++)
    z05PathKeys.add(z05TileKey(11, ly)); // spur north to the furnace
for (let lx = 12; lx <= 14; lx++)
    z05PathKeys.add(z05TileKey(lx, 4)); // cave-mouth apron
exports.Z05_FOREST_PATH_TILES = [...z05PathKeys]
    .map((k) => { const [lx, ly] = k.split(',').map(Number); return { lx, ly }; })
    .sort((a, b) => a.ly - b.ly || a.lx - b.lx);
exports.Z05_SCENERY_PINES = (() => {
    const clear = new Set(z05PathKeys);
    // Entrance aprons (grass, not dirt): west / north / south.
    for (const [lx, ly] of [[2, 7], [6, 2], [8, 2], [6, 11], [8, 11]]) {
        clear.add(z05TileKey(lx, ly));
    }
    // 3×3 clearing around every choppable pine.
    for (const t of exports.CHOP_TREES) {
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++)
                clear.add(z05TileKey(t.lx + dx, t.ly + dy));
        }
    }
    // Cave + furnace apron, including the approach west of the furnace.
    for (let ly = 2; ly <= 4; ly++) {
        for (let lx = 11; lx <= 15; lx++)
            clear.add(z05TileKey(lx, ly));
    }
    const pines = [];
    for (let ly = 2; ly <= 11; ly++) {
        for (let lx = 2; lx <= 15; lx++) {
            if (!clear.has(z05TileKey(lx, ly)))
                pines.push({ lx, ly });
        }
    }
    return pines;
})();
exports.POIDEF = {
    home: { name: 'Nhà trọ Bà Lan', e: '🏠', who: 'Phòng của bạn', acts: [{ t: 'Vào phòng trọ', do: 'home' }] },
    grocery: { name: 'Tạp hóa Bà Tám', e: '🏪', who: 'Bà Tám', say: 'Bánh mì nóng, nước mát đây con!', acts: [{ t: 'Mua đồ', do: 'shop:grocery' }] },
    pho: { name: 'Phở Gánh Bà Hoa', e: '🍜', who: 'Bà Hoa', say: 'Phở nóng hổi, vào ăn đi cháu!', acts: [{ t: 'Ăn tại quán', do: 'shop:pho' }, { t: 'Nhận ca phục vụ bàn', do: 'job:waiter' }] },
    bunchar: { name: 'Bún Chả Ông Bảy', e: '🍲', who: 'Ông Bảy', say: 'Chả nướng than hoa đây!', acts: [{ t: 'Ăn tại quán', do: 'shop:bunchar' }, { t: 'Nhận ca phục vụ bàn', do: 'job:waiter' }] },
    // P-BIAHOI (2026-12-01): the tea stall next to lot2 (Z11, tile 13,8) became
    // a bia hoi stall — this is the ONLY 'tradac' POI in LAYOUT, so only this
    // stall changed; the 6 'tradac2' stalls elsewhere are still tea stalls.
    // Separate 'biahoi' shop (the old 'tradac' shop stays for tradac2).
    tradac: { name: 'Quán Bia Hơi', e: '🍺', who: 'Chú Lâm bia hơi', say: 'Bia hơi mát lạnh, làm cốc không cháu!', acts: [{ t: 'Mua bia hơi', do: 'shop:biahoi' }] },
    lot1: { name: 'Mặt bằng số 1', e: '🏪', who: 'Mặt bằng kinh doanh', acts: [{ t: 'Quản lý quán', do: 'biz' }] },
    lot2: { name: 'Mặt bằng số 2', e: '🏬', who: 'Mặt bằng cho thuê (sắp mở)', acts: [{ t: 'Xem thông tin', do: 'lot2' }] },
    vegmarket: { name: 'Sạp rau Chợ Gạo', e: '🥬', who: 'Chị Nụ', say: 'Rau tươi mới hái sáng nay! Mua nhiều chị bớt cho.', acts: [{ t: 'Mua đồ ăn nhanh', do: 'shop:market' }, { t: 'Mua nông sản (mặc cả)', do: 'haggleBuy' }] },
    buyer: { name: 'Thu mua nông sản', e: '⚖️', who: 'Chú Đạt thu mua', say: 'Rau, cá đem lại đây chú cân cho. Sáng sớm chú trả giá cao hơn nhé!', acts: [{ t: 'Bán nông sản & cá (mặc cả)', do: 'buyer' }] },
    board: { name: 'Bảng tin Hồ Sen', e: '📌', who: 'Bảng tin cộng đồng', acts: [{ t: 'Việc làm & hợp đồng', do: 'board' }, { t: 'Sổ nhiệm vụ', do: 'quests' }] },
    clothes: { name: 'Mốt Phố – Quần áo', e: '👕', who: 'Chị Vân', say: 'Đồ mới về, em thử đi!', acts: [{ t: 'Mua quần áo', do: 'shop:clothes' }] },
    studio: { name: 'Xưởng Thiết Kế Pixel', e: '🎨', who: 'Anh Kiên', say: 'Vẽ mẫu áo của riêng em đi.', acts: [{ t: 'Thiết kế áo của bạn', do: 'studio' }] },
    furniture: { name: 'Nội thất Gỗ Việt', e: '🛋️', who: 'Chú Mộc', say: 'Đồ gỗ chắc chắn, giá phải chăng.', acts: [{ t: 'Mua nội thất', do: 'shop:furniture' }] },
    cafe: { name: 'Cà phê Phố Gốm', e: '☕', who: 'Bạn Minh', say: 'Cà phê sữa đá nhé?', acts: [{ t: 'Gọi đồ uống', do: 'shop:cafe' }] },
    bank: { name: 'Ngân hàng Cây Đa', e: '🏦', who: 'Chị Linh', say: 'Chào bạn, bạn cần giao dịch gì ạ?', acts: [{ t: 'Gửi / rút tiền', do: 'bank' }] },
    pawn: { name: 'Cầm đồ Tín Nghĩa', e: '💎', who: 'Chú Tín', say: 'Cầm cố có chuộc, lãi minh bạch.', acts: [{ t: 'Cầm đồ', do: 'pawn' }] },
    clinic: { name: 'Phòng khám Hồng Ngọc', e: '🏥', who: 'Bác sĩ Hồng', say: 'Bạn thấy trong người thế nào?', acts: [{ t: 'Khám & chữa (50.000 ₫)', do: 'clinic' }, { t: 'Mua thuốc', do: 'shop:pharmacy' }] },
    post: { name: 'Bưu điện Khu Trung Tâm', e: '📮', who: 'Anh bưu tá', say: 'Có đơn cần giao gấp đây.', acts: [{ t: 'Nhận đơn giao hàng', do: 'job:shipper' }] },
    depot: { name: 'Bến xe – Điều phối', e: '🚌', who: 'Anh Hùng điều phối', say: 'Có đơn là có tiền, nhanh chân lên!', acts: [{ t: 'Nhận đơn giao hàng', do: 'job:shipper' }, { t: 'Nói chuyện', do: 'talk:hung' }] },
    depot2: { name: 'Kho Giao Hàng Số 2', e: '📦', who: 'Chị Mai kho', say: 'Hàng xếp sẵn rồi, em lấy đơn đi.', acts: [{ t: 'Nhận đơn giao hàng', do: 'job:shipper' }] },
    supermarket: { name: 'Siêu thị Sao Vàng', e: '🛒', who: 'Chị Thu', say: 'Siêu thị đang cần thu ngân.', acts: [{ t: 'Mua đồ', do: 'shop:supermarket' }, { t: 'Nhận ca thu ngân', do: 'job:cashier' }] },
    mall: { name: 'Sàn Giao Dịch Sao Vàng', e: '🏷️', who: 'Máy giao dịch', acts: [{ t: 'Mở chợ trực tuyến', do: 'market' }] },
    police: { name: 'Đồn Công An Quận', e: '🚓', who: 'Đồn trưởng', say: 'Có gì cần trình báo?', acts: [{ t: 'Làm việc với công an', do: 'police' }] },
    farmer: { name: 'Chòi Bác Tư', e: '🧑‍🌾', who: 'Bác Tư', say: 'Đất tốt, gieo gì cũng lên.', acts: [{ t: 'Mua hạt giống', do: 'shop:seeds' }, { t: 'Nói chuyện', do: 'talk:tu' }] },
    rod: { name: 'Chòi Chú Sáu', e: '🎣', who: 'Chú Sáu', say: 'Muốn câu cá thì phải có cần.', acts: [{ t: 'Mua cần câu', do: 'shop:rod' }, { t: 'Chế mồi từ cá rô', do: 'bait' }, { t: 'Nói chuyện', do: 'talk:sau' }] },
    estate: { name: 'Nhà mặt ngõ cần bán', e: '🏡', who: 'Môi giới Hưng', say: 'Nhà đẹp, giá hời, sổ đỏ chính chủ.', acts: [{ t: 'Xem nhà', do: 'estate' }] },
    black: { name: 'Hẻm tối', e: '🕶️', who: 'Cậu Ba', say: 'Suỵt… có hàng thì nói nhỏ thôi.', acts: [{ t: 'Giao hàng "đặc biệt"', do: 'black' }] },
    bikeshop: { name: 'Xe máy Thịnh Vượng', e: '🏍️', who: 'Chú Thành', say: 'Xe tốt, bảo hành đàng hoàng.', acts: [{ t: 'Mua phương tiện', do: 'shop:bike' }] },
    vending: { name: 'Máy bán nước tự động', e: '🥤', who: 'Máy bán nước', acts: [{ t: 'Mua nước', do: 'shop:vending' }] },
    bakery: { name: 'Bánh mì Cô Nga', e: '🥖', who: 'Cô Nga', say: 'Bánh mì giòn rụm đây!', acts: [{ t: 'Mua đồ', do: 'shop:bakery' }] },
    tea: { name: 'Trà chanh Phố Xưa', e: '🍋', who: 'Bé Na', say: 'Trà chanh giải nhiệt nè anh chị!', acts: [{ t: 'Mua đồ uống', do: 'shop:tea' }] },
    event: { name: 'Sân khấu Hội chợ Hồ Sen', e: '🎪', who: 'MC Hội chợ', say: 'Cuối tuần có đấu giá đồ hiếm và thi thiết kế áo đẹp!', acts: [{ t: 'Hội chợ cuối tuần', do: 'event' }] },
    tradac2: { name: 'Trà đá vỉa hè', e: '🍵', who: 'Cô bán trà đá', say: 'Ngồi xuống uống chén trà đá, hóng chuyện thiên hạ đi cháu!', acts: [{ t: 'Mua đồ uống', do: 'shop:tradac' }, { t: 'Hóng chuyện', do: 'gossip' }] },
    quanly: { name: 'Ban quản lý Tập thể', e: '🏢', who: 'Bác bảo vệ', say: 'Tập thể mình có căn trống cho thuê đấy, cháu xem không?', acts: [{ t: 'Căn hộ & nhà thuê', do: 'estate' }, { t: 'Hóng chuyện sân tập thể', do: 'gossip' }] },
    swap: { name: 'Góc trao đổi cộng đồng', e: '🔁', who: 'Bác quản lý hội chợ trời', say: 'Ai cần đổi gì cứ treo lên đây, công bằng là được!', acts: [{ t: 'Xem tin trao đổi', do: 'swap' }] },
    factory: { name: 'Nhà máy cơ khí Thịnh Vượng', e: '🏭', who: 'Quản đốc Tám', say: 'Xưởng đang cần công nhân và thợ chế tác.', acts: [{ t: 'Nhận ca công nhân', do: 'job:worker' }, { t: 'Xưởng chế tác', do: 'craft' }, { t: 'Mua nguyên liệu', do: 'shop:xuong' }] },
    arcade: { name: 'Khu giải trí Sao Vàng', e: '🎮', who: 'Bạn trực quầy', say: 'Karaoke, gắp thú, rạp phim — chơi gì nào?', acts: [{ t: '🎤 Karaoke (50.000 ₫)', do: 'karaoke' }, { t: '🧸 Gắp thú (20.000 ₫)', do: 'claw' }, { t: '🎬 Rạp phim (80.000 ₫)', do: 'cinema' }] },
    foodcourt: { name: 'Khu ẩm thực Sao Vàng', e: '🍱', who: 'Quầy ẩm thực', say: 'Ăn gì thì chọn đi, đông khách lắm!', acts: [{ t: 'Gọi món', do: 'shop:foodcourt' }] },
    gym: { name: 'Khu tập thể dục ngoài trời', e: '🏋️', who: 'Bác dẫn lớp dưỡng sinh', say: 'Sáng sớm tập cùng mọi người vui lắm cháu ạ!', acts: [{ t: 'Tập dưỡng sinh / nhịp điệu', do: 'exercise' }] },
    florist: { name: 'Quầy hoa Công viên', e: '💐', who: 'Cô bán hoa', say: 'Hoa tươi tặng người thương đây!', acts: [{ t: 'Mua hoa', do: 'shop:flower' }] },
    // Temple (2026-12-06): Chùa Tịnh Tâm (Z25). 'chua' is the main hall —
    // enter the hall to chant/donate; 'bell' is the bell tower (ring it);
    // 'thap' is the pagoda (burn incense there). The hall actions are also
    // on the hall's own button bar once inside.
    chua: { name: 'Chánh Điện Tịnh Tâm', e: '🛕', who: 'Sư thầy', say: 'Mô Phật, thí chủ vào thắp hương, tụng kinh cho tâm an.', acts: [{ t: 'Vào chánh điện', do: 'enterHall' }, { t: 'Thắp hương (5.000 ₫)', do: 'burnIncense' }, { t: 'Cúng dường', do: 'donateTemple' }] },
    bell: { name: 'Chuông Chùa', e: '🔔', who: 'Chuông đồng', say: 'Tiếng chuông vang xa, lòng người an tịnh.', acts: [{ t: 'Thỉnh chuông', do: 'ringBell' }] },
    thap: { name: 'Tháp Chùa', e: '🗼', who: 'Tháp cổ', say: 'Tháp bảy tầng, đứng đây ngắm phố huyện từ trên cao.', acts: [{ t: 'Thắp hương (5.000 ₫)', do: 'burnIncense' }] },
    // Lady Buddha (2026-12-06 v7): the tall white standing Guanyin on a
    // lotus base at the south end of the cross road. Tapping it offers Lễ Phật
    // (bow): +2 mood, free, 60s cooldown — no merit.
    phatba: { name: 'Tượng Phật Bà', e: '🙏', who: 'Phật Bà Quan Âm', say: 'Lòng thành kính, Phật Bà phù hộ cho tâm an.', acts: [{ t: 'Lễ Phật', do: 'bowBuddha' }] },
    // Temple expansion filler houses (Z15; the Z05 hut was removed
    // 2026-12-13 for the dense pine forest): a hut renders with a door +
    // name like a house, but is NOT a shipper delivery point (shipTo
    // takes type 'house' only) — see the Z15 LAYOUT comment.
    hut: { name: 'Nhà dân', e: '🏠', who: 'Nhà dân', acts: [] },
    house: { name: 'Nhà dân', e: '🏠', who: 'Nhà dân', acts: [] },
};
// ── Deep-night hours (user order 2026-12-04 19:29: "Đêm khuya từ 0h đến
// 2h, cho rất vắng. Chỉ mua đc đồ trong cửa hàng.") ─────────────────────
// 00:00–02:00 game time: the streets are VERY deserted (see
// DEEP_NIGHT_PED_COUNT in simulation.ts) and only buying goods in shops
// stays open — every other venue/service is closed. The rule is pure so
// the client (act buttons), the Sim (ped roster) and the server
// dispatcher (action gate, protocol.ts) all read the same numbers.
/** Deep-night window, game hours (00:00–02:00). */
exports.DEEP_NIGHT_START_HOUR = 0;
exports.DEEP_NIGHT_END_HOUR = 2;
/** True during the deep-night window (00:00–02:00 game time). */
function isDeepNightHour(hour) {
    return hour >= exports.DEEP_NIGHT_START_HOUR && hour < exports.DEEP_NIGHT_END_HOUR;
}
/**
 * POI acts that stay open 00:00–02:00. `shop:*` (every shop — grocery,
 * phở, café, bike, furniture, pharmacy, vending, market stalls, the two
 * pushcart vendors, ...) is open by prefix, not listed here. The rest:
 * - 'home' — entering your room, so you can always sleep through the
 *   night (the escape hatch; sleeping skips the window);
 * - 'market' / 'haggleBuy' / 'buyer' — the goods markets (Chợ Gạo, the
 *   online market, Chú Đạt thu mua): buying/selling GOODS, same as a shop;
 * - 'bait' — deliberately NOT gated: it is the fishing-hut bait craft and
 *   fishing is off-limits on this branch (stays open, noted in the report).
 * Everything else (bank, jobs, clinic heal, arcade, gym, estate, police,
 * quests, board, craft, gossip, NPC talk, ...) is closed — see
 * DEEP_NIGHT_CLOSED_ACTS.
 */
exports.DEEP_NIGHT_OPEN_ACTS = new Set([
    'home', 'market', 'haggleBuy', 'buyer', 'bait',
]);
/** POI acts closed 00:00–02:00 (exact match; job:xxx / talk:xxx handled below). */
exports.DEEP_NIGHT_CLOSED_ACTS = new Set([
    'bank', 'quests', 'police', 'pawn', 'lot2', 'board', 'craft',
    'exercise', 'event', 'estate', 'cinema', 'karaoke', 'claw', 'clinic',
    'black', 'biz', 'swap', 'studio', 'gossip',
]);
/**
 * Is a POI act (POIDEF `do` string) open at this game hour? Outside
 * 00:00–02:00 everything is open. Inside the window only shops
 * (shop:*), the goods markets and 'home' stay open. Unknown acts default
 * OPEN (they are not venue services — e.g. 'inventory'/'chat' nav).
 */
function venueActOpen(doStr, hour) {
    if (!isDeepNightHour(hour))
        return true;
    if (doStr.startsWith('shop:'))
        return true;
    if (exports.DEEP_NIGHT_OPEN_ACTS.has(doStr))
        return true;
    if (doStr.startsWith('job:') || doStr.startsWith('talk:'))
        return false;
    return !exports.DEEP_NIGHT_CLOSED_ACTS.has(doStr);
}
exports.SHOPS = {
    foodcourt: { name: 'Khu ẩm thực Sao Vàng', items: ['comtam', 'pho', 'bunchar', 'banhcuon', 'tratranh', 'caphe', 'che', 'comga', 'laurieu', 'tiechaisan'], eat: true },
    xuong: { name: 'Vật liệu Xưởng', items: ['go', 'vai', 'kim'], buyback: .5 },
    flower: { name: 'Quầy hoa Công viên', items: ['hoa', 'gau'], buyback: .4 },
    fresh: { name: 'Nông sản tươi chợ sáng', items: ['rau', 'cachua', 'dua', 'ot', 'bi'], buyback: .5 },
    grocery: { name: 'Tạp hóa Bà Tám', items: ['banhmi', 'xoi', 'nuoc', 'tradac', 'nuocmia', 'vitamin'], buyback: .4 },
    pho: { name: 'Phở Gánh Bà Hoa', items: ['pho', 'banhcuon', 'nemran', 'tradac', 'che'], eat: true },
    bunchar: { name: 'Bún Chả Ông Bảy', items: ['bunchar', 'nemran', 'comtam', 'tradac'], eat: true },
    tradac: { name: 'Trà Đá Vỉa Hè', items: ['tradac', 'nuoc', 'nuocmia'], eat: true },
    // P-BIAHOI (2026-12-01): quán bia hơi (chỉ POI tradac Z11 dùng) + 2 xe đẩy hàng rong.
    // eat:true = dùng ngay tại chỗ (uống tại quán / ăn tại xe), như phở/bún chả. Mua qua
    // SRV.buy nên vẫn qua ledger + idempotency như mọi cửa hàng khác.
    biahoi: { name: 'Quán Bia Hơi', items: ['biahoi', 'lacrang', 'nemchua'], eat: true },
    xoi_cart: { name: 'Xe Xôi Bà Năm', items: ['xoi'], eat: true },
    banhmi_cart: { name: 'Xe Bánh Mì Anh Tùng', items: ['banhmi'], eat: true },
    market: { name: 'Sạp rau Chợ Gạo', items: ['xoi', 'banhmi', 'nuocmia', 'comtam'], buyback: .4 },
    bakery: { name: 'Bánh mì Cô Nga', items: ['banhmi', 'xoi', 'banhcuon'], buyback: .4 },
    tea: { name: 'Trà chanh Phố Xưa', items: ['tratranh', 'nuocmia', 'che'], eat: true },
    cafe: { name: 'Cà phê Phố Gốm', items: ['caphe', 'tratranh', 'nuoc', 'banhmi'], eat: true },
    vending: { name: 'Máy bán nước', items: ['nuoc', 'nuocmia', 'caphe'], eat: true },
    pharmacy: { name: 'Nhà thuốc Hồng Ngọc', items: ['thuoc', 'vitamin'], buyback: .3 },
    supermarket: { name: 'Siêu thị Sao Vàng', items: ['banhmi', 'nuoc', 'caphe', 'thuoc', 'vitamin', 'tuigiao'], buyback: .4 },
    seeds: { name: 'Hạt giống Bác Tư', items: ['hat_rau', 'hat_cachua', 'hat_dua', 'hat_ot', 'hat_bi'], buyback: .5 },
    rod: { name: 'Cần câu Chú Sáu', items: ['cancau', 'moi', 'vongco', 'dochoi', 'nhathu'], buyback: .5 },
    bike: { name: 'Xe máy Thịnh Vượng', items: ['xedap', 'xemay', 'xehoi'], buyback: .5 },
    furniture: { name: 'Nội thất Gỗ Việt', items: ['f_ban', 'f_ghe', 'f_ke', 'f_sach', 'f_cay', 'f_den', 'f_tv', 'f_tham', 'f_tranh', 'f_quat', 'f_sofa', 'f_beca', 'f_sonmai', 'f_golim', 'f_denchum'], buyback: .45 },
    clothes: { name: 'Mốt Phố', clothes: true },
};
// Alias kept for the server's old name (server/src/world.ts used SHOP_DEFS).
exports.SHOP_DEFS = exports.SHOPS;
exports.NPCDEF = {
    lan: { name: 'Cô Lan', role: 'Chủ nhà trọ', e: '👵', tree: {
            start: { text: `Chào con! Cô là Lan, chủ nhà trọ này. Con mới đến Hà thành phải không? Phòng số 3 cô cho ở miễn phí ${constants_js_1.BALAN_FREE_DAYS} ngày đầu, sau đó ${(0, constants_js_1.fm)(constants_js_1.BALAN_RENT_PER_DAY)}/ngày nhé.`, opts: [
                    { t: 'Con cần làm gì để sống ở đây ạ?', to: 'how' }, { t: 'Tiền nhà tính thế nào ạ?', to: 'rent' }, { t: 'Con cảm ơn cô.', end: true }
                ] },
            how: { text: 'Đói thì ăn, khát thì uống, mệt thì về phòng ngủ. Muốn có tiền thì ra Bến xe xin việc shipper, hoặc làm phục vụ ở phố ẩm thực. Cầm 500.000 ₫ khôn ngoan, gửi bớt vào Ngân hàng Cây Đa kiếm lãi.', opts: [{ t: 'Dạ, con hiểu rồi.', to: 'start' }] },
            rent: { text: 'Mỗi sáng hệ thống tự trừ tiền nhà từ ví hoặc ngân hàng. Chậm quá 3 ngày cô phải khóa phòng, đồ của con vẫn giữ nguyên, trả đủ là vào lại được.', opts: [{ t: 'Dạ.', to: 'start' }] }
        } },
    hung: { name: 'Anh Hùng', role: 'Điều phối bến xe', e: '🧔', tree: {
            start: { text: 'Shipper mà chăm thì sống khỏe lắm. Trời mưa phí ship cao hơn, nhưng nhớ mặc áo mưa… à quên, game này chưa có áo mưa. Hehe.', opts: [{ t: 'Cho em xem các đơn.', act: 'job:shipper' }, { t: 'Thôi em đi đây.', end: true }] }
        } },
    tu: { name: 'Bác Tư', role: 'Nông dân', e: '👨‍🌾', tree: {
            start: { text: 'Mỗi người được 8 thửa ruộng ở đây. Gieo hạt, tưới nước đều tay, cây mới lớn. Quên tưới là cây đứng yên đấy nhé!', opts: [{ t: 'Cho cháu mua hạt giống.', act: 'shop:seeds' }, { t: 'Cháu hiểu rồi.', end: true }] }
        } },
    sau: { name: 'Chú Sáu', role: 'Chủ chòi câu', e: '👴', tree: {
            start: { text: 'Câu cá là phải kiên nhẫn. Cá cắn thì canh lúc cần câu chạm vạch xanh rồi giật. Cấp càng cao, vạch xanh càng rộng, cá càng quý.', opts: [{ t: 'Cho cháu mua cần câu.', act: 'shop:rod' }, { t: 'Cháu cảm ơn chú.', end: true }] }
        } },
    // VH jail warden (2026-12-03): a policeman seated at a desk INSIDE the
    // jail cell, so a jailed player can register bail by talking to him.
    // He has no POI anchor (the police POI is outside the cell's move
    // clamp) — npcPositions() places him at a fixed spot by the desk.
    // 'Đăng ký bảo lãnh' opens the jail panel (act 'jail', routed locally
    // in Panels.openDialog — the coordinator's actHandler has no 'jail'
    // case yet; see the follow-up note there).
    warden: { name: 'Quản giáo', role: 'Công an trực tù', e: '👮', tree: {
            start: { text: 'Ngồi yên đấy. Muốn ra sớm thì đăng ký bảo lãnh — 2.500 đồng một phút, trả đủ là tôi mở cổng. Không có tiền thì lao động công ích cho nhanh hết án.', opts: [
                    { t: 'Đăng ký bảo lãnh', act: 'jail' },
                    { t: 'Hết án thì ra thế nào?', to: 'how' },
                    { t: 'Tôi ngồi đây chờ vậy.', end: true }
                ] },
            how: { text: 'Hết 20 phút án là cổng tự mở, cậu ra ngoài như chưa có chuyện gì. Nhưng nhớ: lần sau đừng để tôi gặp lại cậu ở đây.', opts: [
                    { t: 'Đăng ký bảo lãnh', act: 'jail' },
                    { t: 'Dạ, cháu hiểu rồi.', to: 'start' }
                ] }
        } },
};
exports.QUESTS = [
    { id: 't1', ch: 'Khởi đầu', title: 'Chào cô chủ trọ', desc: 'Nói chuyện với Cô Lan ở Ngõ Khởi Đầu.', goal: { ev: 'talk', key: 'lan', n: 1 }, at: 'npc:lan', reward: { cash: 20000, xp: 15 } },
    { id: 't2', ch: 'Khởi đầu', title: 'Bữa sáng đầu tiên', desc: 'Mua một ổ bánh mì ở Tạp hóa Bà Tám rồi ăn (Túi đồ → Dùng).', goal: { ev: 'eat', n: 1 }, at: 'poi:grocery', reward: { cash: 10000, xp: 10 }, after: 't1' },
    { id: 't3', ch: 'Khởi đầu', title: 'Gửi tiết kiệm', desc: 'Gửi ít nhất 200.000 ₫ vào Ngân hàng Cây Đa.', goal: { ev: 'deposit', n: 200000, sum: true }, at: 'poi:bank', reward: { cash: 15000, xp: 20 }, after: 't2' },
    { id: 't4', ch: 'Khởi đầu', title: 'Đơn hàng đầu tiên', desc: 'Nhận việc shipper ở Bến xe phía Bắc và giao thành công 1 đơn.', goal: { ev: 'ship', n: 1 }, at: 'poi:depot', reward: { cash: 30000, xp: 30 }, after: 't3' },
    { id: 't5', ch: 'Khởi đầu', title: 'Ngủ một giấc', desc: 'Về phòng trọ, bấm giường để ngủ và hồi năng lượng.', goal: { ev: 'sleep', n: 1 }, at: 'poi:home', reward: { cash: 20000, xp: 15 }, after: 't4' },
    { id: 't6', ch: 'Khởi đầu', title: 'Thử một nghề nữa', desc: 'Làm 1 ca phục vụ bàn, 1 ca thu ngân hoặc thu hoạch rau ngoài ruộng.', goal: { ev: 'anyjob', n: 1 }, at: 'poi:pho', reward: { cash: 30000, xp: 30 }, after: 't5' },
    // P1-7 (2026-11-29): chương 2 "An cư lập nghiệp" — chỉ dùng quest type đã có
    // (event engine data-driven). Không có hệ thống mới, không danh hiệu, không xe hơi.
    // P-QUEST (2026-12-01): đảo thứ tự — c1 'Mua nhà riêng' (30M) từ đầu chương
    // xuống cuối (sau c8): tích lũy → nông/câu/chế tác/ship/mặc cả/ngủ rồi mới mua
    // nhà, đúng pacing thu nhập lv1 0.6–1.5M/h. Chỉ đổi after + vị trí trong bảng.
    { id: 'c2', ch: 'An cư lập nghiệp', title: 'Tích lũy 5 triệu', desc: 'Gửi tổng cộng 5.000.000 ₫ vào Ngân hàng Cây Đa.', goal: { ev: 'deposit', n: 5000000, sum: true }, at: 'poi:bank', reward: { cash: 100000, xp: 60 }, after: 't6' },
    { id: 'c3', ch: 'An cư lập nghiệp', title: 'Thu hoạch bội thu', desc: 'Thu hoạch tổng cộng 800 nông sản ngoài ruộng.', goal: { ev: 'harvest', n: 800 }, reward: { cash: 120000, xp: 60 }, after: 'c2' },
    { id: 'c4', ch: 'An cư lập nghiệp', title: 'Cần thủ kỳ cựu', desc: 'Câu được tổng cộng 60 con cá.', goal: { ev: 'fish', n: 60 }, reward: { cash: 120000, xp: 60 }, after: 'c3' },
    { id: 'c5', ch: 'An cư lập nghiệp', title: 'Thợ chế tác', desc: 'Chế tạo tổng cộng 20 món ở xưởng.', goal: { ev: 'craft', n: 20 }, reward: { cash: 150000, xp: 80 }, after: 'c4' },
    { id: 'c6', ch: 'An cư lập nghiệp', title: 'Shipper vàng', desc: 'Giao thành công tổng cộng 60 đơn hàng.', goal: { ev: 'ship', n: 60 }, reward: { cash: 150000, xp: 80 }, after: 'c5' },
    { id: 'c7', ch: 'An cư lập nghiệp', title: 'Cao thủ mặc cả', desc: 'Mặc cả thành công tổng cộng 10 lần ở chợ.', goal: { ev: 'haggle', n: 10 }, reward: { cash: 100000, xp: 50 }, after: 'c6' },
    { id: 'c8', ch: 'An cư lập nghiệp', title: 'Người ở phố', desc: 'Ngủ đủ 14 đêm ở phố — an cư rồi mới lập nghiệp.', goal: { ev: 'sleep', n: 14 }, reward: { cash: 200000, xp: 100 }, after: 'c7' },
    { id: 'c1', ch: 'An cư lập nghiệp', title: 'Mua nhà riêng', desc: 'Sở hữu căn nhà mặt ngõ (30.000.000 ₫) — không còn tiền thuê nhà.', goal: { ev: 'house', key: 'buy', n: 1 }, at: 'poi:home', reward: { cash: 150000, xp: 50 }, after: 'c8' },
];
exports.DAILY = [
    { id: 'd_ship', title: 'Giao 3 đơn hàng', goal: { ev: 'ship', n: 3 }, reward: { cash: 35000, xp: 20 } },
    { id: 'd_serve', title: 'Phục vụ 6 bàn', goal: { ev: 'serve', n: 6 }, reward: { cash: 30000, xp: 20 } },
    { id: 'd_cash', title: 'Thu ngân cho 4 khách', goal: { ev: 'cashier', n: 4 }, reward: { cash: 30000, xp: 20 } },
    { id: 'd_farm', title: 'Thu hoạch 6 nông sản', goal: { ev: 'harvest', n: 6 }, reward: { cash: 25000, xp: 20 } },
    { id: 'd_fish', title: 'Câu được 3 con cá', goal: { ev: 'fish', n: 3 }, reward: { cash: 30000, xp: 20 } },
    { id: 'd_ex', title: 'Tập thể dục ở Công viên', goal: { ev: 'exercise', n: 1 }, reward: { cash: 25000, xp: 15 } },
    { id: 'd_craft', title: 'Chế tác 1 món ở xưởng', goal: { ev: 'craft', n: 1 }, reward: { cash: 30000, xp: 20 } },
    { id: 'd_haggle', title: 'Mặc cả thành công 2 lần ở chợ', goal: { ev: 'haggle', n: 2 }, reward: { cash: 25000, xp: 15 } },
    { id: 'd_save', title: 'Gửi tiết kiệm 100.000 ₫', goal: { ev: 'deposit', n: 100000, sum: true }, reward: { cash: 15000, xp: 10 } },
    { id: 'd_chat', title: 'Nhắn tin với 2 người chơi', goal: { ev: 'chat', n: 2 }, reward: { cash: 12000, xp: 10 } },
];
exports.BOTS = [
    { id: 'b1', name: 'MinhShipper', job: 'Shipper', say: ['Hôm nay mưa, đơn nhiều lắm!', 'Ai cần ship gấp inbox mình nhé', 'Đơn xa nhưng tip ngon 😎'] },
    { id: 'b2', name: 'Lan_HàNội', job: 'Phục vụ', say: ['Phở bà Hoa đông khách quá', 'Có ai rảnh qua quán ăn trưa không?', 'Mình vừa lên cấp 3 phục vụ rồi!'] },
    { id: 'b3', name: 'TuấnCafe', job: 'Chủ quán', say: ['Quán mình hôm nay full khách', 'Nhập cà phê hơi đắt, ai bán rẻ không?', 'Đang tuyển nhân viên ở Phố Bánh Cuốn nha'] },
    { id: 'b4', name: 'BốngNôngDân', job: 'Nông dân', say: ['Rau muống chín rồi, thu hoạch thôi', 'Cà chua lên giá chưa mọi người?', 'Ai bán hạt giống rẻ không?'] },
    { id: 'b5', name: 'HảiCâuCá', job: 'Ngư dân', say: ['Vừa câu được cá chép bự!', 'Ao Sen hôm nay cá cắn câu lắm', 'Cần câu mới mua dùng ngon'] },
    { id: 'b6', name: 'Thảo_Pixel', job: 'Nhà thiết kế', say: ['Áo mới của mình vừa được duyệt 🎉', 'Ai ủng hộ mẫu áo dài đỏ của mình với', 'Đang vẽ mẫu hoodie mới'] },
    { id: 'b7', name: 'ĐạtThuNgân', job: 'Thu ngân', say: ['Thối tiền nhầm hoài, khổ ghê', 'Siêu thị sáng nay đông ghê', 'Ai đổi tiền lẻ không?'] },
    { id: 'b8', name: 'QuânĂnVặt', job: 'Dạo phố', say: ['Bún chả Ông Bảy ngon nhất phố', 'Đi dạo Hồ Trung Tâm thôi', 'Hôm nay trời đẹp ghê'] },
    { id: 'b9', name: 'Vy_Handmade', job: 'Nhà thiết kế', say: ['Mình bán áo sọc ở sàn Sao Vàng nha', 'Ai thích nón lá không?', 'Thuế 5% hơi nặng nhỉ'] },
    { id: 'b10', name: 'HưngBấtĐộngSản', job: 'Dạo phố', say: ['Nhà mặt ngõ giá hời đây', 'Ai muốn thuê lại phòng không?', 'Thị trường nhà dạo này sôi động'] },
];
// ── NPC smartness (options 1+2, 2026-12-03) ───────────────────────────────
// Bot needs-based AI: job → work POI, per-shift internal wage (bot money
// only — never touches the player economy; wages are calibrated so the 7
// working bots earn ≈500k/day combined, inside the 1M botBudgetPerDay).
// 'Dạo phố' has no job POI and no wage (they only wander/socialize).
exports.BOT_JOB_POI = {
    Shipper: 'depot',
    'Phục vụ': 'pho',
    'Chủ quán': 'cafe',
    'Nông dân': 'farmer',
    'Ngư dân': 'rod',
    'Nhà thiết kế': 'clothes',
    'Thu ngân': 'supermarket',
};
exports.BOT_WAGE = {
    Shipper: 25000,
    'Phục vụ': 20000,
    'Chủ quán': 30000,
    'Nông dân': 18000,
    'Ngư dân': 22000,
    'Nhà thiết kế': 35000,
    'Thu ngân': 20000,
};
// POI types a hungry bot walks to for a meal (nearest one wins).
exports.BOT_FOOD_POI_TYPES = ['pho', 'bunchar', 'bakery', 'foodcourt', 'cafe'];
// Cold lines a pickpocketed bot shows / says about the player while the
// grudge lasts (picked deterministically by bot id + day — no RNG draw).
exports.GRUDGE_COLD_LINES = [
    'Đừng có lại gần tôi.',
    'Tôi nhớ mặt bạn đấy.',
    'Móc túi tôi rồi còn dám đến à?',
];
// Grudge gossip: what nearby bots say about a player holding a grudge
// (HTML THIEF_GOSSIP pattern — {name} is replaced with the player's name).
exports.GRUDGE_GOSSIP = [
    'Nghe nói {name} vừa móc túi người ta đấy!',
    'Cả phố đang xì xào vụ {name} thó đồ của người quen.',
    '{name} mà lại gần là phải giữ ví cho chắc.',
];
// ── Bot trade inventory (P8, closes the tradeCommit hole) ─────────────────
// HTML SRV.tradeCommit (L3846): the trade UI generates a bot's inventory
// once per day — 3 draws from this pool, qty 1–4 each — and the Sim's
// tradeCommit then reads bot.inv (and mutates it as the trade proceeds).
// The FS Sim never generated that inventory, so the dispatcher trusted a
// client-supplied bot.inv (any client could offer itself infinite goods).
//
// tradeInvFor() reproduces the HTML's daily generation DETERMINISTICALLY
// (mulberry seeded by bot id + day): every player sees the same bot stock
// for the same bot on the same day, and no client input can change it.
// The Sim's tradeInv() (simulation.ts) holds the LIVE object per sim so
// tradeCommit's mutations deplete the stock within the day, exactly like
// the HTML; the map is runtime-only (the HTML's bot.inv is not saved).
exports.TRADE_POOL = ['banhmi', 'caphe', 'rau', 'cachua', 'caro', 'f_cay', 'f_ghe', 'thuoc', 'nuocmia'];
function tradeInvFor(botId, day) {
    const r = (0, constants_js_1.mulberry)((0, constants_js_1.strHash)(botId + ':' + day));
    const inv = {};
    for (let i = 0; i < 3; i++) {
        inv[exports.TRADE_POOL[Math.floor(r() * exports.TRADE_POOL.length)]] = 1 + Math.floor(r() * 4);
    }
    return inv;
}
// ── Market profession chips (HTML L3872-3880, P-MARKET verbatim) ───────────
// A tab is a VIEW: one item shows in every profession tab that uses it
// (fish in both Câu cá and Nấu ăn; crops in both Nông dân and Nấu ăn).
// Counts (after the 2026-12-01 bia-hoi pass, minus veso 2026-12-03 — the
// Xổ số tickets are not items; plus the 3 fishing-redesign fish 2026-12-03,
// each double-listed in nauan + cauca): nauan 30, nongdan 10,
// cauca 10, chetac 27, thucung 3, khac 15; 82 items covered, 13 double-listed.
exports.MK_PROF = {
    nauan: ['caro', 'cachep', 'cadiec', 'catre', 'catram', 'caloc', 'cahoi', 'cavang', 'rau', 'cachua', 'dua', 'ot', 'bi', 'comcakho', 'xoica', 'bunca', 'canhchua', 'banhmi', 'xoi', 'banhcuon', 'pho', 'bunchar', 'comtam', 'nemran', 'che', 'comga', 'laurieu', 'tiechaisan', 'lacrang', 'nemchua'],
    nongdan: ['hat_rau', 'hat_cachua', 'hat_dua', 'hat_ot', 'hat_bi', 'rau', 'cachua', 'dua', 'ot', 'bi'],
    cauca: ['moi', 'cancau', 'caro', 'cachep', 'cadiec', 'catre', 'catram', 'caloc', 'cahoi', 'cavang'],
    chetac: ['go', 'vai', 'kim', 'f_ban', 'f_ghe', 'f_sach', 'f_cay', 'f_den', 'f_tv', 'f_tham', 'f_tranh', 'f_quat', 'f_sofa', 'f_ke', 'f_binh', 'f_densao', 'f_dongho', 'f_peugeot', 'f_dongho_co', 'f_amtusa', 'f_xemayco', 'f_xichlo', 'f_xichlo_vang', 'f_beca', 'f_sonmai', 'f_golim', 'f_denchum'],
    thucung: ['vongco', 'dochoi', 'nhathu'],
    khac: ['nuoc', 'tradac', 'nuocmia', 'caphe', 'tratranh', 'thuoc', 'vitamin', 'tuigiao', 'xedap', 'xemay', 'xehoi', 'xemay_hot', 'hoa', 'gau', 'biahoi'],
};
exports.MK_CHIPS = [['all', 'Tất cả'], ['ugc', 'Thiết kế áo'], ['nauan', 'Nấu ăn'], ['nongdan', 'Nông dân'], ['cauca', 'Câu cá'], ['chetac', 'Chế tác'], ['thucung', 'Thú cưng'], ['khac', 'Khác']];
// ── Shop ×5 furniture set (HTML L777, P-CHAINS2 verbatim) ───────────────────
// These furniture items sell at 5× ref in Chú Đạt's shop (the "shop
// multiplier" set). The 0.45 resale cap (P-SINKS audit fix) still applies
// when the PLAYER sells them (sellNPC), so the ×5 is a shop-side markup.
exports.SHOPMUL5 = new Set(['f_ban', 'f_ghe', 'f_sach', 'f_cay', 'f_den', 'f_tv', 'f_tham', 'f_tranh', 'f_quat', 'f_sofa', 'f_ke']);
exports.RARE = [
    { kind: 'item', ref: 'f_binh', name: 'Bình gốm cổ Làng Gốm', e: '🏺', value: 4500000 },
    { kind: 'item', ref: 'f_densao', name: 'Đèn ông sao Trung thu', e: '⭐', value: 1900000 },
    { kind: 'item', ref: 'f_dongho', name: 'Tranh Đông Hồ "Đám cưới chuột"', e: '🐖', value: 3250000 },
    { kind: 'cloth', ref: 'aodai_gold', name: 'Áo dài gấm vàng thêu tay', e: '👘', value: 6000000 },
    { kind: 'item', ref: 'f_peugeot', name: 'Xe đạp cổ Peugeot', e: '🚲', value: 10000000 },
    { kind: 'item', ref: 'f_dongho_co', name: 'Đồng hồ cũ', e: '🕰️', value: 25000000 },
    { kind: 'item', ref: 'f_amtusa', name: 'Bộ ấm tử sa', e: '🫖', value: 15000000 },
    { kind: 'item', ref: 'f_xemayco', name: 'Xe máy cổ', e: '🛵', value: 20000000 },
    { kind: 'item', ref: 'f_xichlo', name: 'Xe xích lô cổ', e: '🛺', value: 5000000 },
    { kind: 'item', ref: 'f_xichlo_vang', name: 'Xe xích lô mạ vàng (siêu lô)', e: '🛺', value: 25000000, superlot: true },
];
// ── Ambient chatter (HTML L611, verbatim) ──────────────────────────────────
exports.AMBIENT_LINES = [
    'Trời hôm nay đẹp nhỉ!', 'Mua gì thế bạn?', 'Đông quá, đi chậm thôi.',
    'Xin lỗi, cho tôi qua với.', 'Nghe nói có sự kiện sắp tới.',
    'Phở bà Hoa ngon lắm đấy.', 'Đừng để đói bụng, đi làm không nổi đâu.',
    'Nhớ giữ ví cẩn thận nhé!', 'Hôm nay mưa không nhỉ?',
];
// ── P5: thief-catch gossip lines (HTML L1648, verbatim) ─────────────────────
// CHAT.botTick picks one and replaces {name} with the player's name.
exports.THIEF_GOSSIP = [
    'Nghe nói {name} vừa bắt được tên trộm ngay giữa phố!',
    'Cả khu mình đang bàn tán vụ {name} tóm trộm đấy!',
    'Tên trộm chạy nhanh thế mà {name} vẫn bắt được, giỏi thật!',
    'Từ hôm {name} bắt trộm, khu mình yên hẳn ra!',
];
// ── P5: street-gossip fallback lines (HTML SRV.gossip L2327, verbatim) ─────
exports.GOSSIP_LINES = [
    'Bà Tám bảo bánh mì sáng nay nướng giòn lắm.',
    'Ông Bảy mới nhập than hoa, chả thơm nức cả phố.',
    'Công viên sáng nào cũng có lớp dưỡng sinh, đi cho khỏe.',
    'Trời nồm, quần áo phơi mãi không khô.',
    'Dạo này shipper nhiều hơn khách rồi đấy.',
    'Ngõ mình mưa to là ngập, ai có xe máy thì đỡ khổ.',
];
// ── P5: canned DM replies (HTML CHAT.send L3677 — the 5 fixed lines; the
// 6th candidate is pick(bot.say), drawn at reply time) ──────────────────────
exports.CHAT_REPLIES = [
    'Ừ mình thấy vậy 😄',
    'Hay đấy! Lúc nào gặp nói chuyện thêm nhé.',
    'Haha đúng rồi.',
    'Mình đang bận làm ca, tí nhắn lại nha!',
    'Bạn chơi game này lâu chưa?',
];
// ── P5: NPC → home POI (HTML WORLD.spawnEntities L2606-2612) ───────────────
// Cô Lan stands by the room door; Hùng/Tư/Sáu stand by their POI's staff
// spot. The sim uses this for npcPositions() (P6 renders the NPCs there).
exports.NPC_POI = {
    lan: 'home', hung: 'depot', tu: 'farmer', sau: 'rod',
};
exports.VENDOR_DEFS = [
    { name: 'Bà Năm xôi', shop: 'xoi_cart', say: 'Xôi xéo nóng hổi đây!', zone: 'Z11', icon: '🍙', goods: 'xôi', cart: 'xoi' },
    { name: 'Anh Tùng bánh mì', shop: 'banhmi_cart', say: 'Bánh mì giòn rụm, pate ngon đây!', zone: 'Z21', icon: '🥖', goods: 'bánh mì', cart: 'banhmi' },
];
// ── P5: police patrol routes (HTML WORLD.spawnEntities user file L2619-2620, verbatim) ─────
// Zone-grid pairs; waypoints are (a*ZS_X+1.5, b*ZS_Y+1.5). 5 officers,
// patrol speed 2.0 tiles/s, waypoint loop.
exports.POLICE_ROUTES = [
    [[1, 1], [2, 1], [2, 2], [1, 2]],
    [[2, 1], [3, 1], [3, 2], [2, 2]],
    [[3, 2], [4, 2], [4, 3], [3, 3]],
    [[0, 1], [1, 1], [1, 2], [0, 2]],
    [[1, 2], [2, 2], [2, 3], [1, 3]],
].map((r) => r.map(([a, b]) => ({ x: a * exports.ZS_X + 1.5, y: b * exports.ZS_Y + 1.5 })));
// ── Safe zone TYPES (HTML L612, verbatim — a Set of zone *types*, not IDs) ──
// Safe zones: Z12 plaza, Z32 park, Z14 service, Z24 police, Z20 start, Z23 mall.
exports.ZONE_SAFE = new Set(['plaza', 'park', 'service', 'police', 'start', 'mall']);
exports.ROOM = {
    W: 9, H: 8,
    fixed: { '1,1': 'bed', '2,1': 'bed', '6,0': 'shower', '4,0': 'ward', '5,5': 'kitchen' },
    exit: [7, 0],
};
exports.HALL = {
    W: 12, H: 12,
    fixed: { '5,0': 'altar', '6,0': 'altar', '7,0': 'altar', '5,1': 'altar', '6,1': 'altar', '7,1': 'altar', '6,2': 'incense', '9,2': 'donate' },
    exit: [6, 11],
    altar: [6, 1],
    incense: [6, 2],
    donate: [9, 2],
    cushions: [
        [3, 3], [5, 3], [7, 3], [9, 3],
        [3, 5], [5, 5], [7, 5], [9, 5],
        [3, 7], [5, 7], [7, 7], [9, 7],
        [3, 9], [5, 9], [7, 9], [9, 9],
    ],
};
/** Max seated players in the hall — one per cushion. */
exports.HALL_SEATS = 16;
/** Temple courtyard pillars (2026-12-06, Tam Chúc photo — corrected
 *  2026-12-06 19:16: only FOUR pillars, not a full row): two rows of
 *  two tall stone pillars flanking the central walkway from the hall
 *  door south to the zone edge. Zone-local (Z25) tile coords. Rows
 *  at x = 5 and x = 11 (±3 from the door column x = 8, so the walkway
 *  between them is 5 tiles wide); 2 per row at y = 8 and y = 10, on
 *  the south half of the path. (The first version put the north pair
 *  at y = 6, one tile south of the hall's face — there the big
 *  single-sprite hall building / pagoda paints over them, so they
 *  never showed; y = 8 clears the building's sprite.) None overlaps
 *  the hall (x 4..11, y 2..5) or the pagoda (x 12..14, y 7..9); the
 *  door tile (8,6) and the walkway centre (x = 8) stay open. (v8: the
 *  bell tower moved out of Z25 to Z35 (2,5) — it no longer constrains
 *  the pillars.) The renderer places a solid 'pillar' prop on each
 *  tile (blocked, like a tree). The courtyard floor is WHITE with a
 *  YELLOW central path (x 7..9, y 6..11) — see buildCityScene. */
exports.TEMPLE_PILLARS = [
    [5, 8], [5, 10],
    [11, 8], [11, 10],
];
/** Temple area (2026-12-06 v8, user order "khu chùa là cả 2 khu"):
 *  Z25 (the temple) + Z35 (the residential houses below) are ONE large
 *  temple complex. Every temple rule — the white courtyard, the cross
 *  road, the no-car rule, the temple actions — applies to both zones. */
function isTempleZone(zoneId) {
    return zoneId === 'Z25' || zoneId === 'Z35';
}
/** Temple traffic bounds (2026-12-07 v9.3, user order "chùa là cả 1 khu
 *  to, ko có xe được đi ngang chùa, xe qua đồn công an có thể rẽ lên
 *  xuống" + "xe vẫn chạy ngang chùa, theo đường cũ, đường ở giữa"):
 *  the v6/v7 temple work removed the road VISUALLY (white courtyard,
 *  yellow cross road) and parked the PLAYER's car at the edge — but the NPC
 *  traffic spawn still used the HTML verbatim rule (lanes on zone-
 *  boundary rows/columns), so traffic cars kept driving across the
 *  temple on the old middle road: the horizontal lanes y=24,25 (top
 *  edge of Z25) and y=36,37 (the Z25/Z35 boundary — the middle of the
 *  temple complex). The temple complex spans world x 80..95 (column 5)
 *  and y 24..47 (rows 2..3). A horizontal lane crosses the temple iff
 *  its row lies in that y range; the west edge (x=80) is where the road
 *  from the police station (Z24, directly west) meets the north–south
 *  road, so cars turn up/down there instead of driving east into the
 *  temple. A literal merge of Z25+Z35 into one zone is NOT needed: the
 *  two zones already behave as one complex (this function, the white
 *  courtyard, the spanning cross road, the no-car rule) — the fix is in the
 *  traffic lanes, not the zone grid (a merge would change the 6×4
 *  grid, zone IDs, the map panel, travel and saves). */
exports.TEMPLE_WEST_EDGE_X = 5 * exports.ZS_X; // 80 — west edge of Z25/Z35
exports.TEMPLE_NORTH_EDGE_Y = 2 * exports.ZS_Y; // 24 — north edge of Z25
exports.TEMPLE_SOUTH_EDGE_Y = 4 * exports.ZS_Y; // 48 — south edge of Z35
/** True iff a traffic lane crosses the temple (a horizontal lane whose
 *  row lies in the temple's y range). Vertical lanes never cross: the
 *  x=80,81 lanes run north–south ALONG the temple's west edge — that is
 *  the turn road cars from the police station use to go up/down. */
function trafficLaneCrossesTemple(axis, lane) {
    return axis === 'x' && lane >= exports.TEMPLE_NORTH_EDGE_Y && lane < exports.TEMPLE_SOUTH_EDGE_Y;
}
/** The visible road along the temple's west edge (v9.3): world x 80,81
 *  (zone-local lx 0,1) in Z25/Z35 — the north–south road cars from the
 *  police station turn onto. The renderer paints these tiles T.R; the
 *  rest of the temple stays white courtyard + yellow cross road. */
function isTempleWestEdgeRoadTile(zoneId, lx) {
    return isTempleZone(zoneId) && lx < 2;
}
/** Temple CROSS road (2026-12-07 v9.3, user order "đường màu vàng chữ
 *  thập" + "đường màu vàng chạy vào chính giữa chánh điện góc 12h,
 *  chính giữa tháp chùa góc 3h và tượng phật góc 6h"). REPLACES the
 *  v7/v8 T-road (the Z25 crossbar at ly 6 is GONE). Zone-local tiles
 *  of the yellow path:
 *  - VERTICAL arm (north–south): x 7..9 (world 87..89, centreline
 *    world x=88) from the hall door (Z25 ly 6, world y 30) south
 *    across the Z25/Z35 boundary (Z25 ly 11 → Z35 ly 0) to the Lady
 *    Buddha's north face (Z35 ly 6, world y 42). Its centreline x=88
 *    runs through the EXACT CENTRE of the hall (hall x 84..91, centre
 *    88) and of the Lady Buddha (x 87..88, centre 88).
 *  - HORIZONTAL arm (east–west, Z35 only): y 36..38 (world, centreline
 *    world y=37, Z35 ly 0..2) from the west edge
 *    (world x 82) east to the pagoda's west face (world x 91; the
 *    pagoda itself is x 92..94). Its centreline y=37 runs through the
 *    EXACT CENTRE of the pagoda (y 36..38, centre 37).
 *  The arms cross at world (88,37) — 1 tile south of the Z25/Z35
 *  boundary (y=36), "at/near" it. The renderer paints exactly these
 *  tiles T.YEL; everything else in Z25/Z35 is white courtyard.
 *  PEDESTRIAN ONLY — no cars on either arm (see trafficLaneCrossesTemple
 *  + the no-car rule). The 4 pillars flank the vertical arm in Z25
 *  (x=5 / x=11, y 32/34 — clear of the horizontal arm at y 36..38);
 *  the bell tower (Z35 (2,5)) stays clear of both arms; the fountain
 *  (Z35 (11,7), moved 2026-12-08) stays clear of both arms — it sits
 *  east of the vertical arm, on the same row as the Lady Buddha. The 8
 *  lamp posts (TEMPLE_LAMP_POSTS) flank the arms. */
function isTempleRoadTile(zoneId, lx, ly) {
    if (zoneId === 'Z25') {
        // Vertical arm only (the old crossbar at ly 6 is gone).
        return lx >= 7 && lx <= 9 && ly >= 6 && ly <= 11;
    }
    if (zoneId === 'Z35') {
        // Vertical arm (ly 0..6) + horizontal arm (ly 0..2, lx 2..11).
        return (lx >= 7 && lx <= 9 && ly >= 0 && ly <= 6) || (lx >= 2 && lx <= 11 && ly >= 0 && ly <= 2);
    }
    return false;
}
/** Lamp posts (2026-12-07 v9.5, user order "Thôi. Bỏ các cột đi.
 *  xấu quá. Thay bằng cột đèn vậy" — the v9.4 pillars were too ugly):
 *  the 8 small pillars are GONE. In their place, EIGHT LAMP POSTS
 *  (cột đèn) at the SAME 8 positions. They reuse the EXISTING 'lamp'
 *  prop (renderer p_lamp, 32×44: thin dark post #3a3a44 + warm lamp
 *  head #fff3b0) and the EXISTING night-glow system — a prop with
 *  lamp:true joins sc.lamps, and the renderer draws a warm radial
 *  glow sprite over it when dark (glowA up to 0.35). No new lighting
 *  system was built; the glow is the same one the scattered street
 *  lamps already use. NOT pillars and NOT pagodas: a thin elegant
 *  post with a glowing lamp head, clearly readable at phone width.
 *  The design (TEMPLE_LAMP_POST_DESIGN is the single source of
 *  truth, like BELL_TOWER_DESIGN / PHATBA_DESIGN): thin dark post,
 *  warm lamp head, warm night glow. Decorative (no action). World
 *  tile coords (they span both zones, so world coords are the single
 *  source of truth):
 *  - 4 at the CROSSROADS (ngã tư chữ thập, crossing world (88,37)):
 *    one at EACH CORNER — NE (90,35), NW (86,35), SE (90,39), SW
 *    (86,39). 2 in Z25 (y 35), 2 in Z35 (y 39).
 *  - 2 at the WEST EDGE (world x=82): (82,35) and (82,39),
 *    just inside the west edge, flanking the horizontal arm — NOT on the
 *    west-edge perimeter road (x 80,81), so cars can still drive past.
 *  - 2 at the HALL DOOR (cửa chính điện, world (88,30)): (86,30) and
 *    (90,30), flanking the door on the north side.
 *  None blocks the yellow cross road, the hall door, the pagoda, the Lady Buddha or the bell tower; none overlaps a
 *  courtyard pillar (the nearest is (85,34)/(91,34), diagonally
 *  adjacent to the crossroads north pair). The renderer places a
 *  solid 'lamp' prop on each tile (blocked, like a courtyard
 *  pillar, and registered in sc.lamps for the night glow); they are
 *  NOT in LAYOUT, so they create no POI. The 4 EXISTING courtyard
 *  pillars (TEMPLE_PILLARS, v6/v7) are untouched — the user only
 *  complained about the 8 new ones. */
exports.TEMPLE_LAMP_POST_DESIGN = {
    type: 'lamp-post',
    post: 'thin-dark',
    head: 'warm-lamp',
    glow: 'warm-night',
};
exports.TEMPLE_LAMP_POSTS = [
    // Crossroads corners (NE, NW, SE, SW of the crossing (88,37)).
    [90, 35], [86, 35], [90, 39], [86, 39],
    // West flanks (just inside the west edge, flanking the horizontal arm).
    [82, 35], [82, 39],
    // Hall-door flanks.
    [86, 30], [90, 30],
];
/** Temple corner trees (2026-12-07 v9.6, user order "2 cái cây đang
 *  mọc trên đường?"): the temple grounds get explicit corner trees
 *  (the scatter pass only plants on grass/sidewalk/plaza, and the
 *  white courtyard is none of those). They stand ONLY on the EAST
 *  corners — the west corners (zone-local lx=1, world x=81) are ON
 *  the west-edge road (lx 0,1 is T.R), so no tree may stand there.
 *  The v7/v8 lists [[1,1],[14,1],[1,11],[14,11]] planted FOUR trees
 *  on the road: (81,25) and (81,35) in Z25, (81,37) and (81,47) in
 *  Z35. The user circled the two by the gate, (81,35) and (81,37);
 *  the other two had the identical defect at the north and south
 *  ends, so all four are gone. World coords (the renderer plants
 *  these directly); the test asserts none falls on any road tile
 *  (west-edge road or yellow cross road). The Z35 north-east tree
 *  (94,37) still sits inside the pagoda's 3×3 footprint — a separate
 *  known quirk, NOT a road tree (the pagoda is at x 92..94, y 36..38,
 *  east of the yellow road's end at x=91). */
exports.TEMPLE_CORNER_TREES = [
    [94, 25], [94, 35], // Z25 east corners (local (14,1), (14,11))
    [94, 37], [94, 47], // Z35 east corners (local (14,1), (14,11))
];
/** True iff a world x position is on the temple's west-edge road
 *  (world x 80,81) — the north–south perimeter road, NOT the temple
 *  grounds themselves. A player driving a car up/down this road keeps
 *  the car; only driving EAST into the temple (x>=82) parks it (see
 *  displayVehicle in simulation.ts). */
function isTempleWestEdgeRoadPos(x) {
    return x >= exports.TEMPLE_WEST_EDGE_X && x < exports.TEMPLE_WEST_EDGE_X + 2;
}
/** Temple fountain (2026-12-06 v7, moved 2026-12-08 to Z35, moved 1 tile
 *  east 2026-12-08): a second square fountain in the temple grounds, same
 *  2×2 footprint + animated sheet as the plaza fountain, at Z35 local
 *  (12,7) — the 6 o'clock corner, east of the lower (vertical) road, 1
 *  tile clear of the Lady Buddha (Z35 (7,7)), on the OPPOSITE side from
 *  the bell tower (Z35 (2,5), west side). Its 2×2 tiles block movement
 *  via isFountainTile below (same rule as the plaza fountain). The old
 *  spot (Z25 (13,3), east of the hall) is now the leaning ancient tree's
 *  site. */
exports.TEMPLE_FOUNTAIN_ZONE = 'Z35';
exports.TEMPLE_FOUNTAIN_LOCAL_X = 12;
exports.TEMPLE_FOUNTAIN_LOCAL_Y = 7;
/** Pagoda tier count (Z25 'thap', 'Tháp bảy tầng' — seven stories).
 *  The map renderer stacks this many shrinking square tiers + a spire. */
exports.PAGODA_TIERS = 7;
/** Bell tower design (Z35 'bell', CHUÔNG CHÙA — v9, 2026-12-07, after
 *  the user's CAD drawings of a memorial pavilion "Nhà Bia tưởng niệm
 *  nghĩa trang"): a LOW, OPEN pavilion, about 2 game floors high — NOT
 *  a tall tower. Single-tier curved GREY-tiled hip roof (not 2-tier,
 *  not orange), FOUR light STONE pillars (not dark wood), a raised
 *  light-grey STONE platform with steps (not red-brick), and a
 *  MEDIUM-SIZED bell hanging visibly in the middle. The renderer
 *  (client propTexture 'belltower') implements this spec; the constant
 *  is the single source of truth so the test can assert the design
 *  (the sprite itself is client-side and probe-verified via screenshot).
 *  The v7 design (2-tier orange roof + dark wooden pillars + red-brick
 *  platform, after the gác chuông photo) is replaced entirely.
 *  v9.1 (2026-12-07, user: "Hạ thấp tháp chuông và tượng phật bà
 *  xuống 1 chút nữa"): lowered a bit more — canvas 96×120 → 96×100
 *  (shorter pillars + slightly lower roof; the bell stays medium and
 *  visible). The canvas height is recorded here so the test can
 *  assert the lowering (the sprite itself is client-side and
 *  probe-verified via screenshot). */
exports.BELL_TOWER_DESIGN = {
    tiers: 1,
    roof: 'grey',
    pillars: 'stone',
    platform: 'stone',
    bell: 'medium',
    height: 'low',
    canvasW: 96,
    canvasH: 100,
};
/** Lady Buddha canvas size (Z35 'phatba', Tượng Phật Bà — white
 *  standing Guanyin on a lotus base). v9.1 (2026-12-07, same user
 *  order as the bell tower): lowered a bit more — canvas 96×170 →
 *  96×140; every y-coord scaled ×0.8235 about the ground point (x
 *  unchanged), so the head/body/robe ratios stay natural. Position
 *  (Z35 (7,7)), label and act are unchanged. The renderer (client
 *  propTexture 'phatba') implements this spec; the constant is the
 *  single source of truth so the test can assert the lowering (the
 *  sprite itself is client-side and probe-verified via screenshot). */
exports.PHATBA_DESIGN = {
    canvasW: 96,
    canvasH: 140,
};
/** Candle positions in the code-drawn hall (2026-12-06 re-code): scene
 *  tile coords [x, y] of the two 'candle' props flanking the altar-front
 *  incense burner (HALL (5,2) and (7,2) → scene (6,3) and (8,3)), one
 *  row in front of the altar steps, symmetric around the altar column
 *  (scene x=7). The renderer converts a tile to its world point (proj)
 *  and draws a flickering flame at the candle's wick — no image is
 *  involved, so these are tiles, not fractions of a backdrop (the old
 *  image-fraction positions died with the backdrop).
 *  v5 (2026-12-06): the candles used to flank the altar at the sides
 *  (HALL (3,1)/(9,1)) — but the hall camera at phone width only shows
 *  scene sx ≈ -81..113, so the right candle (sx=128) fell outside the
 *  frame and its flame never showed in the probe. Flanking the burner
 *  puts both flames in frame, on the central axis. */
exports.HALL_CANDLES = [
    [6, 3],
    [8, 3],
];
/** Incense-burner positions in the code-drawn hall: scene tile coords
 *  of the three 'incense' props — the altar-front burner (HALL (6,2)
 *  → scene (7,3)) and the two side burners (HALL (1,6)/(10,6) →
 *  scene (2,7)/(11,7)). The renderer spawns a thin smoke stream at
 *  each burner's coal. */
exports.HALL_BURNERS = [
    [7, 3],
    [2, 7],
    [11, 7],
];
/** Scene coords (centre) of a cushion, for positioning a seated player. */
function hallCushionScenePos(i) {
    const c = exports.HALL.cushions[i];
    return { x: c[0] + 1.5, y: c[1] + 1.5 };
}
/** Cushion index (0-15) under a scene position, or -1 when not on one. */
function hallCushionAt(x, y) {
    const cx = Math.floor(x) - 1, cy = Math.floor(y) - 1;
    for (let i = 0; i < exports.HALL.cushions.length; i++) {
        if (exports.HALL.cushions[i][0] === cx && exports.HALL.cushions[i][1] === cy)
            return i;
    }
    return -1;
}
/** Merit board plaque on the hall LEFT (west) wall (2026-12-09, user
 *  order — then corrected the same day: the back-wall board was the
 *  wrong wall, move it to the left wall, drawn in perspective
 *  following the wall's iso slope). Tapping it opens the merit board;
 *  it replaces the "Bảng công đức" button in the hall action panel.
 *  HALL_MERIT_BOARD is the wall tile in scene coords: (0,4), the west
 *  wall segment level with the top cushion row — above the side
 *  incense burner at HALL (1,6) and clear of the cushions, candles,
 *  banners and door. The board is PAINTED INTO the wall texture
 *  (hallWallTexture), so it sits exactly on the wall face with
 *  correct depth — there is no separate prop. HALL_MERIT_BOARD_POLY
 *  is the board's outline in the wall-tile canvas (32x60, top-left at
 *  world ((0-4)*16-16, (0+4)*8-44) = (-80,-12)); both its long edges
 *  follow the west face's -0.5 slope. HALL_MERIT_BOARD_RECT is its
 *  axis-aligned bounding box in world px, and pointInHallMeritBoard
 *  is the exact parallelogram test — the renderer and the tap handler
 *  both derive from the same poly, so they can never drift apart. */
exports.HALL_MERIT_BOARD = [0, 4];
exports.HALL_MERIT_BOARD_POLY = [
    [17, 21], [31, 14], [31, 46], [17, 53],
];
const _mbCx = (exports.HALL_MERIT_BOARD[0] - exports.HALL_MERIT_BOARD[1]) * 16 - 16;
const _mbCy = (exports.HALL_MERIT_BOARD[0] + exports.HALL_MERIT_BOARD[1]) * 8 - 44;
exports.HALL_MERIT_BOARD_RECT = {
    x0: _mbCx + 17, y0: _mbCy + 14, x1: _mbCx + 31, y1: _mbCy + 53,
};
/** Exact tap test for the left-wall board: inside the bounding box,
 *  the board's top edge drops from y0+7 at x0 to y0 at x1 and its
 *  bottom edge from y1 at x0 to y1-7 at x1 (both -0.5, the wall
 *  face's slope; 7 = the poly's top-edge drop, 21-14). */
function pointInHallMeritBoard(x, y) {
    const r = exports.HALL_MERIT_BOARD_RECT;
    if (x < r.x0 || x > r.x1)
        return false;
    const drop = (x - r.x0) / 2;
    return y >= r.y0 + 7 - drop && y <= r.y1 - drop;
}
/** Seated-player sprite rect (world px, relative to the cushion
 *  centre's proj point) for tap hit-testing (2026-12-09 stand-up
 *  fix): the chibi sprite is 20x32, seated scale (0.92, 0.72),
 *  drawn at (sx-10, sy-28), so the body spans x -10..+8.4 and
 *  y -28..-5 — knees/legs on the cushion, head clear above it
 *  (raised 11px from sy-17 on 2026-12-09: the old pose put the
 *  head on the cushion and the legs on the floor below it). The
 *  rect below widens that by a fat-finger margin and extends up
 *  to the name label (drawn at sy-34) — a tap anywhere on the
 *  seated person (body, head or name) must open their cushion
 *  menu. The rects of adjacent cushions (2 tiles apart) never
 *  overlap, so the hit is unambiguous. */
exports.SEATED_SPRITE_TAP_RECT = {
    dx0: -12, dy0: -36, dx1: 11, dy1: -3,
};
/** Seated-pose geometry (world px, relative to the sitter's ground
 *  point sy — which equals the cushion's cyp, the bottom edge of
 *  its 32×16 canvas): the cushion's visible diamond spans
 *  sy-14..sy-4 (diamond at canvas y 2..12, anchor 16). The
 *  squashed seated sprite (20×32 at scale 0.72 → 23px tall) is
 *  raised so its bottom (knees/feet) lands ON the diamond and its
 *  top (head) clears the diamond's top edge — a kneeling person,
 *  not head-on-the-cushion (user correction 2026-12-09; the old
 *  sy-17 pose put the head on the cushion and the legs on the
 *  floor below it). The shadow sits under the knees at the
 *  diamond's bottom edge. */
exports.SEATED_POSE = {
    /** Sprite top offset from sy (head top). */
    spriteTop: -28,
    /** Sprite bottom offset from sy (knees/feet). */
    spriteBottom: -5,
    /** Cushion diamond top offset from sy. */
    cushionTop: -14,
    /** Cushion diamond bottom offset from sy (= shadow Y). */
    cushionBottom: -4,
};
/** Lowest free cushion index given the taken seat indices, or -1 when full. */
function findFreeCushion(taken) {
    for (let i = 0; i < exports.HALL_SEATS; i++)
        if (!taken.has(i))
            return i;
    return -1;
}
// Temple (chùa) tuning — donations are a money sink, chanting restores.
// v7 (2026-12-06): merit gain is SLOWER (user-approved) — 1 merit per
// 20.000 ₫ (was 1 per 10k), and chanting grants its +1 merit only once
// per 3 minutes (a separate merit cooldown; the chant's own 60s
// cooldown + mood/energy are unchanged). Merit buys luck: 10 merit =
// 1 real hour of luck (luckMs). Bowing to the Lady Buddha (Lễ Phật) is
// free, +2 mood, 60s cooldown — no merit (merit comes only from
// donate/chant).
exports.TEMPLE = {
    /** Merit per 20.000 ₫ donated (1 merit / 20k). */
    meritPer20k: 1,
    /** Donation options (server whitelist — the client may only offer these). */
    donateOptions: [10000, 50000, 100000],
    /** Incense cost (₫) and mood gain. */
    incenseCost: 5000,
    incenseMood: 6,
    /** Chant rewards (12s bar on the client) + server cooldown (ms). */
    chantMood: 10,
    chantEnergy: 10,
    chantMerit: 1,
    chantCooldownMs: 60000,
    /** Chant merit cooldown (ms): the +1 merit lands at most once per 3 min. */
    chantMeritCooldownMs: 180000,
    /** Bell: mood gain + cooldown (ms). Free. */
    bellMood: 4,
    bellCooldownMs: 60000,
    /** Bow to the Lady Buddha (Lễ Phật): mood gain + cooldown (ms). Free. */
    bowMood: 2,
    bowCooldownMs: 60000,
    /** Luck exchange: this much merit buys luckMs of luck. */
    luckCost: 10,
    /** Luck duration (ms) — 1 REAL hour. */
    luckMs: 3600000,
};
exports.BSTYLE = {
    ochre: { l: '#e8bb55', r: '#c99a3d', t: '#b5503b', tr: '#f3e2b0' },
    teal: { l: '#52a69b', r: '#38807a', t: '#9b4a3a', tr: '#d9efe9' },
    cream: { l: '#efe6cf', r: '#cfc3a4', t: '#a65a43', tr: '#fffaf0' },
    pink: { l: '#e8a6a6', r: '#c58086', t: '#8f4a45', tr: '#ffe3e3' },
    brick: { l: '#c76d51', r: '#9d503d', t: '#6c4a43', tr: '#f0c9b8' },
    blue: { l: '#6a8fc0', r: '#4a6b99', t: '#3d4b66', tr: '#d6e4f5' },
    gray: { l: '#b1b7c2', r: '#8a909e', t: '#5e6573', tr: '#e6e9ee' },
    green: { l: '#82b488', r: '#5e9267', t: '#3f6a4d', tr: '#d8efdb' },
    glass: { l: '#7fb7da', r: '#5a91b8', t: '#a9c9db', tr: '#e8f6ff' },
    concrete: { l: '#9a9690', r: '#767269', t: '#5a5650', tr: '#cfcac2' },
    // Temple (2026-12-06): red walls + gold roof for the chùa buildings.
    temple: { l: '#c0392b', r: '#96281b', t: '#d4af37', tr: '#f5d76e' },
};
// POI types that render a building from the LAYOUT entry (HTML L2383, verbatim)
exports.POI_FROM = [
    'grocery', 'pho', 'bunchar', 'bakery', 'tea', 'supermarket', 'clothes',
    'furniture', 'cafe', 'tradac', 'vegmarket', 'pawn', 'post',
];
exports.LAYOUT = {
    Z00: [['farmer', 13, 3, 2, 2, 30, 'cream']],
    Z01: [['rod', 13, 3, 2, 2, 28, 'teal']],
    Z02: [['house', 3, 3, 3, 3, 34, 'ochre', { a: 1, f: 'ong' }], ['house', 8, 3, 3, 3, 40, 'teal', { a: 1, f: 'ong' }], ['house', 12, 3, 3, 3, 36, 'pink', { a: 1, f: 'ong' }], ['house', 3, 7, 3, 3, 38, 'cream', { a: 1, f: 'ong' }], ['house', 12, 7, 3, 3, 34, 'brick', { a: 1, f: 'ong' }], ['tradac2', 7, 10, 1, 1, 12, 'teal']],
    Z03: [['house', 3, 3, 5, 3, 56, 'cream', { a: 1, tag: 'Tòa A', f: 'cu' }], ['house', 10, 3, 5, 3, 56, 'brick', { a: 1, tag: 'Tòa B', f: 'cu' }], ['house', 3, 8, 5, 2, 56, 'gray', { a: 1, tag: 'Tòa C', f: 'cu' }], ['house', 10, 8, 5, 2, 56, 'blue', { a: 1, tag: 'Tòa D', f: 'cu' }], ['quanly', 8, 3, 2, 2, 22, 'cream']],
    Z04: [['depot', 3, 3, 6, 3, 36, 'blue'], [null, 11, 3, 3, 2, 18, 'ochre', { deco: 'bus' }], [null, 11, 7, 3, 2, 18, 'teal', { deco: 'bus' }]],
    Z10: [['vegmarket', 3, 3, 3, 2, 22, 'green', { f: 'mk' }], ['buyer', 7, 3, 3, 2, 22, 'teal', { f: 'mk' }], [null, 11, 3, 3, 2, 22, 'pink', { f: 'mk' }], [null, 3, 8, 3, 2, 22, 'ochre', { f: 'mk' }], [null, 7, 8, 3, 2, 22, 'blue', { f: 'mk' }], [null, 11, 8, 3, 2, 22, 'green', { f: 'mk' }], ['tradac2', 15, 6, 1, 1, 12, 'teal']],
    Z11: [['pho', 3, 3, 4, 3, 30, 'ochre', { f: 'qa' }], ['bunchar', 9, 3, 4, 3, 30, 'teal', { f: 'qa' }], ['lot1', 3, 8, 3, 2, 24, 'cream'], ['lot2', 8, 8, 3, 2, 24, 'cream'], ['tradac', 13, 8, 2, 2, 16, 'ochre']],
    Z12: [['board', 5, 3, 4, 1, 26, 'blue'], ['event', 10, 3, 4, 2, 16, 'ochre'], ['swap', 12, 8, 3, 2, 18, 'ochre']],
    Z13: [['clothes', 3, 3, 4, 3, 32, 'pink'], ['studio', 9, 3, 4, 3, 32, 'blue'], ['furniture', 3, 8, 4, 2, 32, 'brick'], ['cafe', 9, 8, 4, 2, 32, 'ochre']],
    Z14: [['bank', 3, 3, 5, 3, 46, 'glass'], ['pawn', 10, 3, 4, 3, 30, 'brick'], ['clinic', 3, 8, 4, 2, 34, 'cream'], ['post', 9, 8, 4, 2, 30, 'green']],
    Z20: [['home', 4, 3, 4, 3, 36, 'ochre', { f: 'ong' }], ['grocery', 10, 3, 4, 3, 30, 'teal', { f: 'tap' }], ['house', 4, 8, 3, 2, 30, 'pink', { a: 1, f: 'ong' }], ['house', 10, 8, 3, 2, 30, 'cream', { a: 1, f: 'ong' }], ['tradac2', 14, 7, 1, 1, 12, 'teal']],
    Z21: [['bakery', 3, 3, 3, 3, 40, 'ochre', { f: 'ong' }], ['tea', 7, 3, 3, 3, 40, 'teal', { f: 'ong' }], ['house', 11, 3, 3, 3, 44, 'pink', { a: 1, f: 'ong' }], ['house', 3, 8, 3, 2, 44, 'cream', { a: 1, f: 'ong' }], ['house', 7, 8, 3, 2, 44, 'ochre', { a: 1, f: 'ong' }], ['house', 11, 8, 3, 2, 44, 'brick', { a: 1, f: 'ong' }], ['tradac2', 14, 6, 1, 1, 12, 'teal']],
    Z22: [['vending', 13, 3, 1, 1, 18, 'gray'], ['tradac2', 3, 5, 1, 1, 12, 'teal']],
    Z23: [['mall', 3, 3, 8, 4, 56, 'glass'], ['supermarket', 3, 8, 6, 2, 34, 'blue'], ['arcade', 12, 3, 3, 3, 40, 'pink'], ['foodcourt', 11, 8, 4, 2, 30, 'brick']],
    Z24: [['police', 3, 3, 5, 3, 40, 'green'],
        // VH jail warden's desk (2026-12-03): a low 1×1 ochre counter at world
        // (78, 30), directly in front (south) of the warden at (76.8, 28.8).
        // No feat → plain iso box, no windows/door/awning. Height 8 puts its
        // top edge just below the warden's waist, so the depth sort (desk
        // k=109 > warden k≈105.6) occludes his legs and he reads as seated
        // behind it. The jail spawn (76.5, 30.5) stays clear of the tile.
        [null, 14, 6, 1, 1, 8, 'ochre']],
    Z30: [['house', 3, 3, 4, 4, 78, 'gray', { a: 1, tag: 'Tháp 1', f: 'cu' }], ['house', 9, 3, 4, 4, 78, 'blue', { a: 1, tag: 'Tháp 2', f: 'cu' }]],
    Z31: [['depot2', 3, 3, 6, 4, 36, 'brick'], [null, 11, 3, 3, 2, 20, 'blue', { deco: 'ctn' }], [null, 11, 6, 3, 2, 20, 'green', { deco: 'ctn' }], [null, 3, 9, 3, 2, 20, 'ochre', { deco: 'ctn' }], [null, 7, 9, 3, 2, 20, 'blue', { deco: 'ctn' }], [null, 11, 9, 3, 2, 20, 'brick', { deco: 'ctn' }]],
    Z32: [['vending', 14, 3, 1, 1, 18, 'gray'], ['florist', 3, 3, 2, 1, 16, 'pink'], ['gym', 10, 9, 2, 1, 14, 'gray'], ['tradac2', 14, 8, 1, 1, 12, 'teal']],
    Z33: [['house', 3, 3, 8, 3, 44, 'cream', { a: 1, tag: 'Dãy trọ', f: 'ong' }], ['estate', 12, 3, 3, 3, 36, 'ochre'], ['house', 3, 8, 3, 2, 36, 'pink', { a: 1, f: 'ong' }], ['house', 7, 8, 3, 2, 36, 'teal', { a: 1, f: 'ong' }], ['black', 12, 7, 3, 3, 28, 'concrete']],
    Z34: [['bikeshop', 3, 3, 5, 3, 34, 'blue'], ['factory', 10, 3, 5, 4, 50, 'concrete', { deco: 'fac' }], [null, 3, 8, 3, 2, 20, 'blue', { deco: 'ctn' }], [null, 7, 8, 3, 2, 20, 'green', { deco: 'ctn' }]],
    // ── Temple expansion (2026-12-06): eastern column ──────────────────────
    // Z05 Đồi Thông (pine hill): NO buildings. The forester's hut that
    // stood at local (6,4) was removed 2026-12-13 (user order, after
    // seeing the Z05 map) so the zone reads as a dense pine forest; the
    // renderer plants Z05_SCENERY_PINES + the 8 CHOP_TREES + the mine
    // cave/furnace instead. The hut was scenery only (type 'hut', out of
    // shipTo, no NPC/quest/dialogue/spawn reference), so removing it
    // costs no delivery point and breaks no save — a player saved on its
    // footprint simply stands on forest floor now.
    Z05: [],
    // Z15 Khu Dân Cư Mới: five filler houses (type 'res' gets trees +
    // bench). Type 'hut', NOT 'house': filler houses stay out of shipTo
    // (the shipper delivery pool).
    Z15: [['hut', 3, 3, 3, 3, 22, 'cream', { a: 1, f: 'ong' }], ['hut', 8, 3, 3, 3, 22, 'teal', { a: 1, f: 'ong' }], ['hut', 12, 3, 3, 3, 22, 'pink', { a: 1, f: 'ong' }], ['hut', 3, 7, 3, 2, 22, 'ochre', { a: 1, f: 'ong' }], ['hut', 12, 7, 3, 2, 22, 'brick', { a: 1, f: 'ong' }]],
    // Z25 Chùa Tịnh Tâm: the main hall (chánh điện, 8×4, red/gold) at the
    // north end (12h). The courtyard in front of the hall stays open;
    // the renderer adds trees (type 'temple').
    // v7 (2026-12-06) added a SECOND pagoda (3×3, west, (1,3)) so there
    // was a pagoda on EACH side of the road; v9.2 (2026-12-07, user order
    // "bỏ đi tháp ở bên phải chùa, gần đồn công an") REMOVED it — the
    // west pagoda stood nearest Z24 (Đồn Công An). One pagoda remains.
    // v9.3 (2026-12-07, user order "đường màu vàng chạy vào chính giữa
    // tháp chùa góc 3h"): the pagoda MOVES out of Z25 to Z35 (12,0) so
    // its centre (world y=37) sits exactly on the horizontal arm of the
    // yellow CROSS road (y 36..38) — the road runs into its exact
    // centre. Its POI door is world (93, 39), zone Z35.
    // v8 (2026-12-06): the Lady Buddha ('phatba') and the bell tower
    // ('bell') moved OUT of Z25 to Z35 (below) — the user said both were
    // placed too high ("chuông và tượng phật bà quá cao"). The cross
    // road's vertical arm now runs to Z25's south edge (ly 11) and
    // continues into Z35.
    Z25: [['chua', 4, 2, 8, 4, 30, 'temple']],
    // Z35 Khu Dân Cư Chùa (temple residential area, v8): the WHOLE zone
    // is temple courtyard (white, like Z25) — the cross road's vertical
    // arm continues down the middle (x 7..9, ly 0..6) to the Lady Buddha
    // ('phatba', 2×2, (7,7)) at its south end, and the bell tower
    // ('bell', 2×2, (2,5)) flanks the road's lower part on the west. The
    // statue sits at ly 7 (not lower) so its POI door (ly 9, world y 45)
    // is walkable — at ly 8 the door would land on y 46, whose 4-corner
    // stand check exceeds the walkable bound (MH-2) and no one could
    // stand there.
    // v9.3: the pagoda ('thap', 3×3, (12,0)) joins Z35 — its centre
    // (world (93,37)) is exactly on the horizontal arm (y 36..38), so
    // the yellow road runs into the middle of the pagoda (3h). Its POI
    // door is world (93,39), zone Z35.
    // v9.4 (2026-12-07, user order "Bỏ luôn nhà dân trong khu chùa"):
    // NO houses in the temple area — the field hut that used to stand at
    // (12,4) is REMOVED. Z25 + Z35 are purely temple now: hall, pagoda,
    // Lady Buddha, bell tower, pillars, lamp posts, fountain,
    // trees, road, courtyard. The hut was type 'hut' (scenery, out of
    // shipTo), so removing it costs no shipper delivery point.
    Z35: [['bell', 2, 5, 2, 2, 30, 'temple'], ['phatba', 7, 7, 2, 2, 30, 'temple'], ['thap', 12, 0, 3, 3, 45, 'temple']],
};
// Staff POI types (HTML L2407, verbatim — a Set in the HTML too)
exports.STAFF_TYPES = new Set([
    'grocery', 'pho', 'bunchar', 'tradac', 'vegmarket', 'buyer', 'clothes',
    'studio', 'furniture', 'cafe', 'bank', 'pawn', 'clinic', 'post', 'depot',
    'depot2', 'supermarket', 'police', 'farmer', 'rod', 'estate', 'black',
    'bikeshop', 'bakery', 'tea', 'event', 'swap', 'factory', 'arcade',
    'foodcourt', 'gym', 'florist', 'quanly', 'tradac2',
]);
function buildPoiMap() {
    const rg = (0, constants_js_1.mulberry)(20261128);
    const pois = [];
    const poiMap = {};
    // Temple expansion (2026-12-06): build the 4 new eastern-column zones
    // LAST. The old 20 zones keep their exact build order — and therefore
    // their exact `pois.length` house-key suffixes ('h_Z20_35'), shipFrom /
    // shipTo order, and house-number RNG draws — so the seeded newState
    // stream (genOrders/genPostings) and every HTML-identity test after it
    // stay bit-identical. New POIs append at the end of POI_LIST. The true
    // zone index (zi) is kept for the ox/oy math — only the BUILD order
    // changes, never the geometry.
    const NEW_ZONE_IDS = new Set(['Z05', 'Z15', 'Z25', 'Z35']);
    const buildOrder = [
        ...exports.ZONES.map((z, i) => i).filter((i) => !NEW_ZONE_IDS.has(exports.ZONES[i].id)),
        ...exports.ZONES.map((z, i) => i).filter((i) => NEW_ZONE_IDS.has(exports.ZONES[i].id)),
    ];
    buildOrder.forEach((zi) => {
        const z = exports.ZONES[zi];
        const ox = (zi % exports.ZW) * exports.ZS_X, oy = Math.floor(zi / exports.ZW) * exports.ZS_Y;
        (exports.LAYOUT[z.id] || []).forEach((L) => {
            const [type, lx, ly, w, d] = L;
            if (!type)
                return;
            const op = (L[7] || {});
            const ix = ox + lx + (w >> 1), iy = oy + ly + d;
            let key = type;
            let num = null;
            let name = exports.POIDEF[type] ? exports.POIDEF[type].name : type;
            if (type === 'tradac2' || type === 'vending')
                key = type + '_' + z.id;
            // Temple expansion (2026-12-06): 'hut' filler houses need a unique
            // key like 'house' — keying by type alone would collapse all 5
            // huts onto one 'hut' entry in poiMap. A hut gets no house number
            // (num stays null) and no tag name — it is scenery, not a delivery
            // point (shipTo takes type 'house' only).
            if (type === 'hut')
                key = 'hut_' + z.id + '_' + pois.length;
            if (type === 'house') {
                const n = 2 + Math.floor(rg() * 97);
                if (!op.tag)
                    num = n;
                key = 'h_' + z.id + '_' + pois.length;
                name = (op.tag ? op.tag + ' – ' : 'Nhà số ' + n + ' ') +
                    (op.tag ? z.name : 'ngõ ' + z.name.replace(/^(Ngõ|Phố|Khu)\s*/, ''));
            }
            const p = { key, type, name, num, x: ix + .5, y: iy + .5, tx: ix, ty: iy, zone: z.id };
            pois.push(p);
            poiMap[key] = p;
        });
    });
    return { pois, poiMap };
}
// Cached singleton: positions never change; built once, no RNG-stream cost.
const POIS = buildPoiMap();
exports.POI_LIST = POIS.pois;
exports.POI_MAP = POIS.poiMap;
/** HTML WORLD.poiPos (L2640): {x, y} tile-center of a POI, or null. */
function poiPos(key) {
    const p = exports.POI_MAP[key];
    return p ? { x: p.x, y: p.y } : null;
}
/** HTML WORLD.shipFrom (L2641): pickup points, in build order. */
function shipFrom() {
    return exports.POI_LIST.filter((p) => exports.POI_FROM.includes(p.type)).map((p) => ({ key: p.key, name: p.name }));
}
/** HTML WORLD.shipTo (L2642): delivery points (houses), in build order. */
function shipTo() {
    return exports.POI_LIST.filter((p) => p.type === 'house').map((p) => ({ key: p.key, name: p.name }));
}
// ── Street signs + plate anchors (Phase 8 — HTML L336-337, L2525, L3347-3350)
// The HTML builds one sign per zone corner (z.ox+2, z.oy+2) — but ONLY if
// the 'sspole' prop actually lands there (L2525: dec() must succeed), so
// the renderer records which corners got a pole at scene-build time and
// draws plates for those only (Scene.signs). The names themselves are
// static data: STREET_H by zone row (zy), STREET_V by zone column (zx).
// House numbers already live on POI_LIST (buildPoiMap above, num 2–98 for
// untagged houses, null for tagged ones — exactly the HTML rule).
exports.STREET_H = [
    'Phố Giấy Dó', 'Phố Nón Lá', 'Phố Cầu Đá', 'Phố Bột Gạo',
];
exports.STREET_V = [
    'Phố Bánh Mỳ', 'Phố Chợ Gà', 'Đường Hồ Sen', 'Phố Thợ Đồng', 'Đường Mùa Xuân',
    'Đường Chùa Tịnh Tâm',
];
exports.SIGNS = exports.ZONES.map((z, zi) => {
    const ox = (zi % exports.ZW) * exports.ZS_X, oy = Math.floor(zi / exports.ZW) * exports.ZS_Y;
    return {
        x: ox + 2, y: oy + 2,
        h: exports.STREET_H[Math.floor(zi / exports.ZW)], v: exports.STREET_V[zi % exports.ZW],
        zone: z.id,
    };
});
/** HTML L3350: street-name plates show within 10 tiles, fading (10−d)/3. */
function streetSignAlpha(d) {
    return Math.max(0, Math.min(1, (10 - d) / 3));
}
/** HTML L3347: house-number plates show when d < 7, fading (7−d)/2. */
function houseNumAlpha(d) {
    return Math.max(0, Math.min(1, (7 - d) / 2));
}
function buildingOf(p) {
    const o = zoneOrigin(p.zone);
    if (!o)
        return null;
    for (const L of exports.LAYOUT[p.zone] || []) {
        const [type, lx, ly, w, d, angle] = L;
        if (type !== p.type)
            continue;
        if (o.x + lx + (w >> 1) === p.tx && o.y + ly + d === p.ty) {
            return { x: o.x + lx, y: o.y + ly, w, d, angle };
        }
    }
    return null;
}
/** Base anchor for a POI's plates: {wx, wy, angle}. House numbers add
 *  (+0.35, −0.5) to (wx, wy) and lift −min(angle−8, 20); POI names
 *  (Phase 9) use (wx, wy) with lift −min(angle−6, 34). */
function plateAnchorFor(p) {
    const b = buildingOf(p);
    if (!b)
        return null;
    return { wx: b.x + (b.w >> 1) + 0.5, wy: b.y + b.d, angle: b.angle };
}
// ── POI name plates (Phase 9 — HTML drawOverlay L3345/L3348-3349) ──────────
// HTML L3345 SIGN table, verbatim ([bg, fg] hex per POI type). Types not
// listed here fall back to the blue-enamel default (L3348:
// SIGN[p.type] || ['#174a8b','#f3f1e8']).
exports.POI_SIGN_COLORS = {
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
};
/** HTML L3348 fallback for types missing from the SIGN table. */
exports.POI_SIGN_DEFAULT = ['#174a8b', '#f3f1e8'];
/** HTML L3348: per-type [bg, fg] plate colours, default for unlisted types. */
function poiSignColors(type) {
    return exports.POI_SIGN_COLORS[type] ?? exports.POI_SIGN_DEFAULT;
}
/** HTML L3348: name plates show within 15 tiles, alpha 1 up to 11 tiles,
 *  then fading (15−d)/4 to 0 at 15. */
function poiPlateAlpha(d) {
    return d > 11 ? Math.max(0, Math.min(1, (15 - d) / 4)) : 1;
}
/** HTML L3348: vertical lift of a name plate above its anchor,
 *  −min(angle−6, 34) (angle = the LAYOUT angle of the building). */
function poiPlateLift(angle) {
    return Math.min(angle - 6, 34);
}
/** HTML L3349: the plate text — the POI name in UPPERCASE, except lot1
 *  (the player's own shop plot), which shows the player's own shop name
 *  when the shop is owned (S_.biz.owned ? S_.biz.name : p.name). */
function poiPlateLabel(poi, biz) {
    const name = poi.type === 'lot1' && biz?.owned ? biz.name : poi.name;
    return name.toUpperCase();
}
// ── Zone geometry (HTML WORLD.zoneAt L2638 / zoneOf L2639) ──────────────────
/** Top-left tile of a zone (ox, oy) — the same (zi % ZW) * ZS_X formula buildPoiMap uses. */
function zoneOrigin(zoneId) {
    const zi = exports.ZONES.findIndex((z) => z.id === zoneId);
    if (zi < 0)
        return null;
    return { x: (zi % exports.ZW) * exports.ZS_X, y: Math.floor(zi / exports.ZW) * exports.ZS_Y };
}
/** HTML WORLD.zoneAt (L2638): the zone id containing tile (x, y). */
function zoneAt(x, y) {
    const zx = Math.max(0, Math.min(exports.ZW - 1, Math.floor(x / exports.ZS_X)));
    const zy = Math.max(0, Math.min(exports.ZH - 1, Math.floor(y / exports.ZS_Y)));
    return exports.ZONES[zy * exports.ZW + zx].id;
}
const WATER = [
    { zone: 'Z01', cx: 8, cy: 6, rx: 5, ry: 3.2 }, // Ao Sen Làng
    { zone: 'Z22', cx: 8, cy: 7, rx: 4.4, ry: 2.6 }, // Hồ Trung Tâm
].map((w) => {
    const o = zoneOrigin(w.zone);
    return { zone: w.zone, ox: o.x, oy: o.y, cx: w.cx, cy: w.cy, rx: w.rx, ry: w.ry };
});
/** HTML WORLD.build water() (L2484): the tile containing point (x, y) is
 *  water iff it lies inside one of the two lake/pond ellipses. Takes
 *  continuous coordinates (floored internally) so callers can pass a live
 *  position directly. */
function isWaterTile(x, y) {
    const tx = Math.floor(x), ty = Math.floor(y);
    for (const w of WATER) {
        const lx = tx - w.ox, ly = ty - w.oy;
        if (lx < 2 || lx >= exports.ZS_X || ly < 2 || ly >= exports.ZS_Y)
            continue;
        const dx = (lx - w.cx) / w.rx, dy = (ly - w.cy) / w.ry;
        if (dx * dx + dy * dy < 1)
            return true;
    }
    return false;
}
/** Water-aware corner check, same shape as HTML canStand (r = 0.26):
 *  true when any of the four (x±r, y±r) corners lands on a water tile. */
function waterBlocksAt(x, y, r) {
    for (const cx of [x - r, x + r])
        for (const cy of [y - r, y + r]) {
            if (isWaterTile(cx, cy))
                return true;
        }
    return false;
}
// ── Plaza fountain footprint (2026-12-04 fix) ───────────────────────────
// The fountain is a solid obstacle (vật cản): its 2x2 footprint blocks
// movement in the ONE shared rule (walkableTile), the same way water does.
// Before this fix the footprint was blocked ONLY in the client's scene
// grid (sc.blk, renderer prop block:true), which movement never consults
// — the server Sim, the client predictor and the pathfinder all used
// walkableTile, so a player or bot could walk onto the fountain tiles and
// the tall sprite (depth key x+y+2) drew over them. Resolved to world
// tiles at module load from the single source of truth (fountainFx.ts).
// NOTE: this block MUST stay above buildFishingSpots below —
// FISHING_SPOTS is built at module load and calls walkableTile, which
// calls isFountainTile, so FOUNTAIN_TILES must already be initialized.
/** The 4 world tiles of the fountain's 2x2 footprint. */
exports.FOUNTAIN_TILES = (() => {
    const o = zoneOrigin(fountainFx_js_1.FOUNTAIN_ZONE);
    if (!o)
        return [];
    return fountainFx_js_1.FOUNTAIN_BLOCK_OFFSETS.map(([dx, dy]) => ({
        x: o.x + fountainFx_js_1.FOUNTAIN_LOCAL_X + dx,
        y: o.y + fountainFx_js_1.FOUNTAIN_LOCAL_Y + dy,
    }));
})();
/** The 4 world tiles of the TEMPLE fountain's 2x2 footprint (v7). */
exports.TEMPLE_FOUNTAIN_TILES = (() => {
    const o = zoneOrigin(exports.TEMPLE_FOUNTAIN_ZONE);
    if (!o)
        return [];
    return fountainFx_js_1.FOUNTAIN_BLOCK_OFFSETS.map(([dx, dy]) => ({
        x: o.x + exports.TEMPLE_FOUNTAIN_LOCAL_X + dx,
        y: o.y + exports.TEMPLE_FOUNTAIN_LOCAL_Y + dy,
    }));
})();
/** True when tile (floor(x), floor(y)) is one of either fountain's 2x2 tiles. */
function isFountainTile(x, y) {
    const tx = Math.floor(x);
    const ty = Math.floor(y);
    return (exports.FOUNTAIN_TILES.some((t) => t.x === tx && t.y === ty) ||
        exports.TEMPLE_FOUNTAIN_TILES.some((t) => t.x === tx && t.y === ty));
}
// ── Mine cave + furnace footprint (2026-12-13 collision fix) ───────────
// The cave mound (3×2) and smelting furnace (1×1) were blocked only in
// the renderer's scene grid, which movement never consults — player and
// NPCs could walk through both. They now block in walkableTile, the one
// shared rule (player predictor, server Sim, NPC pathfinding). Scenery
// trees deliberately stay walk-through game-wide (user did not ask to
// change trees; 56 Z05 pines blocking would make the forest a maze).
exports.MINE_SOLID_TILES = (() => {
    const o = zoneOrigin('Z05');
    if (!o)
        return [];
    const tiles = [];
    for (let dy = 0; dy < exports.MINE_CAVE.d; dy++) {
        for (let dx = 0; dx < exports.MINE_CAVE.w; dx++) {
            tiles.push({ x: o.x + exports.MINE_CAVE.lx + dx, y: o.y + exports.MINE_CAVE.ly + dy });
        }
    }
    tiles.push({ x: o.x + exports.MINE_FURNACE.lx, y: o.y + exports.MINE_FURNACE.ly });
    return tiles;
})();
/** True when tile (floor(x), floor(y)) is cave mound or furnace. */
function isMineSolidTile(x, y) {
    const tx = Math.floor(x);
    const ty = Math.floor(y);
    return exports.MINE_SOLID_TILES.some((t) => t.x === tx && t.y === ty);
}
function buildFishingSpots() {
    const spots = [];
    for (const w of WATER) {
        for (let ly = 2; ly < exports.ZS_Y; ly++) {
            for (let lx = 2; lx < exports.ZS_X; lx++) {
                const x = w.ox + lx, y = w.oy + ly;
                if (isWaterTile(x, y))
                    continue;
                const adjWater = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => isWaterTile(x + a, y + b));
                if (!adjWater)
                    continue;
                if (!walkableTile(x, y))
                    continue;
                if ((x + y) % 2 !== 0)
                    continue;
                if (spots.filter((s) => s.zone === w.zone).length >= 7)
                    continue;
                spots.push({ x: x + 0.5, y: y + 0.5, zone: w.zone, tx: x, ty: y });
            }
        }
    }
    return spots;
}
/** The HTML WORLD.spots list, built once at module load (deterministic). */
exports.FISHING_SPOTS = buildFishingSpots();
/** Nearest fishing spot within `maxD` tiles of (x, y), else null. */
function nearestFishingSpot(x, y, maxD = 1.5) {
    let best = null;
    let bestD = maxD;
    for (const s of exports.FISHING_SPOTS) {
        const d = Math.hypot(s.x - x, s.y - y);
        if (d <= bestD) {
            best = s;
            bestD = d;
        }
    }
    return best;
}
// ── Any-water (phone-test batch 2026-12-02) ───────────────────────────────
// The user directs: touching ANY water surface offers 🎣/💧 (HTML L1045
// supports the reading for water: "đứng gần mặt nước → nút 💧 Lấy nước").
// A water tile counts when its centre is within `maxD` of the point —
// standing on a shore tile puts the adjacent water centre 1.0 (orthogonal)
// or ~1.41 (diagonal) away, so 1.5 means "touching the water".
/** True when any water-tile centre is within `maxD` tiles of (x, y). */
function nearWater(x, y, maxD = 1.5) {
    const tx = Math.floor(x), ty = Math.floor(y);
    for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
            const cx = tx + dx + 0.5, cy = ty + dy + 0.5;
            if (Math.hypot(cx - x, cy - y) > maxD)
                continue;
            if (isWaterTile(tx + dx, ty + dy))
                return true;
        }
    }
    return false;
}
// ── Farm plots (phone-test batch 2026-12-02) ──────────────────────────────
// Moved here from the client renderer so the server Sim can enforce the
// same touch rule the client shows (plot actions need the player within
// 1.5 tiles of the plot centre). Values unchanged; order = plot index 0–7.
/** The 8 farm-plot tiles in Z00 (world coords; Z00 sits at offset 0,0). */
exports.FARM_PLOT_TILES = [
    { x: 4, y: 4 },
    { x: 6, y: 4 },
    { x: 8, y: 4 },
    { x: 10, y: 4 },
    { x: 4, y: 7 },
    { x: 6, y: 7 },
    { x: 8, y: 7 },
    { x: 10, y: 7 },
];
/** Centre (tile+0.5) of plot i, or null for a bad index. */
function farmPlotCentre(i) {
    const t = exports.FARM_PLOT_TILES[i];
    return t ? { x: t.x + 0.5, y: t.y + 0.5 } : null;
}
// ── Collision (P6 — shared by Sim.movePlayer and the client predictor) ─────
// The HTML blocks movement per-tile (sc.blk); the FS has no scene grid, so
// both sides use the same LAYOUT-rect approximation (P5 walkableApprox)
// PLUS the per-tile water grid above (P6-WATER) and the per-tile fountain
// footprint (2026-12-04 fix). `walkableTile` is the point check (in bounds,
// not inside a LAYOUT rect, not a water tile, not a fountain tile);
// `canStandApprox` is the 4-corner radius check (HTML canStand, r = 0.26)
// and agrees with it: canStandApprox(x,y,r) === all four (x±r,y±r) corners
// walkableTile. Room: bounds + ROOM.fixed tiles.
function walkableTile(x, y) {
    if (x < 1 || y < 1 || x > exports.MW - 2 || y > exports.MH - 2)
        return false;
    if (isWaterTile(x, y))
        return false; // P6-WATER: lake/pond tiles are not walkable (HTML blk)
    if (isFountainTile(x, y))
        return false; // fountain 2x2: solid obstacle (2026-12-04 fix)
    if (isMineSolidTile(x, y))
        return false; // Z05 cave + furnace (2026-12-13 fix)
    for (let zi = 0; zi < exports.ZONES.length; zi++) {
        const ox = (zi % exports.ZW) * exports.ZS_X, oy = Math.floor(zi / exports.ZW) * exports.ZS_Y;
        for (const L of exports.LAYOUT[exports.ZONES[zi].id] || []) {
            const [, lx, ly, w, d] = L;
            if (x >= ox + lx && x < ox + lx + w && y >= oy + ly && y < oy + ly + d)
                return false;
        }
    }
    return true;
}
function canStandApprox(x, y, r, scene) {
    if (scene === 'room') {
        // B4 (G-1.1): room coords are SCENE coords (HTML WORLD.buildRoom /
        // enterRoom, verbatim): the scene is ROOM.W+2 × ROOM.H+2 with a 1-tile
        // wall border, the player spawns at (8.5, 2.6), and the fixed
        // furniture sits at ROOM coords + 1. So a scene corner (cx, cy) maps
        // to ROOM coords (floor(cx)-1, floor(cy)-1) for the fixed lookup.
        // (The old branch treated the coords as ROOM coords, which disagreed
        // with the renderer — furniture is drawn at +1 — and with the HTML
        // spawn/interactable anchors. No test covered the old branch.)
        for (const cx of [x - r, x + r])
            for (const cy of [y - r, y + r]) {
                if (cx < 0 || cy < 0 || cx >= exports.ROOM.W + 2 || cy >= exports.ROOM.H + 2)
                    return false;
                if (exports.ROOM.fixed[(Math.floor(cx) - 1) + ',' + (Math.floor(cy) - 1)])
                    return false;
            }
        return true;
    }
    if (scene === 'hall') {
        // Temple hall (2026-12-06): same convention as the room — the scene
        // is HALL.W+2 × HALL.H+2 with a 1-tile border, HALL.fixed tiles
        // (altar / incense / donation box) block, floor stands. Cushions
        // BLOCK walking too (2026-12-06, sit/stand): a cushion is a seat,
        // not a path — a standing player walks around them (through the
        // gaps), and can only get ON one via the sit action (sitCushion
        // uses setPos, which bypasses this check, like enterHall). That
        // keeps "on a cushion" == "seated" unambiguous, so the client can
        // render the seated pose from position alone (no server flag) and
        // the server can lock movement while seated. (The join relocation
        // check skips the hall scene — the hall re-seat handles it.)
        for (const cx of [x - r, x + r])
            for (const cy of [y - r, y + r]) {
                if (cx < 0 || cy < 0 || cx >= exports.HALL.W + 2 || cy >= exports.HALL.H + 2)
                    return false;
                if (exports.HALL.fixed[(Math.floor(cx) - 1) + ',' + (Math.floor(cy) - 1)])
                    return false;
                if (hallCushionAt(cx, cy) >= 0)
                    return false;
            }
        return true;
    }
    // Water is blocked by the corner loop itself: walkableTile excludes
    // water tiles, so this stays exactly the 4-corner rule (HTML canStand).
    for (const cx of [x - r, x + r])
        for (const cy of [y - r, y + r]) {
            if (!walkableTile(cx, cy))
                return false;
        }
    return true;
}
// ── MP1: spread-out spawn ───────────────────────────────────────────────────
// The canonical spawn is Z20 local (8.5, 7.5) → absolute (8.5, 31.5)
// (zoneOrigin('Z20') = (0, 24)). Every fresh character used to land on
// that exact tile, so two players spawned on top of each other. The ring
// search below keeps the centre for the first player and spreads later
// joins over walkable tiles around it. Pure functions — no server, no
// RNG — so the headless harness can test them directly.
/** Canonical spawn centre (absolute tiles, city scene). Never moved. */
exports.SPAWN_CENTRE = { x: 8.5, y: 31.5 };
/** Minimum Euclidean separation between two spawn positions (tiles). */
exports.SPAWN_MIN_SEP = 1.0;
/** Outermost ring searched (Chebyshev distance from the centre). */
exports.SPAWN_MAX_RING = 6;
/** Bots/vendors/thief must keep wander targets this far from the centre. */
exports.SPAWN_KEEP_CLEAR = 2.0;
/** The spiral never leaves Z20 (absolute tile bounds). */
exports.SPAWN_ZONE = { x0: 0.5, x1: 15.5, y0: 24.5, y1: 35.5 };
/** True when (x, y) is inside the spawn keep-clear circle. */
function nearSpawnKeepClear(x, y, clear = exports.SPAWN_KEEP_CLEAR) {
    return Math.hypot(x - exports.SPAWN_CENTRE.x, y - exports.SPAWN_CENTRE.y) < clear;
}
/** True when the straight-line path (x1,y1)→(x2,y2) comes within `clear`
 *  tiles of the spawn centre — a wander target on the far side of the
 *  spawn would otherwise walk the entity straight through it. */
function pathCrossesSpawnKeepClear(x1, y1, x2, y2, clear = exports.SPAWN_KEEP_CLEAR) {
    const dx = x2 - x1, dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    let t = len2 === 0 ? 0 : ((exports.SPAWN_CENTRE.x - x1) * dx + (exports.SPAWN_CENTRE.y - y1) * dy) / len2;
    t = Math.max(0, Math.min(1, t));
    const cx = x1 + t * dx, cy = y1 + t * dy;
    return Math.hypot(cx - exports.SPAWN_CENTRE.x, cy - exports.SPAWN_CENTRE.y) < clear;
}
/**
 * Find a free spawn tile around SPAWN_CENTRE.
 *
 * Ring 0 is the centre itself (so the first player lands exactly at
 * (8.5, 31.5)); ring r is the 8×r tiles on the square perimeter at
 * Chebyshev distance r, walked clockwise from the top-left corner.
 * Each ring's order is rotated by `startIndex` (default: the number of
 * occupied points, so consecutive joins do not always take the same
 * first free tile). Deterministic — no RNG.
 *
 * A candidate is free iff it is inside Z20, walkable
 * (canStandApprox, r = 0.26, same check movePlayer uses) and at least
 * SPAWN_MIN_SEP from every occupied point.
 *
 * Fallback (never refuses a join): if no tile passes within
 * SPAWN_MAX_RING, return the walkable in-zone candidate with the
 * largest separation from the nearest occupied point; if none is
 * walkable at all, return the centre itself. Never throws.
 */
function findFreeSpawn(occupied, opts = {}) {
    const start = opts.startIndex ?? occupied.length;
    const inZone = (x, y) => x >= exports.SPAWN_ZONE.x0 && x <= exports.SPAWN_ZONE.x1 && y >= exports.SPAWN_ZONE.y0 && y <= exports.SPAWN_ZONE.y1;
    const free = (x, y) => {
        if (!inZone(x, y))
            return false;
        if (!canStandApprox(x, y, 0.26, 'city'))
            return false;
        for (const o of occupied) {
            if (Math.hypot(x - o.x, y - o.y) < exports.SPAWN_MIN_SEP)
                return false;
        }
        return true;
    };
    let best = null;
    let bestSep = -1;
    for (let r = 0; r <= exports.SPAWN_MAX_RING; r++) {
        const cands = [];
        if (r === 0) {
            cands.push({ x: exports.SPAWN_CENTRE.x, y: exports.SPAWN_CENTRE.y });
        }
        else {
            for (let dx = -r; dx <= r; dx++)
                cands.push({ x: exports.SPAWN_CENTRE.x + dx, y: exports.SPAWN_CENTRE.y - r });
            for (let dy = -r + 1; dy <= r; dy++)
                cands.push({ x: exports.SPAWN_CENTRE.x + r, y: exports.SPAWN_CENTRE.y + dy });
            for (let dx = r - 1; dx >= -r; dx--)
                cands.push({ x: exports.SPAWN_CENTRE.x + dx, y: exports.SPAWN_CENTRE.y + r });
            for (let dy = r - 1; dy >= -r + 1; dy--)
                cands.push({ x: exports.SPAWN_CENTRE.x - r, y: exports.SPAWN_CENTRE.y + dy });
        }
        const rot = cands.length ? start % cands.length : 0;
        const ordered = cands.slice(rot).concat(cands.slice(0, rot));
        for (const c of ordered) {
            if (free(c.x, c.y))
                return c;
            if (inZone(c.x, c.y) && canStandApprox(c.x, c.y, 0.26, 'city')) {
                let sep = Infinity;
                for (const o of occupied)
                    sep = Math.min(sep, Math.hypot(c.x - o.x, c.y - o.y));
                if (sep > bestSep) {
                    bestSep = sep;
                    best = c;
                }
            }
        }
    }
    if (best)
        return best;
    return { x: exports.SPAWN_CENTRE.x, y: exports.SPAWN_CENTRE.y };
}
exports.PET_ORIGINALS = [
    { id: 'pet0', name: 'Mướp', species: 'cat', zoneId: 'Z32', col: '#d9a35b', wr: 5.5 },
    { id: 'pet1', name: 'Cún Vàng', species: 'dog', zoneId: 'Z32', col: '#e8e0d2', wr: 5.5 },
    { id: 'pet2', name: 'Mèo Mun', species: 'cat', zoneId: 'Z32', col: '#2b2a33', wr: 5.5 },
    { id: 'pet3', name: 'Bông', species: 'dog', zoneId: 'Z33', col: '#e6b6c0', wr: 4 },
    { id: 'pet4', name: 'Mực', species: 'cat', zoneId: 'Z02', col: '#6b4a35', wr: 4 },
    { id: 'pet5', name: 'Lu Lu', species: 'dog', zoneId: 'Z21', col: '#bfa27a', wr: 4 },
];
/** Replacement-pet name pools (HTML PET_DOG_NAMES / PET_CAT_NAMES, L2646-2647). */
exports.PET_DOG_NAMES = ['Vàng', 'Becgie', 'Xù', 'Sóc', 'Milo', 'Bobby', 'Đốm', 'Cún Con'];
exports.PET_CAT_NAMES = ['Miu', 'Tam Thể', 'Mun Nhỏ', 'Simba', 'Kitty', 'Bí', 'Ngáo', 'Chanh'];
/** Replacement-pet colour pool (HTML petRespawnTick L2673). */
exports.PET_COLS = ['#d9a35b', '#e8e0d2', '#2b2a33', '#e6b6c0', '#6b4a35', '#bfa27a'];
exports.MOPED_DEFS = [
    ['Z30', 13, 9], ['Z30', 14, 9], ['Z30', 13, 10],
    ['Z34', 11, 9], ['Z34', 13, 9], ['Z34', 14, 10],
].map(([zoneId, a, b], i) => {
    const o = zoneOrigin(zoneId);
    return { id: 'mp' + i, x: (o ? o.x : 0) + a + 0.5, y: (o ? o.y : 0) + b + 0.5 };
});
//# sourceMappingURL=world.js.map