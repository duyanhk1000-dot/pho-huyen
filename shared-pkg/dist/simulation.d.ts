import type { LookDef } from './clothes.js';
import type { WorldSnapshot, WorldEnt } from './protocol.js';
import type { NPCDef } from './world.js';
import { type Appearance } from './appearance.js';
import type { SaveSummary } from './save.js';
import { MineStock } from './mining.js';
import type { MineKind, MineFieldItem } from './mining.js';
export interface GameStats {
    hunger: number;
    thirst: number;
    energy: number;
    health: number;
    mood: number;
    hygiene: number;
    stamina: number;
}
export declare const STAT_KEYS: (keyof GameStats)[];
export interface LedgerEntry {
    id: number;
    t: number;
    from: string;
    to: string;
    gross: number;
    tax: number;
    net: number;
    type: string;
    ref: string;
    idem: string;
}
export interface EconSnapshot {
    src: Record<string, number>;
    snk: Record<string, number>;
}
export interface EconHistEntry {
    day: number;
    src: Record<string, number>;
    snk: Record<string, number>;
}
export interface FarmPlot {
    crop: string | null;
    prog: number;
    water: number;
    dryNoted?: boolean;
}
export interface ShipState {
    orders: ShipOrder[];
    active: string | null;
    lastGen: number;
}
export interface ShipOrder {
    id: string;
    from: string;
    to: string;
    fromName: string;
    toName: string;
    dist: number;
    fee: number;
    tip: number;
    rush: boolean;
    limit: number;
    state: 'avail' | 'toPickup' | 'toDrop' | 'done';
    expires: number;
    hot?: boolean;
    t0?: number;
    tp?: number;
}
export interface BizState {
    owned: boolean;
    name: string;
    stock: Record<string, number>;
    price: Record<string, number>;
    open: boolean;
    staff: BizCandidate[];
    cands: BizCandidate[];
    rep: number;
    log: BizLogEntry[];
    sales: number;
    rev: number;
    cost: number;
    wages: number;
    dayRev: number;
    upg: boolean;
}
export interface BizCandidate {
    id: string;
    name: string;
    wage: number;
    skill: number;
}
export interface BizLogEntry {
    day: number;
    rev: number;
    upkeep: number;
    wages: number;
}
export interface MarketListing {
    id: string;
    seller: string;
    sellerName: string;
    kind: 'item' | 'ugc';
    ref: string;
    name: string;
    price: number;
    qty: number;
    status: 'active' | 'sold' | 'cancelled' | 'suspended';
    created: number;
    bound?: number;
}
export interface DesignAsset {
    id: string;
    creator: string;
    creatorName: string;
    name: string;
    grid: string;
    status: 'approved' | 'suspended';
    ver: number;
    created: number;
}
export interface UgcSubmission {
    id: string;
    name: string;
    grid: string;
    state: 'processing' | 'review' | 'approved' | 'rejected';
    t0: number;
    fee: number;
    reason: string;
    asset?: string;
}
export interface ReportEntry {
    id: string;
    kind: 'listing' | 'player';
    target: string;
    name: string;
    reason: string;
    status: 'open' | 'upheld' | 'dismissed';
    day: number;
}
export interface AuditEntry {
    t: string;
    a: string;
    p: string;
}
export interface SwapOffer {
    id: string;
    type: 'buy' | 'sell' | 'swap';
    item: string;
    q: number;
    price?: number;
    want?: string;
    wq?: number;
    bot: string;
    done: boolean;
}
export interface AuctionLot {
    id: string;
    day: number;
    kind: 'item' | 'cloth';
    ref: string;
    name: string;
    e: string;
    value: number;
    super: boolean;
    start: number;
    end: number;
    bid: number;
    bidder: string | null;
    limits: number[];
    nextBot: number;
    done: boolean;
    out: '' | 'won' | 'fail' | 'bot' | 'unsold';
}
export interface ContestEntry {
    id: string;
    name: string;
    grid: string;
    score: number;
}
export interface ContestState {
    day: number;
    theme: string;
    entries: ContestEntry[];
    mine: {
        asset: string;
        name: string;
        grid: string;
    } | null;
    judged: boolean;
    result: {
        list: {
            name: string;
            grid: string;
            score: number;
            me: boolean;
            rank: number;
        }[];
        prize: number;
    } | null;
}
/** Job contract (HTML genPostings L1020 / SRV.acceptPosting L1030).
 * P1 typed contracts/postings as MarketListing[] — wrong shape; the HTML
 * contract is {id, employer, job, wage, left, total, status, day}. */
export interface Contract {
    id: string;
    employer: string;
    job: 'waiter' | 'cashier';
    wage: number;
    left: number;
    total: number;
    status: 'active' | 'done';
    day: number;
}
/** Job posting (HTML genPostings L1020): {id, employer, job, wage, shifts, minLv}. */
export interface Posting {
    id: string;
    employer: string;
    job: 'waiter' | 'cashier';
    wage: number;
    shifts: number;
    minLv: number;
}
export interface PawnEntry {
    id: string;
    item: string;
    loan: number;
    fee: number;
    due: number;
    bound?: boolean;
}
export interface HomeState {
    type: 'rental' | 'owned' | 'villa';
    freeUntil: number;
    arrears: number;
    locked: boolean;
    deco: FurniturePlacement[];
    sublet: boolean;
    garage: boolean;
    tier?: number;
}
export interface FurniturePlacement {
    id: string;
    item: string;
    x: number;
    y: number;
    rot: number;
}
export interface WantedState {
    lvl: number;
    playSec: number;
    reason: string;
    until?: number;
}
export interface JailState {
    start?: number;
    untilPlaySec: number;
    fine?: number;
    reason: string;
    until?: number;
}
export interface ArrestPending {
    fine: number;
    minutes: number;
    reason: string;
    lvl: number;
}
export interface ParoleState {
    untilPlaySec: number;
    reason: string;
}
export declare const JAIL_SPOT: {
    x: number;
    y: number;
};
export declare const JAIL_RELEASE_SPOT: {
    x: number;
    y: number;
};
export declare const JAIL_CELL: {
    x0: number;
    x1: number;
    y0: number;
    y1: number;
};
export interface CrimeCd {
    [key: string]: number;
}
export interface ThiefState {
    active: boolean;
    mode: 'wander' | 'flee' | 'gone' | 'burglar';
    x: number;
    y: number;
    crime: string | null;
    loot: number;
    stolenPet: {
        id: string;
        name: string;
        species: 'dog' | 'cat';
        zoneId: string | null;
        col: string;
    } | null;
    stolenMoped: string | null;
    fleeT: number;
    farT: number;
    cdUntil: number;
    acc: number;
    lvl: number;
    catches: number;
    burgLoss: number;
    attempts: Record<string, number>;
    successes: Record<string, number>;
    _tele?: boolean;
}
export interface RelEntry {
    score: number;
    d: number;
    g: number;
    gd: number;
}
export interface SocialState {
    friends: string[];
    blocked: string[];
    rel: Record<string, RelEntry>;
    /** MP3: pending incoming friend requests from REAL players
     *  ({from: requester's account id, at: wall-clock ms}). The room's
     *  FriendBook is the live index; this list is the persistence — it is
     *  written into the recipient's save so a request survives a restart
     *  and is delivered on their next join. Bot friend requests never land
     *  here (the bot path auto-accepts or drops immediately). */
    pendingReqs?: {
        from: string;
        at: number;
    }[];
    /** NPC smartness (2026-12-03): per-bot grudge after a successful
     *  pickpocket ({untilDay, count}). Optional — absent = no grudge, same
     *  pattern as locked/boundInv; no migration, defensive defaults. */
    grudge?: Record<string, {
        untilDay: number;
        count: number;
    }>;
}
export interface PetAffEntry {
    v: number;
    day?: number;
    gained?: number;
    owned?: boolean;
    hunger?: number;
    mode?: 'follow' | 'home' | null;
    species?: 'dog' | 'cat';
    homeZone?: string | null;
    findT?: number;
    collar?: number;
    toy?: number;
    house?: number;
}
export interface PetAff {
    [petId: string]: PetAffEntry;
}
export interface PetRespawnEntry {
    petId: string;
    zoneId: string | null;
    species: 'dog' | 'cat';
    duePlaySec: number;
}
export interface PetExtraEntry {
    id: string;
    name: string;
    species: 'dog' | 'cat';
    zoneId: string | null;
    col: string;
}
export interface CrimeLogEntry {
    t: number;
    k: string;
}
export interface ThiefLogEntry {
    day: number;
    crime: string;
    bounty: number;
}
export interface BurgState {
    active: boolean;
    startPlaySec: number;
    holdSec: number;
    totalSec: number;
    cap: number;
    guarded: boolean;
    acc: number;
    cdUntil: number;
    report: number;
    loss: number;
}
export interface LottoTicket {
    /** Picked number 00–99. */
    n: number;
    /** Quantity of this number. */
    q: number;
}
export interface LottoState {
    /** Target draw day of the tickets currently held (0 = none). */
    day: number;
    /** Tickets for `day`. */
    tickets: LottoTicket[];
    /** Last day drawn (0 = never). */
    drawnDay: number;
    /** The 10 numbers of the last draw (day `drawnDay`). */
    numbers: number[];
    /** Unclaimed winnings from the last draw, if any — expires at the
     *  next draw. */
    pending: {
        day: number;
        amount: number;
    } | null;
    /** Result of the last draw for this player (win 0 = lost / no ticket). */
    lastResult: {
        day: number;
        win: number;
    } | null;
}
export interface AuctionWon {
    [itemId: string]: number;
}
export interface QuestProgress {
    id: string;
    key: string;
    state: 'active' | 'done' | 'claimed';
    p: number;
    daily?: boolean;
}
export interface SkillLevel {
    lv: number;
    xp: number;
}
export interface BuffState {
    type: string;
    base: number;
    dayStart: number;
}
export interface EventState {
    lots: AuctionLot[];
    contest: ContestState | null;
    last?: ContestState | null;
}
export interface PlayerState {
    ver: number;
    flood: number;
    ev: EventState | null;
    name: string;
    look: LookDef;
    /** Chibi (2026-12-08): the skeleton + skin look. Serialised in the
     *  save; old saves have none and default to appearanceFromLook(look)
     *  on load, so the plain look survives untouched. */
    appearance: Appearance;
    id: string;
    savedAt: number;
    clock: number;
    weather: 'sun' | 'cloud' | 'rain';
    wxNext: number;
    lastHr: number;
    lastDay: number;
    playSec: number;
    cash: number;
    bank: number;
    till: number;
    locked: number;
    ledger: LedgerEntry[];
    base: {
        cash: number;
        bank: number;
        till: number;
    };
    idem: Record<string, number>;
    idemQ: string[];
    txn: number;
    econ: EconSnapshot;
    econHist: EconHistEntry[];
    stats: GameStats;
    warn: Record<string, number>;
    charXp: number;
    skills: Record<string, SkillLevel>;
    jobs: Record<string, SkillLevel>;
    fat: Record<string, number>;
    xpDone: Record<string, number>;
    inv: Record<string, number>;
    boundInv: Record<string, number>;
    wardrobe: string[];
    licenses: string[];
    qi: QuestProgress[];
    daily: string[];
    cnt: Record<string, number>;
    demand: Record<string, number>;
    farm: {
        plots: FarmPlot[];
        water: number;
    };
    woodcut: Record<string, {
        left: number;
        stumpUntil: number;
    }>;
    ship: ShipState;
    contracts: Contract[];
    postings: Posting[];
    biz: BizState;
    mk: {
        listings: MarketListing[];
    };
    assets: DesignAsset[];
    subs: UgcSubmission[];
    reports: ReportEntry[];
    apts: number;
    branch2: {
        owned: boolean;
    };
    fameDonated: number;
    merit: number;
    luckUntil: number;
    sponsorWeek: number;
    lotto: LottoState;
    auctionWon: AuctionWon;
    pawn: PawnEntry[];
    home: HomeState;
    wanted: WantedState;
    jail: JailState | null;
    arrestPending: ArrestPending | null;
    parole: ParoleState | null;
    carry: {
        type: string;
        name?: string;
        value?: number;
    } | null;
    hot: number;
    crimeCd: CrimeCd;
    tradeCd: CrimeCd;
    crimeLog: CrimeLogEntry[];
    social: SocialState;
    petAff: PetAff;
    petRespawn: PetRespawnEntry[];
    petExtra: PetExtraEntry[];
    petRespawnSeq: number;
    burg: BurgState;
    thief: ThiefState;
    fame: number;
    buff: BuffState | null;
    gossipUntil: number;
    thiefLog: ThiefLogEntry[];
    pos: {
        x: number;
        y: number;
        scene: string;
    };
    audit: AuditEntry[];
    bizBudget: number;
    mkBudget: number;
    session: {
        kind: string;
        day: number;
    } & Record<string, unknown> | null;
    flags: Record<string, number>;
    swaps?: SwapOffer[] | null;
    swapDay?: number;
    lastEvDay?: number;
}
export interface ServerCallbacks {
    onNote?: (msg: string, kind: 'info' | 'good' | 'warn' | 'crime' | 'quest' | 'win') => void;
    onChange?: () => void;
    onTeleport?: (scene: string) => void;
    onNoteCB?: (msg: string, kind: string) => void;
    /** P5: ambient bot chatter line (CHAT.botTick) + DM bot replies are NOT
     * emitted here — DM replies are returned by chatReply() so the caller can
     * schedule them after the delay. Only the ambient (botTick) lines flow
     * through this callback; the server broadcasts them to the room. */
    onChat?: (ch: 'global' | 'zone', who: string, txt: string) => void;
    /** P8: called on EVERY ledger posting (post() success) — the server's
     *  economy telemetry aggregates these across all sims for the dashboard.
     *  Metadata only (type + amounts + from/to), never player-identifying
     *  beyond the account key the room passes in its own closure. */
    onEcon?: (e: {
        type: string;
        gross: number;
        tax: number;
        from: string;
        to: string;
    }) => void;
    /** MP4: called when a client-supplied minigame result is out of
     *  range for its session (finishShift counter above the session max,
     *  exercise/entertain score outside [0,1], malformed shift result).
     *  The room counts these in telemetry (`minigameAnomalies`) — the
     *  value itself is still clamped/refused by the Sim, so the callback
     *  is detection only, never the enforcement. */
    onAnomaly?: (kind: string) => void;
    /** Xổ số: a note for the DRAWING player only (own win/loss), NOT
     *  broadcast to the room — onNote broadcasts to everyone, which
     *  would spam one line per online player at 19h. The room sends
     *  this to the caller only. */
    onNoteSelf?: (msg: string, kind: 'info' | 'good' | 'warn' | 'crime' | 'quest' | 'win') => void;
    /** Xổ số: the 19h draw happened (day + the 10 day-seeded numbers).
     *  The room broadcasts the announcement ONCE per game day (see the
     *  lottoAnnouncedDay gate in server/src/index.ts) — every Sim draws
     *  the same numbers for the same day, but each Sim crosses 19h at a
     *  different real time, so an ungated broadcast would spam one
     *  announcement per online player. */
    onLottoDraw?: (day: number, numbers: number[]) => void;
}
export interface OkResult<T = {}> {
    ok: true;
    msg: string;
}
export interface NoResult {
    ok: false;
    msg: string;
    dup?: boolean;
}
export type Result<T = {}> = (OkResult<T> & T) | NoResult;
export declare const ok: <T = {}>(msg?: string, extra?: T) => OkResult<T> & T;
export declare const no: (msg: string) => NoResult;
export declare const ECON_LABEL: Record<string, string>;
export declare const BUFF_LABEL: Record<string, string>;
/** Runtime NPC route state (2026-12-13 collision fix): BFS legs from
 * findWalkPath + the target they were computed for. Never saved. */
