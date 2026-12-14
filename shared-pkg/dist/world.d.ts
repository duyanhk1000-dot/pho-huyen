export declare const ZW = 6;
export declare const ZH = 4;
export declare const ZS_X = 16;
export declare const ZS_Y = 12;
export declare const MW: number;
export declare const MH: number;
export interface ZoneDef {
    id: string;
    name: string;
    type: string;
}
export declare const ZONES: ZoneDef[];
export declare const CHOP_TREES: {
    id: string;
    lx: number;
    ly: number;
}[];
export declare const MINE_CAVE: {
    lx: number;
    ly: number;
    w: number;
    d: number;
};
export declare const MINE_FURNACE: {
    lx: number;
    ly: number;
};
/** Cave centre in world tiles: (94.5, 3.0). */
export declare function mineCaveCenter(): {
    x: number;
    y: number;
};
export interface Z05ForestTile {
    lx: number;
    ly: number;
}
export declare const Z05_FOREST_PATH_TILES: Z05ForestTile[];
export declare const Z05_SCENERY_PINES: Z05ForestTile[];
export interface POIAction {
    t: string;
    do: string;
}
export interface POIDef {
    name: string;
    e: string;
    who: string;
    say?: string;
    acts: POIAction[];
}
export declare const POIDEF: Record<string, POIDef>;
/** Deep-night window, game hours (00:00–02:00). */
export declare const DEEP_NIGHT_START_HOUR = 0;
export declare const DEEP_NIGHT_END_HOUR = 2;
/** True during the deep-night window (00:00–02:00 game time). */
export declare function isDeepNightHour(hour: number): boolean;
/**
 * POI acts that stay open 00:00–02:00. `shop:*` (every shop — grocery,
 * phở, café, bike, furniture, pharmacy, vending, market stalls, the two
 * pushcart vendors, ...) is open by prefix, not listed here. The rest:
 * - 'home' — entering your room, so you can always sleep through the
 *   night (the escape hatch; sleeping skips the window);
 * - 'market' / 'haggleBuy' / 'buyer' — the goods markets (Chợ Gạo, the
 *   online market, Chú Đạt thu mua): buying/selling GOODS, same as a shop;
 * - 'bait' — deliberately NOT gated: it is the fishing-hut bait craft and
 *   fishing is off-limits on this branch (stays open, noted in the report).
 * Everything else (bank, jobs, clinic heal, arcade, gym, estate, police,
 * quests, board, craft, gossip, NPC talk, ...) is closed — see
 * DEEP_NIGHT_CLOSED_ACTS.
 */
export declare const DEEP_NIGHT_OPEN_ACTS: ReadonlySet<string>;
/** POI acts closed 00:00–02:00 (exact match; job:xxx / talk:xxx handled below). */
export declare const DEEP_NIGHT_CLOSED_ACTS: ReadonlySet<string>;
/**
 * Is a POI act (POIDEF `do` string) open at this game hour? Outside
 * 00:00–02:00 everything is open. Inside the window only shops
 * (shop:*), the goods markets and 'home' stay open. Unknown acts default
 * OPEN (they are not venue services — e.g. 'inventory'/'chat' nav).
 */
