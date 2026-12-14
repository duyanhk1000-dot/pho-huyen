"use strict";
// ===========================================================================
// @hanoi-virtual/server — P7 file-backed save store.
//
// One JSON file per account under <server>/data/saves/<key>.json, written
// with the same temp -> backup -> swap discipline as the shared
// atomicSaveLocal (write tmp -> verify the write stuck -> rename live to
// .bak -> rename tmp to live; fs.rename is atomic on one filesystem, so a
// crash can never leave a half-written live file). Loads validate through
// the shared validator and fall back to the .bak copy when live is missing
// or corrupt.
//
// All operations are SYNCHRONOUS on purpose: saves are ~8 KB, a sync
// read/write costs well under a millisecond, and the room calls the store
// from onJoin (once per join) and from the 20s autosave — never on the hot
// movement path. A real database (P8) replaces this; the discipline
// (atomic write + backup fallback + validation) is what must survive.
//
// Account key (P8): the account id from the auth token ('acc_' + 16 hex
// chars, see auth.ts). Two players can no longer share one store file by
// picking the same name — the key follows the account, not the display
// name. Anonymous guests (no token) get a fresh account id at join; a
// returning player presents the token the server issued at their last
// join, and the same account id (and save) comes back. The legacy
// name-derived key (accountKey) stays exported for the smoke tests and for
// a future migration tool; the room no longer uses it.
// The directory can be overridden with VH_SAVE_DIR (smoke tests use a
// scratch dir so they never touch a real player's save).
// ===========================================================================
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.SaveStore = void 0;
exports.accountKey = accountKey;
const fs = __importStar(require("node:fs"));
const path = __importStar(require("node:path"));
const shared_1 = require("@hanoi-virtual/shared");
const supabaseSaves_js_1 = require("./supabaseSaves.js");
/** Filesystem-unsafe characters (Windows + POSIX) -> '_'. */
const UNSAFE = /[<>:"/\\|?*\x00-\x1F]/g;
/** Derive the store key from a player name (dev-only, see header). */
function accountKey(name) {
    const clean = (name || '').trim().replace(UNSAFE, '_').replace(/\s+/g, '_').slice(0, 48);
    return clean || 'player';
}
class SaveStore {
    constructor(dir) {
        if (dir) {
            this.dir = dir;
        }
        else if (process.env.VH_SAVE_DIR) {
            this.dir = process.env.VH_SAVE_DIR;
        }
        else {
            // Server is CommonJS (tsconfig.base module: CommonJS), so __dirname
            // is available: dist/saveStore.js -> ../data/saves ==
            // packages/server/data/saves.
            this.dir = path.join(__dirname, '..', 'data', 'saves');
        }
    }
    livePath(key) {
        return path.join(this.dir, `${key}.json`);
    }
    bakPath(key) {
        return path.join(this.dir, `${key}.json.bak`);
    }
    tmpPath(key) {
        return path.join(this.dir, `${key}.json.tmp`);
    }
    /**
     * Write a save atomically. Returns false (leaving the old live file
     * untouched) when the write fails or the temp write did not stick.
     */
    save(key, json) {
        try {
            fs.mkdirSync(this.dir, { recursive: true });
            const tmp = this.tmpPath(key);
            fs.writeFileSync(tmp, json, 'utf8');
            if (fs.readFileSync(tmp, 'utf8') !== json)
                return false;
            const live = this.livePath(key);
            if (fs.existsSync(live))
                fs.renameSync(live, this.bakPath(key));
            fs.renameSync(tmp, live);
            (0, supabaseSaves_js_1.mirrorSave)(key, json); // Supabase mirror (no-op when unconfigured)
            return true;
        }
        catch (e) {
            console.error(`[saves] write failed for ${key}:`, e);
            try {
                fs.rmSync(this.tmpPath(key), { force: true });
            }
            catch {
                // Best effort only.
            }
            return false;
        }
    }
    /**
     * Load a save: live first, backup when live is missing or corrupt.
     * Returns which copy was used, or null when neither is usable.
     */
    load(key) {
        for (const from of ['live', 'backup']) {
            const p = from === 'live' ? this.livePath(key) : this.bakPath(key);
            try {
                if (!fs.existsSync(p))
                    continue;
                const json = fs.readFileSync(p, 'utf8');
                if ((0, shared_1.validateSaveText)(json).ok)
                    return { json, from };
            }
            catch {
                // Unreadable file — try the next copy.
            }
        }
        return null;
    }
    /** Delete live + backup + temp for an account (best effort). */
    clear(key) {
        (0, supabaseSaves_js_1.mirrorClear)(key);
        for (const p of [this.livePath(key), this.bakPath(key), this.tmpPath(key)]) {
            try {
                fs.rmSync(p, { force: true });
            }
            catch {
                // Best effort only.
            }
        }
    }
    /**
     * Temple (2026-12-06): the shared merit board (công đức) — top
     * donors across ALL saves. Reads every live save file, takes the
     * player's display name + merit (serialize() writes the PlayerState
     * flat, so both are top-level fields), keeps merit > 0 only, sorts
     * desc, returns the top `limit`. A corrupt / unparsable file is
     * skipped, never fatal. Synchronous like the rest of the store; the
     * room caches the result (~60s) so a query never re-reads the dir.
     */
    meritBoard(limit = 10) {
        const out = [];
        try {
            if (!fs.existsSync(this.dir))
                return out;
            const files = fs.readdirSync(this.dir).filter((f) => f.endsWith('.json'));
            for (const f of files) {
                try {
                    const parsed = JSON.parse(fs.readFileSync(path.join(this.dir, f), 'utf8'));
                    const merit = typeof parsed.merit === 'number' && Number.isFinite(parsed.merit) ? parsed.merit : 0;
                    if (merit <= 0)
                        continue;
                    const name = typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : f.slice(0, -'.json'.length);
                    out.push({ name, merit });
                }
                catch {
                    // Corrupt save — skipped (load() still falls back to .bak).
                    continue;
                }
            }
        }
        catch {
            return out;
        }
        out.sort((a, b) => b.merit - a.merit);
        return out.slice(0, Math.max(0, limit));
    }
    /**
     * P8: boot-time scan of the store — run once at server start (restart
     * recovery). Validates every live save file, reports how many are valid
     * and how many are corrupt (a corrupt live file is NOT deleted: load()
     * still falls back to its .bak at join time). Returns the counts plus the
     * corrupt keys (for the boot log, not for any client).
     */
    verifyAll() {
        const out = { total: 0, valid: 0, corrupt: [], backupAvailable: 0 };
        let files = [];
        try {
            if (!fs.existsSync(this.dir))
                return out;
            files = fs.readdirSync(this.dir).filter((f) => f.endsWith('.json'));
        }
        catch {
            return out;
        }
        for (const f of files) {
            const key = f.slice(0, -'.json'.length);
            out.total++;
            try {
                const json = fs.readFileSync(path.join(this.dir, f), 'utf8');
                if ((0, shared_1.validateSaveText)(json).ok) {
                    out.valid++;
                }
                else {
                    out.corrupt.push(key);
                    if (fs.existsSync(this.bakPath(key)))
                        out.backupAvailable++;
                }
            }
            catch {
                out.corrupt.push(key);
            }
        }
        return out;
    }
}
exports.SaveStore = SaveStore;
//# sourceMappingURL=saveStore.js.map