export type SfxCue = 'win' | 'coin' | 'ok' | 'bad' | 'click' | 'quest' | 'alarm';
export declare const SFX_CUES: Record<SfxCue, [number, number][]>;
export declare const SFX_FALLBACK: [number, number][];
/** HTML L3413: `g.gain.setValueAtTime(.05, t)` — the one SFX gain. */
export declare const SFX_GAIN = 0.05;
export declare function isSfxCue(cue: string): cue is SfxCue;
/** Note steps for a cue (unknown cues get the HTML `|| [[400, .05]]`). */
export declare function sfxNotes(cue: string): [number, number][];
/** HTML L3413: `o.type = k==='bad' ? 'sawtooth' : 'square'`. */
export declare function sfxWaveform(cue: string): 'square' | 'sawtooth';
/** Total scheduled length of a cue: note durations + the HTML `o.stop(tt+.03)`. */
export declare function sfxDuration(cue: string): number;
/** HTML L4321: `AMB.master.gain.setTargetAtTime(AMB.on ? .9 : 0, now, .25)`. */
export declare const AMB_MASTER_GAIN = 0.9;
/** Inputs to one AMB.update(dt) tick — everything the HTML reads from the
 *  game state (SRV.S(), SRV.hour(), SRV.rush(), SRV.isNight(),
 *  SRV.eventOpen(), WORLD.name, WORLD.player, zoneOf('Z32'/'Z12')). */
export interface AmbientInput {
    /** Game hour as a float (HTML SRV.hour(), e.g. 7.5). */
    hour: number;
    weather: 'sun' | 'cloud' | 'rain';
    rush: boolean;
    night: boolean;
    eventOpen: boolean;
    /** HTML `WORLD.name === 'room'` — the room muffles everything. */
    room: boolean;
    /** Tiles from the player to the park centre (Z32 ox+8, oy+6). */
    dPark: number;
    /** Tiles from the player to the plaza centre (Z12 ox+8, oy+6). */
    dPlaza: number;
}
/** Target gains for the four loops (HTML L4326-4329). */
export interface AmbientTargets {
    rain: number;
    hum: number;
    crowd: number;
    crickets: number;
}
export declare function ambientTargets(i: AmbientInput): AmbientTargets;
/** Bird loudness by distance to the park (HTML L4332: `clamp(1-(dPark-8)/24, 0, 1)`). */
export declare function birdVolume(dPark: number): number;
/** Bird gate (HTML L4332): morning 5–9.5h, dry, close enough to the park. */
export declare function birdAllowed(hour: number, rain: boolean, vol: number): boolean;
/** Horn decision (HTML L4334): rush hour always honks loud; otherwise a
 *  12% daytime chance honks soft. `roll` is the caller's Math.random(). */
export declare function hornKind(rush: boolean, night: boolean, hour: number, roll: number): 'loud' | 'soft' | null;
/** Vendor-call gate (HTML L4336): night 19.5–23.5h, dry. */
export declare function vendorAllowed(hour: number, rain: boolean): boolean;
/** Horn note pairs (HTML L4303): `[392,494], [440,554], [349,440], [700,0]`
 *  — a 0 second voice is the single-tone (triangle) horn. */
export declare const HORN_PAIRS: [number, number][];
/** Vendor-call melody (HTML L4319): "Ai… bánh mì nóng giòn…" */
export declare const VENDOR_NOTES: [number, number][];