export declare function venueActOpen(doStr: string, hour: number): boolean;
export interface ShopDef {
    name: string;
    items?: string[];
    buyback?: number;
    eat?: boolean;
    clothes?: boolean;
}
export declare const SHOPS: Record<string, ShopDef>;
export declare const SHOP_DEFS: Record<string, ShopDef>;
export interface NpcOpt {
    t: string;
    to?: string;
    act?: string;
    end?: boolean;
}
export interface NpcNode {
    text: string;
    opts: NpcOpt[];
}
export interface NPCDef {
    name: string;
    role: string;
    e: string;
    tree: Record<string, NpcNode>;
}
export declare const NPCDEF: Record<string, NPCDef>;
export interface QuestGoal {
    ev: string;
    key?: string;
    n: number;
    sum?: boolean;
}
export interface QuestDef {
    id: string;
    ch: string;
    title: string;
    desc: string;
    goal: QuestGoal;
    at?: string;
    reward: {
        cash: number;
        xp: number;
    };
    after?: string;
}
export declare const QUESTS: QuestDef[];
export interface DailyDef {
    id: string;
    title: string;
    goal: QuestGoal;
    reward: {
        cash: number;
        xp: number;
    };
}
export declare const DAILY: DailyDef[];
export interface BotDef {
    id: string;
    name: string;
    job: string;
    say: string[];
}
export declare const BOTS: BotDef[];
export declare const BOT_JOB_POI: Record<string, string>;
export declare const BOT_WAGE: Record<string, number>;
export declare const BOT_FOOD_POI_TYPES: readonly string[];
export declare const GRUDGE_COLD_LINES: readonly string[];
export declare const GRUDGE_GOSSIP: readonly string[];
export declare const TRADE_POOL: string[];
export declare function tradeInvFor(botId: string, day: number): Record<string, number>;
export declare const MK_PROF: Record<string, string[]>;
export declare const MK_CHIPS: [string, string][];
export declare const SHOPMUL5: ReadonlySet<string>;
export interface RareLotDef {
    kind: 'item' | 'cloth';
    ref: string;
    name: string;
    e: string;
    value: number;
    superlot?: boolean;
}
export declare const RARE: RareLotDef[];
export declare const AMBIENT_LINES: string[];
export declare const THIEF_GOSSIP: string[];
export declare const GOSSIP_LINES: string[];
export declare const CHAT_REPLIES: string[];
export declare const NPC_POI: Record<string, string>;
export interface VendorDef {
    name: string;
    shop: string;
    say: string;
    zone: string;
    icon: string;
    goods: string;
    cart: string;
}
export declare const VENDOR_DEFS: VendorDef[];
export declare const POLICE_ROUTES: {
    x: number;
    y: number;
}[][];
export declare const ZONE_SAFE: Set<string>;
export interface RoomDef {
    W: number;
    H: number;
    fixed: Record<string, string>;
    exit: [number, number];
}
export declare const ROOM: RoomDef;
export interface HallDef {
    W: number;
    H: number;
    fixed: Record<string, string>;
    exit: [number, number];
    altar: [number, number];
    incense: [number, number];
    donate: [number, number];
    cushions: [number, number][];
}
export declare const HALL: HallDef;
/** Max seated players in the hall — one per cushion. */
export declare const HALL_SEATS = 16;
/** Temple courtyard pillars (2026-12-06, Tam Chúc photo — corrected
 *  2026-12-06 19:16: only FOUR pillars, not a full row): two rows of
 *  two tall stone pillars flanking the central walkway from the hall
 *  door south to the zone edge. Zone-local (Z25) tile coords. Rows
 *  at x = 5 and x = 11 (±3 from the door column x = 8, so the walkway
 *  between them is 5 tiles wide); 2 per row at y = 8 and y = 10, on
 *  the south half of the path. (The first version put the north pair
 *  at y = 6, one tile south of the hall's face — there the big
 *  single-sprite hall building / pagoda paints over them, so they
 *  never showed; y = 8 clears the building's sprite.) None overlaps
 *  the hall (x 4..11, y 2..5) or the pagoda (x 12..14, y 7..9); the
 *  door tile (8,6) and the walkway centre (x = 8) stay open. (v8: the
 *  bell tower moved out of Z25 to Z35 (2,5) — it no longer constrains
 *  the pillars.) The renderer places a solid 'pillar' prop on each
 *  tile (blocked, like a tree). The courtyard floor is WHITE with a
 *  YELLOW central path (x 7..9, y 6..11) — see buildCityScene. */
export declare const TEMPLE_PILLARS: [number, number][];
/** Temple area (2026-12-06 v8, user order "khu chùa là cả 2 khu"):
 *  Z25 (the temple) + Z35 (the residential houses below) are ONE large
 *  temple complex. Every temple rule — the white courtyard, the cross
 *  road, the no-car rule, the temple actions — applies to both zones. */
export declare function isTempleZone(zoneId: string): boolean;
/** Temple traffic bounds (2026-12-07 v9.3, user order "chùa là cả 1 khu
 *  to, ko có xe được đi ngang chùa, xe qua đồn công an có thể rẽ lên
 *  xuống" + "xe vẫn chạy ngang chùa, theo đường cũ, đường ở giữa"):
 *  the v6/v7 temple work removed the road VISUALLY (white courtyard,
 *  yellow cross road) and parked the PLAYER's car at the edge — but the NPC
 *  traffic spawn still used the HTML verbatim rule (lanes on zone-
 *  boundary rows/columns), so traffic cars kept driving across the
 *  temple on the old middle road: the horizontal lanes y=24,25 (top
 *  edge of Z25) and y=36,37 (the Z25/Z35 boundary — the middle of the
 *  temple complex). The temple complex spans world x 80..95 (column 5)
 *  and y 24..47 (rows 2..3). A horizontal lane crosses the temple iff
 *  its row lies in that y range; the west edge (x=80) is where the road
 *  from the police station (Z24, directly west) meets the north–south
 *  road, so cars turn up/down there instead of driving east into the
 *  temple. A literal merge of Z25+Z35 into one zone is NOT needed: the
 *  two zones already behave as one complex (this function, the white
 *  courtyard, the spanning cross road, the no-car rule) — the fix is in the
 *  traffic lanes, not the zone grid (a merge would change the 6×4
 *  grid, zone IDs, the map panel, travel and saves). */
