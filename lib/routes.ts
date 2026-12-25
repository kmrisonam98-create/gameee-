import type { Run, Item } from "./simulation";
import { encounter, launch, thrown, rival } from "./opponents/street";
type Kind = Item["kind"];
function rand(r: Run) {
  r.seed = (Math.imul(1664525, r.seed) + 1013904223) >>> 0;
  return r.seed / 4294967296;
}
function pick<T>(r: Run, a: T[]) {
  return a.splice(Math.floor(rand(r) * a.length), 1)[0];
}
function pattern(r: Run, rows: number) {
  if (!r.bag.length) {
    const pool = Array.from({ length: rows }, (_, i) => i);
    while (pool.length) r.bag.push(pick(r, pool));
    if (r.bag[0] === r.previous) r.bag.push(r.bag.shift()!);
  }
  r.previous = r.bag.shift()!;
  return r.previous;
}
export const jumpTicks = 24;
export const jumpHeight = (remaining: number) =>
  remaining === 0
    ? 0
    : 7.8 * (remaining / jumpTicks) * (1 - remaining / jumpTicks);
export const curve = (r: Run) =>
  r.bend * Math.sin(Math.PI * Math.min(1, r.bendTicks / 99));
export const chapters = [
  ["Mirchi Bazaar", "Fort Steps", "Lotus Gardens", "Spice Alley"],
  ["Marine Drive", "Metro Tunnel", "Sky Bridge", "Night Market"],
];
export const zone = (r: Run) =>
  Math.floor(r.distance / (r.auto ? 173 : 156)) % 4;
