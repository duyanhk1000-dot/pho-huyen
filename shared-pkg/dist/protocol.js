"use strict";
// ============================================================================
// @hanoi-virtual/shared — P6 protocol contract.
//
// Single source of truth for the client↔server action protocol, the client
// constants (theme key, DPR cap, move rate) and the action→Sim-method
// routing table. Pure TypeScript: no engine, DOM or @colyseus/* imports —
// the server dispatcher, the client sender and the P6 harness all import
// from here, so a name that drifts in one place fails the harness, not
// silently at runtime.
//
// Message shapes (Colyseus 0.15 room messages):
//   Client → server:
//     room.send('move',    { ix, iy, run })        // movement intent (10 Hz)
//     room.send('tapmove', { x, y })               // tap-to-move target (tiles)
//     room.send('action',  { action, ...args })    // mutating Sim call
//     room.send('query',   { query, ...args })     // read-only Sim read
//   Server → client:
//     'action' { ok, msg, action, data? }          // result of an 'action'
//     'data'   { kind, data }                      // result of a 'query'
//     'world'  { bots, vendors, police, pets, thief, npcs, peds, traffic, t }
//              // ambient-entity snapshot, ~2 Hz (player pos rides the schema)
//     'chat'   { ch, who, txt }   'note' { msg, kind }   'welcome' { msg, ver }
//     'saved'  { json }  // P7: server autosave / explicit save — the raw save
//               JSON for the client to mirror into localStorage atomically.
//               Sent after every server autosave (20s) and after 'saveNow'.
//
// Movement authority (P6 decision, see p6 fix log): the server Sim is
// authoritative. The client sends intents; the room applies them to the
// calling client's Sim every server tick (Sim.movePlayer, ported verbatim
// from HTML WORLD.movePlayer) and mirrors the authoritative position in
// the room schema (x/y/zone/spd, ~10 Hz). The client PREDICTS locally
// with the same moveStep math (shared/src/simulation.ts) using the
// server-sent speed multiplier, and reconciles: snap when the drift from
// the authoritative position exceeds PREDICT_SNAP_TILES, else lerp.
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.HALL_ACTIONS = exports.FRIEND_ACTIONS = exports.TRADE_ACTIONS = exports.DEEP_NIGHT_CLOSED_ACTIONS = exports.MOD_ONLY_ACTIONS = exports.ANY_ARG_VALIDATION = exports.FIGHT_WIN_CHANCE = exports.QUERY_DEFS = exports.ACTION_DEFS = exports.PREDICT_SNAP_TILES = exports.WORLD_SNAPSHOT_HZ = exports.MOVE_SEND_HZ = exports.DPR_CAP = exports.THEMES = exports.THEME_KEY = void 0;
exports.rollFightWin = rollFightWin;
exports.validateShiftRes = validateShiftRes;
exports.isDeepNightClosedAction = isDeepNightClosedAction;
exports.resolveTradeBot = resolveTradeBot;
exports.resolveReportBot = resolveReportBot;
exports.checkTradeSide = checkTradeSide;
exports.checkArgType = checkArgType;
exports.cleanArgs = cleanArgs;
const world_js_1 = require("./world.js");
const items_js_1 = require("./items.js");
const constants_js_1 = require("./constants.js");
const world_js_2 = require("./world.js");
// ── Client constants ────────────────────────────────────────────────────────
// THEME_KEY: localStorage key for the theme choice (HTML THEME.KEY, L2867).
// NEVER stored in the save — the HTML keeps it out of serialize, so do we.
exports.THEME_KEY = 'vh_theme';
exports.THEMES = ['pixel', 'watercolor'];
// DPR_CAP: render-resolution cap (P6 lag fix, plan §7). The 2026-11-30
// frame probe measured RENDER.frame ≈ 95% of frame cost at dpr 2.75 on a
// 390×844 phone; capping at 2.0 keeps retina-class sharpness while
// cutting rasterized pixels ~1.9× vs 2.75 (2.75²/2²). The HTML caps at 3.
exports.DPR_CAP = 2;
// MOVE_SEND_HZ: client sends a 'move' intent at most this often while a
// movement key/joystick is held (and once on every input change).
exports.MOVE_SEND_HZ = 10;
// WORLD_SNAPSHOT_HZ: server 'world' broadcast rate for ambient entities
// (bots/vendors/police/pets/thief/NPCs/peds). Player position rides the schema
// at the server tick rate instead — it needs the lowest latency.
exports.WORLD_SNAPSHOT_HZ = 2;
// PREDICT_SNAP_TILES: client prediction reconciles by lerping toward the
// authoritative position; beyond this drift it snaps (teleport/jail/catch).
exports.PREDICT_SNAP_TILES = 0.75;
exports.ACTION_DEFS = {
    // ── Social (P5) ──
    talk: { method: 'talk', args: [{ k: 'npcId', t: 'string' }] },
    friendReq: { method: 'friendReq', args: [{ k: 'botId', t: 'string' }] },
    block: { method: 'block', args: [{ k: 'botId', t: 'string' }] },
    unblock: { method: 'unblock', args: [{ k: 'botId', t: 'string' }] },
    dateStart: { method: 'dateStart', args: [{ k: 'botId', t: 'string' }] },
    dateFinish: {
        method: 'dateFinish',
        args: [
            { k: 'botId', t: 'string' },
            { k: 'picks', t: 'number[]' },
        ],
    },
    gift: {
        method: 'gift',
        args: [
            { k: 'botId', t: 'string' },
            { k: 'itemId', t: 'string' },
        ],
    },
    gossip: { method: 'gossip', args: [] },
    sendChat: {
        method: 'sendChat',
        args: [
            { k: 'ch', t: 'string' },
            { k: 'text', t: 'string' },
            { k: 'peerId', t: 'string', req: false },
        ],
    },
    chatReply: { method: 'chatReply', args: [{ k: 'peerId', t: 'string' }] },
    // ── Bank / pawn ──
    deposit: { method: 'deposit', args: [{ k: 'a', t: 'number' }] },
    withdraw: { method: 'withdraw', args: [{ k: 'a', t: 'number' }] },
    payArrears: { method: 'payArrears', args: [] },
    pawnItem: { method: 'pawnItem', args: [{ k: 'id', t: 'string' }] },
    redeem: { method: 'redeem', args: [{ k: 'pid', t: 'string' }] },
    // ── Farm ──
    plant: {
        method: 'plant',
        args: [
            { k: 'i', t: 'number' },
            { k: 'crop', t: 'string' },
        ],
    },
    water: { method: 'water', args: [{ k: 'i', t: 'number' }] },
    fetchWater: { method: 'fetchWater', args: [] },
    harvest: { method: 'harvest', args: [{ k: 'i', t: 'number' }] },
    // ── Jobs / minigames ──
    startShift: { method: 'startShift', args: [{ k: 'job', t: 'string' }] },
    finishShift: {
        method: 'finishShift',
        args: [
            { k: 'id', t: 'string' },
            { k: 'res', t: 'any' },
        ],
    },
    startCast: { method: 'startCast', args: [] },
    finishCast: {
        method: 'finishCast',
        args: [
            { k: 'id', t: 'string' },
            { k: 'hit', t: 'boolean' },
            // Fishing redesign (2026-12-03): gold-zone hit, client-reported
            // (same trust model as `hit`). Absent on old clients → undefined.
            { k: 'gold', t: 'boolean', req: false },
        ],
    },
    // ── Woodcutting (2026-12-10) ──
    // Same trust model as fishing: the client plays the axe-drop mini-game
    // and reports (hit, perfect); the server recomputes the wood from its
    // own level (Sim.finishChop + chopWood — a perfect below Lv 3 is
    // demoted to a normal hit). startChop takes the tree id; finishChop
    // takes only the session id (the tree rides the session, never the
    // client). `perfect` is optional (old clients send only hit).
    startChop: { method: 'startChop', args: [{ k: 'treeId', t: 'string' }] },
    finishChop: {
        method: 'finishChop',
        args: [
            { k: 'id', t: 'string' },
            { k: 'hit', t: 'boolean' },
            { k: 'perfect', t: 'boolean', req: false },
        ],
    },
    // ── Mining (2026-12-13) ──
    // The server generates the field (Sim.startMine + genMineField);
    // the client plays the swinging-drill mini-game and reports only
    // the hauled item INDEX (finishHaul idx, −1 = empty pull) — never a
    // kind or an ore count. refillMineField regenerates the field for
    // the live session; closeMine ends it; smeltOre is 3 quang → 1 kim
    // at the cave furnace.
    startMine: { method: 'startMine', args: [] },
    finishHaul: {
        method: 'finishHaul',
        args: [
            { k: 'id', t: 'string' },
            { k: 'idx', t: 'number' },
        ],
    },
    refillMineField: { method: 'refillMineField', args: [{ k: 'id', t: 'string' }] },
    closeMine: { method: 'closeMine', args: [{ k: 'id', t: 'string' }] },
    smeltOre: { method: 'smeltOre', args: [] },
    craft: { method: 'craft', args: [{ k: 'rid', t: 'string' }] },
    cook: { method: 'cook', args: [{ k: 'rid', t: 'string' }] },
    craftBait: { method: 'craftBait', args: [] },
    exerciseStart: { method: 'exerciseStart', args: [] },
    exerciseFinish: {
        method: 'exerciseFinish',
        args: [
            { k: 'id', t: 'string' },
            { k: 'score', t: 'number' },
        ],
    },
    rest: { method: 'rest', args: [] },
    entertain: {
        method: 'entertain',
        args: [
            { k: 'kind', t: 'string' },
            { k: 'score', t: 'number', req: false },
        ],
    },
    // ── Part B fix B6 (G-4.5): clinic heal (HTML SRV.clinicHeal L2020) ─────
    // The Sim method + this entry were both missing, so the clinic act had
    // no server action to send at all. 50.000 ₫, health + stamina to 100.
    clinicHeal: { method: 'clinicHeal', args: [] },
    // ── Shops / market ──
    buy: {
        method: 'buy',
        args: [
            { k: 'shopId', t: 'string' },
            { k: 'id', t: 'string' },
            { k: 'q', t: 'number', req: false },
        ],
    },
    buyCloth: { method: 'buyCloth', args: [{ k: 'id', t: 'string' }] },
    equip: {
        method: 'equip',
        args: [
            { k: 'slot', t: 'string' },
            { k: 'id', t: 'any', req: false },
        ],
    },
    setDesign: { method: 'setDesign', args: [{ k: 'aid', t: 'any', req: false }] },
    // Chibi character creation (2026-12-08): the creation screen's BASIC
    // patch only. Sim.setBasicAppearance validates via
    // applyBasicAppearance (appearance.ts) — shop slots are never in the
    // patch and never written, so this action cannot grant shop items.
    setBasicAppearance: { method: 'setBasicAppearance', args: [{ k: 'patch', t: 'any', req: false }] },
    sellNPC: {
        method: 'sellNPC',
        args: [
            { k: 'id', t: 'string' },
            { k: 'q', t: 'number' },
        ],
        fixed: { pct: constants_js_1.DIRECT_SELL_PCT }, // HTML BUYER_PCT — server-side, never client-supplied
    },
    // ── Part B fix B8 (G-3.1): shop sell-back at the SHOP's buyback rate
    // (HTML UI.shop L3532: sellNPC(k, 1, sh.buyback)). The rate is resolved
    // server-side from SHOPS by Sim.sellToShop — the client sends only the
    // shop + item + qty, never a rate (a client-chosen pct would let a
    // player sell at 100%+ of ref).
    sellShop: {
        method: 'sellToShop',
        args: [
            { k: 'shopId', t: 'string' },
            { k: 'id', t: 'string' },
            { k: 'q', t: 'number' },
        ],
    },
    mkBuy: { method: 'mkBuy', args: [{ k: 'id', t: 'string' }] },
    mkList: {
        method: 'mkList',
        args: [
            { k: 'itemId', t: 'string' },
            { k: 'price', t: 'number' },
            { k: 'qty', t: 'number' },
        ],
    },
    mkListAsset: {
        method: 'mkListAsset',
        args: [
            { k: 'aid', t: 'string' },
            { k: 'price', t: 'number' },
        ],
    },
    mkCancel: { method: 'mkCancel', args: [{ k: 'id', t: 'string' }] },
    // P6 fix (harness catch): the haggle session flow (Sim.hagStart/hagOffer/
    // hagAccept, P4) had no ACTION_DEFS entries — the market haggle UI could
    // not call it and the dispatcher would have refused it as "not wired".
    // mode is 'sell' | 'buy' (validated by the Sim); m is the offer multiplier.
    hagStart: {
        method: 'hagStart',
        args: [
            { k: 'mode', t: 'string' },
            { k: 'id', t: 'string' },
            { k: 'qty', t: 'number' },
        ],
    },
    hagOffer: {
        method: 'hagOffer',
        args: [
            { k: 'sid', t: 'string' },
            { k: 'm', t: 'number' },
        ],
    },
    hagAccept: { method: 'hagAccept', args: [{ k: 'sid', t: 'string' }] },
    reportListing: {
        method: 'reportListing',
        args: [
            { k: 'id', t: 'string' },
            { k: 'reason', t: 'string' },
        ],
    },
    reportPlayer: {
        method: 'reportPlayer',
        args: [
            { k: 'bot', t: 'any' },
            { k: 'reason', t: 'string' },
        ],
    },
    modReport: {
        method: 'modReport',
        args: [
            { k: 'id', t: 'string' },
            { k: 'uphold', t: 'boolean' },
        ],
    },
    ugcSubmit: {
        method: 'ugcSubmit',
        args: [
            { k: 'name', t: 'string' },
            { k: 'grid', t: 'string' },
        ],
    },
    modUgc: {
        method: 'modUgc',
        args: [
            { k: 'id', t: 'string' },
            { k: 'approve', t: 'boolean' },
            { k: 'reason', t: 'string' },
        ],
    },
    swapAccept: { method: 'swapAccept', args: [{ k: 'id', t: 'string' }] },
    tradeCommit: {
        method: 'tradeCommit',
        args: [
            { k: 'bot', t: 'any' },
            { k: 'mine', t: 'any' },
            { k: 'theirs', t: 'any' },
        ],
    },
    // ── P2P trade (MP2) ──
    // Server-owned sessions in the room's SharedWorld (see p2ptrade.ts) —
    // these actions have NO Sim method; the dispatcher routes them to the
    // room's trade store via ActionContext.trade (server/src/actions.ts).
    // tradeReq is rate-limited to 1 outgoing request / 10 s per player
    // (ActionCooldowns entry in the room, TRADE_REQ_COOLDOWN_MS).
    tradeReq: { method: 'tradeReq', args: [{ k: 'peerSessionId', t: 'string' }] },
    tradeAccept: { method: 'tradeAccept', args: [{ k: 'tradeId', t: 'string' }] },
    tradeDecline: { method: 'tradeDecline', args: [{ k: 'tradeId', t: 'string' }] },
    tradeOffer: {
        method: 'tradeOffer',
        args: [
            { k: 'tradeId', t: 'string' },
            { k: 'side', t: 'any' },
        ],
    },
    tradeConfirm: { method: 'tradeConfirm', args: [{ k: 'tradeId', t: 'string' }] },
    tradeCancel: { method: 'tradeCancel', args: [{ k: 'tradeId', t: 'string' }] },
    // ── Cross-player friends + gifts (MP3) ──
    // Server-owned pending requests in the room's SharedWorld (see
    // friends.ts) — these actions have NO Sim method; the dispatcher
    // routes them to the room's friend store via ActionContext.social
    // (server/src/actions.ts). Identity is the ACCOUNT id (acc_…), never
    // a name or session id; the server resolves the requester from the
    // auth token, never from a client-supplied field. Do NOT overload the
    // bot friendReq/gift — those keep their botId key and 85% rule.
    friendReqPlayer: { method: 'friendReqPlayer', args: [{ k: 'peerAccountId', t: 'string' }] },
    friendAccept: { method: 'friendAccept', args: [{ k: 'reqId', t: 'string' }] },
    friendDecline: { method: 'friendDecline', args: [{ k: 'reqId', t: 'string' }] },
    giftPlayer: {
        method: 'giftPlayer',
        args: [
            { k: 'peerAccountId', t: 'string' },
            { k: 'itemId', t: 'string' },
        ],
    },
    // ── Quests / life ──
    claimQuest: { method: 'claimQuest', args: [{ k: 'key', t: 'string' }] },
    sleep: { method: 'sleep', args: [] },
    shower: { method: 'shower', args: [] },
    // ── Room (B4, G-1.1) ──
    // enterRoom / leaveRoom move the live position between the city and
    // the room scene (HTML WORLD.enterRoom / leaveRoom); placeDeco /
    // moveDeco / removeDeco are the HTML SRV deco mechanics (L1194-1206).
    enterRoom: { method: 'enterRoom', args: [] },
    leaveRoom: { method: 'leaveRoom', args: [] },
    // ── Temple (chùa) — hall, chant, donate, incense, bell (2026-12-06) ─
    // enterHall is room-level (no Sim method): the dispatcher seats the
    // player on a free cushion via ctx.hall (server/src/actions.ts) — the
    // 16-cushion cap needs the other live sims, which one Sim cannot see.
    // donateTemple is deliberately NOT 'donate': that name is the fame
    // donation (500k = +5 fame, no args); the temple donation takes a
    // server-whitelisted amount {a} and grants merit (công đức).
    enterHall: { method: 'enterHall', args: [] },
    leaveHall: { method: 'leaveHall', args: [] },
    chant: { method: 'chant', args: [] },
    donateTemple: { method: 'donateTemple', args: [{ k: 'a', t: 'number' }] },
    burnIncense: { method: 'burnIncense', args: [] },
    ringBell: { method: 'ringBell', args: [] },
    // Temple luck (2026-12-06 v7): exchange 10 merit for 1 real hour of
    // luck (hall action); bow to the Lady Buddha (phatba POI act).
    exchangeLuck: { method: 'exchangeLuck', args: [] },
    bowBuddha: { method: 'bowBuddha', args: [] },
    // Temple sit/stand (2026-12-06): sitCushion is room-level like
    // enterHall (the seat must be free among the live sims); standUp
    // is a Sim method (only the caller's own seat matters).
    sitCushion: { method: 'sitCushion', args: [{ k: 'i', t: 'number' }] },
    standUp: { method: 'standUp', args: [] },
    placeDeco: {
        method: 'placeDeco',
        args: [
            { k: 'item', t: 'string' },
            { k: 'x', t: 'number' },
            { k: 'y', t: 'number' },
            { k: 'rot', t: 'number', req: false },
        ],
    },
    moveDeco: {
        method: 'moveDeco',
        args: [
            { k: 'id', t: 'string' },
            { k: 'x', t: 'number' },
            { k: 'y', t: 'number' },
            { k: 'rot', t: 'number' },
        ],
    },
    removeDeco: { method: 'removeDeco', args: [{ k: 'id', t: 'string' }] },
    useItem: { method: 'useItem', args: [{ k: 'id', t: 'string' }] },
    // ── Xổ số (2026-12-03, replaces the old veso lottery) ──
    // Number-picking game, bought at the quán nước (shop 'tradac') and the
    // cửa hàng (shop 'grocery'). lottoBuy takes a picked number 00–99 + a
    // quantity (10.000 ₫/number, server-priced); lottoClaim pays out the
    // pending winnings from the last draw (never auto-paid). The panel
    // reads its state from the 'lotto' query (Sim.lottoStatus). The draw
    // itself is NOT an action — it runs server-side at 19h game time.
    lottoBuy: {
        method: 'lottoBuy',
        args: [
            { k: 'n', t: 'number' },
            { k: 'q', t: 'number' },
        ],
    },
    lottoClaim: { method: 'lottoClaim', args: [] },
    // ── Shipper ──
    acceptPosting: { method: 'acceptPosting', args: [{ k: 'id', t: 'string' }] },
    takeOrder: { method: 'takeOrder', args: [{ k: 'id', t: 'string' }] },
    pickup: { method: 'pickup', args: [] },
    deliver: { method: 'deliver', args: [] },
    failOrder: { method: 'failOrder', args: [{ k: 'why', t: 'string' }] },
    // ── Pets / thief / crime ──
    catchThief: { method: 'catchThief', args: [] },
    // Part B fix B9 (G-4.13): "Vuốt ve" — HTML UI.pet L3468 (petGain +
    // mood, 30s cooldown in the UI). Sim.petPet owns the gain + mood.
    petPet: { method: 'petPet', args: [{ k: 'id', t: 'string' }] },
    petFeed: { method: 'petFeed', args: [{ k: 'id', t: 'string' }] },
    petCollar: { method: 'petCollar', args: [{ k: 'id', t: 'string' }] },
    petToy: { method: 'petToy', args: [{ k: 'id', t: 'string' }] },
    petHouse: { method: 'petHouse', args: [{ k: 'id', t: 'string' }] },
    adoptPet: {
        method: 'adoptPet',
        args: [
            { k: 'id', t: 'string' },
            { k: 'mode', t: 'string' },
        ],
    },
    setPetMode: {
        method: 'setPetMode',
        args: [
            { k: 'id', t: 'string' },
            { k: 'mode', t: 'string' },
        ],
    },
    stealPet: { method: 'stealPet', args: [{ k: 'petName', t: 'string' }] },
    pickpocket: { method: 'pickpocket', args: [{ k: 'victim', t: 'string' }] },
    sellStolen: { method: 'sellStolen', args: [] },
    // Part B fix B9 (G-4.19): stealVehicle takes the PLAYED lockpick
    // minigame's boolean again (MP4's server roll is removed for this
    // action only — the brief's "same reasoning as B1 shifts": the
    // client plays, the server validates via the Sim's gates, kheotay ≥5
    // / safe zone / 5-min crime cooldown, and the moped watch). `mopedId`
    // is optional so the P3 harness's stealVehicle(true/false) calls keep
    // working; the client always sends the tapped bike's id. Fight keeps
    // its server roll (no client fight minigame exists).
    stealVehicle: {
        method: 'stealVehicle',
        args: [
            { k: 'success', t: 'boolean' },
            { k: 'mopedId', t: 'string', req: false },
        ],
    },
    fight: {
        method: 'fight',
        args: [{ k: 'botName', t: 'string' }],
    },
    bail: { method: 'bail', args: [{ k: 'm', t: 'number' }] },
    surrenderFine: { method: 'surrenderFine', args: [] },
    // ── VH jail 3-choice (2026-12-03): resolve a pending arrest + pay
    // bail to shorten parole. The Sim prices everything server-side
    // (fine from the pending record, 2.500₫/min); the dispatcher routes
    // these generically like bail/surrenderFine.
    arrestChoice: { method: 'resolveArrest', args: [{ k: 'choice', t: 'string' }] },
    bailParole: { method: 'bailParole', args: [{ k: 'm', t: 'number' }] },
    // ── Part B fix B11 (G-4.11): jail labour (HTML SRV.jailWork L2012).
    // The Sim method is new (the audit found none); the dispatcher routes
    // it generically like bail/surrenderFine.
    jailWork: { method: 'jailWork', args: [] },
    // ── Part B fix B11 (G-3.4): pause-on-menu (HTML CFG.pauseOnMenu L220).
    // The client sends this when a menu opens/closes (only while its
    // pause-on-menu setting is on); the room skips that sim's tick while
    // paused. Silent: no toast, no SFX (see NO_RES_SOUND in index.ts).
    menuPause: { method: 'setMenuPause', args: [{ k: 'paused', t: 'boolean' }] },
    // ── AFK freeze (user decision 2026-12-03). The client sends this on
    // visibilitychange and after ~5 min without input; the room freezes
    // that sim's survival decay while away. Silent: no toast, no SFX.
    // State, not a transaction — sendAction still attaches a fresh idem
    // key (harmless: each send is unique, so no dedup ever triggers).
    away: { method: 'setAway', args: [{ k: 'away', t: 'boolean' }] },
    // ── Part B fix B11 (G-3.4): admin mod-hold toggle (HTML UI.admin mod
    // tab L4001). Mod-gated like modReport/modUgc (MOD_ONLY_ACTIONS).
    setModHold: { method: 'setModHold', args: [{ k: 'v', t: 'boolean' }] },
    // ── Own shop / property / sinks ──
    bizLease: { method: 'bizLease', args: [{ k: 'name', t: 'string' }] },
    bizUpgrade: { method: 'bizUpgrade', args: [] },
    bizBuy: {
        method: 'bizBuy',
        args: [
            { k: 'id', t: 'string' },
            { k: 'q', t: 'number' },
        ],
    },
    bizStock: {
        method: 'bizStock',
        args: [
            { k: 'id', t: 'string' },
            { k: 'q', t: 'number', req: false },
        ],
    },
    bizPrice: {
        method: 'bizPrice',
        args: [
            { k: 'id', t: 'string' },
            { k: 'p', t: 'number' },
        ],
    },
    bizWithdraw: { method: 'bizWithdraw', args: [] },
    bizHire: { method: 'bizHire', args: [{ k: 'id', t: 'string' }] },
    bizFire: { method: 'bizFire', args: [{ k: 'i', t: 'number' }] },
    // B7 (G-4.7/G-4.15): the HTML biz/estate panels flip open/sublet with a
    // local mutation (UI.biz / UI.estate) — no SRV action exists, because
    // the HTML state lives in the page. The FS state lives server-side, so
    // the toggles need real actions (Sim.setSublet / Sim.bizToggleOpen);
    // plumbing only, same gates and effects as the HTML.
    bizToggleOpen: { method: 'bizToggleOpen', args: [] },
    buyHouse: { method: 'buyHouse', args: [] },
    buyVilla: { method: 'buyVilla', args: [] },
    buyGarage: { method: 'buyGarage', args: [] },
    buyApartment: { method: 'buyApartment', args: [] },
    buyBranch: { method: 'buyBranch', args: [] },
    donate: { method: 'donate', args: [] },
    sponsor: { method: 'sponsor', args: [] },
    moveTier: { method: 'moveTier', args: [{ k: 't', t: 'number' }] },
    setSublet: { method: 'setSublet', args: [] },
    bid: {
        method: 'bid',
        args: [
            { k: 'lotId', t: 'string' },
            { k: 'amount', t: 'number' },
        ],
    },
    contestEnter: { method: 'contestEnter', args: [{ k: 'aid', t: 'string' }] },
    // saveNow returns the save code (Sim.saveNow); the ROOM persists it to
    // the server store and mirrors it to the caller's local storage via the
    // 'saved' message — the dispatcher itself never touches a disk or a key.
    // importSave takes a base64 save code (HTML "Nhập mã lưu" or a code
    // copied from another device) and loads it into the caller's sim
    // (validate -> deserialize -> catch-up); a corrupt code is refused with
    // the Sim's reason and the current state is left untouched.
    saveNow: { method: 'saveNow', args: [] },
    importSave: { method: 'importSaveCode', args: [{ k: 'code', t: 'string' }] },
};
exports.QUERY_DEFS = {
    questState: { handler: 'questState', args: [] },
    // Phase 11: today's job postings for the notice board (UI.board) —
    // Sim.postingsSnapshot, read-only like questState.
    postings: { handler: 'postingsSnapshot', args: [] },
    shopList: { handler: 'shopList', args: [{ k: 'shopId', t: 'string' }] },
    marketList: { handler: 'marketList', args: [] },
    lots: { handler: 'lots', args: [] },
    contest: { handler: 'contest', args: [] },
    swaps: { handler: 'swaps', args: [] },
    econ: { handler: 'econSummary', args: [] },
    orders: { handler: 'ordersSnapshot', args: [] },
    farm: { handler: 'farmSnapshot', args: [] },
    roster: { handler: 'rosterSnapshot', args: [] },
    status: { handler: 'statusSnapshot', args: [] },
    scoreDesign: { handler: 'scoreDesign', args: [{ k: 'g', t: 'string' }] },
    designGrid: { handler: 'designGrid', args: [{ k: 'seed', t: 'number' }] },
    ugcQuote: { handler: 'ugcQuote', args: [] },
    // ── Xổ số (2026-12-03) ──
    // lotto returns Sim.lottoStatus: server prices (10.000 ₫/number, ×5),
    // target day, tickets held, last draw numbers + own result, pending
    // claim. Read-only like questState; the panel re-queries after a
    // lottoBuy/lottoClaim reply.
    lotto: { handler: 'lottoStatus', args: [] },
    // ── Save / load (P7) ──
    // saveCode returns the base64 save code for copy-paste ("Hiện mã lưu");
    // saveInfo returns the { name, day, cash, bank, savedAt, ver } summary
    // for the title screen / settings display.
    saveCode: { handler: 'exportSaveCode', args: [] },
    saveInfo: { handler: 'saveInfo', args: [] },
    // ── P8: server-trust queries ──
    // tradeInv returns the SERVER-side daily bot inventory (world.tradeInvFor
    // via Sim.tradeInv) — the trade UI must display this, never a client
    // value; tradeCommit ignores any client-supplied bot.inv.
    tradeInv: { handler: 'tradeInv', args: [{ k: 'botId', t: 'string' }] },
    // ── MP2: own bag for the P2P trade modal ──
    // myBag returns the CALLER's own cash + inventory (Sim.myBag). The room
    // schema mirrors the PRIMARY sim's cash/inventory (HUD), so a
    // non-primary client cannot read its own bag from the schema — this
    // read-only query is the trade modal's source of truth.
    myBag: { handler: 'myBag', args: [] },
    // ── B4 (G-1.1): room snapshot for the decorate / wardrobe panels ──
    // Sim.roomSnapshot: placed deco + owned clothes + current look.
    roomState: { handler: 'roomSnapshot', args: [] },
    // ── MP3: friends panel data (player friends + bot friends + pending
    // requests + nearby players) — server-built from the caller's Sim +
    // the room's presence map (the Sim only stores account ids, not
    // names or online state), like shopList/telemetry.
    friendsList: { handler: 'friendsList', args: [] },
    // ── Temple (chùa) — merit board (2026-12-06) ─────────────────────────
    // meritBoard is server-built from the save store (top donors by merit),
    // like friendsList — the Sim owns only the caller's own merit.
    meritBoard: { handler: 'meritBoard', args: [] },
    // ── B5 (G-4.2): bot interaction card — read-only snapshots.
    // botCard: Sim.botCardSnapshot (job/friend/rel/blocked for one bot);
    // topicReact: Sim.topicReact (the date panel's per-pick reaction —
    // the HTML reads it live in UI.dateRun, L4544).
    botCard: { handler: 'botCardSnapshot', args: [{ k: 'botId', t: 'string' }] },
    topicReact: {
        handler: 'topicReact',
        args: [
            { k: 'botId', t: 'string' },
            { k: 'topicIdx', t: 'number' },
        ],
    },
    // ── B6: small-panel snapshot (Sim.panelStateSnapshot) ─────────────────
    // Pawn tickets + branch-2 + stolen goods + rent arrears in one read —
    // the data the pawn / black-market / lot2 / locked-room panels need and
    // the Colyseus RoomState does not carry. statusSnapshot keeps its P6
    // deep-equal shape, so this lives separately.
    panelState: { handler: 'panelStateSnapshot', args: [] },
    // ── Part B fix B9 (G-4.13): the tap-pet panel's data — Sim.petCardSnapshot
    // (name/species from the world roster, affection/owned/mode/hunger/
    // collar/toy/house from the caller's petAff). Mirrors botCard.
    petCard: { handler: 'petCardSnapshot', args: [{ k: 'id', t: 'string' }] },
    // telemetry returns the room's economy-telemetry snapshot — mod-gated in
    // the dispatcher (dispatchQuery's `extra` param); the Sim has no such
    // method, so the dispatcher answers it from server data (like shopList).
    telemetry: { handler: 'telemetry', args: [] },
    // ── Part B fix B11 (G-3.5/G-3.6/G-3.4): read-only panel snapshots ────
    // bankState: Sim.bankSnapshot (interest preview + last 8 ledger rows);
    // profile: Sim.profileSnapshot (the full dossier); modState:
    // Sim.modStateSnapshot (admin cfg/eco/mod/log — mod-gated in the
    // dispatcher, like 'telemetry').
    bankState: { handler: 'bankSnapshot', args: [] },
    profile: { handler: 'profileSnapshot', args: [] },
    modState: { handler: 'modStateSnapshot', args: [] },
};
// ── MP4: server-rolled crime outcomes ──────────────────────────────────
// The HTML fight minigame is a client-side skill game with NO locked
// success chance anywhere in the HTML (fight L1324 takes the minigame's
// boolean as its input). The server roll therefore needs a chance, and
// the number below is a NEW multiplayer-policy rule, NOT a locked HTML
// number — it needs the user's veto (plan §5.1, Q6). Do not tune it
// silently.
//
// FIGHT_WIN_CHANCE 0.5: flat coin flip. No player stat in the HTML
// feeds the fight result (there is no fight skill; health/mood are
// OUTCOMES, not inputs), so no stat-weighted formula is defensible
// without inventing one. The locked result table still applies on
// either side of the roll (win +3–8k/−10 HP/+5 mood; lose −25 HP,
// lose min(cash,10k), −8 mood; police <7 tiles → wanted 1).
// STEAL_VEHICLE (B9 change): stealVehicle NO LONGER rolls server-side.
// The lockpick minigame has a real client-side skill outcome (3 pins in
// the zone — HTML MG.lockpick L4126), so Part B fix B9 restored the
// HTML shape: the client sends the played minigame's boolean (like B1
// shifts send their counters) and the server validates it through the
// Sim's gates (kheotay ≥5, safe zone, 5-min crime cooldown) + the moped
// watch. STEAL_VEHICLE_CHANCE / rollStealVehicle were removed with the
// roll; the 0.6 was borrowed from the thief's own vehicle crime rate,
// never a locked PLAYER rule. Fight keeps its roll (no client fight
// minigame exists — B5 sends only the challenge).
exports.FIGHT_WIN_CHANCE = 0.5;
/** Server-side roll for a fight outcome. `rng` is injectable so the
 *  harness can drive the distribution deterministically. */
