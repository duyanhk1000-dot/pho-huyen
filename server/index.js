"use strict";
// ============================================================================
// @hanoi-virtual/server - Colyseus 0.15 room + bootstrap
// (NewLife's proven 0.15 shape: Server + WebSocketTransport + http server.)
//
// P1: one Sim instance per joined client (P0 shared one module-level state
// between all clients). The room ticks every client's sim each second and
// mirrors the FIRST client's sim into the room schema (the schema is still
// single-player-shaped in P1 — per-player schema/patch routing is P8).
//   - The room calls the shared sim only; it keeps NO tick/hourly/daily
//     logic of its own (the P0 mini-sim is gone).
//   - No message handler in this file moves money. 'action' is still
//     refused — P2+ wires real actions.
//   - Notes from any sim broadcast to the whole room in P1 (per-client
//     routing is P8).
// P6 (worker A): 'action'/'query' route through the dispatcher
// (./actions.ts, driven by ACTION_DEFS/QUERY_DEFS); movement intents
// ('move'/'tapmove') are applied to the calling client's sim every 100ms
// via Sim.movePlayer; the schema mirrors spd/vehicle/moving; a 'world'
// snapshot (primary sim's rosterSnapshot) broadcasts every 100ms (10 Hz).
// Raised from 500ms (2 Hz) 2026-12-01: at 2 Hz each NPC's target jumped
// ~2.2 tiles per update and the client lerp (k=dt*8) turned that into a
// fast lunge + slow decay every 500ms — still pulsatile ("giật cục").
// P8 (multiplayer hardening):
//   - Auth: onAuth verifies a JWT (self-issued by default, or a Supabase
//     Auth token in VH_AUTH_MODE=supabase); verified logins resume their
//     account (SaveStore key = account id, NOT the player name — P7's
//     name-keyed store let two players share one save). Anonymous guests
//     still join as a fresh account. 'welcome' carries a fresh token the
//     client stores in localStorage.
//   - Room capacity: maxClients from config (default 50 — the user's locked
//     NewLife CityRoom number), configurable via VH_MAX_CLIENTS.
//   - Per-client rate limits (token buckets, shared/ratelimit.ts) on
//     'action' and 'query'; per-action cooldowns (fight: 8s, mirrors the
//     HTML minigame duration); idempotency dedup on action messages
//     (last 200 idem keys per session, cached replies replayed).
//   - Mod gating: modReport/modUgc + the 'telemetry' query require a mod
//     account (token role 'mod' or VH_MODS allowlist).
//   - tradeCommit/reportPlayer resolve their bot server-side (see
//     actions.ts) — no client-supplied bot object is ever trusted.
//   - Reconnect: onLeave with an unexpected drop holds the sim for
//     VH_RECONNECT_SEC (default 30) via allowReconnection; a client that
//     comes back gets 'welcome' (resumed) + 'saved' mirror + syncState.
//     A consented leave (room.leave()) skips the window and saves at once.
//   - Economy telemetry: every Sim ledger posting flows through onEcon
//     into a room-wide EconomyTelemetry (metadata only); a summary is
//     logged every VH_TELEMETRY_SEC and served to mods via the
//     'telemetry' query. The dashboard UI is a later decision.
//   - Restart recovery: SaveStore.verifyAll() runs at boot and logs the
//     store's health; joins load from live/.bak exactly as in P7.
// MP1 (shared world):
//   - SharedWorld (./sharedWorld.ts): room-owned presence map (players
//     keyed by sessionId, mirrored into the schema `players` MapSchema
//     every 100 ms tick) + room-side movement validation (speed check,
//     snap-back, 3 violations/60 s → kick, save first). The client's
//     OWN presence entry is its authoritative position (welcome carries
//     sessionId + the assigned spawn x/y); state.x/state.y still mirror
//     the primary sim for the HUD only.
//   - Spread-out spawn: fresh characters get findFreeSpawn (ring search
//     around the Z20 centre (8.5, 31.5), ≥1.0 tile from every live player
//     and every bot/vendor/NPC/thief in the joining sim). Loaded saves
//     keep their saved position.
// MP2 (P2P trade, plan §3):
//   - SharedWorld owns the TradeBook (pure machine in
//     shared/src/p2ptrade.ts): requested → offered → confirmed →
//     committed | cancelled | expired | failed. tradeReq is rate-limited
//     to 1/10 s (ActionCooldowns); proximity (4 tiles) is enforced on
//     request and re-checked on every later trade action (walk away → the
//     session is cancelled on the next action). Commit is atomic and
//     synchronous (no awaits) with a tested rollback path; 5% tax on the
//     cash each side sends (locked, same as bot trade); no fairness rule,
//     no per-trade cooldown, no market-budget cap. Nothing is escrowed
//     before commit. Disconnect mid-trade cancels the session in
//     finalizeLeave and notifies the other side; a player in the 30 s
//     reconnect window keeps the session until the window expires.
// MP3 (cross-player friends + gifts + DM, plan §4):
//   - SharedWorld owns the FriendBook (pure machine in
//     shared/src/friends.ts): pending friend requests keyed by recipient
//     account id, 24 h wall-clock expiry, delivered on join via `welcome`
//     (pendingReqs) + a live 'friendReq' message + a note when online.
//     Pending requests persist in the recipient's save
//     (S.social.pendingReqs) — synced to the live sim when online, to
//     the store file (raw JSON edit) when offline. Accept updates BOTH
//     sims' friends[] (offline requester: their store save). Gift moves
//     the item (Sim.giftPlayerGive/Receive: friends only, hoa/gau only,
//     2/day, +10/+14 both sides, ledger gift_out/gift_in) and needs the
//     recipient online. Real-player DM routes through the friend store
//     (sendChat ch:'dm' + acc_ peerId); blocked players' DMs, trade
//     requests and friend requests are refused. block/unblock accept
//     acc_ ids (unknown ids refused); blocking unfriends + drops pending
//     requests between the two. Dating/contest stay bot-only.
// ============================================================================
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HanoiVirtualRoom = exports.PlayerRoomSchema = void 0;
const node_http_1 = __importDefault(require("node:http"));
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const node_zlib_1 = __importDefault(require("node:zlib"));
const colyseus_1 = require("colyseus");
const ws_transport_1 = require("@colyseus/ws-transport");
const schema_1 = require("@colyseus/schema");
const shared_1 = require("@hanoi-virtual/shared");
const actions_js_1 = require("./actions.js");
const saveStore_js_1 = require("./saveStore.js");
const supabaseSaves_js_1 = require("./supabaseSaves.js");
const mineStore_js_1 = require("./mineStore.js");
const config_js_1 = require("./config.js");
const auth_js_1 = require("./auth.js");
const telemetry_js_1 = require("./telemetry.js");
const sharedWorld_js_1 = require("./sharedWorld.js");
// P8: all hardening knobs (see config.ts). Read once at module load —
// the server is a fresh process per boot, so env changes need a restart.
const CONFIG = (0, config_js_1.loadConfig)();
const PORT = Number(process.env.PORT || process.env.SERVER_PORT || 2567);
// P7: server autosave cadence (seconds). The HTML autosaves every 20 real
// seconds of play (GAME.saveT > 20); the room mirrors that. Overridable
// for smoke tests (VH_AUTOSAVE_SEC=2) so the autosave does not need a 20s
// wait to be observed.
const AUTOSAVE_SEC = Math.max(1, Number(process.env.VH_AUTOSAVE_SEC || 20));
// P8: idempotency dedup ring size — how many recent action idem keys are
// kept per session (a replayed key returns the cached reply).
const IDEM_RING = 200;
// AFK freeze (user decision 2026-12-03): no gameplay input for this long
// freezes the survival decay (the client also sends 'away' at once on
// visibilitychange and after the same idle span — this is the server-side
// backstop for a client that never reports).
const AFK_IDLE_MS = 5 * 60 * 1000;
// ── Room state (schema 2.0 API: maps are @type({ map: 'number' })) ──────────
class PlayerRoomSchema extends schema_1.Schema {
    constructor() {
        super(...arguments);
        this.cash = 0;
        this.bank = 0;
        // Anti-clone (2026-12-03): the locked-money pool (total over cash+bank).
        // The client derives cashLocked = min(locked, cash) and
        // bankLocked = locked − cashLocked, for the HUD 🔒 badge.
        this.locked = 0;
        this.day = 1;
        this.hour = 7;
        this.minute = 0;
        this.clock = 0;
        this.weather = 'sun';
        this.x = 0;
        this.y = 0;
        this.zone = 'Z20';
        this.zoneName = '';
        this.hunger = 88;
        this.thirst = 88;
        this.energy = 95;
        this.health = 100;
        this.mood = 75;
        this.hygiene = 85;
        this.stamina = 100;
        this.skills = new schema_1.MapSchema();
        this.inventory = new schema_1.MapSchema();
        this.level = 1;
        this.xp = 0;
        this.fame = 0;
        this.lastDay = 0;
        // P6: movement mirror — speed multiplier, current vehicle, moving flag
        // (0/1). The client predictor uses spd to run the same moveStep math.
        this.spd = 1;
        this.vehicle = '';
        this.moving = 0;
        this.ver = 9; // save version of the mirrored sim (P1)
        // Phase 9: the player's own shop (lot1 rule, HTML L3349) — mirrored
        // from the primary sim so the client can show the owned shop name on
        // the lot1 plate instead of 'Mặt bằng số 1'.
        this.bizOwned = 0;
        this.bizName = '';
        // MP1: presence map — one PlayerPresenceSchema per joined session,
        // keyed by sessionId. The client's OWN entry is its authoritative
        // position (see sharedWorld.ts); state.x/state.y above stay the
        // primary-sim mirror for the HUD and must NOT be used for movement.
        this.players = new schema_1.MapSchema();
    }
}
exports.PlayerRoomSchema = PlayerRoomSchema;
__decorate([
    (0, schema_1.type)('number')
], PlayerRoomSchema.prototype, "cash", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerRoomSchema.prototype, "bank", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerRoomSchema.prototype, "locked", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerRoomSchema.prototype, "day", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerRoomSchema.prototype, "hour", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerRoomSchema.prototype, "minute", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerRoomSchema.prototype, "clock", void 0);
__decorate([
    (0, schema_1.type)('string')
], PlayerRoomSchema.prototype, "weather", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerRoomSchema.prototype, "x", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerRoomSchema.prototype, "y", void 0);
__decorate([
    (0, schema_1.type)('string')
], PlayerRoomSchema.prototype, "zone", void 0);
__decorate([
    (0, schema_1.type)('string')
], PlayerRoomSchema.prototype, "zoneName", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerRoomSchema.prototype, "hunger", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerRoomSchema.prototype, "thirst", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerRoomSchema.prototype, "energy", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerRoomSchema.prototype, "health", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerRoomSchema.prototype, "mood", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerRoomSchema.prototype, "hygiene", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerRoomSchema.prototype, "stamina", void 0);
__decorate([
    (0, schema_1.type)({ map: 'number' })
], PlayerRoomSchema.prototype, "skills", void 0);
__decorate([
    (0, schema_1.type)({ map: 'number' })
], PlayerRoomSchema.prototype, "inventory", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerRoomSchema.prototype, "level", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerRoomSchema.prototype, "xp", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerRoomSchema.prototype, "fame", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerRoomSchema.prototype, "lastDay", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerRoomSchema.prototype, "spd", void 0);
__decorate([
    (0, schema_1.type)('string')
], PlayerRoomSchema.prototype, "vehicle", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerRoomSchema.prototype, "moving", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerRoomSchema.prototype, "ver", void 0);
__decorate([
    (0, schema_1.type)('number')
], PlayerRoomSchema.prototype, "bizOwned", void 0);
__decorate([
    (0, schema_1.type)('string')
], PlayerRoomSchema.prototype, "bizName", void 0);
__decorate([
    (0, schema_1.type)({ map: sharedWorld_js_1.PlayerPresenceSchema })
], PlayerRoomSchema.prototype, "players", void 0);
class HanoiVirtualRoom extends colyseus_1.Room {
    constructor() {
        super(...arguments);
        // P8: room capacity from config (default 50 — the user's locked NewLife
        // CityRoom maxClients; VH_MAX_CLIENTS overrides).
        this.maxClients = CONFIG.maxClients;
        // One authoritative sim per client (P1). The room schema mirrors the
        // first client's sim (see syncState) until P8 gives each client their own
        // schema/patch channel.
        this.sims = new Map();
        this.primary = null;
        this.primaryId = null;
        // Per-client movement intents ('move' messages) + last moving flag.
        this.intents = new Map();
        // P7: per-account server save store (file-backed, atomic + backup).
        this.saves = new saveStore_js_1.SaveStore();
        // P8: sessionId -> account record. The key is the ACCOUNT ID from the
        // auth token (auth.ts), NOT the player name — two players with the same
        // name no longer share one store file. `isMod` gates modReport/modUgc +
        // the 'telemetry' query (token role 'mod' or VH_MODS allowlist).
        this.accounts = new Map();
        // P8: per-client hardening state — rate-limit buckets, per-action
        // cooldowns (fight), and the idempotency dedup rings (last 200 action
        // idem keys per session with their cached replies).
        this.actionLimiters = new Map();
        this.queryLimiters = new Map();
        this.actionCooldowns = new Map();
        this.idemRings = new Map();
        // AFK freeze (user decision 2026-12-03): wall-clock ms of the last
        // gameplay input per session (tapmove / joystick / any non-'away'
        // action). Queries and pings deliberately do NOT update it — the
        // client polls HUD/farm on its own, so counting them would make the
        // idle backstop unreachable.
        this.lastInputAt = new Map();
        // P8: room-wide economy telemetry (Sim.onEcon feeds it; see telemetry.ts).
        this.telemetry = new telemetry_js_1.EconomyTelemetry();
        // MP1: room-owned shared world — presence map + movement validation.
        this.shared = new sharedWorld_js_1.SharedWorld();
        // MP3: last-known display name per account id (presence history).
        // The Sim only stores account ids for player friends, so the
        // friends panel resolves names here first, then from the account's
        // store save, then falls back to the account id itself.
        this.knownNames = new Map();
        // Xổ số (2026-12-03): the last game day whose 19h draw was announced
        // to the room. Each Sim has its own clock and crosses 19h at a
        // different real time, but the draw numbers are day-seeded (identical
        // for all players) — so the room announces each day's draw ONCE (the
        // first Sim to draw it) and swallows the rest. 0 = none announced yet.
        this.lottoAnnouncedDay = 0;
        // Temple (2026-12-06): cached merit board (top donors) — the save-dir
        // scan runs at most once per 60s, never per query.
        this.meritBoardCache = null;
    }
    /** AFK freeze: gameplay input marks the session active and wakes a
     * frozen sim. Bots send tapmove/actions regularly, so they never
     * freeze. */
    markActivity(sessionId) {
        this.lastInputAt.set(sessionId, Date.now());
        const sim = this.sims.get(sessionId);
        if (sim?.away())
            sim.setAway(false);
    }
    /** Temple (2026-12-06): the shared merit board, cached ~60s. The
     *  shape { board: [...] } matches the client's openMeritBoard. */
    meritBoard() {
        const now = Date.now();
        if (!this.meritBoardCache || now - this.meritBoardCache.at > 60000) {
            this.meritBoardCache = { at: now, board: this.saves.meritBoard(10) };
        }
        return { board: this.meritBoardCache.board };
    }
    /** Per-client token-bucket for 'action' messages (lazy-created). */
    actionLimiter(sessionId) {
        let l = this.actionLimiters.get(sessionId);
        if (!l) {
            l = new shared_1.RateLimiter({ burst: CONFIG.actionBurst, refillPerSec: CONFIG.actionRatePerSec });
            this.actionLimiters.set(sessionId, l);
        }
        return l;
    }
    /** Per-client token-bucket for 'query' messages (lazy-created). */
    queryLimiter(sessionId) {
        let l = this.queryLimiters.get(sessionId);
        if (!l) {
            l = new shared_1.RateLimiter({ burst: CONFIG.queryBurst, refillPerSec: CONFIG.queryRatePerSec });
            this.queryLimiters.set(sessionId, l);
        }
        return l;
    }
    /** Per-client per-action cooldowns (lazy-created). */
    cooldowns(sessionId) {
        let c = this.actionCooldowns.get(sessionId);
        if (!c) {
            // MP2: tradeReq — one outgoing trade request per 10 s per player
            // (plan §3.1). Recorded only after a SUCCESSFUL dispatch (room
            // convention, same as fight) — a refused request does not start it.
            c = new shared_1.ActionCooldowns({ fight: CONFIG.fightCooldownMs, tradeReq: shared_1.TRADE_REQ_COOLDOWN_MS });
            this.actionCooldowns.set(sessionId, c);
        }
        return c;
    }
    /** MP2: targeted 'trade'/'note' sends + trade telemetry hooks for the
     *  SharedWorld trade store. Built per call (closures over this). */
    tradeNotify() {
        return {
            sendTrade: (toSessionId, payload) => {
                const c = this.clients.find((x) => x.sessionId === toSessionId);
                if (c)
                    c.send('trade', payload);
            },
            sendNote: (toSessionId, msg, kind) => {
                const c = this.clients.find((x) => x.sessionId === toSessionId);
                if (c)
                    c.send('note', { msg, kind: kind ?? 'good' });
            },
            onTradeCommitted: (gross) => this.telemetry.recordTradeVolume(gross),
            onTradeRollback: () => this.telemetry.recordTradeRollback(),
        };
    }
    /** MP3: targeted 'friendReq'/'note'/'chat' sends + persistence hooks
     *  for the SharedWorld friend store. Built per call (closures over
     *  this). onPendingChanged persists the recipient's pending list into
     *  their live Sim (online) or their store save (offline);
     *  onOfflineFriendAdd appends a friend id to an offline account's
     *  store save (their sim is not loaded when the accept lands). */
    friendNotify() {
        return {
            sendFriendReq: (toSessionId, req) => {
                const c = this.clients.find((x) => x.sessionId === toSessionId);
                if (c)
                    c.send('friendReq', req);
            },
            sendNote: (toSessionId, msg, kind) => {
                const c = this.clients.find((x) => x.sessionId === toSessionId);
                if (c)
                    c.send('note', { msg, kind: kind ?? 'good' });
            },
            sendDm: (toSessionId, msg) => {
                const c = this.clients.find((x) => x.sessionId === toSessionId);
                if (c)
                    c.send('chat', msg);
            },
            onPendingChanged: (accountId) => this.syncPendingPersistence(accountId),
            onOfflineFriendAdd: (accountId, friendId) => this.addFriendToOfflineSave(accountId, friendId),
        };
    }
    /** MP3: persist one account's pending friend-request list. Online:
     *  write it into the live Sim (the autosave / leave save carries it
     *  to the store). Offline: edit the store save's JSON directly — a
     *  raw edit, NOT a temp-Sim import, so no catch-up or migration runs
     *  against a save whose owner is not here. A failure leaves the
     *  store untouched; the in-memory book still holds the request for
     *  this boot and the next join re-syncs from the book. */
    syncPendingPersistence(accountId) {
        const reqs = this.shared.pendingFriendReqsFor(accountId).map((r) => ({
            from: r.from,
            at: r.createdAt,
        }));
        const sessionId = this.shared.sessionForAccount(accountId);
        const sim = sessionId ? this.sims.get(sessionId) : undefined;
        if (sim) {
            const st = sim.getState();
            if (st)
                st.social.pendingReqs = reqs;
            return;
        }
        try {
            const loaded = this.saves.load(accountId);
            if (!loaded)
                return;
            const data = JSON.parse(loaded.json);
            if (!data || typeof data !== 'object')
                return;
            let social = data.social;
            if (!social || typeof social !== 'object') {
                social = { friends: [], blocked: [], rel: {} };
                data.social = social;
            }
            social.pendingReqs = reqs;
            this.saves.save(accountId, JSON.stringify(data));
        }
        catch {
            // Leave the store untouched (see above).
        }
    }
    /** MP3: append a friend id to an OFFLINE account's store save (raw
     *  JSON edit — same discipline as syncPendingPersistence). Used when
     *  a friend request is accepted while the requester is offline: the
     *  accepter's live sim already has the friendship; without this the
     *  requester's save would not. Best effort: if the store file is
     *  missing or corrupt, the friendship is one-sided until the
     *  requester re-joins (their friendsList is built from their own
     *  save) — logged, not silently swallowed. */
    addFriendToOfflineSave(accountId, friendAccountId) {
        try {
            const loaded = this.saves.load(accountId);
            if (!loaded) {
                console.log(`[friends] no store save for ${accountId} — offline friend add skipped`);
                return;
            }
            const data = JSON.parse(loaded.json);
            if (!data || typeof data !== 'object')
                return;
            let social = data.social;
            if (!social || typeof social !== 'object') {
                social = { friends: [], blocked: [], rel: {} };
                data.social = social;
            }
            const friends = Array.isArray(social.friends) ? [...social.friends] : [];
            if (!friends.includes(friendAccountId))
                friends.push(friendAccountId);
            social.friends = friends;
            this.saves.save(accountId, JSON.stringify(data));
        }
        catch (e) {
            console.error(`[friends] offline friend add failed for ${accountId}:`, e);
        }
    }
    /** MP3: display name for an account id. Presence history first, then
     *  the account's store save (a friend who has not joined since the
     *  last server restart has no live name yet), then the id itself. */
    resolveAccountName(accountId) {
        const known = this.knownNames.get(accountId);
        if (known)
            return known;
        try {
            const loaded = this.saves.load(accountId);
            if (loaded) {
                const data = JSON.parse(loaded.json);
                if (typeof data.name === 'string' && data.name) {
                    this.knownNames.set(accountId, data.name);
                    return data.name;
                }
            }
        }
        catch {
            // Fall through to the id.
        }
        return accountId;
    }
    /** MP3: the friends-panel data for one caller (query 'friendsList').
     *  Player friends resolve names + online state from the room (the
     *  Sim only stores account ids); bot friends resolve from the bot
     *  roster; pending requests come from the FriendBook; nearby players
     *  are live presence entries that are neither friends nor blocked. */
    buildFriendsList(sessionId, accountId) {
        const sim = this.sims.get(sessionId);
        if (!sim)
            return { ok: false, msg: 'Bạn chưa vào phòng.' };
        const st = sim.getState();
        if (!st)
            return { ok: false, msg: 'State not initialized' };
        const players = [];
        const bots = [];
        for (const id of st.social.friends) {
            if (id.startsWith('acc_')) {
                const sess = this.shared.sessionForAccount(id);
                const entry = sess ? this.shared.players.get(sess) : undefined;
                const online = !!entry?.connected;
                players.push({
                    accountId: id,
                    name: this.resolveAccountName(id),
                    online,
                    ...(online && sess ? { sessionId: sess } : {}),
                    relTitle: sim.relTitle(id),
                    score: sim.rel(id).score,
                });
            }
            else {
                const b = shared_1.BOTS.find((x) => x.id === id);
                if (b)
                    bots.push({ id, name: b.name, relTitle: sim.relTitle(id), score: sim.rel(id).score });
            }
        }
        const pending = this.shared.pendingFriendReqsFor(accountId).map((r) => ({
            id: r.id,
            from: r.from,
            fromName: r.fromName,
            createdAt: r.createdAt,
        }));
        const nearby = [];
        const me = this.shared.players.get(sessionId);
        for (const [sessId, p] of this.shared.players) {
            if (sessId === sessionId || !p.connected)
                continue;
            if (st.social.friends.includes(p.accountId))
                continue;
            if (st.social.blocked.includes(p.accountId))
                continue;
            nearby.push({
                accountId: p.accountId,
                sessionId: sessId,
                name: p.name,
                dist: me ? Math.hypot(p.x - me.x, p.y - me.y) : 0,
            });
        }
        return { players, bots, pending, nearby };
    }
    /** MP4: telemetry snapshot with the room's live counts filled in
     *  (players online, active trades, review flags). Public so the
     *  mod-dashboard HTTP handler (module scope, below) can serve it. */
    telemetrySnapshot() {
        let playersOnline = 0;
        for (const p of this.shared.players.values())
            if (p.connected)
                playersOnline++;
        return this.telemetry.snapshot({
            playersOnline,
            tradesActive: this.shared.trades.size,
            flags: this.shared.violationFlags(),
        });
    }
    /** Drop a session's per-client hardening state (on final leave). */
    dropSessionState(sessionId) {
        this.actionLimiters.delete(sessionId);
        this.queryLimiters.delete(sessionId);
        this.actionCooldowns.delete(sessionId);
        this.idemRings.delete(sessionId);
    }
    onCreate(_options) {
        // MP4: the mod-dashboard HTTP handler (module scope, below) serves
        // telemetry from the live room instance; onCreate is where the room
        // exists, so it registers itself here.
        liveRoom = this;
        // NOTE: must use setState(), NOT `this.state = ...` — setState() swaps
        // the serializer from NoneSerializer to SchemaSerializer; a direct
        // assignment leaves getFullState() returning null and the first join
        // crashes with "bytes is not iterable".
        this.setState(new PlayerRoomSchema());
        this.onMessage('ping', (client, _data) => {
            client.send('pong', { t: Date.now() });
        });
        // P6: actions route through the dispatcher (./actions.ts), driven by
        // ACTION_DEFS/QUERY_DEFS + cleanArgs — no hand-written switch, no
        // client-supplied amounts. Replies go to the caller only.
        // P8 hardening, in order: (1) per-client action rate limit (token
        // bucket); (2) idempotency dedup — a replayed `idem` returns the
        // cached reply WITHOUT re-executing (no double money movement);
        // (3) per-action cooldowns (fight: 8s); (4) the dispatcher itself
        // (mod gate + server-side bot resolution + Sim validation).
        this.onMessage('action', (client, data) => {
            const sim = this.sims.get(client.sessionId);
            if (!sim)
                return;
            const payload = (data && typeof data === 'object' ? data : {});
            const name = typeof payload.action === 'string' ? payload.action : '';
            // AFK freeze: any real action is activity — it wakes a frozen sim.
            // The 'away' state message itself is excluded (it SETS the flag).
            if (name !== 'away')
                this.markActivity(client.sessionId);
            const account = this.accounts.get(client.sessionId);
            const idem = typeof payload.idem === 'string' ? payload.idem : '';
            // (2) Idempotency replay — the cached reply is returned verbatim;
            // nothing is re-executed and no post-hook (saveNow) runs twice.
            if (idem) {
                const cached = this.idemRings.get(client.sessionId)?.get(idem);
                if (cached) {
                    client.send('action', { ...cached, action: name });
                    return;
                }
            }
            // (1) Rate limit — a flooded client is refused, not executed.
            if (!this.actionLimiter(client.sessionId).tryConsume(1)) {
                client.send('action', { ok: false, msg: 'Thao tác quá nhanh, chờ một lát.', action: name });
                return;
            }
            // (3) Per-action cooldown (fight only today) — the HTML's fight
            // minigame takes ~8s, so a tampered client must not spam
            // fight(win=true) for free money. The Sim is NOT changed (the HTML
            // has no cooldown there); this is a server-policy layer. ready() is
            // checked BEFORE dispatch; the run is recorded AFTER a successful
            // dispatch only, so a Sim-refused attempt (e.g. fighting in a safe
            // zone) does not start the cooldown.
            const cooldowns = this.cooldowns(client.sessionId);
            if (!cooldowns.ready(name)) {
                const wait = Math.ceil(cooldowns.remainingMs(name) / 1000);
                client.send('action', { ok: false, msg: `Chờ ${wait} giây nữa mới làm được việc này.`, action: name });
                return;
            }
            const sendToCaller = (msg) => {
                client.send('chat', msg);
            };
            const res = (0, actions_js_1.dispatchAction)(sim, name, payload, {
                sendToCaller,
                // DM reply: after the delay, compute the reply from the CALLER's
                // sim and deliver it to the caller only (ambient chatTick lines
                // already broadcast via onChat — never double-sent). Guarded: if
                // the client left meanwhile, the sim is gone and nothing is sent.
                scheduleChatReply: (peerId, delayMs) => {
                    setTimeout(() => {
                        try {
                            const s = this.sims.get(client.sessionId);
                            if (!s)
                                return;
                            const txt = s.chatReply(peerId);
                            const who = (0, actions_js_1.botName)(peerId);
                            if (txt && who)
                                sendToCaller({ ch: 'dm', who, txt });
                        }
                        catch (e) {
                            console.error('[room] DM reply failed:', e);
                        }
                    }, delayMs);
                },
            }, { accountId: account?.key, isMod: account?.isMod ?? false,
                // MP4: server-rolled fight outcomes feed telemetry (genuine
                // rolls only — the dispatcher calls this after applying the
                // roll, never for a safe-zone refusal); malformed minigame
                // results refused in the dispatcher count as anomalies.
                onServerRoll: (action, outcome) => {
                    if (action === 'fight')
                        this.telemetry.recordFight(outcome);
                },
                onAnomaly: () => this.telemetry.recordMinigameAnomaly(),
                trade: {
                    sessionId: client.sessionId,
                    shared: this.shared,
                    sims: this.sims,
                    notify: this.tradeNotify(),
                }, social: {
                    sessionId: client.sessionId,
                    shared: this.shared,
                    sims: this.sims,
                    notify: this.friendNotify(),
                    // An account exists when it is online now or has a store save;
                    // a made-up acc_ id has neither, so a block/DM/gift to it is
                    // refused instead of silently accepted.
                    resolveAccount: (id) => this.shared.sessionForAccount(id) !== undefined || this.saves.load(id) !== null,
                },
                // Temple (2026-12-06): enterHall seats the caller on a free
                // cushion (room-level — the 16-cushion cap needs the live sims).
                hall: {
                    sessionId: client.sessionId,
                    sims: this.sims,
                } });
            // MP1: an action can legitimately move the player (importSave loads
            // a save into the live sim) — re-anchor the movement validator's
            // last legal position so the next tick does not flag it as a
            // speed violation.
            this.shared.resyncLastPos(client.sessionId, sim);
            // (3b) Record the cooldown run — only when the action SUCCEEDED
            // (see (3) above: a refused attempt does not start the cooldown).
            // MP4 exception: a genuine fight/steal ROLL counts even when the
            // player LOST (ok:false) — otherwise a tampered client could spam
            // fights until it wins, never starting the cooldown. The reply
            // carries data.rolled only for genuine rolls; a refusal has none.
            const rolled = !!(res.data && typeof res.data === 'object' &&
                res.data.rolled === true);
            if (res.ok || rolled)
                cooldowns.record(name);
            // P7: explicit save — persist the caller's sim to the server store
            // and mirror the raw save JSON to the caller ('saved'), so the client
            // can keep its localStorage copy in step without a second round-trip.
            // The action reply itself already carries the save code (for the
            // "Hiện mã lưu" display path); the store + mirror use serialize()
            // directly so no base64 round-trip is needed here.
            if (name === 'saveNow' && res.ok) {
                const key = account?.key;
                const json = sim.serialize();
                if (key && json) {
                    this.saves.save(key, json);
                    client.send('saved', { json });
                }
            }
            // (2) Remember the reply under its idem key (ring cap IDEM_RING).
            if (idem) {
                let ring = this.idemRings.get(client.sessionId);
                if (!ring) {
                    ring = new Map();
                    this.idemRings.set(client.sessionId, ring);
                }
                ring.set(idem, { ok: res.ok, msg: res.msg, ...(res.data !== undefined ? { data: res.data } : {}) });
                if (ring.size > IDEM_RING) {
                    const first = ring.keys().next();
                    if (!first.done)
                        ring.delete(first.value);
                }
            }
            client.send('action', { ...res, action: name });
            this.syncState();
            // HUD fix (2026-12-03): the caller's own numbers change with the
            // action — push their fresh snapshot at once (not just on the 1 Hz
            // tick) so a purchase/quest claim reflects on their HUD immediately.
            this.sendOwnHud(client.sessionId);
        });
        // P6: movement intent — validated numbers, magnitude clamped to 1
        // (HTML GAME.loop clamps the same way). Stored; the 100ms movement
        // interval below applies it to the calling client's sim.
        this.onMessage('move', (client, data) => {
            const sim = this.sims.get(client.sessionId);
            if (!sim)
                return;
            // AFK freeze: a joystick move is activity.
            this.markActivity(client.sessionId);
            const d = (data && typeof data === 'object' ? data : {});
            let ix = typeof d.ix === 'number' && Number.isFinite(d.ix) ? d.ix : 0;
            let iy = typeof d.iy === 'number' && Number.isFinite(d.iy) ? d.iy : 0;
            const run = d.run === true;
            const mag = Math.hypot(ix, iy);
            if (mag > 1) {
                ix /= mag;
                iy /= mag;
            }
            const it = this.intents.get(client.sessionId) ?? { ix: 0, iy: 0, run: false, moving: false };
            it.ix = ix;
            it.iy = iy;
            it.run = run;
            this.intents.set(client.sessionId, it);
        });
        // P6: tap-to-move target (tiles, city scene) — straight-line steering
        // in Sim.movePlayer (no A* until the scene grid exists).
        // MP1: the target is clamped to the map bounds and to at most 30
        // tiles from the player (a tap across the map is a UI accident, not
        // a teleport); the nav target is dropped if unreachable, same as the
        // existing blocked-nav rule in movePlayer.
        this.onMessage('tapmove', (client, data) => {
            const sim = this.sims.get(client.sessionId);
            if (!sim)
                return;
            // AFK freeze: a tap-to-move is activity.
            this.markActivity(client.sessionId);
            const d = (data && typeof data === 'object' ? data : {});
            if (typeof d.x !== 'number' || typeof d.y !== 'number' || !Number.isFinite(d.x) || !Number.isFinite(d.y))
                return;
            const t = this.shared.clampTap(sim, d.x, d.y);
            sim.setNavTarget(t.x, t.y);
        });
        // P6: read-only queries (QUERY_DEFS) — plain data, no ledger writes.
        // P8: per-client query rate limit + mod-gated telemetry (extra param).
        this.onMessage('query', (client, data) => {
            const sim = this.sims.get(client.sessionId);
            if (!sim)
                return;
            const payload = (data && typeof data === 'object' ? data : {});
            const name = typeof payload.query === 'string' ? payload.query : '';
            if (!this.queryLimiter(client.sessionId).tryConsume(1)) {
                client.send('data', { kind: name, data: { ok: false, msg: 'Truy vấn quá nhanh, chờ một lát.' } });
                return;
            }
            const account = this.accounts.get(client.sessionId);
            client.send('data', {
                kind: name,
                data: (0, actions_js_1.dispatchQuery)(sim, name, payload, {
                    telemetry: () => this.telemetrySnapshot(),
                    isMod: account?.isMod ?? false,
                    friendsList: () => this.buildFriendsList(client.sessionId, account?.key ?? ''),
                    meritBoard: () => this.meritBoard(),
                }),
            });
        });
        // P6 — ONE simulation interval (option (a) — see below for the
        // reasoning). Colyseus 0.15's setSimulationInterval keeps a SINGLE
        // interval: each call clears the previous one, so the 1s tick, the
        // 100ms movement and the 100ms world broadcast CANNOT be three
        // separate setSimulationInterval calls (only the last would run).
        // The room therefore drives everything from one 100ms interval with
        // sub-schedules: movement every tick, the 1s sim tick every 10th
        // tick, the world broadcast every tick (10 Hz; was every 5th tick /
        // 2 Hz until 2026-12-01 — see the snapshot comment at the top).
        //
        // Why the 1s tick stays at 1s (option (a), not (b)): tick() was never
        // proven dt-linear at 10 Hz. thiefTick and burgTick carry
        // `dt > 1 → return` guards that assume dt≈1 per call, and
        // eventTick/ugcTick do per-call threshold work only ever exercised at
        // 1 Hz — so the main loop keeps its 1s cadence, driven here with a
        // FIXED dt=1 per 10 ticks (a tick counter, not wall-clock accumulation,
        // so timer jitter can never push dt over 1 and trip those guards).
        // Movement runs on the 100ms cadence instead: every client gets
        // sim.movePlayer(intent, 0.1s) + a syncState, which also keeps stamina
        // regen alive while idle (the HTML calls movePlayer every frame).
        // movePlayer is pure step math + stamina — no hourly/daily/timer work —
        // so calling it at 10 Hz cannot double-fire anything tick owns.
        let tickN = 0;
        this.setSimulationInterval((_deltaTime) => {
            tickN++;
            // MP1: movement runs through SharedWorld.applyMove — the Sim step
            // plus the room-side speed check (snap-back + violation count).
            // Presence is refreshed from the same tick and mirrored into the
            // schema `players` map (the per-player position channel).
            const kickIds = [];
            for (const [sessionId, sim] of this.sims) {
                const it = this.intents.get(sessionId);
                const res = this.shared.applyMove(sessionId, sim, it ?? { ix: 0, iy: 0, run: false, moving: false }, 0.1, this.accounts.get(sessionId)?.key);
                if (it)
                    it.moving = res.moving;
                this.shared.updatePresence(sessionId, sim, res.moving, res.mx, res.my);
                if (res.violated)
                    this.telemetry.recordMoveViolation();
                if (res.kick)
                    kickIds.push(sessionId);
            }
            this.shared.syncToSchema(this.state.players);
            for (const sessionId of kickIds) {
                const client = this.clients.find((c) => c.sessionId === sessionId);
                if (!client)
                    continue;
                console.log(`[room] kicking ${sessionId} for repeated movement violations`);
                client.send('note', { msg: 'Di chuyển bất thường, đã ngắt kết nối.', kind: 'warn' });
                // Save first (finalizeLeave), then drop the connection a beat
                // later so the toast has time to arrive. Code 4000 = consented
                // leave, so the client does NOT auto-reconnect into a kicked
                // session; finalizeLeave is idempotent when onLeave fires again.
                this.finalizeLeave(client);
                setTimeout(() => {
                    try {
                        client.leave(4000);
                    }
                    catch { /* already gone */ }
                }, 300);
            }
            // 10 Hz world life — MUST run every tick, before the broadcast
            // below. These are the HTML's per-frame WORLD.update systems
            // (bots/vendors/police wander, thief wander/flee, dog barks), and
            // they are dt-linear: stepToward moves speed*dt, wait/chat
            // timers decrement by dt, thiefMove sub-steps internally at
            // 0.1 s, and checkDogBark is a cooldown-gated check. They lived
            // in the 1 s block as worldTick(1)/thiefMove(1) until 2026-12-01,
            // which moved a walking bot 2.2 tiles in ONE sim step — no
            // broadcast rate can smooth a 2.2-tile jump, so the 10 Hz
            // broadcast alone would still pulse once a second. At dt=0.1 the
            // same 2.2 tiles/s arrives as ~0.22-tile steps the client lerp
            // can follow. tick(1) stays in the 1 s block (never proven
            // dt-linear at 10 Hz — see the option-(a) note above).
            for (const sim of this.sims.values()) {
                // Part B fix B11 (G-3.4): pause-on-menu — a sim whose client has
                // a menu open freezes its world life (HTML GAME.loop L4245 skips
                // WORLD.update while UI.cur is open).
                if (sim.menuPaused())
                    continue;
                sim.thiefMove(0.1);
                sim.checkDogBark();
                sim.worldTick(0.1);
            }
            // 10 Hz world broadcast (was 2 Hz / every 5th tick until
            // 2026-12-01): the client lerps ambient entities toward the
            // snapshot target, so the target must move in small steps
            // (~0.2 tiles/update) or the lerp pulses. The snapshot is small
            // (~60 entities); 10 Hz is trivial on LAN/Tailscale.
            if (this.primary) {
                // P6: ambient-entity snapshot, primary sim only until P8 (the room
                // still mirrors one sim; per-client world channels are P8 work).
                const snap = this.primary.rosterSnapshot();
                // Part B fix B3: owned pets live in each owner's own sim, but the
                // broadcast above is the primary sim's snapshot — merge every
                // other player's adopted pets in, so they render following their
                // owners too. (Wild pets + staff are deterministic across sims —
                // same worldSeed — so the primary's copy already represents
                // them; only owned pets differ per sim.)
                for (const sim of this.sims.values()) {
                    if (sim === this.primary)
                        continue;
                    snap.pets.push(...sim.ownedPetEnts());
                }
                this.broadcast('world', snap);
            }
            if (tickN % 10 === 0) {
                // MP2: expire trade sessions idle for TRADE_TIMEOUT_SEC (60 s).
                this.shared.expireTrades(this.sims, this.tradeNotify());
                // MP3: expire friend requests older than FRIEND_REQ_TTL_MS
                // (24 h wall-clock). Persistence for the affected recipients
                // is synced by the notify hook inside expireFriendReqs.
                this.shared.expireFriendReqs(this.sims, this.friendNotify());
                for (const [sessionId, sim] of this.sims) {
                    // AFK freeze (user decision 2026-12-03): no gameplay input
                    // for AFK_IDLE_MS freezes the survival decay. Farm, rent and
                    // the day clock still tick (tick() runs); only tickStats()
                    // skips while away. A missing entry means "just joined".
                    if (!sim.away() && Date.now() - (this.lastInputAt.get(sessionId) ?? Date.now()) > AFK_IDLE_MS) {
                        sim.setAway(true);
                    }
                    // Part B fix B11 (G-3.4): pause-on-menu — a paused sim skips
                    // tick() (the game clock freezes) but still runs playTick(1):
                    // the HTML keeps SRV.playTick running while paused (L4244-4245),
                    // so playSec-based timers (jail sentence, wanted expiry) keep
                    // burning while the player reads a panel.
                    if (sim.menuPaused()) {
                        sim.playTick(1);
                    }
                    else {
                        sim.tick(1);
                    }
                    // HUD fix (2026-12-03): 1 Hz own-numbers push — the clock ticks
                    // ~1 game-min/s and stats decay every tick, so the HUD needs a
                    // steady own feed (the 30 s status poll is far too slow for the
                    // clock). Cash changes come faster via the after-action send.
                    this.sendOwnHud(sessionId);
                }
            }
            // P7: autosave every AUTOSAVE_SEC (HTML: GAME.saveT > 20 real
            // seconds). One serialize serves the disk write and the client
            // mirror ('saved' -> localStorage, atomic) — the client does no
            // periodic save of its own.
            if (tickN % (AUTOSAVE_SEC * 10) === 0)
                this.autosaveAll();
            // P8: economy-telemetry log line (metadata only — see telemetry.ts)
            // every VH_TELEMETRY_SEC. 0 disables it.
            if (CONFIG.telemetrySec > 0 && tickN % (CONFIG.telemetrySec * 10) === 0) {
                console.log('[telemetry]', JSON.stringify({
                    ...this.telemetrySnapshot(),
                    clients: this.clients.length,
                    maxClients: this.maxClients,
                }));
            }
            this.syncState();
        }, 100);
        console.log(`[room] hanoi-virtual created (save ver ${shared_1.SAVE_VERSION})`);
    }
    // P8: auth gate. Colyseus calls onAuth only when it is overridden, and
    // the returned value becomes client.auth. A valid token resumes its
    // account (SaveStore key = account id); a missing token joins as a fresh
    // guest account; an INVALID token is REJECTED (throw) so a tampered
    // token can never impersonate an account. The token's name is advisory
    // — the sim's saved name wins when a store save exists.
    async onAuth(client, options) {
        const token = typeof options?.token === 'string' ? options.token : '';
        if (token) {
            const claims = (0, auth_js_1.verifyToken)(CONFIG.jwtSecret, token, {
                mode: CONFIG.authMode,
                supabaseSecret: CONFIG.supabaseJwtSecret,
            });
            if (!claims)
                throw new Error('Token không hợp lệ hoặc đã hết hạn.');
            return claims;
        }
        const name = typeof options?.name === 'string' && options.name ? options.name : 'Người chơi';
        return { accountId: (0, auth_js_1.newAccountId)(), name, role: 'player' };
    }
    onJoin(client, options) {
        // P8: the account id comes from onAuth (token sub, or the fresh id
        // issued for an anonymous guest). It — not the player name — is the
        // SaveStore key, so two players with the same name can no longer share
        // one save. Mod rights come from the token role or VH_MODS.
        const auth = client.auth;
        const accountId = auth?.accountId ?? (0, auth_js_1.newAccountId)();
        const isMod = auth?.role === 'mod' || CONFIG.mods.includes(accountId);
        this.accounts.set(client.sessionId, { key: accountId, isMod });
        // AFK freeze: the join itself is activity — the idle backstop starts
        // counting from here.
        this.lastInputAt.set(client.sessionId, Date.now());
        const sim = new shared_1.Sim();
        // Mining (2026-12-13): every Sim shares the ONE server-wide mine
        // stock; a haul taking ore schedules a debounced persist.
        sim.attachMineStock(mineStore_js_1.mineStore.stock, () => mineStore_js_1.mineStore.onChange());
        sim.setCallbacks({
            onNote: (msg, kind) => {
                this.broadcast('note', { msg, kind });
            },
            // Xổ số: the drawing player's own win/loss goes to the CALLER
            // ONLY (a broadcast would spam one line per online player at 19h).
            // A 'note' to one client still toasts + adds a sys chat line there.
            onNoteSelf: (msg, kind) => {
                client.send('note', { msg, kind });
            },
            // Xổ số: the 19h draw announcement — broadcast ONCE per game day
            // (lottoAnnouncedDay gate above). The numbers are day-seeded, so
            // the first Sim to draw the day announces the same numbers every
            // other Sim would draw. 'quest' kind: attention cue, no win jingle
            // (most players did not win). The message names the day, because
            // different players' Sims may be on different game days.
            onLottoDraw: (day, numbers) => {
                if (this.lottoAnnouncedDay === day)
                    return;
                this.lottoAnnouncedDay = day;
                const nums = numbers.map((n) => String(n).padStart(2, '0')).join(' · ');
                this.broadcast('note', {
                    msg: '🎰 Xổ số ngày ' + day + ': ' + nums + ' — xem kết quả và nhận thưởng ở quán nước / cửa hàng.',
                    kind: 'quest',
                });
            },
            // P5: ambient bot chatter lines (CHAT.botTick) are broadcast to the
            // room like notes; DM replies are returned by chatReply() to the
            // caller, not broadcast here.
            onChat: (ch, who, txt) => {
                this.broadcast('chat', { ch, who, txt });
            },
            // P8: every ledger posting flows into the room-wide economy
            // telemetry (metadata only — see telemetry.ts).
            onEcon: (e) => {
                this.telemetry.record(e, accountId);
            },
            // MP4: an out-of-range minigame result (Sim-side clamp/refusal)
            // counts as a telemetry anomaly — detection only, the Sim
            // already refused/clamped the value.
            onAnomaly: () => {
                this.telemetry.recordMinigameAnomaly();
            },
        });
        const name = typeof options?.name === 'string' && options.name ? options.name : 'Người chơi';
        const key = accountId;
        // P7: the title screen's look picker travels in options.look (a
        // Partial<LookDef>). newState normalizes it (invalid ids fall back to
        // the defaults), exactly like HTML GAME.newGame -> SRV.newState.
        const look = options?.look && typeof options.look === 'object' ? options.look : {};
        // HTML GAME.newGame (L4179-4180): the chosen look's top/bottom are
        // added to the wardrobe, so the player owns what they wear from the
        // start. (newState alone does not do this — the HTML does it in
        // newGame, and the room is the FS analogue of newGame.)
        const grantLookToWardrobe = () => {
            const st = sim.getState();
            if (!st)
                return;
            for (const id of [look.top, look.bottom]) {
                if (typeof id === 'string' && id && !st.wardrobe.includes(id))
                    st.wardrobe.push(id);
            }
        };
        const freshStart = () => {
            sim.newState(name, look);
            grantLookToWardrobe();
        };
        // P7: how this client starts. Fresh start is the DEFAULT (new
        // character) — loading a save is always an explicit user action:
        //   - options.fresh === true  -> wipe the store file, fresh sim
        //     ("Xóa dữ liệu & chơi lại" from the client settings).
        //   - options.save (raw save JSON) -> the client's local copy
        //     ("Tiếp tục" / pasted HTML save code, decoded client-side).
        //   - otherwise -> the server store file for this account, if any.
        // A corrupt save never crashes the join and never wipes the old state:
        // importSaveText refuses it with a reason, and the client starts fresh
        // with the reason in the welcome toast.
        let loadedFrom = null;
        let loadFail = '';
        if (options?.fresh === true) {
            this.saves.clear(key);
            freshStart();
        }
        else if (typeof options?.save === 'string' && options.save) {
            const r = sim.importSaveText(options.save);
            if (r.ok)
                loadedFrom = 'local';
            else {
                loadFail = r.msg;
                freshStart();
            }
        }
        else {
            const stored = this.saves.load(key);
            if (stored) {
                const r = sim.importSaveText(stored.json);
                if (r.ok)
                    loadedFrom = 'store';
                else {
                    loadFail = r.msg;
                    freshStart();
                }
            }
            else {
                freshStart();
            }
        }
        // MP1 SPAWN (plan §2.4): newState leaves the live pos at the origin
        // (0,0) — faithful to SRV.newState, whose S.pos is (0,0) — but
        // walkableApprox rejects x<1/y<1, so a player left there could never
        // move. The HTML sets the spawn in GAME.boot (L4181: player = Z20
        // origin + (8.5, 7.5)); the room is the FS analogue of boot, so it
        // sets the spawn here on join. (Kept out of newState on purpose: the
        // P1–P5 identity harnesses prove the fresh HTML S/SRV.pos is (0,0)
        // in the vm, which never runs boot.)
        // A fresh character gets a SPREAD-OUT spawn: findFreeSpawn rings
        // around the Z20 centre (8.5, 31.5), ≥1.0 tile from every live
        // player and every bot/vendor/NPC/thief in this sim — so two fresh
        // joins never land on the same tile. A LOADED save keeps its own
        // saved position (deserialize restores it into the live pos) — a
        // returning player is never relocated.
        let spawnPos = { x: 0, y: 0 };
        if (!loadedFrom) {
            spawnPos = this.shared.findSpawn(sim);
            sim.setPos(spawnPos.x, spawnPos.y, 'city');
        }
        else {
            const lp = sim.getPos();
            spawnPos = { x: lp.x, y: lp.y };
            // MP4 (plan §5.2): position sanity on reconnect — a returning
            // player's SAVED position is checked with canStandApprox. If it
            // is unwalkable now (e.g. the map changed under it), relocate
            // with findFreeSpawn and log it. This is the ONE exception to
            // "never relocate a saved position" (§2.4 step 7): a player
            // stuck inside a wall is worse than a moved spawn.
            // P6-WATER: a save in the 0.26-tile shore band is LAND (its tile
            // is not water) even though its corners overlap water — keep it;
            // the in-session escape hatch lets the player walk out. Only a
            // save whose tile itself is water (or otherwise unwalkable)
            // relocates.
            const shoreBand = lp.scene === 'city' && !(0, shared_1.isWaterTile)(lp.x, lp.y) && (0, shared_1.waterBlocksAt)(lp.x, lp.y, 0.26);
            // Temple hall (2026-12-06, sit/stand): the hall scene is skipped
            // here — a seated player stands ON a cushion, and cushion tiles
            // block walking in canStandApprox, so a reloaded hall save would
            // look "unwalkable" and be wrongly relocated to the city. The hall
            // re-seat below handles hall saves (free cushion, or step out to
            // the courtyard when full), so the hall needs no relocation here.
            if (lp.scene !== 'hall' && !(0, shared_1.canStandApprox)(lp.x, lp.y, 0.26, lp.scene) && !shoreBand) {
                const relocated = this.shared.findSpawn(sim);
                sim.setPos(relocated.x, relocated.y, 'city');
                spawnPos = { x: relocated.x, y: relocated.y };
                console.log(`[spawn] saved position (${lp.x}, ${lp.y}, ${lp.scene}) unwalkable — relocated to (${relocated.x}, ${relocated.y})`);
            }
        }
        // Temple (2026-12-06): a save that reloads into the hall must not
        // share a cushion with a player already seated — the seat was free
        // when the save was written, but another player may have taken it
        // since (or the save is in the hall but off any cushion). Re-seat
        // on a free cushion; when the hall is full, step out to the temple
        // courtyard (city, Z25). Runs before sims.set: the caller is not in
        // the map yet, so seatInHall's scan sees only the other players.
        if (loadedFrom) {
            const lpHall = sim.getPos();
            if (lpHall.scene === 'hall') {
                const taken = new Set();
                for (const [sid, other] of this.sims) {
                    if (sid === client.sessionId)
                        continue;
                    const p = other.getPos();
                    if (p.scene !== 'hall')
                        continue;
                    const seat = (0, shared_1.hallCushionAt)(p.x, p.y);
                    if (seat >= 0)
                        taken.add(seat);
                }
                const mySeat = (0, shared_1.hallCushionAt)(lpHall.x, lpHall.y);
                if (mySeat < 0 || taken.has(mySeat)) {
                    if ((0, actions_js_1.seatInHall)(sim, this.sims, client.sessionId) < 0) {
                        const h = shared_1.POI_MAP.chua;
                        if (h)
                            sim.setPos(h.tx + .5, h.ty + 1.5, 'city');
                        else
                            sim.setPos(88.5, 31.5, 'city');
                    }
                    const reseated = sim.getPos();
                    spawnPos = { x: reseated.x, y: reseated.y };
                }
            }
        }
        this.sims.set(client.sessionId, sim);
        this.intents.set(client.sessionId, { ix: 0, iy: 0, run: false, moving: false });
        if (!this.primary) {
            this.primary = sim;
            this.primaryId = client.sessionId;
        }
        const loadedName = sim.getState()?.name ?? name;
        // MP3: remember the display name for this account (friends-panel
        // name resolution) and rehydrate pending friend requests from the
        // save — a request sent while this player was offline, or before a
        // server restart, is delivered on this join (welcome carries them).
        // Expired entries are dropped by the rehydration; the cleaned list
        // is written back into the live sim so the save agrees.
        this.knownNames.set(accountId, loadedName);
        const savedPending = sim.getState()?.social.pendingReqs ?? [];
        const pendingReqs = this.shared.loadPendingFromSave(accountId, savedPending, (id) => this.resolveAccountName(id));
        const liveSt = sim.getState();
        if (liveSt) {
            liveSt.social.pendingReqs = pendingReqs.map((r) => ({ from: r.from, at: r.createdAt }));
        }
        // MP1: presence entry (created AFTER the spawn is assigned) + the
        // schema mirror. The client's own entry is its authoritative
        // position; the sessionId + spawn travel in `welcome` below.
        const st = sim.getState();
        const lp2 = sim.getPos();
        this.shared.addPlayer(client.sessionId, accountId, loadedName, spawnPos.x, spawnPos.y, st?.look ?? {}, lp2.scene === 'room' ? 'room' : lp2.scene === 'hall' ? 'hall' : sim.zoneAt(spawnPos.x, spawnPos.y), st?.appearance ?? null);
        this.shared.syncToSchema(this.state.players);
        console.log(`[room] ${client.sessionId} joined (${loadedName}${loadedFrom ? `, save from ${loadedFrom}` : ''}${isMod ? ', mod' : ''})`);
        let welcome = 'Chào mừng đến Phố Huyện (P8 build)';
        if (loadedFrom)
            welcome += ` — đã tải dữ liệu của ${loadedName}.`;
        if (loadFail)
            welcome += ` (Dữ liệu lưu bị lỗi: ${loadFail} — bắt đầu nhân vật mới.)`;
        // P8: issue a fresh token for this account (rolling expiry) — the
        // client stores it in localStorage and presents it on the next join
        // to resume this account. The token carries the account id + the
        // final (saved) name + the mod flag.
        const token = (0, auth_js_1.issueToken)(CONFIG.jwtSecret, { accountId, name: loadedName, role: isMod ? 'mod' : 'player' }, CONFIG.jwtExpDays);
        // MP1: welcome carries the sessionId (so the client can match its
        // OWN presence entry) and the assigned spawn x/y (the client snaps
        // pred/auth to it — it must NOT guess its spawn).
        // MP3: welcome also carries pending friend requests (rehydrated
        // from the save above) so an offline request is delivered on join.
        client.send('welcome', { msg: welcome, ver: shared_1.SAVE_VERSION, token, sessionId: client.sessionId, x: spawnPos.x, y: spawnPos.y, pendingReqs });
        this.syncState();
        // HUD fix (2026-12-03): own numbers from the first paint — the client
        // falls back to the (primary-mirrored) room state until this arrives.
        this.sendOwnHud(client.sessionId);
    }
    async onLeave(client, consented) {
        // P8: reconnect window. A CONSENTED leave (room.leave() — the player
        // chose to exit) saves at once and cleans up immediately. An
        // UNEXPECTED drop (network loss, tab closed, phone sleep) holds the
        // sim for VH_RECONNECT_SEC via allowReconnection: the sim keeps
        // ticking (its world is not frozen), and a client that comes back
        // with the reconnection token resumes the SAME session — onJoin is
        // NOT called again (verified in @colyseus/core Room.js: the
        // isWaitingReconnection branch resolves the Deferred and skips
        // onJoin/onAuth), so the resync (welcome + saved mirror + syncState)
        // happens here, in the allowReconnection().then() path below. If the
        // window expires, the sim is saved and cleaned up like a consented
        // leave. NOTE: while a client waits for reconnection its seat is held
        // (_reserveSeat with allowReconnection=true bypasses the maxClients
        // check), so a room at capacity still lets a dropped player back in.
        if (!consented) {
            // MP1: an unexpected drop keeps the presence entry (moving=0, not
            // looking alive) until the reconnect window expires; the entry is
            // dropped in finalizeLeave below.
            this.shared.markDisconnected(client.sessionId);
            this.shared.syncToSchema(this.state.players);
            try {
                const newClient = await this.allowReconnection(client, CONFIG.reconnectSec);
                const sim = this.sims.get(client.sessionId);
                if (sim) {
                    const account = this.accounts.get(client.sessionId);
                    const json = sim.serialize();
                    if (account && json) {
                        this.saves.save(account.key, json);
                        newClient.send('saved', { json });
                    }
                    const name = sim.getState()?.name ?? 'Người chơi';
                    // MP1: the resumed welcome also carries the sessionId + the
                    // live position (the client re-snaps pred/auth to it).
                    // MP3: plus pending friend requests (a request sent while the
                    // session waited in the reconnect window is delivered here).
                    const lp = sim.getPos();
                    newClient.send('welcome', {
                        msg: `Đã kết nối lại — chào mừng trở lại, ${name}.`,
                        ver: shared_1.SAVE_VERSION,
                        resumed: true,
                        sessionId: client.sessionId,
                        x: lp.x,
                        y: lp.y,
                        pendingReqs: this.shared.pendingFriendReqsFor(account?.key ?? ''),
                    });
                    this.shared.markConnected(client.sessionId);
                    this.shared.resyncLastPos(client.sessionId, sim);
                    this.shared.syncToSchema(this.state.players);
                    this.syncState();
                    // HUD fix (2026-12-03): re-send the own snapshot on reconnect.
                    this.sendOwnHud(client.sessionId);
                }
                console.log(`[room] ${client.sessionId} reconnected`);
                return;
            }
            catch {
                console.log(`[room] ${client.sessionId} reconnect window expired (${CONFIG.reconnectSec}s)`);
            }
        }
        this.finalizeLeave(client);
    }
    /** Save + remove one session (consented leave, expired reconnect
     *  window, or room dispose). Idempotent: a second call for the same
     *  session is a no-op. */
    finalizeLeave(client) {
        const sessionId = client.sessionId;
        // P7: last-chance save on exit (best effort — the 20s autosave already
        // covers the normal case; a crash between autosaves can still lose up
        // to AUTOSAVE_SEC of progress, same as the HTML's 20s window).
        const sim = this.sims.get(sessionId);
        const account = this.accounts.get(sessionId);
        if (sim && account) {
            const json = sim.serialize();
            if (json)
                this.saves.save(account.key, json);
        }
        // MP2: disconnect mid-trade — cancel the session immediately and
        // notify the other side ('Đối phương đã rời khỏi, giao dịch đã hủy.').
        // A player in the 30 s reconnect window keeps the session until the
        // window expires, because finalizeLeave is only called then.
        this.shared.cancelTradesFor(sessionId, this.sims, this.tradeNotify());
        this.accounts.delete(sessionId);
        this.lastInputAt.delete(sessionId);
        const wasPrimary = this.primary === sim;
        this.sims.delete(sessionId);
        this.intents.delete(sessionId);
        this.dropSessionState(sessionId);
        // MP1: drop the presence entry (and mirror the schema map) — a
        // player who left is gone from everyone else's screen at once.
        this.shared.removePlayer(sessionId);
        this.shared.syncToSchema(this.state.players);
        if (wasPrimary) {
            const next = this.sims.entries().next();
            this.primary = next.done ? null : next.value[1];
            this.primaryId = next.done ? null : next.value[0];
        }
        console.log(`[room] ${sessionId} left`);
        this.syncState();
    }
    /** P7: autosave every client sim to the store + mirror to the caller. */
    autosaveAll() {
        for (const [sessionId, sim] of this.sims) {
            const key = this.accounts.get(sessionId)?.key;
            if (!key)
                continue;
            const json = sim.serialize();
            if (!json)
                continue;
            this.saves.save(key, json);
            const client = this.clients.find((c) => c.sessionId === sessionId);
            if (client)
                client.send('saved', { json });
        }
    }
    onDispose() {
        // Mining: persist the shared stock now, don't wait out the debounce.
        mineStore_js_1.mineStore.flush();
        console.log('[room] hanoi-virtual disposed');
    }
    // Copy the primary sim's public fields into the schema. Called once per
    // simulation tick (1s) and on join/leave.
    syncState() {
        const sim = this.primary;
        const st = sim ? sim.getState() : null;
        if (!st || !sim)
            return;
        const s = this.state;
        s.cash = st.cash;
        s.bank = st.bank;
        // Anti-clone (2026-12-03): mirror the locked pool so the HUD can show
        // the 🔒 badge whenever locked > 0 (totals stay the main numbers).
        s.locked = st.locked || 0;
        s.day = sim.day();
        s.hour = Math.floor(sim.hour());
        s.minute = Math.floor(st.clock % 60);
        s.clock = st.clock;
        s.weather = st.weather;
        // P2: the schema mirrors the LIVE position (HTML SRV.pos), not the saved
        // snapshot S.pos (which only updates at serialize).
        const lp = sim.getPos();
        // P6 (coordinator fix): the schema mirrors the ZONE the player stands
        // in, not the scene ('city') — the HUD zone plate needs the real zone
        // name (HTML WORLD.zoneAt). In the room the zone is 'room'.
        const zid = lp.scene === 'room' ? 'room' : lp.scene === 'hall' ? 'hall' : sim.zoneAt(lp.x, lp.y);
        s.x = lp.x;
        s.y = lp.y;
        s.zone = zid;
        s.zoneName = zid === 'room' ? 'Phòng trọ' : zid === 'hall' ? 'Chánh Điện' : (shared_1.ZONES.find((z) => z.id === zid)?.name ?? zid);
        s.hunger = st.stats.hunger;
        s.thirst = st.stats.thirst;
        s.energy = st.stats.energy;
        s.health = st.stats.health;
        s.mood = st.stats.mood;
        s.hygiene = st.stats.hygiene;
        s.stamina = st.stats.stamina;
        s.skills.clear();
        for (const [k, v] of Object.entries(st.skills))
            s.skills.set(k, v.lv);
        s.inventory.clear();
        for (const [k, v] of Object.entries(st.inv))
            s.inventory.set(k, v);
        s.xp = st.charXp;
        // HTML SRV.charLv(): 1 + floor(sqrt(charXp / 25)) — the only player
        // level in the game (per-job levels are separate). No formula invented.
        s.level = sim.charLv();
        s.fame = st.fame;
        s.lastDay = st.lastDay;
        // P6: movement mirror for the client predictor (spd) + HUD (vehicle,
        // moving). Vehicle is '' when on foot (Sim.vehicle() returns null)
        // or when the car is parked outside the temple grounds (v8:
        // displayVehicle() hides the car sprite inside Z25/Z35, so remote
        // players see the player on foot there too).
        s.spd = sim.speedMul();
        s.vehicle = sim.displayVehicle() ?? '';
        s.moving = (this.primaryId && this.intents.get(this.primaryId)?.moving) ? 1 : 0;
        s.ver = st.ver;
        // Phase 9: lot1 plate rule (HTML L3349) — the primary sim's shop.
        s.bizOwned = st.biz?.owned ? 1 : 0;
        s.bizName = st.biz?.name ?? '';
    }
    /** HUD fix (2026-12-03): send one client its OWN hud snapshot
     *  (Sim.hudSnapshot) — targeted, never broadcast, so a player's money
     *  is never visible to another client. Called 1 Hz from the tick, right
     *  after the caller's actions, and on join/reconnect. */
    sendOwnHud(sessionId) {
        const sim = this.sims.get(sessionId);
        const client = this.clients.find((c) => c.sessionId === sessionId);
        if (!sim || !client)
            return;
        client.send('hud', sim.hudSnapshot());
    }
}
exports.HanoiVirtualRoom = HanoiVirtualRoom;
// ── Bootstrap (same shape as NewLife's do-thi-ao server/index.js) ───────────
// MP4: mod dashboard (plan §5.3) — server-served, no client build change.
// GET /mod returns a read-only HTML page; GET /mod/api returns the
// telemetry snapshot as JSON. BOTH are gated on a mod JWT (token role
// 'mod' or VH_MODS allowlist — the same check onAuth uses), passed as
// `?token=` or an `Authorization: Bearer` header. No actions exist on
// the dashboard in this phase (no kick/ban buttons — read-only, so it
// cannot be used to grief). A non-mod / missing / bad token gets 403;
// no room yet (before the first onCreate) gets 503. The plain-text
// health reply for every other path is unchanged, and WebSocket
// upgrades bypass this handler entirely (the 'upgrade' event), so the
// Colyseus transport is unaffected.
let liveRoom = null;
function modClaims(req) {
    const url = new URL(req.url ?? '/', 'http://localhost');
    const auth = req.headers.authorization ?? '';
    const token = auth.startsWith('Bearer ')
        ? auth.slice('Bearer '.length)
        : (url.searchParams.get('token') ?? '');
    if (!token)
        return null;
    const claims = (0, auth_js_1.verifyToken)(CONFIG.jwtSecret, token, {
        mode: CONFIG.authMode,
        supabaseSecret: CONFIG.supabaseJwtSecret,
    });
    if (!claims)
        return null;
    if (claims.role === 'mod' || CONFIG.mods.includes(claims.accountId))
        return claims;
    return null;
}
/** The read-only mod dashboard page (no client build — plain HTML + fetch). */
function modPageHtml() {
    return `<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Phố Huyện — Mod Dashboard</title>
<style>body{font-family:system-ui,sans-serif;max-width:900px;margin:24px auto;padding:0 16px;color:#222}
h1{font-size:20px}h2{font-size:16px;margin-top:24px}table{border-collapse:collapse;width:100%}
td,th{border:1px solid #ccc;padding:4px 8px;text-align:left;font-size:14px}th{background:#f0f0f0}
.muted{color:#666;font-size:13px}.num{text-align:right}</style></head>
<body><h1>Phố Huyện — Mod Dashboard</h1>
<p class="muted">Chỉ đọc — không có nút kick/ban. Số liệu là tổng hợp (metadata only): không tên người chơi, không vị trí, không chat.</p>
<p id="status" class="muted">Đang tải…</p>
<h2>Tổng quan</h2><div id="overview"></div>
<h2>Tiền tạo ra / đã chi (theo loại)</h2><div id="money"></div>
<h2>Cờ cảnh báo di chuyển (&gt;10 vi phạm/giờ)</h2><div id="flags"></div>
<script>
const q = new URLSearchParams(location.search);
const token = q.get('token') || '';
const esc = (s) => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const money = (n) => Number(n || 0).toLocaleString('vi-VN') + ' ₫';
async function load() {
  const r = await fetch('/mod/api?token=' + encodeURIComponent(token));
  if (!r.ok) { document.getElementById('status').textContent = 'Không có quyền xem (HTTP ' + r.status + '). Cần token mod (?token=...).'; return; }
  const snap = (await r.json()).telemetry;
  document.getElementById('status').textContent = 'Cập nhật lúc ' + new Date().toLocaleString('vi-VN') + ' · cửa sổ từ ' + new Date(snap.sinceMs).toLocaleString('vi-VN');
  const rows = [['Người chơi online', snap.playersOnline], ['Giao dịch P2P đang mở', snap.tradesActive],
    ['Khối lượng chợ', money(snap.marketVolume)], ['Khối lượng giao dịch P2P', money(snap.tradeVolume)],
    ['Giao dịch bị rollback', snap.tradeRollbacks], ['Tổng tiền vào sink', money(snap.sinkTotal)],
    ['Vi phạm di chuyển', snap.moveViolations], ['Kết quả minigame bất thường', snap.minigameAnomalies],
    ['Đánh nhau thắng (server roll)', snap.fightWins], ['Đánh nhau thua (server roll)', snap.fightLosses],
    ['Số tài khoản trong cửa sổ', snap.accounts], ['Số ledger posting', snap.events]];
  document.getElementById('overview').innerHTML = '<table>' + rows.map(([k, v]) => '<tr><td>' + esc(k) + '</td><td class="num">' + esc(v) + '</td></tr>').join('') + '</table>';
  const types = [...new Set([...Object.keys(snap.created), ...Object.keys(snap.spent)])].sort();
  document.getElementById('money').innerHTML = '<table><tr><th>Loại</th><th>Tạo ra</th><th>Đã chi</th><th>Thuế</th></tr>' +
    types.map((t) => '<tr><td>' + esc(t) + '</td><td class="num">' + money(snap.created[t]) + '</td><td class="num">' + money(snap.spent[t]) + '</td><td class="num">' + money(snap.tax[t]) + '</td></tr>').join('') + '</table>';
  document.getElementById('flags').innerHTML = snap.flags.length
    ? '<table><tr><th>Account</th><th>Vi phạm</th><th>Đầu tiên</th><th>Gần nhất</th></tr>' + snap.flags.map((f) => '<tr><td>' + esc(f.accountId) + '</td><td class="num">' + f.violations + '</td><td>' + esc(new Date(f.firstAt).toLocaleString('vi-VN')) + '</td><td>' + esc(new Date(f.lastAt).toLocaleString('vi-VN')) + '</td></tr>').join('') + '</table>'
    : '<p class="muted">Chưa có cờ nào.</p>';
}
load();
setInterval(load, 10000);
</script></body></html>`;
}
const httpServer = node_http_1.default.createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (url.pathname === '/mod' || url.pathname === '/mod/api') {
        const claims = modClaims(req);
        if (!claims) {
            res.writeHead(403, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: false, msg: 'Chỉ điều hành viên mới xem được.' }));
            return;
        }
        if (!liveRoom) {
            res.writeHead(503, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: false, msg: 'Phòng chưa sẵn sàng.' }));
            return;
        }
        if (url.pathname === '/mod/api') {
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ ok: true, telemetry: liveRoom.telemetrySnapshot() }));
            return;
        }
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(modPageHtml());
        return;
    }
    // Single-port deploy (e.g. Solare): serve the built client from the same
    // origin as the game server, so one allocated port carries page + WS.
    // VH_CLIENT_DIST overrides the default sibling packages/client/dist.
    if (serveClientFile(url.pathname, req, res))
        return;
    if (node_path_1.default.extname(url.pathname)) {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('not found');
        return;
    }
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('hanoi-virtual server ok');
});
// ── Static client (single-port deploy) ────────────────────────────────────
const CLIENT_DIST = process.env.VH_CLIENT_DIST
    ? node_path_1.default.resolve(process.env.VH_CLIENT_DIST)
    : node_path_1.default.resolve(__dirname, '../../client/dist');
