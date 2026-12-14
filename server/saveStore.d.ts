/** Derive the store key from a player name (dev-only, see header). */
export declare function accountKey(name: string): string;
export declare class SaveStore {
    readonly dir: string;
    constructor(dir?: string);
    private livePath;
    private bakPath;
    private tmpPath;
    /**
     * Write a save atomically. Returns false (leaving the old live file
     * untouched) when the write fails or the temp write did not stick.
     */
    save(key: string, json: string): boolean;
    /**
     * Load a save: live first, backup when live is missing or corrupt.
     * Returns which copy was used, or null when neither is usable.
     */
    load(key: string): {
        json: string;
        from: 'live' | 'backup';
    } | null;
    /** Delete live + backup + temp for an account (best effort). */
    clear(key: string): void;
    /**
     * Temple (2026-12-06): the shared merit board (công đức) — top
     * donors across ALL saves. Reads every live save file, takes the
     * player's display name + merit (serialize() writes the PlayerState
     * flat, so both are top-level fields), keeps merit > 0 only, sorts
     * desc, returns the top `limit`. A corrupt / unparsable file is
     * skipped, never fatal. Synchronous like the rest of the store; the
     * room caches the result (~60s) so a query never re-reads the dir.
     */
    meritBoard(limit?: number): {
        name: string;
        merit: number;
    }[];
    /**
     * P8: boot-time scan of the store — run once at server start (restart
     * recovery). Validates every live save file, reports how many are valid
     * and how many are corrupt (a corrupt live file is NOT deleted: load()
     * still falls back to its .bak at join time). Returns the counts plus the
     * corrupt keys (for the boot log, not for any client).
     */
    verifyAll(): {
        total: number;
        valid: number;
        corrupt: string[];
        backupAvailable: number;
    };
}