function rollFightWin(rng = Math.random) {
    return rng() < exports.FIGHT_WIN_CHANCE;
}
/** MP4: validate a client-supplied shift result BEFORE it reaches
 *  the Sim. `res` must be a plain object whose only keys are the
 *  three counters the minigames produce, each a finite number ≥ 0.
 *  The Sim still clamps each counter to the session's max (and the
 *  session check still refuses unknown/expired ids) — this check
 *  only rejects malformed shapes (strings, arrays, negatives,
 *  NaN/Infinity, unknown keys) that the Sim would otherwise coerce
 *  silently. Returns the cleaned counters (floored, as the Sim
 *  floors them anyway). */
function validateShiftRes(res) {
    if (typeof res !== 'object' || res === null || Array.isArray(res)) {
        return { ok: false, msg: 'Kết quả ca làm không hợp lệ.' };
    }
    const out = {};
    for (const k of Object.keys(res)) {
        if (k !== 'served' && k !== 'tips' && k !== 'correct') {
            return { ok: false, msg: 'Kết quả ca làm không hợp lệ.' };
        }
        const v = res[k];
        if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) {
            return { ok: false, msg: 'Kết quả ca làm không hợp lệ.' };
        }
        out[k] = Math.floor(v);
    }
    return { ok: true, res: out };
}
// ── MP4 audit map: every 'any'-typed arg in ACTION_DEFS and where it
// is validated. The mp4 harness asserts this map covers every 'any'
// arg — a new 'any' arg with no entry here fails the suite, which is
// the regression guard against the next client-trusted hole
// (plan §5.1 general rule). 'cleanArgs' alone is NOT validation for
// 'any': it accepts anything.
exports.ANY_ARG_VALIDATION = {
    // finishShift res: validateShiftRes (above) in the dispatcher +
    // Sim.finishShift session check + clamp to the session max.
    finishShift: 'validateShiftRes shape check (dispatcher) + Sim session clamp',
    // tradeCommit mine/theirs: checkTradeSide + resolveTradeBot (P8).
    tradeCommit: 'checkTradeSide + resolveTradeBot (dispatcher)',
    // tradeOffer side: checkTradeSide inside the TradeBook (MP2).
    tradeOffer: 'checkTradeSide (TradeBook)',
    // equip id: Sim.equip refuses an id not in the wardrobe (null = unequip).
    equip: 'Sim.equip wardrobe check',
    // setDesign aid: Sim.setDesign refuses an unowned/unapproved licence.
    setDesign: 'Sim.setDesign licence check',
    // setBasicAppearance patch: Sim.setBasicAppearance applies only basic
    // slots via applyBasicAppearance (appearance.ts) — 'bald', 'heels',
    // fancy tops, unknown face presets and every shop slot are ignored.
    setBasicAppearance: 'Sim.setBasicAppearance + applyBasicAppearance basic-set validation',
    // reportPlayer bot: resolveReportBot — name from the server roster (P8).
    reportPlayer: 'resolveReportBot (dispatcher)',
};
// ── P8 trust boundary: mod-only actions + server-side bot resolution ──────
// The dispatcher (server/src/actions.ts) applies these; they live here so
// the harness can test the boundary without the server package.
// Actions that only a moderator may run. modReport/modUgc resolve reports
// and approve UGC designs — in P1–P7 any client could call them; P8 gates
// them on the account's mod flag (token role 'mod' or VH_MODS allowlist).
exports.MOD_ONLY_ACTIONS = new Set(['modReport', 'modUgc', 'setModHold']);
// ── Deep-night service gate (user order 2026-12-04 19:29) ────────────────
// Server-side mirror of venueActOpen (world.ts): 00:00–02:00 only shops /
// goods markets stay open. The client hides the buttons, but the server
// must refuse a bypassing client too — the dispatcher checks this set
// (server/src/actions.ts). NOT in this set, so they stay open:
// - shops (buy/buyCloth/sellShop/sellNPC) + the market (mk*/hag*) +
//   lotto (tickets are bought at shops);
// - room/farm (sleep/enterRoom/leaveRoom/cook/plant/water/harvest) —
//   sleep is the escape hatch out of the window;
// - temple (enterHall/leaveHall/chant/donateTemple/burnIncense/ringBell)
//   — a place of worship stays open at night, by design (2026-12-06);
// - police/jail (bail/surrenderFine/arrestChoice/bailParole/jailWork) —
//   legal/emergency, must never strand a player;
// - in-flight ship orders (pickup/deliver) — only TAKING new work
//   (takeOrder) closes; crime (fight/pickpocket/steal*) is untouched.
// Testable here without the server package (same pattern as MOD_ONLY).
exports.DEEP_NIGHT_CLOSED_ACTIONS = new Set([
    'gossip', 'talk',
    'deposit', 'withdraw', 'payArrears',
    'pawnItem', 'redeem',
    'startShift', 'finishShift',
    'exerciseStart', 'exerciseFinish',
    'entertain', 'clinicHeal', 'craft',
    'acceptPosting', 'ugcSubmit', 'swapAccept',
    'claimQuest', 'takeOrder', 'sellStolen', 'dateStart',
]);
/** Server action closed during 00:00–02:00 game time? */
function isDeepNightClosedAction(name, hour) {
    return (0, world_js_2.isDeepNightHour)(hour) && exports.DEEP_NIGHT_CLOSED_ACTIONS.has(name);
}
// MP2: the P2P trade actions (ACTION_DEFS entries above). They have no Sim
// method — the dispatcher routes them to the room's SharedWorld trade
// store (server/src/actions.ts) instead of calling sim[method].
exports.TRADE_ACTIONS = new Set([
    'tradeReq', 'tradeAccept', 'tradeDecline', 'tradeOffer', 'tradeConfirm', 'tradeCancel',
]);
// MP3: the cross-player friend/gift actions (ACTION_DEFS entries above).
// They have no Sim method — the dispatcher routes them to the room's
// SharedWorld friend store (server/src/actions.ts) instead of calling
// sim[method]. sendChat stays a Sim method for bot/global/zone lines;
// only a ch:'dm' line whose peerId is an acc_… id is routed to the
// friend store (real-player DM) by the dispatcher.
exports.FRIEND_ACTIONS = new Set([
    'friendReqPlayer', 'friendAccept', 'friendDecline', 'giftPlayer',
]);
// Temple (2026-12-06): the hall-entry action. It has no Sim method —
// the dispatcher routes it to the room (server/src/actions.ts), which
// seats the player on a free cushion from the live sims (the 16-seat
// cap is a room fact, not a Sim fact). The other temple actions
// (leaveHall/chant/donateTemple/burnIncense/ringBell/standUp) ARE Sim
// methods. sitCushion is room-level like enterHall (the seat must be
// free among the live sims).
exports.HALL_ACTIONS = new Set([
    'enterHall',
    'sitCushion',
]);
/** Resolve a client-supplied bot reference to a server-side bot object.
 *  Accepts a bot id string or `{ id }`. The returned bot carries the
 *  SERVER-side daily inventory (Sim.tradeInv) — any client-supplied `inv`
 *  is discarded, so a tampered client cannot offer itself infinite goods. */
