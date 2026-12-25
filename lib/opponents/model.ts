import type { Run } from "../simulation";

// A rolling kernel classifier. A training pair records six categorical
// observations followed by the player's actual lane, turn and action.
export type Habits = { examples: string[]; spots: Record<string, number> };
export type Query = { tick: number; context: string; examples: string[] };
export type Engine = {
  send: (q: Query) => void;
  read: (tick: number) => number[] | undefined;
};
export type Throw = {
  from: number;
  aim: number;
  fake: boolean;
  start: number;
  release: number;
  end: number;
};
export function brain(seed: number, prior?: Habits) {
  const habits: Habits = { examples: [], spots: {} };
  if (Array.isArray(prior?.examples))
    habits.examples = prior.examples
      .filter((x) => typeof x === "string" && /^[0-2]{9}$/.test(x))
      .slice(-18);
  for (const [key, n] of Object.entries(prior?.spots ?? {})) {
    if (
      /^(?:\d{1,2}|h-?\d{1,2}_-?\d{1,2})$/.test(key) &&
      Number.isFinite(n) &&
      n >= 3
    )
      habits.spots[key] = Math.min(12, Math.floor(n * 0.65));
  }
  return {
    habits,
    seed: (seed ^ 0x4bc9de17) >>> 0,
    mirror: seed % 2 ? -1 : 1,
    previous: "",
    scores: Array<number>(9).fill(0),
    pending: null as Query | null,
    turn: 0,
    drive: 0,
    still: 0,
    nextAttack: 1,
    waves: 0,
    attacks: 0,
    throw: null as Throw | null,
    nextPatrol: 65,
    nextBackup: 96,
    patrols: 0,
    calls: 0,
    feints: 0,
    blocks: 0,
    misses: 0,
  };
}
export function chance(r: Run) {
  const b = r.brain;
  b.seed = (Math.imul(1664525, b.seed) + 1013904223) >>> 0;
  return b.seed / 4294967296;
}
const weights = [3, 4, 2, 2, 3, 2];
export function encode(q: Query) {
  const input = [
    1,
    ...weights.flatMap((v, i) =>
      [0, 1, 2].map((j) => (+q.context[i] === j ? v : 0)),
    ),
  ];
  const history: number[][] = [],
    targets: number[][] = [];
  q.examples.forEach((row, k) => {
    const age = q.examples.length - k;
    const emphasis = age <= 5 ? 4 : age <= 12 ? 2 : 1;
    history.push([
      1,
      ...weights.flatMap((_, i) => [0, 1, 2].map((j) => Number(+row[i] === j))),
    ]);
    targets.push(
      Array.from({ length: 9 }, (_, i) =>
        +row[6 + Math.floor(i / 3)] === i % 3 ? emphasis : 0,
      ),
    );
  });
  return { input, history, targets };
}
// Integer dot products give identical results on the worker, server and
// slow-device fallback. No timing or client-supplied scores enter a replay.
export function localPredict(q: Query) {
  const { input, history, targets } = encode(q);
  const scores = Array<number>(9).fill(0);
  history.forEach((row, i) => {
    let similarity = 0;
    for (let k = 0; k < input.length; k++) similarity += input[k] * row[k];
    for (let j = 0; j < 9; j++) scores[j] += similarity * targets[i][j];
  });
  return scores;
}
export function learn(r: Run, engine?: Engine) {
  const b = r.brain,
    m = r.mission;
  b.turn += r.vx;
  b.drive += r.vz;
  b.still = !r.vx && !r.vz ? b.still + 1 : 0;
  if (r.tick % 10 !== 0) return;
  if (b.pending)
    b.scores = engine?.read(b.pending.tick) ?? localPredict(b.pending);
  const mirror = m ? b.mirror : 1;
  const lane =
    1 +
    Math.sign(r.x * mirror) *
      Number(Math.abs(r.x) > (m ? m.half * 0.28 : 1.12));
  const steer = Math.sign(b.turn * mirror) + 1;
  const action = m
    ? Math.sign(b.drive) + 1
    : r.auto
      ? Math.sign(b.drive) + 1
      : r.jump
        ? 0
        : r.slide
          ? 2
          : 1;
  const area = m ? Math.floor((6 - r.z) / 3) : 0;
  const cover =
    !!m &&
    r.walls.some(
      (w) =>
        w.style >= 0 &&
        w.style < 5 &&
        Math.abs(r.x - w.x) < w.w / 2 + 1.05 &&
        Math.abs(r.z - w.z) < w.d / 2 + 1.05,
    );
  const context = [
    lane,
    steer,
    action,
    b.previous[0] ?? 1,
    area % 3,
    m ? Number(cover) : Math.min(2, Math.floor(r.speed * 10) - 1),
  ].join("");
  if (!r.immune && !m?.smoke) {
    const memory = b.habits;
    if (m && r.z < 3.3) {
      // Store the side of a hiding place more precisely than a passing lane.
      const hiding = cover && b.still >= 10;
      const key = hiding
        ? "h" + Math.round(r.x * mirror) + "_" + Math.round(r.z)
        : String(area * 3 + lane);
      memory.spots[key] = Math.min(
        24,
        (memory.spots[key] ?? 0) + (hiding ? 4 : 1),
      );
    }
    if (b.previous) {
      memory.examples.push(b.previous + context.slice(0, 3));
      if (memory.examples.length > 24) memory.examples.shift();
    }
    b.previous = context;
    if (memory.examples.length) {
      b.pending = { tick: r.tick, context, examples: memory.examples.slice() };
      engine?.send(b.pending);
    }
  } else b.previous = "";
  b.turn = b.drive = 0;
}
export function style(r: Run, offset: number) {
  const scores = r.brain.scores.slice(offset, offset + 3);
  const total = scores[0] + scores[1] + scores[2];
  return total ? (scores[2] - scores[0]) / total : 0;
}
export function guess(r: Run) {
  const b = r.brain;
  const lane = style(r, 0),
    turn = style(r, 3);
  const scores = b.scores.slice(0, 3);
  let side =
    Math.abs(turn) > 0.32
      ? Math.sign(turn)
      : Math.abs(lane) > 0.16
        ? Math.sign(lane)
        : scores[1] > 0
          ? 0
          : Math.sign(r.x);
  // Committed reads can be wrong even after many consistent examples.
  if (chance(r) < 0.26) {
    b.misses++;
    side =
      side === 0 ? (chance(r) < 0.5 ? -1 : 1) : chance(r) < 0.66 ? 0 : -side;
  }
  return side * (r.mission ? b.mirror : 1);
}
