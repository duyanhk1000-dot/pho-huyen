"use strict";
// ============================================================================
// @hanoi-virtual/server — config.ts (P8).
//
// All P8 multiplayer-hardening knobs read from environment variables, with
// the defaults the conversion plan's §8 left open. The user has NOT decided
// the §8 items (auth provider, hosting, maxClients, dashboard timing,
// offline single-player, git remote) — each is configurable here, and the
// fix log records the default chosen and why. Nothing in this module is
// hosting-specific: the same server runs unchanged on the Note 9 phone
// (Termux + Node) or on Railway.
//
//   VH_MAX_CLIENTS        max players per room. Default 50 — the user's
//                         locked NewLife decision for CityRoom maxClients.
//   VH_AUTH_MODE          'jwt' (default) | 'supabase'. Self-issued JWT is
//                         the default: his Kỳ Biến online system already
//                         uses self-issued JWT in localStorage; Supabase
//                         Auth stays a supported alternative (its JWT
//                         secret verifies the same tokens).
//   VH_JWT_SECRET         HMAC secret for self-issued tokens. If unset, a
//                         random secret is generated per boot and tokens
//                         do NOT survive a server restart (jwtSecretEphemeral
//                         = true) — set it for stable logins across restarts.
//   VH_SUPABASE_JWT_SECRET  Supabase project's JWT secret (Dashboard →
//                         Settings → API). Used only in supabase mode.
//   VH_JWT_EXP_DAYS       token lifetime. Default 30.
//   VH_RECONNECT_SEC      reconnect window after an unexpected drop.
//                         Default 30 (plan §14.4-style).
//   VH_MODS               comma-separated account ids with moderator rights
//                         (modReport/modUgc + telemetry query). A token
//                         with role 'mod' also grants it.
//   VH_ACTION_RATE        action messages per second, sustained.
//                         Default 10 (burst 20).
//   VH_ACTION_BURST       action burst allowance. Default 20.
//   VH_QUERY_RATE         query messages per second, sustained. Default 5.
//   VH_QUERY_BURST        query burst allowance. Default 20.
//   VH_TELEMETRY_SEC      seconds between economy-telemetry log lines.
//                         Default 60. 0 disables the periodic log.
//   VH_FIGHT_CD_MS        minimum gap between two accepted 'fight' actions
//                         per client. Default 8000 — the HTML's fight
//                         minigame takes ~8s, so this mirrors the single-
//                         player pacing; without it a tampered client could
//                         spam fight(win=true) for free money.
// ============================================================================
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
exports.loadConfig = loadConfig;
exports.describeConfig = describeConfig;
const crypto = __importStar(require("node:crypto"));
function envInt(env, key, fallback, min, max) {
    const raw = env[key];
    if (raw === undefined || raw === '')
        return fallback;
    const n = Number(raw);
    if (!Number.isFinite(n)) {
        console.warn(`[config] ${key}="${raw}" is not a number — using default ${fallback}.`);
        return fallback;
    }
    return Math.min(max, Math.max(min, Math.floor(n)));
}
function loadConfig(env = process.env) {
    const authMode = env.VH_AUTH_MODE === 'supabase' ? 'supabase' : 'jwt';
    if (env.VH_AUTH_MODE !== undefined && env.VH_AUTH_MODE !== 'jwt' && env.VH_AUTH_MODE !== 'supabase') {
        console.warn(`[config] VH_AUTH_MODE="${env.VH_AUTH_MODE}" is unknown — using 'jwt'.`);
    }
    let jwtSecret = env.VH_JWT_SECRET || '';
    let jwtSecretEphemeral = false;
    if (!jwtSecret) {
        jwtSecret = crypto.randomBytes(32).toString('hex');
        jwtSecretEphemeral = true;
        console.warn('[config] VH_JWT_SECRET is not set — generated an ephemeral secret; tokens will NOT survive a server restart. Set VH_JWT_SECRET for stable logins.');
    }
    const supabaseJwtSecret = env.VH_SUPABASE_JWT_SECRET || '';
    if (authMode === 'supabase' && !supabaseJwtSecret) {
        console.warn('[config] VH_AUTH_MODE=supabase but VH_SUPABASE_JWT_SECRET is not set — token logins will be rejected; anonymous guests still join as fresh accounts.');
    }
    const mods = (env.VH_MODS || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    return {
        maxClients: envInt(env, 'VH_MAX_CLIENTS', 50, 1, 1000),
        authMode,
        jwtSecret,
        jwtSecretEphemeral,
        supabaseJwtSecret,
        jwtExpDays: envInt(env, 'VH_JWT_EXP_DAYS', 30, 1, 365),
        reconnectSec: envInt(env, 'VH_RECONNECT_SEC', 30, 5, 300),
        mods,
        actionRatePerSec: envInt(env, 'VH_ACTION_RATE', 10, 1, 100),
        actionBurst: envInt(env, 'VH_ACTION_BURST', 20, 1, 200),
        queryRatePerSec: envInt(env, 'VH_QUERY_RATE', 5, 1, 100),
        queryBurst: envInt(env, 'VH_QUERY_BURST', 20, 1, 200),
        telemetrySec: envInt(env, 'VH_TELEMETRY_SEC', 60, 0, 3600),
        fightCooldownMs: envInt(env, 'VH_FIGHT_CD_MS', 8000, 0, 60000),
    };
}
/** One boot-log line describing the effective config. Never prints secrets. */
function describeConfig(cfg) {
    return [
        `maxClients=${cfg.maxClients}`,
        `auth=${cfg.authMode}${cfg.jwtSecretEphemeral ? ' (ephemeral secret — tokens do not survive restarts)' : ''}`,
        `jwtExp=${cfg.jwtExpDays}d`,
        `reconnect=${cfg.reconnectSec}s`,
        `mods=${cfg.mods.length}`,
        `actionRate=${cfg.actionRatePerSec}/s burst=${cfg.actionBurst}`,
        `queryRate=${cfg.queryRatePerSec}/s burst=${cfg.queryBurst}`,
        `telemetry=${cfg.telemetrySec > 0 ? cfg.telemetrySec + 's' : 'off'}`,
        `fightCd=${cfg.fightCooldownMs}ms`,
    ].join(' ');
}
//# sourceMappingURL=config.js.map