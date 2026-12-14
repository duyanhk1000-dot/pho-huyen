/** HTML DISHES (L405): the 8 dishes a waiter customer can order. */
export interface WaiterDish {
    id: string;
    n: string;
    e: string;
}
export declare const WAITER_DISHES: WaiterDish[];
/** HTML MG.waiter tip rule: remaining-patience fraction × (9000 VIP / 5000
 *  normal), rounded to the nearest 500. */
export declare function waiterTip(patienceFrac: number, vip: boolean): number;
/** HTML MG.waiter patience: P.patience × 0.85 when efficiency < 0.8. */
export declare function waiterPatience(patience: number, eff: number): number;
/** HTML CASH_ITEMS (L4068): supermarket items a cashier customer buys. */
export declare const CASH_ITEMS: [string, number][];
/** HTML NOTES (L436) + NOTE_COL (L437): banknotes the cashier can give.
 *  (jobs.ts already exports NOTE_COL for the same table — this alias keeps
 *  the shift module self-contained without a barrel collision.) */
export declare const CASH_NOTES: number[];
export declare const CASH_NOTE_COL: Record<number, string>;
/** HTML MG.cashier paid-note rule: notes ≥ total, restricted to ≤100k
 *  unless the shift has bigNotes (lv ≥ 4); the customer pays one of the
 *  first (bigNotes ? 3 : 2) candidates, else the next 100k multiple ≥ total.
 *  Returns the candidate list in HTML order (the client picks one at
 *  random); a single-element list means the amount is forced. */
export declare function cashierPaidCandidates(total: number, bigNotes: boolean): number[];
/** Change owed for a cashier customer: paid − total. */
export declare function cashierChange(total: number, paid: number): number;
/** HTML MG.worker quality rule: diameter 18–22 mm passes, anything else
 *  fails. */
export declare function workerIsGood(diameterMm: number): boolean;
/** HTML MG.worker item generation (pure given the random draws): a good
 *  item measures 18–22 mm; a bad one 11–17 or 23–30 mm. */
export declare function workerItemValue(good: boolean, lowDraw: number, highDraw: number): number;
