export interface EconEvent {
    type: string;
    gross: number;
    tax: number;
    from: string;
    to: string;
}
export interface TelemetrySnapshot {
    /** Money created per ledger type (gross, ₫). */
    created: Record<string, number>;
    /** Money spent per ledger type (gross, ₫). */
    spent: Record<string, number>;
    /** Tax collected per ledger type (₫). */
    tax: Record<string, number>;
    /** Market volume: gross of market_sale + market_buy (₫). */
    marketVolume: number;
    /** Late-game sink totals: wealth tax + lottery tickets + donations (₫). */
    sinkTotal: number;
    /** Total ledger postings recorded this window. */
    events: number;
    /** Distinct accounts seen this window (count only — ids never leave). */
    accounts: number;
    /** MP1: movement speed violations (count only — no names/positions). */
    moveViolations: number;
    /** MP2: P2P trade volume — gross cash moved by committed trades (₫). */
    tradeVolume: number;
    /** MP2: P2P trade commits rolled back mid-apply (count only). */
    tradeRollbacks: number;
    /** MP4: out-of-range minigame results refused/clamped (count only). */
    minigameAnomalies: number;
    /** MP4: server-rolled fight outcomes (genuine rolls only — a safe-zone
     *  refusal is neither a win nor a loss). */
    fightWins: number;
    fightLosses: number;
    /** MP4: players currently online (presence entries, supplied by the
     *  room at snapshot time — the telemetry object itself owns no room). */
    playersOnline: number;
    /** MP4: live (non-terminal) P2P trade sessions (room-supplied). */
    tradesActive: number;
    /** MP4: sustained-violation flags for mod review (account id + counts
     *  only — no names, no positions; the list is mod-gated with the rest
     *  of the snapshot). Room-supplied at snapshot time. */
    flags: {
        accountId: string;
        violations: number;
        firstAt: number;
        lastAt: number;
    }[];
    /** Unix ms when this window started. */
    sinceMs: number;
}
export declare class EconomyTelemetry {
    private created;
    private spent;
    private tax;
    private marketVolume;
    private sinkTotal;
    private events;
    private moveViolations;
    private tradeVolume;
    private tradeRollbacks;
    private minigameAnomalies;
    private fightWins;
    private fightLosses;
    private readonly accountIds;
    private readonly sinceMs;
    /** MP1: record one movement speed violation (room-side check). */
    recordMoveViolation(): void;
    /** MP2: record one committed P2P trade (gross cash moved, ₫). */
    recordTradeVolume(grossCash: number): void;
    /** MP2: record one P2P commit rolled back mid-apply. */
    recordTradeRollback(): void;
    /** MP4: record one out-of-range minigame result (Sim onAnomaly /
     *  dispatcher shape refusal). Count only — no value, no identity. */
    recordMinigameAnomaly(): void;
    /** MP4: record one server-rolled fight outcome (genuine roll only). */
    recordFight(win: boolean): void;
    /** Record one ledger posting (called from Sim.onEcon via the room). */
    record(e: EconEvent, accountId: string): void;
    /** Current snapshot (a plain object — safe to JSON-log and to send to a
     *  moderator over the 'telemetry' query). `live` carries the
     *  room-supplied live counts (players online, active trades, review
     *  flags); without it those fields read 0 / []. */
    snapshot(live?: {
        playersOnline?: number;
        tradesActive?: number;
        flags?: {
            accountId: string;
            violations: number;
            firstAt: number;
            lastAt: number;
        }[];
    }): TelemetrySnapshot;
}
