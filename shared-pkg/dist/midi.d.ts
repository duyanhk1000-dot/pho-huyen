/** One parsed note. `program` is the General MIDI program active on the
 *  channel when the note started (0-127); `velocity` is 1-127. */
export interface MidiNote {
    startTick: number;
    startBeat: number;
    durTicks: number;
    durBeats: number;
    note: number;
    channel: number;
    program: number;
    velocity: number;
}
export interface ParsedMidi {
    format: number;
    tracks: number;
    /** Ticks per quarter note. */
    tpq: number;
    /** Microseconds per quarter note, from the first tempo meta (default
     *  500000 = 120 BPM when the file has none). */
    tempoUsPerQuarter: number;
    tempoBpm: number;
    /** End of the last note, in beats — the loop length for a looping piece. */
    loopBeats: number;
    /** Raw event counts (the compose script's verify_midi counts these). */
    noteOnCount: number;
    noteOffCount: number;
    /** Notes sorted by start tick, then channel, then note number. */
    notes: MidiNote[];
}
/** MIDI note number → frequency in Hz (69 = A4 = 440 Hz). */
export declare function midiNoteToFreq(note: number): number;
export declare function parseMidi(data: ArrayBuffer | Uint8Array): ParsedMidi;