export interface NavPathState {
    path?: {
        x: number;
        y: number;
    }[];
    pathTx?: number;
    pathTy?: number;
    pathAge?: number;
}
export interface WildPet extends NavPathState {
    id: string;
    name: string;
    species: 'dog' | 'cat';
    zoneId: string | null;
    col: string;
    wr: number;
    homeX: number;
    homeY: number;
    x: number;
    y: number;
    tx: number;
    ty: number;
    wait: number;
    moving: boolean;
}
export interface StaffEnt {
    id: string;
    name: string;
    poi: string;
    look: LookDef;
    x: number;
    y: number;
    fl: boolean;
}
export interface OwnedPet extends NavPathState {
    id: string;
    name: string;
    species: 'dog' | 'cat';
    col: string;
    x: number;
    y: number;
    tx: number;
    ty: number;
    wait: number;
    moving: boolean;
    placed: boolean;
    atHome: boolean;
    rep: number;
}
export interface MopedState {
    id: string;
    x: number;
    y: number;
    cdUntil: number;
}
export interface BotEnt extends NavPathState {
    id: string;
    name: string;
    look: LookDef;
    x: number;
    y: number;
    tx: number;
    ty: number;
    tgtKey: string | null;
    wait: number;
    moving: boolean;
    say: string;
    sayT: number;
    speed: number;
    hunger: number;
    energy: number;
    cash: number;
    goal: BotGoal | null;
}
/** NPC smartness: the four scored bot activities (option 1). */
export type BotGoal = 'eat' | 'work' | 'rest' | 'wander';
/** Price of a bot meal (ITEMS.banhmi.p — the bot eats what the player eats). */
export declare const BOT_EAT_PRICE: number;
/** NPC smartness — utility scores for one bot (pure, exported for tests).
 * Eat 90/55 by hunger (+15 at meal hours), Work 80/45 by cash (+15 in the
 * 6–17h day, +15 more when too broke to eat), Rest 85/40 by energy (+20 at
 * night 21–5h), Wander always 25. 'Dạo phố' bots have no job, so Work is 0;
 * a bot that cannot afford a meal scores Eat 0 (it must work first). */
export declare function scoreBotGoals(hunger: number, energy: number, cash: number, job: string, hour: number): Record<BotGoal, number>;
/** NPC smartness — pick the winning goal. On a tie the bot KEEPS its
 * current goal (no flip-flopping); with no current goal the priority
 * order eat > work > rest > wander breaks the tie deterministically. */
export declare function pickBotGoal(scores: Record<BotGoal, number>, current: BotGoal | null): BotGoal;
export interface VendorEnt extends NavPathState {
    name: string;
    shop: string;
    look: LookDef;
    say: string;
    icon: string;
    goods: string;
    cart: string;
    zone: string;
    x: number;
    y: number;
    tx: number;
    ty: number;
    wait: number;
    moving: boolean;
    sayT: number;
    speed: number;
}
export interface PoliceEnt extends NavPathState {
    id: string;
    look: LookDef;
    x: number;
    y: number;
    wp: {
        x: number;
        y: number;
    }[];
    wi: number;
    st: 'patrol' | 'pursue' | 'arrest';
    speed: number;
    say: string;
    sayT: number;
}
/** Phase 7: generic pedestrian (HTML WORLD.peds, spawnEntities L2610).
 * Ambient only — no name, no shop, no quest. Same wander state machine
 * as the bots (wait → pick a nearby walkable tile → walk → wait), speed
 * 1.1–1.8 tiles/s. `home` is the spawn tile (HTML mkEnt home). say/sayT
 * is the victim bubble the thief sets on a pickpocket (HTML
 * thiefTryCrime L1667-1679); B2 carries it in the snapshot, so the
 * client draws the bubble like the HTML. */
export interface PedEnt extends NavPathState {
    id: string;
    look: LookDef;
    x: number;
    y: number;
    tx: number;
    ty: number;
    homeX: number;
    homeY: number;
    wait: number;
    moving: boolean;
    say: string;
    sayT: number;
    speed: number;
}
/** Phase 7: pedestrian count (HTML spawnEntities L2610: `for i<46`). */
export declare const PED_COUNT = 46;
/**
 * Late-night hours (user order 2026-12-04: "buổi tối muộn (từ 22h đến
 * 4h sáng) đường phố vắng vẻ hơn"). 22:00–04:00 game time.
 */
export declare const LATE_NIGHT_START_HOUR = 22;
export declare const LATE_NIGHT_END_HOUR = 4;
/** True during the late-night window (22:00–04:00 game time). */
export declare function isLateNightHour(hour: number): boolean;
/**
 * Visible peds late at night: 12 of the 46 (~26%) stay out; the rest
 * are home. "Vắng vẻ hơn", not empty — a few late-night wanderers is
 * the point. The full 46 still spawn and wander server-side (the
 * pickpocket pool and the world RNG stream are unchanged); only the
 * roster the client draws is capped (rosterSnapshot), so the count
 * follows the clock with no world rebuild.
 */
export declare const LATE_NIGHT_PED_COUNT = 12;
/**
 * Deep-night hours (user order 2026-12-04 19:29: "Đêm khuya từ 0h đến
 * 2h, cho rất vắng") — the 00:00–02:00 window sits INSIDE the 22:00–04:00
 * window, so the stricter cap wins there: only 3 of the 46 peds stay out
 * (~7% — "rất vắng", not empty). Same rosterSnapshot-cap mechanism as
 * the late-night rule: the full 46 still spawn and wander server-side
 * (pickpocket pool + RNG untouched), only the roster the client draws is
 * capped, so the count follows the clock with no world rebuild.
 */
export declare const DEEP_NIGHT_PED_COUNT = 3;
/** How many peds the roster shows at a given game hour. */
export declare function activePedCount(hour: number): number;
/** Phase 12: one moving traffic vehicle (HTML WORLD.traffic, spawnEntities
 * user file L2623-2624). Decorative only — drives along a
 * road lane and wraps at the map edge; never collides with the player
 * and never causes accidents (the HTML has no traffic-accident system;
 * the "accident −30% cash" rule is NewLife's, not VH's).
 * `axis` is the travel axis ('x' = drives along x, lane is a y row;
 * 'y' = drives along y, lane is an x column); `p` is the position along
 * the travel axis in tiles; `lane` is the fixed cross-axis tile. `lim`
 * is the wrap limit for `p` (v9.3: a horizontal lane that crosses the
 * temple ends at the temple's west edge, so its cars turn there at
 * x=79 instead of the map edge — otherwise MW-2 / MH-2, the HTML
 * limits). v9.6: a temple-lane car that TURNS onto the vertical road
 * becomes an ordinary 'y' vehicle (lane 80/81, lim MH-2). */
export interface TrafficVeh {
    id: string;
    axis: 'x' | 'y';
    lane: number;
    dir: 1 | -1;
    p: number;
    lim: number;
    speed: number;
    kind: 'moto' | 'car';
    col: string;
}
/** Phase 12: traffic count (HTML spawnEntities user file L2623: `for i<40`). */
export declare const TRAFFIC_COUNT = 40;
/** Phase 12: vehicle body colours (HTML spawnEntities L2622, in order). */
export declare const TRAFFIC_COLORS: string[];
/** Fixed looks for the two pushcart vendors, matching their identities. */
export declare const VENDOR_LOOKS: Record<string, LookDef>;
/** Fixed looks for the four quest NPCs, matching their identities. */
export declare const NPC_LOOKS: Record<string, LookDef>;
/** Deterministic look for an id (fallback for harness-built entities that
 * carry no stored look, e.g. setNearbyBots() stand-ins): same id → same look. */
export declare function seededLook(id: string): LookDef;
/** Convert a stored LookDef to the protocol wire shape (string fields). */
export declare function lookWire(look: LookDef): {
    skin: string;
    hair: string;
    top: string;
    bottom: string;
};
export interface TierInfo {
    n: string;
    rent: () => number;
    cap: number;
    sleep: number;
    desc: string;
}
export declare const TIERS: TierInfo[];
export interface QuestLike {
    goal: {
        ev: string;
        key?: string;
        n: number;
        sum?: boolean;
    };
    title: string;
    reward: {
        cash: number;
        xp: number;
    };
    at?: string;
    ch?: string;
}
export declare const QDEF: Record<string, QuestLike>;
export declare function moveStep(pos: {
    x: number;
    y: number;
}, ix: number, iy: number, run: boolean, dt: number, speed: number, canStand: (x: number, y: number, r: number) => boolean): {
    x: number;
    y: number;
    moving: boolean;
    mx: number;
    my: number;
    moved: number;
};
/** Tolerance added to the legal per-tick distance (tiles) — covers
 *  float rounding and the 100 ms tick jitter, not real extra speed. */
export declare const MOVE_SPEED_TOLERANCE = 0.5;
/** A tap-to-move target further than this from the player is clamped
 *  (a tap across the map is a UI accident, not a teleport). */
