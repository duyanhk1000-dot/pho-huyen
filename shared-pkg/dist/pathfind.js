"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.nearestWalkable = nearestWalkable;
exports.segmentWalkable = segmentWalkable;
exports.findWalkPath = findWalkPath;
// @hanoi-virtual/shared — tile pathfinding shared by NPC movement and
// the client's tap-to-move route. BFS over tile centres with the SAME
// standability rule movement uses (canStandApprox, r=0.26, city:
// LAYOUT buildings + water + fountains + mine cave/furnace), then
// greedy line-of-sight shortcutting into straight standable legs.
const world_js_1 = require("./world.js");
const R = 0.26;
function walkableAt(x, y, avoidSpawn = false) {
    if (!(0, world_js_1.canStandApprox)(x, y, R, 'city'))
        return false;
    if (avoidSpawn && Math.hypot(x - world_js_1.SPAWN_CENTRE.x, y - world_js_1.SPAWN_CENTRE.y) < world_js_1.SPAWN_KEEP_CLEAR)
        return false;
    return true;
}
// Tile-centre standability never changes at runtime; compute once so
// BFS neighbour checks are array lookups (70+ NPCs repath in the sim).
const tileGrids = new Map();
function grid(avoidSpawn = false) {
    const cached = tileGrids.get(avoidSpawn);
    if (cached)
        return cached;
    const g = new Uint8Array(world_js_1.MW * world_js_1.MH);
    for (let y = 0; y < world_js_1.MH; y++) {
        for (let x = 0; x < world_js_1.MW; x++) {
            g[y * world_js_1.MW + x] = walkableAt(x + 0.5, y + 0.5, avoidSpawn) ? 1 : 0;
        }
    }
    tileGrids.set(avoidSpawn, g);
    return g;
}
/** Nearest walkable tile centre to (x, y), searching rings out to `maxR`. */
function nearestWalkable(x, y, maxR = 6, avoidSpawn = false) {
    const g = grid(avoidSpawn);
    const tx = Math.floor(x), ty = Math.floor(y);
    for (let r = 0; r <= maxR; r++) {
        let best = null;
        let bestD = Infinity;
        for (let dy = -r; dy <= r; dy++) {
            for (let dx = -r; dx <= r; dx++) {
                if (Math.max(Math.abs(dx), Math.abs(dy)) !== r)
                    continue;
                const nx = tx + dx, ny = ty + dy;
                if (nx < 0 || ny < 0 || nx >= world_js_1.MW || ny >= world_js_1.MH)
                    continue;
                if (!g[ny * world_js_1.MW + nx])
                    continue;
                const d = Math.hypot(nx + 0.5 - x, ny + 0.5 - y);
                if (d < bestD) {
                    bestD = d;
                    best = { x: nx + 0.5, y: ny + 0.5 };
                }
            }
        }
        if (best)
            return best;
    }
    return null;
}
/** True when the straight segment a→b stays standable (sampled ~0.25 tiles). */
function segmentWalkable(a, b, avoidSpawn = false) {
    if (avoidSpawn) {
        // Exact segment-to-spawn-centre distance: sampled checks alone
        // could clip the keep-clear circle between samples.
        const dx = b.x - a.x, dy = b.y - a.y;
        const len2 = dx * dx + dy * dy;
        let t = len2 === 0 ? 0 : ((world_js_1.SPAWN_CENTRE.x - a.x) * dx + (world_js_1.SPAWN_CENTRE.y - a.y) * dy) / len2;
        t = Math.max(0, Math.min(1, t));
        if (Math.hypot(a.x + dx * t - world_js_1.SPAWN_CENTRE.x, a.y + dy * t - world_js_1.SPAWN_CENTRE.y) < world_js_1.SPAWN_KEEP_CLEAR)
            return false;
    }
    const d = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.max(1, Math.ceil(d / 0.25));
    for (let i = 0; i <= n; i++) {
        const t = i / n;
        if (!walkableAt(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, avoidSpawn))
            return false;
    }
    return true;
}
/**
 * Walkable legs from `from` to `to`, or null when no route exists.
 * The last leg ends at `to` when standable, otherwise at the nearest
 * walkable tile (e.g. a POI door target inside a footprint, or the
 * lake centre). A `from` inside a solid (legacy spawn/save) starts
 * from its nearest walkable tile — the caller walks out to leg one.
 */
function findWalkPath(from, to, opts = {}) {
    const avoid = !!opts.avoidSpawnKeepClear;
    const start = nearestWalkable(from.x, from.y, 6, avoid);
    const goal = nearestWalkable(to.x, to.y, 6, avoid);
    if (!start || !goal)
        return null;
    if (walkableAt(from.x, from.y, avoid) && walkableAt(to.x, to.y, avoid) && segmentWalkable(from, to, avoid)) {
        return [{ ...to }];
    }
    const g = grid(avoid);
    const W = world_js_1.MW, H = world_js_1.MH;
    const idx = (x, y) => y * W + x;
    const prev = new Int32Array(W * H).fill(-1);
    const seen = new Uint8Array(W * H);
    const sx = Math.floor(start.x), sy = Math.floor(start.y);
    const gx = Math.floor(goal.x), gy = Math.floor(goal.y);
    const q = [idx(sx, sy)];
    seen[idx(sx, sy)] = 1;
    let head = 0;
    const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (head < q.length) {
        const cur = q[head++];
        if (cur === idx(gx, gy))
            break;
        const cx = cur % W, cy = Math.floor(cur / W);
        for (const [dx, dy] of DIRS) {
            const nx = cx + dx, ny = cy + dy;
            if (nx < 0 || ny < 0 || nx >= W || ny >= H)
                continue;
            const ni = idx(nx, ny);
            if (seen[ni] || !g[ni])
                continue;
            seen[ni] = 1;
            prev[ni] = cur;
            q.push(ni);
        }
    }
    if (!seen[idx(gx, gy)])
        return null;
    const pts = [];
    let cur = idx(gx, gy);
    while (cur !== -1) {
        pts.push({ x: (cur % W) + 0.5, y: Math.floor(cur / W) + 0.5 });
        cur = prev[cur];
    }
    pts.reverse();
    if (walkableAt(to.x, to.y, avoid))
        pts.push({ ...to });
    // Greedy line-of-sight shortcutting. From a solid start the first
    // leg is the nearest walkable tile centre (walk-out), never a
    // shortcut across the solid.
    const legs = [];
    let anchor = { ...from };
    let i = 0;
    if (!walkableAt(from.x, from.y, avoid)) {
        legs.push({ ...pts[0] });
        anchor = { ...pts[0] };
        i = 1;
    }
    while (i < pts.length) {
        let j = i;
        while (j + 1 < pts.length && segmentWalkable(anchor, pts[j + 1], avoid))
            j++;
        legs.push({ ...pts[j] });
        anchor = { ...pts[j] };
        i = j + 1;
    }
    return legs;
}
//# sourceMappingURL=pathfind.js.map