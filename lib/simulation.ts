import { daily, games, type Id } from "./games";
import { chaseRoom, chaseStep, haunt, rooms, type Chase } from "./bhoot";
import { layout, sneak, type Cover, type Guard } from "./stealth";
import { roadStep } from "./routes";
import type { Mission } from "./floors";
import { brain, learn, type Habits, type Engine } from "./opponents/model";
export const memoryKey = (id: Id, level: number) => id + "-" + level;
export { jumpHeight, jumpTicks } from "./routes";
export const Hz = 30;
export const checkpointTicks = 30 * Hz;
export const roadMilestone = 45 * Hz;
export type Item = {
  x: number;
  z: number;
  kind:
    | "slipper"
    | "rival"
    | "coin"
    | "cow"
    | "car"
    | "hole"
    | "snack"
    | "cart"
    | "crate"
    | "drum"
    | "turn"
    | "gap"
    | "hurdle"
    | "awning"
    | "bike"
    | "taxi"
    | "bus"
    | "truck"
    | "cone";
  velocity?: number;
  from?: number;
  lane?: number;
  paint?: number;
  cleared?: boolean;
  nearest?: number;
  born?: number;
  duration?: number;
  target?: number;
  boost?: number;
  speed: number;
  drift: number;
};
export type Run = {
  brain: ReturnType<typeof brain>;
  id: Id;
  level: number;
  seed: number;
  tick: number;
  next: number;
  items: Item[];
  guards: Guard[];
  x: number;
  z: number;
  vx: number;
  vz: number;
  hp: number;
  immune: number;
  jump: number;
  streak: number;
  bonus: number;
  points: number;
  coins: number;
  won: boolean;
  over: boolean;
  goal: number;
  mission?: Mission;
  chase?: Chase;
  initialLevel: number;
  floorsCleared: number;
  floorPoints: number;
  transition: number;
  memories: Record<string, Habits>;
  walls: Cover[];
  tags: number;
  slide: number;
  auto: boolean;
  speed: number;
  distance: number;
  bag: number[];
  previous: number;
  bend: number;
  bendTicks: number;
  event: string;
  eventTicks: number;
  passes: number;
};
export function start(id: Id, seed: number, level = 1, prior?: Habits): Run {
  const stealth = id === games[1].id;
  const items: Item[] = [];
  const { guards, spots, walls, mission } = stealth
    ? layout(level, seed)
    : { guards: [], spots: [], walls: [], mission: undefined };
  for (const [x, z] of spots)
    items.push({ x, z, kind: "snack", drift: 0, speed: 0 });
  const auto = id === games[2].id;
  return {
    id,
    brain: brain(seed, prior),
    mission,
    chase: id === haunt ? chaseRoom(level) : undefined,
    initialLevel: level,
    floorsCleared: 0,
    floorPoints: 0,
    transition: 0,
    memories: {},
    auto,
    walls,
    tags: 0,
    slide: 0,
    speed: auto ? 0.246 : 0.162,
    distance: 0,
    bag: [],
    previous: -1,
    bend: 0,
    bendTicks: 0,
    event: "",
    eventTicks: 0,
    passes: 0,
    seed,
    level,
    tick: 0,
    next: 1,
    x: 0,
    z: 4.35,
    vx: 0,
    vz: 0,
    items,
    guards,
    hp: 3,
    immune: 0,
    jump: 0,
    streak: 0,
    bonus: 0,
    points: 0,
    coins: 0,
    over: false,
    won: false,
    goal: items.length,
  };
}
export const clamp = (n: number, a: number, b: number) =>
  Math.max(a, Math.min(b, n));
