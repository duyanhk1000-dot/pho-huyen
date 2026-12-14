"use strict";
// ============================================================================
// @hanoi-virtual/shared — P2P trade core (MP2, plan §3).
//
// Pure, engine-free trade logic: the session machine (TradeBook), the
// atomic two-sim commit (commitP2PTrade) and the offer validation. The
// room owns the TradeBook instance (via SharedWorld.trades) and wires the
// live presence map + sims + notify callbacks into it; this module never
// touches a socket, a schema or the DOM, so the headless harness drives
// it with two Sims and fake peers (packages/shared/test/mp2.test.ts).
//
// Session states: requested → offered → confirmed → committed
//                                        ↘ cancelled | expired | failed
//   requested: A asked, B has not answered yet.
//   offered:   B accepted; both sides set offers (tradeOffer).
//   confirmed: both sides confirmed — set transiently, the commit runs
//              synchronously right after, so a session is never left
//              sitting in 'confirmed'.
//   committed / cancelled / expired / failed: terminal; the room drops
//              the session from its map after broadcasting the result.
//
// Rules (plan §3.1, locked numbers in §8):
//   - TRADE_RANGE = 4 tiles: trade is face-to-face. Enforced on request
//     AND re-checked on accept/offer/confirm (a player who walked away
//     cancels the session on the next action).
//   - TRADE_TIMEOUT_SEC = 60: no activity for 60 s → expired.
//   - Tax: same 5% taxOf on the cash each side SENDS (locked, same as bot
//     trade). The receiver gets the full cash the sender offered; the tax
//     is paid on top by the sender (gross out+tax leaves their cash).
//   - NO 90% fairness rule, NO per-trade cooldown, NO market-budget cap
//     (players negotiate freely; cash comes from the other player).
//   - NO hot items on either side (same ITEMS[k].hot ban as bot trade).
//   - NOTHING IS ESCROWED before commit: offers are validated promises
//     against holdings, re-validated at commit time. Cancel/expiry needs
//     no refund logic. This is the deliberate simplification the plan
//     asks to be documented (see the MP2 fix log).
//   - Commit is synchronous with no awaits inside (single-threaded
//     server), but the rollback path still exists and is tested: if any
//     apply step fails (holdings changed between the final validation and
//     the apply), every posting already applied is reversed with
//     compensating postings, the session is marked failed and both sides
//     are notified. Rollback postings carry their own idempotency keys
//     (trade:<id>:<side>:<step>:rb) — NOT the original keys, because
//     Sim.post treats a repeated idem key as a duplicate and refuses to
//     move money again; the :rb keys make a retried rollback a no-op.
//   - Idempotency: the session caches its commit result; a second
//     commitP2PTrade call on the same session returns the cached result
//     without touching either sim. The cash postings also carry
//     trade:<id>:<side>:<step> idem keys, so the Sim's own post ring
//     protects a retried commit even if the session cache were lost.
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.TradeBook = exports.TRADE_REQ_COOLDOWN_MS = exports.TRADE_TIMEOUT_SEC = exports.TRADE_RANGE = void 0;
exports.normalizeSide = normalizeSide;
exports.sideIsEmpty = sideIsEmpty;
exports.sideSummary = sideSummary;
exports.validateOfferSide = validateOfferSide;
exports.commitP2PTrade = commitP2PTrade;
const items_js_1 = require("./items.js");
const constants_js_1 = require("./constants.js");
const protocol_js_1 = require("./protocol.js");
const simulation_js_1 = require("./simulation.js");
// ── Policy numbers (multiplayer policy, NOT locked game numbers — the
// user can veto them without touching game balance; plan §7 rule 3) ──────
/** Max distance (tiles) between the two traders. */
exports.TRADE_RANGE = 4;
/** Seconds of no activity before a session expires. */
exports.TRADE_TIMEOUT_SEC = 60;
/** Minimum gap between two accepted outgoing trade requests per player. */
exports.TRADE_REQ_COOLDOWN_MS = 10_000;
// ── Small helpers ─────────────────────────────────────────────────────────
function normalizeSide(side) {
    const out = { cash: 0, items: {} };
    if (!side)
        return out;
    if (typeof side.cash === 'number' && Number.isFinite(side.cash)) {
        out.cash = Math.max(0, Math.floor(side.cash));
    }
    for (const [k, q] of Object.entries(side.items || {})) {
        if (typeof q === 'number' && Number.isFinite(q)) {
            const n = Math.floor(q);
            if (n > 0)
                out.items[k] = n;
        }
    }
    return out;
}
function sideIsEmpty(side) {
    if (!side)
        return true;
    if ((side.cash || 0) > 0)
        return false;
    return !Object.values(side.items || {}).some((q) => q > 0);
}
/** Human-readable summary of one side's offer (client display). */
function sideSummary(side) {
    if (sideIsEmpty(side))
        return 'Chưa đặt gì';
    const parts = [];
    if ((side?.cash || 0) > 0)
        parts.push((0, constants_js_1.fm)(side?.cash || 0));
    for (const [k, q] of Object.entries(side?.items || {})) {
        if (q > 0)
            parts.push(`${q} × ${(items_js_1.ITEMS[k] ? items_js_1.ITEMS[k].n : k)}`);
    }
    return parts.join(' + ');
}
/** Validate one side's offer against the offerer's Sim: shape, hot ban,
 *  holdings (items) and cash incl. the 5% tax on the cash sent. Mirrors
 *  the bot tradeCommit checks (simulation.ts tradeCommit) minus the
 *  fairness rule, the per-bot cooldown and the market-budget cap — none
 *  of those apply to P2P (plan §3.1). */
