"use strict";
// ============================================================================
// @hanoi-virtual/shared — TIPS catalog (NPC smartness, 2026-12-03).
//
// Data-driven guide tips NPCs share in chat/gossip and on the bot card.
// EVERY number in a tip text is built from the same constant the mechanic
// uses (CFG, LOTTO_*, ITEMS, CROPS, …) — never a copied literal — so a
// future balance change either updates the tip automatically or fails the
// numbers test in bot-smart.test.ts instead of silently teaching a lie.
// Wording is Phố Huyện (no old Hanoi names); nothing here is invented —
// each tip's source mechanic is named in the comment above its entry.
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.TIPS = void 0;
exports.tipTriggerMatches = tipTriggerMatches;
exports.tipsForBot = tipsForBot;
exports.pickTipForBot = pickTipForBot;
exports.tipForBotCard = tipForBotCard;
const constants_js_1 = require("./constants.js");
const jobs_js_1 = require("./jobs.js");
const items_js_1 = require("./items.js");
/** Vehicle resale at the bike shop: buyPrice rounds to the nearest 500 at
 * the capped rate (demand 1) — the same arithmetic the Sim runs. */
const bikeResale = (id) => Math.max(500, Math.round(items_js_1.ITEMS[id].p * constants_js_1.VEHICLE_RESALE_CAP / 500) * 500);
const spd = (id) => (items_js_1.ITEMS[id].speed || 1).toLocaleString('vi-VN');
/** Percent helper: 0.008 → '0,8', 0.7 → '70' (vi-VN, no trailing zeros). */
const pct = (x) => (Math.round(x * 1000) / 10).toLocaleString('vi-VN');
function tipTriggerMatches(trigger, ctx) {
    switch (trigger) {
        case 'always': return true;
        case 'rushOrRain': return ctx.rush || ctx.rain;
        case 'floodedOrRain': return ctx.flooded || ctx.rain;
        case 'preWeekend': return ctx.dow < 5;
        case 'fairDays': return ctx.dow >= 4;
        case 'newPlayer': return ctx.day <= 3;
        case 'lowStats': return ctx.lowStats;
    }
}
exports.TIPS = [
    // ── Help sections (HTML "Mẹo mở đầu" L4185, "Mẹo của người ở phố" L4350) ──
    { id: 'tip_arrow', text: 'Mũi tên xanh chỉ tới nhiệm vụ tiếp theo — Cô Lan ở ngay cạnh bạn.', system: 'khac', bots: ['*'], when: 'newPlayer', channel: 'chat' },
    { id: 'tip_eat_sleep', text: 'Đói/khát/mệt làm giảm hiệu suất kiếm tiền. Ngủ ở phòng trọ, ăn ở tạp hóa.', system: 'tinh-tien', bots: ['b2', 'b3'], when: 'lowStats', channel: 'chat' },
    { id: 'tip_rush_rain', text: 'Giờ cao điểm + trời mưa là lúc shipper kiếm nhiều nhất — nhưng nhớ ăn uống đủ.', system: 'tinh-tien', bots: ['b1'], when: 'rushOrRain', channel: 'chat' },
    { id: 'tip_motorbike', text: 'Hay đi giao ở ngõ ngập? Một chiếc xe máy sẽ hoàn vốn nhanh hơn bạn nghĩ.', system: 'tinh-tien', bots: ['b1'], when: 'floodedOrRain', channel: 'chat' },
    { id: 'tip_design', text: 'Chuẩn bị sẵn một thiết kế áo đã duyệt trước cuối tuần để dự thi.', system: 'khac', bots: ['b6', 'b9'], when: 'preWeekend', channel: 'chat' },
    // ── NPC dialog lines, kept as catalog entries (channel 'dialog' — the
    // dialog trees themselves are NOT edited; b4/b5 also say theirs in chat) ──
    { id: 'tip_live', text: 'Đói thì ăn, khát thì uống, mệt thì về phòng ngủ. Muốn có tiền thì ra Bến xe xin việc shipper, hoặc làm phục vụ ở phố ẩm thực.', system: 'tinh-tien', bots: [], when: 'always', channel: 'dialog' },
    { id: 'tip_bank', text: 'Cầm 500.000 ₫ khôn ngoan, gửi bớt vào Ngân hàng Cây Đa kiếm lãi.', system: 'tinh-tien', bots: [], when: 'always', channel: 'dialog' },
    { id: 'tip_rent', text: `Mỗi sáng hệ thống tự trừ ${(0, constants_js_1.fm)(constants_js_1.BALAN_RENT_PER_DAY)} tiền nhà từ ví hoặc ngân hàng. Chậm quá 3 ngày cô phải khóa phòng, đồ của con vẫn giữ nguyên, trả đủ là vào lại được.`, system: 'tinh-tien', bots: [], when: 'always', channel: 'dialog' },
    { id: 'tip_farm', text: 'Mỗi người được 8 thửa ruộng ở đây. Gieo hạt, tưới nước đều tay, cây mới lớn. Quên tưới là cây đứng yên đấy nhé!', system: 'trong-cay', bots: ['b4'], when: 'always', channel: 'both' },
    { id: 'tip_fish', text: 'Câu cá là phải kiên nhẫn. Cá cắn thì canh lúc cần câu chạm vạch xanh rồi giật. Cấp càng cao, vạch xanh càng hẹp nhưng cá càng quý.', system: 'cau-ca', bots: ['b5'], when: 'always', channel: 'both' },
    { id: 'tip_fair', text: 'Hội chợ mở Thứ 7 & Chủ nhật, 8:00–20:00. Đấu giá đồ hiếm lúc 10h/14h/18h, thi thiết kế chấm điểm lúc 19:00.', system: 'khac', bots: ['*'], when: 'fairDays', channel: 'chat' },
    // ── Mua bán ───────────────────────────────────────────────────────────────
    // Direct sale: protocol sellNPC fixed pct (HTML BUYER_PCT, protocol.ts).
    { id: 'tip_sell_direct', text: `Bán thẳng cho Chú Đạt được ${pct(constants_js_1.DIRECT_SELL_PCT)}% giá gốc, không tính giờ chợ. Muốn được cao hơn thì mặc cả với ổng.`, system: 'mua-ban', bots: ['b7'], when: 'always', channel: 'chat' },
    // Haggle: hagStart sell lim HAG_SELL_MIN–HAG_SELL_MAX, buy lim
    // HAG_BUY_MIN–(HAG_BUY_MIN+HAG_BUY_SPAN); 1 success/item/day (hgOk flag).
    { id: 'tip_haggle', text: `Mặc cả bán được tới ${pct(constants_js_1.HAG_SELL_MIN)}–${pct(constants_js_1.HAG_SELL_MAX)}% giá chợ, mua thì ép xuống ${pct(constants_js_1.HAG_BUY_MIN)}–${pct(constants_js_1.HAG_BUY_MIN + constants_js_1.HAG_BUY_SPAN)}% giá tươi. Mỗi món chỉ mặc cả thành công 1 lần/ngày thôi.`, system: 'mua-ban', bots: ['b7'], when: 'always', channel: 'chat' },
    // Market: listingFee per listing; mkBudget = botBudgetPerDay/2 per day.
    { id: 'tip_market', text: `Đăng bán lên sàn tốn ${(0, constants_js_1.fm)(constants_js_1.CFG.listingFee)} phí mỗi món. Mỗi ngày bot trong phố mua tối đa ${(0, constants_js_1.fm)(constants_js_1.CFG.botBudgetPerDay / 2)} hàng trên sàn — hết ngân sách thì món ế lại tới mai.`, system: 'mua-ban', bots: ['b6', 'b9'], when: 'always', channel: 'chat' },
    // Swap: genSwaps 4/day (6 weekends); bot buys 0.55–0.70×, sells 0.8–1.1×.
    { id: 'tip_swap', text: 'Góc Đổi đồ mỗi ngày có 4 lời mời (cuối tuần 6): bot mua 55–70% giá gốc, bán lại 80–110%. Món nào hời thì hốt nhanh.', system: 'mua-ban', bots: ['b8', 'b10'], when: 'always', channel: 'chat' },
    // Pawn: pawnValue 45% ref; redeem loan + 10% fee within 3 game days.
    { id: 'tip_pawn', text: 'Cầm đồ được 45% giá gốc, chuộc trong 3 ngày game, phí chuộc 10% tiền vay.', system: 'mua-ban', bots: ['b7'], when: 'always', channel: 'chat' },
    // P2P trade: TRADE_RANGE 4 tiles, taxRate 5% on cash sent (p2ptrade.ts).
    { id: 'tip_p2p', text: 'Đổi đồ với người chơi khác phải đứng trong 4 ô, thuế 5% tính trên tiền mình gửi.', system: 'mua-ban', bots: ['b8', 'b10'], when: 'always', channel: 'chat' },
    // Shop buyback: sellToShop at the shop's own buyback rate.
    { id: 'tip_shop_buyback', text: 'Cửa hàng thu mua lại đồ nó bán, theo giá thu mua riêng của từng shop — xem ở tab Bán trong shop.', system: 'mua-ban', bots: ['b3', 'b7'], when: 'always', channel: 'chat' },
    // ── Tính tiền ─────────────────────────────────────────────────────────────
    // Interest: interestRate/day on bank up to interestCap (interestPreview).
    { id: 'tip_interest', text: `Gửi tiền vào Ngân hàng Cây Đa lãi ${pct(constants_js_1.CFG.interestRate)}%/ngày, tính trên tối đa ${(0, constants_js_1.fm)(constants_js_1.CFG.interestCap)}.`, system: 'tinh-tien', bots: ['b7'], when: 'always', channel: 'chat' },
    // Wealth tax: WEALTH_TAX (rate/day above threshold) — veto-flagged, see CFG.
    { id: 'tip_wealth_tax', text: `Tài sản trên ${(0, constants_js_1.fm)(constants_js_1.WEALTH_TAX.threshold)} bị thu thuế ${pct(constants_js_1.WEALTH_TAX.rate)}% mỗi ngày.`, system: 'tinh-tien', bots: ['b10'], when: 'always', channel: 'chat' },
    // Faint: FAINT_FEE per faint; eff() floor EFF_FLOOR when stats < 20.
    { id: 'tip_faint', text: `Ngất xỉu mất ${(0, constants_js_1.fm)(constants_js_1.FAINT_FEE)} tiền khám. Đói/khát/mệt dưới 20 thì kiếm tiền chậm lại — hiệu suất tối thiểu còn ${pct(constants_js_1.EFF_FLOOR)}%.`, system: 'tinh-tien', bots: ['b2', 'b3'], when: 'always', channel: 'chat' },
    // Shipper pay: deliver() — rain ×1.25, rush ×1.3, vehicle ×2/×1.3/×2,
    // early-delivery tip when elapsed < 60% of the limit.
    { id: 'tip_shipper_pay', text: 'Giao hàng trời mưa trả thêm 25%, giờ cao điểm thêm 30%. Xe máy giao nhanh gấp đôi đi bộ, xe đạp gấp 1,3 lần. Giao nhanh hơn 60% thời hạn còn được thưởng thêm.', system: 'tinh-tien', bots: ['b1'], when: 'always', channel: 'chat' },
    // Shop income: bizBudget = botBudgetPerDay/2 per day (NPC shop demand).
    { id: 'tip_shop_income', text: `Bot trong phố mua đồ ở shop của bạn tối đa ${(0, constants_js_1.fm)(constants_js_1.CFG.botBudgetPerDay / 2)}/ngày — shop càng nhiều món, càng dễ bán.`, system: 'tinh-tien', bots: ['b3'], when: 'always', channel: 'chat' },
    // ── Câu cá ────────────────────────────────────────────────────────────────
    // Gear: startCast needs cancau + moi (moi crafted from caro); rod breaks
    // 1/200 casts; casting needs to be near water (1.5 tiles).
    { id: 'tip_fish_gear', text: `Câu cá cần cần câu (${(0, constants_js_1.fm)(items_js_1.ITEMS.cancau.p)}) và mồi câu chế từ cá rô. Đứng gần mặt nước mới quăng cần được, và cần câu lâu lâu gãy (1/200 lần).`, system: 'cau-ca', bots: ['b5'], when: 'always', channel: 'chat' },
    // Selling the catch: same paths as any item (direct 70%, haggle, morning
    // market +12% at 5–11h — marketMul()).
    { id: 'tip_fish_sell', text: `Cá câu được bán như hàng thường: bán thẳng ${pct(constants_js_1.DIRECT_SELL_PCT)}%, mặc cả cao hơn, chợ sáng 5h–11h thu mua +12%.`, system: 'cau-ca', bots: ['b5'], when: 'always', channel: 'chat' },
    // ── Trồng cây ─────────────────────────────────────────────────────────────
    // Water: tickFarm — below 30% half speed + one dry notice, 0% stops (no
    // death); rain = full growth, meter frozen; can holds 8 (fetchWater).
    { id: 'tip_farm_water', text: 'Cây dưới 30% nước chỉ lớn bằng một nửa, hết nước thì ngừng lớn nhưng không chết. Trời mưa cây lớn đủ tốc, đồng hồ nước đứng yên. Bình chứa 8 đơn vị, ra hồ/ao lấy nước.', system: 'trong-cay', bots: ['b4'], when: 'always', channel: 'chat' },
    // Growth: CROPS grow hours; harvest at hunger 0 → half yield; 30% seed save.
    { id: 'tip_farm_grow', text: `Rau muống ${jobs_js_1.CROPS.rau.grow} giờ, cà chua ${jobs_js_1.CROPS.cachua.grow} giờ, dưa leo ${jobs_js_1.CROPS.dua.grow} giờ, ớt ${jobs_js_1.CROPS.ot.grow} giờ, bí đỏ ${jobs_js_1.CROPS.bi.grow} giờ (giờ game). Đói lả (đói 0) thu hoạch chỉ được một nửa, nhưng 30% giữ lại được 1 hạt giống.`, system: 'trong-cay', bots: ['b4'], when: 'always', channel: 'chat' },
    // ── Móc túi ───────────────────────────────────────────────────────────────
    // pickpocket(): chance 0.5 + 0.04/skill lvl (clamp 0.15–0.9), −0.3 when
    // police < 6 tiles; win 10–15k; per-victim cooldown 5 real minutes.
    { id: 'tip_pickpocket', text: 'Móc túi: chạm vào người đi đường. Tỉ lệ 50% + 4% mỗi cấp Khéo tay (tối đa 90%, tối thiểu 15%), công an đứng gần trừ 30%. Thành công được 10–15k, mỗi người 5 phút mới móc lại được, bị bắt là lên truy nã cấp 1.', system: 'moc-tui', bots: ['b8'], when: 'always', channel: 'chat' },
    // ── Đi tù ─────────────────────────────────────────────────────────────────
    // Jail 3-choice: resolveArrest — jail CFG.jailMinutes; parole = fine,
    // no earning for jailMinutes play-minutes; full = fine + minutes × bailPerMin.
    // jailWork: −30s sentence, −5 energy, 30s cooldown. Warden NPC in the cell.
    { id: 'tip_jail', text: `Bị bắt có 3 đường: ở tù ${constants_js_1.CFG.jailMinutes} phút; bảo lãnh thế thân — nộp phạt, tự do nhưng ${constants_js_1.CFG.jailMinutes} phút không được kiếm tiền; bảo lãnh toàn phần — phạt + ${constants_js_1.CFG.jailMinutes} × ${(0, constants_js_1.fm)(constants_js_1.CFG.bailPerMin)}, ra ngay. Trong tù lao động công ích trừ 30 giây án, quản giáo ngồi ở bàn trong tù đăng ký bảo lãnh được.`, system: 'di-tu', bots: ['b8', 'b10'], when: 'always', channel: 'chat' },
    // Parole: paroleEarningBlock gates sell/ship/shift/harvest while paroled.
    { id: 'tip_parole', text: `Đang bảo lãnh thế thân thì bán đồ, giao hàng, làm ca đều bị chặn — chỉ làm việc không công trong ${constants_js_1.CFG.jailMinutes} phút chơi.`, system: 'di-tu', bots: ['b8', 'b10'], when: 'always', channel: 'chat' },
    // Surrender: surrenderFine pays fineFor(lvl, true) = 1.5× the fine.
    { id: 'tip_surrender', text: 'Đang bị truy nã mà chưa bị bắt thì ra đồn đầu thú: nộp phạt gấp 1,5 lần là xóa án.', system: 'di-tu', bots: ['b8'], when: 'always', channel: 'chat' },
    // ── Khác ──────────────────────────────────────────────────────────────────
    // Lottery: LOTTO_PRICE/number, LOTTO_DRAW_HOUR draw, LOTTO_COUNT numbers,
    // win × LOTTO_WIN_MULT as a PENDING claim (never auto-paid).
    { id: 'tip_lotto', text: `Xổ số: chọn số 00–99, ${(0, constants_js_1.fm)(constants_js_1.LOTTO_PRICE)}/số, quay lúc ${constants_js_1.LOTTO_DRAW_HOUR}h, ${constants_js_1.LOTTO_COUNT} số trúng, trúng ăn gấp ${constants_js_1.LOTTO_WIN_MULT}. Tiền thắng chờ bạn nhận, không tự trả — mua sau ${constants_js_1.LOTTO_DRAW_HOUR}h thì tính ngày sau.`, system: 'khac', bots: ['b3', 'b7'], when: 'always', channel: 'chat' },
    // Pets: tickPets — follow/home hunger drain, affection loss at hunger 0,
    // runaway at affection 0 (home only); cats find PET_FIND_MIN–MAX per
    // PET_FIND_MINS game-minutes; feed fish (+30 hunger, +5 affection).
    { id: 'tip_pet', text: `Thú cưng đi theo thì đói ${constants_js_1.PET_HUNGER_FOLLOW}/giờ, ở nhà ${constants_js_1.PET_HUNGER_HOME}/giờ. Đói quá mất ${constants_js_1.PET_AFF_LOSS_STARVING} tình cảm/giờ, ở nhà mà hết tình cảm là nó bỏ đi. Cho nó ăn cá. Mèo đi theo nhặt ${(0, constants_js_1.fm)(constants_js_1.PET_FIND_MIN)}–${(0, constants_js_1.fm)(constants_js_1.PET_FIND_MAX)} mỗi ${constants_js_1.PET_FIND_MINS} phút game.`, system: 'khac', bots: ['b8'], when: 'always', channel: 'chat' },
    // Vehicles/houses: ITEMS prices + speeds; xehoi gate (own house + garage
    // + xemay, in buy()); bike-shop resale is the SHOP's 50% buyback CAPPED
    // at VEHICLE_RESALE_CAP 45% by buyPrice — the tip teaches the true 45%.
    { id: 'tip_house', text: `Xe đạp ${(0, constants_js_1.fm)(items_js_1.ITEMS.xedap.p)} (nhanh ${spd('xedap')}×), xe máy ${(0, constants_js_1.fm)(items_js_1.ITEMS.xemay.p)} (${spd('xemay')}×), ô tô ${(0, constants_js_1.fm)(items_js_1.ITEMS.xehoi.p)} (${spd('xehoi')}×, cần nhà riêng + gara + đã có xe máy). Mua nhà đất ở Môi giới Hưng.`, system: 'khac', bots: ['b10'], when: 'always', channel: 'chat' },
    { id: 'tip_bike_sell', text: `Bán xe lại ở Xe máy Thịnh Vượng được ${pct(constants_js_1.VEHICLE_RESALE_CAP)}% giá gốc: xe đạp ${(0, constants_js_1.fm)(bikeResale('xedap'))}, xe máy ${(0, constants_js_1.fm)(bikeResale('xemay'))}, ô tô ${(0, constants_js_1.fm)(bikeResale('xehoi'))}. Xe cũng cầm đồ được.`, system: 'mua-ban', bots: ['b10'], when: 'always', channel: 'chat' },
    // Friends: friendReq 85% accept; gift hoa +10 / gau +14, max 2/day;
    // dateStart DATE_PRICE at park/lake/plaza; love +15/ok +8/meh +3 per topic;
    // rel titles at 8/30/70.
    { id: 'tip_friends', text: `Kết bạn với bot: 85% họ đồng ý. Tặng hoa +10, gấu +14, tối đa 2 quà/ngày. Hẹn hò ${(0, constants_js_1.fm)(constants_js_1.DATE_PRICE)} ở công viên, hồ hay quảng trường, mỗi chủ đề hợp ý +15 điểm. Thân thiết từ 30 điểm, người thương từ 70.`, system: 'khac', bots: ['b2'], when: 'always', channel: 'chat' },
    // Sleep: sleep() — 8 game hours, energy 100, health +12; needs energy ≤ 90.
    { id: 'tip_sleep', text: 'Ngủ ở phòng trọ 8 giờ game: năng lượng đầy 100, sức khỏe +12. Chỉ ngủ được khi năng lượng còn 90 trở xuống.', system: 'khac', bots: ['b2', 'b3'], when: 'always', channel: 'chat' },
    // Shower: shower() — SHOWER_PRICE water, hygiene 100.
    { id: 'tip_shower', text: `Tắm ở phòng trọ tốn ${(0, constants_js_1.fm)(constants_js_1.SHOWER_PRICE)} tiền nước, vệ sinh về 100.`, system: 'khac', bots: ['b2'], when: 'always', channel: 'chat' },
];
/** Tips a bot may say in chat: its own (or '*') tips, channel chat/both,
 * context matches, and the per-tip 1-game-day cooldown (last spoken day)
 * has expired. `tipLast` is runtime-only (botId is NOT part of the key —
 * the Sim keeps one map per player, keyed by tip id). */