export declare const TEMPLE_WEST_EDGE_X: number;
export declare const TEMPLE_NORTH_EDGE_Y: number;
export declare const TEMPLE_SOUTH_EDGE_Y: number;
/** True iff a traffic lane crosses the temple (a horizontal lane whose
 *  row lies in the temple's y range). Vertical lanes never cross: the
 *  x=80,81 lanes run north–south ALONG the temple's west edge — that is
 *  the turn road cars from the police station use to go up/down. */
export declare function trafficLaneCrossesTemple(axis: 'x' | 'y', lane: number): boolean;
/** The visible road along the temple's west edge (v9.3): world x 80,81
 *  (zone-local lx 0,1) in Z25/Z35 — the north–south road cars from the
 *  police station turn onto. The renderer paints these tiles T.R; the
 *  rest of the temple stays white courtyard + yellow cross road. */
export declare function isTempleWestEdgeRoadTile(zoneId: string, lx: number): boolean;
/** Temple CROSS road (2026-12-07 v9.3, user order "đường màu vàng chữ
 *  thập" + "đường màu vàng chạy vào chính giữa chánh điện góc 12h,
 *  chính giữa tháp chùa góc 3h và tượng phật góc 6h"). REPLACES the
 *  v7/v8 T-road (the Z25 crossbar at ly 6 is GONE). Zone-local tiles
 *  of the yellow path:
 *  - VERTICAL arm (north–south): x 7..9 (world 87..89, centreline
 *    world x=88) from the hall door (Z25 ly 6, world y 30) south
 *    across the Z25/Z35 boundary (Z25 ly 11 → Z35 ly 0) to the Lady
 *    Buddha's north face (Z35 ly 6, world y 42). Its centreline x=88
 *    runs through the EXACT CENTRE of the hall (hall x 84..91, centre
 *    88) and of the Lady Buddha (x 87..88, centre 88).
 *  - HORIZONTAL arm (east–west, Z35 only): y 36..38 (world, centreline
 *    world y=37, Z35 ly 0..2) from the west edge
 *    (world x 82) east to the pagoda's west face (world x 91; the
 *    pagoda itself is x 92..94). Its centreline y=37 runs through the
 *    EXACT CENTRE of the pagoda (y 36..38, centre 37).
 *  The arms cross at world (88,37) — 1 tile south of the Z25/Z35
 *  boundary (y=36), "at/near" it. The renderer paints exactly these
 *  tiles T.YEL; everything else in Z25/Z35 is white courtyard.
 *  PEDESTRIAN ONLY — no cars on either arm (see trafficLaneCrossesTemple
 *  + the no-car rule). The 4 pillars flank the vertical arm in Z25
 *  (x=5 / x=11, y 32/34 — clear of the horizontal arm at y 36..38);
 *  the bell tower (Z35 (2,5)) stays clear of both arms; the fountain
 *  (Z35 (11,7), moved 2026-12-08) stays clear of both arms — it sits
 *  east of the vertical arm, on the same row as the Lady Buddha. The 8
 *  lamp posts (TEMPLE_LAMP_POSTS) flank the arms. */
export declare function isTempleRoadTile(zoneId: string, lx: number, ly: number): boolean;
/** Lamp posts (2026-12-07 v9.5, user order "Thôi. Bỏ các cột đi.
 *  xấu quá. Thay bằng cột đèn vậy" — the v9.4 pillars were too ugly):
 *  the 8 small pillars are GONE. In their place, EIGHT LAMP POSTS
 *  (cột đèn) at the SAME 8 positions. They reuse the EXISTING 'lamp'
 *  prop (renderer p_lamp, 32×44: thin dark post #3a3a44 + warm lamp
 *  head #fff3b0) and the EXISTING night-glow system — a prop with
 *  lamp:true joins sc.lamps, and the renderer draws a warm radial
 *  glow sprite over it when dark (glowA up to 0.35). No new lighting
 *  system was built; the glow is the same one the scattered street
 *  lamps already use. NOT pillars and NOT pagodas: a thin elegant
 *  post with a glowing lamp head, clearly readable at phone width.
 *  The design (TEMPLE_LAMP_POST_DESIGN is the single source of
 *  truth, like BELL_TOWER_DESIGN / PHATBA_DESIGN): thin dark post,
 *  warm lamp head, warm night glow. Decorative (no action). World
 *  tile coords (they span both zones, so world coords are the single
 *  source of truth):
 *  - 4 at the CROSSROADS (ngã tư chữ thập, crossing world (88,37)):
 *    one at EACH CORNER — NE (90,35), NW (86,35), SE (90,39), SW
 *    (86,39). 2 in Z25 (y 35), 2 in Z35 (y 39).
 *  - 2 at the WEST EDGE (world x=82): (82,35) and (82,39),
 *    just inside the west edge, flanking the horizontal arm — NOT on the
 *    west-edge perimeter road (x 80,81), so cars can still drive past.
 *  - 2 at the HALL DOOR (cửa chính điện, world (88,30)): (86,30) and
 *    (90,30), flanking the door on the north side.
 *  None blocks the yellow cross road, the hall door, the pagoda, the Lady Buddha or the bell tower; none overlaps a
 *  courtyard pillar (the nearest is (85,34)/(91,34), diagonally
 *  adjacent to the crossroads north pair). The renderer places a
 *  solid 'lamp' prop on each tile (blocked, like a courtyard
 *  pillar, and registered in sc.lamps for the night glow); they are
 *  NOT in LAYOUT, so they create no POI. The 4 EXISTING courtyard
 *  pillars (TEMPLE_PILLARS, v6/v7) are untouched — the user only
 *  complained about the 8 new ones. */
