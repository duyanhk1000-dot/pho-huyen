"use strict";
// ============================================================================
// @hanoi-virtual/server — telemetry.ts (P8).
//
// Economy telemetry hooks for the dashboard (plan §8 — the dashboard UI
// itself is a later decision; the DATA must be collected and logged now).
//
// The room wires Sim.onEcon so every ledger posting from every sim flows
// here. Aggregates are per ledger type (the HTML's ECON src/snk keys, e.g.
// 'wage:worker', 'market_sale', 'bank_interest', 'wealth_tax'): money
// created (from = 'SYS'/'MARKET'/'BANK'/'SHOP'/'lottery'...) and money
// spent (to = those sinks), plus market volume and sink totals. The
// snapshot also counts distinct accounts seen this window — as a NUMBER
// only; account ids are never logged or returned.
//
// Everything is metadata: no player names, no item lists, no chat, no
// positions. The periodic log line is JSON so it can be scraped later.
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.EconomyTelemetry = void 0;
/** Ledger sources that CREATE money for a player (the HTML's econ.src). */
const CREATE_SOURCES = new Set(['SYS', 'MARKET', 'BANK', 'SHOP', 'lottery', 'Cậu Ba']);
const SINK_TYPES = new Set(['wealth_tax', 'lottery_ticket', 'donation']);
const MARKET_TYPES = new Set(['market_sale', 'market_buy']);
class EconomyTelemetry {
    constructor() {
        this.created = {};
        this.spent = {};
        this.tax = {};
        this.marketVolume = 0;
        this.sinkTotal = 0;
        this.events = 0;
        this.moveViolations = 0;
        this.tradeVolume = 0;
        this.tradeRollbacks = 0;
        this.minigameAnomalies = 0;
        this.fightWins = 0;
        this.fightLosses = 0;
        this.accountIds = new Set();
        this.sinceMs = Date.now();
    }
    /** MP1: record one movement speed violation (room-side check). */
    recordMoveViolation() {
        this.moveViolations++;
    }
    /** MP2: record one committed P2P trade (gross cash moved, ₫). */
    recordTradeVolume(grossCash) {
        this.tradeVolume += grossCash;
    }
    /** MP2: record one P2P commit rolled back mid-apply. */
    recordTradeRollback() {
        this.tradeRollbacks++;
    }
    /** MP4: record one out-of-range minigame result (Sim onAnomaly /
     *  dispatcher shape refusal). Count only — no value, no identity. */
    recordMinigameAnomaly() {
        this.minigameAnomalies++;
    }
    /** MP4: record one server-rolled fight outcome (genuine roll only). */
    recordFight(win) {
        if (win)
            this.fightWins++;
        else
            this.fightLosses++;
    }
    /** Record one ledger posting (called from Sim.onEcon via the room). */
    record(e, accountId) {
        this.events++;
        if (accountId)
            this.accountIds.add(accountId);
        if (CREATE_SOURCES.has(e.from)) {
            this.created[e.type] = (this.created[e.type] || 0) + e.gross;
        }
        else {
            this.spent[e.type] = (this.spent[e.type] || 0) + e.gross;
        }
        if (e.tax > 0)
            this.tax[e.type] = (this.tax[e.type] || 0) + e.tax;
        if (MARKET_TYPES.has(e.type))
            this.marketVolume += e.gross;
        if (SINK_TYPES.has(e.type))
            this.sinkTotal += e.gross;
    }
    /** Current snapshot (a plain object — safe to JSON-log and to send to a
     *  moderator over the 'telemetry' query). `live` carries the
     *  room-supplied live counts (players online, active trades, review
     *  flags); without it those fields read 0 / []. */
    snapshot(live) {
        return {
            created: { ...this.created },
            spent: { ...this.spent },
            tax: { ...this.tax },
            marketVolume: this.marketVolume,
            sinkTotal: this.sinkTotal,
            events: this.events,
            accounts: this.accountIds.size,
            moveViolations: this.moveViolations,
            tradeVolume: this.tradeVolume,
            tradeRollbacks: this.tradeRollbacks,
            minigameAnomalies: this.minigameAnomalies,
            fightWins: this.fightWins,
            fightLosses: this.fightLosses,
            playersOnline: live?.playersOnline ?? 0,
            tradesActive: live?.tradesActive ?? 0,
            flags: (live?.flags ?? []).map((f) => ({ ...f })),
            sinceMs: this.sinceMs,
        };
    }
}
exports.EconomyTelemetry = EconomyTelemetry;
//# sourceMappingURL=telemetry.js.map