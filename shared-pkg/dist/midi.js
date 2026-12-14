"use strict";
// ============================================================================
// @hanoi-virtual/shared — minimal Standard MIDI File (SMF) parser.
// Dependency-free, pure (no DOM, no fetch, no Node APIs): it takes the raw
// bytes and returns the notes. The client BGM uses it to play the real
// bgm-dong-que.mid (user order 2026-12-05 11:53: "Có dùng đc bản midi vào
// game ko? ... đưa vào game cho nhẹ") instead of the embedded MUSIC_EVENTS
// list in packages/client/src/audio.ts; the embedded list stays as the
// fallback if the fetch or the parse fails, so the game is never silent.
//
// Parses: MThd (format 0/1/2, ticks-per-quarter division), MTrk, VLQ delta
// times, Note On/Off (a Note On with velocity 0 is a Note Off), Program
// Change, meta events (tempo 0x51, end-of-track 0x2F, everything else
// skipped by length), running status, the other channel messages
// (0xA0 aftertouch / 0xB0 control / 0xD0 channel pressure / 0xE0 pitch
// bend) and SysEx (0xF0/0xF7). SMPTE time division is rejected — the game
// only ever ships TPQ files. Throws Error on malformed input; the caller
// catches and falls back.
// ============================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.midiNoteToFreq = midiNoteToFreq;
exports.parseMidi = parseMidi;
/** MIDI note number → frequency in Hz (69 = A4 = 440 Hz). */
function midiNoteToFreq(note) {
    return 440 * Math.pow(2, (note - 69) / 12);
}
function parseMidi(data) {
    const b = data instanceof Uint8Array ? data : new Uint8Array(data);
    let pos = 0;
    const need = (n) => {
        if (pos + n > b.length)
            throw new Error('midi: truncated file');
    };
    const u8 = () => {
        need(1);
        return b[pos++];
    };
    const u16 = () => (u8() << 8) | u8();
    const u32 = () => (u16() << 16) | u16();
    const magic = (s) => {
        need(4);
        for (let i = 0; i < 4; i++) {
            if (b[pos++] !== s.charCodeAt(i))
                throw new Error(`midi: bad ${s} magic`);
        }
    };
    /** Variable-length quantity (7 bits per byte, MSB set except last). */
    const vlq = () => {
        let v = 0;
        for (;;) {
            const x = u8();
            v = (v << 7) | (x & 0x7f);
            if (!(x & 0x80))
                return v;
            if (v > 0x0fffffff)
                throw new Error('midi: VLQ too long');
        }
    };
    // ── Header ──────────────────────────────────────────────────────────────
    magic('MThd');
    const headerLen = u32();
    if (headerLen < 6)
        throw new Error('midi: header too short');
    const format = u16();
    const nTracks = u16();
    const division = u16();
    if (headerLen > 6)
        pos += headerLen - 6; // skip any header extension
    if (division & 0x8000)
        throw new Error('midi: SMPTE time division not supported');
    const tpq = division & 0x7fff;
    if (tpq === 0)
        throw new Error('midi: zero TPQ');
    if (format !== 0 && format !== 1 && format !== 2) {
        throw new Error(`midi: unsupported format ${format}`);
    }
    let tempoUsPerQuarter = 500_000; // 120 BPM until a tempo meta says otherwise
    let tempoSet = false;
    let noteOnCount = 0;
    let noteOffCount = 0;
    const notes = [];
    // ── Tracks ──────────────────────────────────────────────────────────────
    for (let tr = 0; tr < nTracks; tr++) {
        magic('MTrk');
        const trackLen = u32();
        const trackEnd = pos + trackLen;
        if (trackEnd > b.length)
            throw new Error('midi: truncated track');
        let tick = 0;
        let lastStatus = 0;
        const program = new Array(16).fill(0);
        // Open notes keyed by channel:note.
        const open = new Map();
        const closeNote = (ch, note, endTick) => {
            const key = `${ch}:${note}`;
            const o = open.get(key);
            if (!o)
                return;
            open.delete(key);
            const durTicks = Math.max(0, endTick - o.startTick);
            notes.push({
                startTick: o.startTick,
                startBeat: o.startTick / tpq,
                durTicks,
                durBeats: durTicks / tpq,
                note,
                channel: ch,
                program: o.program,
                velocity: o.velocity,
            });
        };
        for (;;) {
            if (pos >= trackEnd)
                break;
            tick += vlq();
            let status = u8();
            // Running status: a data byte (< 0x80) where the status should be
            // means the previous channel status repeats.
            let d1 = -1;
            if (status < 0x80) {
                if (lastStatus === 0)
                    throw new Error('midi: running status with no previous status');
                d1 = status;
                status = lastStatus;
            }
            else {
                lastStatus = status;
            }
            // take() returns the pre-read data byte first, then fresh bytes.
            const take = () => {
                if (d1 >= 0) {
                    const v = d1;
                    d1 = -1;
                    return v;
                }
                return u8();
            };
            if (status === 0xff) {
                // Meta event — running status is cancelled by meta events.
                lastStatus = 0;
                const kind = u8();
                const len = vlq();
                need(len);
                if (kind === 0x51 && len === 3 && !tempoSet) {
                    tempoUsPerQuarter = (b[pos] << 16) | (b[pos + 1] << 8) | b[pos + 2];
                    tempoSet = true;
                }
                pos += len;
                if (kind === 0x2f)
                    break; // end of track
            }
            else if (status === 0xf0 || status === 0xf7) {
                // SysEx — running status is cancelled here too.
                lastStatus = 0;
                const len = vlq();
                need(len);
                pos += len;
            }
            else {
                const hi = status & 0xf0;
                const ch = status & 0x0f;
                if (hi === 0x80 || hi === 0x90) {
                    const note = take();
                    const vel = take();
                    if (hi === 0x90 && vel > 0) {
                        noteOnCount++;
                        // A repeated note-on for an already-open note closes the old
                        // one first (defensive; a well-formed file never does this).
                        closeNote(ch, note, tick);
                        open.set(`${ch}:${note}`, { startTick: tick, velocity: vel, program: program[ch] });
                    }
                    else {
                        // Note Off, or Note On with velocity 0 (= Note Off).
                        noteOffCount++;
                        closeNote(ch, note, tick);
                    }
                }
                else if (hi === 0xa0 || hi === 0xb0 || hi === 0xe0) {
                    take();
                    take();
                }
                else if (hi === 0xc0) {
                    program[ch] = take();
                }
                else if (hi === 0xd0) {
                    take();
                }
                else {
                    throw new Error(`midi: unknown status 0x${status.toString(16)}`);
                }
            }
        }
        // Notes never turned off end at the track's final tick.
        for (const [key, o] of open) {
            const sep = key.indexOf(':');
            closeNote(Number(key.slice(0, sep)), Number(key.slice(sep + 1)), tick);
        }
    }
    notes.sort((a, c) => a.startTick - c.startTick || a.channel - c.channel || a.note - c.note);
    let loopBeats = 0;
    for (const n of notes)
        loopBeats = Math.max(loopBeats, n.startBeat + n.durBeats);
    return {
        format,
        tracks: nTracks,
        tpq,
        tempoUsPerQuarter,
        tempoBpm: 60_000_000 / tempoUsPerQuarter,
        loopBeats,
        noteOnCount,
        noteOffCount,
        notes,
    };
}
//# sourceMappingURL=midi.js.map