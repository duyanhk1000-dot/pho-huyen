import { type Sim, type TradeNotify, type FriendNotify } from '@hanoi-virtual/shared';
import type { SharedWorld } from './sharedWorld.js';
export interface ActionHooks {
    /** Send one message to the calling client only. */
    sendToCaller(msg: unknown): void;
    /** Schedule a DM reply: after delayMs the room calls sim.chatReply(peerId)
     * and delivers it to the caller only (see the sendChat special case). */
    scheduleChatReply(peerId: string, delayMs: number): void;
}
export interface ActionReply {
    ok: boolean;
    msg: string;
    data?: unknown;
}
export interface ActionContext {
    /** Account id of the caller (auth token sub, or the fresh id issued at
     *  join). Passed through to post-save hooks; unused by the Sim today. */
    accountId?: string;
    /** True when the caller is a moderator (token role 'mod' or VH_MODS
     *  allowlist). Gates MOD_ONLY_ACTIONS + the 'telemetry' query. */
    isMod?: boolean;
    /** MP2: room context for the P2P trade actions (TRADE_ACTIONS). The
     *  trade sessions live in the room's SharedWorld, NOT in the Sim —
     *  the dispatcher routes these actions there instead of calling a
     *  Sim method. */
    trade?: TradeActionContext;
    /** MP3: room context for the cross-player friend/gift actions
     *  (FRIEND_ACTIONS), the real-player DM branch of sendChat, and the
     *  acc_ validation of block/unblock. The pending requests live in
     *  the room's SharedWorld, NOT in the Sim. */
    social?: SocialActionContext;
    /** Temple (2026-12-06): room context for enterHall — the hall seat
     *  (one of 16 cushions) is a room fact, so the dispatcher routes
     *  enterHall here instead of calling a Sim method. */
    hall?: HallActionContext;
    /** MP4: called with a server-rolled crime outcome AFTER the Sim has
     *  applied it (fight only — the room counts wins/losses in
     *  telemetry). Called only for genuine rolls, never for refusals. */
    onServerRoll?: (action: string, outcome: boolean) => void;
    /** MP4: called when a client-supplied result fails shape validation
     *  here (e.g. a malformed finishShift res). The room counts it in
     *  telemetry (`minigameAnomalies`). */
    onAnomaly?: (kind: string) => void;
}
/** Room context a cross-player social action needs (supplied by the
 *  room per call). */
export interface SocialActionContext {
    /** The caller's session id. */
    sessionId: string;
    /** The room's SharedWorld (owns the FriendBook). */
    shared: SharedWorld;
    /** All live sims, keyed by sessionId (for the two-sided gift/accept). */
    sims: ReadonlyMap<string, Sim>;
    /** Targeted 'friendReq'/'note'/'chat' sends + persistence hooks. */
    notify: FriendNotify;
    /** True when the account id belongs to a real account (online now,
     *  or with a save in the store) — used to refuse made-up acc_ ids. */
    resolveAccount: (accountId: string) => boolean;
}
/** Room context a P2P trade action needs (supplied by the room per call). */
export interface TradeActionContext {
    /** The caller's session id. */
    sessionId: string;
    /** The room's SharedWorld (owns the TradeBook). */
    shared: SharedWorld;
    /** All live sims, keyed by sessionId (for the commit's two sims). */
    sims: ReadonlyMap<string, Sim>;
    /** Targeted 'trade'/'note' sends + trade telemetry hooks. */
    notify: TradeNotify;
}
/** Room context the temple hall entry needs (supplied by the room per
 *  call). The 16-cushion cap is a ROOM fact — one Sim cannot see the
 *  other live sims — so enterHall is routed here, not to a Sim method. */
export interface HallActionContext {
    /** The caller's session id. */
    sessionId: string;
    /** All live sims, keyed by sessionId (for the taken-cushion scan). */
    sims: ReadonlyMap<string, Sim>;
}
/** Seat the caller's sim on a free hall cushion (shared/world HALL).
 *  Exported so the room's join re-seat can reuse it (a save that reloads
 *  into the hall must not share a cushion with a player already seated).
 *  Returns the cushion index, or -1 when the hall is full. The caller
 *  must already be standing at the temple (Z25, city scene) — or, for
 *  the re-seat path, already in the hall. */
export declare function seatInHall(sim: Sim, sims: ReadonlyMap<string, Sim>, sessionId: string): number;
export declare function dispatchAction(sim: Sim, name: string, payload: Record<string, unknown>, hooks: ActionHooks, ctx?: ActionContext): ActionReply;
export interface QueryExtra {
    /** P8: returns the room's economy-telemetry snapshot (for the mod-gated
     *  'telemetry' query). The Sim does not own this data. */
    telemetry?: () => unknown;
    /** P8: true when the caller is a moderator. */
    isMod?: boolean;
    /** MP3: returns the caller's friends-panel data (player friends +
     *  bot friends + pending requests + nearby players) — server-built
     *  from the Sim + the room's presence map (the Sim only stores
     *  account ids, not names or online state). */
    friendsList?: () => unknown;
    /** Temple (2026-12-06): returns the shared merit board (top donors)
     *  — server-built from the save store, like friendsList. */
    meritBoard?: () => unknown;
}
export declare function dispatchQuery(sim: Sim, name: string, payload: Record<string, unknown>, extra?: QueryExtra): unknown;
/** Bot display name for a DM peer (the room needs it when delivering a
 * scheduled chatReply to the caller). */
export declare function botName(peerId: string): string | null;
