import { plan, ready, tasks } from "./floors";
import { chance, guess } from "./opponents/model";
import type { Run } from "./simulation";
export type Cover = {
  x: number;
  z: number;
  w: number;
  d: number;
  style: number;
};
export type Guard = {
  x: number;
  z: number;
  angle: number;
  route: number[][];
  waypoint: number;
  stun: number;
  alarm: number;
  wait: number;
  lastX: number;
  lastZ: number;
  radio?: number;
  diversion?: {
    points: { x: number; z: number }[];
    index: number;
    hold: number;
    watch: number;
    backup: boolean;
  };
};
export function layout(level: number, seed: number) {
  const { paths, ...rest } = plan(level, seed);
  const guards: Guard[] = paths.map((path, i) => {
    const route = path;
    if ((seed >> (i + 1)) & 1) route.reverse();
    const [x, z] = route[0];
    return {
      x,
      z,
      route,
      waypoint: 1,
      angle: Math.atan2(route[1][1] - z, route[1][0] - x),
      stun: 0,
      alarm: 0,
      wait: 0,
      lastX: x,
      lastZ: z,
    };
  });

  return { ...rest, guards };
}
export function clear(walls: Cover[], x: number, z: number, r = 0.3) {
  return (
    Math.abs(x) < 12 &&
    z < 7 &&
    z > -53 &&
    !walls.some(
      (w) => Math.abs(x - w.x) < w.w / 2 + r && Math.abs(z - w.z) < w.d / 2 + r,
    )
  );
}
// Slab intersections are shared by the visible torch fan and the detection test.
export function sight(
  walls: Cover[],
  x: number,
  z: number,
  angle: number,
  max: number,
) {
  const dx = Math.cos(angle) || 1e-9,
    dz = Math.sin(angle) || 1e-9;
  let length = max;
  for (const wall of walls) {
    const a = (wall.x - wall.w / 2 - x) / dx,
      b = (wall.x + wall.w / 2 - x) / dx;
    const c = (wall.z - wall.d / 2 - z) / dz,
      d = (wall.z + wall.d / 2 - z) / dz;
    const near = Math.max(Math.min(a, b), Math.min(c, d), 0);
    if (near <= Math.min(Math.max(a, b), Math.max(c, d)))
      length = Math.min(length, near);
  }
  return length;
}
export const range = (r: Pick<Run, "level">) => 3.12 + r.level * 0.28;
export const spread = 0.565;

export function sneak(r: Run, dx: number, dz: number, caught: () => void) {
  const m = r.mission!;
  if (m.smoke > 0) m.smoke--;
  const s = 0.137 / Math.max(1, Math.hypot(dx, dz));
  if (clear(r.walls, r.x + s * dx, r.z)) r.x += s * dx;
  if (clear(r.walls, r.x, r.z + s * dz)) r.z += s * dz;
  for (const g of r.guards) {
    if (g.radio) g.radio--;
    if (m.smoke) g.alarm = 0;
    if (g.stun > 0) {
      g.stun--;
      continue;
    }
    const x = r.x - g.x,
      z = r.z - g.z,
      dist = Math.hypot(x, z);
    const dot = (x * Math.cos(g.angle) + z * Math.sin(g.angle)) / (dist || 1);
    const exposed =
      !m.smoke && dist <= sight(r.walls, g.x, g.z, Math.atan2(z, x), range(r));
    if (dist < 0.89 && dot < -0.28 && exposed && g.alarm < 5 && !r.immune) {
      g.stun = 145;
      g.alarm = 0;
      r.tags++;
      r.bonus += 65;
      r.event = "Stunned +65";
      r.eventTicks = 29;
      continue;
    }
    if (exposed && (dot > Math.cos(spread) || dist < 0.56) && !r.immune) {
      g.alarm++;
      g.lastX = r.x;
      g.lastZ = r.z;
      if (g.alarm === 5 && r.tick >= r.brain.nextBackup) {
        r.brain.nextBackup = r.tick + 150;
        if (chance(r) < 0.57 && dispatch(r, true, g)) {
          r.brain.calls++;
          g.radio = 32;
          r.event = "Backup aa gaya!";
          r.eventTicks = 36;
        }
      }
      if (g.alarm >= 17 - r.level || dist < 0.48) {
        caught();
        g.alarm = 0;
        g.wait = 22;
      }
    } else g.alarm = Math.max(0, g.alarm - 2);
    const detour = g.diversion;
    const goal = detour?.points[detour.index];
    const [tx, tz] = g.alarm
      ? [g.lastX, g.lastZ]
      : goal
        ? [goal.x, goal.z]
        : g.route[g.waypoint];
    if (!g.alarm && detour && detour.hold > 0) {
      const target = detour.watch + 0.42 * Math.sin(detour.hold * 0.085);
      const turn = Math.atan2(
        Math.sin(target - g.angle),
        Math.cos(target - g.angle),
      );
      g.angle += Math.max(-0.12, Math.min(0.12, turn));
      detour.hold--;
      continue;
    }
    const angle = Math.atan2(tz - g.z, tx - g.x);
    const change = Math.atan2(
      Math.sin(angle - g.angle),
      Math.cos(angle - g.angle),
    );
    g.angle += Math.max(-0.15, Math.min(0.15, change));
    if (g.alarm) continue;
    if (g.wait > 0) {
      g.wait--;
      continue;
    }
    const distance = Math.hypot(tx - g.x, tz - g.z);
    if (distance < 0.09) {
      if (detour) {
        detour.index++;
        if (detour.index === Math.ceil(detour.points.length / 2))
          detour.hold = detour.backup ? 25 : 52;
        if (detour.index === detour.points.length) g.diversion = undefined;
        continue;
      }
      g.waypoint = (g.waypoint + 1) % g.route.length;
      g.wait = 8;
      continue;
    }
    if (Math.abs(change) < 0.35) {
      const speed =
        ((0.033 +
          0.007 * r.level +
          Math.min(
            0.014,
            0.0035 * Math.floor((r.initialLevel - 1 + r.floorsCleared) / 4),
          )) *
          (detour?.backup ? 1.49 : detour ? 1.17 : 1)) /
        distance;
      g.x += (tx - g.x) * speed;
      g.z += (tz - g.z) * speed;
    }
  }
  if (r.tick >= r.brain.nextPatrol && !m.smoke && !r.immune) {
    r.brain.nextPatrol = r.tick + 125 + Math.floor(chance(r) * 48);
    if (dispatch(r, false)) r.brain.patrols++;
  }
  r.items = r.items.filter((o) => {
    if (Math.hypot(r.x - o.x, r.z - o.z) > 0.71) return true;
    r.coins += 2;
    return false;
  });
  tasks(r);
  r.won = r.hp > 0 && ready(r) && Math.hypot(r.x, r.z - m.exit) < 1;
  r.points =
    r.floorPoints +
    (r.goal - r.items.length) * 100 +
    r.bonus +
    (r.won ? 240 + r.hp * 50 : 0);
}