export declare const TEMPLE_LAMP_POST_DESIGN: {
    readonly type: "lamp-post";
    readonly post: "thin-dark";
    readonly head: "warm-lamp";
    readonly glow: "warm-night";
};
export declare const TEMPLE_LAMP_POSTS: [number, number][];
/** Temple corner trees (2026-12-07 v9.6, user order "2 cái cây đang
 *  mọc trên đường?"): the temple grounds get explicit corner trees
 *  (the scatter pass only plants on grass/sidewalk/plaza, and the
 *  white courtyard is none of those). They stand ONLY on the EAST
 *  corners — the west corners (zone-local lx=1, world x=81) are ON
 *  the west-edge road (lx 0,1 is T.R), so no tree may stand there.
 *  The v7/v8 lists [[1,1],[14,1],[1,11],[14,11]] planted FOUR trees
 *  on the road: (81,25) and (81,35) in Z25, (81,37) and (81,47) in
 *  Z35. The user circled the two by the gate, (81,35) and (81,37);
 *  the other two had the identical defect at the north and south
 *  ends, so all four are gone. World coords (the renderer plants
 *  these directly); the test asserts none falls on any road tile
 *  (west-edge road or yellow cross road). The Z35 north-east tree
 *  (94,37) still sits inside the pagoda's 3×3 footprint — a separate
 *  known quirk, NOT a road tree (the pagoda is at x 92..94, y 36..38,
 *  east of the yellow road's end at x=91). */
export declare const TEMPLE_CORNER_TREES: [number, number][];
/** True iff a world x position is on the temple's west-edge road
 *  (world x 80,81) — the north–south perimeter road, NOT the temple
 *  grounds themselves. A player driving a car up/down this road keeps
 *  the car; only driving EAST into the temple (x>=82) parks it (see
 *  displayVehicle in simulation.ts). */
export declare function isTempleWestEdgeRoadPos(x: number): boolean;
/** Temple fountain (2026-12-06 v7, moved 2026-12-08 to Z35, moved 1 tile
 *  east 2026-12-08): a second square fountain in the temple grounds, same
 *  2×2 footprint + animated sheet as the plaza fountain, at Z35 local
 *  (12,7) — the 6 o'clock corner, east of the lower (vertical) road, 1
 *  tile clear of the Lady Buddha (Z35 (7,7)), on the OPPOSITE side from
 *  the bell tower (Z35 (2,5), west side). Its 2×2 tiles block movement
 *  via isFountainTile below (same rule as the plaza fountain). The old
 *  spot (Z25 (13,3), east of the hall) is now the leaning ancient tree's
 *  site. */
export declare const TEMPLE_FOUNTAIN_ZONE = "Z35";
export declare const TEMPLE_FOUNTAIN_LOCAL_X = 12;
export declare const TEMPLE_FOUNTAIN_LOCAL_Y = 7;
/** Pagoda tier count (Z25 'thap', 'Tháp bảy tầng' — seven stories).
 *  The map renderer stacks this many shrinking square tiers + a spire. */
