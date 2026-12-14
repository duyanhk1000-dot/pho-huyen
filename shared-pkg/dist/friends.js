"use strict";
// ============================================================================
// @hanoi-virtual/shared — cross-player friends + gifts + real-player DM
// (MP3, plan §4).
//
// Pure, engine-free social logic: the pending-request store (FriendBook),
// the player→player gift flow and the real-player DM route. The room owns
// the FriendBook instance (via SharedWorld) and wires the live presence
// map + sims + notify callbacks into it; this module never touches a
// socket, a schema or the DOM, so the headless harness drives it with two
// Sims and fake peers (packages/shared/test/mp3.test.ts).
//
// Identity is the ACCOUNT id (acc_…), never the name (names can duplicate)
// and never the session id (sessions change on reconnect). The server
// resolves the requester's identity from the auth token, never from a
// client-supplied field.
//
// Friends (plan §4.1 — a port of Sim.friendReq, NOT an overload of it):
//   - The bot path keeps its 85% auto-accept and its botId key; the
//     player path is async: request → pending → accept/decline. NO
//     auto-accept, NO 85% roll — a real player decides.
//   - A request is stored room-side (FriendBook.pending, keyed by the
//     RECIPIENT's account id) until accept/decline/expiry. Expiry is a
//     24 h wall-clock cap from creation (FRIEND_REQ_TTL_MS) — leaving
//     does NOT delete a request (an offline recipient must still get it
//     on their next join); the cap is the only expiry. (Plan §4.1's
//     "session ends + 24 h cap" recommendation, read as: the request
//     survives the session ending, capped at 24 h wall-clock. Recorded
//     in the MP3 fix log.)
//   - Persistence: the recipient's Sim carries S.social.pendingReqs
//     ({from, at}[] — the save-side list). The room syncs it through
//     notify.onPendingChanged after every mutation; the book itself
//     never touches a disk or a save file. On join the room rehydrates
//     the book from the save (loadFromSave) so a request survives a
//     server restart.
//   - On accept, BOTH sims append the other's account id to
//     S.social.friends (the same array the bot path uses — gift's
//     "friends only" gate works unchanged). If the requester is offline
//     when the accept lands, their sim is not loaded, so the room is
//     told through notify.onOfflineFriendAdd and appends to their store
//     save instead.
//   - Blocking (Sim.block, extended by the dispatcher to accept acc_
//     ids) also unfriends; this book refuses new friend requests,
//     gifts and DMs in either direction while a block stands, and
//     cancelBetween() drops pending requests when a block lands.
//
// Gifts (plan §4.2 — a port of Sim.gift, same locked numbers):
//   - Must be friends; itemId hoa or gau ONLY; max 2/day per recipient
//     (the giver's rel g/gd counters); the giver must hold the item.
//     All of that runs inside Sim.giftPlayerGive (the locked rules live
//     next to the bot gift, untouched).
//   - What changes vs the bot path: the item MOVES (takeItem on the
//     giver + addItem on the recipient — Sim.giftPlayerReceive) and the
//     rel gain (+10 hoa / +14 gau, mood +3 for the giver) is applied to
//     BOTH sides' rel[peerAccountId]. Ledger gift_out / gift_in entries
//     are written by the two Sim halves (sys→sys audit entries — see
//     simulation.ts recordGiftLedger for why post() is not used).
//   - The recipient must be ONLINE in the same room (connected
//     presence entry). No offline gift inbox in this phase — an offline
//     recipient is refused with 'Người này đang ngoại tuyến.'
//
// Real-player DM (plan §4.2): the room routes sendChat ch:'dm' with an
// acc_ peerId here instead of the bot chatReply. The line goes to that
// session only ('chat' message, ch 'dm', who = sender's name) — and a
// copy goes to the sender's own session so their chat box shows the
// line, exactly like a global line. Blocked players' DMs are refused
// (same as the bot block rule — but where the bot path silently drops
// the reply, the player path refuses loudly: the smoke asserts the
// refusal). Spam cooldown 1200 ms per sender, 120-char cap — the same
// limits as Sim.sendChat.
//
// Gossip stays bot/world-scoped (no change). Dating/contest stay
// bot-only (plan §4.4 — NOT built here).
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.FriendBook = exports.DM_MAX_LEN = exports.DM_SPAM_MS = exports.FRIEND_REQ_TTL_MS = void 0;
const items_js_1 = require("./items.js");
const constants_js_1 = require("./constants.js");
const simulation_js_1 = require("./simulation.js");
// ── Policy numbers (multiplayer policy, NOT locked game numbers — the
// user can veto them without touching game balance; plan §7 rule 3) ──────
/** Pending friend requests expire this long after creation (wall-clock). */
exports.FRIEND_REQ_TTL_MS = 24 * 3600 * 1000;
/** Real-player DM spam cooldown per sender (same as Sim.sendChat). */
exports.DM_SPAM_MS = 1200;
/** Real-player DM length cap (same as Sim.sendChat). */
exports.DM_MAX_LEN = 120;
// ── FriendBook ────────────────────────────────────────────────────────────
/** Room-owned pending friend requests (plan §4.1). Pure — the room wires
 *  its live presence map + sims + send callbacks in through FriendOpCtx. */
