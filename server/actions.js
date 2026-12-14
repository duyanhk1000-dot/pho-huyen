"use strict";
// ============================================================================
// @hanoi-virtual/server — action/query dispatcher (P6, worker A).
//
// The room routes every client 'action' / 'query' message through here.
// The dispatcher is DRIVEN by the protocol tables (ACTION_DEFS / QUERY_DEFS
// + cleanArgs in shared/src/protocol.ts) — there is no hand-written switch
// over action names, so a name that drifts in one place fails loudly.
//
//   dispatchAction(sim, name, payload, hooks, ctx)
//     - Unknown name, or a table entry whose Sim method does not exist:
//       { ok:false, msg:'not wired yet' } — that refusal is used ONLY for
//       unwired names, never for validation / rule failures.
//     - cleanArgs validates the payload (fixed args, e.g. sellNPC pct 0.7,
//       are appended server-side, never read from the client).
//     - Sim Result {ok,msg,...} passes through (extra fields → data).
//     - Non-Result returns (chatReply's string; lottoStatus's plain
//       status object; questState/lots/contest objects) wrap as
//       { ok:true, msg:'', data:<value> }.
//     - sendChat special case: when the Result carries delayMs and ch is
//       'dm', the DM reply is scheduled via hooks.scheduleChatReply — the
//       room calls sim.chatReply(peerId) after the delay and delivers it to
//       the CALLER ONLY as a 'chat' message. Ambient chatTick lines already
//       broadcast via onChat and are never double-sent here.
//     - P8: `ctx` carries the caller's account id + mod flag. Mod-only
//       actions (MOD_ONLY_ACTIONS) are gated on ctx.isMod. tradeCommit and
//       reportPlayer resolve their bot server-side (resolveTradeBot /
//       resolveReportBot in shared/protocol.ts) — a client-supplied bot
//       object (name or inventory) is never trusted.
//   dispatchQuery(sim, name, payload, extra)
//     - QUERY_DEFS handlers map to Sim methods (questState, marketList,
//       lots, contest, swaps, econSummary, ordersSnapshot, farmSnapshot,
//       rosterSnapshot, scoreDesign, designGrid, ugcQuote) — EXCEPT shopList,
//       which the server builds from shared SHOPS + sim prices (below), and
//       telemetry (P8), which the server builds from the room's
//       EconomyTelemetry snapshot (extra.telemetry) and gates on
//       extra.isMod.
//       Returns plain data; unknown name / bad args → { ok:false, msg }.
// MP4 (anti-cheat hardening):
//   - fight: the dispatcher ROLLS the outcome server-side
//     (rollFightWin, shared/protocol.ts) — the client's `win` is no
//     longer even declared in ACTION_DEFS, so a tampered payload cannot
//     smuggle an outcome in. The reply carries { win, rolled: true }
//     in `data`.
//     stealVehicle is the B9 exception: the lockpick minigame's boolean
//     IS the outcome again (HTML MG.lockpick L4126; B1-shift reasoning
//     — the client plays, the server validates via the Sim's gates).
//     The dispatcher passes `success` (+ optional `mopedId`) through
//     cleanArgs to Sim.stealVehicle; no roll, no `rolled` flag.
//   - finishShift: validateShiftRes refuses malformed results; the Sim
//     clamps over-max counters + fires onAnomaly (telemetry).
//   - exerciseFinish / entertain: the Sim clamps out-of-range scores to
//     [0,1] + fires onAnomaly; entertain refuses unknown kinds.
//   - The fight cooldown is recorded on genuine rolls (win OR lose),
//     not only on ok:true — the room reads data.rolled for that.
//
// No handler in this file moves money except through the Sim (ledger +
// idempotency live there). No client-supplied amounts are ever trusted:
// every price/fee/pay is computed by the Sim.
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.seatInHall = seatInHall;
exports.dispatchAction = dispatchAction;
exports.dispatchQuery = dispatchQuery;
exports.botName = botName;
const shared_1 = require("@hanoi-virtual/shared");
function simMethod(sim, method) {
    const fn = sim[method];
    return typeof fn === 'function' ? fn : null;
}
/** Wrap a Sim return value into the wire reply shape. */
function wrapResult(v) {
    if (v !== null && typeof v === 'object' && 'ok' in v && typeof v.ok === 'boolean') {
        const { ok, msg, ...rest } = v;
        const out = { ok, msg };
        if (Object.keys(rest).length)
            out.data = rest;
        return out;
    }
    return { ok: true, msg: '', data: v };
}
/** Seat the caller's sim on a free hall cushion (shared/world HALL).
 *  Exported so the room's join re-seat can reuse it (a save that reloads
 *  into the hall must not share a cushion with a player already seated).
 *  Returns the cushion index, or -1 when the hall is full. The caller
 *  must already be standing at the temple (Z25, city scene) — or, for
 *  the re-seat path, already in the hall. */