export declare const MOVE_MAX_TAP_DIST = 30;
/** Speed violations inside this window count toward a kick. */
export declare const MOVE_VIOLATION_WINDOW_MS = 60000;
/** Violations in one window before the room kicks the client. */
export declare const MOVE_VIOLATIONS_TO_KICK = 3;
/** MP4: sustained-violation window for the mod-review flag (1 hour). */
export declare const MOVE_FLAG_WINDOW_MS = 3600000;
/** MP4: violations per account inside MOVE_FLAG_WINDOW_MS before the
 *  account is flagged for mod review (>10/hour, plan §5.2). Flag only —
 *  no auto-kick in this phase (kick is a user decision). */
export declare const MOVE_FLAG_THRESHOLD = 10;
/** MP4: a mod-review flag — one per account per hour-window crossing.
 *  Count only + the account id (mods need to know WHO to review; the
 *  dashboard is mod-gated). No positions, no names. */
export interface MoveViolationFlag {
    accountId: string;
    violations: number;
    firstAt: number;
    lastAt: number;
}
/** MP4: windowed movement-anomaly counting (pure — no server, no Sim).
 *  The room feeds it one record per speed violation (SharedWorld
 *  applyMove); the tracker keeps per-account timestamps inside the
 *  1-hour window and raises one flag when an account crosses
 *  MOVE_FLAG_THRESHOLD. The flag fires ONCE per crossing (at count
 *  threshold+1); further violations in the same window only update
 *  the count/lastAt on the open flag. A new window starts a new flag. */
export declare class MoveAnomalyTracker {
    private readonly perAccount;
    private readonly _flags;
    /** Record one violation for an account at `nowMs`. Returns the
     *  account's violation count inside the window, and the flag if
     *  this record raised a NEW one (null otherwise). */
    record(accountId: string, nowMs: number): {
        count: number;
        flag: MoveViolationFlag | null;
    };
    /** Violations for one account inside the window at `nowMs`. */
    count(accountId: string, nowMs: number): number;
    /** All flags raised so far (copies — the dashboard must not mutate them). */
    flags(): MoveViolationFlag[];
}
/** Legal displacement for one tick: walkSpeed × speedMul × (run ? 1.5 : 1)
 *  × dt, plus tolerance. `speedMul` is the Sim's own value (vehicle,
 *  weather, flood, stats) — the check can never be stricter than the
 *  movement it guards. */
export declare function maxMoveStep(speedMul: number, run: boolean, dt: number): number;
/** Check one applied step. Returns the travelled distance and the legal
 *  maximum so the room can log the overshoot (telemetry counter only —
 *  no names or positions in the log). */
export declare function checkMoveStep(prev: {
    x: number;
    y: number;
}, next: {
    x: number;
    y: number;
}, speedMul: number, run: boolean, dt: number): {
    ok: boolean;
    dist: number;
    max: number;
};
/** Clamp a tap-to-move target to the map bounds and to at most
 *  MOVE_MAX_TAP_DIST tiles from the player. Never throws. B4 (G-1.1):
 *  the room scene is ROOM.W+2 × ROOM.H+2, so a room tap clamps to the
 *  room bounds, not the city map — otherwise a tap on the room's top
 *  row / left column (y < 1 or x < 1) is dragged to (1, 1). */
