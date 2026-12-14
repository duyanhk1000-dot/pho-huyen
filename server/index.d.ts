import { Room, Client } from 'colyseus';
import { Schema, MapSchema } from '@colyseus/schema';
import { type AuthClaims } from './auth.js';
import { type TelemetrySnapshot } from './telemetry.js';
import { PlayerPresenceSchema } from './sharedWorld.js';
export declare class PlayerRoomSchema extends Schema {
    cash: number;
    bank: number;
    locked: number;
    day: number;
    hour: number;
    minute: number;
    clock: number;
    weather: string;
    x: number;
    y: number;
    zone: string;
    zoneName: string;
    hunger: number;
    thirst: number;
    energy: number;
    health: number;
    mood: number;
    hygiene: number;
    stamina: number;
    skills: MapSchema<number, string>;
    inventory: MapSchema<number, string>;
    level: number;
    xp: number;
    fame: number;
    lastDay: number;
    spd: number;
    vehicle: string;
    moving: number;
    ver: number;
    bizOwned: number;
    bizName: string;
    players: MapSchema<PlayerPresenceSchema, string>;
}
export declare class HanoiVirtualRoom extends Room<PlayerRoomSchema> {
    maxClients: number;
    private sims;
    private primary;
    private primaryId;
    private intents;
    private saves;
    private accounts;
    private actionLimiters;
    private queryLimiters;
    private actionCooldowns;
    private idemRings;
    private lastInputAt;
    /** AFK freeze: gameplay input marks the session active and wakes a
     * frozen sim. Bots send tapmove/actions regularly, so they never
     * freeze. */
    private markActivity;
    private telemetry;
    private shared;
    private knownNames;
    private lottoAnnouncedDay;
    private meritBoardCache;
    /** Temple (2026-12-06): the shared merit board, cached ~60s. The
     *  shape { board: [...] } matches the client's openMeritBoard. */
    private meritBoard;
    /** Per-client token-bucket for 'action' messages (lazy-created). */
    private actionLimiter;
    /** Per-client token-bucket for 'query' messages (lazy-created). */
    private queryLimiter;
    /** Per-client per-action cooldowns (lazy-created). */
    private cooldowns;
    /** MP2: targeted 'trade'/'note' sends + trade telemetry hooks for the
     *  SharedWorld trade store. Built per call (closures over this). */
    private tradeNotify;
    /** MP3: targeted 'friendReq'/'note'/'chat' sends + persistence hooks
     *  for the SharedWorld friend store. Built per call (closures over
     *  this). onPendingChanged persists the recipient's pending list into
     *  their live Sim (online) or their store save (offline);
     *  onOfflineFriendAdd appends a friend id to an offline account's
     *  store save (their sim is not loaded when the accept lands). */
    private friendNotify;
    /** MP3: persist one account's pending friend-request list. Online:
     *  write it into the live Sim (the autosave / leave save carries it
     *  to the store). Offline: edit the store save's JSON directly — a
     *  raw edit, NOT a temp-Sim import, so no catch-up or migration runs
     *  against a save whose owner is not here. A failure leaves the
     *  store untouched; the in-memory book still holds the request for
     *  this boot and the next join re-syncs from the book. */
    private syncPendingPersistence;
    /** MP3: append a friend id to an OFFLINE account's store save (raw
     *  JSON edit — same discipline as syncPendingPersistence). Used when
     *  a friend request is accepted while the requester is offline: the
     *  accepter's live sim already has the friendship; without this the
     *  requester's save would not. Best effort: if the store file is
     *  missing or corrupt, the friendship is one-sided until the
     *  requester re-joins (their friendsList is built from their own
     *  save) — logged, not silently swallowed. */
    private addFriendToOfflineSave;
    /** MP3: display name for an account id. Presence history first, then
     *  the account's store save (a friend who has not joined since the
     *  last server restart has no live name yet), then the id itself. */
    private resolveAccountName;
    /** MP3: the friends-panel data for one caller (query 'friendsList').
     *  Player friends resolve names + online state from the room (the
     *  Sim only stores account ids); bot friends resolve from the bot
     *  roster; pending requests come from the FriendBook; nearby players
     *  are live presence entries that are neither friends nor blocked. */
    private buildFriendsList;
    /** MP4: telemetry snapshot with the room's live counts filled in
     *  (players online, active trades, review flags). Public so the
     *  mod-dashboard HTTP handler (module scope, below) can serve it. */
    telemetrySnapshot(): TelemetrySnapshot;
    /** Drop a session's per-client hardening state (on final leave). */
    private dropSessionState;
    onCreate(_options: any): void;
    onAuth(client: Client, options?: any): Promise<AuthClaims>;
    onJoin(client: Client, options?: any): void;
    onLeave(client: Client, consented?: boolean): Promise<void>;
    /** Save + remove one session (consented leave, expired reconnect
     *  window, or room dispose). Idempotent: a second call for the same
     *  session is a no-op. */
    private finalizeLeave;
    /** P7: autosave every client sim to the store + mirror to the caller. */
    private autosaveAll;
    onDispose(): void;
    private syncState;
    /** HUD fix (2026-12-03): send one client its OWN hud snapshot
     *  (Sim.hudSnapshot) — targeted, never broadcast, so a player's money
     *  is never visible to another client. Called 1 Hz from the tick, right
     *  after the caller's actions, and on join/reconnect. */
    private sendOwnHud;
}