function validateOfferSide(sim, side) {
    const shape = (0, protocol_js_1.checkTradeSide)(side);
    if (!shape.ok)
        return shape;
    const st = sim.getState();
    if (!st)
        return { ok: false, msg: 'State not initialized' };
    const cash = side.cash || 0;
    if (cash > 0) {
        const tax = sim.taxOf(cash);
        if (st.cash < cash + tax) {
            return { ok: false, msg: 'Không đủ tiền mặt (cần ' + (0, constants_js_1.fm)(cash + tax) + ' gồm thuế).' };
        }
        // Anti-clone (2026-12-03): a P2P trade is a TRANSFER — only free
        // (earned) cash may leave, never the locked starter money.
        if (sim.freeCash() < cash + tax) {
            return { ok: false, msg: 'Tiền khởi nghiệp đang bị khóa — chỉ giao dịch được bằng tiền tự kiếm (chuyển được ' + (0, constants_js_1.fm)(sim.freeCash()) + ', đang khóa ' + (0, constants_js_1.fm)(sim.lockedCash()) + ').' };
        }
    }
    for (const k of Object.keys(side.items || {})) {
        const q = (side.items || {})[k] || 0;
        if (q <= 0)
            continue;
        if (items_js_1.ITEMS[k] && items_js_1.ITEMS[k].hot) {
            return { ok: false, msg: 'Không giao dịch đồ "nóng" — chỉ bán ở chợ đen (Cậu Ba).' };
        }
        // Anti-clone (2026-12-03): bound units cannot be traded.
        if (sim.unboundOf(k) < q) {
            return { ok: false, msg: sim.has(k, q) ? items_js_1.ITEMS[k].n + ' đang bị khóa — đồ mua bằng tiền khóa không giao dịch được.' : 'Bạn không đủ ' + items_js_1.ITEMS[k].n + '.' };
        }
    }
    return { ok: true };
}
/** Bump the Sim's tax sink bucket (the bot tradeCommit does this by hand
 *  after its cash post — post() itself only records snk[type], not
 *  snk.tax, for a cash→sys posting). Reversed by the rollback. */
function bumpTax(sim, tax) {
    if (!tax)
        return;
    const st = sim.getState();
    if (st)
        st.econ.snk.tax = (st.econ.snk.tax || 0) + tax;
}
function failSession(session, msg, rolledBack = false) {
    session.status = 'failed';
    session.result = { ok: false, msg };
    return { ok: false, msg, rolledBack };
}
/**
 * Atomically commit a confirmed P2P trade between two Sims. Synchronous,
 * no awaits inside (single-threaded server). Order (plan §3.1 step 5):
 * A pays (cash+tax post, then items), B pays symmetrically, then each
 * side receives the other's cash + items. Every cash posting carries a
 * trade:<id>:<side>:<step> idem key; every applied step pushes a
 * compensating undo; on any failure the undos run in reverse order, the
 * session is marked failed and the reason is returned.
 */