export declare const PAGODA_TIERS = 7;
/** Bell tower design (Z35 'bell', CHUÔNG CHÙA — v9, 2026-12-07, after
 *  the user's CAD drawings of a memorial pavilion "Nhà Bia tưởng niệm
 *  nghĩa trang"): a LOW, OPEN pavilion, about 2 game floors high — NOT
 *  a tall tower. Single-tier curved GREY-tiled hip roof (not 2-tier,
 *  not orange), FOUR light STONE pillars (not dark wood), a raised
 *  light-grey STONE platform with steps (not red-brick), and a
 *  MEDIUM-SIZED bell hanging visibly in the middle. The renderer
 *  (client propTexture 'belltower') implements this spec; the constant
 *  is the single source of truth so the test can assert the design
 *  (the sprite itself is client-side and probe-verified via screenshot).
 *  The v7 design (2-tier orange roof + dark wooden pillars + red-brick
 *  platform, after the gác chuông photo) is replaced entirely.
 *  v9.1 (2026-12-07, user: "Hạ thấp tháp chuông và tượng phật bà
 *  xuống 1 chút nữa"): lowered a bit more — canvas 96×120 → 96×100
 *  (shorter pillars + slightly lower roof; the bell stays medium and
 *  visible). The canvas height is recorded here so the test can
 *  assert the lowering (the sprite itself is client-side and
 *  probe-verified via screenshot). */
export declare const BELL_TOWER_DESIGN: {
    readonly tiers: 1;
    readonly roof: "grey";
    readonly pillars: "stone";
    readonly platform: "stone";
    readonly bell: "medium";
    readonly height: "low";
    readonly canvasW: 96;
    readonly canvasH: 100;
};
/** Lady Buddha canvas size (Z35 'phatba', Tượng Phật Bà — white
 *  standing Guanyin on a lotus base). v9.1 (2026-12-07, same user
 *  order as the bell tower): lowered a bit more — canvas 96×170 →
 *  96×140; every y-coord scaled ×0.8235 about the ground point (x
 *  unchanged), so the head/body/robe ratios stay natural. Position
 *  (Z35 (7,7)), label and act are unchanged. The renderer (client
 *  propTexture 'phatba') implements this spec; the constant is the
 *  single source of truth so the test can assert the lowering (the
 *  sprite itself is client-side and probe-verified via screenshot). */
export declare const PHATBA_DESIGN: {
    readonly canvasW: 96;
    readonly canvasH: 140;
};
/** Candle positions in the code-drawn hall (2026-12-06 re-code): scene
 *  tile coords [x, y] of the two 'candle' props flanking the altar-front
 *  incense burner (HALL (5,2) and (7,2) → scene (6,3) and (8,3)), one
 *  row in front of the altar steps, symmetric around the altar column
 *  (scene x=7). The renderer converts a tile to its world point (proj)
 *  and draws a flickering flame at the candle's wick — no image is
 *  involved, so these are tiles, not fractions of a backdrop (the old
 *  image-fraction positions died with the backdrop).
 *  v5 (2026-12-06): the candles used to flank the altar at the sides
 *  (HALL (3,1)/(9,1)) — but the hall camera at phone width only shows
 *  scene sx ≈ -81..113, so the right candle (sx=128) fell outside the
 *  frame and its flame never showed in the probe. Flanking the burner
 *  puts both flames in frame, on the central axis. */
export declare const HALL_CANDLES: [number, number][];
/** Incense-burner positions in the code-drawn hall: scene tile coords
 *  of the three 'incense' props — the altar-front burner (HALL (6,2)
 *  → scene (7,3)) and the two side burners (HALL (1,6)/(10,6) →
 *  scene (2,7)/(11,7)). The renderer spawns a thin smoke stream at
 *  each burner's coal. */
export declare const HALL_BURNERS: [number, number][];
/** Scene coords (centre) of a cushion, for positioning a seated player. */
export declare function hallCushionScenePos(i: number): {
    x: number;
    y: number;
};
/** Cushion index (0-15) under a scene position, or -1 when not on one. */
export declare function hallCushionAt(x: number, y: number): number;
/** Merit board plaque on the hall LEFT (west) wall (2026-12-09, user
 *  order — then corrected the same day: the back-wall board was the
 *  wrong wall, move it to the left wall, drawn in perspective
 *  following the wall's iso slope). Tapping it opens the merit board;
 *  it replaces the "Bảng công đức" button in the hall action panel.
 *  HALL_MERIT_BOARD is the wall tile in scene coords: (0,4), the west
 *  wall segment level with the top cushion row — above the side
 *  incense burner at HALL (1,6) and clear of the cushions, candles,
 *  banners and door. The board is PAINTED INTO the wall texture
 *  (hallWallTexture), so it sits exactly on the wall face with
 *  correct depth — there is no separate prop. HALL_MERIT_BOARD_POLY
 *  is the board's outline in the wall-tile canvas (32x60, top-left at
 *  world ((0-4)*16-16, (0+4)*8-44) = (-80,-12)); both its long edges
 *  follow the west face's -0.5 slope. HALL_MERIT_BOARD_RECT is its
 *  axis-aligned bounding box in world px, and pointInHallMeritBoard
 *  is the exact parallelogram test — the renderer and the tap handler
 *  both derive from the same poly, so they can never drift apart. */