// Redirect one nearby warden along an accessible aisle. Routes are
// reversible so the guard can rejoin its original patrol without teleporting.
export function dispatch(r: Run, backup: boolean, caller?: Guard) {
  const b = r.brain,
    m = r.mission!;
  if (r.guards.filter((g) => g.diversion).length >= 2) return false;
  const lane = guess(r);
  let z = backup ? r.z - 1 : r.z - 3.3;
  let x = backup ? r.x + lane * 1.7 : lane * m.half * 0.58;
  let best = 0;
  if (!backup && chance(r) > 0.22) {
    for (const [cell, weight] of Object.entries(b.habits.spots)) {
      const hide = cell.startsWith("h")
        ? cell.slice(1).split("_").map(Number)
        : null;
      const targetX = hide
        ? hide[0] * b.mirror
        : ((+cell % 3) - 1) * b.mirror * m.half * 0.58;
      const side = Math.sign(targetX);
      const center = hide ? hide[1] : 4.5 - Math.floor(+cell / 3) * 3;
      if (center > r.z + 2 || center < r.z - 7 || center > 2.75) continue;
      const score =
        weight + (lane === side ? 3 : 0) - Math.abs(center - r.z) * 0.32;
      if (score > best) {
        best = score;
        x = targetX;
        z = center;
      }
    }
  }
  z = Math.min(2.7, Math.max(m.exit + 1, z));
  const dist = (g: Guard) => Math.hypot(x - g.x, z - g.z);
  const candidates = r.guards.filter(
    (g) =>
      g !== caller &&
      !g.stun &&
      !g.alarm &&
      !g.diversion &&
      dist(g) > 1 &&
      dist(g) < 8.3 &&
      !r.walls.some((w) => w.style >= 6 && (w.z - g.z) * (w.z - z) < 0),
  );
  candidates.sort((a, b) => dist(a) - dist(b));
  for (const g of candidates.slice(0, 2)) {
    const path = routeTo(r.walls, g.x, g.z, x, z, 320);
    const end = path.at(-1);
    if (!end || path.length > 18 || Math.hypot(x - end.x, z - end.z) > 1.8)
      continue;
    // Keep room at corners for the warden's shoulders, including on the way back.
    if (
      !clear(r.walls, g.x, g.z, 0.45) ||
      path.some((p) => !clear(r.walls, p.x, p.z, 0.45))
    )
      continue;
    const points = [
      ...path,
      ...path.slice(0, -1).reverse(),
      { x: g.x, z: g.z },
    ];
    g.diversion = {
      points,
      index: 0,
      hold: 0,
      watch: Math.atan2(r.z - end.z, r.x - end.x),
      backup,
    };
    g.wait = 0;
    if (backup) g.radio = 30;
    return true;
  }
  return false;
}
// Shortest path on a half-unit grid. Route choices become ordinary directional inputs in the replay.
export function routeTo(
  walls: Cover[],
  x: number,
  z: number,
  tx: number,
  tz: number,
  budget = Infinity,
) {
  const queue = [{ x, z, parent: -1 }];
  const seen = new Set<string>();
  let best = queue[0],
    d = Infinity;
  for (let head = 0; head < queue.length && head < budget; head++) {
    const n = queue[head],
      distance = Math.hypot(tx - n.x, tz - n.z);
    if (distance < d) {
      best = n;
      d = distance;
    }
    if (d < 0.29) break;
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [-1, -1],
      [-1, 1],
    ]) {
      const p = {
          x: Math.round(n.x * 2 + dx) / 2,
          z: Math.round(n.z * 2 + dz) / 2,
        },
        k = p.x + "," + p.z;
      if (
        seen.has(k) ||
        !clear(walls, p.x, p.z, 0.39) ||
        !clear(walls, n.x, p.z) ||
        !clear(walls, p.x, n.z)
      )
        continue;
      seen.add(k);
      queue.push({ ...p, parent: head });
    }
  }
  const path = [];
  while (best.parent >= 0) {
    path.push({ x: best.x, z: best.z });
    best = queue[best.parent];
  }
  return path.reverse();
}
export function routeInput(r: Run, path: { x: number; z: number }[]) {
  while (path.length && Math.hypot(path[0].x - r.x, path[0].z - r.z) < 0.12)
    path.shift();
  if (!path.length) return 4;
  const axis = (d: number) => (Math.abs(d) < 0.074 ? 0 : Math.sign(d));
  return 4 + axis(path[0].x - r.x) + 3 * axis(path[0].z - r.z);
}
