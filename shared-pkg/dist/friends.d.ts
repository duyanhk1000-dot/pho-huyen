import { type Result, type Sim } from './simulation.js';
/** Pending friend requests expire this long after creation (wall-clock). */
export declare const FRIEND_REQ_TTL_MS: number;
/** Real-player DM spam cooldown per sender (same as Sim.sendChat). */
export declare const DM_SPAM_MS = 1200;
/** Real-player DM length cap (same as Sim.sendChat). */
export declare const DM_MAX_LEN = 120;
export interface PendingFriendReq {
    id: string;
    /** Requester's account id. */
    from: string;
    /** Requester's display name (server-resolved at creation). */
    fromName: string;
    /** Recipient's account id. */
    to: string;
    /** Wall-clock ms of creation (Date.now() on the server). */
    createdAt: number;
}
/** One live player as the friend machine sees them (presence entry). */
export interface FriendPeerInfo {
    x: number;
    y: number;
    zone: string;
    name: string;
    accountId: string;
    /** False while the session waits in the reconnect window. */
    connected?: boolean;
}
export interface FriendNotify {
    /** Deliver a pending-request message to one session (recipient online). */
    sendFriendReq(toSessionId: string, req: PendingFriendReq): void;
    /** Send a 'note' toast to one session. */
    sendNote(toSessionId: string, msg: string, kind?: 'good' | 'warn'): void;
    /** Deliver a DM 'chat' line to one session. */
    sendDm(toSessionId: string, msg: {
        ch: 'dm';
        who: string;
        txt: string;
    }): void;
    /** The pending list for an account changed — the room persists it into
     *  the recipient's Sim (online) or store save (offline). */
    onPendingChanged?(toAccountId: string): void;
    /** A friend was accepted while the requester was offline — the room
     *  appends the friend id to the requester's store save (their sim is
     *  not loaded, so the book cannot do it). */
    onOfflineFriendAdd?(accountId: string, friendAccountId: string): void;
}
export interface FriendOpCtx {
    sims: ReadonlyMap<string, Sim>;
    peers: ReadonlyMap<string, FriendPeerInfo>;
    /** accountId -> sessionId, connected sessions only (built live from
     *  the room's presence map — a disconnected/reconnect-window seat is
     *  NOT an addressable recipient). */
    sessionsByAccount: ReadonlyMap<string, string>;
    notify: FriendNotify;
    /** ms (injected in tests, Date.now() on the server). */
    now: number;
}
/** Room-owned pending friend requests (plan §4.1). Pure — the room wires
 *  its live presence map + sims + send callbacks in through FriendOpCtx. */
export declare class FriendBook {
    /** Pending requests by RECIPIENT account id. */
    readonly pending: Map<string, PendingFriendReq[]>;
    /** Last real-player DM sent per sender session (spam cooldown). */
    private lastDmMs;
    /** Pending requests for one account (a copy — callers never mutate
     *  the live list through it). */
    pendingFor(accountId: string): PendingFriendReq[];
    private setPending;
    /** Rehydrate from the recipient's save-side list (S.social.pendingReqs
     *  — {from, at}[], no names). Called on join so a request survives a
     *  server restart. Expired entries are dropped, duplicates (same
     *  sender) are merged, and the sender's name is resolved through
     *  resolveName (presence history / store save — the room supplies it).
     *  Returns the merged pending list for the account. */
    loadFromSave(accountId: string, saved: {
        from: string;
        at: number;
    }[], resolveName: (accountId: string) => string, now: number): PendingFriendReq[];
    private findReq;
    private removeReq;
    request(ctx: FriendOpCtx, fromSessionId: string, toAccountId: string): Result<{
        reqId?: string;
    }>;
    accept(ctx: FriendOpCtx, callerSessionId: string, reqId: string): Result;
    decline(ctx: FriendOpCtx, callerSessionId: string, reqId: string): Result;
    /** Drop requests older than FRIEND_REQ_TTL_MS (called from the room's
     *  1 s tick). Returns the affected recipient account ids (the room
     *  persists each one — onPendingChanged already fired per account). */
    expire(ctx: FriendOpCtx): string[];
    /** Drop every pending request between two accounts, in either
     *  direction (called when one blocks the other — a blocked player
     *  must not keep a live request into the blocker's inbox). */
    cancelBetween(accountA: string, accountB: string, ctx: FriendOpCtx): void;
    gift(ctx: FriendOpCtx, fromSessionId: string, toAccountId: string, itemId: string): Result<{
        gain?: number;
    }>;
    sendDm(ctx: FriendOpCtx, fromSessionId: string, toAccountId: string, text: string): Result;
}