function seatInHall(sim, sims, sessionId) {
    const taken = new Set();
    for (const [sid, other] of sims) {
        if (sid === sessionId)
            continue;
        const p = other.getPos();
        if (p.scene !== 'hall')
            continue;
        const seat = (0, shared_1.hallCushionAt)(p.x, p.y);
        if (seat >= 0)
            taken.add(seat);
    }
    const seat = (0, shared_1.findFreeCushion)(taken);
    if (seat < 0)
        return -1;
    const pos = (0, shared_1.hallCushionScenePos)(seat);
    sim.setPos(pos.x, pos.y, 'hall');
    return seat;
}
function dispatchAction(sim, name, payload, hooks, ctx = {}) {
    const def = shared_1.ACTION_DEFS[name];
    if (!def)
        return { ok: false, msg: 'not wired yet' };
    // P8: mod gate — modReport/modUgc resolve reports and approve UGC
    // designs; in P1–P7 any client could call them.
    if (shared_1.MOD_ONLY_ACTIONS.has(name) && !ctx.isMod) {
        return { ok: false, msg: 'Chỉ điều hành viên mới dùng được.' };
    }
    // Deep night (00:00–02:00, user order 2026-12-04 19:29): only shops /
    // goods markets stay open — the server-side mirror of the client's
    // venueActOpen gate (the client hides the buttons; this refuses a
    // bypassing client). The Sim's hour is the authority, never the
    // client's clock. See DEEP_NIGHT_CLOSED_ACTIONS in shared/protocol.ts
    // for what stays open (shops, sleep, jail/bail, in-flight orders).
    if ((0, shared_1.isDeepNightClosedAction)(name, sim.hour())) {
        return { ok: false, msg: '🌙 Đã khuya (0h–2h) — chỉ cửa hàng còn mở, các dịch vụ khác đã đóng cửa.' };
    }
    // P8: tradeCommit — resolve the bot server-side. The client sends only
    // the bot id; the inventory comes from Sim.tradeInv (deterministic daily
    // generation, see world.tradeInvFor). Any client-supplied bot.inv is
    // discarded, and both trade sides are shape-checked before they reach
    // the Sim (unknown item ids used to throw inside botValue).
    if (name === 'tradeCommit') {
        const resolved = (0, shared_1.resolveTradeBot)(sim, payload.bot);
        if (!resolved.ok)
            return { ok: false, msg: resolved.msg };
        const mineOk = (0, shared_1.checkTradeSide)(payload.mine);
        if (!mineOk.ok)
            return { ok: false, msg: mineOk.msg };
        const theirsOk = (0, shared_1.checkTradeSide)(payload.theirs);
        if (!theirsOk.ok)
            return { ok: false, msg: theirsOk.msg };
        payload = { ...payload, bot: resolved.bot };
    }
    // P8: reportPlayer — the reported bot's name comes from the server
    // roster (resolveReportBot), never from the client (spoofable).
    if (name === 'reportPlayer') {
        const resolved = (0, shared_1.resolveReportBot)(payload.bot);
        if (!resolved.ok)
            return { ok: false, msg: resolved.msg };
        payload = { ...payload, bot: resolved.bot };
    }
    // MP2: P2P trade actions — no Sim method; routed to the room's
    // SharedWorld trade store (ctx.trade). cleanArgs still validates the
    // payload first (string ids, any-typed side — checkTradeSide runs
    // inside the TradeBook). A missing room context means the room is not
    // trade-ready; the action is refused, never executed.
    if (shared_1.TRADE_ACTIONS.has(name)) {
        const t = ctx.trade;
        if (!t)
            return { ok: false, msg: 'Giao dịch chưa sẵn sàng.' };
        const cleaned = (0, shared_1.cleanArgs)(def, payload);
        if (!cleaned.ok)
            return { ok: false, msg: cleaned.msg };
        const [a0, a1] = cleaned.args;
        switch (name) {
            case 'tradeReq':
                return wrapResult(t.shared.requestTrade(t.sessionId, a0, t.sims, t.notify));
            case 'tradeAccept':
                return wrapResult(t.shared.acceptTrade(t.sessionId, a0, t.sims, t.notify));
            case 'tradeDecline':
                return wrapResult(t.shared.declineTrade(t.sessionId, a0, t.sims, t.notify));
            case 'tradeOffer':
                return wrapResult(t.shared.offerTrade(t.sessionId, a0, a1, t.sims, t.notify));
            case 'tradeConfirm':
                return wrapResult(t.shared.confirmTrade(t.sessionId, a0, t.sims, t.notify));
            case 'tradeCancel':
                return wrapResult(t.shared.cancelTrade(t.sessionId, a0, t.sims, t.notify));
            default:
                return { ok: false, msg: 'not wired yet' };
        }
    }
    // MP3: cross-player friend/gift actions — no Sim method; routed to the
    // room's SharedWorld friend store (ctx.social). cleanArgs still
    // validates the payload first. A missing room context means the room
    // is not friend-ready; the action is refused, never executed.
    if (shared_1.FRIEND_ACTIONS.has(name)) {
        const s = ctx.social;
        if (!s)
            return { ok: false, msg: 'Kết bạn chưa sẵn sàng.' };
        const cleaned = (0, shared_1.cleanArgs)(def, payload);
        if (!cleaned.ok)
            return { ok: false, msg: cleaned.msg };
        const [a0, a1] = cleaned.args;
        switch (name) {
            case 'friendReqPlayer':
                return wrapResult(s.shared.requestFriend(s.sessionId, a0, s.sims, s.notify));
            case 'friendAccept':
                return wrapResult(s.shared.acceptFriend(s.sessionId, a0, s.sims, s.notify));
            case 'friendDecline':
                return wrapResult(s.shared.declineFriend(s.sessionId, a0, s.sims, s.notify));
            case 'giftPlayer':
                return wrapResult(s.shared.giftPlayer(s.sessionId, a0, a1, s.sims, s.notify));
            default:
                return { ok: false, msg: 'not wired yet' };
        }
    }
    // Temple (2026-12-06): enterHall — room-level, like the trade/friend
    // actions above. Gates: the caller must stand at the temple (Z25, city
    // scene); the seat comes from the live sims (seatInHall), so a 17th
    // player is refused with 'hết chỗ' instead of sharing a cushion.
    // The Sim cannot do this: it cannot see the other players' seats.
    if (name === 'enterHall') {
        const h = ctx.hall;
        if (!h)
            return { ok: false, msg: 'Chùa chưa sẵn sàng.' };
        const cleaned = (0, shared_1.cleanArgs)(def, payload);
        if (!cleaned.ok)
            return { ok: false, msg: cleaned.msg };
        const p = sim.getPos();
        if (p.scene === 'hall')
            return { ok: false, msg: 'Bạn đã ở trong chánh điện.' };
        if (p.scene !== 'city' || sim.myZone() !== 'Z25') {
            return { ok: false, msg: 'Bạn phải đứng ở chùa mới vào chánh điện được.' };
        }
        const seat = seatInHall(sim, h.sims, h.sessionId);
        if (seat < 0)
            return { ok: false, msg: 'Chánh điện đã hết chỗ, đợi một lát nhé.' };
        return { ok: true, msg: 'Vào chánh điện, ngồi lên bồ đoàn.' };
    }
    // Temple sit/stand (2026-12-06): sitCushion — room-level, like
    // enterHall. The caller taps a cushion (index i) and the server
    // seats them on it: the caller must already be in the hall (the
    // hall is one small room, so "in the hall" IS "near the cushion"),
    // the index must be a real cushion (0..15), and no other live
    // player may already be on it (one player per cushion, 16 max).
    // Sitting moves the caller onto the cushion (setPos, bypassing the
    // walkable check — cushions block walking, like furniture); the
    // seat frees as soon as they leave it (occupancy is position-based,
    // via hallCushionAt). A stale nav target is cleared so the player
    // does not walk off the moment they sit.
    if (name === 'sitCushion') {
        const h = ctx.hall;
        if (!h)
            return { ok: false, msg: 'Chùa chưa sẵn sàng.' };
        const cleaned = (0, shared_1.cleanArgs)(def, payload);
        if (!cleaned.ok)
            return { ok: false, msg: cleaned.msg };
        const [i] = cleaned.args;
        if (!Number.isInteger(i) || i < 0 || i >= shared_1.HALL_SEATS) {
            return { ok: false, msg: 'Không có bồ đoàn này.' };
        }
        const p = sim.getPos();
        if (p.scene !== 'hall')
            return { ok: false, msg: 'Bạn phải ở trong chánh điện để ngồi lên bồ đoàn.' };
        if ((0, shared_1.hallCushionAt)(p.x, p.y) === i)
            return { ok: false, msg: 'Bạn đã ngồi ở bồ đoàn này rồi.' };
        for (const [sid, other] of h.sims) {
            if (sid === h.sessionId)
                continue;
            const op = other.getPos();
            if (op.scene !== 'hall')
                continue;
            if ((0, shared_1.hallCushionAt)(op.x, op.y) === i) {
                return { ok: false, msg: 'Bồ đoàn này đã có người ngồi.' };
            }
        }
        const pos = (0, shared_1.hallCushionScenePos)(i);
        sim.setPos(pos.x, pos.y, 'hall');
        // The seated lock in movePlayer clears any stale nav target on
        // the next tick and then holds the player there until they stand.
        return { ok: true, msg: 'Bạn ngồi xuống bồ đoàn.' };
    }
    // MP3: real-player DM — sendChat ch:'dm' whose peerId is an account id
    // (acc_…) is routed to the room's friend store instead of the Sim
    // (the Sim only knows bot ids). The room delivers the line to that
    // session only (+ a copy to the sender, so their chat box shows it).
    // Bot peerIds keep the existing Sim flow unchanged below.
    if (name === 'sendChat' &&
        payload.ch === 'dm' &&
        typeof payload.peerId === 'string' &&
        payload.peerId.startsWith('acc_')) {
        const s = ctx.social;
        if (!s)
            return { ok: false, msg: 'Nhắn tin chưa sẵn sàng.' };
        const cleaned = (0, shared_1.cleanArgs)(def, payload);
        if (!cleaned.ok)
            return { ok: false, msg: cleaned.msg };
        const [, text, peerId] = cleaned.args;
        return wrapResult(s.shared.sendPlayerDm(s.sessionId, peerId, text, s.sims, s.notify));
    }
    // MP3: block/unblock of a REAL player (acc_… id). The Sim's block/
    // unblock take any id string and already unfriend on block — the
    // dispatcher adds the one thing the Sim cannot do: refuse an id that
    // belongs to no account (a made-up acc_ id). Bot ids pass through
    // unchanged; an unknown non-acc_ id is refused too (previously the
    // Sim would happily block a nonsense id). After a successful player
    // block, pending friend requests between the two are dropped.
    let playerBlockId = null;
    if ((name === 'block' || name === 'unblock') &&
        typeof payload.botId === 'string') {
        const id = payload.botId;
        if (id.startsWith('acc_')) {
            const s = ctx.social;
            if (!s)
                return { ok: false, msg: 'Chặn chưa sẵn sàng.' };
            if (!s.resolveAccount(id))
                return { ok: false, msg: 'Không có người chơi này.' };
            playerBlockId = id;
        }
        else if (!shared_1.BOTS.some((b) => b.id === id)) {
            return { ok: false, msg: 'Không có người chơi này.' };
        }
    }
    // MP4: server-rolled crime outcomes. The client sends only
    // `fight { botName }` — any `win` in the payload is IGNORED
    // (cleanArgs reads declared args only, and that arg no longer
    // exists in ACTION_DEFS). The server rolls with its own RNG and
    // calls the Sim with the rolled outcome; the reply carries the
    // outcome in `data` ({ win, rolled: true }) so the client can play
    // the matching animation and the room can tell a genuine loss
    // (ok:false + rolled) from a refusal (ok:false, no data) for the
    // fight cooldown + telemetry.
    //   - fight: the safe-zone refusal is checked FIRST (Sim.canCrimeHere)
    //     so a refused fight consumes no roll and counts as neither a
    //     win nor a loss in telemetry.
    //   - stealVehicle is NOT rolled (B9): the lockpick minigame's
    //     boolean is the outcome; the generic path below passes it to
    //     Sim.stealVehicle, whose own gates (kheotay ≥5, safe zone,
    //     5-min crime cooldown) are the server validation.
    if (name === 'fight') {
        const cleaned = (0, shared_1.cleanArgs)(def, payload);
        if (!cleaned.ok)
            return { ok: false, msg: cleaned.msg };
        if (!sim.canCrimeHere())
            return { ok: false, msg: 'Khu vực an toàn — cấm đánh nhau.' };
        const win = (0, shared_1.rollFightWin)();
        const v = sim.fight(cleaned.args[0], win);
        const reply = wrapResult(v);
        reply.data = { ...reply.data, win, rolled: true };
        ctx.onServerRoll?.('fight', win);
        return reply;
    }
    // MP4: finishShift result shape — a malformed `res` (non-object,
    // unknown keys, negative / non-finite numbers) is refused here and
    // counted as an anomaly. A well-shaped but over-max counter passes
    // through: the Sim clamps it to the session max and fires its own
    // anomaly. Either way no pay above the session max is possible.
    if (name === 'finishShift') {
        const checked = (0, shared_1.validateShiftRes)(payload.res);
        if (!checked.ok) {
            ctx.onAnomaly?.('finishShift');
            return { ok: false, msg: checked.msg };
        }
        payload = { ...payload, res: checked.res };
    }
    const fn = simMethod(sim, def.method);
    if (!fn)
        return { ok: false, msg: 'not wired yet' };
    const cleaned = (0, shared_1.cleanArgs)(def, payload);
    if (!cleaned.ok)
        return { ok: false, msg: cleaned.msg };
    let v;
    try {
        v = fn.apply(sim, cleaned.args);
    }
    catch (e) {
        console.error(`[actions] ${name} threw:`, e);
        return { ok: false, msg: 'Lỗi khi thực hiện hành động.' };
    }
    const reply = wrapResult(v);
    // MP3: a player block drops pending friend requests in both
    // directions (the blocked player must not keep a live request into
    // the blocker's inbox). Only on success — a refused block changes
    // nothing.
    if (name === 'block' && reply.ok && playerBlockId && ctx.accountId && ctx.social) {
        ctx.social.shared.cancelFriendReqsWith(ctx.accountId, playerBlockId, ctx.social.sims, ctx.social.notify);
    }
    // sendChat special case (P5): an unblocked DM returns delayMs; the reply
    // is scheduled and delivered to the CALLER ONLY (ambient chatTick lines
    // already broadcast via onChat — do not double-send). A blocked DM returns
    // ok() with NO delayMs and gets no reply, exactly like the HTML.
    if (name === 'sendChat' && reply.ok && payload.ch === 'dm' && typeof payload.peerId === 'string') {
        const data = reply.data;
        const delayMs = data && typeof data.delayMs === 'number' ? data.delayMs : undefined;
        if (delayMs !== undefined)
            hooks.scheduleChatReply(payload.peerId, delayMs);
    }
    return reply;
}
// ── shopList (server-built — the one QUERY_DEFS exception) ──────────────────
// The HTML shop modal lists the shop's items at the LIVE buy price
// (SRV.price, L778: demand-adjusted ref, drink +5% on sunny days, ×5 for
// the SHOPMUL5 furniture set, MAX of catch-buff / fame buy discount).
// `price` is that buy price — it is what sim.buy() charges, so the list
// and the charge can never disagree. `sellPrice` is what the shop pays on
// buyback (sim.buyPrice at the shop's buyback rate, default BUYER_PCT 0.7):
// the only sensible use of buyPrice in a shop context. Shops have no stock
// in the HTML (infinite supply), so no stock field is emitted.
// NOTE (flagged for the coordinator): the P6 brief says "built from SHOPS +
// sim.buyPrice". If the intended `price` was buyPrice(id, buyback) instead
// of price(id), that is a one-line flip here — but it would display a
// sell-back price as a buy price, so price() is used unless told otherwise.
function buildShopList(sim, shopId) {
    const sh = shared_1.SHOPS[shopId];
    if (!sh)
        return { ok: false, msg: 'Không có cửa hàng này.' };
    // ── Part B fix B8 (G-3.1): the clothes shop (HTML UI.shop L3520-3523).
    // SHOPS.clothes has no `items` — the catalogue is CLOTHES with p > 0,
    // in three slot sections. Prices are the locked CLOTHES.p (buyCloth
    // charges exactly c.p, no demand/fame discount — HTML SRV.buyCloth
    // L844 spends c.p verbatim), `owned` comes from the caller's wardrobe
    // and `fame` is the caller's fame for the gate line; the server still
    // enforces the gate + already-owned inside buyCloth, so a stale row
    // can never buy a gated item.
    if (sh.clothes) {
        const snap = sim.roomSnapshot();
        const fame = sim.getState()?.fame || 0;
        return {
            shopId,
            name: sh.name,
            clothes: true,
            fame,
            look: snap.look,
            // Chibi panel fix (2026-12-08): the shop rows draw the try-on
            // preview from the appearance, not the look (same reason as the
            // wardrobe panel — the look cannot carry creation-screen hair).
            appearance: snap.appearance,
            items: Object.keys(shared_1.CLOTHES)
                .filter((id) => shared_1.CLOTHES[id].p > 0)
                .map((id) => ({
                id,
                name: shared_1.CLOTHES[id].n,
                price: shared_1.CLOTHES[id].p,
                slot: shared_1.CLOTHES[id].slot,
                fame: shared_1.CLOTHES[id].fame || 0,
                owned: snap.wardrobe.includes(id),
            })),
        };
    }
    const buyback = typeof sh.buyback === 'number' ? sh.buyback : 0.7;
    return {
        shopId,
        name: sh.name,
        items: (sh.items || []).map((id) => ({
            id,
            name: shared_1.ITEMS[id] ? shared_1.ITEMS[id].n : id,
            price: sim.price(id),
            sellPrice: sim.buyPrice(id, buyback),
        })),
    };
}
function dispatchQuery(sim, name, payload, extra = {}) {
    const def = shared_1.QUERY_DEFS[name];
    if (!def)
        return { ok: false, msg: 'not wired yet' };
    if (def.handler === 'shopList') {
        const cleaned = (0, shared_1.cleanArgs)(def, payload);
        if (!cleaned.ok)
            return { ok: false, msg: cleaned.msg };
        return buildShopList(sim, cleaned.args[0]);
    }
    // P8: telemetry — server-built from the room's EconomyTelemetry, mod-only.
    if (def.handler === 'telemetry') {
        if (!extra.isMod)
            return { ok: false, msg: 'Chỉ điều hành viên mới xem được.' };
        return extra.telemetry ? extra.telemetry() : { ok: false, msg: 'Telemetry chưa sẵn sàng.' };
    }
    // Part B fix B11 (G-3.4): modState — the admin dashboard data, mod-only
    // like telemetry (same refusal so the client shows one clean message).
    if (def.handler === 'modStateSnapshot') {
        if (!extra.isMod)
            return { ok: false, msg: 'Chỉ điều hành viên mới xem được.' };
    }
    // MP3: friendsList — server-built from the caller's Sim + the room's
    // presence map (names + online state live in the room, not the Sim).
    if (def.handler === 'friendsList') {
        return extra.friendsList ? extra.friendsList() : { ok: false, msg: 'Danh sách bạn bè chưa sẵn sàng.' };
    }
    // Temple (2026-12-06): meritBoard — server-built from the save store
    // (top donors by merit), like friendsList above.
    if (def.handler === 'meritBoard') {
        return extra.meritBoard ? extra.meritBoard() : { ok: false, msg: 'Bảng công đức chưa sẵn sàng.' };
    }
    const fn = simMethod(sim, def.handler);
    if (!fn)
        return { ok: false, msg: 'not wired yet' };
    const cleaned = (0, shared_1.cleanArgs)(def, payload);
    if (!cleaned.ok)
        return { ok: false, msg: cleaned.msg };
    try {
        return fn.apply(sim, cleaned.args);
    }
    catch (e) {
        console.error(`[actions] query ${name} threw:`, e);
        return { ok: false, msg: 'Lỗi khi đọc dữ liệu.' };
    }
}
/** Bot display name for a DM peer (the room needs it when delivering a
 * scheduled chatReply to the caller). */
function botName(peerId) {
    const b = shared_1.BOTS.find((x) => x.id === peerId);
    return b ? b.name : null;
}
//# sourceMappingURL=actions.js.map