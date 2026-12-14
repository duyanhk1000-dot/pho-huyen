export interface AuthClaims {
    accountId: string;
    name: string;
    role: 'player' | 'mod';
}
export declare function newAccountId(): string;
/** Issue a token for an account. `expDays` defaults to 30. */
export declare function issueToken(secret: string, claims: AuthClaims, expDays?: number): string;
export interface VerifyOptions {
    mode?: 'jwt' | 'supabase';
    /** Supabase JWT secret — required in supabase mode. */
    supabaseSecret?: string;
}
/** Verify a token. Returns the claims, or null when the token is malformed,
 *  expired, or the signature does not match. In supabase mode the payload
 *  must also carry aud 'authenticated' (every Supabase Auth token does).
 *  Never throws. */
export declare function verifyToken(secret: string, token: string, opts?: VerifyOptions): AuthClaims | null;
