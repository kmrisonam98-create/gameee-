import test from "node:test";
import { heist } from "./strategy";
import { escapeRoute } from "./haunted";
import { haunt, chaseRoom, venue } from "../lib/bhoot";
import { sight, clear } from "../lib/stealth";
import { ready } from "../lib/floors";
import { zone } from "../lib/routes";
import assert from "node:assert/strict";
import { daily, games } from "../lib/games";
import {
  empty,
  checkpointTicks,
  applyInputs,
  replay,
  reward,
  start,
  step,
} from "../lib/simulation";

for (const game of games) {
  test(game.name + " has reproducible segments", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const r = start(game.id, seed);
      let log = "";
      while (!r.over && log.length < checkpointTicks) {
        const n = (seed + Math.floor(log.length / 11)) % 9;
        step(r, n);
        log += n;
        assert.ok(
          r.hp >= 0 &&
            (r.mission
              ? clear(r.walls, r.x, r.z)
              : Math.abs(r.x) <= 4.34 && Math.abs(r.z) <= 4.73),
        );
      }
      assert.ok(r.over || log.length === checkpointTicks);
      assert.deepEqual(replay(game.id, seed, 1, log), r);
      assert.equal(replay(game.id, seed, 1, log + "4"), undefined);
    }
  });
}
test("Ghost waits for input, chases across gaps and captures a stationary player", () => {
  const game = start(haunt, 54);
  const s = game.chase!;
  for (let t = 0; t < 300; t++) step(game, 4);
  assert.equal(s.running, false);
  assert.equal(s.captures, 0);
  for (let t = 0; t < 14; t++) step(game, 5);
  const ghost = s.ghostX;
  for (let t = 0; t < 105 && !s.caught; t++) step(game, 4);
  assert.ok(s.caught && s.ghostX > ghost);
  for (let t = 0; t < 30; t++) step(game, 4);
  assert.equal(game.chase!.captures, 1);
  assert.equal(game.chase!.running, false);
  assert.equal(game.chase!.stage, 1);
  assert.equal(game.points, 0);
  assert.equal(game.coins, 0);
});
test("All seven rooms can be cleared and the finish verifies from recorded inputs", () => {
  for (const seed of [3, 442, 92262204, 166005, 78411112]) {
    const r = start(haunt, seed);
    let inputs = "";
    const visited = new Set<number>();
    while (!r.won && r.tick < 900) {
      visited.add(r.chase!.stage);
      const n = escapeRoute(r);
      inputs += n;
      step(r, n);
    }
    assert.equal(visited.size, 7);
    assert.ok(r.won && r.chase?.cleared === 7);
    assert.equal(r.chase.falls, 0);
    assert.deepEqual(replay(haunt, seed, 1, inputs), r);
    const p = reward(empty(), r, 0);
    assert.equal(p.level, 1);
    assert.equal(p.room, 7);
    assert.ok(p.awards.includes("Ghost Dodger"));
  }
});
test("Falling resets the current room without duplicating coins or farming points", () => {
  const r = start(haunt, 14);
  for (let i = 0; i < 400; i++) step(r, 5);
  assert.ok(r.chase!.falls > 2);
  assert.equal(r.coins, 0);
  assert.equal(r.points, 0);
  assert.equal(r.chase!.stage, 1);
});
test("First gap opens ahead of the runner on every floor and retries keep timing", () => {
  for (let stage = 1; stage <= 7; stage++) {
    const r = start(haunt, 14, stage);
    const s = r.chase!;
    while (s.trigger < 0 && r.tick < 40) step(r, 5);
    for (let i = 0; i < 4; i++) step(r, 5);
    const [bank, island] = venue(s).decks;
    assert.ok(bank.right > s.x + 1 && island.left - bank.right > 2);
    for (let i = 0; i < 50 && !s.falls; i++) step(r, 5);
    assert.equal(s.falls, 1);
    for (let i = 0; i < 15; i++) step(r, 4);
    assert.equal(r.chase!.delay, s.delay);
  }
});
test("Mirrored endless laps are traversable and survive checkpoint round trips", () => {
  const r = start(haunt, 44);
  let state = start(haunt, 44),
    p = empty(),
    chunk = "";
  for (let i = 0; i < 13500; i++) {
    const n = escapeRoute(r);
    step(r, n);
    chunk += n;
    if (chunk.length === checkpointTicks) {
      const previous = state.tick ? state.coins : undefined;
      state = applyInputs(JSON.parse(JSON.stringify(state)), chunk)!;
      assert.equal(JSON.stringify(state), JSON.stringify(r));
      p = reward(p, state, 0, previous);
      chunk = "";
    }
  }
  assert.equal(r.chase!.falls, 0);
  assert.equal(r.chase!.captures, 0);
  assert.ok(!r.over && r.chase!.lap > 12);
  assert.equal(p.plays, 1);
  assert.equal(p.coins, r.coins + (p.awards.includes("Daily Star") ? 20 : 0));
});
test("Hostel rolls over to a new floor with progress intact", () => {
  const r = start(games[1].id, 800, 4);
  for (let floor = 1; floor <= 10; floor++) {
    r.items.length = 0;
    r.mission!.tasks.forEach((t) => (t.done = true));
    r.z = r.mission!.exit;
    r.x = 0;
    r.immune = 100;
    const points = r.points;
    step(r, 4);
    assert.equal(r.floorsCleared, floor);
    for (let t = 0; t < 31; t++) step(r, 4);
    assert.equal(r.level, 1 + ((floor - 1) % 4));
    assert.ok(r.points > points && !r.over && r.items.length > 0);
  }
});

