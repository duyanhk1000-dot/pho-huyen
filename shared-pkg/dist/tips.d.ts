/** Where a tip may surface: chat/gossip, NPC dialog, or both. */
export type TipChannel = 'chat' | 'dialog' | 'both';
/** When a tip is relevant. One key per trigger — evaluated against TipCtx. */
export type TipTrigger = 'always' | 'rushOrRain' | 'floodedOrRain' | 'preWeekend' | 'fairDays' | 'newPlayer' | 'lowStats';
export interface TipDef {
    id: string;
    text: string;
    system: string;
    bots: string[];
    when: TipTrigger;
    channel: TipChannel;
}
export interface TipCtx {
    hour: number;
    rush: boolean;
    rain: boolean;
    flooded: boolean;
    dow: number;
    day: number;
    lowStats: boolean;
}
export declare function tipTriggerMatches(trigger: TipTrigger, ctx: TipCtx): boolean;
export declare const TIPS: TipDef[];
/** Tips a bot may say in chat: its own (or '*') tips, channel chat/both,
 * context matches, and the per-tip 1-game-day cooldown (last spoken day)
 * has expired. `tipLast` is runtime-only (botId is NOT part of the key —
 * the Sim keeps one map per player, keyed by tip id). */
export declare function tipsForBot(botId: string, ctx: TipCtx, tipLast: Record<string, number>): TipDef[];
/** Pick ONE tip for a chatTick line, or null. The ~25% chance is
 * DETERMINISTIC (strHash of bot+tip+day) — it draws no RNG, so the seeded
 * world stream (bots/vendors/police/peds) stays bit-identical. First
 * catalog-order tip whose gate passes wins; at most one tip per chatTick. */
export declare function pickTipForBot(botId: string, ctx: TipCtx, tipLast: Record<string, number>): TipDef | null;
/** The bot-card tip (rel ≥ 30 perk): deterministic by bot id + day, from
 * the bot's own chat tips — opening the card is the player asking, so no
 * context check and no cooldown. Null when the bot has no chat tips. */
export declare function tipForBotCard(botId: string, day: number): string | null;