export declare const HALL_MERIT_BOARD: [number, number];
export declare const HALL_MERIT_BOARD_POLY: [number, number][];
export declare const HALL_MERIT_BOARD_RECT: {
    x0: number;
    y0: number;
    x1: number;
    y1: number;
};
/** Exact tap test for the left-wall board: inside the bounding box,
 *  the board's top edge drops from y0+7 at x0 to y0 at x1 and its
 *  bottom edge from y1 at x0 to y1-7 at x1 (both -0.5, the wall
 *  face's slope; 7 = the poly's top-edge drop, 21-14). */
export declare function pointInHallMeritBoard(x: number, y: number): boolean;
/** Seated-player sprite rect (world px, relative to the cushion
 *  centre's proj point) for tap hit-testing (2026-12-09 stand-up
 *  fix): the chibi sprite is 20x32, seated scale (0.92, 0.72),
 *  drawn at (sx-10, sy-28), so the body spans x -10..+8.4 and
 *  y -28..-5 — knees/legs on the cushion, head clear above it
 *  (raised 11px from sy-17 on 2026-12-09: the old pose put the
 *  head on the cushion and the legs on the floor below it). The
 *  rect below widens that by a fat-finger margin and extends up
 *  to the name label (drawn at sy-34) — a tap anywhere on the
 *  seated person (body, head or name) must open their cushion
 *  menu. The rects of adjacent cushions (2 tiles apart) never
 *  overlap, so the hit is unambiguous. */
export declare const SEATED_SPRITE_TAP_RECT: {
    dx0: number;
    dy0: number;
    dx1: number;
    dy1: number;
};
/** Seated-pose geometry (world px, relative to the sitter's ground
 *  point sy — which equals the cushion's cyp, the bottom edge of
 *  its 32×16 canvas): the cushion's visible diamond spans
 *  sy-14..sy-4 (diamond at canvas y 2..12, anchor 16). The
 *  squashed seated sprite (20×32 at scale 0.72 → 23px tall) is
 *  raised so its bottom (knees/feet) lands ON the diamond and its
 *  top (head) clears the diamond's top edge — a kneeling person,
 *  not head-on-the-cushion (user correction 2026-12-09; the old
 *  sy-17 pose put the head on the cushion and the legs on the
 *  floor below it). The shadow sits under the knees at the
 *  diamond's bottom edge. */
