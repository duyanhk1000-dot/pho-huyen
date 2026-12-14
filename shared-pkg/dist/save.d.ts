export declare const SAVE_KEY = "vh_save_v2";
export declare const SAVE_BACKUP_KEY = "vh_save_v2.bak";
export declare const SAVE_TEMP_KEY = "vh_save_v2.tmp";
/** Minimal Storage shape (localStorage satisfies it; tests use a Map). */
export interface SaveStorage {
    getItem(k: string): string | null;
    setItem(k: string, v: string): void;
    removeItem(k: string): void;
}
/** Encode raw save JSON into a copy-paste save code. */
export declare function encodeSaveCode(json: string): string;
/** Decode a save code back to raw save JSON. Throws on bad base64. */
export declare function decodeSaveCode(code: string): string;
export type SaveValidation = {
    ok: true;
    data: Record<string, unknown>;
} | {
    ok: false;
    reason: string;
};
export declare function validateSaveText(text: string): SaveValidation;
/**
 * Write a save atomically: temp -> verify the write stuck -> backup the
 * previous live -> swap live -> drop temp. Returns false (leaving the old
 * live untouched) when storage is unavailable, full, or the write did not
 * stick — never a half-written live key.
 */
export declare function atomicSaveLocal(storage: SaveStorage, json: string): boolean;
/**
 * Load a save: live first, backup when live is missing or corrupt
 * (validateSaveText decides). Returns which copy was used, or null when
 * neither is usable. A leftover temp key is ignored, never trusted.
 */
export declare function loadLocalSave(storage: SaveStorage): {
    json: string;
    from: 'live' | 'backup';
} | null;
export interface SaveSummary {
    name: string;
    day: number;
    cash: number;
    bank: number;
    savedAt: number;
    ver: number;
}
/** Day from clock — the same formula as Sim.day() (floor(clock/1440)+1). */
export declare function summarizeSave(data: Record<string, unknown>): SaveSummary;
