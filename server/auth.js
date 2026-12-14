"use strict";
// ============================================================================
// @hanoi-virtual/server — auth.ts (P8).
//
// Self-issued JWT (HS256, Node crypto only — no dependency) for returning
// players, plus Supabase Auth verification as the supported alternative.
//
// Why self-issued JWT is the default (plan §8, undecided by the user):
// his Kỳ Biến online system already uses self-issued JWT in localStorage;
// Supabase Auth stays available by flipping VH_AUTH_MODE=supabase and
// setting VH_SUPABASE_JWT_SECRET — the same token shape is verified
// against the Supabase project's JWT secret (tokens carry aud
// 'authenticated', which supabase mode requires).
//
// Token claims: { sub: accountId, name, role: 'player'|'mod', iat, exp }.
// The accountId is the SaveStore key ('acc_' + 16 hex chars); the name is
// the display name the player chose at first join. A token is NOT a
// password — it only proves "I am the account that was issued this token".
// Anonymous guests (no token) still join as a fresh account; the token
// only matters for returning players and for moderators.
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
exports.newAccountId = newAccountId;
exports.issueToken = issueToken;
exports.verifyToken = verifyToken;
const crypto = __importStar(require("node:crypto"));
function newAccountId() {
    return 'acc_' + crypto.randomBytes(8).toString('hex');
}
function b64url(buf) {
    return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(s) {
    return Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
}
function sign(secret, data) {
    return b64url(crypto.createHmac('sha256', secret).update(data).digest());
}
/** Issue a token for an account. `expDays` defaults to 30. */
function issueToken(secret, claims, expDays = 30) {
    const nowSec = Math.floor(Date.now() / 1000);
    const header = b64url(Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
    const payload = b64url(Buffer.from(JSON.stringify({
        sub: claims.accountId,
        name: claims.name,
        role: claims.role,
        iat: nowSec,
        exp: nowSec + Math.max(1, expDays) * 86400,
    })));
    const data = `${header}.${payload}`;
    return `${data}.${sign(secret, data)}`;
}
/** Verify a token. Returns the claims, or null when the token is malformed,
 *  expired, or the signature does not match. In supabase mode the payload
 *  must also carry aud 'authenticated' (every Supabase Auth token does).
 *  Never throws. */
function verifyToken(secret, token, opts = {}) {
    try {
        const mode = opts.mode ?? 'jwt';
        const useSecret = mode === 'supabase' ? opts.supabaseSecret || '' : secret;
        if (!useSecret || !token)
            return null;
        const parts = token.split('.');
        if (parts.length !== 3)
            return null;
        const [header, payload, sig] = parts;
        const expected = sign(useSecret, `${header}.${payload}`);
        const sigBuf = b64urlDecode(sig);
        const expBuf = b64urlDecode(expected);
        if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf))
            return null;
        const claims = JSON.parse(b64urlDecode(payload).toString('utf8'));
        if (mode === 'supabase' && claims.aud !== 'authenticated')
            return null;
        if (typeof claims.sub !== 'string' || claims.sub === '')
            return null;
        const exp = typeof claims.exp === 'number' ? claims.exp : 0;
        if (exp * 1000 <= Date.now())
            return null;
        return {
            accountId: claims.sub,
            name: typeof claims.name === 'string' && claims.name ? claims.name : 'Người chơi',
            role: claims.role === 'mod' ? 'mod' : 'player',
        };
    }
    catch {
        return null;
    }
}
//# sourceMappingURL=auth.js.map