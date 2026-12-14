"use strict";
// ============================================================================
// @hanoi-virtual/server — SharedWorld (MP1).
//
// Room-owned shared layer for the multiplayer build (plan §1): the Sim
// stays single-player-shaped (one PlayerState per client); what players
// actually share — positions + identity in MP1, trade sessions in MP2,
// friend requests in MP3 — lives here, in the room.
//
// Presence: one entry per joined session, keyed by sessionId (never by
// name — names can duplicate). The room mirrors this map into the
// PlayerRoomSchema `players` MapSchema every simulation tick; the client
// reads its OWN entry (matched by sessionId, sent in `welcome`) as its
// authoritative position — NOT state.x/state.y, which still mirrors the
// primary sim for the HUD. That split is the fix for the §0.2 freeze:
// the primary-only mirror used to drag every non-primary client toward
// the first player's tile.
//
// Movement validation (MP1 §2.3) also lives here — it is multiplayer
// policy, not Sim game rules, so it must NOT go in the Sim. The pure
// math (checkMoveStep / clampTapTarget) lives in shared/simulation.ts
// and is unit-tested headlessly; this class owns the per-session state
// (last legal position, violation timestamps) and the kick decision.
// No player–player collision in this phase (walk-through).
//
// Reconnect policy (plan §2.1, recommended option): a player waiting
// for reconnection KEEPS its presence entry with moving=0 (it does not
// look alive while gone) and the entry is dropped when the window
// expires (finalizeLeave) or on a consented leave.
// ============================================================================
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SharedWorld = exports.PlayerPresenceSchema = void 0;
const schema_1 = require("@colyseus/schema");
const shared_1 = require("@hanoi-virtual/shared");
// ── Presence schema (the `players` map channel) ─────────────────────────────
// Field names/types must match the plan §2.1 list. lookSkin/lookHair are
// STRING indices into SKINS/HAIRC (the same numeric-string convention the
// client renderer's resolveLook already accepts for WorldEnt.look) — the
// Sim's LookDef stores them as numbers, so the room stringifies them.
class PlayerPresenceSchema extends schema_1.Schema {
    constructor() {
        super(...arguments);
        this.accountId = '';
        this.name = '';
        this.x = 0;
        this.y = 0;
        this.fd = 0;
        this.fl = 0;
        this.moving = 0;
        this.vehicle = '';
        this.zone = 'Z20';
        this.lookTop = '';
        this.lookBottom = '';
        this.lookSkin = '';
        this.lookHair = '';
        /** Chibi (2026-12-08): the full skeleton + skin Appearance as JSON
         *  ('' = none — the client falls back to the 4 look fields above).
         *  One string field carries face/hat/bag/design without growing the
         *  schema per slot; patched only when it changes. */
        this.lookAppearance = '';
    }
}
exports.PlayerPresenceSchema = PlayerPresenceSchema;
__decorate([
    (0, schema_1.type)('string')
], PlayerPresenceSchema.prototype, "accountId", void 0);
__decorate([
    (0, schema_1.type)('string')
], PlayerPresenceSchema.prototype, "name", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerPresenceSchema.prototype, "x", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerPresenceSchema.prototype, "y", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerPresenceSchema.prototype, "fd", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerPresenceSchema.prototype, "fl", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerPresenceSchema.prototype, "moving", void 0);
__decorate([
    (0, schema_1.type)('string')
], PlayerPresenceSchema.prototype, "vehicle", void 0);
__decorate([
    (0, schema_1.type)('string')
], PlayerPresenceSchema.prototype, "zone", void 0);
__decorate([
    (0, schema_1.type)('string')
], PlayerPresenceSchema.prototype, "lookTop", void 0);
__decorate([
    (0, schema_1.type)('string')
], PlayerPresenceSchema.prototype, "lookBottom", void 0);
__decorate([
    (0, schema_1.type)('string')
], PlayerPresenceSchema.prototype, "lookSkin", void 0);
__decorate([
    (0, schema_1.type)('string')
], PlayerPresenceSchema.prototype, "lookHair", void 0);
__decorate([
    (0, schema_1.type)('string')
], PlayerPresenceSchema.prototype, "lookAppearance", void 0);
class SharedWorld {
    constructor() {
        /** Live presence by sessionId. */
        this.players = new Map();
        /** Last legal position per session (the snap-back anchor). */
        this.lastPos = new Map();
        /** Speed-violation timestamps (ms) per session, inside the window. */
        this.violations = new Map();
        this._moveViolations = 0;
        /** MP4: windowed per-account anomaly counting (1-hour window, flag
         *  at >10/hour — see MoveAnomalyTracker). Keyed by ACCOUNT id, not
         *  session: a reconnect must not reset the count. */
        this.anomalyTracker = new shared_1.MoveAnomalyTracker();
        // ── P2P trade (MP2, plan §3) ─────────────────────────────────────────────
        // The session machine is the pure TradeBook (shared/src/p2ptrade.ts) so
        // the headless harness can drive it with injectable sims; this class
        // OWNS the instance and wires the room's live presence map + sims into
        // it. `trades` is the room-owned session map the plan names.
        this.tradeBook = new shared_1.TradeBook();
        // ── Cross-player friends + gifts + DM (MP3, plan §4) ───────────────────
        // Same shape as the trade store above: the pure FriendBook
        // (shared/src/friends.ts) owns the pending-request map and the
        // gift/DM rules; this class OWNS the instance and wires the room's
        // live presence map + sims into it. `friendReqs` is the room-owned
        // pending map the plan names (keyed by RECIPIENT account id).
        this.friendBook = new shared_1.FriendBook();
    }
    /** Total speed violations this boot (telemetry counter `move_violation`). */
    get moveViolations() {
        return this._moveViolations;
    }
    /** MP4: sustained-violation flags raised so far (copies). The room
     *  passes these into the telemetry snapshot for the mod dashboard. */
    violationFlags() {
        return this.anomalyTracker.flags();
    }
    /** MP4: violations by one account inside the 1-hour flag window. */
    hourlyViolationCount(accountId, nowMs = Date.now()) {
        return this.anomalyTracker.count(accountId, nowMs);
    }
    /** Live trade sessions by trade id (room-owned, plan §3.1). */
    get trades() {
        return this.tradeBook.trades;
    }
    /** The live (non-terminal) trade session involving a sessionId, if any. */
    activeTradeFor(sessionId) {
        return this.tradeBook.activeFor(sessionId);
    }
    tradeCtx(sims, notify) {
        // Presence entries ARE TradePeerInfo (x/y/zone/name/accountId/
        // connected) — the map is passed live, so positions are read fresh
        // on every trade action (the proximity re-checks).
        return { sims, peers: this.players, notify, now: Date.now() };
    }
    requestTrade(fromId, peerId, sims, notify) {
        // VH jail 3-choice: a paroled party may not trade (earning activity).
        // TradeBook.request enforces the same rule; this is the SharedWorld
        // entry point the room calls, so a tampered client cannot bypass it.
        const fromSim = sims.get(fromId);
        const peerSim = sims.get(peerId);
        if (fromSim?.isParoled())
            return { ok: false, msg: 'Bạn đang trong thời gian bảo lãnh thế thân — không được giao dịch.' };
        if (peerSim?.isParoled())
            return { ok: false, msg: 'Người này đang trong thời gian bảo lãnh thế thân — không được giao dịch.' };
        return this.tradeBook.request(this.tradeCtx(sims, notify), fromId, peerId);
    }
    acceptTrade(callerId, tradeId, sims, notify) {
        return this.tradeBook.accept(this.tradeCtx(sims, notify), callerId, tradeId);
    }
    declineTrade(callerId, tradeId, sims, notify) {
        return this.tradeBook.decline(this.tradeCtx(sims, notify), callerId, tradeId);
    }
    offerTrade(callerId, tradeId, side, sims, notify) {
        return this.tradeBook.offer(this.tradeCtx(sims, notify), callerId, tradeId, side);
    }
    confirmTrade(callerId, tradeId, sims, notify) {
        // VH jail 3-choice: re-check parole at commit time (a party paroled
        // after the request must not complete the trade). TradeBook.confirm
        // enforces the same rule; this is the SharedWorld entry point.
        const session = this.tradeBook.trades.get(tradeId);
        if (session) {
            const a = sims.get(session.a);
            const b = sims.get(session.b);
            if (a?.isParoled() || b?.isParoled()) {
                return { ok: false, msg: 'Một bên đang trong thời gian bảo lãnh thế thân — giao dịch đã hủy.' };
            }
        }
        return this.tradeBook.confirm(this.tradeCtx(sims, notify), callerId, tradeId);
    }
    cancelTrade(callerId, tradeId, sims, notify) {
        return this.tradeBook.cancel(this.tradeCtx(sims, notify), callerId, tradeId);
    }
    /** Expire sessions idle for TRADE_TIMEOUT_SEC (room's 1 s tick). */
    expireTrades(sims, notify) {
        this.tradeBook.expire(this.tradeCtx(sims, notify));
    }
    /** Disconnect mid-trade (finalizeLeave / reconnect-window expiry):
     *  cancel the session immediately and notify the other side. A player
     *  inside the 30 s reconnect window keeps the session until the window
     *  expires — finalizeLeave is only called then (recorded choice). */
    cancelTradesFor(sessionId, sims, notify) {
        this.tradeBook.cancelFor(this.tradeCtx(sims, notify), sessionId);
    }
    /** Pending friend requests by recipient account id (room-owned). */
    get friendReqs() {
        return this.friendBook.pending;
    }
    /** Pending requests for one account (a copy). */
    pendingFriendReqsFor(accountId) {
        return this.friendBook.pendingFor(accountId);
    }
    /** The session id holding an account's presence entry (any connection
     *  state — a reconnect-window seat still has a live sim), if any. */
    sessionForAccount(accountId) {
        for (const [sessionId, p] of this.players) {
            if (p.accountId === accountId)
                return sessionId;
        }
        return undefined;
    }
    friendCtx(sims, notify) {
        // sessionsByAccount carries CONNECTED sessions only: a
        // reconnect-window seat is not an addressable recipient (a gift or
        // DM to it would go nowhere), and a friend request to it is stored
        // for delivery on the next real join.
        const sessionsByAccount = new Map();
        for (const [sessionId, p] of this.players) {
            if (p.connected)
                sessionsByAccount.set(p.accountId, sessionId);
        }
        return { sims, peers: this.players, sessionsByAccount, notify, now: Date.now() };
    }
    requestFriend(fromId, toAccountId, sims, notify) {
        return this.friendBook.request(this.friendCtx(sims, notify), fromId, toAccountId);
    }
    acceptFriend(callerId, reqId, sims, notify) {
        return this.friendBook.accept(this.friendCtx(sims, notify), callerId, reqId);
    }
    declineFriend(callerId, reqId, sims, notify) {
        return this.friendBook.decline(this.friendCtx(sims, notify), callerId, reqId);
    }
    giftPlayer(fromId, toAccountId, itemId, sims, notify) {
        return this.friendBook.gift(this.friendCtx(sims, notify), fromId, toAccountId, itemId);
    }
    sendPlayerDm(fromId, toAccountId, text, sims, notify) {
        return this.friendBook.sendDm(this.friendCtx(sims, notify), fromId, toAccountId, text);
    }
    /** Rehydrate the book from a joining player's save-side pending list
     *  (S.social.pendingReqs). Expired entries are dropped; the room
     *  resolves sender names. Returns the merged pending list. */
    loadPendingFromSave(accountId, saved, resolveName) {
        return this.friendBook.loadFromSave(accountId, saved, resolveName, Date.now());
    }
    /** Expire requests older than FRIEND_REQ_TTL_MS (room's 1 s tick).
     *  Returns the affected recipient account ids. */
    expireFriendReqs(sims, notify) {
        return this.friendBook.expire(this.friendCtx(sims, notify));
    }
    /** Drop pending requests between two accounts (either direction) —
     *  called when one blocks the other. */
    cancelFriendReqsWith(accountA, accountB, sims, notify) {
        this.friendBook.cancelBetween(accountA, accountB, this.friendCtx(sims, notify));
    }
    // ── Presence lifecycle ──────────────────────────────────────────────────
    addPlayer(sessionId, accountId, name, x, y, look, zone, appearance) {
        this.players.set(sessionId, {
            accountId,
            name,
            x,
            y,
            fd: 0,
            fl: 0,
            moving: 0,
            vehicle: '',
            zone,
            lookTop: look.top ?? '',
            lookBottom: look.bottom ?? '',
            lookSkin: typeof look.skin === 'number' ? String(look.skin) : '',
            lookHair: typeof look.hair === 'number' ? String(look.hair) : '',
            lookAppearance: appearance ? JSON.stringify(appearance) : '',
            lastSeen: Date.now(),
            connected: true,
        });
        this.lastPos.set(sessionId, { x, y });
        this.violations.delete(sessionId);
    }
    removePlayer(sessionId) {
        this.players.delete(sessionId);
        this.lastPos.delete(sessionId);
        this.violations.delete(sessionId);
    }
    /** Unexpected drop: keep the entry, mark it still (moving=0) and
     *  disconnected. Dropped for real in removePlayer (finalizeLeave). */
    markDisconnected(sessionId) {
        const p = this.players.get(sessionId);
        if (!p)
            return;
        p.moving = 0;
        p.connected = false;
        p.lastSeen = Date.now();
    }
    markConnected(sessionId) {
        const p = this.players.get(sessionId);
        if (!p)
            return;
        p.connected = true;
        p.lastSeen = Date.now();
    }
    /** Re-anchor the last legal position (after an action that legitimately
     *  moves the player, e.g. an importSave load — the only mid-session
     *  position jump the Sim can produce). */
    resyncLastPos(sessionId, sim) {
        const lp = sim.getPos();
        this.lastPos.set(sessionId, { x: lp.x, y: lp.y });
    }
    // ── Spawn ─────────────────────────────────────────────────────────────
    /**
     * Occupied points for a joining player's spawn search: every live
     * player's current position (presence entries, incl. reconnect-window
     * seats) plus every bot/vendor/NPC/thief position in the joining
     * player's own sim at join time (one rosterSnapshot call).
     */
    occupiedPositions(joinSim) {
        const out = [];
        for (const p of this.players.values())
            out.push({ x: p.x, y: p.y });
        const snap = joinSim.rosterSnapshot();
        for (const b of snap.bots)
            out.push({ x: b.x, y: b.y });
        for (const v of snap.vendors)
            out.push({ x: v.x, y: v.y });
        for (const p of snap.police)
            out.push({ x: p.x, y: p.y });
        for (const p of snap.pets)
            out.push({ x: p.x, y: p.y });
        for (const n of snap.npcs)
            out.push({ x: n.x, y: n.y });
        if (snap.thief)
            out.push({ x: snap.thief.x, y: snap.thief.y });
        return out;
    }
    /** Spread-out spawn for a fresh character (plan §2.4). Never refuses. */
    findSpawn(joinSim) {
        const occupied = this.occupiedPositions(joinSim);
        return (0, shared_1.findFreeSpawn)(occupied, { startIndex: occupied.length });
    }
    // ── Movement (validated) ──────────────────────────────────────────────
    /**
     * Apply one 100 ms movement tick for a client: run Sim.movePlayer,
     * then check the travelled distance against the legal maximum for
     * that tick (walkSpeed × speedMul × run?1.5 × dt + 0.5 tolerance).
     * On violation the live position is snapped back to the last legal
     * position, the violation is counted + logged (no name/position in
     * the log — count only), and at 3 violations in 60 s `kick` is set.
     * The caller must save first (finalizeLeave) before kicking.
     * MP4: a violation is ALSO recorded per account in the 1-hour
     * anomaly window (accountId param) — sustained violations (>10/hour)
     * raise a flag for mod review (violationFlags); there is NO extra
     * auto-kick in this phase (flag only — kick is a user decision).
     */
    applyMove(sessionId, sim, intent, dt, accountId) {
        const prev = this.lastPos.get(sessionId) ?? { x: sim.getPos().x, y: sim.getPos().y };
        const res = sim.movePlayer(dt, intent.ix, intent.iy, intent.run);
        const chk = (0, shared_1.checkMoveStep)(prev, res, sim.speedMul(), intent.run, dt);
        if (!chk.ok) {
            sim.setPos(prev.x, prev.y, sim.getPos().scene);
            this._moveViolations++;
            const now = Date.now();
            const list = (this.violations.get(sessionId) ?? []).filter((t) => now - t <= shared_1.MOVE_VIOLATION_WINDOW_MS);
            list.push(now);
            this.violations.set(sessionId, list);
            if (accountId) {
                const { count, flag } = this.anomalyTracker.record(accountId, now);
                if (flag) {
                    console.log(`[move] account flagged for mod review: ${count} speed violations in 1h`);
                }
            }
            console.log(`[move] speed violation: dist=${chk.dist.toFixed(2)} max=${chk.max.toFixed(2)} ` +
                `count=${list.length}/${shared_1.MOVE_VIOLATIONS_TO_KICK} in ${shared_1.MOVE_VIOLATION_WINDOW_MS / 1000}s`);
            return { x: prev.x, y: prev.y, moving: false, mx: 0, my: 0, violated: true, kick: list.length >= shared_1.MOVE_VIOLATIONS_TO_KICK };
        }
        this.lastPos.set(sessionId, { x: res.x, y: res.y });
        return { ...res, violated: false, kick: false };
    }
    /** Clamp a tap-to-move target to the map bounds and to at most 30
     *  tiles from the player's current position. B4 (G-1.1): in the room
     *  the bounds are the room scene (ROOM.W+2 × ROOM.H+2), not the city
     *  map — the shared clampTapTarget defaults to city bounds. Temple
     *  (2026-12-06): same rule for the hall (HALL.W+2 × HALL.H+2). */
    clampTap(sim, x, y) {
        const p = sim.getPos();
        if (p.scene === 'room') {
            return (0, shared_1.clampTapTarget)(p.x, p.y, x, y, undefined, { minX: 0, maxX: shared_1.ROOM.W + 2, minY: 0, maxY: shared_1.ROOM.H + 2 });
        }
        if (p.scene === 'hall') {
            return (0, shared_1.clampTapTarget)(p.x, p.y, x, y, undefined, { minX: 0, maxX: shared_1.HALL.W + 2, minY: 0, maxY: shared_1.HALL.H + 2 });
        }
        return (0, shared_1.clampTapTarget)(p.x, p.y, x, y);
    }
    // ── Presence update + schema mirror ───────────────────────────────────
    /**
     * Refresh one presence entry from its sim after the movement tick.
     * Facing is derived from the movePlayer ground vector (mx/my) with
     * the same rule the client uses (index.ts stepPrediction): dominant
     * axis wins, left = fd 1 + flipped.
     */
    updatePresence(sessionId, sim, moving, mx, my) {
        const p = this.players.get(sessionId);
        if (!p)
            return;
        const lp = sim.getPos();
        p.x = lp.x;
        p.y = lp.y;
        if (mx || my) {
            if (Math.abs(mx) > Math.abs(my)) {
                p.fd = mx > 0 ? 2 : 1;
                p.fl = mx < 0 ? 1 : 0;
            }
            else {
                p.fd = my > 0 ? 0 : 3;
                p.fl = 0;
            }
        }
        p.moving = moving ? 1 : 0;
        p.vehicle = sim.vehicle() ?? '';
        // Temple (2026-12-06): a seated player is in zone 'hall', not the
        // city zone under the hall's scene coords (same special-case as 'room').
        p.zone = lp.scene === 'room' ? 'room' : lp.scene === 'hall' ? 'hall' : sim.zoneAt(lp.x, lp.y);
        const st = sim.getState();
        if (st) {
            p.lookTop = st.look.top ?? '';
            p.lookBottom = st.look.bottom ?? '';
            p.lookSkin = typeof st.look.skin === 'number' ? String(st.look.skin) : '';
            p.lookHair = typeof st.look.hair === 'number' ? String(st.look.hair) : '';
            // Chibi (2026-12-08): the full Appearance rides presence so every
            // client draws this player with face/hat/bag/design, not just the
            // 4 look fields. S.appearance is always set (newState/deserialize
            // default it); the '' fallback covers a malformed state only.
            p.lookAppearance = st.appearance ? JSON.stringify(st.appearance) : '';
        }
        p.lastSeen = Date.now();
    }
    /**
     * Mirror the plain presence map into the room schema's `players`
     * MapSchema (create/update in place so Colyseus sends patches, not
     * full replaces; delete entries for sessions that left).
     */
    syncToSchema(map) {
        for (const [sessionId, p] of this.players) {
            let e = map.get(sessionId);
            if (!e) {
                e = new PlayerPresenceSchema();
                map.set(sessionId, e);
            }
            e.accountId = p.accountId;
            e.name = p.name;
            e.x = p.x;
            e.y = p.y;
            e.fd = p.fd;
            e.fl = p.fl;
            e.moving = p.moving;
            e.vehicle = p.vehicle;
            e.zone = p.zone;
            e.lookTop = p.lookTop;
            e.lookBottom = p.lookBottom;
            e.lookSkin = p.lookSkin;
            e.lookHair = p.lookHair;
            e.lookAppearance = p.lookAppearance;
        }
        for (const key of Array.from(map.keys())) {
            if (!this.players.has(key))
                map.delete(key);
        }
    }
}
exports.SharedWorld = SharedWorld;
//# sourceMappingURL=sharedWorld.js.map