export declare const SEATED_POSE: {
    /** Sprite top offset from sy (head top). */
    spriteTop: number;
    /** Sprite bottom offset from sy (knees/feet). */
    spriteBottom: number;
    /** Cushion diamond top offset from sy. */
    cushionTop: number;
    /** Cushion diamond bottom offset from sy (= shadow Y). */
    cushionBottom: number;
};
/** Lowest free cushion index given the taken seat indices, or -1 when full. */
export declare function findFreeCushion(taken: ReadonlySet<number>): number;
export declare const TEMPLE: {
    /** Merit per 20.000 ₫ donated (1 merit / 20k). */
    readonly meritPer20k: 1;
    /** Donation options (server whitelist — the client may only offer these). */
    readonly donateOptions: readonly [10000, 50000, 100000];
    /** Incense cost (₫) and mood gain. */
    readonly incenseCost: 5000;
    readonly incenseMood: 6;
    /** Chant rewards (12s bar on the client) + server cooldown (ms). */
    readonly chantMood: 10;
    readonly chantEnergy: 10;
    readonly chantMerit: 1;
    readonly chantCooldownMs: 60000;
    /** Chant merit cooldown (ms): the +1 merit lands at most once per 3 min. */
    readonly chantMeritCooldownMs: 180000;
    /** Bell: mood gain + cooldown (ms). Free. */
    readonly bellMood: 4;
    readonly bellCooldownMs: 60000;
    /** Bow to the Lady Buddha (Lễ Phật): mood gain + cooldown (ms). Free. */
    readonly bowMood: 2;
    readonly bowCooldownMs: 60000;
    /** Luck exchange: this much merit buys luckMs of luck. */
    readonly luckCost: 10;
    /** Luck duration (ms) — 1 REAL hour. */
    readonly luckMs: 3600000;
};
export interface BStyle {
    l: string;
    r: string;
    t: string;
    tr: string;
}
export declare const BSTYLE: Record<string, BStyle>;
export declare const POI_FROM: string[];
export interface LayoutOpts {
    a?: number;
    f?: string;
    tag?: string;
    deco?: string;
}
export type LayoutEntry = [string | null, number, number, number, number, number, string, LayoutOpts?];
export declare const LAYOUT: Record<string, LayoutEntry[]>;
export declare const STAFF_TYPES: Set<string>;
export interface PoiEntry {
    key: string;
    type: string;
    name: string;
    num: number | null;
    x: number;
    y: number;
    tx: number;
    ty: number;
    zone: string;
}
export declare function buildPoiMap(): {
    pois: PoiEntry[];
    poiMap: Record<string, PoiEntry>;
};
export declare const POI_LIST: PoiEntry[];
export declare const POI_MAP: Record<string, PoiEntry>;
/** HTML WORLD.poiPos (L2640): {x, y} tile-center of a POI, or null. */
export declare function poiPos(key: string): {
    x: number;
    y: number;
} | null;
/** HTML WORLD.shipFrom (L2641): pickup points, in build order. */
export declare function shipFrom(): {
    key: string;
    name: string;
}[];
/** HTML WORLD.shipTo (L2642): delivery points (houses), in build order. */
export declare function shipTo(): {
    key: string;
    name: string;
}[];
export declare const STREET_H: readonly string[];
export declare const STREET_V: readonly string[];
export interface StreetSign {
    x: number;
    y: number;
    h: string;
    v: string;
    zone: string;
}
export declare const SIGNS: StreetSign[];
/** HTML L3350: street-name plates show within 10 tiles, fading (10−d)/3. */
export declare function streetSignAlpha(d: number): number;
/** HTML L3347: house-number plates show when d < 7, fading (7−d)/2. */
export declare function houseNumAlpha(d: number): number;
export interface BuildingRef {
    x: number;
    y: number;
    w: number;
    d: number;
    angle: number;
}
export declare function buildingOf(p: Pick<PoiEntry, 'zone' | 'type' | 'tx' | 'ty'>): BuildingRef | null;
/** Base anchor for a POI's plates: {wx, wy, angle}. House numbers add
 *  (+0.35, −0.5) to (wx, wy) and lift −min(angle−8, 20); POI names
 *  (Phase 9) use (wx, wy) with lift −min(angle−6, 34). */
export declare function plateAnchorFor(p: Pick<PoiEntry, 'zone' | 'type' | 'tx' | 'ty'>): {
    wx: number;
    wy: number;
    angle: number;
} | null;
export declare const POI_SIGN_COLORS: Record<string, readonly [string, string]>;
/** HTML L3348 fallback for types missing from the SIGN table. */
export declare const POI_SIGN_DEFAULT: readonly [string, string];
/** HTML L3348: per-type [bg, fg] plate colours, default for unlisted types. */
export declare function poiSignColors(type: string): readonly [string, string];
/** HTML L3348: name plates show within 15 tiles, alpha 1 up to 11 tiles,
 *  then fading (15−d)/4 to 0 at 15. */
export declare function poiPlateAlpha(d: number): number;
/** HTML L3348: vertical lift of a name plate above its anchor,
 *  −min(angle−6, 34) (angle = the LAYOUT angle of the building). */
export declare function poiPlateLift(angle: number): number;
/** HTML L3349: the plate text — the POI name in UPPERCASE, except lot1
 *  (the player's own shop plot), which shows the player's own shop name
 *  when the shop is owned (S_.biz.owned ? S_.biz.name : p.name). */
export declare function poiPlateLabel(poi: Pick<PoiEntry, 'type' | 'name'>, biz?: {
    owned: boolean;
    name: string;
} | null): string;
/** Top-left tile of a zone (ox, oy) — the same (zi % ZW) * ZS_X formula buildPoiMap uses. */
export declare function zoneOrigin(zoneId: string): {
    x: number;
    y: number;
} | null;
/** HTML WORLD.zoneAt (L2638): the zone id containing tile (x, y). */
export declare function zoneAt(x: number, y: number): string;
/** HTML WORLD.build water() (L2484): the tile containing point (x, y) is
 *  water iff it lies inside one of the two lake/pond ellipses. Takes
 *  continuous coordinates (floored internally) so callers can pass a live
 *  position directly. */
export declare function isWaterTile(x: number, y: number): boolean;
/** Water-aware corner check, same shape as HTML canStand (r = 0.26):
 *  true when any of the four (x±r, y±r) corners lands on a water tile. */
