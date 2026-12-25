import type { Run } from "./simulation";
import type { Cover } from "./stealth";
type Point = [number, number];
type Plan = {
  name: string;
  half: number;
  length: number;
  accent: string;
  floor: string;
  trim: string;
  furniture: number[][];
  snacks: Point[];
  guards: Point[][];
  gates: [number, number, "card" | "panel", number, number][];
  safe: Point;
};
// The second coordinate in these plans measures progress north from the entrance.
export const floors: Plan[] = [
  {
    name: "Dorm Wing",
    half: 8,
    length: 30,
    accent: "#52eaff",
    floor: "#73669c",
    trim: "#573288",
    furniture: [
      [-4, 2, 3, 1.45, 1],
      [4, 2, 3, 1.45, 1],
      [-2, 6, 1, 2.5, 0],
      [3, 6, 3, 1.35, 1],
      [-4, 13, 3.5, 1.5, 1],
      [2, 13, 1, 2.6, 0],
      [-2, 17, 3.3, 1, 0],
      [5, 17, 2, 1.4, 1],
      [0, 24, 4, 1.6, 1],
      [-5, 24, 1, 2, 0],
      [5, 24, 1, 2, 0],
      [-3, 28, 3, 1.4, 1],
      [4, 28, 3, 1.4, 1],
    ],
    snacks: [
      [-2, 0],
      [-5.5, 8],
      [5, 15],
      [-3, 26],
    ],
    gates: [
      [10, 2, "card", 1, 8],
      [20, -2, "panel", -5, 18],
    ],
    safe: [6, 26],
    guards: [
      [
        [-6.8, 4],
        [6.8, 4],
        [6.8, 8.5],
        [-6.8, 8.5],
      ],
      [
        [6.8, 15],
        [-6.8, 15],
        [-6.8, 11.05],
        [6.8, 11.05],
      ],
      [
        [-6.6, 22],
        [6.6, 22],
        [6.6, 26],
        [-6.6, 26],
      ],
      [
        [-3.75, 4.9],
        [-3.75, 7.22],
      ],
      [
        [1.6, 16.1],
        [1.6, 18.85],
        [-3.8, 18.85],
        [1.6, 18.85],
      ],
    ],
  },
  {
    name: "Mess Hall",
    half: 9,
    length: 38,
    accent: "#ffc443",
    floor: "#965d68",
    trim: "#9f383c",
    furniture: [
      [-4, 3, 5, 1.5, 2],
      [4, 3, 5, 1.5, 2],
      [-5, 8, 3, 1.5, 2],
      [1, 8, 4, 1.5, 2],
      [6, 8, 2, 2, 0],
      [-5, 16, 1.4, 4, 0],
      [-1, 16, 1.4, 4, 2],
      [4, 16, 1.4, 4, 2],
      [-4, 22, 5, 1.4, 2],
      [3, 22, 4, 1.4, 2],
      [-6, 29, 2.5, 1.6, 2],
      [0, 29, 4, 1.6, 2],
      [6, 29, 2.5, 1.6, 2],
      [-4, 34, 1.6, 4, 0],
      [4, 34, 1.6, 4, 0],
      [0, 35, 3, 1, 2],
    ],
    snacks: [
      [5, 1],
      [-3, 10],
      [-7, 18],
      [1, 24],
      [6, 35],
    ],
    safe: [-6, 35],
    gates: [
      [12, -4, "panel", -6, 10],
      [26, 4, "card", 6, 23],
    ],
    guards: [
      [
        [-7.8, 5],
        [7.8, 5],
        [7.8, 1],
        [-7.8, 1],
      ],
      [
        [7.7, 20],
        [-7.7, 20],
        [-7.7, 13],
        [7.7, 13],
      ],
      [
        [-7.8, 24],
        [7.8, 24],
      ],
      [
        [-8, 31],
        [8, 31],
        [8, 37],
        [-8, 37],
      ],
      [
        [-7.8, 6.5],
        [-7.8, 10.6],
        [3.7, 10.6],
        [3.7, 6.5],
      ],
      [
        [1.5, 13.9],
        [1.5, 19.1],
      ],
    ],
  },
  {
    name: "Library Maze",
    half: 10,
    length: 46,
    accent: "#78ffb8",
    floor: "#427678",
    trim: "#174c67",
    furniture: [
      [-6, 4, 1.3, 5, 3],
      [-2, 4, 1.3, 5, 3],
      [3, 4, 1.3, 5, 3],
      [7, 4, 1.3, 5, 3],
      [-5, 10, 5, 1.3, 3],
      [4, 10, 6, 1.3, 3],
      [-5, 17, 5, 1.2, 3],
      [4, 17, 5, 1.2, 3],
      [-6, 23, 1.4, 5, 3],
      [0, 23, 1.4, 5, 3],
      [6, 23, 1.4, 5, 3],
      [-3, 29, 6, 1.2, 3],
      [6, 29, 3, 1.2, 0],
      [-5, 35, 6, 1.3, 3],
      [4, 35, 5, 1.3, 3],
      [-4, 41, 1.5, 5, 3],
      [4, 41, 1.5, 5, 3],
      [0, 42, 3, 1, 2],
    ],
    snacks: [
      [-4, 4],
      [6, 8],
      [7, 19],
      [-3, 25],
      [-6, 37],
      [6, 43],
    ],
    safe: [-8, 23],
    gates: [
      [13, 5, "card", 3, 11.5],
      [32, -4, "panel", -7, 30],
    ],
    guards: [
      [
        [8.7, 8],
        [-8.7, 8],
        [-8.7, 0.5],
        [8.7, 0.5],
      ],
      [
        [8.7, 15],
        [-8.7, 15],
        [-8.7, 19],
        [8.7, 19],
      ],
      [
        [3.2, 20],
        [3.2, 27],
        [-3.2, 27],
        [-3.2, 20],
      ],
      [
        [8.7, 37],
        [-8.7, 37],
        [-8.7, 33.55],
        [8.7, 33.55],
      ],
      [
        [8.5, 45],
        [-8.5, 45],
      ],
      [
        [0.4, 2],
        [0.4, 7],
      ],
      [
        [8.25, 21],
        [8.25, 27.75],
        [-6.7, 27.75],
        [8.25, 27.75],
      ],
      [
        [-2.4, 44],
        [-2.4, 38],
        [2.4, 38],
        [2.4, 44],
      ],
    ],
  },
  {
    name: "Rooftop Relay",
    half: 11,
    length: 54,
    accent: "#ff7ad4",
    floor: "#4f5487",
    trim: "#493277",
    furniture: [
      [-4, 3, 5, 1.8, 4],
      [4, 3, 5, 1.8, 4],
      [-8, 9, 2.5, 2.5, 4],
      [-2, 9, 3, 2, 0],
      [5, 9, 4, 2, 4],
      [-7, 18, 2, 4, 4],
      [0, 18, 3.5, 2.5, 4],
      [6, 18, 1.5, 5, 0],
      [-5, 24, 5, 1.8, 4],
      [4, 24, 5, 1.8, 4],
      [-5, 32, 2, 4, 4],
      [2, 32, 2, 4, 4],
      [8, 32, 1.4, 4, 0],
      [-4, 38, 5, 1.6, 4],
      [5, 38, 5, 1.6, 4],
      [-7, 45, 3, 2.5, 4],
      [0, 45, 4, 2, 0],
      [7, 45, 3, 2.5, 4],
      [-4, 50, 3.5, 2, 4],
      [4, 50, 3.5, 2, 4],
    ],
    snacks: [
      [-7, 1],
      [4, 6],
      [8, 21],
      [-2, 26],
      [-8, 35],
      [2, 40],
      [7, 49],
    ],
    safe: [-8, 50],
    gates: [
      [13, 6, "panel", 8, 11],
      [28, -5, "card", -7, 26],
      [42, 4, "panel", 7, 40],
    ],
    guards: [
      [
        [9.96, 6],
        [-9.96, 6],
        [-9.96, 11.5],
        [9.96, 11.5],
      ],
      [
        [-9.7, 15],
        [9.7, 15],
        [9.7, 22],
        [-9.7, 22],
      ],
      [
        [9.7, 26],
        [-9.7, 26],
      ],
      [
        [9.6, 36],
        [-9.6, 36],
        [-9.6, 29.5],
        [9.6, 29.5],
      ],
      [
        [-9.5, 40],
        [9.5, 40],
      ],
      [
        [9.6, 48],
        [-9.6, 48],
        [-9.6, 52.5],
        [9.6, 52.5],
      ],
      [
        [-5.2, 5],
        [-5.2, 10.6],
        [1.65, 10.6],
        [1.65, 5],
      ],
      [
        [-3.6, 16],
        [-3.6, 21],
        [3.65, 21],
        [3.65, 16],
        [3.65, 21],
        [-3.6, 21],
      ],
      [
        [-1.45, 30.5],
        [-1.45, 35.25],
        [5.4, 35.25],
        [5.4, 30.5],
        [5.4, 35.25],
        [-1.45, 35.25],
      ],
      [
        [-3.7, 43.45],
        [-3.7, 47.1],
        [3.7, 47.1],
        [3.7, 43.45],
        [3.7, 47.1],
        [-3.7, 47.1],
      ],
    ],
  },
];
export type Task = {
  kind: "card" | "panel" | "safe";
  x: number;
  z: number;
  gateX: number;
  gateZ: number;
  done: boolean;
  charge: number;
};
export type Mission = {
  exit: number;
  half: number;
  tasks: Task[];
  checkpoint: Point;
  smoke: number;
  charges: number;
};
export function plan(level: number, seed: number) {
  const f = floors[level - 1],
    s = seed % 2 ? -1 : 1,
    w = f.half;
  const pos = ([x, d]: Point): Point => [x * s, 4 - d];
  const exit = 4 - f.length;
  const walls: Cover[] = f.furniture.map(([x, d, a, b, style]) => ({
    x: x * s,
    z: 4 - d,
    w: a,
    d: b,
    style,
  }));
  // Include exterior walls in collision, path finding and flashlight occlusion.
  for (const side of [-1, 1])
    walls.push({
      x: side * (w + 0.5),
      z: 4 - f.length / 2,
      w: 1,
      d: f.length + 6,
      style: -1,
    });
  for (const z of [6.5, exit - 2.5])
    walls.push({ x: 0, z, w: 2 * w + 2, d: 1, style: -1 });
  const tasks: Task[] = f.gates.map(([d, x, kind, tx, td], i) => {
    const z = 4 - d,
      g = x * s;
    for (const side of [-1, 1]) {
      const edge = side * w,
        door = g + side * 1.8;
      walls.push({
        x: (edge + door) / 2,
        z,
        w: Math.abs(edge - door),
        d: 0.74,
        style: 5,
      });
    }
    walls.push({ x: g, z, w: 3.6, d: 0.54, style: 6 + i });
    return {
      x: tx * s,
      z: 4 - td,
      gateX: g,
      gateZ: z,
      kind,
      done: false,
      charge: 0,
    };
  });
  const [x, z] = pos(f.safe);
  tasks.push({
    x,
    z,
    kind: "safe",
    gateX: x,
    gateZ: z,
    done: false,
    charge: 0,
  });
  const mission: Mission = {
    exit,
    half: w,
    tasks,
    checkpoint: [0, 4.35],
    smoke: 0,
    charges: 2,
  };
  return {
    walls,
    mission,
    spots: f.snacks.map(pos),
    paths: f.guards.map((path) => path.map(pos)),
  };
}
export const ready = (r: Run) =>
  !r.items.length && r.mission!.tasks.every((t) => t.done || t.kind === "safe");
