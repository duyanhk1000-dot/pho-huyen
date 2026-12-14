"use strict";
// ===========================================================================
// @hanoi-virtual/server — Supabase save mirror (2026-12-14).
//
// The file SaveStore stays the synchronous source of truth at runtime.
// When SUPABASE_URL + SUPABASE_SERVICE_KEY are set, every save is also
// upserted to the pho_huyen_saves table (fire-and-forget with a small
// retry queue), and at boot all rows are downloaded back into the save
// directory BEFORE the room starts — so wiping/redeploying the host
// (Solare updates clone into an empty server) no longer destroys saves.
//
// Table (created once in the Supabase SQL editor):
//   create table if not exists public.pho_huyen_saves (
//     account_id text primary key,
//     save_json text not null,
//     updated_at timestamptz not null default now()
//   );
//   alter table public.pho_huyen_saves enable row level security;
// No RLS policies: only the service_role key (server-side env) can
// read/write. The key must never reach the client or the public repo.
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
exports.supabaseSavesEnabled = supabaseSavesEnabled;
exports.mirrorSave = mirrorSave;
exports.mirrorClear = mirrorClear;
exports.restoreSavesFromSupabase = restoreSavesFromSupabase;
const fs = __importStar(require("node:fs"));
const path = __importStar(require("node:path"));
const shared_1 = require("@hanoi-virtual/shared");
const TABLE = 'pho_huyen_saves';
function cfg() {
    const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
    const key = process.env.SUPABASE_SERVICE_KEY || '';
    if (!url || !key)
        return null;
    return { url, key };
}
function supabaseSavesEnabled() {
    return cfg() !== null;
}
async function rest(pathname, init) {
    const c = cfg();
    return fetch(`${c.url}/rest/v1/${pathname}`, {
        ...init,
        headers: {
            apikey: c.key,
            Authorization: `Bearer ${c.key}`,
            'Content-Type': 'application/json',
            ...(init.headers || {}),
        },
    });
}
// ── Write mirror with retry ──────────────────────────────────────────────
// Latest json per key wins; a failed upsert retries with backoff so a
// Supabase blip never blocks or loses the autosave path.
const pending = new Map();
let flushing = false;
function mirrorSave(key, json) {
    if (!cfg())
        return;
    pending.set(key, json);
    void flush();
}
async function flush() {
    if (flushing)
        return;
    flushing = true;
    try {
        while (pending.size > 0) {
            const [key, json] = pending.entries().next().value;
            pending.delete(key);
            let ok = false;
            for (let attempt = 0; attempt < 4 && !ok; attempt++) {
                try {
                    const res = await rest(TABLE, {
                        method: 'POST',
                        headers: { Prefer: 'resolution=merge-duplicates' },
                        body: JSON.stringify({ account_id: key, save_json: json, updated_at: new Date().toISOString() }),
                    });
                    ok = res.ok;
                    if (!ok)
                        console.error(`[supabase-saves] upsert ${key} HTTP ${res.status}`);
                }
                catch (e) {
                    console.error(`[supabase-saves] upsert ${key} failed:`, e);
                }
                if (!ok && attempt < 3)
                    await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
            }
            if (!ok && !pending.has(key))
                pending.set(key, json); // retry on next save
            if (!ok)
                break; // stop hammering a down backend; next save re-flushes
        }
    }
    finally {
        flushing = false;
    }
}
function mirrorClear(key) {
    if (!cfg())
        return;
    pending.delete(key);
    void (async () => {
        try {
            const res = await rest(`${TABLE}?account_id=eq.${encodeURIComponent(key)}`, { method: 'DELETE' });
            if (!res.ok)
                console.error(`[supabase-saves] delete ${key} HTTP ${res.status}`);
        }
        catch (e) {
            console.error(`[supabase-saves] delete ${key} failed:`, e);
        }
    })();
}
/**
 * Boot restore: download every save row into the store directory.
 * Existing local files win only when the Supabase copy is invalid;
 * otherwise Supabase is the durable copy (the host disk may be fresh).
 * Returns how many saves were restored. Never throws.
 */
async function restoreSavesFromSupabase(dir) {
    if (!cfg())
        return 0;
    try {
        const res = await rest(`${TABLE}?select=account_id,save_json`, { method: 'GET' });
        if (!res.ok) {
            console.error(`[supabase-saves] restore HTTP ${res.status}`);
            return 0;
        }
        const rows = (await res.json());
        fs.mkdirSync(dir, { recursive: true });
        let n = 0;
        for (const row of rows) {
            if (!row || typeof row.account_id !== 'string' || typeof row.save_json !== 'string')
                continue;
            if (!(0, shared_1.validateSaveText)(row.save_json).ok)
                continue;
            const key = row.account_id.replace(/[<>:"/\\|?*\x00-\x1F]/g, '_');
            fs.writeFileSync(path.join(dir, `${key}.json`), row.save_json, 'utf8');
            n++;
        }
        console.log(`[supabase-saves] restored ${n} save(s) from Supabase`);
        return n;
    }
    catch (e) {
        console.error('[supabase-saves] restore failed:', e);
        return 0;
    }
}
//# sourceMappingURL=supabaseSaves.js.map