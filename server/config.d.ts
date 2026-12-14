export interface ServerConfig {
    maxClients: number;
    authMode: 'jwt' | 'supabase';
    jwtSecret: string;
    jwtSecretEphemeral: boolean;
    supabaseJwtSecret: string;
    jwtExpDays: number;
    reconnectSec: number;
    mods: string[];
    actionRatePerSec: number;
    actionBurst: number;
    queryRatePerSec: number;
    queryBurst: number;
    telemetrySec: number;
    fightCooldownMs: number;
}
export declare function loadConfig(env?: NodeJS.ProcessEnv): ServerConfig;
/** One boot-log line describing the effective config. Never prints secrets. */
export declare function describeConfig(cfg: ServerConfig): string;