function commitP2PTrade(session, simA, simB, hooks = {}) {
    // Idempotency — a retried commit returns the cached result, no sim is
    // touched again (the cash postings' own idem keys are a second layer).
    if (session.status === 'committed' && session.result) {
        return { ok: true, msg: session.result.msg, rolledBack: false };
    }
    if (session.status === 'failed' && session.result) {
        return { ok: false, msg: session.result.msg, rolledBack: false };
    }
    if (session.status !== 'confirmed') {
        return { ok: false, msg: 'Giao dịch chưa được cả hai bên xác nhận.', rolledBack: false };
    }
    const id = session.id;
    const offerA = normalizeSide(session.offerA);
    const offerB = normalizeSide(session.offerB);
    // Full pre-validation of BOTH sides (holdings incl. cash+tax, hot ban).
    for (const [sim, offer] of [[simA, offerA], [simB, offerB]]) {
        const held = validateOfferSide(sim, offer);
        if (!held.ok)
            return failSession(session, held.msg);
    }
    if (sideIsEmpty(offerA) && sideIsEmpty(offerB)) {
        return failSession(session, 'Hai bên chưa đặt gì vào giao dịch.');
    }
    hooks.onValidated?.();
    const undos = [];
    const rollback = () => {
        for (const u of undos.reverse()) {
            try {
                u();
            }
            catch {
                // Best effort — the commit is synchronous, so an undo cannot
                // fail on holdings; never let a compensating step throw.
            }
        }
    };
    const fail = (msg) => {
        const hadApplied = undos.length > 0;
        rollback();
        return failSession(session, msg, hadApplied);
    };
    const outA = offerA.cash || 0;
    const outB = offerB.cash || 0;
    const taxA = simA.taxOf(outA);
    const taxB = simB.taxOf(outB);
    // ── A pays ──
    if (outA > 0) {
        const r = simA.post({
            from: 'cash', to: 'sys', gross: outA + taxA,
            type: 'trade_out', ref: session.bAccount, idem: `trade:${id}:a:pay`,
            // Anti-clone: a transfer of free cash — never burns locked.
            fromFree: true,
        });
        if (!r.ok && !r.dup)
            return fail(r.msg);
        if (r.ok)
            bumpTax(simA, taxA);
        undos.push(() => {
            simA.post({
                from: 'sys', to: 'cash', gross: outA + taxA,
                type: 'trade_rollback', ref: session.bAccount, idem: `trade:${id}:a:pay:rb`,
            });
            bumpTax(simA, -taxA);
        });
    }
    for (const [k, q] of Object.entries(offerA.items || {})) {
        if (q <= 0)
            continue;
        // Anti-clone: only unbound units may leave in a trade.
        if (!simA.takeItem(k, q, 'unbound'))
            return fail('Không còn đủ ' + items_js_1.ITEMS[k].n + '.');
        undos.push(() => {
            simA.addItem(k, q);
        });
    }
    // ── B pays (symmetric) ──
    if (outB > 0) {
        const r = simB.post({
            from: 'cash', to: 'sys', gross: outB + taxB,
            type: 'trade_out', ref: session.aAccount, idem: `trade:${id}:b:pay`,
            // Anti-clone: a transfer of free cash — never burns locked.
            fromFree: true,
        });
        if (!r.ok && !r.dup)
            return fail(r.msg);
        if (r.ok)
            bumpTax(simB, taxB);
        undos.push(() => {
            simB.post({
                from: 'sys', to: 'cash', gross: outB + taxB,
                type: 'trade_rollback', ref: session.aAccount, idem: `trade:${id}:b:pay:rb`,
            });
            bumpTax(simB, -taxB);
        });
    }
    for (const [k, q] of Object.entries(offerB.items || {})) {
        if (q <= 0)
            continue;
        // Anti-clone: only unbound units may leave in a trade.
        if (!simB.takeItem(k, q, 'unbound'))
            return fail('Không còn đủ ' + items_js_1.ITEMS[k].n + '.');
        undos.push(() => {
            simB.addItem(k, q);
        });
    }
    // ── A receives B's cash + items ──
    if (outB > 0) {
        const r = simA.post({
            from: 'sys', to: 'cash', gross: outB,
            type: 'trade_in', ref: session.bAccount, idem: `trade:${id}:a:recv`,
        });
        if (!r.ok && !r.dup)
            return fail(r.msg);
        undos.push(() => {
            simA.post({
                from: 'cash', to: 'sys', gross: outB,
                type: 'trade_rollback', ref: session.bAccount, idem: `trade:${id}:a:recv:rb`,
                // Anti-clone: undoing a free-money receipt must not burn locked.
                fromFree: true,
            });
        });
    }
    for (const [k, q] of Object.entries(offerB.items || {})) {
        if (q <= 0)
            continue;
        simA.addItem(k, q);
        undos.push(() => {
            simA.takeItem(k, q);
        });
    }
    // ── B receives A's cash + items (symmetric) ──
    if (outA > 0) {
        const r = simB.post({
            from: 'sys', to: 'cash', gross: outA,
            type: 'trade_in', ref: session.aAccount, idem: `trade:${id}:b:recv`,
        });
        if (!r.ok && !r.dup)
            return fail(r.msg);
        undos.push(() => {
            simB.post({
                from: 'cash', to: 'sys', gross: outA,
                type: 'trade_rollback', ref: session.aAccount, idem: `trade:${id}:b:recv:rb`,
                // Anti-clone: undoing a free-money receipt must not burn locked.
                fromFree: true,
            });
        });
    }
    for (const [k, q] of Object.entries(offerA.items || {})) {
        if (q <= 0)
            continue;
        simB.addItem(k, q);
        undos.push(() => {
            simB.takeItem(k, q);
        });
    }
    session.status = 'committed';
    session.result = { ok: true, msg: 'Giao dịch thành công!' };
    return { ok: true, msg: 'Giao dịch thành công!', rolledBack: false };
}
// ── Session machine (TradeBook) ───────────────────────────────────────────
function wire(session, kind, now, msg) {
    return {
        kind,
        tradeId: session.id,
        a: session.a,
        b: session.b,
        aName: session.aName,
        bName: session.bName,
        offerA: { cash: session.offerA.cash || 0, items: { ...(session.offerA.items || {}) } },
        offerB: { cash: session.offerB.cash || 0, items: { ...(session.offerB.items || {}) } },
        confirmedA: session.confirmedA,
        confirmedB: session.confirmedB,
        ...(msg !== undefined ? { msg } : {}),
        expiresInSec: Math.max(0, Math.ceil((session.lastActivityAt + exports.TRADE_TIMEOUT_SEC * 1000 - now) / 1000)),
    };
}
const ACTIVE = new Set(['requested', 'offered', 'confirmed']);
/** Room-owned P2P trade sessions (plan §3.1). Pure — the room wires its
 *  live presence map + sims + send callbacks in through TradeOpCtx. */