export declare function waterBlocksAt(x: number, y: number, r: number): boolean;
/** The 4 world tiles of the fountain's 2x2 footprint. */
export declare const FOUNTAIN_TILES: ReadonlyArray<{
    x: number;
    y: number;
}>;
/** The 4 world tiles of the TEMPLE fountain's 2x2 footprint (v7). */
export declare const TEMPLE_FOUNTAIN_TILES: ReadonlyArray<{
    x: number;
    y: number;
}>;
/** True when tile (floor(x), floor(y)) is one of either fountain's 2x2 tiles. */
export declare function isFountainTile(x: number, y: number): boolean;
export declare const MINE_SOLID_TILES: ReadonlyArray<{
    x: number;
    y: number;
}>;
/** True when tile (floor(x), floor(y)) is cave mound or furnace. */
export declare function isMineSolidTile(x: number, y: number): boolean;
/** One HTML WORLD.spots entry: shore-tile centre + zone + tile coords. */
export interface FishingSpot {
    x: number;
    y: number;
    zone: string;
    tx: number;
    ty: number;
}
/** The HTML WORLD.spots list, built once at module load (deterministic). */
export declare const FISHING_SPOTS: FishingSpot[];
/** Nearest fishing spot within `maxD` tiles of (x, y), else null. */
export declare function nearestFishingSpot(x: number, y: number, maxD?: number): FishingSpot | null;
/** True when any water-tile centre is within `maxD` tiles of (x, y). */
export declare function nearWater(x: number, y: number, maxD?: number): boolean;
/** The 8 farm-plot tiles in Z00 (world coords; Z00 sits at offset 0,0). */
export declare const FARM_PLOT_TILES: ReadonlyArray<{
    x: number;
    y: number;
}>;
/** Centre (tile+0.5) of plot i, or null for a bad index. */
export declare function farmPlotCentre(i: number): {
    x: number;
    y: number;
} | null;
export declare function walkableTile(x: number, y: number): boolean;
export declare function canStandApprox(x: number, y: number, r: number, scene: string): boolean;
/** Canonical spawn centre (absolute tiles, city scene). Never moved. */
export declare const SPAWN_CENTRE: {
    x: number;
    y: number;
};
/** Minimum Euclidean separation between two spawn positions (tiles). */
export declare const SPAWN_MIN_SEP = 1;
/** Outermost ring searched (Chebyshev distance from the centre). */
export declare const SPAWN_MAX_RING = 6;
/** Bots/vendors/thief must keep wander targets this far from the centre. */
export declare const SPAWN_KEEP_CLEAR = 2;
/** The spiral never leaves Z20 (absolute tile bounds). */
export declare const SPAWN_ZONE: {
    x0: number;
    x1: number;
    y0: number;
    y1: number;
};
/** True when (x, y) is inside the spawn keep-clear circle. */
export declare function nearSpawnKeepClear(x: number, y: number, clear?: number): boolean;
/** True when the straight-line path (x1,y1)→(x2,y2) comes within `clear`
 *  tiles of the spawn centre — a wander target on the far side of the
 *  spawn would otherwise walk the entity straight through it. */
export declare function pathCrossesSpawnKeepClear(x1: number, y1: number, x2: number, y2: number, clear?: number): boolean;
/**
 * Find a free spawn tile around SPAWN_CENTRE.
 *
 * Ring 0 is the centre itself (so the first player lands exactly at
 * (8.5, 31.5)); ring r is the 8×r tiles on the square perimeter at
 * Chebyshev distance r, walked clockwise from the top-left corner.
 * Each ring's order is rotated by `startIndex` (default: the number of
 * occupied points, so consecutive joins do not always take the same
 * first free tile). Deterministic — no RNG.
 *
 * A candidate is free iff it is inside Z20, walkable
 * (canStandApprox, r = 0.26, same check movePlayer uses) and at least
 * SPAWN_MIN_SEP from every occupied point.
 *
 * Fallback (never refuses a join): if no tile passes within
 * SPAWN_MAX_RING, return the walkable in-zone candidate with the
 * largest separation from the nearest occupied point; if none is
 * walkable at all, return the centre itself. Never throws.
 */
export declare function findFreeSpawn(occupied: {
    x: number;
    y: number;
}[], opts?: {
    startIndex?: number;
}): {
    x: number;
    y: number;
};
export interface PetDef {
    id: string;
    name: string;
    species: 'dog' | 'cat';
    zoneId: string;
    col: string;
    wr: number;
}
export declare const PET_ORIGINALS: PetDef[];
/** Replacement-pet name pools (HTML PET_DOG_NAMES / PET_CAT_NAMES, L2646-2647). */
export declare const PET_DOG_NAMES: string[];
export declare const PET_CAT_NAMES: string[];
/** Replacement-pet colour pool (HTML petRespawnTick L2673). */
export declare const PET_COLS: string[];
export interface MopedDef {
    id: string;
    x: number;
    y: number;
}
export declare const MOPED_DEFS: MopedDef[];