export function objective(r: Run) {
  const m = r.mission!;
  const gate = m.tasks.find((t) => !t.done && t.kind !== "safe");
  const snack = r.items.find((o) => !gate || o.z > gate.gateZ);
  if (snack)
    return { x: snack.x, z: snack.z, label: "Grab snack", color: "#ffcf39" };
  if (gate)
    return {
      ...gate,
      label: gate.kind === "panel" ? "Hack panel" : "Get keycard",
      color: gate.kind === "panel" ? "#51edff" : "#ffd34b",
    };
  return { x: 0, z: m.exit, label: "Reach exit", color: "#aaff60" };
}
export function tasks(r: Run) {
  const m = r.mission!;
  m.tasks.forEach((t, i) => {
    if (t.done) return;
    if (Math.hypot(t.x - r.x, t.z - r.z) > 0.93 || r.immune === 45) {
      t.charge = 0;
      return;
    }
    const time = t.kind === "card" ? 1 : t.kind === "safe" ? 33 : 24;
    t.charge++;
    if (t.charge < time) return;
    t.done = true;
    if (t.kind === "safe") {
      r.coins += 8;
      r.bonus += 200;
      r.event = "Safe cracked! +8 coins";
    } else {
      r.walls = r.walls.filter((w) => w.style !== 6 + i);
      r.bonus += 100;
      r.event = t.kind === "card" ? "Keycard! Gate open" : "Hacked! Gate open";
    }
    r.eventTicks = 42;
  });
  for (const t of m.tasks)
    if (
      t.done &&
      t.kind !== "safe" &&
      r.z < t.gateZ - 0.85 &&
      m.checkpoint[1] > t.gateZ
    )
      m.checkpoint = [t.gateX, t.gateZ - 1];
}