function hit(r: Run) {
  if (r.immune) return;
  r.hp--;
  r.eventTicks = 0;
  r.streak = 0;
  r.immune = 45;
  if (r.mission) {
    [r.x, r.z] = r.mission.checkpoint;
    r.event = "Caught! Back to checkpoint";
    r.eventTicks = 32;
  }
}
// One digit encodes a direction on each fixed simulation step.
export function step(r: Run, input: number, engine?: Engine) {
  if (r.over) return;
  if (r.transition) {
    r.tick++;
    if (--r.transition === 0) {
      const level = (r.level % 4) + 1;
      const memories = {
        ...r.memories,
        [memoryKey(r.id, r.level)]: r.brain.habits,
      };
      const floor = start(
        r.id,
        (Math.imul(r.seed, 1664525) + 1013904223) >>> 0,
        level,
        memories[memoryKey(r.id, level)],
      );
      floor.brain.nextPatrol += r.tick;
      floor.brain.nextBackup += r.tick;
      Object.assign(r, floor, {
        initialLevel: r.initialLevel,
        memories,
        tick: r.tick,
        floorsCleared: r.floorsCleared,
        floorPoints: r.points,
        points: r.points,
        coins: r.coins,
        tags: r.tags,
        hp: Math.min(3, r.hp + 1),
      });
    }
    return;
  }
  if (input === 9 && r.mission) {
    if (!r.mission.smoke && r.mission.charges) {
      r.mission.smoke = 91;
      r.mission.charges--;
      r.event = "Smoke! Move unseen";
      r.eventTicks = 31;
    }
    input = 4;
  }
  const dx = (input % 3) - 1,
    dz = Math.floor(input / 3) - 1;
  r.vx = dx;
  r.vz = dz;
  r.tick++;
  if (r.eventTicks > 0) r.eventTicks--;
  if (r.immune) r.immune--;
  learn(r, engine);
  if (r.chase) chaseStep(r, dx, dz < 0);
  else if (r.goal) {
    sneak(r, dx, dz, () => hit(r));
    if (r.won) {
      r.floorsCleared++;
      r.transition = Hz;
      r.event = "Floor clear! Next stop upstairs";
      r.eventTicks = Hz;
    }
  } else {
    roadStep(r, dx, dz, () => hit(r));
    if (r.tick % roadMilestone === 0 && r.hp > 0) {
      r.won = true;
      r.bonus += 150;
      r.points += 150;
      r.event = "Survival bonus +150";
      r.eventTicks = Hz;
    }
  }
  r.over = r.hp <= 0;
}
export function applyInputs(run: Run, inputs: unknown) {
  if (
    typeof inputs !== "string" ||
    inputs.length > checkpointTicks ||
    !(run.mission ? /^[0-9]+$/ : /^[0-8]+$/).test(inputs)
  )
    return;
  for (const input of inputs) {
    if (run.over) return;
    step(run, Number(input));
  }
  return run;
}
export function replay(
  id: Id,
  seed: number,
  level: number,
  inputs: unknown,
  prior?: Habits,
) {
  return applyInputs(start(id, seed, level, prior), inputs);
}
export type Profile = {
  best: Partial<Record<Id, number>>;
  coins: number;
  level: number;
  room?: number;
  /** Read only for profiles created before the haunted rooms update. */
  phera?: number;
  awards: string[];
  daily: number;
  plays: number;
  habits?: Record<string, Habits>;
};
export function empty(): Profile {
  return { best: {}, coins: 0, level: 1, awards: [], daily: 0, plays: 0 };
}
export function reward(
  p: Profile,
  r: Run,
  time: number,
  previousCoins?: number,
): Profile {
  const d = daily(time);
  const bonus = d.game.id === r.id && r.points >= d.target && p.daily < d.day;
  const awards = new Set(
    p.awards.map((a) => (a === "Baraat Boss" ? "Ghost Dodger" : a)),
  );
  if (r.won || r.floorsCleared)
    awards.add(games.find((g) => g.id === r.id)!.achievement);
  if (bonus) awards.add("Daily Star");
  const coins = p.coins + r.coins - (previousCoins ?? 0) + (bonus ? 20 : 0);
  if (coins >= 100) awards.add("Coin Collector");
  return {
    best: { ...p.best, [r.id]: Math.max(r.points, p.best[r.id] || 0) },
    level: r.goal
      ? Math.max(p.level, Math.min(4, r.initialLevel + r.floorsCleared))
      : p.level,
    room: Math.max(
      p.room ?? p.phera ?? 1,
      r.chase ? Math.min(rooms.length, r.level + r.chase.cleared) : 1,
    ),
    coins,
    awards: [...awards],
    daily: bonus ? d.day : p.daily,
    plays: p.plays + Number(previousCoins === undefined),
    habits: {
      ...p.habits,
      ...r.memories,
      [memoryKey(r.id, r.level)]: r.brain.habits,
    },
  };
}
