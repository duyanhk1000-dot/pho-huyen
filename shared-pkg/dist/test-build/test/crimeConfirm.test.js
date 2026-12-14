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
// Crime confirmation (user order 2026-12-05 "Thêm 1 lần cảnh báo, hỏi xác
// nhận lại với các hành độ vi phạm đề phòng lỡ bấm sai"): one warning +
// confirmation before a crime action, so an accidental tap cannot commit
// it. Tests: the helper (stubbed confirm) + a wiring regression check
// that each client crime call site guards its send with confirmCrime
// BEFORE the send happens (the guard is the only thing standing between
// an accidental tap and a server crime action).
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const fs = __importStar(require("node:fs"));
const crimeConfirm_js_1 = require("../src/crimeConfirm.js");
const ACTIONS = ['pickpocket', 'fight', 'stealPet', 'stealVehicle', 'sellStolen'];
// Each message must name its act AND a consequence — a bare "are you
// sure?" would not tell the player what they are risking.
const MUST_CONTAIN = {
    pickpocket: ['Móc túi', 'truy nã'],
    fight: ['Đánh nhau', 'truy nã'],
    stealPet: ['Trộm thú cưng', 'truy nã'],
    stealVehicle: ['Trộm xe máy', 'truy nã'],
    sellStolen: ['Cậu Ba', 'truy bắt'],
};
(0, node_test_1.test)('crimeConfirm: every action has a distinct warning naming the act + consequence', () => {
    const seen = new Set();
    for (const a of ACTIONS) {
        const msg = crimeConfirm_js_1.CRIME_WARNINGS[a];
        strict_1.default.ok(typeof msg === 'string' && msg.length > 40, a + ': warning must be a real sentence, got: ' + String(msg));
        for (const needle of MUST_CONTAIN[a]) {
            strict_1.default.ok(msg.includes(needle), a + ': warning must mention "' + needle + '": ' + msg);
        }
        strict_1.default.ok(!seen.has(msg), a + ': warning must be distinct from the other actions');
        seen.add(msg);
    }
});
(0, node_test_1.test)('crimeConfirm: confirm returns true and passes that action\'s exact message', () => {
    for (const a of ACTIONS) {
        const seen = [];
        const ok = (0, crimeConfirm_js_1.confirmCrime)(a, (m) => { seen.push(m); return true; });
        strict_1.default.equal(ok, true, a + ': stub-true must confirm');
        strict_1.default.deepEqual(seen, [crimeConfirm_js_1.CRIME_WARNINGS[a]], a + ': the stub must receive exactly that action\'s warning');
    }
});
(0, node_test_1.test)('crimeConfirm: cancel returns false (caller must send nothing)', () => {
    for (const a of ACTIONS) {
        const seen = [];
        const ok = (0, crimeConfirm_js_1.confirmCrime)(a, (m) => { seen.push(m); return false; });
        strict_1.default.equal(ok, false, a + ': stub-false must cancel');
        strict_1.default.equal(seen.length, 1, a + ': the warning must still be shown once on cancel');
    }
});
// ── Wiring regression ─────────────────────────────────────────────────────
// The helper is useless if a call site sends first. Each crime send in
// the client must be preceded (in the same function) by its confirmCrime
// guard. Coarse but real: removing a guard fails this test.
// (Same absolute-path style as p2.test.ts's HTML_PATH.)
const REPO = '/home/hatch/workspace/hanoi-virtual-fs';
const PANELS = fs.readFileSync(REPO + '/packages/client/src/panels.ts', 'utf8');
const INDEX = fs.readFileSync(REPO + '/packages/client/src/index.ts', 'utf8');
function assertGuarded(src, fnMarker, confirmCall, sendCall, label) {
    const start = src.indexOf(fnMarker);
    strict_1.default.ok(start >= 0, label + ': function not found: ' + fnMarker);
    const body = src.slice(start, start + 4000);
    const c = body.indexOf(confirmCall);
    const s = body.indexOf(sendCall);
    strict_1.default.ok(c >= 0, label + ': confirm guard missing: ' + confirmCall);
    strict_1.default.ok(s >= 0, label + ': send call missing: ' + sendCall);
    strict_1.default.ok(c < s, label + ': the confirm guard must come BEFORE the send');
}
(0, node_test_1.test)('crimeConfirm wiring: pickpocket + stealPet guard before the progress bar sends', () => {
    // The guard must sit at the top of openPickpocket/openStealPet — before
    // the panel opens and the 1.3 s / 1.6 s bar starts — so a cancel starts
    // no bar and sends nothing.
    assertGuarded(PANELS, 'openPickpocket(victim: string)', "confirmCrime('pickpocket'", "this.send('pickpocket'", 'pickpocket');
    assertGuarded(PANELS, 'openStealPet(name: string)', "confirmCrime('stealPet'", "this.send('stealPet'", 'stealPet');
});
(0, node_test_1.test)('crimeConfirm wiring: fight, stealVehicle, sellStolen guard before their sends', () => {
    assertGuarded(INDEX, 'onFight: (b) => {', "confirmCrime('fight'", "sendAction('fight'", 'fight');
    // stealVehicle has two outcome sends (success/fail) downstream of the
    // lockpick minigame — the single guard is in openLockpickFor, before
    // the minigame opens, so a cancel never starts an attempt.
    assertGuarded(INDEX, 'function openLockpickFor(mopedId: string)', "confirmCrime('stealVehicle'", 'panels?.openLockpick(mopedId)', 'stealVehicle');
    assertGuarded(PANELS, 'private buildBlack(body: HTMLElement)', "confirmCrime('sellStolen'", "this.send('sellStolen'", 'sellStolen');
});