function resolveTradeBot(sim, botArg) {
    const id = typeof botArg === 'string' ? botArg : botArg?.id;
    if (typeof id !== 'string')
        return { ok: false, msg: 'Không xác định được người giao dịch.' };
    const def = world_js_1.BOTS.find((b) => b.id === id);
    if (!def)
        return { ok: false, msg: 'Không có người này trong thành phố.' };
    return { ok: true, bot: { id: def.id, name: def.name, inv: sim.tradeInv(def.id) } };
}
/** Resolve a client-supplied bot reference for reportPlayer — the Sim only
 *  needs { id, name }; the name comes from the server roster, never from
 *  the client (a tampered client could otherwise file a report under a
 *  spoofed bot name). */
function resolveReportBot(botArg) {
    const id = typeof botArg === 'string' ? botArg : botArg?.id;
    if (typeof id !== 'string')
        return { ok: false, msg: 'Không xác định được người bị tố cáo.' };
    const def = world_js_1.BOTS.find((b) => b.id === id);
    if (!def)
        return { ok: false, msg: 'Không có người này trong thành phố.' };
    return { ok: true, bot: { id: def.id, name: def.name } };
}
/** Validate one side of a tradeCommit ({ cash?, items? }) before it reaches
 *  the Sim: cash must be a finite number ≥ 0; every item id must exist in
 *  ITEMS and every qty must be a finite number ≥ 0. (Unknown ids used to
 *  throw TypeError inside botValue / ITEMS[k].n lookups.) */
