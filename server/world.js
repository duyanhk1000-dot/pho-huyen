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
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
// ============================================================================
// @hanoi-virtual/server - World data re-export.
// The single source of truth lives in @hanoi-virtual/shared/src/world.ts
// (ported verbatim from virtual-hanoi-3034e973.html, verified by a mechanical
// diff). This module exists only so older import paths (`./world.js`) keep
// working. The old scaffold copy of this file is deleted: it duplicated the
// data (and drifted — e.g. its SHOP_DEFS wrongly added buyback 0.5 to every
// food shop) and imported 'typescript' at runtime.
// ============================================================================
__exportStar(require("@hanoi-virtual/shared"), exports);
//# sourceMappingURL=world.js.map