class FriendBook {
    constructor() {
        /** Pending requests by RECIPIENT account id. */
        this.pending = new Map();
        /** Last real-player DM sent per sender session (spam cooldown). */
        this.lastDmMs = new Map();
    }
    /** Pending requests for one account (a copy — callers never mutate
     *  the live list through it). */
    pendingFor(accountId) {
        return [...(this.pending.get(accountId) ?? [])];
    }
    setPending(accountId, list) {
        if (list.length)
            this.pending.set(accountId, list);
        else
            this.pending.delete(accountId);
    }
    /** Rehydrate from the recipient's save-side list (S.social.pendingReqs
     *  — {from, at}[], no names). Called on join so a request survives a
     *  server restart. Expired entries are dropped, duplicates (same
     *  sender) are merged, and the sender's name is resolved through
     *  resolveName (presence history / store save — the room supplies it).
     *  Returns the merged pending list for the account. */
    loadFromSave(accountId, saved, resolveName, now) {
        const cur = this.pending.get(accountId) ?? [];
        const seen = new Set(cur.map((r) => r.from));
        for (const s of saved) {
            if (!s || typeof s.from !== 'string' || typeof s.at !== 'number')
                continue;
            if (now - s.at > exports.FRIEND_REQ_TTL_MS)
                continue;
            if (seen.has(s.from))
                continue;
            seen.add(s.from);
            cur.push({
                id: (0, constants_js_1.uid)('fr'),
                from: s.from,
                fromName: resolveName(s.from),
                to: accountId,
                createdAt: s.at,
            });
        }
        this.setPending(accountId, cur);
        return this.pendingFor(accountId);
    }
    findReq(accountId, reqId) {
        return (this.pending.get(accountId) ?? []).find((r) => r.id === reqId);
    }
    removeReq(accountId, reqId) {
        const list = this.pending.get(accountId) ?? [];
        const next = list.filter((r) => r.id !== reqId);
        if (next.length === list.length)
            return false;
        this.setPending(accountId, next);
        return true;
    }
    // ── Request ────────────────────────────────────────────────────────────
    request(ctx, fromSessionId, toAccountId) {
        const from = ctx.peers.get(fromSessionId);
        if (!from)
            return (0, simulation_js_1.no)('Bạn chưa vào phòng.');
        if (toAccountId === from.accountId)
            return (0, simulation_js_1.no)('Không thể kết bạn với chính mình.');
        const fromSim = ctx.sims.get(fromSessionId);
        if (!fromSim)
            return (0, simulation_js_1.no)('Không tìm thấy nhân vật của bạn.');
        if (fromSim.isBlocked(toAccountId))
            return (0, simulation_js_1.no)('Bạn đã chặn người này.');
        if (fromSim.getState()?.social.friends.includes(toAccountId)) {
            return (0, simulation_js_1.no)('Đã là bạn bè.');
        }
        const toSessionId = ctx.sessionsByAccount.get(toAccountId);
        const toSim = toSessionId ? ctx.sims.get(toSessionId) : undefined;
        if (toSim && toSim.isBlocked(from.accountId))
            return (0, simulation_js_1.no)('Người này đã chặn bạn.');
        const dup = (this.pending.get(toAccountId) ?? []).find((r) => r.from === from.accountId);
        if (dup)
            return (0, simulation_js_1.no)('Đã gửi lời mời rồi, đang chờ trả lời.');
        const req = {
            id: (0, constants_js_1.uid)('fr'),
            from: from.accountId,
            fromName: from.name,
            to: toAccountId,
            createdAt: ctx.now,
        };
        this.setPending(toAccountId, [...(this.pending.get(toAccountId) ?? []), req]);
        if (toSessionId) {
            ctx.notify.sendFriendReq(toSessionId, req);
            ctx.notify.sendNote(toSessionId, from.name + ' muốn kết bạn với bạn!', 'good');
        }
        // Persist into the recipient's save whether they are online or not
        // (the room syncs to the live sim or the store file).
        ctx.notify.onPendingChanged?.(toAccountId);
        return (0, simulation_js_1.ok)('Đã gửi lời mời kết bạn.', { reqId: req.id });
    }
    // ── Accept / decline ───────────────────────────────────────────────────
    accept(ctx, callerSessionId, reqId) {
        const caller = ctx.peers.get(callerSessionId);
        if (!caller)
            return (0, simulation_js_1.no)('Bạn chưa vào phòng.');
        const req = this.findReq(caller.accountId, reqId);
        if (!req)
            return (0, simulation_js_1.no)('Lời mời này đã hết hạn hoặc không còn nữa.');
        this.removeReq(caller.accountId, reqId);
        ctx.notify.onPendingChanged?.(caller.accountId);
        const callerSim = ctx.sims.get(callerSessionId);
        if (callerSim) {
            const st = callerSim.getState();
            if (st && !st.social.friends.includes(req.from))
                st.social.friends.push(req.from);
        }
        const fromSessionId = ctx.sessionsByAccount.get(req.from);
        const fromSim = fromSessionId ? ctx.sims.get(fromSessionId) : undefined;
        if (fromSim) {
            const st = fromSim.getState();
            if (st && !st.social.friends.includes(caller.accountId)) {
                st.social.friends.push(caller.accountId);
            }
        }
        else {
            // Requester offline: their sim is not loaded — the room appends
            // to their store save so the friendship survives their next join.
            ctx.notify.onOfflineFriendAdd?.(req.from, caller.accountId);
        }
        if (fromSessionId) {
            ctx.notify.sendNote(fromSessionId, caller.name + ' đã chấp nhận lời mời kết bạn!', 'good');
        }
        return (0, simulation_js_1.ok)('Đã kết bạn với ' + req.fromName + '!');
    }
    decline(ctx, callerSessionId, reqId) {
        const caller = ctx.peers.get(callerSessionId);
        if (!caller)
            return (0, simulation_js_1.no)('Bạn chưa vào phòng.');
        const req = this.findReq(caller.accountId, reqId);
        if (!req)
            return (0, simulation_js_1.no)('Lời mời này đã hết hạn hoặc không còn nữa.');
        this.removeReq(caller.accountId, reqId);
        ctx.notify.onPendingChanged?.(caller.accountId);
        const fromSessionId = ctx.sessionsByAccount.get(req.from);
        if (fromSessionId) {
            ctx.notify.sendNote(fromSessionId, caller.name + ' đã từ chối lời mời kết bạn.', 'warn');
        }
        return (0, simulation_js_1.ok)('Đã từ chối lời mời kết bạn.');
    }
    /** Drop requests older than FRIEND_REQ_TTL_MS (called from the room's
     *  1 s tick). Returns the affected recipient account ids (the room
     *  persists each one — onPendingChanged already fired per account). */
    expire(ctx) {
        const affected = [];
        for (const [to, list] of Array.from(this.pending.entries())) {
            const next = list.filter((r) => ctx.now - r.createdAt <= exports.FRIEND_REQ_TTL_MS);
            if (next.length !== list.length) {
                this.setPending(to, next);
                affected.push(to);
                ctx.notify.onPendingChanged?.(to);
            }
        }
        return affected;
    }
    /** Drop every pending request between two accounts, in either
     *  direction (called when one blocks the other — a blocked player
     *  must not keep a live request into the blocker's inbox). */
    cancelBetween(accountA, accountB, ctx) {
        for (const [to, list] of Array.from(this.pending.entries())) {
            if (to !== accountA && to !== accountB)
                continue;
            const other = to === accountA ? accountB : accountA;
            const next = list.filter((r) => r.from !== other);
            if (next.length !== list.length) {
                this.setPending(to, next);
                ctx.notify.onPendingChanged?.(to);
            }
        }
    }
    // ── Gift (plan §4.2) ──────────────────────────────────────────────────
    gift(ctx, fromSessionId, toAccountId, itemId) {
        const from = ctx.peers.get(fromSessionId);
        if (!from)
            return (0, simulation_js_1.no)('Bạn chưa vào phòng.');
        const giverSim = ctx.sims.get(fromSessionId);
        if (!giverSim)
            return (0, simulation_js_1.no)('Không tìm thấy nhân vật của bạn.');
        if (toAccountId === from.accountId)
            return (0, simulation_js_1.no)('Không thể tặng quà cho chính mình.');
        const toSessionId = ctx.sessionsByAccount.get(toAccountId);
        if (!toSessionId)
            return (0, simulation_js_1.no)('Người này đang ngoại tuyến.');
        const toSim = ctx.sims.get(toSessionId);
        if (!toSim)
            return (0, simulation_js_1.no)('Người này đang ngoại tuyến.');
        const toPeer = ctx.peers.get(toSessionId);
        if (!toPeer)
            return (0, simulation_js_1.no)('Người này đang ngoại tuyến.');
        if (toSim.isBlocked(from.accountId))
            return (0, simulation_js_1.no)('Người này đã chặn bạn.');
        // The locked gift rules (friends only, hoa/gau only, 2/day cap,
        // holdings, +10/+14, mood +3, ledger gift_out) run in the Sim —
        // the giver half refuses here with the same messages as the bot
        // gift, so a tampered client cannot bypass the cap or the item
        // gate. The receiver half cannot fail (addItem never refuses).
        const gave = giverSim.giftPlayerGive(toAccountId, itemId);
        if (!gave.ok)
            return gave;
        // Result<T> spreads the extra fields onto the result itself
        // (ok(msg, {gain}) → {ok, msg, gain}) — no .data wrapper.
        const gain = gave.gain ?? 0;
        toSim.giftPlayerReceive(from.accountId, itemId, gain);
        const itemName = items_js_1.ITEMS[itemId] ? items_js_1.ITEMS[itemId].n : itemId;
        ctx.notify.sendNote(fromSessionId, 'Bạn đã tặng ' + itemName + ' cho ' + toPeer.name + ' (+' + gain + ' thân thiết)', 'good');
        ctx.notify.sendNote(toSessionId, from.name + ' đã tặng bạn ' + itemName + '!', 'good');
        return (0, simulation_js_1.ok)('Đã tặng ' + itemName + ' cho ' + toPeer.name + ' (+' + gain + ' thân thiết).', { gain });
    }
    // ── Real-player DM (plan §4.2) ────────────────────────────────────────
    sendDm(ctx, fromSessionId, toAccountId, text) {
        if (typeof text !== 'string' || !text.trim() || text.length > exports.DM_MAX_LEN) {
            return (0, simulation_js_1.no)('Tin nhắn không hợp lệ.');
        }
        const last = this.lastDmMs.get(fromSessionId) ?? 0;
        if (ctx.now - last < exports.DM_SPAM_MS)
            return (0, simulation_js_1.no)('Đừng spam tin nhắn.');
        const from = ctx.peers.get(fromSessionId);
        if (!from)
            return (0, simulation_js_1.no)('Bạn chưa vào phòng.');
        const fromSim = ctx.sims.get(fromSessionId);
        if (!fromSim)
            return (0, simulation_js_1.no)('Không tìm thấy nhân vật của bạn.');
        if (toAccountId === from.accountId)
            return (0, simulation_js_1.no)('Không thể nhắn cho chính mình.');
        const toSessionId = ctx.sessionsByAccount.get(toAccountId);
        if (!toSessionId)
            return (0, simulation_js_1.no)('Người này đang ngoại tuyến.');
        const toSim = ctx.sims.get(toSessionId);
        if (!toSim)
            return (0, simulation_js_1.no)('Người này đang ngoại tuyến.');
        const toPeer = ctx.peers.get(toSessionId);
        if (!toPeer)
            return (0, simulation_js_1.no)('Người này đang ngoại tuyến.');
        if (fromSim.isBlocked(toAccountId))
            return (0, simulation_js_1.no)('Bạn đã chặn người này.');
        if (toSim.isBlocked(from.accountId))
            return (0, simulation_js_1.no)('Người này đã chặn bạn.');
        this.lastDmMs.set(fromSessionId, ctx.now);
        // The line goes to the recipient AND to the sender's own session
        // (so the sender's chat box shows it, exactly like a global line).
        const line = { ch: 'dm', who: from.name, txt: text };
        ctx.notify.sendDm(toSessionId, line);
        ctx.notify.sendDm(fromSessionId, line);
        return (0, simulation_js_1.ok)('Đã gửi cho ' + toPeer.name + '.');
    }
}
exports.FriendBook = FriendBook;
//# sourceMappingURL=friends.js.map