export function cue(o: Item) {
  switch (o.kind) {
    case "gap":
    case "hurdle":
      return "JUMP";
    case "awning":
      return "SLIDE";
    case "turn":
      return o.x > 0 ? "RIGHT" : "LEFT";
    default:
      return "";
  }
}
function runnerWave(r: Run) {
  const lanes = [-3, 0, 3],
    kind = pattern(r, 10);
  const speed = r.speed;
  const add = (k: Kind, x: number, z = -6, drift = 0) =>
    r.items.push({ kind: k, x, z, speed, drift });
  const trail = (x: number, z = -6, n = 3) => {
    for (let i = 0; i < n; i++) add("coin", x, z - i * 0.885);
  };
  const side = rand(r) < 0.5 ? -1 : 1;
  const open = pick(r, lanes);
  const wide = [2, 3, 4, 7].includes(kind);
  const stage = zone(r);
  switch (kind) {
    case 0:
      add("slipper", lanes[0]);
      add("slipper", lanes[1], -7.1);
      trail(open);
      break;
    case 1:
      add("cart", lanes[0]);
      add("crate", lanes[1]);
      trail(open);
      break;
    case 2:
      add("hurdle", 0);
      trail(open, -6, 2);
      break;
    case 3:
      add("awning", 0);
      trail(open, -6, 2);
      break;
    case 4:
      add("gap", 0);
      trail(0, -6, 2);
      break;
    case 5:
      add("drum", 3.8 * side, -6, -side * speed * 0.42);
      trail(3 * side);
      break;
    case 6:
      add("crate", 0);
      add("cart", 3 * side);
      trail(-side * 3);
      break;
    case 7:
      add("turn", side * 3);
      trail(side * 3, -4.2);
      break;
    case 8:
      add("slipper", 3 * side, -6, -speed * side * 0.29);
      add("slipper", -3 * side, -7.5, speed * side * 0.23);
      trail(3 * side);
      break;
    case 9:
      add("drum", lanes[0]);
      add("slipper", lanes[1]);
      trail(open, -5, 4);
  }
  r.next = r.tick + Math.round((wide ? 49 : 38) - stage * 3 + rand(r) * 6);
}
function trafficWave(r: Run) {
  const wave = pattern(r, 9),
    lanes = [-3, 0, 3];
  const open = pick(r, lanes),
    first = pick(r, lanes),
    other = lanes[0];
  // Match arrival times within a wave even when vehicles travel at different speeds.
  const eta = 12.5 / r.speed;
  const vehicle = (
    kind: Kind,
    lane: number,
    velocity: number,
    from = lane,
    offset = 0,
  ) => {
    const approach = r.speed - velocity;
    const z = r.z - approach * (eta + offset);
    r.items.push({
      kind,
      x: from,
      z,
      speed: approach,
      drift: 0,
      velocity,
      lane,
      from,
      paint: Math.floor(rand(r) * 5),
    });
  };
  switch (wave) {
    case 0:
      vehicle("car", first, 0.083);
      vehicle("bike", other, 0.135);
      break;
    case 1:
      vehicle("bus", first, 0.072);
      vehicle("taxi", other, 0.108);
      break;
    case 2:
      vehicle("cone", first, 0);
      vehicle("hole", other, 0);
      break;
    case 3:
      vehicle("cow", first, 0, first === 0 ? other : Math.sign(first) * 4.72);
      break;
    case 4:
      vehicle("taxi", first, 0.096, open);
      break;
    case 5:
      vehicle("car", first, -0.085);
      vehicle("truck", other, 0.061);
      break;
    case 6:
      vehicle("bike", first, 0.121, other);
      vehicle("hole", other, 0, other, 8);
      break;
    case 7:
      vehicle("truck", first, 0.064);
      vehicle("cone", other, 0);
      break;
    case 8:
      vehicle("bus", first, 0.063);
      vehicle("car", other, -0.073);
      break;
  }
  const n = rand(r) < 0.55 ? 3 : 1;
  for (let i = 0; i < n; i++) vehicle("coin", open, 0, open, i * 3.55);
  r.next =
    r.tick + Math.round((wave === 3 ? 31 : 40) - zone(r) * 2 + rand(r) * 6);
}
function traffic(r: Run, o: Item) {
  o.speed = r.speed - (o.velocity ?? 0);
  if (o.from !== undefined && o.lane !== undefined && o.from !== o.lane) {
    const u = Math.min(1, Math.max(0, (o.z + 4) / 6.2));
    const x = o.from + (o.lane - o.from) * u * u * (3 - 2 * u);
    o.drift = x - o.x;
    o.x = x;
  }
}
export function roadStep(r: Run, dx: number, dz: number, hit: () => void) {
  const auto = r.auto;
  if (r.bendTicks > 0) r.bendTicks--;

  if (auto) {
    const cruise = 0.246 + 0.053 * Math.min(1.1, r.tick / 1350);
    const want = dz === 1 ? 0.184 : dz === -1 ? 0.347 : cruise;
    r.speed += Math.max(-0.012, Math.min(0.006, want - r.speed));
    r.x = Math.max(-3.38, Math.min(3.38, r.x + dx * 0.3));
    if (!r.bendTicks) {
      r.bend = rand(r) < 0.5 ? -1 : 1;
      r.bendTicks = 99;
    }
  } else {
    if (r.jump) r.jump--;
    if (r.slide) r.slide--;
    if (!r.jump && !r.slide) {
      if (dz < 0) r.jump = jumpTicks;
      else if (dz > 0) r.slide = 25;
    }
    r.speed = 0.162 + 0.101 * Math.min(1.1, r.tick / 1350);
    r.x = Math.max(-4, Math.min(4, r.x + dx * 0.25));
  }
  r.distance += r.speed * 2.56;
  if (r.tick >= r.next && !encounter(r)) {
    if (auto) trafficWave(r);
    else runnerWave(r);
  }
  if (!auto) launch(r);
  r.items = r.items.filter((o) => {
    if (o.kind === "rival") {
      if (!rival(o, r)) {
        hit();
        return false;
      }
      return o.z < r.z + 4.7;
    }
    if (auto) traffic(r, o);
    else {
      o.x += o.drift;
      o.speed = r.speed + (o.kind === "slipper" ? 0.028 : 0);
    }
    if (o.born !== undefined) thrown(o, r);
    else o.z += o.speed;
    const coin = o.kind === "coin";
    const depth = coin
      ? 0.52
      : o.kind === "bus" || o.kind === "truck"
        ? 1.19
        : auto
          ? 0.87
          : 0.58;
    const delta = Math.abs(r.x - o.x);
    const overlaps = Math.abs(o.z - r.z) < depth;
    if (coin && overlaps && delta < 1.08) {
      r.coins++;
      r.streak++;
      if (r.streak >= 5) r.bonus += 25;
      return false;
    }
    if (!auto && !coin && o.z >= r.z - 0.17 && !o.cleared) {
      o.cleared = true;
      const lift = jumpHeight(r.jump);
      const action = cue(o);
      let safe = true;
      if (o.kind === "turn") {
        safe = r.x * Math.sign(o.x) > 1.04;
        r.bend = Math.sign(o.x);
        r.bendTicks = 99;
      } else if (o.kind === "awning") safe = r.slide > 0;
      else if (action === "JUMP") safe = lift > 1;
      else if (
        delta < (o.kind === "cart" ? 1.42 : o.kind === "crate" ? 1.26 : 0.94)
      )
        safe = o.kind !== "cart" && lift > 1.03;
      if (!safe) hit();
      else if (action) {
        r.bonus += 40;
        r.event = "Perfect! +40";
        r.eventTicks = 21;
      }
      if (!safe || o.kind === "turn" || o.kind === "awning") return false;
    }
    if (auto && !coin && !o.cleared) {
      const width =
        o.kind === "bike"
          ? 0.982
          : o.kind === "hole"
            ? 1.1
            : o.kind === "bus" || o.kind === "truck"
              ? 1.62
              : 1.4;
      if (overlaps && delta < width) {
        hit();
        return false;
      }
      if (overlaps) o.nearest = Math.min(o.nearest ?? 20, delta);
      if (o.z > r.z + depth) {
        o.cleared = true;
        if (o.velocity) {
          const close = (o.nearest ?? 20) < width + 0.78;
          const pts = (close ? 75 : 15) + (r.speed > 0.3 ? 20 : 0);
          if (o.velocity > 0) r.passes++;
          r.bonus += pts;
          r.event =
            (close ? "Close call" : o.velocity > 0 ? "Overtake" : "Oncoming") +
            " +" +
            pts;
          r.eventTicks = 25;
        }
      }
    }
    return o.z < r.z + 4.7;
  });
  r.points =
    Math.floor(r.distance / (auto ? 1.9 : 1.6)) + r.coins * 25 + r.bonus;
}
