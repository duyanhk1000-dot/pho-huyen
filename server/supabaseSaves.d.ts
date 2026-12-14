export declare function supabaseSavesEnabled(): boolean;
export declare function mirrorSave(key: string, json: string): void;
export declare function mirrorClear(key: string): void;
/**
 * Boot restore: download every save row into the store directory.
 * Existing local files win only when the Supabase copy is invalid;
 * otherwise Supabase is the durable copy (the host disk may be fresh).
 * Returns how many saves were restored. Never throws.
 */
export declare function restoreSavesFromSupabase(dir: string): Promise<number>;
