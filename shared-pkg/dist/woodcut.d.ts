/** Successful chops needed to fell one tree. */
export declare const CHOP_PER_TREE = 3;
/** Regrow time for a felled tree, in game-minutes on S.clock (1 game day). */
export declare const REGROW_GAME_MIN = 1440;
/** Minimum real time (ms) between startChop and finishChop — an axe drop
 *  takes at least a moment of aiming. Mirrors finishCast's 1800 ms floor
 *  (a cast waits for a bite); a chop is quicker, so 500 ms. */
export declare const CHOP_MIN_MS = 500;
/** Energy/stamina costs — the fishing precedent (finishCast): miss −1
 *  energy, hit −2 energy and −3 stamina. */
export declare const CHOP_ENERGY_MISS = 1;
export declare const CHOP_ENERGY_HIT = 2;
export declare const CHOP_STAMINA_HIT = 3;
/** Wood item id + value (ITEMS.go: 'Gỗ tấm', 9.000đ — price NOT changed). */
export declare const WOOD_ITEM_ID = "go";
export declare const WOOD_PRICE = 9000;
/** Half-widths of the hit zones, in 0..1 units of log-track offset
 *  (|logCenter − axeCenter|). The blue mark widens with level; the gold
 *  centre mark appears at Lv 3 and widens from Lv 3 up. */
export interface ChopZone {
    blue: number;
    gold: number;
}
export declare function chopZoneHalf(lv: number): ChopZone;
/** Outcome of one axe drop. `offset` = |logCenter − axeCenter| in the
 *  same 0..1 units as chopZoneHalf. hit = inside the blue mark; perfect =
 *  Lv 3+ and inside the gold centre mark; wood = 2 on perfect, 1 on a
 *  plain hit, 0 on a miss. */
export declare function chopResult(offset: number, lv: number): {
    hit: boolean;
    perfect: boolean;
    wood: number;
};
/** Server-side wood for a finished chop, from the client-reported flags
 *  and the SERVER's own level — the client never sends a wood count.
 *  Anti-cheat: a perfect claimed below Lv 3 is demoted to a normal hit
 *  (1 wood), never 2. A miss is always 0, whatever `perfect` says. */
export declare function chopWood(hit: boolean, perfect: boolean, lv: number): number;
/** XP for a hit, on the fishing formula grantXp('fisher',
 *  5 + floor(price/12000)): the wood value is priced the same way —
 *  1 wood (9.000đ) → 5 XP, a perfect 2-wood hit (18.000đ) → 6 XP.
 *  Misses grant no XP (same as fishing). */
export declare function chopXp(wood: number): number;
