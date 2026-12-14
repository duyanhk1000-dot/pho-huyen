/** HTML bubble() font size, in the FS renderer's logical pixels. The HTML
 *  uses fs = round(11.5*dpr) and draws the bubble at fs*.95; the FS label
 *  font is 10px, so the bubble text is 10px too (same visual weight as
 *  the name label it sits above). */
export declare const BUBBLE_FS = 10;
/** HTML bubble() word-wrap width (L3320): a word starts a new line when
 *  (cur + ' ' + w).length exceeds 22. */
export declare const BUBBLE_WRAP_LEN = 22;
/** HTML bubble() line height factor (lh = fs*1.25, L3322). */
export declare const BUBBLE_LINE_H: number;
/** HTML bubble() bottom padding factor (hh = lines*lh + fs*.7, L3322). */
export declare const BUBBLE_PAD: number;
/** HTML bubble() tail size: half-width fs*.3, height fs*.5 (L3324). */
export declare const BUBBLE_TAIL_HALF: number;
export declare const BUBBLE_TAIL_H: number;
/** HTML bubble() colours: cream box #f3f1e8, dark ink #1b1626. */
export declare const BUBBLE_BG = 15987176;
export declare const BUBBLE_INK = 1775142;
/** Gap between the bottom of the bubble (tail tip excluded) and the name
 *  label: the HTML draws the bubble at labelY - 8*dpr (L3354); the FS
 *  label sits at sy-34, so the bubble bottom is sy-42. */
export declare const BUBBLE_ABOVE_LABEL = 8;
/** HTML CHAT.send (L3679) and drawOverlay (L3370): the player's own chat
 *  bubble lasts 4 seconds. Bot ambient lines last 5 (chatTick L3690). */
export declare const PLAYER_BUBBLE_SECS = 4;
export declare const BOT_BUBBLE_SECS = 5;
/** HTML bubble() word-wrap, verbatim (L3320-3321): words accumulate while
 *  (cur + ' ' + w).length <= 22, else the line breaks before w. */
export declare function wrapSpeechLines(txt: string, maxLen?: number): string[];
/** HTML bubble() box height for a wrapped line list (L3322). */
export declare function bubbleBoxHeight(lines: string[]): number;
/** HTML: friend name green #9ed36a (L3353). */
export declare const LABEL_FRIEND = 10408810;
/** HTML: vendor name #ffe9a0 (L3356). */
export declare const LABEL_VENDOR = 16771488;
/** Part B fix B3 (G-5.1): HTML staff name #ffe9a0 (L3368-3369) — the
 *  same yellow as vendors (shop attendants are the shop's voice). */
export declare const LABEL_STAFF = 16771488;
/** HTML: police "🚓 Công an" blue #8fc7ee (L3360). */
export declare const LABEL_POLICE = 9422830;
/** HTML: own player name gold #ffd34d (L3362-3364); the FS keeps the MP1
 *  tap-selected remote yellow #ffe066, which is the same family. */
export declare const LABEL_SELF = 16765773;
export declare const LABEL_SELECTED = 16769126;
/** User decision (2026-12-03): EVERY remote player's name label is the
 *  same green #9ed36a (the HTML friend green, L3353) — one shared colour
 *  so players stand out from NPCs/bots at a glance. NOT one colour per
 *  player: no name/account hashing, no per-player hues. */
export declare const LABEL_PLAYER = 10408810;
/** HTML: default entity name white (L3353 else-branch). */
export declare const LABEL_DEFAULT = 16777215;
/** Entity kinds the label-colour rule knows about (subset of WorldEnt
 *  kinds — only the kinds whose label colour is fixed by the HTML). */
export type LabelKind = 'bot' | 'npc' | 'vendor' | 'police' | 'pet' | 'thief' | 'staff' | 'ped' | 'player' | 'traffic';
/**
 * HTML name-label fill for one entity (drawOverlay L3352-3364). Priority
 * matches the branches: tap-selected remote (MP1, the tap feedback)
 * wins, then the per-kind HTML colours, then friend green, then white.
 * `friend` is true for a bot / remote player on the caller's friend list
 * (HTML S_.social.friends, L3353).
 */
export declare function labelFillFor(kind: LabelKind, opts?: {
    friend?: boolean;
    selected?: boolean;
}): number;
