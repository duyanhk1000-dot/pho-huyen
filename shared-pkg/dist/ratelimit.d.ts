export interface RateLimiterOptions {
    /** Maximum tokens the bucket can hold (burst size). */
    burst: number;
    /** Tokens refilled per second. */
    refillPerSec: number;
    /** Clock in ms; defaults to Date.now. Injected by the harness. */
    now?: () => number;
}
export declare class RateLimiter {
    private tokens;
    private lastMs;
    private readonly burst;
    private readonly refillPerSec;
    private readonly now;
    constructor(opts: RateLimiterOptions);
    /** Current token balance (after refill, before consuming). */
    available(): number;
    /** Try to consume `n` tokens. Returns true when allowed, false when the
     *  bucket is empty (caller refuses the message, no side effect). */
    tryConsume(n?: number): boolean;
    private refill;
}
export type ActionCooldownTable = Record<string, number>;
export declare class ActionCooldowns {
    private readonly last;
    private readonly table;
    private readonly now;
    constructor(table: ActionCooldownTable, now?: () => number);
    /** Returns true when the action may run now (and records the run);
     *  false when the caller must refuse it as "too soon". */
    check(name: string): boolean;
    /** True when the action may run now (does NOT record the run). The room
     *  uses ready() before dispatch and record() after a SUCCESSFUL dispatch
     *  only — a Sim-refused attempt (e.g. fighting in a safe zone) must not
     *  start the cooldown. */
    ready(name: string): boolean;
    /** Record that `name` ran now (starts its cooldown). No-op for names
     *  with no configured gap. */
    record(name: string): void;
    /** Remaining wait in ms before `name` may run again (0 when ready). */
    remainingMs(name: string): number;
}