test("All four hostel floors can be cleared with recorded directional inputs", () => {
  let profile = empty();
  for (const level of [1, 2, 3, 4]) {
    assert.equal(profile.level, level);
    const seed = 1;
    const r = start(games[1].id, seed, level);
    let inputs = "";
    while (!r.over && !r.won && r.tick < 2400) {
      // Let the opening patrol pass the last floor's entrance.
      const input = level === 4 && r.tick < 9 ? 4 : heist(r);
      step(r, input);
      inputs += input;
    }
    let result = start(games[1].id, seed, level);
    for (let i = 0; i < inputs.length; i += checkpointTicks) {
      result = applyInputs(
        JSON.parse(JSON.stringify(result)),
        inputs.slice(i, i + checkpointTicks),
      )!;
    }
    assert.ok(result?.won);
    assert.equal(result.coins, 2 * (level + 3));
    profile = reward(profile, result, 0);
  }
  assert.equal(profile.level, 4);
  assert.ok(profile.awards.includes("Midnight Ninja"));
});
test("Warden patrols clear furniture and gates in both directions", () => {
  for (const [i, count] of [5, 6, 8, 10].entries()) {
    for (const seed of [0, 2047]) {
      const r = start(games[1].id, seed, i + 1);
      assert.equal(r.guards.length, count);
      while (!r.over && r.tick < 2100) {
        step(r, 4);
        for (const g of r.guards)
          assert.ok(
            clear(r.walls, g.x, g.z, 0.4),
            "Obstructed patrol on floor " + r.level,
          );
      }
    }
  }
});
test("A sustained sighting triggers a faster capture on higher floors", () => {
  for (const level of [1, 2, 3, 4]) {
    const r = start(games[1].id, 5, level);
    const g = r.guards[0];
    r.guards = [g];
    r.walls = [];
    g.x = -3.3;
    g.z = r.z;
    g.angle = 0;
    for (let j = 0; j < 16 - level; j++) step(r, 4);
    assert.equal(r.hp, 3);
    step(r, 4);
    assert.equal(r.hp, 2);
  }
});
test("A timed jump clears a chappal, without granting a second jump in the air", () => {
  const onFoot = start(games[0].id, 83);
  onFoot.items = [{ x: 0, z: 2.45, kind: "slipper", speed: 0.16, drift: 0 }];
  onFoot.next = 100;
  const airborne = structuredClone(onFoot);
  for (let n = 0; n < 20; n++) {
    step(onFoot, 4);
    step(airborne, n === 0 || n === 9 ? 1 : 4);
  }
  assert.equal(onFoot.hp, 2);
  assert.equal(airborne.hp, 3);
  assert.equal(airborne.jump, 5);
});
test("Five consecutive coins activate the multiplier and a hit resets it", () => {
  const r = start(games[2].id, 18);
  r.next = 100;
  for (let i = 0; i < 6; i++) {
    r.items.push({
      x: 0,
      z: 4.2,
      drift: 0,
      speed: 0.2,
      kind: i === 5 ? "hole" : "coin",
    });
    step(r, 4);
    if (i === 4) assert.equal(r.streak, 5);
  }
  assert.equal(r.coins, 5);
  assert.equal(r.bonus, 25);
  assert.equal(r.streak, 0);
});
test("Reject non-movement and oversized input", () => {
  for (const input of [
    null,
    100,
    {},
    "9",
    "4".repeat(checkpointTicks + 1),
    "",
    "4f4",
  ])
    assert.equal(replay(games[0].id, 1, 1, input), undefined);
});
test("Stealth detection resets and grants brief immunity", () => {
  const r = start(games[1].id, 1);
  r.x = r.guards[0].x;
  r.z = r.guards[0].z;
  step(r, 4);
  assert.deepEqual([r.x, r.z, r.hp], [0, 4.35, 2]);
  r.x = r.guards[0].x;
  r.z = r.guards[0].z;
  step(r, 4);
  assert.equal(r.hp, 2);
});
test("Unlock only the next floor, retain best, award bonus once in IST", () => {
  const now = Date.parse("2026-12-25T18:29:59Z");
  assert.equal(daily(now + 1000).day, daily(now).day + 1);
  const r = start(games[1].id, 5);
  r.items.length = 0;
  step(r, 4);
  assert.equal(r.won, false);
  r.z = r.mission!.exit;
  assert.equal(ready(r), false);
  r.mission!.tasks.forEach((t) => (t.done = true));
  step(r, 4);
  assert.equal(r.won, true);
  const p = reward(empty(), r, now);
  assert.equal(p.level, 2);
  assert.ok(p.awards.includes("Midnight Ninja"));
  assert.deepEqual(reward(p, r, now).best, p.best);
  const d = daily(now);
  const sample = { ...r, id: d.game.id, points: d.target, coins: 2 };
  const once = reward(empty(), sample, now);
  assert.equal(once.coins, 22);
  assert.equal(reward(once, sample, now).coins, 24);
  assert.equal(
    reward(once, { ...sample, points: 0 }, now).best[d.game.id],
    d.target,
  );
});
test("Each hostel floor grows and keeps optional loot separate from mandatory gates", () => {
  let length = 0;
  for (let level = 1; level <= 4; level++) {
    const r = start(games[1].id, 2, level),
      m = r.mission!;
    assert.ok(4 - m.exit > length);
    length = 4 - m.exit;
    assert.equal(r.over, false);
    const first = m.tasks[0];
    assert.ok(!clear(r.walls, first.gateX, first.gateZ));
    r.x = first.x;
    r.z = first.z;
    r.guards = [];
    for (let i = 0; i < 24; i++) step(r, 4);
    assert.ok(clear(r.walls, first.gateX, first.gateZ));
    r.x = first.gateX;
    r.z = first.gateZ - 1;
    step(r, 4);
    assert.deepEqual(m.checkpoint, [r.x, r.z]);
    const safe = m.tasks.at(-1)!;
    r.x = safe.x;
    r.z = safe.z;
    const before = r.coins;
    for (let j = 0; j < 70; j++) step(r, 4);
    assert.equal(r.coins, before + 8);
  }
});
test("Smoke is limited, blocks detection, and expires", () => {
  const r = start(games[1].id, 8);
  r.x = r.guards[0].x;
  r.z = r.guards[0].z;
  step(r, 9);
  step(r, 9);
  assert.equal(r.hp, 3);
  assert.equal(r.mission!.charges, 1);
  for (let i = 0; i < 90; i++) step(r, 4);
  assert.equal(r.mission!.smoke, 0);
  step(r, 9);
  assert.equal(r.mission!.charges, 0);
});
test("Torches stop at cover and rear approaches stun a warden", () => {
  const r = start(games[1].id, 6);
  assert.equal(sight([{ x: 1, z: 0, w: 1, d: 2, style: 1 }], 0, 0, 0, 4), 0.5);
  const g = r.guards[0];
  g.x = 0;
  g.z = 0;
  g.angle = 0;
  r.x = -0.67;
  r.z = 0;
  step(r, 4);
  assert.equal(r.tags, 1);
  assert.equal(r.hp, 3);
  assert.ok(g.stun > 0);
});
test("Only sliding clears a low awning", () => {
  for (const input of [1, 4, 7]) {
    const r = start(games[0].id, 5);
    r.next = 100;
    r.items = [{ kind: "awning", x: 0, z: r.z - 0.32, speed: 0, drift: 0 }];
    step(r, input);
    assert.equal(r.hp, input === 7 ? 3 : 2);
  }
});
test("Both routes vary patterns before repeating and reach four districts", () => {
  for (const i of [0, 2]) {
    const run = start(games[i].id, 59469);
    const waves: number[] = [],
      districts = new Set<number>();
    run.immune = 9100;
    let merge = false,
      oncoming = false;
    while (!run.over && run.tick < 9000) {
      // Rival encounters are interleaved with the regular obstacle bag.
      const spawn =
        run.tick + 1 === run.next && run.brain.waves !== run.brain.nextAttack;
      step(run, 4);
      if (spawn) waves.push(run.previous);
      districts.add(zone(run));
      merge ||= run.items.some((o) => o.velocity && o.drift);
      oncoming ||= run.items.some((o) => (o.velocity ?? 0) < 0);
    }
    assert.equal(run.tick, 9000);
    assert.ok(run.brain.attacks > 0);
    const count = i ? 9 : 10;
    assert.equal(new Set(waves.slice(0, count)).size, count);
    assert.ok(waves.every((v, j) => v !== waves[j - 1]));
    assert.equal(districts.size, 4);
    if (i) assert.ok(merge && oncoming);
  }
});
test("Throttle changes distance and close overtakes award more than wide passes", () => {
  function drive(input: number, x: number) {
    const r = start(games[2].id, 1);
    r.next = 100;
    r.items = [
      { kind: "taxi", x, z: 2, speed: 0.1, drift: 0, velocity: 0.086 },
    ];
    for (let j = 0; j < 40; j++) step(r, input);
    return r;
  }
  const fast = drive(1, 1.85);
  assert.ok(fast.distance > drive(7, 1.85).distance);
  assert.equal(fast.passes, 1);
  assert.ok(fast.bonus > drive(1, 3).bonus);
  assert.equal(drive(4, 0).hp, 2);
});