class TradeBook {
    constructor() {
        this.trades = new Map();
    }
    /** The live (non-terminal) session involving a sessionId, if any. */
    activeFor(sessionId) {
        for (const s of this.trades.values()) {
            if (ACTIVE.has(s.status) && (s.a === sessionId || s.b === sessionId))
                return s;
        }
        return undefined;
    }
    inRange(ctx, session) {
        const pa = ctx.peers.get(session.a);
        const pb = ctx.peers.get(session.b);
        if (!pa || !pb)
            return false;
        if (pa.zone === 'room' || pb.zone === 'room')
            return false;
        return Math.hypot(pa.x - pb.x, pa.y - pb.y) <= exports.TRADE_RANGE;
    }
    /** Cancel a session and notify both sides (used when the pair walked
     *  apart mid-trade). The session is dropped from the map. */
    cancelBoth(ctx, session, kind, msg) {
        session.status = kind === 'expired' ? 'expired' : 'cancelled';
        const w = wire(session, kind, ctx.now, msg);
        ctx.notify.sendTrade(session.a, w);
        ctx.notify.sendTrade(session.b, w);
        ctx.notify.sendNote(session.a, msg, 'warn');
        ctx.notify.sendNote(session.b, msg, 'warn');
        this.trades.delete(session.id);
    }
    // ── Request ────────────────────────────────────────────────────────────
    request(ctx, fromId, peerId) {
        const from = ctx.peers.get(fromId);
        const peer = ctx.peers.get(peerId);
        if (!from)
            return (0, simulation_js_1.no)('Bạn chưa vào phòng.');
        if (!peer)
            return (0, simulation_js_1.no)('Người này không còn trong phòng.');
        if (peerId === fromId)
            return (0, simulation_js_1.no)('Không thể giao dịch với chính mình.');
        if (peer.connected === false)
            return (0, simulation_js_1.no)(peer.name + ' đang ngoại tuyến.');
        if (this.activeFor(fromId))
            return (0, simulation_js_1.no)('Bạn đang trong một giao dịch khác.');
        if (this.activeFor(peerId))
            return (0, simulation_js_1.no)(peer.name + ' đang giao dịch với người khác.');
        // MP3: a blocked player cannot start a trade (either direction —
        // blocking also blocks trade requests, plan §4.1). Checked here
        // (not only in the client) so a tampered client cannot bypass it.
        const fromSim = ctx.sims.get(fromId);
        const peerSim = ctx.sims.get(peerId);
        if (fromSim?.isBlocked(peer.accountId))
            return (0, simulation_js_1.no)('Bạn đã chặn người này.');
        if (peerSim?.isBlocked(from.accountId))
            return (0, simulation_js_1.no)('Người này đã chặn bạn.');
        // VH jail 3-choice: a paroled player may not trade (earning
        // activity) — either direction, checked server-side so a tampered
        // client cannot bypass it.
        if (fromSim?.isParoled())
            return (0, simulation_js_1.no)('Bạn đang trong thời gian bảo lãnh thế thân — không được giao dịch.');
        if (peerSim?.isParoled())
            return (0, simulation_js_1.no)(peer.name + ' đang trong thời gian bảo lãnh thế thân — không được giao dịch.');
        if (from.zone === 'room' || peer.zone === 'room') {
            return (0, simulation_js_1.no)('Cần gặp nhau ngoài phố để giao dịch.');
        }
        if (Math.hypot(from.x - peer.x, from.y - peer.y) > exports.TRADE_RANGE) {
            return (0, simulation_js_1.no)('Cần đứng gần nhau (trong ' + exports.TRADE_RANGE + ' ô) để giao dịch.');
        }
        const session = {
            id: (0, constants_js_1.uid)('tr'),
            a: fromId,
            b: peerId,
            aName: from.name,
            bName: peer.name,
            aAccount: from.accountId,
            bAccount: peer.accountId,
            offerA: { cash: 0, items: {} },
            offerB: { cash: 0, items: {} },
            confirmedA: false,
            confirmedB: false,
            status: 'requested',
            createdAt: ctx.now,
            lastActivityAt: ctx.now,
        };
        this.trades.set(session.id, session);
        const w = wire(session, 'requested', ctx.now);
        ctx.notify.sendTrade(peerId, w);
        ctx.notify.sendTrade(fromId, w);
        // A request must be unmissable — B gets a toast on top of the popup.
        ctx.notify.sendNote(peerId, from.name + ' muốn giao dịch với bạn!', 'good');
        return (0, simulation_js_1.ok)('Đã gửi yêu cầu giao dịch.', { tradeId: session.id });
    }
    // ── Accept / decline ───────────────────────────────────────────────────
    accept(ctx, callerId, tradeId) {
        const s = this.trades.get(tradeId);
        if (!s || !ACTIVE.has(s.status))
            return (0, simulation_js_1.no)('Giao dịch này đã kết thúc.');
        if (callerId !== s.b)
            return (0, simulation_js_1.no)('Chỉ người được mời mới chấp nhận được.');
        if (s.status !== 'requested')
            return (0, simulation_js_1.no)('Giao dịch này không còn chờ chấp nhận.');
        if (!this.inRange(ctx, s)) {
            this.cancelBoth(ctx, s, 'cancelled', 'Đối phương đã đi xa, giao dịch đã hủy.');
            return (0, simulation_js_1.no)('Đối phương đã đi xa, giao dịch đã hủy.');
        }
        s.status = 'offered';
        s.lastActivityAt = ctx.now;
        const w = wire(s, 'offered', ctx.now);
        ctx.notify.sendTrade(s.a, w);
        ctx.notify.sendTrade(s.b, w);
        return (0, simulation_js_1.ok)('Đã chấp nhận giao dịch.');
    }
    decline(ctx, callerId, tradeId) {
        const s = this.trades.get(tradeId);
        if (!s || !ACTIVE.has(s.status))
            return (0, simulation_js_1.no)('Giao dịch này đã kết thúc.');
        if (callerId !== s.b)
            return (0, simulation_js_1.no)('Chỉ người được mời mới từ chối được.');
        if (s.status !== 'requested')
            return (0, simulation_js_1.no)('Giao dịch này không còn chờ chấp nhận.');
        s.status = 'cancelled';
        const msg = s.bName + ' đã từ chối giao dịch.';
        const w = wire(s, 'declined', ctx.now, msg);
        ctx.notify.sendTrade(s.a, w);
        ctx.notify.sendTrade(s.b, w);
        ctx.notify.sendNote(s.a, msg, 'warn');
        this.trades.delete(s.id);
        return (0, simulation_js_1.ok)('Đã từ chối giao dịch.');
    }
    // ── Offer ──────────────────────────────────────────────────────────────
    offer(ctx, callerId, tradeId, side) {
        const s = this.trades.get(tradeId);
        if (!s || !ACTIVE.has(s.status))
            return (0, simulation_js_1.no)('Giao dịch này đã kết thúc.');
        if (callerId !== s.a && callerId !== s.b)
            return (0, simulation_js_1.no)('Bạn không tham gia giao dịch này.');
        if (s.status !== 'offered')
            return (0, simulation_js_1.no)('Chờ đối phương chấp nhận giao dịch đã.');
        if (!this.inRange(ctx, s)) {
            this.cancelBoth(ctx, s, 'cancelled', 'Đối phương đã đi xa, giao dịch đã hủy.');
            return (0, simulation_js_1.no)('Đối phương đã đi xa, giao dịch đã hủy.');
        }
        const shape = (0, protocol_js_1.checkTradeSide)(side);
        if (!shape.ok)
            return (0, simulation_js_1.no)(shape.msg);
        const offer = normalizeSide(side);
        const sim = ctx.sims.get(callerId);
        if (!sim)
            return (0, simulation_js_1.no)('Không tìm thấy nhân vật của bạn.');
        // Holdings are re-validated against the offerer's Sim at offer time
        // AND again at commit time (holdings can change in between).
        const held = validateOfferSide(sim, offer);
        if (!held.ok)
            return (0, simulation_js_1.no)(held.msg);
        if (callerId === s.a)
            s.offerA = offer;
        else
            s.offerB = offer;
        // A changed offer after a confirm clears BOTH confirms, so nobody
        // can swap the offer after the other side confirmed.
        if (s.confirmedA || s.confirmedB) {
            s.confirmedA = false;
            s.confirmedB = false;
        }
        s.lastActivityAt = ctx.now;
        const w = wire(s, 'offered', ctx.now);
        ctx.notify.sendTrade(s.a, w);
        ctx.notify.sendTrade(s.b, w);
        return (0, simulation_js_1.ok)('Đã gửi đề nghị.');
    }
    // ── Confirm (+ commit when both confirmed) ─────────────────────────────
    confirm(ctx, callerId, tradeId) {
        const s = this.trades.get(tradeId);
        if (!s || !ACTIVE.has(s.status))
            return (0, simulation_js_1.no)('Giao dịch này đã kết thúc.');
        if (callerId !== s.a && callerId !== s.b)
            return (0, simulation_js_1.no)('Bạn không tham gia giao dịch này.');
        if (s.status !== 'offered')
            return (0, simulation_js_1.no)('Chờ đối phương chấp nhận giao dịch đã.');
        if (!this.inRange(ctx, s)) {
            this.cancelBoth(ctx, s, 'cancelled', 'Đối phương đã đi xa, giao dịch đã hủy.');
            return (0, simulation_js_1.no)('Đối phương đã đi xa, giao dịch đã hủy.');
        }
        if (callerId === s.a)
            s.confirmedA = true;
        else
            s.confirmedB = true;
        s.lastActivityAt = ctx.now;
        if (!s.confirmedA || !s.confirmedB) {
            const w = wire(s, 'offered', ctx.now);
            ctx.notify.sendTrade(s.a, w);
            ctx.notify.sendTrade(s.b, w);
            return (0, simulation_js_1.ok)('Đã xác nhận — chờ đối phương.');
        }
        // VH jail 3-choice: re-check parole at commit time — a party paroled
        // after the request must not be able to complete the trade.
        {
            const simA0 = ctx.sims.get(s.a);
            const simB0 = ctx.sims.get(s.b);
            if (simA0?.isParoled() || simB0?.isParoled()) {
                const msg = 'Một bên đang trong thời gian bảo lãnh thế thân — giao dịch đã hủy.';
                s.status = 'failed';
                const w = wire(s, 'failed', ctx.now, msg);
                ctx.notify.sendTrade(s.a, w);
                ctx.notify.sendTrade(s.b, w);
                ctx.notify.sendNote(s.a, msg, 'warn');
                ctx.notify.sendNote(s.b, msg, 'warn');
                this.trades.delete(s.id);
                return (0, simulation_js_1.no)(msg);
            }
        }
        // Both confirmed → commit synchronously (no awaits inside).
        s.status = 'confirmed';
        const simA = ctx.sims.get(s.a);
        const simB = ctx.sims.get(s.b);
        if (!simA || !simB) {
            const msg = 'Không tìm thấy nhân vật của một bên, giao dịch đã hủy.';
            s.status = 'failed';
            s.result = { ok: false, msg };
            const w = wire(s, 'failed', ctx.now, msg);
            ctx.notify.sendTrade(s.a, w);
            ctx.notify.sendTrade(s.b, w);
            ctx.notify.sendNote(s.a, msg, 'warn');
            ctx.notify.sendNote(s.b, msg, 'warn');
            this.trades.delete(s.id);
            return (0, simulation_js_1.no)(msg);
        }
        const res = commitP2PTrade(s, simA, simB);
        if (res.ok) {
            const w = wire(s, 'committed', ctx.now, res.msg);
            ctx.notify.sendTrade(s.a, w);
            ctx.notify.sendTrade(s.b, w);
            ctx.notify.sendNote(s.a, 'Giao dịch với ' + s.bName + ' thành công!', 'good');
            ctx.notify.sendNote(s.b, 'Giao dịch với ' + s.aName + ' thành công!', 'good');
            ctx.notify.onTradeCommitted?.((s.offerA.cash || 0) + (s.offerB.cash || 0));
            this.trades.delete(s.id);
            return (0, simulation_js_1.ok)('Giao dịch thành công!');
        }
        if (res.rolledBack)
            ctx.notify.onTradeRollback?.();
        const w = wire(s, 'failed', ctx.now, res.msg);
        ctx.notify.sendTrade(s.a, w);
        ctx.notify.sendTrade(s.b, w);
        ctx.notify.sendNote(s.a, 'Giao dịch thất bại: ' + res.msg, 'warn');
        ctx.notify.sendNote(s.b, 'Giao dịch thất bại: ' + res.msg, 'warn');
        this.trades.delete(s.id);
        return (0, simulation_js_1.no)(res.msg);
    }
    // ── Cancel / expiry / disconnect ───────────────────────────────────────
    cancel(ctx, callerId, tradeId) {
        const s = this.trades.get(tradeId);
        if (!s || !ACTIVE.has(s.status))
            return (0, simulation_js_1.no)('Giao dịch này đã kết thúc.');
        if (callerId !== s.a && callerId !== s.b)
            return (0, simulation_js_1.no)('Bạn không tham gia giao dịch này.');
        const byName = callerId === s.a ? s.aName : s.bName;
        const msg = byName + ' đã hủy giao dịch.';
        this.cancelBoth(ctx, s, 'cancelled', msg);
        return (0, simulation_js_1.ok)('Đã hủy giao dịch.');
    }
    /** Expire sessions idle for TRADE_TIMEOUT_SEC (called from the room's
     *  1 s tick). Notifies both sides and drops the session. */
    expire(ctx) {
        for (const s of Array.from(this.trades.values())) {
            if (!ACTIVE.has(s.status))
                continue;
            if (ctx.now - s.lastActivityAt > exports.TRADE_TIMEOUT_SEC * 1000) {
                this.cancelBoth(ctx, s, 'expired', 'Giao dịch đã hết hạn (60 giây không có động tĩnh).');
            }
        }
    }
    /** Disconnect mid-trade (finalizeLeave / reconnect-window expiry):
     *  cancel the session immediately and notify the OTHER side. A player
     *  inside the 30 s reconnect window keeps the session until the window
     *  expires (finalizeLeave is only called then) — recorded choice. */
    cancelFor(ctx, sessionId) {
        const s = this.activeFor(sessionId);
        if (!s)
            return;
        const other = s.a === sessionId ? s.b : s.a;
        const msg = 'Đối phương đã rời khỏi, giao dịch đã hủy.';
        s.status = 'cancelled';
        ctx.notify.sendTrade(other, wire(s, 'cancelled', ctx.now, msg));
        ctx.notify.sendNote(other, msg, 'warn');
        this.trades.delete(s.id);
    }
}
exports.TradeBook = TradeBook;
//# sourceMappingURL=p2ptrade.js.map