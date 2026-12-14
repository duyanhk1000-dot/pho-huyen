"use strict";
// ============================================================================
// @hanoi-virtual/shared — ratelimit.ts (P8).
//
// Pure, engine-free rate-limit primitives the SERVER uses to harden the
// multiplayer boundary. The Sim already enforces per-game rules (min-time
// checks, crimeOk cooldowns, ledger idempotency); these buckets enforce
// per-CLIENT behaviour — how fast a client may send messages at all.
//
// Two primitives:
//   RateLimiter   — token bucket: a burst allowance refilling at a steady
//                   rate. Used for the 'action' and 'query' message kinds.
//   ActionCooldowns — per-action minimum gap (real ms) between two accepted
//                   executions of the same action name, e.g. 'fight' (the
//                   HTML's fight minigame takes ~8s, so a tampered client
//                   must not be able to spam fight(win=true) for free money).
//
// Both take an injected clock (default Date.now) so the harness can drive
// them deterministically. They hold no game state and no player identity.
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.ActionCooldowns = exports.RateLimiter = void 0;
class RateLimiter {
    constructor(opts) {
        this.burst = opts.burst;
        this.refillPerSec = opts.refillPerSec;
        this.now = opts.now ?? Date.now;
        this.tokens = this.burst;
        this.lastMs = this.now();
    }
    /** Current token balance (after refill, before consuming). */
    available() {
        this.refill();
        return this.tokens;
    }
    /** Try to consume `n` tokens. Returns true when allowed, false when the
     *  bucket is empty (caller refuses the message, no side effect). */
    tryConsume(n = 1) {
        this.refill();
        if (this.tokens < n)
            return false;
        this.tokens -= n;
        return true;
    }
    refill() {
        const t = this.now();
        const dt = Math.max(0, t - this.lastMs) / 1000;
        if (dt > 0) {
            this.tokens = Math.min(this.burst, this.tokens + dt * this.refillPerSec);
            this.lastMs = t;
        }
    }
}
exports.RateLimiter = RateLimiter;
class ActionCooldowns {
    constructor(table, now) {
        this.last = new Map();
        this.table = table;
        this.now = now ?? Date.now;
    }
    /** Returns true when the action may run now (and records the run);
     *  false when the caller must refuse it as "too soon". */
    check(name) {
        if (!this.ready(name))
            return false;
        this.record(name);
        return true;
    }
    /** True when the action may run now (does NOT record the run). The room
     *  uses ready() before dispatch and record() after a SUCCESSFUL dispatch
     *  only — a Sim-refused attempt (e.g. fighting in a safe zone) must not
     *  start the cooldown. */
    ready(name) {
        const cd = this.table[name];
        if (cd === undefined || cd <= 0)
            return true;
        const prev = this.last.get(name);
        if (prev === undefined)
            return true;
        return this.now() - prev >= cd;
    }
    /** Record that `name` ran now (starts its cooldown). No-op for names
     *  with no configured gap. */
    record(name) {
        const cd = this.table[name];
        if (cd === undefined || cd <= 0)
            return;
        this.last.set(name, this.now());
    }
    /** Remaining wait in ms before `name` may run again (0 when ready). */
    remainingMs(name) {
        const cd = this.table[name];
        if (cd === undefined || cd <= 0)
            return 0;
        const prev = this.last.get(name);
        if (prev === undefined)
            return 0;
        return Math.max(0, prev + cd - this.now());
    }
}
exports.ActionCooldowns = ActionCooldowns;
//# sourceMappingURL=ratelimit.js.map