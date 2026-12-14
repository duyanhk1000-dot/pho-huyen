"use strict";
// ===========================================================================
// Part B fix B2 (G-2.1/G-2.2/G-2.3) — speech bubbles + entity label colours.
// Pure helpers shared by the sim snapshot (which entities carry a bubble)
// and the client renderer (which draws it), so both sides agree on the
// numbers and the rules stay unit-testable in node --test.
//
// HTML reference: virtual-hanoi-3034e973.html, bubble() L3319-3326 and
// drawOverlay L3352-3372. The bubble is display-only: say text and
// sayT timing come from the sim, never invented by the client.
// ===========================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.LABEL_DEFAULT = exports.LABEL_PLAYER = exports.LABEL_SELECTED = exports.LABEL_SELF = exports.LABEL_POLICE = exports.LABEL_STAFF = exports.LABEL_VENDOR = exports.LABEL_FRIEND = exports.BOT_BUBBLE_SECS = exports.PLAYER_BUBBLE_SECS = exports.BUBBLE_ABOVE_LABEL = exports.BUBBLE_INK = exports.BUBBLE_BG = exports.BUBBLE_TAIL_H = exports.BUBBLE_TAIL_HALF = exports.BUBBLE_PAD = exports.BUBBLE_LINE_H = exports.BUBBLE_WRAP_LEN = exports.BUBBLE_FS = void 0;
exports.wrapSpeechLines = wrapSpeechLines;
exports.bubbleBoxHeight = bubbleBoxHeight;
exports.labelFillFor = labelFillFor;
/** HTML bubble() font size, in the FS renderer's logical pixels. The HTML
 *  uses fs = round(11.5*dpr) and draws the bubble at fs*.95; the FS label
 *  font is 10px, so the bubble text is 10px too (same visual weight as
 *  the name label it sits above). */
exports.BUBBLE_FS = 10;
/** HTML bubble() word-wrap width (L3320): a word starts a new line when
 *  (cur + ' ' + w).length exceeds 22. */
exports.BUBBLE_WRAP_LEN = 22;
/** HTML bubble() line height factor (lh = fs*1.25, L3322). */
exports.BUBBLE_LINE_H = exports.BUBBLE_FS * 1.25;
/** HTML bubble() bottom padding factor (hh = lines*lh + fs*.7, L3322). */
exports.BUBBLE_PAD = exports.BUBBLE_FS * 0.7;
/** HTML bubble() tail size: half-width fs*.3, height fs*.5 (L3324). */
exports.BUBBLE_TAIL_HALF = exports.BUBBLE_FS * 0.3;
exports.BUBBLE_TAIL_H = exports.BUBBLE_FS * 0.5;
/** HTML bubble() colours: cream box #f3f1e8, dark ink #1b1626. */
exports.BUBBLE_BG = 0xf3f1e8;
exports.BUBBLE_INK = 0x1b1626;
/** Gap between the bottom of the bubble (tail tip excluded) and the name
 *  label: the HTML draws the bubble at labelY - 8*dpr (L3354); the FS
 *  label sits at sy-34, so the bubble bottom is sy-42. */
exports.BUBBLE_ABOVE_LABEL = 8;
/** HTML CHAT.send (L3679) and drawOverlay (L3370): the player's own chat
 *  bubble lasts 4 seconds. Bot ambient lines last 5 (chatTick L3690). */
exports.PLAYER_BUBBLE_SECS = 4;
exports.BOT_BUBBLE_SECS = 5;
/** HTML bubble() word-wrap, verbatim (L3320-3321): words accumulate while
 *  (cur + ' ' + w).length <= 22, else the line breaks before w. */
function wrapSpeechLines(txt, maxLen = exports.BUBBLE_WRAP_LEN) {
    const words = txt.split(' ');
    const lines = [];
    let cur = '';
    words.forEach((w) => {
        if ((cur + ' ' + w).length > maxLen) {
            lines.push(cur);
            cur = w;
        }
        else
            cur = cur ? cur + ' ' + w : w;
    });
    if (cur)
        lines.push(cur);
    return lines;
}
/** HTML bubble() box height for a wrapped line list (L3322). */
function bubbleBoxHeight(lines) {
    return lines.length * exports.BUBBLE_LINE_H + exports.BUBBLE_PAD;
}
// ── Label colours (drawOverlay L3353/L3356/L3360/L3362) ────────────────────
/** HTML: friend name green #9ed36a (L3353). */
exports.LABEL_FRIEND = 0x9ed36a;
/** HTML: vendor name #ffe9a0 (L3356). */
exports.LABEL_VENDOR = 0xffe9a0;
/** Part B fix B3 (G-5.1): HTML staff name #ffe9a0 (L3368-3369) — the
 *  same yellow as vendors (shop attendants are the shop's voice). */
exports.LABEL_STAFF = 0xffe9a0;
/** HTML: police "🚓 Công an" blue #8fc7ee (L3360). */
exports.LABEL_POLICE = 0x8fc7ee;
/** HTML: own player name gold #ffd34d (L3362-3364); the FS keeps the MP1
 *  tap-selected remote yellow #ffe066, which is the same family. */
exports.LABEL_SELF = 0xffd34d;
exports.LABEL_SELECTED = 0xffe066;
/** User decision (2026-12-03): EVERY remote player's name label is the
 *  same green #9ed36a (the HTML friend green, L3353) — one shared colour
 *  so players stand out from NPCs/bots at a glance. NOT one colour per
 *  player: no name/account hashing, no per-player hues. */
exports.LABEL_PLAYER = 0x9ed36a;
/** HTML: default entity name white (L3353 else-branch). */
exports.LABEL_DEFAULT = 0xffffff;
/**
 * HTML name-label fill for one entity (drawOverlay L3352-3364). Priority
 * matches the branches: tap-selected remote (MP1, the tap feedback)
 * wins, then the per-kind HTML colours, then friend green, then white.
 * `friend` is true for a bot / remote player on the caller's friend list
 * (HTML S_.social.friends, L3353).
 */
function labelFillFor(kind, opts = {}) {
    if (opts.selected)
        return exports.LABEL_SELECTED;
    // User decision (2026-12-03): every remote player shares the one green
    // LABEL_PLAYER — friends and strangers alike, so players are always
    // recognisable as players (distinct from white NPC/bot names).
    if (kind === 'player')
        return exports.LABEL_PLAYER;
    if (kind === 'police')
        return exports.LABEL_POLICE;
    if (kind === 'vendor')
        return exports.LABEL_VENDOR;
    // Part B fix B3 (G-5.1): staff names are #ffe9a0 (HTML L3368-3369).
    if (kind === 'staff')
        return exports.LABEL_STAFF;
    if (opts.friend)
        return exports.LABEL_FRIEND;
    return exports.LABEL_DEFAULT;
}
//# sourceMappingURL=bubble.js.map