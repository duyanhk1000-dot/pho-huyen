"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Part B fix B10 harness — audio (G-6.1).
//
// What is tested HEADLESSLY here (shared package, no browser, no server):
//   - The SFX cue table is the HTML's verbatim (L3413): all 7 cues plus the
//     [[400, .05]] fallback, the sawtooth-for-'bad' rule, total durations.
//   - The ambient state machine (HTML AMB.update L4319-4336): loop target
//     gains for rain / day / night / rush / room / fair-open / far-plaza,
//     and the bird / horn / vendor gates, horn pairs and vendor melody.
// What is NOT testable here: the WebAudio scheduling itself (oscillator /
// noise-buffer / filter wiring, the AudioContext lifecycle, the delegated
// click listener, the settings toggles) — those are covered by the live
// headless probe (~/workspace/your_files/vh-audio/probe-b10.mjs, real
// client + real server, 390x844, ?audiodebug=1 hook).
// Run: npm test (in packages/shared).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const audio_js_1 = require("../src/audio.js");
const approx = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;
(0, node_test_1.test)('B10: SFX cue table is the HTML L3413 table, verbatim', () => {
    strict_1.default.deepEqual(audio_js_1.SFX_CUES.win, [[523, 0.1], [659, 0.1], [784, 0.1], [1046, 0.3]]);
    strict_1.default.deepEqual(audio_js_1.SFX_CUES.coin, [[880, 0.06], [1320, 0.1]]);
    strict_1.default.deepEqual(audio_js_1.SFX_CUES.ok, [[660, 0.07], [880, 0.07]]);
    strict_1.default.deepEqual(audio_js_1.SFX_CUES.bad, [[220, 0.14], [160, 0.14]]);
    strict_1.default.deepEqual(audio_js_1.SFX_CUES.click, [[520, 0.03]]);
    strict_1.default.deepEqual(audio_js_1.SFX_CUES.quest, [[523, 0.08], [659, 0.08], [784, 0.14]]);
    strict_1.default.deepEqual(audio_js_1.SFX_CUES.alarm, [[700, 0.12], [500, 0.12], [700, 0.12]]);
    strict_1.default.equal(Object.keys(audio_js_1.SFX_CUES).length, 7);
    strict_1.default.equal(audio_js_1.SFX_GAIN, 0.05);
});
(0, node_test_1.test)('B10: unknown cue falls back to [[400, .05]] (HTML `|| [[400,.05]]`)', () => {
    strict_1.default.deepEqual((0, audio_js_1.sfxNotes)('nope'), [[400, 0.05]]);
    strict_1.default.deepEqual((0, audio_js_1.sfxNotes)(''), audio_js_1.SFX_FALLBACK);
    strict_1.default.equal((0, audio_js_1.isSfxCue)('coin'), true);
    strict_1.default.equal((0, audio_js_1.isSfxCue)('nope'), false);
});
(0, node_test_1.test)('B10: waveform rule — sawtooth only for bad, square otherwise', () => {
    strict_1.default.equal((0, audio_js_1.sfxWaveform)('bad'), 'sawtooth');
    for (const cue of ['win', 'coin', 'ok', 'click', 'quest', 'alarm', 'nope']) {
        strict_1.default.equal((0, audio_js_1.sfxWaveform)(cue), 'square', cue);
    }
});
(0, node_test_1.test)('B10: cue durations (note sums + the HTML .03 stop tail)', () => {
    strict_1.default.ok(approx((0, audio_js_1.sfxDuration)('win'), 0.63));
    strict_1.default.ok(approx((0, audio_js_1.sfxDuration)('coin'), 0.19));
    strict_1.default.ok(approx((0, audio_js_1.sfxDuration)('click'), 0.06));
    strict_1.default.ok(approx((0, audio_js_1.sfxDuration)('alarm'), 0.39));
    strict_1.default.ok(approx((0, audio_js_1.sfxDuration)('nope'), 0.08));
});
const base = {
    hour: 10, weather: 'sun', rush: false, night: false,
    eventOpen: false, room: false, dPark: 99, dPlaza: 99,
};
(0, node_test_1.test)('B10: ambient targets — sunny day in the city', () => {
    const t = (0, audio_js_1.ambientTargets)(base);
    strict_1.default.ok(approx(t.rain, 0));
    strict_1.default.ok(approx(t.hum, 0.05));
    strict_1.default.ok(approx(t.crowd, 0));
    strict_1.default.ok(approx(t.crickets, 0));
    strict_1.default.equal(audio_js_1.AMB_MASTER_GAIN, 0.9);
});
(0, node_test_1.test)('B10: ambient targets — rain, and rain muffled in the room', () => {
    // Rain gain cut 0.17 -> 0.06 (user order 2026-12-05: too loud/hissy).
    strict_1.default.ok(approx((0, audio_js_1.ambientTargets)({ ...base, weather: 'rain' }).rain, 0.06));
    strict_1.default.ok(approx((0, audio_js_1.ambientTargets)({ ...base, weather: 'rain', room: true }).rain, 0.06 * 0.45));
    strict_1.default.ok(approx((0, audio_js_1.ambientTargets)({ ...base, weather: 'cloud' }).rain, 0));
});
(0, node_test_1.test)('B10: ambient targets — rush hour hum, night hum, room muffling', () => {
    strict_1.default.ok(approx((0, audio_js_1.ambientTargets)({ ...base, hour: 7.5, rush: true }).hum, 0.08));
    strict_1.default.ok(approx((0, audio_js_1.ambientTargets)({ ...base, hour: 2, night: true }).hum, 0.025));
    strict_1.default.ok(approx((0, audio_js_1.ambientTargets)({ ...base, hour: 7.5, rush: true, room: true }).hum, 0.04));
    strict_1.default.ok(approx((0, audio_js_1.ambientTargets)({ ...base, hour: 2, night: true, room: true }).hum, 0.0125));
});
(0, node_test_1.test)('B10: ambient targets — crickets only on a dry night outside', () => {
    strict_1.default.ok(approx((0, audio_js_1.ambientTargets)({ ...base, hour: 2, night: true }).crickets, 0.012));
    strict_1.default.ok(approx((0, audio_js_1.ambientTargets)({ ...base, hour: 2, night: true, weather: 'rain' }).crickets, 0));
    strict_1.default.ok(approx((0, audio_js_1.ambientTargets)({ ...base, hour: 2, night: true, room: true }).crickets, 0));
    strict_1.default.ok(approx((0, audio_js_1.ambientTargets)({ ...base, hour: 10 }).crickets, 0));
});
(0, node_test_1.test)('B10: ambient targets — fair crowd scales with plaza distance, never in the room', () => {
    const near = (0, audio_js_1.ambientTargets)({ ...base, eventOpen: true, dPlaza: 8 });
    strict_1.default.ok(approx(near.crowd, 0.1));
    const mid = (0, audio_js_1.ambientTargets)({ ...base, eventOpen: true, dPlaza: 16 });
    strict_1.default.ok(approx(mid.crowd, 0.05));
    const far = (0, audio_js_1.ambientTargets)({ ...base, eventOpen: true, dPlaza: 40 });
    strict_1.default.ok(approx(far.crowd, 0));
    const room = (0, audio_js_1.ambientTargets)({ ...base, eventOpen: true, dPlaza: 8, room: true });
    strict_1.default.ok(approx(room.crowd, 0));
});
(0, node_test_1.test)('B10: bird volume by park distance (HTML clamp(1-(dPark-8)/24, 0, 1))', () => {
    strict_1.default.ok(approx((0, audio_js_1.birdVolume)(8), 1));
    strict_1.default.ok(approx((0, audio_js_1.birdVolume)(20), 0.5));
    strict_1.default.ok(approx((0, audio_js_1.birdVolume)(32), 0));
    strict_1.default.ok(approx((0, audio_js_1.birdVolume)(99), 0));
});
(0, node_test_1.test)('B10: bird gate — morning, dry, close enough', () => {
    strict_1.default.equal((0, audio_js_1.birdAllowed)(7, false, 0.5), true);
    strict_1.default.equal((0, audio_js_1.birdAllowed)(5, false, 0.5), true);
    strict_1.default.equal((0, audio_js_1.birdAllowed)(9.5, false, 0.5), false);
    strict_1.default.equal((0, audio_js_1.birdAllowed)(12, false, 0.5), false);
    strict_1.default.equal((0, audio_js_1.birdAllowed)(7, true, 0.5), false);
    strict_1.default.equal((0, audio_js_1.birdAllowed)(7, false, 0.06), false);
    strict_1.default.equal((0, audio_js_1.birdAllowed)(7, false, 0.07), true);
});
(0, node_test_1.test)('B10: horn decision — rush always loud, else a 12% daytime chance', () => {
    strict_1.default.equal((0, audio_js_1.hornKind)(true, false, 7.5, 0.99), 'loud');
    strict_1.default.equal((0, audio_js_1.hornKind)(true, true, 2, 0.99), 'loud');
    strict_1.default.equal((0, audio_js_1.hornKind)(false, false, 12, 0.05), 'soft');
    strict_1.default.equal((0, audio_js_1.hornKind)(false, false, 12, 0.12), null);
    strict_1.default.equal((0, audio_js_1.hornKind)(false, false, 12, 0.5), null);
    strict_1.default.equal((0, audio_js_1.hornKind)(false, true, 2, 0.01), null);
    strict_1.default.equal((0, audio_js_1.hornKind)(false, false, 5, 0.01), null);
    strict_1.default.equal((0, audio_js_1.hornKind)(false, false, 23, 0.01), null);
});
(0, node_test_1.test)('B10: vendor gate — night 19.5–23.5h, dry', () => {
    strict_1.default.equal((0, audio_js_1.vendorAllowed)(20, false), true);
    strict_1.default.equal((0, audio_js_1.vendorAllowed)(19.5, false), true);
    strict_1.default.equal((0, audio_js_1.vendorAllowed)(23.5, false), false);
    strict_1.default.equal((0, audio_js_1.vendorAllowed)(19, false), false);
    strict_1.default.equal((0, audio_js_1.vendorAllowed)(20, true), false);
});
(0, node_test_1.test)('B10: horn pairs + vendor melody are the HTML constants', () => {
    strict_1.default.deepEqual(audio_js_1.HORN_PAIRS, [[392, 494], [440, 554], [349, 440], [700, 0]]);
    strict_1.default.deepEqual(audio_js_1.VENDOR_NOTES, [
        [330, 0.5], [392, 0.35], [440, 0.35], [392, 0.3], [330, 0.3], [294, 0.55], [330, 0.7],
    ]);
});
