export type CrimeAction = 'pickpocket' | 'fight' | 'stealPet' | 'stealVehicle' | 'sellStolen';
/** One Vietnamese warning per crime: names the act AND its consequence. */
export declare const CRIME_WARNINGS: Record<CrimeAction, string>;
export type ConfirmFn = (message: string) => boolean;
/**
 * Ask once before a crime action. Returns true only if the player
 * confirmed. The caller must send NOTHING when this returns false — and
 * for the progress-bar crimes (pickpocket / stealPet) must not start the
 * bar either.
 */
export declare function confirmCrime(action: CrimeAction, confirmFn: ConfirmFn): boolean;
