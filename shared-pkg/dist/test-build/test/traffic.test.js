"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// ===========================================================================
// Phase 12 — moving traffic (HTML WORLD.traffic, spawnEntities user file
// L2623-2624) + parked-moped sprite half (Phase 10).
// Before the fix the sim spawned NO traffic at all: the client renderer
// had the drawing code (kind 'traffic', trafficTexture) but nothing ever
// fed it, so no car or motorbike ever appeared or drove. These tests prove
// the port: exactly 40 vehicles with the HTML spawn rule (random axis,
// lane on a zone-boundary road, dir by the boundary rule, speed 2.4–4.8,
// moto 70% / car 30%, 7-colour palette), movement + wrap in worldTick,
// all 40 in rosterSnapshot with the kind/colour/axis the client draws,
// determinism across restarts, and NO accident side effects (the HTML has
// no traffic-accident system — the "accident −30% cash" rule is NewLife's).
// Run: npm test (in packages/shared).
// ===========================================================================
const node_test_1 = require("node:test");
const strict_1 = __importDefault(require("node:assert/strict"));
const index_js_1 = require("../src/index.js");
const simulation_js_1 = require("../src/simulation.js");
const world_js_1 = require("../src/world.js");
// Temple interior (v9.3): east of the west-edge road (world x 80,81),
// inside the temple's y range — no traffic vehicle may ever be here.
// The west-edge road itself (x 80,81) is the turn road and is allowed.
const TEMPLE_INTERIOR_X = world_js_1.TEMPLE_WEST_EDGE_X + 2; // 82
const T0 = 1700000000000;
function freshSim() {
    const sim = new index_js_1.Sim({ now: () => T0 });
    sim.newState('Test');
    const S = sim.getState();
    Object.assign(S.stats, { energy: 100, hunger: 100, thirst: 100, mood: 100, health: 100, hygiene: 100, stamina: 100 });
    return sim;
}
(0, node_test_1.test)('traffic: roster holds all 40 spawned vehicles, snapshot carries only the visible tcount', () => {
    const sim = freshSim();
    strict_1.default.equal(simulation_js_1.TRAFFIC_COUNT, 40, 'TRAFFIC_COUNT must be the HTML 40');
    strict_1.default.equal(sim.trafficRoster().length, 40, 'roster must hold all 40 spawned vehicles');
    strict_1.default.deepEqual(sim.trafficRoster().map((v) => v.id), Array.from({ length: 40 }, (_, i) => 'v' + i));
    // B12 (D1): HTML WORLD.tcount starts at 16 (user file L2554) and the
    // draw loop gates on it (L3211), so the snapshot carries only the
    // first 16 at spawn — even though the fresh sim starts at 07:00
    // (rush), the ramp has not run yet.
    strict_1.default.equal(sim.trafficCount(), 16, 'tcount must start at 16');
    const snap = sim.rosterSnapshot();
    strict_1.default.equal(snap.traffic.length, 16, 'snapshot must carry only the first tcount=16 vehicles at spawn');
    strict_1.default.deepEqual(snap.traffic.map((v) => v.id), Array.from({ length: 16 }, (_, i) => 'v' + i));
    strict_1.default.ok(snap.traffic.every((v) => v.kind === 'traffic'), 'all entries must be kind traffic');
    strict_1.default.ok(snap.traffic.every((v) => v.moving), 'visible traffic is always moving');
});
(0, node_test_1.test)('traffic: HTML spawn rule — lanes on zone-boundary roads, dir by the boundary rule, speed 2.4-4.8, moto/car + palette', () => {
    const sim = freshSim();
    const roster = sim.trafficRoster();
    strict_1.default.equal(roster.length, 40);
    // Zone-boundary lanes: axis 'x' drives along x, so its lane is a y row
    // at ri(0,ZH-1)*ZS_Y + ri(0,1); axis 'y' mirrors it on x columns.
    const xLanes = new Set();
    for (let r = 0; r < world_js_1.ZH; r++)
        for (const o of [0, 1])
            xLanes.add(r * world_js_1.ZS_Y + o);
    const yLanes = new Set();
    for (let c = 0; c < world_js_1.ZW; c++)
        for (const o of [0, 1])
            yLanes.add(c * world_js_1.ZS_X + o);
    let motos = 0, cars = 0, xAxis = 0, yAxis = 0;
    for (const v of roster) {
        strict_1.default.ok(v.speed >= 2.4 && v.speed <= 4.8, `vehicle ${v.id} speed ${v.speed} must be in [2.4, 4.8]`);
        strict_1.default.ok(simulation_js_1.TRAFFIC_COLORS.includes(v.col), `vehicle ${v.id} colour ${v.col} must be in the HTML palette`);
        if (v.axis === 'x') {
            xAxis++;
            strict_1.default.ok(xLanes.has(v.lane), `vehicle ${v.id} x-axis lane ${v.lane} must be a zone-boundary row ${[...xLanes]}`);
            // v9.3: a horizontal lane crossing the temple ends at its west
            // edge (lim 79, p in [2,79)); every other lane keeps the HTML
            // limits (lim MW-2, p in [2, MW-3)).
            if ((0, world_js_1.trafficLaneCrossesTemple)('x', v.lane)) {
                strict_1.default.equal(v.lim, world_js_1.TEMPLE_WEST_EDGE_X - 1, `vehicle ${v.id} temple lane must end at the west edge (lim 79)`);
                strict_1.default.ok(v.p >= 2 && v.p < world_js_1.TEMPLE_WEST_EDGE_X - 1, `vehicle ${v.id} p ${v.p} must be in [2, 79) on a temple lane`);
            }
            else {
                strict_1.default.equal(v.lim, world_js_1.MW - 2, `vehicle ${v.id} non-temple lane must keep the HTML limit MW-2`);
                strict_1.default.ok(v.p >= 2 && v.p < world_js_1.MW - 5 + 2, `vehicle ${v.id} p ${v.p} must be in [2, MW-3)`);
            }
            strict_1.default.equal(v.dir, v.lane % world_js_1.ZS_Y === 0 ? -1 : 1, `vehicle ${v.id} dir must follow the boundary rule`);
        }
        else {
            yAxis++;
            strict_1.default.ok(yLanes.has(v.lane), `vehicle ${v.id} y-axis lane ${v.lane} must be a zone-boundary column ${[...yLanes]}`);
            strict_1.default.equal(v.lim, world_js_1.MH - 2, `vehicle ${v.id} y-axis lane must keep the HTML limit MH-2`);
            strict_1.default.ok(v.p >= 2 && v.p < world_js_1.MH - 5 + 2, `vehicle ${v.id} p ${v.p} must be in [2, MH-3)`);
            strict_1.default.equal(v.dir, v.lane % world_js_1.ZS_X === 0 ? -1 : 1, `vehicle ${v.id} dir must follow the boundary rule`);
        }
        if (v.kind === 'moto')
            motos++;
        else if (v.kind === 'car')
            cars++;
        else
            strict_1.default.fail(`vehicle ${v.id} kind must be moto/car, got ${v.kind}`);
    }
    strict_1.default.ok(xAxis > 0 && yAxis > 0, `both axes must occur, got x=${xAxis} y=${yAxis}`);
    strict_1.default.ok(motos > 0 && cars > 0, `both kinds must occur, got moto=${motos} car=${cars}`);
    // 70/30 split on 40 draws: moto count must be plausibly near 28, not
    // all-one-kind and not a coin flip — wide band so the seeded roster is
    // stable and the rule is still pinned.
    strict_1.default.ok(motos >= 15 && motos <= 38, `moto share must be near 70%, got ${motos}/40`);
});
(0, node_test_1.test)('traffic: snapshot x/y follow the HTML draw loop and carry kind/colour/axis', () => {
    const sim = freshSim();
    const roster = new Map(sim.trafficRoster().map((v) => [v.id, v]));
    const snap = sim.rosterSnapshot();
    for (const e of snap.traffic) {
        const v = roster.get(e.id);
        strict_1.default.ok(v, 'snapshot id must match a roster vehicle');
        strict_1.default.equal(e.vehKind, v.kind, `${e.id} vehKind must match the roster`);
        strict_1.default.equal(e.vehCol, v.col, `${e.id} vehCol must match the roster`);
        strict_1.default.equal(e.vehAxis, v.axis, `${e.id} vehAxis must match the roster`);
        if (v.axis === 'x') {
            strict_1.default.equal(e.x, v.p, `${e.id} x must be p on the x axis`);
            strict_1.default.equal(e.y, v.lane + 0.5, `${e.id} y must be lane+0.5 on the x axis`);
        }
        else {
            strict_1.default.equal(e.x, v.lane + 0.5, `${e.id} x must be lane+0.5 on the y axis`);
            strict_1.default.equal(e.y, v.p, `${e.id} y must be p on the y axis`);
        }
        strict_1.default.ok(e.x >= 0 && e.x < world_js_1.MW && e.y >= 0 && e.y < world_js_1.MH, `${e.id} must be inside the ${world_js_1.MW}x${world_js_1.MH} world`);
    }
});
(0, node_test_1.test)('traffic: deterministic across restarts, vehicle shape stable under ticks', () => {
    const a = freshSim();
    const b = freshSim();
    strict_1.default.deepEqual(a.trafficRoster(), b.trafficRoster(), 'two fresh Sims must spawn identical traffic rosters');
    // B12 (D1): pin kind/colour on the full 40-vehicle roster — the
    // snapshot length itself grows 16 -> 40 as tcount ramps in rush, so
    // the snapshot is the wrong place to compare shapes across ticks.
    // v9.6: kind/colour NEVER change, but axis MAY — a temple-lane
    // vehicle that reaches the temple turns onto the vertical road
    // (x→y, lane 80/81). Any other axis change is a bug.
    const before = a.trafficRoster().map((v) => [v.id, v.kind, v.col]);
    const beforeAxis = new Map(a.trafficRoster().map((v) => [v.id, { axis: v.axis, lane: v.lane }]));
    for (let i = 0; i < 120; i++)
        a.worldTick(1);
    const after = a.trafficRoster().map((v) => [v.id, v.kind, v.col]);
    strict_1.default.deepEqual(after, before, 'kind/colour must not change after 120s of world ticks');
    for (const v of a.trafficRoster()) {
        const b = beforeAxis.get(v.id);
        if (v.axis !== b.axis) {
            strict_1.default.equal(b.axis, 'x', `vehicle ${v.id} changed axis but was not horizontal at spawn`);
            strict_1.default.ok((0, world_js_1.trafficLaneCrossesTemple)('x', b.lane), `vehicle ${v.id} changed axis but its spawn lane ${b.lane} does not cross the temple`);
            strict_1.default.equal(v.axis, 'y', `vehicle ${v.id} must turn onto a vertical lane, not vanish`);
            strict_1.default.ok(v.lane === world_js_1.TEMPLE_WEST_EDGE_X || v.lane === world_js_1.TEMPLE_WEST_EDGE_X + 1, `vehicle ${v.id} must turn onto the west-edge road (x=80/81), got lane ${v.lane}`);
            strict_1.default.equal(v.lim, world_js_1.MH - 2, `vehicle ${v.id} must take the vertical lane limit after turning`);
        }
    }
    strict_1.default.equal(a.trafficRoster().length, 40, 'no vehicle may vanish after ticks');
    strict_1.default.equal(a.rosterSnapshot().traffic.length, 40, 'snapshot must carry all 40 once tcount ramps to 40 in rush');
});
(0, node_test_1.test)('traffic: worldTick moves only the first tcount at full speed outside rush, the rest stay parked', () => {
    const sim = freshSim();
    // Non-rush: 12:00, sun. tcount stays 16 (target 16).
    sim.getState().clock = 12 * 60;
    const before = new Map(sim.trafficRoster().map((v) => [v.id, { p: v.p, speed: v.speed, dir: v.dir, axis: v.axis, lane: v.lane, lim: v.lim }]));
    sim.worldTick(1);
    strict_1.default.equal(sim.trafficCount(), 16, 'tcount must stay 16 outside rush in sun');
    for (const v of sim.trafficRoster()) {
        const b = before.get(v.id);
        const lim = v.lim;
        const idx = Number(v.id.slice(1));
        if (idx < 16) {
            // One second of travel, unless the vehicle wrapped or turned this tick.
            const expected = b.p + b.dir * b.speed;
            const isTempleLane = b.axis === 'x' && (0, world_js_1.trafficLaneCrossesTemple)('x', b.lane);
            if (isTempleLane && b.dir === 1 && expected > b.lim) {
                // v9.6: eastbound temple-lane car reaches the temple and TURNS
                // onto the vertical road instead of teleporting to x=2.
                const north = idx % 2 === 0;
                strict_1.default.equal(v.axis, 'y', `vehicle ${v.id} must turn onto a vertical lane at the temple`);
                strict_1.default.equal(v.lane, north ? world_js_1.TEMPLE_WEST_EDGE_X : world_js_1.TEMPLE_WEST_EDGE_X + 1, `vehicle ${v.id} must turn onto x=80 (north) or x=81 (south) by id parity`);
                strict_1.default.equal(v.p, b.lane, `vehicle ${v.id} p must become its old lane (the y row) after turning`);
                strict_1.default.equal(v.dir, north ? -1 : 1, `vehicle ${v.id} must drive north on x=80 / south on x=81`);
                strict_1.default.equal(v.lim, world_js_1.MH - 2, `vehicle ${v.id} must take the vertical lane limit after turning`);
            }
            else if (isTempleLane && b.dir === -1 && expected < 2) {
                // v9.6: westbound temple-lane car U-turns at the map's west
                // edge instead of teleporting to x=79.
                strict_1.default.equal(v.axis, 'x', `vehicle ${v.id} must stay horizontal after its U-turn`);
                strict_1.default.equal(v.p, 2, `vehicle ${v.id} must U-turn at x=2`);
                strict_1.default.equal(v.dir, 1, `vehicle ${v.id} must drive east after its U-turn`);
            }
            else {
                const wrapped = expected > b.lim ? 2 : expected < 2 ? b.lim : expected;
                strict_1.default.ok(Math.abs(v.p - wrapped) < 1e-9, `vehicle ${v.id} p must advance by dir*speed (or wrap): ${b.p} -> ${v.p}, expected ${wrapped}`);
            }
        }
        else {
            strict_1.default.equal(v.p, b.p, `vehicle ${v.id} beyond tcount must not move: ${b.p} -> ${v.p}`);
        }
        strict_1.default.ok(v.p >= 2 && v.p <= lim, `vehicle ${v.id} p ${v.p} must stay in [2, ${lim}]`);
    }
});
(0, node_test_1.test)('traffic (B12/D1): tcount ramps ±1 per 0.25 s toward round((rush?40:16) x rain?0.8:1)', () => {
    const sim = freshSim();
    const S = sim.getState();
    // Fresh sim: 07:00 rush, sun → target 40. One 0.25 s tick = +1.
    strict_1.default.equal(sim.trafficCount(), 16);
    sim.worldTick(0.25);
    strict_1.default.equal(sim.trafficCount(), 17, 'one 0.25s tick in rush must raise tcount by 1');
    for (let i = 0; i < 23; i++)
        sim.worldTick(0.25);
    strict_1.default.equal(sim.trafficCount(), 40, 'tcount must reach 40 after 24 ramps in rush');
    strict_1.default.equal(sim.rosterSnapshot().traffic.length, 40, 'snapshot must carry all 40 once tcount reaches 40');
    // A long tick still ramps by only 1 (HTML sets tt=.25, not +=.25).
    sim.worldTick(10);
    strict_1.default.equal(sim.trafficCount(), 40, 'tcount must not overshoot its target');
    // Non-rush sun → target 16: ramps back down 1 per 0.25 s.
    S.clock = 12 * 60;
    for (let i = 0; i < 24; i++)
        sim.worldTick(0.25);
    strict_1.default.equal(sim.trafficCount(), 16, 'tcount must fall back to 16 outside rush');
    strict_1.default.equal(sim.rosterSnapshot().traffic.length, 16, 'snapshot must shrink back to 16');
    // Non-rush rain → target round(16*0.8)=13.
    S.weather = 'rain';
    for (let i = 0; i < 3; i++)
        sim.worldTick(0.25);
    strict_1.default.equal(sim.trafficCount(), 13, 'tcount must fall to round(16*0.8)=13 in rain outside rush');
    strict_1.default.equal(sim.rosterSnapshot().traffic.length, 13, 'snapshot must carry 13 in rain outside rush');
    // Rush rain → target round(40*0.8)=32.
    S.clock = 7 * 60 + 30;
    for (let i = 0; i < 19; i++)
        sim.worldTick(0.25);
    strict_1.default.equal(sim.trafficCount(), 32, 'tcount must rise to round(40*0.8)=32 in rush rain');
    strict_1.default.equal(sim.rosterSnapshot().traffic.length, 32, 'snapshot must carry 32 in rush rain');
});
(0, node_test_1.test)('traffic (B12/D1): rush-hour speed is x0.55 for the moving vehicles', () => {
    const sim = freshSim();
    // Fresh sim is 07:00 rush, sun. Ramp tcount to 40 first.
    for (let i = 0; i < 24; i++)
        sim.worldTick(0.25);
    strict_1.default.equal(sim.trafficCount(), 40);
    const before = new Map(sim.trafficRoster().map((v) => [v.id, { p: v.p, speed: v.speed, dir: v.dir, axis: v.axis, lane: v.lane, lim: v.lim }]));
    sim.worldTick(1);
    for (const v of sim.trafficRoster()) {
        const b = before.get(v.id);
        const lim = v.lim;
        const idx = Number(v.id.slice(1));
        const expected = b.p + b.dir * b.speed * 0.55;
        const isTempleLane = b.axis === 'x' && (0, world_js_1.trafficLaneCrossesTemple)('x', b.lane);
        if (isTempleLane && b.dir === 1 && expected > b.lim) {
            // v9.6: eastbound temple-lane car reaches the temple and TURNS
            // onto the vertical road instead of teleporting to x=2.
            const north = idx % 2 === 0;
            strict_1.default.equal(v.axis, 'y', `vehicle ${v.id} must turn onto a vertical lane at the temple`);
            strict_1.default.equal(v.lane, north ? world_js_1.TEMPLE_WEST_EDGE_X : world_js_1.TEMPLE_WEST_EDGE_X + 1, `vehicle ${v.id} must turn onto x=80 (north) or x=81 (south) by id parity`);
            strict_1.default.equal(v.p, b.lane, `vehicle ${v.id} p must become its old lane (the y row) after turning`);
            strict_1.default.equal(v.dir, north ? -1 : 1, `vehicle ${v.id} must drive north on x=80 / south on x=81`);
            strict_1.default.equal(v.lim, world_js_1.MH - 2, `vehicle ${v.id} must take the vertical lane limit after turning`);
        }
        else if (isTempleLane && b.dir === -1 && expected < 2) {
            // v9.6: westbound temple-lane car U-turns at the map's west
            // edge instead of teleporting to x=79.
            strict_1.default.equal(v.axis, 'x', `vehicle ${v.id} must stay horizontal after its U-turn`);
            strict_1.default.equal(v.p, 2, `vehicle ${v.id} must U-turn at x=2`);
            strict_1.default.equal(v.dir, 1, `vehicle ${v.id} must drive east after its U-turn`);
        }
        else {
            const wrapped = expected > b.lim ? 2 : expected < 2 ? b.lim : expected;
            strict_1.default.ok(Math.abs(v.p - wrapped) < 1e-9, `vehicle ${v.id} p must advance by dir*speed*0.55 in rush (or wrap): ${b.p} -> ${v.p}, expected ${wrapped}`);
        }
        strict_1.default.ok(v.p >= 2 && v.p <= lim, `vehicle ${v.id} p ${v.p} must stay in [2, ${lim}]`);
    }
});
(0, node_test_1.test)('traffic: 300 s soak — every vehicle stays in bounds and the fleet keeps moving', () => {
    const sim = freshSim();
    // Fresh sim is 07:00 rush: tcount ramps 16 -> 40 in ~6 s, so the whole
    // fleet moves for the rest of the soak (the exact-advance checks above
    // are the ones that pin the movement itself).
    const spawn = new Map(sim.trafficRoster().map((v) => [v.id, v.p]));
    for (let i = 0; i < 600; i++) {
        sim.worldTick(0.5);
        for (const v of sim.trafficRoster()) {
            const lim = v.lim; // v9.3: temple-crossing lanes wrap at 79, the rest at the map edge
            strict_1.default.ok(v.p >= 2 && v.p <= lim, `vehicle ${v.id} p ${v.p} out of [2, ${lim}] after ${(i + 1) * 0.5}s`);
        }
    }
    const snap = sim.rosterSnapshot();
    strict_1.default.equal(snap.traffic.length, 40, 'all 40 vehicles must survive the soak');
    let moved = 0;
    for (const v of sim.trafficRoster()) {
        if (Math.abs(v.p - spawn.get(v.id)) >= 1)
            moved++;
    }
    // Bar is 30/40 (same 75% shape as the peds soak's 30/46): the HTML
    // wrap is a clamp (p>lim → 2), not a modulo, so each wrap discards up
    // to one tick of overshoot and a few vehicles happen to land back near
    // their spawn p after 300 s.
    strict_1.default.ok(moved >= 30, `at least 30 of 40 vehicles must have moved >=1 tile in 300s, got ${moved}`);
});
(0, node_test_1.test)('traffic: decorative only — 120s of world ticks change no cash, health or ledger', () => {
    const sim = freshSim();
    const S = sim.getState();
    const cash = S.cash, health = S.stats.health, ledgerLen = S.ledger.length;
    for (let i = 0; i < 120; i++)
        sim.worldTick(1);
    strict_1.default.equal(S.cash, cash, 'traffic must never touch cash (no accident fines)');
    strict_1.default.equal(S.stats.health, health, 'traffic must never touch health (no accidents)');
    strict_1.default.equal(S.ledger.length, ledgerLen, 'traffic must write no ledger entries');
});
(0, node_test_1.test)('traffic v9.3: no car or motorbike ever drives across the temple — temple lanes end at the west edge, the turn road runs up/down', () => {
    // User order 2026-12-07: "chùa là cả 1 khu to, ko có xe được đi ngang
    // chùa, xe qua đồn công an có thể rẽ lên xuống" + "xe vẫn chạy ngang
    // chùa, theo đường cũ, đường ở giữa". The old middle road was the
    // horizontal traffic lanes y=24,25 (top of Z25) and y=36,37 (the
    // Z25/Z35 boundary): the v6/v7 temple work removed the road visually
    // and parked the player's car, but the NPC traffic spawn still used
    // the HTML verbatim zone-boundary lanes, so cars kept driving across
    // the white courtyard. v9.3 ends those lanes at the temple's west
    // edge (x=80) and keeps the vertical lanes x=80,81 as the turn road.
    const sim = freshSim();
    const roster = sim.trafficRoster();
    const inTempleInterior = (x, y) => x >= TEMPLE_INTERIOR_X && y >= world_js_1.TEMPLE_NORTH_EDGE_Y && y < world_js_1.TEMPLE_SOUTH_EDGE_Y;
    // (a) At spawn, no vehicle sits inside the temple interior, and every
    //     temple-crossing horizontal lane ends at the west edge.
    let templeLanes = 0;
    for (const v of roster) {
        if (v.axis === 'x' && (0, world_js_1.trafficLaneCrossesTemple)('x', v.lane)) {
            templeLanes++;
            strict_1.default.equal(v.lim, world_js_1.TEMPLE_WEST_EDGE_X - 1, `${v.id} temple lane must end at the west edge (lim 79)`);
            strict_1.default.ok(v.p < world_js_1.TEMPLE_WEST_EDGE_X - 1, `${v.id} p ${v.p} must stay west of the temple`);
        }
        const vx = v.axis === 'x' ? v.p : v.lane + 0.5;
        const vy = v.axis === 'x' ? v.lane + 0.5 : v.p;
        strict_1.default.ok(!inTempleInterior(vx, vy), `${v.id} at (${vx},${vy}) must not spawn inside the temple`);
    }
    strict_1.default.ok(templeLanes > 0, 'the seeded roster must contain temple-crossing lanes to prove the fix');
    // (b) The turn road exists: vertical lanes x=80,81 still carry traffic
    //     north–south along the temple's west edge (cars from the police
    //     station Z24 turn up/down here instead of driving into the temple).
    strict_1.default.ok(roster.some((v) => v.axis === 'y' && (v.lane === world_js_1.TEMPLE_WEST_EDGE_X || v.lane === world_js_1.TEMPLE_WEST_EDGE_X + 1)), 'the west-edge turn road (x=80,81) must still carry traffic');
    // (c) Soak: ramp to 40 and run 300 s — no snapshot traffic position
    //     ever falls inside the temple interior (both kinds: the lanes
    //     carry motos 70% and cars 30%, and neither may cross).
    for (let i = 0; i < 24; i++)
        sim.worldTick(0.25);
    strict_1.default.equal(sim.trafficCount(), 40, 'soak must run with the full fleet');
    for (let i = 0; i < 600; i++) {
        sim.worldTick(0.5);
        for (const e of sim.rosterSnapshot().traffic) {
            strict_1.default.ok(!inTempleInterior(e.x, e.y), `traffic ${e.id} at (${e.x},${e.y}) drove into the temple after ${(i + 1) * 0.5}s`);
        }
    }
    // (d) The fleet still moves (the fix must not park the traffic).
    let moved = 0;
    for (const v of sim.trafficRoster()) {
        if (Math.abs(v.p - roster.find((r) => r.id === v.id).p) >= 1)
            moved++;
    }
    strict_1.default.ok(moved >= 30, `at least 30 of 40 vehicles must still move, got ${moved}`);
});
(0, node_test_1.test)('traffic v9.6: a car that reaches the temple TURNS up/down along it instead of disappearing', () => {
    // User order 2026-12-07 (phone screenshot): "Các xe khi đi đến nơi
    // thì biến mất vì sao? Sao ko sửa thành các xe đi đến thì đi lên
    // hoặc xuống dọc chùa?" — WHY they disappeared: the v9.3 wrap
    // (p>79 → p=2) TELEPORTED an eastbound car back to the map's west
    // edge the moment it reached the temple, so it vanished on the spot.
    // v9.6: the temple lane is a dead-end — the car turns onto the
    // north–south road along the temple's west edge (x=80 northbound /
    // x=81 southbound, by vehicle id parity) and drives up/down; a
    // westbound car U-turns at the map's west edge instead of
    // teleporting to x=79. No car ever teleports on a temple lane.
    const sim = freshSim();
    const spawn = new Map(sim.trafficRoster().map((v) => [v.id, v]));
    const templeIds = [...spawn.values()]
        .filter((v) => v.axis === 'x' && (0, world_js_1.trafficLaneCrossesTemple)('x', v.lane))
        .map((v) => v.id);
    strict_1.default.ok(templeIds.length > 0, 'the seeded roster must contain temple-crossing lanes to prove the fix');
    // (a) Soak 300 s with the full fleet. After every tick, no
    //     temple-lane vehicle may show the wrap signature: a jump from
    //     near the temple (p>75) back to the west edge (p<10), or from
    //     near the west edge (p<5) up to the temple (p>75). A vehicle
    //     that leaves the horizontal lane must have TURNED (axis 'y',
    //     lane 80/81).
    for (let i = 0; i < 24; i++)
        sim.worldTick(0.25);
    strict_1.default.equal(sim.trafficCount(), 40, 'soak must run with the full fleet');
    for (let i = 0; i < 600; i++) {
        const before = new Map(sim.trafficRoster()
            .filter((v) => v.axis === 'x' && (0, world_js_1.trafficLaneCrossesTemple)('x', v.lane))
            .map((v) => [v.id, v.p]));
        sim.worldTick(0.5);
        for (const v of sim.trafficRoster()) {
            if (!before.has(v.id))
                continue;
            const pBefore = before.get(v.id);
            if (v.axis === 'y') {
                strict_1.default.ok(v.lane === world_js_1.TEMPLE_WEST_EDGE_X || v.lane === world_js_1.TEMPLE_WEST_EDGE_X + 1, `vehicle ${v.id} must turn onto the west-edge road (x=80/81), got lane ${v.lane}`);
                strict_1.default.equal(v.p, spawn.get(v.id).lane, `vehicle ${v.id} p must become its old lane (the y row) after turning`);
                strict_1.default.equal(v.lim, world_js_1.MH - 2, `vehicle ${v.id} must take the vertical lane limit after turning`);
            }
            else {
                strict_1.default.ok(!(pBefore > 75 && v.p < 10), `vehicle ${v.id} teleported at the temple: p ${pBefore} -> ${v.p} (east-end wrap)`);
                strict_1.default.ok(!(pBefore < 5 && v.p > 75), `vehicle ${v.id} teleported at the west edge: p ${pBefore} -> ${v.p} (west-end wrap)`);
            }
        }
    }
    // (b) After the soak every spawn temple-lane vehicle has turned
    //     onto the vertical road — none is left driving horizontally
    //     west of the temple, and none wrapped away.
    for (const id of templeIds) {
        const v = sim.trafficRoster().find((r) => r.id === id);
        strict_1.default.equal(v.axis, 'y', `vehicle ${id} must have turned onto the vertical road after 300s`);
        strict_1.default.ok(v.lane === world_js_1.TEMPLE_WEST_EDGE_X || v.lane === world_js_1.TEMPLE_WEST_EDGE_X + 1, `vehicle ${id} must be on x=80/81 after turning, got lane ${v.lane}`);
    }
    // (c) The turn splits both ways: some cars drive up (north, x=80)
    //     and some drive down (south, x=81) — the road is used in both
    //     directions, not one-way.
    const turned = sim.trafficRoster().filter((v) => v.axis === 'y' && (v.lane === world_js_1.TEMPLE_WEST_EDGE_X || v.lane === world_js_1.TEMPLE_WEST_EDGE_X + 1));
    strict_1.default.ok(turned.some((v) => v.dir === -1), 'some turned cars must drive north (x=80)');
    strict_1.default.ok(turned.some((v) => v.dir === 1), 'some turned cars must drive south (x=81)');
    // (d) No car ever sits east of the temple's west edge on a
    //     horizontal lane — the core rule is unchanged.
    for (const v of sim.trafficRoster()) {
        if (v.axis === 'x' && (0, world_js_1.trafficLaneCrossesTemple)('x', v.lane)) {
            strict_1.default.ok(v.p <= world_js_1.TEMPLE_WEST_EDGE_X - 1, `vehicle ${v.id} p ${v.p} must stay west of the temple`);
        }
    }
});
