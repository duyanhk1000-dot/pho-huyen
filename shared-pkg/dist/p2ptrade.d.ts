import { type Result, type Sim } from './simulation.js';
/** Max distance (tiles) between the two traders. */
export declare const TRADE_RANGE = 4;
/** Seconds of no activity before a session expires. */
export declare const TRADE_TIMEOUT_SEC = 60;
/** Minimum gap between two accepted outgoing trade requests per player. */
export declare const TRADE_REQ_COOLDOWN_MS = 10000;
export interface TradeSide {
    cash?: number;
    items?: Record<string, number>;
}
export type TradeStatus = 'requested' | 'offered' | 'confirmed' | 'committed' | 'cancelled' | 'expired' | 'failed';
export interface TradeSession {
    id: string;
    /** sessionId of the requester. */
    a: string;
    /** sessionId of the peer. */
    b: string;
    aName: string;
    bName: string;
    aAccount: string;
    bAccount: string;
    offerA: TradeSide;
    offerB: TradeSide;
    confirmedA: boolean;
    confirmedB: boolean;
    status: TradeStatus;
    createdAt: number;
    lastActivityAt: number;
    /** Cached commit outcome (idempotency — a retried commit returns this). */
    result?: {
        ok: boolean;
        msg: string;
    };
}
/** Wire shape of the server→client 'trade' message. */
export interface TradeWire {
    kind: TradeStatus | 'declined';
    tradeId: string;
    a: string;
    b: string;
    aName: string;
    bName: string;
    offerA: TradeSide;
    offerB: TradeSide;
    confirmedA: boolean;
    confirmedB: boolean;
    msg?: string;
    /** Seconds until the session expires (from the server's clock). */
    expiresInSec?: number;
}
/** One live player as the trade machine sees them (presence entry). */
export interface TradePeerInfo {
    x: number;
    y: number;
    zone: string;
    name: string;
    accountId: string;
    /** False while the session waits in the reconnect window. */
    connected?: boolean;
}
export interface TradeNotify {
    /** Send a 'trade' message to one session. */
    sendTrade(toSessionId: string, msg: TradeWire): void;
    /** Send a 'note' toast to one session. */
    sendNote(toSessionId: string, msg: string, kind?: 'good' | 'warn'): void;
    /** Telemetry: a P2P trade committed (gross cash moved, ₫). */
    onTradeCommitted?(grossCash: number): void;
    /** Telemetry: a commit rolled back mid-apply. */
    onTradeRollback?(): void;
}
export interface TradeOpCtx {
    sims: ReadonlyMap<string, Sim>;
    peers: ReadonlyMap<string, TradePeerInfo>;
    notify: TradeNotify;
    /** ms (injected in tests, Date.now() on the server). */
    now: number;
}
export declare function normalizeSide(side: TradeSide | undefined): TradeSide;
export declare function sideIsEmpty(side: TradeSide | undefined): boolean;
/** Human-readable summary of one side's offer (client display). */
export declare function sideSummary(side: TradeSide | undefined): string;
/** Validate one side's offer against the offerer's Sim: shape, hot ban,
 *  holdings (items) and cash incl. the 5% tax on the cash sent. Mirrors
 *  the bot tradeCommit checks (simulation.ts tradeCommit) minus the
 *  fairness rule, the per-bot cooldown and the market-budget cap — none
 *  of those apply to P2P (plan §3.1). */
export declare function validateOfferSide(sim: Sim, side: TradeSide): {
    ok: true;
} | {
    ok: false;
    msg: string;
};
export interface CommitHooks {
    /** Test hook: runs after the final validation, before the apply — lets
     *  the harness mutate holdings in the race window the pre-validation
     *  cannot close, so the rollback path is exercised. */
    onValidated?: () => void;
}
export interface CommitResult {
    ok: boolean;
    msg: string;
    /** True when the commit failed after applying steps and rolled back. */
    rolledBack: boolean;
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
export declare function commitP2PTrade(session: TradeSession, simA: Sim, simB: Sim, hooks?: CommitHooks): CommitResult;
/** Room-owned P2P trade sessions (plan §3.1). Pure — the room wires its
 *  live presence map + sims + send callbacks in through TradeOpCtx. */
export declare class TradeBook {
    readonly trades: Map<string, TradeSession>;
    /** The live (non-terminal) session involving a sessionId, if any. */
    activeFor(sessionId: string): TradeSession | undefined;
    private inRange;
    /** Cancel a session and notify both sides (used when the pair walked
     *  apart mid-trade). The session is dropped from the map. */
    private cancelBoth;
    request(ctx: TradeOpCtx, fromId: string, peerId: string): Result<{
        tradeId?: string;
    }>;
    accept(ctx: TradeOpCtx, callerId: string, tradeId: string): Result;
    decline(ctx: TradeOpCtx, callerId: string, tradeId: string): Result;
    offer(ctx: TradeOpCtx, callerId: string, tradeId: string, side: unknown): Result;
    confirm(ctx: TradeOpCtx, callerId: string, tradeId: string): Result;
    cancel(ctx: TradeOpCtx, callerId: string, tradeId: string): Result;
    /** Expire sessions idle for TRADE_TIMEOUT_SEC (called from the room's
     *  1 s tick). Notifies both sides and drops the session. */
    expire(ctx: TradeOpCtx): void;
    /** Disconnect mid-trade (finalizeLeave / reconnect-window expiry):
     *  cancel the session immediately and notify the OTHER side. A player
     *  inside the 30 s reconnect window keeps the session until the window
     *  expires (finalizeLeave is only called then) — recorded choice. */
    cancelFor(ctx: TradeOpCtx, sessionId: string): void;
}
