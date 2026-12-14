"use strict";
// ===========================================================================
// @hanoi-virtual/shared — audio data + pure ambient logic (Part B fix B10).
//
// Pure data and pure functions only: no DOM, no AudioContext, so the shared
// unit tests can cover them (packages/shared/test/b10.test.ts). The client
// engine (packages/client/src/audio.ts) schedules these through WebAudio.
//
// Reference (the ONLY authoritative source — do NOT re-derive numbers from
// any other copy): ~/workspace/user/files/virtual-hanoi-3034e973.html
//   - SFX cue table + synthesis: L3413
//   - AMB loops + timed horn/bird/vendor events + update gains: L4277-4336
//   - Settings toggles: L3967 (SFX.on / AMB.on)
// ===========================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.VENDOR_NOTES = exports.HORN_PAIRS = exports.AMB_MASTER_GAIN = exports.SFX_GAIN = exports.SFX_FALLBACK = exports.SFX_CUES = void 0;
exports.isSfxCue = isSfxCue;
exports.sfxNotes = sfxNotes;
exports.sfxWaveform = sfxWaveform;
exports.sfxDuration = sfxDuration;
exports.ambientTargets = ambientTargets;
exports.birdVolume = birdVolume;
exports.birdAllowed = birdAllowed;
exports.hornKind = hornKind;
exports.vendorAllowed = vendorAllowed;
const constants_js_1 = require("./constants.js");
exports.SFX_CUES = {
    win: [[523, 0.1], [659, 0.1], [784, 0.1], [1046, 0.3]],
    coin: [[880, 0.06], [1320, 0.1]],
    ok: [[660, 0.07], [880, 0.07]],
    bad: [[220, 0.14], [160, 0.14]],
    click: [[520, 0.03]],
    quest: [[523, 0.08], [659, 0.08], [784, 0.14]],
    alarm: [[700, 0.12], [500, 0.12], [700, 0.12]],
};
exports.SFX_FALLBACK = [[400, 0.05]];
/** HTML L3413: `g.gain.setValueAtTime(.05, t)` — the one SFX gain. */
exports.SFX_GAIN = 0.05;
function isSfxCue(cue) {
    return Object.prototype.hasOwnProperty.call(exports.SFX_CUES, cue);
}
/** Note steps for a cue (unknown cues get the HTML `|| [[400, .05]]`). */
function sfxNotes(cue) {
    return isSfxCue(cue) ? exports.SFX_CUES[cue] : exports.SFX_FALLBACK;
}
/** HTML L3413: `o.type = k==='bad' ? 'sawtooth' : 'square'`. */
function sfxWaveform(cue) {
    return cue === 'bad' ? 'sawtooth' : 'square';
}
/** Total scheduled length of a cue: note durations + the HTML `o.stop(tt+.03)`. */
function sfxDuration(cue) {
    return sfxNotes(cue).reduce((sum, [, d]) => sum + d, 0) + 0.03;
}
// ── Ambient street sound (HTML AMB L4277-4336) ─────────────────────────────
/** HTML L4321: `AMB.master.gain.setTargetAtTime(AMB.on ? .9 : 0, now, .25)`. */
exports.AMB_MASTER_GAIN = 0.9;
function ambientTargets(i) {
    const out = i.room ? 0.5 : 1;
    return {
        // rain: `.06 * (room ? .45 : 1)` when raining, else 0. Cut from the
        // HTML's .17 (user order 2026-12-05: rain was too loud, dense and
        // hissy — the 4200 Hz bandpass sat in the fatiguing 2-5 kHz band;
        // the filter moved down to 1800 Hz in the client at the same time).
        rain: i.weather === 'rain' ? 0.06 * (i.room ? 0.45 : 1) : 0,
        // hum: `((6–22h ? .05 : .025) + (rush ? .03 : 0)) * (room ? .5 : 1)`.
        hum: (((i.hour >= 6 && i.hour < 22) ? 0.05 : 0.025) + (i.rush ? 0.03 : 0)) * out,
        // crowd: fair open + outside + `clamp((24-dPlaza)/16, 0, 1) * .1`.
        crowd: i.eventOpen && !i.room ? (0, constants_js_1.clamp)((24 - i.dPlaza) / 16, 0, 1) * 0.1 : 0,
        // crickets: night + dry + outside → .012.
        crickets: i.night && i.weather !== 'rain' && !i.room ? 0.012 : 0,
    };
}
/** Bird loudness by distance to the park (HTML L4332: `clamp(1-(dPark-8)/24, 0, 1)`). */
function birdVolume(dPark) {
    return (0, constants_js_1.clamp)(1 - (dPark - 8) / 24, 0, 1);
}
/** Bird gate (HTML L4332): morning 5–9.5h, dry, close enough to the park. */
function birdAllowed(hour, rain, vol) {
    return hour >= 5 && hour < 9.5 && !rain && vol > 0.06;
}
/** Horn decision (HTML L4334): rush hour always honks loud; otherwise a
 *  12% daytime chance honks soft. `roll` is the caller's Math.random(). */
function hornKind(rush, night, hour, roll) {
    if (rush)
        return 'loud';
    if (!night && hour > 6 && hour < 22 && roll < 0.12)
        return 'soft';
    return null;
}
/** Vendor-call gate (HTML L4336): night 19.5–23.5h, dry. */
function vendorAllowed(hour, rain) {
    return hour >= 19.5 && hour < 23.5 && !rain;
}
/** Horn note pairs (HTML L4303): `[392,494], [440,554], [349,440], [700,0]`
 *  — a 0 second voice is the single-tone (triangle) horn. */
exports.HORN_PAIRS = [[392, 494], [440, 554], [349, 440], [700, 0]];
/** Vendor-call melody (HTML L4319): "Ai… bánh mì nóng giòn…" */
exports.VENDOR_NOTES = [
    [330, 0.5], [392, 0.35], [440, 0.35], [392, 0.3], [330, 0.3], [294, 0.55], [330, 0.7],
];
//# sourceMappingURL=audio.js.map