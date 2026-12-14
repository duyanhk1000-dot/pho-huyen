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
// @hanoi-virtual/shared — public barrel.
// The server and the client both import game data and game logic from here.
// Nothing in this package imports pixi.js, @colyseus/*, or the DOM:
// game rules stay plain TypeScript so they can be driven by node --test.
// ============================================================================
__exportStar(require("./constants.js"), exports);
__exportStar(require("./bubble.js"), exports);
__exportStar(require("./items.js"), exports);
__exportStar(require("./jobs.js"), exports);
__exportStar(require("./shiftGames.js"), exports);
__exportStar(require("./woodcut.js"), exports);
__exportStar(require("./mining.js"), exports);
__exportStar(require("./recipes.js"), exports);
__exportStar(require("./clothes.js"), exports);
__exportStar(require("./appearance.js"), exports);
__exportStar(require("./chibi.js"), exports);
__exportStar(require("./world.js"), exports);
__exportStar(require("./pathfind.js"), exports);
__exportStar(require("./tips.js"), exports);
__exportStar(require("./protocol.js"), exports);
__exportStar(require("./save.js"), exports);
__exportStar(require("./simulation.js"), exports);
__exportStar(require("./audio.js"), exports);
__exportStar(require("./midi.js"), exports);
__exportStar(require("./crimeConfirm.js"), exports);
__exportStar(require("./p2ptrade.js"), exports);
__exportStar(require("./friends.js"), exports);
__exportStar(require("./ratelimit.js"), exports);
__exportStar(require("./fountainFx.js"), exports);
__exportStar(require("./ambient.js"), exports);
__exportStar(require("./ambientFx.js"), exports);
//# sourceMappingURL=index.js.map