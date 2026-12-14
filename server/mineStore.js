"use strict";
// ============================================================================
// @hanoi-virtual/server — Mining shared stock store (2026-12-13).
//
// ONE MineStock for the whole server (the shared mine cap: max 120 ore,
// +5 ore per real minute — see shared/mining.ts), persisted to
// packages/server/data/mine.json so a restart does not refill a drained
// mine for free. The room injects `mineStore.stock` into every Sim on
// join (Sim.attachMineStock) with onChange → a debounced write (at most
// one write per 2 s; hauls can come ~1/s per miner, the file is tiny
// but there is no reason to hammer the disk). flush() writes immediately
// — the room calls it on dispose.
//
// Load is tolerant: a missing/corrupt file means a full stock
// (MineStock.deserialize), never a crash. Writes use the saveStore
// discipline (tmp file → rename, atomic on one filesystem). The data
// dir follows saveStore.ts: dist/../data, or beside VH_SAVE_DIR when
// that override is set (smoke tests stay isolated from real data).
// ============================================================================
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.mineStore = exports.MineStore = void 0;
const fs = __importStar(require("node:fs"));
const path = __importStar(require("node:path"));
const shared_1 = require("@hanoi-virtual/shared");
const WRITE_DEBOUNCE_MS = 2000;
class MineStore {
    constructor(dataDir) {
        this.timer = null;
        this.lastWrite = 0;
        const dir = dataDir
            || (process.env.VH_SAVE_DIR
                ? path.dirname(process.env.VH_SAVE_DIR)
                : path.join(__dirname, '..', 'data'));
        this.file = path.join(dir, 'mine.json');
        this.stock = this.load();
    }
    load() {
        try {
            if (fs.existsSync(this.file)) {
                return shared_1.MineStock.deserialize(JSON.parse(fs.readFileSync(this.file, 'utf8')));
            }
        }
        catch (e) {
            console.error('[mine] load failed, starting with a full stock:', e);
        }
        return shared_1.MineStock.deserialize(null);
    }
    /** A haul took ore — persist soon (debounced to one write / 2 s). */
    onChange() {
        if (this.timer)
            return;
        const delay = Math.max(0, WRITE_DEBOUNCE_MS - (Date.now() - this.lastWrite));
        this.timer = setTimeout(() => {
            this.timer = null;
            this.write();
        }, delay);
        if (typeof this.timer.unref === 'function')
            this.timer.unref();
    }
    /** Write now (room dispose / shutdown). */
    flush() {
        if (this.timer) {
            clearTimeout(this.timer);
            this.timer = null;
        }
        this.write();
    }
    write() {
        try {
            fs.mkdirSync(path.dirname(this.file), { recursive: true });
            const json = JSON.stringify(this.stock.serialize());
            const tmp = this.file + '.tmp';
            fs.writeFileSync(tmp, json, 'utf8');
            fs.renameSync(tmp, this.file);
            this.lastWrite = Date.now();
        }
        catch (e) {
            console.error('[mine] write failed:', e);
            try {
                fs.rmSync(this.file + '.tmp', { force: true });
            }
            catch {
                // Best effort only.
            }
        }
    }
}
exports.MineStore = MineStore;
/** The server-wide singleton — loaded once at boot, shared by every
 *  room/Sim in the process. */
exports.mineStore = new MineStore();
//# sourceMappingURL=mineStore.js.map