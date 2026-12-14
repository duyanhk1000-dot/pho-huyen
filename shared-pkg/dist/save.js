"use strict";
// ===========================================================================
// @hanoi-virtual/shared — P7 save helpers (pure, no engine/DOM/@colyseus/*).
//
// The save FORMAT is the HTML ver-9 JSON (SRV.serialize, L1918-1924): the
// whole PlayerState, ledger trimmed to the last 250 entries (folded into
// base), idemQ trimmed to 400, savedAt stamped, pos = live position, CFG
// deliberately NOT written (cfg-fix 2026-11-30 — a poisoned save must not
// be able to raise startCash or zero the tax rate). The Sim owns
// serialize/deserialize/migrate (P1); this module owns everything around
// the bytes: save-code export/import (HTML PERSIST.code/fromCode, L3963),
// save validation for the import path, and the atomic local-storage
// discipline (temp key -> backup key -> swap).
//
// Storage discipline (HTML gap, fixed here): the HTML writes ONE
// localStorage key, so a crash mid-write (or a quota error) loses the only
// copy. The FS writes temp -> verify the write stuck -> backup the previous
// live -> swap live, and loads live, falling back to backup when live is
// missing or corrupt. The server-side file store
// (packages/server/src/saveStore.ts) uses the same discipline with files
// (tmp -> bak -> live renames).
// ===========================================================================
Object.defineProperty(exports, "__esModule", { value: true });
exports.SAVE_TEMP_KEY = exports.SAVE_BACKUP_KEY = exports.SAVE_KEY = void 0;
exports.encodeSaveCode = encodeSaveCode;
exports.decodeSaveCode = decodeSaveCode;
exports.validateSaveText = validateSaveText;
exports.atomicSaveLocal = atomicSaveLocal;
exports.loadLocalSave = loadLocalSave;
exports.summarizeSave = summarizeSave;
const constants_js_1 = require("./constants.js");
// HTML PERSIST.key (L3959) — the FS client uses the SAME key so a save
// written by either build is readable by the other, and so an HTML player
// who opens the FS client finds their local save under the key they know.
exports.SAVE_KEY = 'vh_save_v2';
exports.SAVE_BACKUP_KEY = 'vh_save_v2.bak';
exports.SAVE_TEMP_KEY = 'vh_save_v2.tmp';
// ── Save code (HTML PERSIST.code/fromCode, L3963) ──────────────────────────
// base64 of the UTF-8 JSON, exactly the HTML encoding so codes are
// interchangeable between the HTML game and the FS build. btoa/atob exist
// in browsers and in Node 16+; escape/unescape are the HTML's own
// UTF-8<->binary-string bridge (deprecated but present in every lib).
/** Encode raw save JSON into a copy-paste save code. */
function encodeSaveCode(json) {
    return btoa(unescape(encodeURIComponent(json)));
}
/** Decode a save code back to raw save JSON. Throws on bad base64. */
function decodeSaveCode(code) {
    return decodeURIComponent(escape(atob(code.trim())));
}
function validateSaveText(text) {
    if (typeof text !== 'string' || !text.trim()) {
        return { ok: false, reason: 'Dữ liệu lưu trống.' };
    }
    let parsed;
    try {
        parsed = JSON.parse(text);
    }
    catch {
        return { ok: false, reason: 'Dữ liệu lưu không phải JSON hợp lệ.' };
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { ok: false, reason: 'Dữ liệu lưu không đúng dạng.' };
    }
    const s = parsed;
    if (typeof s.name !== 'string' || !s.name.trim()) {
        return { ok: false, reason: 'Dữ liệu lưu thiếu tên nhân vật.' };
    }
    if (typeof s.ver !== 'number' || !Number.isInteger(s.ver)) {
        return { ok: false, reason: 'Dữ liệu lưu thiếu số phiên bản.' };
    }
    if (s.ver < 1) {
        return { ok: false, reason: 'Phiên bản dữ liệu lưu không hợp lệ.' };
    }
    if (s.ver > constants_js_1.SAVE_VERSION) {
        return {
            ok: false,
            reason: `Dữ liệu lưu là phiên bản ${s.ver}, mới hơn bản game này (ver ${constants_js_1.SAVE_VERSION}).`,
        };
    }
    return { ok: true, data: s };
}
// ── Atomic local save / load with backup fallback ───────────────────────────
function safeGet(storage, key) {
    try {
        return storage.getItem(key);
    }
    catch {
        return null;
    }
}
/**
 * Write a save atomically: temp -> verify the write stuck -> backup the
 * previous live -> swap live -> drop temp. Returns false (leaving the old
 * live untouched) when storage is unavailable, full, or the write did not
 * stick — never a half-written live key.
 */
function atomicSaveLocal(storage, json) {
    try {
        storage.setItem(exports.SAVE_TEMP_KEY, json);
        if (storage.getItem(exports.SAVE_TEMP_KEY) !== json)
            return false;
        const live = storage.getItem(exports.SAVE_KEY);
        if (live !== null)
            storage.setItem(exports.SAVE_BACKUP_KEY, live);
        storage.setItem(exports.SAVE_KEY, json);
        storage.removeItem(exports.SAVE_TEMP_KEY);
        return true;
    }
    catch {
        return false;
    }
}
/**
 * Load a save: live first, backup when live is missing or corrupt
 * (validateSaveText decides). Returns which copy was used, or null when
 * neither is usable. A leftover temp key is ignored, never trusted.
 */
function loadLocalSave(storage) {
    const live = safeGet(storage, exports.SAVE_KEY);
    if (live !== null && validateSaveText(live).ok)
        return { json: live, from: 'live' };
    const bak = safeGet(storage, exports.SAVE_BACKUP_KEY);
    if (bak !== null && validateSaveText(bak).ok)
        return { json: bak, from: 'backup' };
    return null;
}
/** Day from clock — the same formula as Sim.day() (floor(clock/1440)+1). */
function summarizeSave(data) {
    const clock = typeof data.clock === 'number' ? data.clock : 7 * 60;
    return {
        name: typeof data.name === 'string' ? data.name : 'Người chơi',
        day: Math.floor(clock / 1440) + 1,
        cash: typeof data.cash === 'number' ? Math.floor(data.cash) : 0,
        bank: typeof data.bank === 'number' ? Math.floor(data.bank) : 0,
        savedAt: typeof data.savedAt === 'number' ? data.savedAt : 0,
        ver: typeof data.ver === 'number' ? data.ver : 0,
    };
}
//# sourceMappingURL=save.js.map