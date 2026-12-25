import test from "node:test";
import assert from "node:assert/strict";
import "@tensorflow/tfjs-backend-cpu";
import { memory, setBackend } from "@tensorflow/tfjs-core";
import { infer } from "../lib/opponents/tensor";
import {
  type Engine,
  localPredict,
  guess,
  style,
} from "../lib/opponents/model";
import {
  start,
  step,
  replay,
  reward,
  empty,
  memoryKey,
} from "../lib/simulation";
import { games } from "../lib/games";
import { clear, dispatch } from "../lib/stealth";
import { heist } from "./strategy";

test("TensorFlow opponents and server replay agree across consecutive rounds", async () => {
  await setBackend("cpu");
  const initial = memory().numTensors;
  let profile = empty();
  for (const game of games) {
    let received = 0;
    for (const seed of [3, 2]) {
      const prior = profile.habits?.[memoryKey(game.id, 1)];
      if (seed === 2) assert.ok(prior?.examples.length);
      const before = JSON.stringify(prior);
      const run = start(game.id, seed, 1, prior);
      assert.ok(run.brain.habits.examples.length <= 18);
      let response: { tick: number; scores: number[] } | undefined;
      const engine: Engine = {
        send(q) {
          const scores = infer(q);
          assert.deepEqual(scores, localPredict(q));
          assert.equal(memory().numTensors, initial);
          response = { tick: q.tick, scores };
        },
        read(tick) {
          if (response?.tick !== tick) return;
          received++;
          return response.scores;
        },
      };
      let inputs = "";
      while (!run.over && run.tick < 900) {
        const input = run.mission ? heist(run) : Math.floor(run.tick / 14) % 9;
        step(run, input, engine);
        inputs += input;
      }
      assert.equal(JSON.stringify(prior), before);
      assert.ok(run.brain.habits.examples.length <= 24);
      assert.deepEqual(replay(run.id, seed, 1, inputs, prior), run);
      profile = reward(profile, run, 0);
    }
    assert.ok(received > 8);
  }
});
test("Mummy learns preferred dodges, bluffs, misses and commits before release", () => {
  for (const dx of [-1, 1]) {
    const r = start(games[0].id, 1);
    while (!r.brain.throw) step(r, 4 + dx);
    // Isolate the duel from the previous obstacle wave and damage immunity.
    r.items = [];
    const shot = r.brain.throw;
    assert.equal(shot.aim, dx * 3);
    assert.equal(shot.fake, true);
    assert.equal(shot.release - shot.start, 25);
    while (r.tick < shot.release - 1) step(r, 4);
    assert.equal(
      r.items.some((o) => o.born === shot.release),
      false,
    );
    step(r, 4);
    const slipper = r.items.find((o) => o.born === shot.release)!;
    assert.equal(slipper.target, dx * 3);
    const hp = r.hp;
    while (r.tick < shot.end) step(r, 4 - dx);
    assert.equal(slipper.x, dx * 3);
    assert.equal(r.hp, hp);
    while (r.tick < shot.end + 30) step(r, 4 - dx);
    assert.ok(style(r, 3) * dx < -0.32);
    const reads = Array.from({ length: 200 }, () => guess(r));
    const correct = reads.filter((n) => n === -dx).length;
    assert.ok(correct > 110 && correct < 180);
  }
  const direct = start(games[0].id, 6);
  while (!direct.brain.throw) step(direct, 3);
  assert.equal(direct.brain.throw.fake, false);
});
test("An overtake is visible even after traffic collisions and close passes", () => {
  for (const input of [1, 4, 7]) {
    for (let seed = 1; seed <= 18; seed++) {
      const r = start(games[2].id, seed);
      while (!r.over && !r.brain.attacks) step(r, input);
      assert.equal(r.brain.attacks, 1);
      for (let t = 0; t < 26; t++) {
        assert.equal(r.event, "Rani overtakes!");
        assert.ok(r.eventTicks > 0);
        step(r, input);
      }
    }
  }
});
test("Rivals pass from behind, signal, commit, and adapt their sprint to pedals", () => {
  for (const pace of [-1, 1]) {
    const r = start(games[2].id, 1);
    const advance = () => step(r, 4 - 3 * pace);
    while (!r.brain.attacks) advance();
    const rival = r.items.find((o) => o.kind === "rival")!;
    assert.ok(rival.z > r.z);
    assert.equal(rival.boost, pace);
    for (let i = 0; i < 26; i++) advance();
    assert.ok(rival.z < r.z);
    assert.equal(rival.lane, 0);
    assert.equal(r.brain.blocks, 1);
    for (let i = 0; i < 8; i++) advance();
    assert.equal(rival.x, rival.from);
    for (let i = 0; i < 18; i++) step(r, 5);
    assert.equal(rival.x, 0);
    assert.equal(rival.lane, 0);
  }
});
test("Hiding beside cover changes the ambush, mirrored floors reverse it, smoke conceals it", () => {
  const r = start(games[1].id, 2);
  r.x = -5;
  r.z = 1;
  for (let i = 0; i < 50; i++) step(r, 4);
  const prior = r.brain.habits;
  assert.ok(prior.spots["h-5_1"] >= 12);
  const hidden = JSON.stringify(prior);
  step(r, 9);
  for (let i = 0; i < 30; i++) step(r, 4);
  assert.equal(JSON.stringify(prior), hidden);
  for (const seed of [2, 3]) {
    const ambush = start(r.id, seed, 1, prior);
    assert.ok(dispatch(ambush, false));
    const d = ambush.guards.find((g) => g.diversion)!.diversion!;
    const end = d.points[d.points.length / 2 - 1];
    assert.equal(end.x, seed === 2 ? -5 : 5);
    assert.ok(d.points.every((p) => clear(ambush.walls, p.x, p.z, 0.45)));
  }
});
test("Radio backup and patrol changes stay bounded and navigable", () => {
  let calls = 0,
    patrols = 0,
    holds = 0;
  for (let seed = 1; seed <= 5; seed++) {
    const r = start(games[1].id, seed, (seed % 4) + 1);
    while (!r.over && !r.won && r.tick < 2400) {
      step(r, heist(r));
      assert.ok(r.guards.filter((g) => g.diversion).length <= 2);
      for (const g of r.guards) {
        if (g.diversion?.hold) holds++;
        if (g.diversion) assert.ok(clear(r.walls, g.x, g.z, 0.32));
      }
    }
    calls += r.brain.calls;
    patrols += r.brain.patrols;
  }
  assert.ok(calls && patrols && holds);
});
