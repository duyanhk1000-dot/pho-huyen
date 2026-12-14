import { Schema, MapSchema } from '@colyseus/schema';
import { Sim, type MoveViolationFlag, type TradeSession, type TradeNotify, type PendingFriendReq, type FriendNotify, type Appearance } from '@hanoi-virtual/shared';
export declare class PlayerPresenceSchema extends Schema {
    accountId: string;
    name: string;
    x: number;
    y: number;
    fd: number;
    fl: number;
    moving: number;
    vehicle: string;
    zone: string;
    lookTop: string;
    lookBottom: string;
    lookSkin: string;
    lookHair: string;
    /** Chibi (2026-12-08): the full skeleton + skin Appearance as JSON
     *  ('' = none — the client falls back to the 4 look fields above).
     *  One string field carries face/hat/bag/design without growing the
     *  schema per slot; patched only when it changes. */
    lookAppearance: string;
}
/** Server-side presence entry (lastSeen stays server-side — the schema
 *  carries only what clients render). `connected` is false while the
 *  session waits in the reconnect window. */
export interface Presence {
    accountId: string;
    name: string;
    x: number;
    y: number;
    fd: number;
    fl: number;
    moving: number;
    vehicle: string;
    zone: string;
    lookTop: string;
    lookBottom: string;
    lookSkin: string;
    lookHair: string;
    /** Chibi (2026-12-08): Appearance JSON, mirrored to the schema. */
    lookAppearance: string;
    lastSeen: number;
    connected: boolean;
}
export interface MoveIntent {
    ix: number;
    iy: number;
    run: boolean;
    moving: boolean;
}
export interface ApplyMoveResult {
    x: number;
    y: number;
    moving: boolean;
    mx: number;
    my: number;
    /** The step broke the speed limit and was snapped back. */
    violated: boolean;
    /** 3 violations in 60 s — the room must kick (after saving). */
    kick: boolean;
}
export declare class SharedWorld {
    /** Live presence by sessionId. */
    readonly players: Map<string, Presence>;
    /** Last legal position per session (the snap-back anchor). */
    private lastPos;
    /** Speed-violation timestamps (ms) per session, inside the window. */
    private violations;
    private _moveViolations;
    /** MP4: windowed per-account anomaly counting (1-hour window, flag
     *  at >10/hour — see MoveAnomalyTracker). Keyed by ACCOUNT id, not
     *  session: a reconnect must not reset the count. */
    private anomalyTracker;
    /** Total speed violations this boot (telemetry counter `move_violation`). */
    get moveViolations(): number;
    /** MP4: sustained-violation flags raised so far (copies). The room
     *  passes these into the telemetry snapshot for the mod dashboard. */
    violationFlags(): MoveViolationFlag[];
    /** MP4: violations by one account inside the 1-hour flag window. */
    hourlyViolationCount(accountId: string, nowMs?: number): number;
    private tradeBook;
    /** Live trade sessions by trade id (room-owned, plan §3.1). */
    get trades(): ReadonlyMap<string, TradeSession>;
    /** The live (non-terminal) trade session involving a sessionId, if any. */
    activeTradeFor(sessionId: string): TradeSession | undefined;
    private tradeCtx;
    requestTrade(fromId: string, peerId: string, sims: ReadonlyMap<string, Sim>, notify: TradeNotify): {
        ok: boolean;
        msg: string;
        tradeId?: string;
    };
    acceptTrade(callerId: string, tradeId: string, sims: ReadonlyMap<string, Sim>, notify: TradeNotify): {
        ok: boolean;
        msg: string;
    };
    declineTrade(callerId: string, tradeId: string, sims: ReadonlyMap<string, Sim>, notify: TradeNotify): {
        ok: boolean;
        msg: string;
    };
    offerTrade(callerId: string, tradeId: string, side: unknown, sims: ReadonlyMap<string, Sim>, notify: TradeNotify): {
        ok: boolean;
        msg: string;
    };
    confirmTrade(callerId: string, tradeId: string, sims: ReadonlyMap<string, Sim>, notify: TradeNotify): {
        ok: boolean;
        msg: string;
    };
    cancelTrade(callerId: string, tradeId: string, sims: ReadonlyMap<string, Sim>, notify: TradeNotify): {
        ok: boolean;
        msg: string;
    };
    /** Expire sessions idle for TRADE_TIMEOUT_SEC (room's 1 s tick). */
    expireTrades(sims: ReadonlyMap<string, Sim>, notify: TradeNotify): void;
    /** Disconnect mid-trade (finalizeLeave / reconnect-window expiry):
     *  cancel the session immediately and notify the other side. A player
     *  inside the 30 s reconnect window keeps the session until the window
     *  expires — finalizeLeave is only called then (recorded choice). */
    cancelTradesFor(sessionId: string, sims: ReadonlyMap<string, Sim>, notify: TradeNotify): void;
    private friendBook;
    /** Pending friend requests by recipient account id (room-owned). */
    get friendReqs(): ReadonlyMap<string, PendingFriendReq[]>;
    /** Pending requests for one account (a copy). */
    pendingFriendReqsFor(accountId: string): PendingFriendReq[];
    /** The session id holding an account's presence entry (any connection
     *  state — a reconnect-window seat still has a live sim), if any. */
    sessionForAccount(accountId: string): string | undefined;
    private friendCtx;
    requestFriend(fromId: string, toAccountId: string, sims: ReadonlyMap<string, Sim>, notify: FriendNotify): {
        ok: boolean;
        msg: string;
        reqId?: string;
    };
    acceptFriend(callerId: string, reqId: string, sims: ReadonlyMap<string, Sim>, notify: FriendNotify): {
        ok: boolean;
        msg: string;
    };
    declineFriend(callerId: string, reqId: string, sims: ReadonlyMap<string, Sim>, notify: FriendNotify): {
        ok: boolean;
        msg: string;
    };
    giftPlayer(fromId: string, toAccountId: string, itemId: string, sims: ReadonlyMap<string, Sim>, notify: FriendNotify): {
        ok: boolean;
        msg: string;
        gain?: number;
    };
    sendPlayerDm(fromId: string, toAccountId: string, text: string, sims: ReadonlyMap<string, Sim>, notify: FriendNotify): {
        ok: boolean;
        msg: string;
    };
    /** Rehydrate the book from a joining player's save-side pending list
     *  (S.social.pendingReqs). Expired entries are dropped; the room
     *  resolves sender names. Returns the merged pending list. */
    loadPendingFromSave(accountId: string, saved: {
        from: string;
        at: number;
    }[], resolveName: (accountId: string) => string): PendingFriendReq[];
    /** Expire requests older than FRIEND_REQ_TTL_MS (room's 1 s tick).
     *  Returns the affected recipient account ids. */
    expireFriendReqs(sims: ReadonlyMap<string, Sim>, notify: FriendNotify): string[];
    /** Drop pending requests between two accounts (either direction) —
     *  called when one blocks the other. */
    cancelFriendReqsWith(accountA: string, accountB: string, sims: ReadonlyMap<string, Sim>, notify: FriendNotify): void;
    addPlayer(sessionId: string, accountId: string, name: string, x: number, y: number, look: {
        top?: string;
        bottom?: string;
        skin?: number;
        hair?: number;
    }, zone: string, appearance?: Appearance | null): void;
    removePlayer(sessionId: string): void;
    /** Unexpected drop: keep the entry, mark it still (moving=0) and
     *  disconnected. Dropped for real in removePlayer (finalizeLeave). */
    markDisconnected(sessionId: string): void;
    markConnected(sessionId: string): void;
    /** Re-anchor the last legal position (after an action that legitimately
     *  moves the player, e.g. an importSave load — the only mid-session
     *  position jump the Sim can produce). */
    resyncLastPos(sessionId: string, sim: Sim): void;
    /**
     * Occupied points for a joining player's spawn search: every live
     * player's current position (presence entries, incl. reconnect-window
     * seats) plus every bot/vendor/NPC/thief position in the joining
     * player's own sim at join time (one rosterSnapshot call).
     */
    occupiedPositions(joinSim: Sim): {
        x: number;
        y: number;
    }[];
    /** Spread-out spawn for a fresh character (plan §2.4). Never refuses. */
    findSpawn(joinSim: Sim): {
        x: number;
        y: number;
    };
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
    applyMove(sessionId: string, sim: Sim, intent: MoveIntent, dt: number, accountId?: string): ApplyMoveResult;
    /** Clamp a tap-to-move target to the map bounds and to at most 30
     *  tiles from the player's current position. B4 (G-1.1): in the room
     *  the bounds are the room scene (ROOM.W+2 × ROOM.H+2), not the city
     *  map — the shared clampTapTarget defaults to city bounds. Temple
     *  (2026-12-06): same rule for the hall (HALL.W+2 × HALL.H+2). */
    clampTap(sim: Sim, x: number, y: number): {
        x: number;
        y: number;
    };
    /**
     * Refresh one presence entry from its sim after the movement tick.
     * Facing is derived from the movePlayer ground vector (mx/my) with
     * the same rule the client uses (index.ts stepPrediction): dominant
     * axis wins, left = fd 1 + flipped.
     */
    updatePresence(sessionId: string, sim: Sim, moving: boolean, mx: number, my: number): void;
    /**
     * Mirror the plain presence map into the room schema's `players`
     * MapSchema (create/update in place so Colyseus sends patches, not
     * full replaces; delete entries for sessions that left).
     */
    syncToSchema(map: MapSchema<PlayerPresenceSchema>): void;
}