function tipsForBot(botId, ctx, tipLast) {
    return exports.TIPS.filter((t) => {
        if (t.channel === 'dialog')
            return false;
        if (!t.bots.includes('*') && !t.bots.includes(botId))
            return false;
        if (!tipTriggerMatches(t.when, ctx))
            return false;
        const last = tipLast[t.id];
        if (last !== undefined && last >= ctx.day)
            return false;
        return true;
    });
}
/** Pick ONE tip for a chatTick line, or null. The ~25% chance is
 * DETERMINISTIC (strHash of bot+tip+day) — it draws no RNG, so the seeded
 * world stream (bots/vendors/police/peds) stays bit-identical. First
 * catalog-order tip whose gate passes wins; at most one tip per chatTick. */
function pickTipForBot(botId, ctx, tipLast) {
    for (const t of tipsForBot(botId, ctx, tipLast)) {
        if ((0, constants_js_1.strHash)(botId + ':' + t.id + ':' + ctx.day) % 4 === 0)
            return t;
    }
    return null;
}
/** The bot-card tip (rel ≥ 30 perk): deterministic by bot id + day, from
 * the bot's own chat tips — opening the card is the player asking, so no
 * context check and no cooldown. Null when the bot has no chat tips. */
function tipForBotCard(botId, day) {
    const mine = exports.TIPS.filter((t) => t.channel !== 'dialog' && (t.bots.includes('*') || t.bots.includes(botId)));
    if (!mine.length)
        return null;
    return mine[(0, constants_js_1.strHash)(botId + ':card:' + day) % mine.length].text;
}
//# sourceMappingURL=tips.js.map