export declare function clampTapTarget(px: number, py: number, tx: number, ty: number, maxDist?: number, bounds?: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
}): {
    x: number;
    y: number;
};
export declare class Sim {
    private s;
    private cb;
    private floodTiles;
    private _catchUp;
    private nowFn;
    constructor(opts?: {
        now?: () => number;
        worldSeed?: number;
    });
    /** Wall-clock ms (injected in tests, real Date.now() on the server). */
    now(): number;
    private worldSeed;
    private wrng;
    /** Local uniform random in [0,1). */
    private wrnd;
    private petRng;
    /** Local uniform random in [0,1) from the pet stream. */
    private prnd;
    /** Local pick (same shape as the shared pick(), on the world stream). */
    private wpick;
    /** Local random integer in [a,b] inclusive. */
    private wri;
    private shifts;
    private casts;
    private exs;
    private chops;
    private mines;
    private mineStock;
    private mineOnChange;
    private hag;
    private modHold;
    /** P6: hold/release the UGC auto-approval queue (moderator panel). */
    setModHold(v: boolean): void;
    private menuPausedFlag;
    /** Called by the 'menuPause' action (client menu open/close). */
    setMenuPause(v: boolean): Result;
    /** True while the client has a menu open (and pause-on-menu is on). */
    menuPaused(): boolean;
    private awayFlag;
    /** Called by the 'away' action (client visibility / idle timer). */
    setAway(v: boolean): Result;
    /** True while the client reports the player away. */
    away(): boolean;
    setNearbyBots(bots: {
        x: number;
        y: number;
    }[]): void;
    /** Bots within r tiles of the player (HTML: WORLD.bots filter). */
    private botsNear;
    /** NPC smartness — harness hook (same pattern as setNearbyBots): patch one
     * live bot's needs/goal/position for tests. Returns false for unknown ids.
     * The server never calls it. */
    stageBot(id: string, patch: Partial<Pick<BotEnt, 'hunger' | 'energy' | 'cash' | 'goal' | 'wait' | 'moving' | 'x' | 'y' | 'tx' | 'ty'>>): boolean;
    /** FRIEND bots within r tiles of the player (HTML SRV.entertain). */
    private friendsNear;
    private bots;
    private vendors;
    private police;
    private peds;
    private traffic;
    private tcount;
    private trafficTt;
    private chatT;
    private tipLast;
    /** NPC smartness: the tip context for this player right now. */
    private tipCtx;
    private lastChatMs;
    /** The simulated-player roster — a copy, for the harness / P6. */
    botsRoster(): BotEnt[];
    /** The pushcart-vendor roster — a copy, for the harness / P6. */
    vendorsRoster(): VendorEnt[];
    /** The police patrol roster — a copy, for the harness / P6. */
    policeRoster(): PoliceEnt[];
    /** Phase 7: the pedestrian roster — a copy, for the harness / P6. */
    pedsRoster(): PedEnt[];
    /** Phase 12: the moving-traffic roster — a copy, for the harness / P6. */
    trafficRoster(): TrafficVeh[];
    /** Part B fix B12 (D1): the live HTML WORLD.tcount — how many of the
     *  40 spawned vehicles are currently moving/drawn (16 normally, 40 in
     *  rush, ×0.8 in rain, ramping ±1 per 0.25 s). */
    trafficCount(): number;
    /** Static NPC positions (HTML WORLD.spawnEntities: Cô Lan by the room
     * door, Hùng/Tư/Sáu by their POI's staff spot). P6 renders the NPCs here;
     * talk() fires the quest event (no proximity gate — the HTML dialog has
     * none either; the client only offers the act near the POI).
     * MP1: Cô Lan stands 2.5 tiles LEFT of the room door, not right — the
     * HTML spot (+2.5) lands at (9.0, 31.0), 0.71 tiles from the spawn
     * centre (8.5, 31.5), i.e. on top of every fresh spawn. The mirrored
     * spot (4.0, 31.0) is 4.53 tiles away and the same distance from the
     * door. Flagged for the user's veto (see the MP1 fix log). */
    npcPositions(): {
        id: string;
        name: string;
        x: number;
        y: number;
        poi: string;
        look: LookDef;
    }[];
    private wild;
    private mopeds;
    private staff;
    private owned;
    private policeDistOverride;
    setPoliceDist(d: number | null): void;
    policeDist(): number;
    /** The wild (unowned) pet roster — a copy, for the harness / P6. */
    wildPets(): WildPet[];
    /** Part B fix B3 (owned-pet follow): the adopted pets as snapshot
     *  entries (kind 'pet', live follow/home positions) — shared by
     *  rosterSnapshot() and the server's multi-player broadcast merge
     *  (each owner's pet lives in their own sim; see server index.ts). */
    ownedPetEnts(): WorldEnt[];
    /** Part B fix B3 (G-5.1): the shop-staff roster — a copy, for the harness. */
    staffRoster(): StaffEnt[];
    /** Part B fix B3 (owned-pet follow): the adopted-pet roster — a copy. */
    ownedPets(): OwnedPet[];
    /** The parked-moped pool — a copy, for the harness / P6. */
    parkedMopeds(): MopedState[];
    private thiefTarget;
    private thiefWaitT;
    private thiefNav;
    private barkCd;
    private thiefSpawned;
    private thiefLookCache;
    /** B2 (G-2.1): the thief's "❗" bubble (HTML thiefDiscover L1652 /
     *  thiefBurglarDiscover L1718: e.say='❗', e.sayT=5). Runtime-only on
     *  purpose: the HTML keeps say/sayT on the WORLD entity, NOT in
     *  S.thief, so the bubble must not enter the save (the P7 save-parity
     *  tests pin S.thief field-for-field against the HTML). Set on
     *  discover, decayed in thiefTick, read by rosterSnapshot. */
    private thiefSay;
    private thiefSayT;
    private tradeTaken;
    setCallbacks(cb: ServerCallbacks): void;
    getState(): PlayerState | null;
    setState(state: PlayerState): void;
    /** P6 fills the flood grid (same patches WORLD.build marks). */
    setFloodTiles(tiles: Uint8Array): void;
    private note;
    /** Xổ số: same toast + sys chat line as note(), but delivered to the
     *  drawing player ONLY (the room routes onNoteSelf to the caller).
     *  Falls back to the broadcast note when no onNoteSelf is wired
     *  (unit tests, single-player harnesses). */
    private noteSelf;
    private changed;
    private acct;
    post(o: {
        gross: number;
        tax?: number;
        from: string;
        to: string;
        type: string;
        ref?: string;
        idem?: string;
        fromFree?: boolean;
        toLocked?: boolean;
    }): Result<{
        e: LedgerEntry;
    }>;
    reconcile(): Record<string, {
        ledger: number;
        balance: number;
        ok: boolean;
    }>;
    private earn;
    /** Anti-clone (2026-12-03): an earning whose value stays bound — the
     * proceeds of selling a bound unit to an NPC. The cash is spendable
     * but never transferable, exactly like the starter money. */
    private earnLocked;
    /** Locked money sitting in cash (the part of `locked` that is in cash). */
    lockedCash(): number;
    /** Locked money sitting in the bank (the rest of the locked pool). */
    lockedBank(): number;
    /** Transferable cash: cash minus the locked part sitting in cash. */
    freeCash(): number;
    /** How many units of an item are bound (bought with locked money). */
    boundOf(id: string): number;
    /** How many units of an item are free to gift/trade. */
    unboundOf(id: string): number;
    /** Reclassify up to `amt` of free money as locked (capped at total
     * wealth). Used when a bound unit is sold to an NPC and the free
     * portion of the proceeds must stay locked — e.g. a swap sale whose
     * bound part cannot be separated into its own earn() call. */
    private lockAmount;
    /** The exact locked amount a spend of `gross` out of `acct` would burn
     * (locked-first). Buy paths use it to decide how many purchased units
     * are bound. Does not mutate state. */
    private lockedBurnFor;
    spend(amt: number, type: string, ref: string, idem?: string): Result;
    money(): number;
    taxOf(amt: number): number;
    day(): number;
    hour(): number;
    hhmm(): string;
    isNight(): boolean;
    dayName(): string;
    dow(): number;
    isWeekend(): boolean;
    rush(): boolean;
    rushMul(): number;
    flooded(): boolean;
    eventOpen(): boolean;
    private live;
    /** The live position (HTML SRV.pos) — what the player is actually at. */
    getPos(): {
        x: number;
        y: number;
        scene: string;
    };
    /** HTML SRV.setPos (L698): moves the LIVE position (not the saved S.pos). */
    setPos(x: number, y: number, scene: string): void;
    private navT;
    /** Tap-to-move target (tiles, city scene). Cleared on arrival, on manual input, or when blocked. */
    setNavTarget(x: number, y: number): void;
    /** Current tap-to-move target, or null. */
    navTarget(): {
        x: number;
        y: number;
    } | null;
    /** P6 standable check for the player — all 4 corners at radius r must be
     * walkable (HTML canStand). City: walkableApprox over the LAYOUT building
     * rects (the same approximation the client predictor uses) PLUS the
     * per-tile water grid (P6-WATER: HTML blk water tiles — the LAYOUT rects
     * never covered the lakes). Room: inside the 9×8 room and off the fixed
     * furniture tiles — DEVIATION: the HTML room has its own blk grid, which
     * the FS has no copy of yet, so the furniture is approximated by its
     * ROOM.fixed tiles.
     * Legacy escape: a player whose CURRENT position already overlaps water
     * (any corner on a water tile — a pre-fix save stranded on the lake, or
     * a step out of it whose trailing corner still overlaps) may step
     * anywhere until the current position is water-free again; otherwise
     * they could never walk out, because every position within 0.26 tiles
     * of the shore on the land side is unstandable by the corner rule.
     * Blocking resumes the moment the current position is water-free — and
     * an approaching player stops exactly there, so the hatch can never let
     * a land player step IN (the stop position passed the same check). */
    private canStandAt;
    /** HTML WORLD.movePlayer (L2793-2810), ported verbatim. Input (ix, iy) is
     * screen-space; the ground vector is mx=(u+v)/√2, my=(v-u)/√2. Speed is
     * CFG.walkSpeed * speedMul(); run ×1.5 only when stamina>0 AND thirst>0
     * (else run=false — the stat-0 rule). Axis-separated collision, r=0.26.
     * When idle the nav target steers straight-line (see setNavTarget).
     * DEVIATIONS: (1) no full scene blk grid — collision uses walkableApprox
     * (LAYOUT rects) in the city and the ROOM.fixed approximation in the
     * room (B4: room coords are SCENE coords now, fixed lookup at −1;
     * placed non-flat deco also blocks, via canStandAt above — HTML
     * buildRoom blk); the HTML blocks per-tile blk. Water IS per-tile now (P6-WATER:
     * the two lake/pond ellipses), and the fountain 2x2 is per-tile too
     * (2026-12-04 fix: FOUNTAIN_TILES in walkableTile); the remaining blk
     * tiles (banyan props, jail bars, random decor trees) are still approximated.
     * (2) Nav is straight-line, no A*. (3) setFace/P.anim are
     * render-only — the client derives facing from the returned (mx, my) /
     * position deltas; the Sim keeps no facing/anim state. */
    movePlayer(dt: number, ix: number, iy: number, run: boolean): {
        x: number;
        y: number;
        moving: boolean;
        mx: number;
        my: number;
    };
    /** HTML WORLD.floodAt (L2637): tile is a flood tile AND flood >= 0.35. */
    floodAt(x: number, y: number): boolean;
    /** HTML SRV.sessionStart (L630): marks the active minigame session. */
    sessionStart(kind: string, id?: string): void;
    /** HTML SRV.sessionEnd (L631): clears the session only if it matches. */
    sessionEnd(kind?: string, id?: string): void;
    private addStat;
    eff(): number;
    vehicle(): string | null;
    /** In the temple grounds (city scene, Z25/Z35)? v8 (2026-12-06): the
     *  two zones are one large temple complex, pedestrian-only. */
    inTempleGrounds(): boolean;
    /** The vehicle to show and to drive with. A car cannot drive into
     *  the temple area (user order 2026-12-06: "ô tô ko đi đc vào giữa
     *  z25 và z35") — inside the grounds the player is on foot, so the
     *  car is parked at the edge: no car speed (speedMul) and no car
     *  sprite (hudSnapshot / presence). The owned vehicle is untouched
     *  (vehicle() still returns it), so leaving the grounds brings the
     *  car back. Motorbikes and bicycles are not banned (the user named
     *  only the car) and keep working inside.
     *  v9.3 (2026-12-07, user clarification "xe vẫn đi đc trên đường
     *  dọc, nhưng ko đc đi ngang qua chùa"): the exception — a car on
     *  the VERTICAL road along the temple's west edge (world x 80,81,
     *  Z24/Z34) keeps working (the player can drive up/down it); the
     *  dismount triggers only once the player is EAST of that road
     *  (x>=82), i.e. inside the temple grounds proper. The temple
     *  actions still use inTempleGrounds() (zone-based), so the player
     *  standing on the west-edge road is in the temple ZONE but keeps
     *  the car — the acts only fire at their POI doors (all east of
     *  x=82), so this is not a hole. */
    displayVehicle(): string | null;
    speedMul(): number;
    stamina(dt: number, running: boolean): void;
    private tickStats;
    faint(): void;
    sleep(): Result;
    shower(): Result;
    /** HTML WORLD.enterRoom (L2813) via UI.homeEnter (L3790). */
    enterRoom(): Result;
    /** HTML WORLD.leaveRoom (L2820). */
    leaveRoom(): Result;
    /** Leave the hall back to the temple courtyard (city, Z25). */
    leaveHall(): Result;
    /** Luck (may mắn, v7): true while the exchanged luck buff is active
     *  (luckUntil is a wall-clock ms timestamp, 1 real hour per exchange). */
    isLucky(): boolean;
    /** Remaining luck time (ms), 0 when not lucky. Feeds the HUD tag. */
    luckLeftMs(): number;
    /** Chant (tụng kinh) while seated on a cushion in the hall. The client
     *  shows a ~12s progress bar first; the server enforces the seat, the
     *  hall, and a 60s cooldown, then restores mood/energy. Merit (v7):
     *  +1 only once per 3 minutes (a separate merit cooldown, so ~20
     *  merit/hour max from chanting); a chant inside that window still
     *  restores mood/energy, it just grants no merit. */
    chant(): Result;
    /** Stand up from a cushion in the hall (2026-12-06, sit/stand).
     *  The player must be seated — standing on a cushion tile in the
     *  hall. Moves them to a nearby free floor tile (not a cushion, not
     *  a fixed tile, walkable), so they can walk again. Prefers the tile
     *  just south of the cushion (toward the exit / open floor), then
     *  the other neighbours. The seat frees as soon as they leave it
     *  (occupancy is position-based, via hallCushionAt). */
    standUp(): Result;
    /** Donate to the temple (cúng dường) in the hall or at the temple (the
     *  temple area, Z25/Z35 — v8: the two zones are one complex). The
     *  amount must be one of the server-whitelisted options — a
     *  client-chosen sum is refused, so merit can never be bought for an
     *  arbitrary amount. (Named donateTemple: donate() is the fame
     *  donation — 500k = +5 fame.) */
    donateTemple(a: number): Result;
    /** Burn incense (thắp hương) in the hall or at the temple/pagoda (the temple area, Z25/Z35). */
    burnIncense(): Result;
    /** Ring the temple bell (thỉnh chuông) at the bell tower (Z35, city — v8: the tower moved down to the lower zone). */
    ringBell(): Result;
    /** Exchange merit for luck (v7): 10 merit = 1 REAL hour of luck.
     *  Server-side validation (merit ≥ 10, deduct 10, luckUntil = now +
     *  1h). Must be at the temple (hall or the temple area, Z25/Z35).
     *  The luck buff persists
     *  across reloads (luckUntil is in the save). Re-exchanging while
     *  lucky is allowed — it extends the buff from now (not stacked). */
    exchangeLuck(): Result;
    /** Bow to the Lady Buddha (Lễ Phật, v7): +2 mood, free, 60s cooldown.
     *  No merit — merit comes only from donate/chant. Must stand in the
     *  temple area (Z35, city, v8: the statue moved down to the lower
     *  zone); the POI act only shows near the statue. */
    bowBuddha(): Result;
    /** HTML footprint (L1189): ROOM cells a rotated item covers. */
    decoFootprint(item: string, x: number, y: number, rot?: number): string[];
    /** HTML occupied() (L1192): fixed furniture + placed deco + exit tiles. */
    private decoOccupied;
    /** HTML SRV.placeDeco (L1194). */
    placeDeco(item: string, x: number, y: number, rot?: number): Result;
    /** HTML SRV.moveDeco (L1201). */
    moveDeco(id: string, x: number, y: number, rot: number): Result;
    /** HTML SRV.removeDeco (L1206). */
    removeDeco(id: string): Result;
    /** Read-only room snapshot for the decorate / wardrobe panels
     * (query 'roomState'): placed deco + owned clothes + current look +
     * current appearance. The wardrobe panel draws the avatar from the
     * appearance (2026-12-08 panel fix) — the look alone cannot carry the
     * creation screen's hair styles / colours / faces. */
    roomSnapshot(): {
        deco: FurniturePlacement[];
        wardrobe: string[];
        look: LookDef;
        appearance: Appearance;
    };
    has(id: string, q?: number): boolean;
    /** Anti-clone (2026-12-03): `bound` = how many of the added units were
     * paid for with locked money. Bound units cannot be gifted/traded;
     * selling one to an NPC pays the proceeds back into locked. */
    addItem(id: string, q?: number, bound?: number): void;
    /** Anti-clone (2026-12-03): take `q` units and report how many of them
     * were bound. Uniform convention: takes consume UNBOUND units first,
     * bound last (player-friendly — using a bound item never wastes a free
     * one, and a bound unit can never convert into free money this way).
     * pool 'unbound' refuses when the unbound count is short — the
     * trade/gift paths use it so a bound unit can never be sent. */
    takeCount(id: string, q?: number, pool?: 'any' | 'unbound'): {
        ok: boolean;
        bound: number;
    };
    takeItem(id: string, q?: number, pool?: 'any' | 'unbound'): boolean;
    useItem(id: string): Result;
    private lvObj;
    skillLv(skill: string): number;
    jobLv(job: string): number;
    charLv(): number;
    private addXpTo;
    grantXp(job: string, base: number, inst?: string): number;
    private skillMul;
    fameRank(f?: number): number;
    famePerk(f?: number): {
        buy: number;
        sell: number;
    };
    /** HTML SRV.buffStrength (L803): one random buff, decaying over 7 days.
     * P4 FIX: the P1/P2 version mapped the call-site kind ('buy') to the buff
     * type ('discount') and hardcoded .15/.10 — but price()/freshPrice() call
     * with 'discount', which matched NOTHING, so the discount buff NEVER
     * applied in the FS. The HTML takes the buff TYPE directly and reads
     * S.buff.base (set at catch: .15 discount/sellup, .10 haggle). Mirrored
     * here, including the HTML's expiry side effect (buff := null + note). */
    buffStrength(type: string): number;
    /** HTML SRV.bump (L777): demand drift, clamped [0.8, 1.35]. */
    private bump;
    buyPrice(id: string, pct: number): number;
    sellNPC(id: string, q: number, pct: number): Result;
    /** Part B fix B8 (G-3.1): sell back to a SHOP at its own buyback rate
     * (HTML UI.shop L3532: SRV.sellNPC(k, 1, sh.buyback)). This is NOT the
     * 0.7 BUYER_PCT of the protocol sellNPC action — that rate belongs to
     * Chú Đạt / the market board (HTML L3701), and the dispatcher hardcodes
     * it server-side. The shop rate comes from SHOPS, never the client:
     * the shop must exist, carry a buyback rate, and actually sell the
     * item (the HTML sell tab only lists sh.items the player holds). */
    sellToShop(shopId: string, id: string, q: number): Result;
    price(id: string): number;
    /** HTML SRV.freshPrice (L2168): morning-market buy price (1.15× ref). */
    freshPrice(id: string): number;
    /** HTML SRV.marketMul (L2165): morning +12% / midday 1.0 / late −8%. */
    marketMul(): number;
    /** HTML SRV.marketLabel (L2166): the market's time-of-day price label. */
    marketLabel(): string;
    buy(shopId: string, id: string, q?: number): Result;
    /** HTML SRV.buyCloth (L844): fame-gated clothing purchase. */
    buyCloth(id: string): Result;
    /** HTML SRV.equip (L850): wear an owned clothing item (null = take off). */
    equip(slot: string, id: string | null): Result;
    /** HTML SRV.setDesign (L854): wear an approved design licence (null = off). */
    setDesign(aid: string | null): Result;
    /** Chibi character creation (2026-12-08): apply the creation screen's
     *  BASIC patch to S.appearance. Free — basic features are not shop
     *  items. applyBasicAppearance validates every field against the basic
     *  sets and never touches the shop slots (hat, glasses, bag, prop,
     *  design), so re-opening creation cannot grant or wipe a bought item.
     *  The save + presence sync pick the new appearance up unchanged
     *  (serialize carries S.appearance; the room mirrors it as
     *  lookAppearance). */
    setBasicAppearance(patch: unknown): Result;
    /** HTML SRV.gossipActive (L824): the post-catch gossip window is open. */
    gossipActive(): boolean;
    /** Pet affection accessor (HTML SRV.petAff, L2244). P3 owns the pet systems. */
    petAff(id: string): PetAffEntry;
    newState(name: string, look?: Partial<LookDef>): PlayerState;
    private genDailies;
    /** HTML genPostings (L1020): 4 job postings (waiter/cashier contracts). */
    private genPostings;
    /** HTML SRV.acceptPosting (L1030): take a job posting as a contract. */
    acceptPosting(id: string): Result;
    /** HTML genOrders (L923): keep 4 available shipper orders. */
    private genOrders;
    /** HTML SRV.takeOrder (L938): take an available order (shipper). */
    takeOrder(id: string): Result;
    /** HTML SRV.pickup (L947): collect the parcel at the pickup POI. */
    pickup(): Result;
    /** HTML SRV.deliver (L952): deliver the parcel; pay is server-side. */
    deliver(): Result<{
        pay: number;
    }>;
    /** HTML SRV.failOrder (L966): an active order failed — remove + regen. */
    failOrder(why: string): void;
    /** HTML SRV.nearPoi (L2643): player is within r tiles of a POI. */
    nearPoi(key: string, r?: number): boolean;
    /** Player is within r tiles of plot i's centre (city scene only). */
    private nearPlot;
    /** Player is within r tiles of any water tile (city scene only). */
    private nearWater;
    /** HTML SRV.plant (L1034): sow a seed on plot i. */
    plant(i: number, crop: string): Result;
    /** HTML SRV.water (L1042): water plot i (1 unit from the can, max 8). */
    water(i: number): Result;
    /** HTML SRV.fetchWater (L1050): refill the can to 8 at any lake/pond.
     * Phone-test batch (2026-12-02): the server now enforces the touch
     * rule too — within 1.5 tiles of any water tile (nearWater), not just
     * the UI gate. HTML SRV has no check; the FS adds it so a forged
     * client cannot refill from across the map. */
    fetchWater(): Result;
    /** HTML SRV.harvest (L1058): harvest plot i (hunger 0 → half yield). */
    harvest(i: number): Result;
    /** HTML SRV.startShift (L977): open a shift session (waiter/cashier/worker). */
    startShift(job: string): Result<{
        inst: {
            id: string;
            job: string;
            t0: number;
            params: Record<string, number>;
        };
    }>;
    /** MP4: report one out-of-range minigame result to the room
     *  (telemetry `minigameAnomalies`). Detection only — the caller
     *  still clamps/refuses the value itself. */
    private anomaly;
    /** HTML SRV.finishShift (L988): close a shift; pay from the sim. */
    finishShift(id: string, res: {
        served?: number;
        tips?: number;
        correct?: number;
    }): Result<{
        pay: number;
    }>;
    /** HTML SRV.startCast (L1082): start a fishing cast (needs rod + bait).
     * Phone-test batch (2026-12-02): the server now enforces the touch
     * rule too — within 1.5 tiles of any water tile (nearWater). HTML SRV
     * has no check; the FS adds it so a forged client cannot cast from
     * across the map. The check sits AFTER the rod/bait/stat refusals so
     * their messages keep their existing wording. */
    startCast(): Result<{
        id: string;
        lv: number;
        lucky: boolean;
    }>;
    /** HTML SRV.finishCast (L1094): resolve a cast (hit = client rhythm hit).
     * Fishing redesign (2026-12-03, user spec; rates revised 2026-12-04):
     * the pool is picked LEVEL-first (pickFishLevel: green zone — own 40%,
     * lv+1 5%, remaining 55% split among ALL lower levels by total w;
     * lv1 → 95% own / 5% lv2, lv7 → 45% own / 55% lower; lv clamped to
     * [1,7] so lv8+ fishes the lv7 rule), then one fish within that level
     * by w weight (pickFishInLevel) — two rnd() draws, level first, fish
     * second. `gold` (optional, client-reported): a hit in the gold zone
     * draws its own level (pickGoldLevel: 50% own / 50% lv+1; lv7 always
     * own). The client decides gold, same trust model as the existing
     * client-reported `hit`: the server never sees the zone. A miss
     * ignores gold. */
    finishCast(id: string, hit: boolean, gold?: boolean): Result<{
        fish: string | null;
    }>;
    /** One tree's state. Lazily regrows an expired stump (left back to 3)
     *  so every reader sees the same state; a corrupt record (left ≤ 0 with
     *  no stump time) is treated as freshly felled. */
    woodTreeState(treeId: string): {
        left: number;
        isStump: boolean;
        regrowInMin: number;
    };
    /** All 8 Z05 trees, for the client (rides farmSnapshot's `woodcut`
     *  field — see woodcutSnapshot below). */
    woodcutSnapshot(): Record<string, {
        left: number;
        isStump: boolean;
        regrowInMin: number;
    }>;
    /** Start a chop on one Z05 pine. Mirrors startCast: parole block first,
     *  then the energy gate, then the touch rule — here city scene + Z05 +
     *  within 2 tiles of the tree centre (world x = 80 + lx, y = ly).
     *  Returns the chop session id + the canonical jobLv('woodcutter'),
     *  which the client uses to size its blue/gold marks (chopZoneHalf). */
    startChop(treeId: string): Result<{
        id: string;
        lv: number;
        treeId: string;
    }>;
    /** Resolve a chop (hit/perfect = the client mini-game's report).
     *  Minimum elapsed CHOP_MIN_MS (500 ms) since startChop — a forged
     *  instant finish is refused. Wood is computed SERVER-side with
     *  chopWood(hit, perfect, lv): a perfect claimed below Lv 3 is demoted
     *  to a normal 1-wood hit, a miss is always 0 — the client never sends
     *  a wood count. XP follows the fishing formula (chopXp: 5 XP for
     *  1 wood, 6 XP for a perfect 2-wood hit). On a hit the tree loses one
     *  chop; at 0 it becomes a stump until S.clock + REGROW_GAME_MIN. */
    finishChop(id: string, hit: boolean, perfect?: boolean): Result<{
        wood: number;
        left: number;
    }>;
    /** Inject the server-wide shared mine stock (+ a change hook the
     *  room uses to persist it). Called by the room on join. */
    attachMineStock(stock: MineStock, onChange?: () => void): void;
    /** The shared stock, or this Sim's own lazily-created full stock
     *  when none was attached (tests / single-player harnesses). */
    private mineStockOrCreate;
    /** Shared stock for the client (rides farmSnapshot's `mine` field):
     *  whole ore currently in the ground + the cap. */
    mineSnapshot(): {
        stock: number;
        cap: number;
    };
    /** Touch rule for the cave + furnace: city scene + Z05 + within 2.5
     *  tiles of the cave centre (94.5, 3.0). Returns the refusal or null. */
    private mineTouchBlock;
    /** Open a mining session at the Z05 cave. Mirrors startChop: parole
     *  block first, then the energy gate, then the touch rule. The
     *  server generates the field from the player's miner level and the
     *  CURRENT shared stock (the field's ore sum never exceeds it), and
     *  returns it with the level/health the client needs to run the
     *  swinging drill (drillSwingMs / pullSpeedPx). */
    startMine(): Result<{
        id: string;
        lv: number;
        health: number;
        stock: number;
        cap: number;
        field: MineFieldItem[];
        oreBag: number;
    }>;
    /** Resolve one haul (idx = the field item the drill grabbed, −1 =
     *  empty pull). Minimum MINE_MIN_MS since startMine / the last haul
     *  / refill — a too-fast haul is refused WITHOUT consuming the item
     *  or ending the session (unlike finishChop, which deletes its
     *  session: here the panel just retries). Ore is taken from the
     *  SHARED stock, so a haul can award less than the item's ore when
     *  another player drained the mine in the meantime; junk/gold cash
     *  is paid immediately. Costs mirror woodcutting: hit −2 energy
     *  −3 stamina, empty −1 energy; at 0 energy hauling stops (the
     *  session stays open so the panel can close cleanly). */
    finishHaul(id: string, idx: number): Result<{
        kind: MineKind | null;
        ore: number;
        cash: number;
        stock: number;
        left: number;
        health: number;
        oreBag: number;
    }>;
    /** Deal a fresh field for the live session (respecting the current
     *  shared stock) and reset the haul timer. */
    refillMineField(id: string): Result<{
        field: MineFieldItem[];
        stock: number;
        cap: number;
    }>;
    /** End the mining session (panel closed / left the cave). */
    closeMine(id: string): Result;
    /** Smelt at the furnace by the cave: 3 quang → 1 kim, −2 energy,
     *  instant. Bound rule mirrors craft(): a kim smelted from any bound
     *  ore is bound. Same touch rule as the cave (the furnace is within
     *  the 2.5-tile ring). */
    smeltOre(): Result<{
        oreBag: number;
        kimBag: number;
    }>;
    /** HTML SRV.craft (L2317): craft an item (8 recipes, energy ≥16). */
    craft(rid: string): Result;
    /** HTML SRV.cook (L2336): cook a dish in the rented room (4 recipes).
     * Mirror of craft: energy 16 + 30 game-min. grantXp('nauan') raises only
     * the skill (there is no Nấu ăn job). */
    cook(rid: string): Result;
    /** HTML SRV.craftBait (L2353): 1 cá rô → 2 mồi, 10 game-min, no energy.
     * Does NOT call event('craft') — it must not count toward the "Thợ chế
     * tác" quest (c5/d_craft). Bait sells for 0 (see buyPrice). */
    craftBait(): Result;
    /** HTML SRV.exerciseStart (L2227): start exercising (energy ≥15, hunger ≥12). */
    exerciseStart(): Result<{
        id: string;
    }>;
    /** HTML SRV.exerciseFinish (L2235): resolve an exercise session. */
    exerciseFinish(id: string, score: number): Result;
    /** HTML SRV.rest (L2024): short rest (5-min real cooldown). */
    rest(): Result;
    entertain(kind: 'karaoke' | 'claw' | 'cinema', score?: number): Result;
    /** HTML SRV.clinicHeal (L2020): full heal for 50.000 ₫. */
    clinicHeal(): Result;
    /** B6: pawn tickets + branch-2 + stolen goods + rent arrears, one shot.
     * B7 extends it (same query, backward-compatible additions) with the
     * data the five big panels need and the Colyseus RoomState does not
     * carry: the own shop (biz + till), the housing state (home tier /
     * sublet / garage, apartments, fame donated), and the UGC studio state
     * (submitted designs + the player's approved designs). All amounts are
     * display-only; the actions price server-side, so a stale snapshot can
     * never move money. */
    panelStateSnapshot(): {
        pawn: PawnEntry[];
        branch2Owned: boolean;
        carry: {
            name: string;
            value: number;
        } | null;
        hot: number;
        arrears: number;
        arrearsDue: number;
        locked: boolean;
        till: number;
        biz: {
            owned: boolean;
            name: string;
            open: boolean;
            rep: number;
            sales: number;
            upg: boolean;
            price: Record<string, number>;
            stock: Record<string, number>;
            staff: BizCandidate[];
            cands: BizCandidate[];
            maxStaff: number;
            log: BizLogEntry[];
        };
        home: {
            type: string;
            tier: number;
            sublet: boolean;
            garage: boolean;
        };
        apts: number;
        fameDonated: number;
        subs: {
            id: string;
            name: string;
            grid: string;
            state: string;
            reason: string;
        }[];
        assets: {
            id: string;
            name: string;
            grid: string;
        }[];
    };
    private seedMarket;
    /** HTML genCands (L1149): 3 random staff candidates from 6 names. */
    private genCands;
    tierInfo(): TierInfo;
    decoCap(): number;
    event(ev: string, key: string, n?: number): void;
    private unlockQuests;
    claimQuest(key: string): Result;
    questTarget(): {
        q: QuestProgress;
        def: QuestLike;
    } | null;
    talk(npcId: string): Result<{
        npc: {
            name: string;
            role: string;
            e: string;
        };
        tree: NPCDef['tree'];
    }>;
    /** HTML SRV.friendReq: 85% accept, but ok() is returned even on no-reply
     * (the 15% branch is not an error). Messages verbatim. The HTML takes
     * the bot OBJECT; the FS takes the id (same rules). */
    friendReq(botId: string): Result;
    /** HTML SRV.block: blocking also UNFRIENDS the bot. Already-blocked is
     * not an error (the HTML just returns ok again). */
    block(botId: string): Result;
    unblock(botId: string): Result;
    /** HTML SRV.isBlocked (L2238). */
    isBlocked(botId: string): boolean;
    /** HTML SRV.rel: the {score, d, g, gd} object, created on first use. */
    rel(botId: string): RelEntry;
    /** HTML SRV.relTitle: takes the SCORE (the FS takes the bot id — same
     * thresholds, same strings): ≥70 'Người thương ❤️', ≥30 'Thân thiết',
     * ≥8 'Quen biết', else 'Mới quen'. */
    relTitle(botId: string): string;
    /** HTML SRV.topicFav: the bot's favourite topic INDEX (0-5), by strHash
     * of the bot id — an index, not the topic string. */
    topicFav(botId: string): number;
    /** HTML SRV.topicReact: circular distance on the 6-topic ring (0 →
     * 'love', 1 either way round → 'ok', else 'meh'). Pure — no state
     * change; the gains (love 15 / ok 8 / meh 3) are summed by dateFinish. */
    topicReact(botId: string, topicIdx: number): 'love' | 'ok' | 'meh';
    /** The bot's ACTIVE grudge against this player, or null. Lazy expiry:
     * past untilDay the entry is deleted on read. Persists in the save
     * (S.social.grudge) — a bot remembers the player across restarts. */
    grudgeOf(botId: string): {
        untilDay: number;
        count: number;
    } | null;
    /** The cold line a grudging bot shows (deterministic by bot + day). */
    grudgeColdLine(botId: string): string;
    /** The grudge refusal message shared by gift/date/DM/trade. */
    private grudgeRefusal;
    /** Bot-card data for the client (HTML UI.botCard L4555): job from the
     * BOTS roster, friend/rel/blocked from this sim. Read-only — no state
     * change, no ledger write. Unknown bot id → { ok: false } (the client
     * falls back to the snapshot name + cached friend set). NPC smartness
     * adds: grudge + coldLine (while the bot remembers the pickpocket) and
     * tip (the rel ≥ 30 perk — a deterministic tip from this bot). */
    botCardSnapshot(botId: string): {
        id: string;
        name: string;
        job: string;
        isFriend: boolean;
        relTitle: string;
        score: number;
        blocked: boolean;
        grudge: boolean;
        coldLine?: string;
        tip?: string;
    } | {
        ok: false;
        msg: string;
    };
    /** Date gates, in HTML order: mood ≤0 (stat-0), hygiene ≤0 (stat-0),
     * must be friends, zone type must be park/lake/plaza, once per day
     * (rel.d). The date is PAID (30,000₫); the day is stamped at payment
     * time AND the started flag is set, so closing the modal mid-date still
     * counts as dated today and dateFinish can verify payment. */
    dateStart(botId: string): Result;
    /** HTML SRV.dateFinish: takes the up-to-3 picked topic INDICES. REQUIRES
     * the dateStart flag for today (else the free +15–45 exploit); the flag
     * is CONSUMED (deleted) so a date cannot be finished twice. Gain = the
     * sum of topicReact gains over picks.slice(0,3) (love 15 / ok 8 / meh 3);
     * the score is NOT capped at 100; mood += round(tot/2.5); the date day
     * is (re-)stamped; event('date','ok') fires; the message names the new
     * relationship title when it changed. */
    dateFinish(botId: string, picks: number[]): Result<{
        gain: number;
    }>;
    /** Friends only, only hoa (flower) and gau (teddy bear), max 2 gifts per
     * day per bot (the g counter resets when gd != today); gau +14, hoa +10,
     * mood +3. The score is NOT capped at 100. Any other item is refused. */
    gift(botId: string, itemId: string): Result;
    private recordGiftLedger;
    /** MP3 giver side: friends check, hoa/gau check, 2/day cap, takeItem,
     *  rel += gain, mood +3, ledger gift_out. Messages match the bot
     *  gift's where the rule is the same. */
    giftPlayerGive(peerId: string, itemId: string): Result<{
        gain: number;
    }>;
    /** MP3 receiver side: the item lands in the bag and the recipient's
     *  rel[peerId] rises by the same gain, ledger gift_in. Cannot fail
     *  (addItem never refuses) — the room calls it only after the giver
     *  half succeeded, so no rollback path is needed. */
    giftPlayerReceive(peerId: string, itemId: string, gain: number): void;
    gossip(): Result<{
        msg: string;
    }>;
    /** Send a chat line. Global/zone chat sets the player's bubble only (the
     * HTML sets UI.say and shows the bubble) and fires no quest event.
     * DM: the bot must exist; the once-per-bot-per-day flag 'dmday'+day+botId
     * fires event('chat','dm') (d_chat quest); the reply delay is drawn from
     * the SHARED stream (1200+rnd()*1800ms) and returned so the caller can
     * schedule chatReply() after it. A blocked DM is NOT refused — like the
     * HTML (which logs the line and silently schedules no reply) it returns
     * ok() with NO delayMs, so the client logs the line and expects no
     * reply. Spam cooldown 1200ms (HTML UI.chat.last), via the injected
     * clock; the sim also enforces the HTML's 120-char maxlength. */
    sendChat(ch: 'global' | 'zone' | 'dm', text: string, peerId?: string): Result<{
        delayMs?: number;
    }>;
    /** The DM reply line (HTML: the setTimeout callback picks from the 5
     * canned replies + pick(bot.say) — 2 shared-stream draws; the delay was
     * drawn by sendChat). Returns '' when the bot does not exist. */
    chatReply(peerId: string): string;
    /** Everything the client needs for the quest panel, in the HTML's four
     * sections (main / daily / contracts / done) plus a chapter summary.
     * main: non-daily quests that are active or done-but-unclaimed (with
     * def, progress p/n and the claimable flag); daily: today's 3 dailies
     * (same shape); contracts: active shipper contracts (left/total);
     * done: titles of claimed non-daily quests; chapters: per-chapter
     * totals, claimed/done counts and the active quest id. */
    questState(): {
        main: {
            id: string;
            key: string;
            title: string;
            p: number;
            n: number;
            state: 'active' | 'done';
            claimable: boolean;
            reward: {
                cash: number;
                xp: number;
            };
        }[];
        daily: {
            id: string;
            key: string;
            title: string;
            p: number;
            n: number;
            state: 'active' | 'done' | 'claimed';
            claimable: boolean;
            reward: {
                cash: number;
                xp: number;
            };
        }[];
        contracts: {
            id: string;
            employer: string;
            job: string;
            jobName: string;
            jobEmoji: string;
            left: number;
            total: number;
            pay: number;
        }[];
        done: string[];
        chapters: {
            ch: string;
            total: number;
            claimed: number;
            done: number;
            activeId: string | null;
        }[];
    };
    postingsSnapshot(): {
        id: string;
        employer: string;
        job: string;
        jobName: string;
        jobEmoji: string;
        wage: number;
        shifts: number;
        minLv: number;
    }[];
    /** Ship orders: the active order + the available pool (HTML S.ship). */
    ordersSnapshot(): {
        active: ShipOrder | null;
        available: ShipOrder[];
    };
    /** Farm: the 8 plots + the watering-can stock (HTML S.farm).
     *  Woodcutting rides the same polled snapshot (the client polls query
     *  'farm' every 30 s with the HUD poll, every 4 s while on the farm):
     *  `woodcut` maps each CHOP_TREES id to { left, isStump, regrowInMin }
     *  (regrowInMin = game-minutes until the stump regrows, 0 when
     *  standing) — the client agent reads the tree states from here, there
     *  is no separate 'woodcut' query. Mining rides it too (2026-12-13):
     *  `mine` = { stock, cap }, the SHARED ore stock for the cave HUD. */
    farmSnapshot(): {
        plots: {
            crop: string | null;
            name: string | null;
            prog: number;
            water: number;
        }[];
        water: number;
        woodcut: Record<string, {
            left: number;
            isStump: boolean;
            regrowInMin: number;
        }>;
        mine: {
            stock: number;
            cap: number;
        };
    };
    /** Market: live listings + the bot market budget (HTML S.mk / S.mkBudget). */
    marketList(): {
        listings: MarketListing[];
        mkBudget: number;
    };
    /** Ambient-entity snapshot in the protocol.ts WorldSnapshot shape (the
     * server 'world' broadcast, ~2 Hz). Positions are tiles, city scene.
     * Part B fix B3: wild pets now send their LIVE positions (they wander
     * in petsTick) with species + colour, and adopted pets ride along too
     * (they follow the player / stay home — the sim stores their live
     * position in this.owned). The thief has no fixed name/look
     * (thief-name fix): only the seeded pedestrian look is sent, and only
     * while active.
     * Phase 5: every bot/vendor/police/NPC now carries its look (stored at
     * spawn / fixed per identity — never re-randomised here), so the client
     * no longer falls back to the same default look for everyone. Pets are
     * animals and carry no human look (the renderer draws species/colour). */
    rosterSnapshot(): WorldSnapshot;
    deposit(a: number): Result;
    withdraw(a: number): Result;
    interestPreview(): number;
    bankSnapshot(): {
        rate: number;
        cap: number;
        preview: number;
        ledger: {
            type: string;
            tax: number;
            gross: number;
            net: number;
            from: string;
            to: string;
        }[];
    };
    payArrears(): Result;
    pawnValue(id: string): number;
    pawnItem(id: string): Result;
    redeem(pid: string): Result;
    tick(dt: number): void;
    private hourly;
    private daily;
    private hourEvents;
    /** The 10 drawn numbers for a game day — deterministic from the day
     *  (mulberry(strHash('lotto:'+day))), so every player sees THE SAME 10
     *  numbers on the same day with no server coordination. Sorted
     *  ascending for display. Uses its own seeded PRNG — NEVER the shared
     *  Math.random stream (see the desync note at ~line 1188). */
    static lottoNumbersForDay(day: number): number[];
    /** Buy tickets: number `n` (00–99) × quantity `q`, 10.000 ₫ per number.
     *  Buying at/after 19h is for the NEXT day's draw. Fixed price — no
     *  demand bump (unlike shop buy). Server-side validation only: the
     *  client never computes a price or a payout. */
    lottoBuy(n: number, q: number): Result;
    /** Claim pending winnings from the last draw (quán nước / cửa hàng).
     *  The win is paid via the ledger with a day-scoped idem key
     *  ('lotto-win:'+day) so a double-submit can never pay twice. While
     *  paroled, claiming is an earning action and is refused (like every
     *  other earning action); buying tickets is spending and stays allowed. */
    lottoClaim(): Result;
    /** Read-only status for the lottery panel / results board: today's
     *  target day, tickets held, last draw (numbers + own result), pending
     *  claim. Prices come from the server — the client never computes them. */
    lottoStatus(): {
        price: number;
        mult: number;
        drawHour: number;
        count: number;
        day: number;
        targetDay: number;
        tickets: LottoTicket[];
        drawnDay: number;
        numbers: number[];
        pending: {
            day: number;
            amount: number;
        } | null;
        lastResult: {
            day: number;
            win: number;
        } | null;
    };
    /** The daily 19h draw (hourEvents hook). Settles this player's tickets
     *  for `day`: a matching number wins LOTTO_WIN_MULT × stake per ticket.
     *  Winnings become a PENDING claim (never auto-paid); an unclaimed
     *  pending from an earlier day expires here. The draw numbers are
     *  day-seeded (identical for every player); the room announcement is
     *  gated once-per-day server-side (onLottoDraw), while the player's
     *  own win/loss goes out as a PRIVATE note (onNoteSelf) so the room
     *  chat is not spammed once per online player. Returns the draw. */
    drawLotto(day?: number): {
        day: number;
        numbers: number[];
        win: number;
        played: number;
    };
    private weather;
    private floodUpdate;
    tetActive(d: number): boolean;
    weekendMarketActive(d: number): boolean;
    private seasonTick;
    wealthTaxDay(): number;
    private sinksDay;
    private homeDay;
    econSummary(): {
        all: EconSnapshot;
        today: EconSnapshot;
        week: EconSnapshot;
    };
    profileSnapshot(): {
        name: string;
        charLv: number;
        day: number;
        effPct: number;
        look: LookDef;
        /** Chibi (2026-12-08): the full Appearance — the profile's "Tạo
         *  hình" button opens the creation screen pre-filled with it. */
        appearance: Appearance;
        stats: Record<string, number>;
        assets: {
            cash: number;
            bank: number;
            till: number;
            bizOwned: boolean;
            homeType: string;
            homeLocked: boolean;
            garage: boolean;
            apts: number;
            hasCar: boolean;
            bizUpg: boolean;
        };
        jobs: {
            id: string;
            emoji: string;
            name: string;
            lv: number;
            xp: number;
            xpNeed: number;
            skillName: string;
            skillLv: number;
            nextLv: number | null;
            nextText: string | null;
            maxed: boolean;
        }[];
        otherSkills: {
            name: string;
            lv: number;
        }[];
        friends: {
            name: string;
            job: string;
            relTitle: string;
        }[];
        blocked: {
            name: string;
        }[];
        pets: {
            name: string;
            species: string;
            aff: number;
            affTitle: string;
            mode: string;
            hunger: number;
            collar: boolean;
            toy: boolean;
            house: boolean;
        }[];
        fame: {
            points: number;
            title: string;
            rankTitle: string;
            buyPct: number;
            sellPct: number;
            catches: number;
            donated: number;
            buff: {
                label: string;
                pct: number;
                daysLeft: number;
            } | null;
            next: {
                title: string;
                points: number;
                need: number;
                catches: number;
            } | null;
        };
        legal: {
            total: number;
            arrests: number;
        } | null;
        econ: {
            all: EconSnapshot;
            today: EconSnapshot;
            week: EconSnapshot;
        };
    };
    statusSnapshot(): {
        wanted: number;
        wantedReason: string;
        fineSurrender: number;
        jail: boolean;
        jailLeftMs: number;
        jailReason: string;
        jailFine: number;
        arrestPending: null | {
            fine: number;
            minutes: number;
            reason: string;
            parolePrice: number;
            fullPrice: number;
            canAffordParole: boolean;
            canAffordFull: boolean;
        };
        parole: null | {
            leftMs: number;
            reason: string;
        };
        carry: string | null;
        locked: boolean;
        eff: number;
        rush: boolean;
        flooded: boolean;
        eventOpen: boolean;
        isNight: boolean;
        buff: {
            type: string;
            label: string;
            pct: number;
        } | null;
        freeCash: number;
        lockedCash: number;
    };
    hudSnapshot(): {
        cash: number;
        bank: number;
        locked: number;
        day: number;
        hour: number;
        minute: number;
        clock: number;
        weather: string;
        zone: string;
        zoneName: string;
        hunger: number;
        thirst: number;
        energy: number;
        health: number;
        mood: number;
        hygiene: number;
        stamina: number;
        skills: Record<string, number>;
        inv: Record<string, number>;
        vehicle: string;
        bizOwned: number;
        bizName: string;
        spd: number;
        luckLeftMs: number;
    };
    myBag(): {
        cash: number;
        freeCash: number;
        locked: number;
        inv: Record<string, number>;
        boundInv: Record<string, number>;
    };
    serialize(): string;
    deserialize(str: string): PlayerState;
    migrateQuestOrder(s: Record<string, unknown>): void;
    migrate(s: Record<string, unknown>): Record<string, unknown>;
    /** HTML PERSIST.code: base64 of the serialized save (copy-paste fallback). */
    exportSaveCode(): string;
    /** Small public summary of the loaded state (title screen / settings). */
    saveInfo(): SaveSummary | null;
    /**
     * P7: explicit save — returns the save code. The room persists the sim
     * to the server store and mirrors the code to the caller's local storage
     * (the 'saved' message); the Sim itself never touches a disk or a key.
     */
    saveNow(): Result<{
        code: string;
    }>;
    /**
     * P7: import a save from its base64 code (the HTML "Nhập mã lưu" flow).
     * Decodes, validates, loads and runs the offline catch-up. The current
     * state is left untouched on ANY failure.
     */
    importSaveCode(code: string): Result;
    /**
     * P7: import a save from its raw JSON text (localStorage / server store).
     * Validates first (name, version), then deserializes + normalizes the
     * look + runs the offline catch-up — exactly the HTML GAME.loadJSON
     * order (deserialize, then catchUp). Returns no(...) and keeps the old
     * state on any failure.
     */
    importSaveText(text: string): Result;
    /**
     * P7: offline catch-up (HTML SRV.catchUp, L2001-2009). GAME.loadJSON runs
     * this right after deserialize: the world advances up to 12 game-hours
     * for the time away (capped; <20s away = nothing), then the stats are
     * blended 35% toward the post-catch-up values so a long absence does not
     * drain the player to zero. One step = tick(60) = 1 game-hour.
     * The HTML sets SRV._catchUp around the loop (thief stays away, the
     * burglary in progress stands still); the FS mirrors it with the
     * _catchUp flag — which ALSO freezes playSec (see tick()), because the
     * HTML catch-up never runs the GAME.loop's playTick.
     */
    catchUp(): void;
    playTick(dt: number): void;
    /** One frame of world life (bots, vendors, police, ambient chatter). */
    worldTick(dt: number): void;
    /** Part B fix B3 — HTML WORLD.update pet loop (L2714-2745), split in
     *  two: wild pets wander around their home-zone centre; owned pets
     *  follow the player or stay home, per S.petAff mode. Speeds are the
     *  HTML's (wild 1.4, owned 3.2); waits are 2+rnd()*4 between walks
     *  (wild) and 2+rnd()*4 (home). Movement is straight-line via
     *  stepToward (no A* — the same accepted deviation as bots/peds);
     *  a water-blocked leg is abandoned and the pet waits, like a ped.
     *  The dog-bark warning is NOT here — checkDogBark() already owns
     *  it (called per frame by the server, next to worldTick). */
    petsTick(dt: number): void;
    /** HTML randWalkTile (L2588): a random walkable tile within radius r
     *  of (cx, cy) — uniform square ±r, up to 30 tries. The FS checks
     *  walkableApprox (bounds/buildings/water, like the ped spawn) plus
     *  wanderTargetOk from (fx, fy) (no water crossing, no walking
     *  through the spawn keep-clear circle — an entity already inside
     *  the circle may pick any target, so home-mode pets by the room
     *  door can still wander). Draws from the pet stream (2 per
     *  attempt, like the HTML's 2 rnd() draws). Fallback: the centre. */
    private pickPetSpot;
    /** Part B fix B12 (D1): HTML WORLD.update traffic loop (user file
     *  L2784–2786), verbatim. Only the first WORLD.tcount of the 40 spawned
     *  vehicles move (and are drawn — the HTML draw loop L3211 gates on
     *  tcount too, so the snapshot carries only the visible ones):
     *  tcount starts at 16 and ramps ±1 per 0.25 s toward
     *  Math.round((rush ? 40 : 16) × (rain ? 0.8 : 1)); in rush hour the
     *  moving vehicles run at ×0.55 speed. Rush is SRV.rush() (L2039):
     *  07:00–08:30 or 17:00–18:30. */
    trafficTick(dt: number): void;
    /** Advance one entity toward (tx, ty) at `speed` tiles/s along BFS
     * legs (findWalkPath — same standability as the player: buildings,
     * water, fountains, mine cave/furnace all block). Returns true on
     * arrival (exact target when standable, else its nearest walkable
     * tile) or when no route exists (caller drops the leg and repicks —
     * never a permanent stuck). Moving targets (police pursuit, pet
     * follow) repath at most every 0.5s when the target moved >0.75
     * tiles. An entity starting inside a solid (legacy spawn) walks
     * out to the first leg; blocking resumes once standable. */
    private stepToward;
    /** MP1: a wander target is legal iff its tile is at least
     *  SPAWN_KEEP_CLEAR from the spawn centre AND the straight-line walk
     *  there does not cross the keep-clear circle (a target on the far
     *  side would otherwise walk the entity straight through the spawn).
     *  An entity already standing inside the circle may pick any target —
     *  it is walking out, not in. P6-WATER: a target on a water tile is
     *  never legal (bots/vendors/thief pick POI doors or walkable tiles, so
     *  this is a backstop — the straight-line leg itself is guarded by
     *  stepToward / thiefMove). */
    private wanderTargetOk;
    /** NPC smartness (2026-12-03, option 1): utility-scored bot life.
     * Every decision (when the bot arrives or its dwell ends) scores Eat /
     * Work / Rest / Wander from the bot's needs + the hour (scoreBotGoals)
     * and walks to a PURPOSEFUL destination — no more pure-random wandering.
     * Needs decay by game clock (1 game-min ≈ 1 real-sec); activity effects
     * apply when the dwell at the destination ends. RNG parity: the old
     * random POI pick + wait draw run FIRST on every decision (same draws),
     * then a goal overrides the target — so the world stream (vendors,
     * police, peds, chat) stays bit-identical to the pre-smartness bot. */
    botsTick(dt: number): void;
    /** Nearest food POI (pho/bunchar/bakery/foodcourt/cafe) — deterministic. */
    private nearestFoodPoi;
    /** Nearest park (Z32) / plaza (Z12) POI for a rest — deterministic. */
    private nearestRestPoi;
    /** Phase 7 — HTML WORLD.update ped loop (L2689-2695): wander within 16
     * tiles, wait 1+rnd()*4 between walks, speed 1.1–1.8. Straight-line
     * legs via stepToward (no A* — same accepted deviation as bots/thief);
     * a water-blocked leg is abandoned (stepToward returns true) and the
     * ped waits, so peds never walk on water (Phase 2). Targets are picked
     * like the HTML randWalkTile: uniform square ±16, up to 30 tries,
     * walkableTile + wanderTargetOk (spawn keep-clear); no tile in 30
     * tries → wait 1s (HTML fallback). */
    pedsTick(dt: number): void;
    /** HTML WORLD.update vendor loop (L2699-2705): wander within 10 tiles of
     * the current spot, wait 2+rnd()*5 between walks, speed 1.2. The HTML
     * picks a walkable tile (randWalkTile, needs the scene grid); the sim
     * approximates walkability with the LAYOUT building rects + map border
     * (30 tries, then wait 1 — same fallback as randWalkTile). */
    vendorsTick(dt: number): void;
    /** Approximate walkability without the scene grid: inside the map and
     * outside every LAYOUT building rect (P6-WATER: also outside the two
     * lake/pond ellipses — the HTML blocks water tiles too, and farm dirt /
     * plots are walkable in the HTML, so they stay walkable here). */
    private walkableApprox;
    /** HTML WORLD.update police loop (L2749-2755): patrol the waypoint loop
     * at 2.0 tiles/s; when wanted and close (d < 9+wl*2) pursue at
     * 3.4+wl*.3 — and arrest on contact (d < 1.15, same as the HTML's
     * frame-start distance check). Back to patrol when the warrant lapses,
     * the player is jailed, or the distance exceeds 22 tiles.
     * VH jail 3-choice (2026-12-03): contact does NOT jail immediately —
     * it creates S.arrestPending and the officer waits in st='arrest'
     * ('Đứng lại!') until the player picks a choice (resolveArrest). Walk
     * away (d > 3) and the officer re-pursues; the warrant is NOT cleared
     * while pending, so the next contact waits again. A lapsed warrant
     * clears a pending arrest; a resolved choice returns the officer to
     * patrol. */
    policeTick(dt: number): void;
    /** HTML CHAT.botTick (L3682-3695): every 8+rnd()*14s (first after 6s) a
     * bot says one of its lines (zone channel if it shares the player's zone
     * and a coin flip passes, else global); while the post-catch gossip
     * window is open, half the time the line is a thief-catch gossip line
     * from a nearby bot instead. Lines flow out through onChat (the server
     * broadcasts them); the say bubble is set on the entity either way. */
    chatTick(dt: number): void;
    wanted(): number;
    private tickFarm;
    private tickPets;
    private runawayPet;
    private petRespawnTick;
    private burgTick;
    private thiefTick;
    private jailTick;
    /** HTML mkRef (L1392): the reference price a listing is judged against. */
    private mkRef;
    /** HTML SRV.mkBuy (L1431): buy a market listing (no self-buy — anti wash). */
    mkBuy(id: string): Result;
    /** HTML SRV.mkList (L1439): list an item. Fee 2,000; 5% seller tax on
     * sale; price limits 0.2×–5× ref; max 10 active listings; no hot items. */
    mkList(itemId: string, price: number, qty: number): Result;
    /** HTML SRV.mkListAsset (L1448): list a design licence. Fee 10,000
     * (= listingFee ×5); price 10k–400k; one active listing per design. */
    mkListAsset(aid: string, price: number): Result;
    mkCancel(id: string): Result;
    reportListing(id: string, reason: string): Result;
    /** HTML SRV.reportPlayer (L1360): report a bot/player to the moderators. */
    reportPlayer(bot: {
        id: string;
        name: string;
    }, reason: string): Result;
    /** HTML SRV.modReport (L1462): uphold = take the listing down (and
     * suspend the design); dismiss = close the report. */
    modReport(id: string, uphold: boolean): Result;
    private mkHour;
    /** HTML designGrid (L1402): a deterministic 16×16 design from a seed. */
    designGrid(seed: number): string;
    /** HTML design similarity (L1407): fraction of equal cells (0–1). */
    private designSim;
    ugcQuote(): {
        fee: number;
        refund: number;
    };
    ugcSubmit(name: string, grid: string): Result;
    private ugcFinish;
    private ugcTick;
    /** HTML SRV.modUgc (L1428): moderator decision on a review-stage design. */
    modUgc(id: string, approve: boolean, reason: string): Result;
    /** HTML SRV.audit (L1429): moderator audit log (max 60 entries). */
    audit(a: string, p: Record<string, unknown>): void;
    modStateSnapshot(): {
        cfg: Record<string, number>;
        reconcile: Record<string, {
            ledger: number;
            balance: number;
            ok: boolean;
        }>;
        ledgerCount: number;
        econSrc: Record<string, number>;
        econSnk: Record<string, number>;
        srcTotal: number;
        snkTotal: number;
        demand: Record<string, number>;
        reports: {
            id: string;
            name: string;
            kind: string;
            reason: string;
        }[];
        review: {
            id: string;
            name: string;
            grid: string;
        }[];
        modHold: boolean;
        audit: AuditEntry[];
    };
    botValue(o: {
        cash?: number;
        items?: Record<string, number>;
    }): number;
    /** P8: the server-side daily trade inventory for one bot.
     *
     * Returns the LIVE object for this bot+day (generated deterministically
     * by tradeInvFor, see world.ts). The dispatcher passes this object —
     * never a client-supplied inv — to tradeCommit, so tradeCommit's
     * mutations deplete the stock within the day, exactly like the HTML
     * (L3846). Runtime-only: not part of the save (the HTML's bot.inv is
     * not saved either; it regenerates when the day changes). */
    tradeInv(botId: string): Record<string, number>;
    tradeCommit(bot: {
        id: string;
        name: string;
        inv: Record<string, number>;
    }, mine: {
        cash?: number;
        items?: Record<string, number>;
    }, theirs: {
        cash?: number;
        items?: Record<string, number>;
    }): Result;
    private genSwaps;
    swaps(): SwapOffer[];
    swapAccept(id: string): Result;
    hagStart(mode: 'sell' | 'buy', id: string, qty: number): Result<{
        sid: string;
        base: number;
        tries: number;
    }>;
    hagOffer(sid: string, m: number): Result<{
        done: boolean;
        amt: number;
    }>;
    hagAccept(sid: string): Result<{
        done: boolean;
        amt: number;
    }>;
    lots(): AuctionLot[];
    contest(): ContestState | null;
    private evs;
    private eventDaily;
    private settleLot;
    private eventTick;
    /** HTML SRV.bid (L2114): bid on a lot — must be at Z12 during fair hours. */
    bid(lotId: string, amount: number): Result;
    /** HTML SRV.contestEnter (L2127): enter an approved own design (10k fee). */
    contestEnter(aid: string): Result;
    private judgeContest;
    /** HTML SRV.scoreDesign (L2121): design score (colours + symmetry + fill). */
    scoreDesign(g: string): number;
    private resetWorld;
    /** HTML WORLD.zoneAt (L2638): the zone id containing tile (x, y). */
    zoneAt(x: number, y: number): string;
    /**
     * The player's CURRENT zone id, honouring indoor scenes. zoneAt(x, y)
     * is a pure world lookup — it cannot tell that hall/room coordinates
     * are not city tiles. Use this (not zoneAt(live.x, live.y)) whenever
     * the question is "where is the player". Returns 'room', 'hall', or a
     * city zone id (Z00..Z35).
     */
    myZone(): string;
    /** HTML petName (L1490): the pet's name from the world, else 'thú cưng'. */
    petName(id: string): string;
    /** Name/species/home-zone/colour lookup for a pet id (wild roster → petExtra → originals). */
    private petDef;
    /** HTML SRV.petAffTitle (L2245). */
    petAffTitle(v: number): string;
    petGain(id: string, n: number): number;
    /** HTML SRV.petCheapestFish (L2247): the cheapest fish in the bag, or null. */
    petCheapestFish(): string | null;
    /** HTML SRV.petFeed (L2248): feed the cheapest fish — +5 affection, and
     *  +30 hunger for an adopted pet. */
    petFeed(id: string): Result;
    /** HTML SRV.petCollar (L2252): collar 200k from Chú Sáu, max 1 per pet. */
    petCollar(id: string): Result;
    /** HTML SRV.petToy (L2253): toy 300k, +5 affection/day (see sinksDay). */
    petToy(id: string): Result;
    /** HTML SRV.petHouse (L2254): pet house 1M, halves home affection decay. */
    petHouse(id: string): Result;
    petPet(id: string): Result;
    /** Part B fix B9 (G-4.13): the tap-pet panel's data (HTML UI.interact
     *  k==='pet' L3464) — name/species from the world roster, affection /
     *  owned / mode / hunger / collar / toy / house from the caller's
     *  petAff. Mirrors Sim.botCardSnapshot's shape (data or ok:false). */
    petCardSnapshot(id: string): {
        id: string;
        name: string;
        species: 'dog' | 'cat';
        owned: boolean;
        aff: number;
        affTitle: string;
        mode: 'follow' | 'home' | null;
        hunger: number;
        collar: boolean;
        toy: boolean;
        house: boolean;
    } | {
        ok: false;
        msg: string;
    };
    adoptPet(id: string, mode: string): Result;
    /** HTML SRV.setPetMode (L2270): switch an adopted pet follow ↔ home. */
    setPetMode(id: string, mode: string): Result;
    stealPet(petName: string): Result;
    /** HTML SRV.homeDoor (L1542): the home door tile, or null. */
    homeDoor(): {
        x: number;
        y: number;
    } | null;
    /** HTML SRV.isAwayFromHome (L1543): in the city, >10 tiles from the door. */
    isAwayFromHome(): boolean;
    /** HTML SRV.isBackHome (L1548): in the room, or in the city ≤10 tiles away. */
    isBackHome(): boolean;
    /** HTML SRV.burgGuardPets (L1555): adopted pets staying at home. */
    burgGuardPets(): {
        id: string;
        a: PetAffEntry;
    }[];
    /** HTML SRV.burgHoldFor (L1560): 5s at 0 affection → 10s at 100. */
    burgHoldFor(a: PetAffEntry): number;
    private burgStart;
    burgLoss(): number;
    private burgInterrupt;
    private burgComplete;
    thiefSpawn(): void;
    private ensureThiefSpawned;
    private computeThiefLook;
    /** The thief's current look (a random pedestrian look, no name — the
     *  thief-name fix). Computed at spawn; recomputed on demand if the sim
     *  was loaded from a save that never cached it. */
    thiefLook(): LookDef | null;
    thiefMove(dt: number): void;
    checkDogBark(): void;
    private thiefDiscover;
    private thiefTryCrime;
    private thiefBurglarDiscover;
    private thiefEscape;
    catchThief(): Result;
    /** HTML SRV.fameTitle (L805). */
    fameTitle(f: number): string;
    addWanted(l: number, why: string): void;
    crimeOk(k: string, cd: number): boolean;
    /** HTML SRV.canCrimeHere (L1281): crime is banned in safe zone types. */
    canCrimeHere(): boolean;
    fineFor(lvl: number, surr: boolean): number;
    arrest(): void;
    /** Shared jail-setting (arrest + choice 1): pay the fine, serve
     * CFG.jailMinutes of play-seconds, lose carried goods + hot bikes,
     * clear wanted + any pending arrest, teleport INTO the cell
     * (JAIL_SPOT) — Part A confinement. */
    private applyJail;
    /** VH jail 3-choice (2026-12-03): resolve a pending arrest. Protocol
     * action 'arrestChoice' (dispatcher routes generically). Prices are
     * server-computed from the pending record — the client only sends the
     * choice, never a price.
     * - 'jail': no bail — serve the normal 20-min sentence (existing rules
     *   + Part A confinement). Fine paid like arrest() (min(fine, cash+bank)).
     * - 'parole': substitute bail — pay the arrest fine (⚠️ PRICE = THE
     *   ARREST FINE, flagged for the user's veto), stay free but restricted
     *   to NON-EARNING activities only for 20 play-minutes. Penalty
     *   minutes keep ticking on play-time; pay bail at the police station
     *   (bailParole, 2.500/min) to reduce them. At 0, full freedom returns.
     * - 'full': full bail — fine + buy out all 20 minutes at 2.500/min
     *   (fine + 50.000) → free immediately, no jail, no parole.
     * All paths clear arrestPending + wanted. Wanted is cleared ONLY here. */
    resolveArrest(choice: string): Result;
    /** Is the player on substitute bail (parole)? Public — the P2P trade
     * store (SharedWorld / TradeBook) refuses trades with a paroled party. */
    isParoled(): boolean;
    /** Remaining parole in ms (mirrors jailLeft()). */
    paroleLeft(): number;
    /** Parole tick (runs in tick() next to jailTick): expiry restores full
     * freedom. Play-time only — closing the game does not burn it off. */
    private paroleTick;
    /** HTML SRV.bail (L1342) for parole: buy off minutes at 2.500₫/min
     * (CFG.bailPerMin), paid at the police station. Protocol action
     * 'bailParole'. */
    bailParole(m: number): Result;
    private paroleEarningBlock;
    private jailNorm;
    /** HTML SRV.jailLeft (L1341): remaining sentence in ms. */
    jailLeft(): number;
    bail(m: number): Result;
    surrenderFine(): Result;
    jailWork(): Result;
    pickpocket(victim: string): Result;
    sellStolen(): Result;
    /** HTML SRV.canStealVehicle (L1318): lockpicking needs Khéo tay 5. */
    canStealVehicle(): boolean;
    stealVehicle(success: boolean, mopedId?: string): Result;
    /** Part B fix B9: HTML m.cd (MG.lockpick L4135/L4137) — the FS keeps
     *  it as a playSec timestamp (MopedState.cdUntil), like the thief's
     *  use in thiefTryCrime. An unknown / omitted id sets nothing. */
    private setMopedCd;
    fight(botName: string, win: boolean): Result;
    bizLease(name: string): Result;
    /** HTML SRV.bizUpgrade (L1119): 15M, +3 customers/hour, same 300k budget. */
    bizUpgrade(): Result;
    bizBuy(id: string, q: number): Result;
    /** HTML SRV.bizStock (L1136): stock own produce/fish/dishes/furniture
     * from the bag. Free — cost is booked at the Chú Đạt price (m.cost, 0.7×
     * ref) so the profit/loss ledger matches. Defaults to the whole bag. */
    bizStock(id: string, q?: number): Result;
    bizPrice(id: string, p: number): Result;
    bizWithdraw(): Result;
    bizMaxStaff(): number;
    bizHire(id: string): Result;
    bizFire(i: number): Result;
    private bizHour;
    private bizDay;
    buyHouse(): Result;
    /** HTML SRV.buyVilla (L1218): fires event('house','villa') — NOT 'buy'.
     * KNOWN QUIRK (carried over verbatim, P4/P5 decision point): a villa
     * owner unlocking quest c1 does NOT auto-complete it (unlockQuests only
     * checks type==='owned'), and buyHouse refuses when already owned, so
     * c1 can strand. Do NOT silently fix — flag for the user. */
    buyVilla(): Result;
    buyGarage(): Result;
    buyApartment(): Result;
    buyBranch(): Result;
    /** HTML SRV.donate (L1243): 500k = +5 fame, cap +20 from money sources
     * (donations + sponsorship combined). */
    donate(): Result;
    /** HTML SRV.sponsor (L1255): 5M/week = +10 fame (capped by the +20
     * money-source room). */
    sponsor(): Result;
    /** HTML SRV.moveTier (L2160): move between rental tiers (80k upgrade fee). */
    moveTier(t: number): Result;
    /** B7 (G-4.15): the HTML estate panel toggles sublet with a LOCAL
     * mutation (UI.estate L4572: `S_.home.sublet = !S_.home.sublet`) — there
     * is no SRV action for it, because the HTML state lives in the page.
     * The FS state lives server-side, so the toggle needs a real action;
     * this is plumbing, not a new rule: same gate (owned/villa only),
     * same effect, persisted in the save like the HTML's. */
    setSublet(): Result;
    /** B7 (G-4.7): same local-mutation case as setSublet — the HTML biz
     * panel flips `b.open` in place (UI.biz L3937). The FS needs a server
     * action so the open/closed state persists and bizHour honours it. */
    bizToggleOpen(): Result;
    activeOrder(): ShipOrder | null;
}