const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.mp3': 'audio/mpeg',
    '.mid': 'audio/midi',
    '.woff2': 'font/woff2',
    '.txt': 'text/plain; charset=utf-8',
};
const GZIP_EXT = new Set(['.html', '.js', '.css', '.json', '.svg', '.txt', '.mid']);
function serveClientFile(pathname, req, res) {
    let rel;
    try {
        rel = decodeURIComponent(pathname);
    }
    catch {
        return false;
    }
    if (rel === '/')
        rel = '/index.html';
    const file = node_path_1.default.resolve(CLIENT_DIST, '.' + rel);
    if (!file.startsWith(CLIENT_DIST + node_path_1.default.sep))
        return false;
    let target = file;
    if (!node_fs_1.default.existsSync(target) || !node_fs_1.default.statSync(target).isFile()) {
        // SPA fallback: unknown paths get the game page (assets 404 honestly).
        if (node_path_1.default.extname(rel))
            return false;
        target = node_path_1.default.join(CLIENT_DIST, 'index.html');
        if (!node_fs_1.default.existsSync(target))
            return false;
    }
    const ext = node_path_1.default.extname(target).toLowerCase();
    const type = MIME[ext] ?? 'application/octet-stream';
    // Hashed Vite assets never change under the same name: cache them hard so
    // repeat visits skip the Amsterdam round trip entirely. index.html stays
    // no-cache so a new deploy is picked up immediately.
    const cache = target.endsWith('index.html')
        ? 'no-cache'
        : rel.startsWith('/assets/')
            ? 'public, max-age=31536000, immutable'
            : 'public, max-age=86400';
    // The client bundle is ~900 KB raw but ~285 KB gzipped; on a far-away
    // node that difference is the whole first-load lag on a phone.
    const gzip = GZIP_EXT.has(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] ?? '');
    res.writeHead(200, {
        'Content-Type': type,
        'Cache-Control': cache,
        ...(gzip ? { 'Content-Encoding': 'gzip', Vary: 'Accept-Encoding' } : {}),
    });
    const stream = node_fs_1.default.createReadStream(target);
    if (gzip)
        stream.pipe(node_zlib_1.default.createGzip()).pipe(res);
    else
        stream.pipe(res);
    return true;
}
const gameServer = new colyseus_1.Server({
    transport: new ws_transport_1.WebSocketTransport({ server: httpServer }),
});
gameServer.define('hanoi-virtual', HanoiVirtualRoom);
// P8: restart recovery — scan the save store at boot and log its health.
// Corrupt live files are NOT deleted here: load() falls back to the .bak
// copy at join time, so a corrupt file still recovers.
// Supabase save mirror (2026-12-14): pull durable saves down before
// listening so a wiped/redeployed host disk starts from Supabase state.
// No-op when SUPABASE_URL / SUPABASE_SERVICE_KEY are unset (PC dev).
const bootStore = new saveStore_js_1.SaveStore();
void (0, supabaseSaves_js_1.restoreSavesFromSupabase)(bootStore.dir).then(() => {
    const bootScan = bootStore.verifyAll();
    console.log(`[server] save store: ${bootScan.total} saves, ${bootScan.valid} valid` +
        (bootScan.corrupt.length
            ? `, ${bootScan.corrupt.length} corrupt (${bootScan.corrupt.join(', ')}; ${bootScan.backupAvailable} with backup)`
            : ''));
    httpServer.listen(PORT, () => {
        console.log(`[server] hanoi-virtual listening on :${PORT} (room "hanoi-virtual", ${(0, config_js_1.describeConfig)(CONFIG)})`);
    });
});
//# sourceMappingURL=index.js.map