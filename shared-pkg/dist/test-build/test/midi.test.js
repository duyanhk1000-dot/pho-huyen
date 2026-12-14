"use strict";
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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// MIDI parser test — parses the REAL bgm-dong-que.mid (the file the client
// fetches for the BGM) and asserts the header / tempo / counts the compose
// script's verify_midi checked, plus the per-program note split the game
// relies on (flute 73 → voice 0, guitar 24 → voice 1, bass 32 → voice 2).
// Also covers running status and malformed input with a hand-built buffer.
// Run: npm test (in packages/shared).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const fs = __importStar(require("node:fs"));
const path = __importStar(require("node:path"));
const midi_js_1 = require("../src/midi.js");
/** The MIDI file lives in the client assets; find it from any build layout
 *  (same walk-up pattern as fountain.test.ts). */
function readBgmMidi() {
    let dir = __dirname;
    for (let i = 0; i < 8; i++) {
        const cand = path.join(dir, 'packages', 'client', 'src', 'assets', 'bgm-dong-que.mid');
        if (fs.existsSync(cand))
            return fs.readFileSync(cand);
        const parent = path.dirname(dir);
        if (parent === dir)
            break;
        dir = parent;
    }
    throw new Error('bgm-dong-que.mid not found under any ancestor of ' + __dirname);
}
const approx = (a, b, eps = 1e-6) => Math.abs(a - b) <= eps;
// NOTE: the Zen hall MIDI (bgm-thien.mid) was REMOVED 2026-12-06 —
// the user rejected the Zen MIDI (v1 and v2) and sent his own audio
// (bgm-phat.mp3) as the hall BGM instead. The hall BGM is an MP3
// buffer source now, not a MIDI list, so no parser test applies to
// it; the two bgm-thien.mid tests were deleted with the file. The
// hall-BGM switch (MP3 in / countryside MIDI back out) is verified
// by the phone probe (probe-temple-phat.mjs), not by a unit test —
// there is no client test dir.
(0, node_test_1.test)('midi: bgm-dong-que.mid parses — header, tempo, 156 notes, 72-beat loop', () => {
    const parsed = (0, midi_js_1.parseMidi)(readBgmMidi());
    strict_1.default.equal(parsed.format, 1);
    strict_1.default.equal(parsed.tracks, 4);
    strict_1.default.equal(parsed.tpq, 480);
    strict_1.default.equal(parsed.tempoUsPerQuarter, 600_000);
    strict_1.default.equal(parsed.tempoBpm, 100);
    // Same counts the compose script verified: 156 note-ons = 156 note-offs.
    strict_1.default.equal(parsed.noteOnCount, 156);
    strict_1.default.equal(parsed.noteOffCount, 156);
    strict_1.default.equal(parsed.notes.length, 156);
    // 24 bars × 3 beats; the last note ends exactly at the loop boundary.
    strict_1.default.equal(parsed.loopBeats, 72);
    // Every note has a positive duration and a valid channel/program.
    for (const n of parsed.notes) {
        strict_1.default.ok(n.durTicks > 0, `note ${n.note} at tick ${n.startTick} has no duration`);
        strict_1.default.ok(n.startBeat >= 0 && n.startBeat < 72);
        strict_1.default.ok(n.channel >= 0 && n.channel <= 2);
        strict_1.default.ok(n.velocity >= 1 && n.velocity <= 127);
    }
});
(0, node_test_1.test)('midi: bgm-dong-que.mid per-program split (flute 60 / guitar 72 / bass 24)', () => {
    const parsed = (0, midi_js_1.parseMidi)(readBgmMidi());
    const byProgram = new Map();
    for (const n of parsed.notes)
        byProgram.set(n.program, (byProgram.get(n.program) ?? 0) + 1);
    strict_1.default.equal(byProgram.get(73), 60); // flute lead
    strict_1.default.equal(byProgram.get(24), 72); // nylon guitar arpeggio
    strict_1.default.equal(byProgram.get(32), 24); // acoustic bass
    strict_1.default.equal(byProgram.size, 3);
    // Spot-check the first bar against the embedded MUSIC_EVENTS fallback:
    // flute E4 (MIDI 64) at beat 0 for 1 beat, guitar C3 (48) at beat 0,
    // bass C2 (36) at beat 0 held for the whole 3-beat bar.
    const flute = parsed.notes.filter((n) => n.program === 73);
    const guitar = parsed.notes.filter((n) => n.program === 24);
    const bass = parsed.notes.filter((n) => n.program === 32);
    strict_1.default.equal(flute[0].note, 64);
    strict_1.default.equal(flute[0].startBeat, 0);
    strict_1.default.equal(flute[0].durBeats, 1);
    strict_1.default.equal(flute[0].velocity, 88);
    strict_1.default.ok(approx((0, midi_js_1.midiNoteToFreq)(64), 329.63, 0.01));
    strict_1.default.equal(guitar[0].note, 48);
    strict_1.default.equal(guitar[0].startBeat, 0);
    strict_1.default.equal(guitar[0].velocity, 68);
    strict_1.default.equal(bass[0].note, 36);
    strict_1.default.equal(bass[0].startBeat, 0);
    strict_1.default.equal(bass[0].durBeats, 3);
    strict_1.default.equal(bass[0].velocity, 78);
    // The last note ends exactly at the loop boundary (beat 72).
    const last = parsed.notes[parsed.notes.length - 1];
    strict_1.default.equal(last.startBeat + last.durBeats, 72);
});
(0, node_test_1.test)('midi: running status + velocity-0 note-on are handled', () => {
    // Hand-built format-0 file, TPQ 96: tempo 120 BPM, program 73 on ch 0,
    // note C4 on (vel 90) at tick 0, note E4 on (vel 80) at tick 48 using
    // RUNNING STATUS (no 0x90 byte), C4 off (velocity-0 note-on) at tick 96,
    // E4 off (0x80) at tick 144. Expected: 2 notes, C4 0→1 beat, E4 0.5→1.5.
    const vlq = (n) => {
        if (n === 0)
            return [0];
        const out = [];
        let x = n;
        while (x > 0) {
            out.unshift(x & 0x7f);
            x >>= 7;
        }
        for (let i = 0; i < out.length - 1; i++)
            out[i] |= 0x80;
        return out;
    };
    const track = [];
    const ev = (delta, bytes) => {
        track.push(...vlq(delta), ...bytes);
    };
    ev(0, [0xff, 0x51, 0x03, 0x07, 0xa1, 0x20]); // 500000 µs = 120 BPM
    ev(0, [0xc0, 73]);
    ev(0, [0x90, 60, 90]);
    ev(48, [64, 80]); // running status: note E4 on, no status byte
    ev(48, [0x90, 60, 0]); // velocity-0 note-on = note-off for C4
    ev(48, [0x80, 64, 0]);
    ev(0, [0xff, 0x2f, 0]);
    const bytes = [
        0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, 0, 96, // MThd, fmt 0, 1 track, TPQ 96
        0x4d, 0x54, 0x72, 0x6b, 0, 0, 0, track.length, // MTrk + length
        ...track,
    ];
    const parsed = (0, midi_js_1.parseMidi)(new Uint8Array(bytes));
    strict_1.default.equal(parsed.format, 0);
    strict_1.default.equal(parsed.tracks, 1);
    strict_1.default.equal(parsed.tpq, 96);
    strict_1.default.equal(parsed.tempoBpm, 120);
    strict_1.default.equal(parsed.noteOnCount, 2);
    strict_1.default.equal(parsed.noteOffCount, 2);
    strict_1.default.equal(parsed.notes.length, 2);
    const [c4, e4] = parsed.notes;
    strict_1.default.equal(c4.note, 60);
    strict_1.default.equal(c4.startBeat, 0);
    strict_1.default.equal(c4.durBeats, 1);
    strict_1.default.equal(c4.program, 73);
    strict_1.default.equal(e4.note, 64);
    strict_1.default.equal(e4.startBeat, 0.5);
    strict_1.default.equal(e4.durBeats, 1);
    strict_1.default.equal(parsed.loopBeats, 1.5);
});
(0, node_test_1.test)('midi: malformed input throws (bad magic, truncated, SMPTE division)', () => {
    // Too short for even the header magic.
    strict_1.default.throws(() => (0, midi_js_1.parseMidi)(new Uint8Array([1, 2, 3])), /truncated/);
    strict_1.default.throws(() => (0, midi_js_1.parseMidi)(new Uint8Array(0)), /truncated/);
    // Wrong header magic.
    strict_1.default.throws(() => (0, midi_js_1.parseMidi)(new Uint8Array([0x4d, 0x54, 0x68, 0x63, 0, 0, 0, 6])), /bad MThd magic/);
    // Header claims 1 track but the chunk magic is wrong.
    const noTrack = new Uint8Array([
        0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, 1, 0x01, 0xe0,
        0x58, 0x58, 0x58, 0x58,
    ]);
    strict_1.default.throws(() => (0, midi_js_1.parseMidi)(noTrack), /bad MTrk magic/);
    // SMPTE time division (MSB set) is rejected.
    const smpte = new Uint8Array([
        0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, 0, 0xe7, 0x28,
    ]);
    strict_1.default.throws(() => (0, midi_js_1.parseMidi)(smpte), /SMPTE/);
});