function checkTradeSide(side) {
    if (side === undefined)
        return { ok: true };
    if (typeof side !== 'object' || side === null || Array.isArray(side)) {
        return { ok: false, msg: 'Giao dịch không hợp lệ.' };
    }
    const s = side;
    if (s.cash !== undefined && (typeof s.cash !== 'number' || !Number.isFinite(s.cash) || s.cash < 0)) {
        return { ok: false, msg: 'Số tiền giao dịch không hợp lệ.' };
    }
    if (s.items !== undefined) {
        if (typeof s.items !== 'object' || s.items === null || Array.isArray(s.items)) {
            return { ok: false, msg: 'Vật phẩm giao dịch không hợp lệ.' };
        }
        for (const k of Object.keys(s.items)) {
            if (!items_js_1.ITEMS[k])
                return { ok: false, msg: 'Vật phẩm không tồn tại: ' + k + '.' };
            const q = s.items[k];
            if (typeof q !== 'number' || !Number.isFinite(q) || q < 0) {
                return { ok: false, msg: 'Số lượng vật phẩm không hợp lệ.' };
            }
        }
    }
    return { ok: true };
}
// ── Argument validation (pure — used by the server dispatcher AND the P6
// harness). Returns the cleaned positional arg list in def order, or an
// error message. `fixed` args are appended by the server, never read from
// the client payload.
// ──
function checkArgType(t, v) {
    switch (t) {
        case 'string':
            return typeof v === 'string';
        case 'number':
            return typeof v === 'number' && Number.isFinite(v);
        case 'boolean':
            return typeof v === 'boolean';
        case 'number[]':
            return Array.isArray(v) && v.every((e) => typeof e === 'number');
        case 'string[]':
            return Array.isArray(v) && v.every((e) => typeof e === 'string');
        case 'any':
            return true;
    }
}
function cleanArgs(def, payload) {
    const out = [];
    for (const a of def.args) {
        const v = payload[a.k];
        if (v === undefined || v === null) {
            if (a.req === false) {
                out.push(undefined);
                continue;
            }
            return { ok: false, msg: `Thiếu tham số: ${a.k}` };
        }
        if (!checkArgType(a.t, v)) {
            return { ok: false, msg: `Sai kiểu tham số: ${a.k}` };
        }
        out.push(v);
    }
    const fixed = def.fixed;
    if (fixed) {
        for (const k of Object.keys(fixed))
            out.push(fixed[k]);
    }
    return { ok: true, args: out };
}
//# sourceMappingURL=protocol.js.map