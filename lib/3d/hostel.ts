import { floors, ready } from "../floors";
import { furniture } from "./furniture";
import { sight, range, spread } from "../stealth";
import * as T from "three";
import {
  type Model,
  kit,
  ink,
  red,
  cream,
  sides,
  gold,
  sign,
  paint,
  surface,
} from "./kit";
import type { Run } from "../simulation";
function doorway(m: Model, side: number, z: number, num: number, w: number) {
  const { box, round, pool, root, ball, at } = m;
  at(side * w, 0, z, (-side * Math.PI) / 2);
  box("#231d44", 0, 1.64, 0, 2.03, 3.31, 0.201);
  box("#c57c68", 0, 1.53, 0.105, 1.823, 3.063, 0.118);
  box("#823d59", 0, 1.55, 0.174, 1.69, 2.927, 0.059);
  for (const j of [0, 1])
    box("#a14f57", 0, 0.846 + j * 1.25, 0.207, 1.294, 1.029, 0.044);
  round(gold, 0.56, 1.34, 0.251, 0.305, 0.094, 0.144);
  box(ink, 0, 0.02, 0.622, 1.708, 0.043, 0.684);
  box("#e59b50", 0, 0.044, 0.646, 1.631, 0.021, 0.559);
  box("#fff782", 0, 3.345, 0.137, 1.299, 0.156, 0.173);
  pool("#ef9a4f", 0, 0.065, 0.559, 2.647, 1.762);
  surface(
    root,
    sign(String(num), "#372548", "#ffebba"),
    1.066,
    0.504,
    side * (w - 0.27),
    2.373,
    z,
    (-side * Math.PI) / 2,
  );
  for (const s of sides) {
    ball("#ffaa70", s * 0.873, 3.354, 0.232, 0.15, 0.16, 0.17);
  }
}
export function dorm(scene: T.Scene, assets: ReturnType<typeof kit>, run: Run) {
  scene.background = new T.Color("#161634");
  scene.fog = new T.FogExp2("#29225e", 0.017);
  const m = assets.group(scene);
  const { box, at, tube, round, root, leaf, pool, glint } = m;

  const f = floors[run.level - 1],
    mission = run.mission!,
    roof = run.level === 4;
  const w = f.half,
    depth = f.length + 4,
    mid = 4 - f.length / 2,
    back = mission.exit - 2;
  const map = paint(1024, 2048, (c) => {
    c.fillStyle = ink;
    c.fillRect(0, 0, 1024, 2048);
    const a = 1024 / (w * 2),
      b = 2048 / depth;
    for (let i = 0; i < w * 2; i++)
      for (let j = 0; j < depth; j++) {
        c.fillStyle = f.floor;
        c.fillRect(a * i, b * j, a - 0.92, b - 1);
        c.fillStyle = (i + j) % 2 ? "#ffffff0c" : "#1c093321";
        c.fillRect(a * i, b * j, a, b);
      }
    // A carpet leads from gate to gate.
    let x = 512,
      y = 2048;
    for (const t of [
      ...mission.tasks.filter((t) => t.kind !== "safe"),
      { gateX: 0, gateZ: mission.exit },
    ]) {
      const end = 512 + t.gateX * a,
        ey = (t.gateZ - back) * b;
      for (const [width, color] of [
        [1.97, f.trim],
        [1.77, f.accent],
        [1.7, f.trim],
      ] as const) {
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x, (y + ey) / 2);
        c.lineTo(end, (y + ey) / 2);
        c.lineTo(end, ey);
        c.lineWidth = width * a;
        c.strokeStyle = color;
        c.stroke();
      }
      x = end;
      y = ey;
    }
    c.fillStyle = "#ffffff74";
    c.font = "bold 71px sans-serif";
    c.textAlign = "center";
    for (let j = 3; j < depth - 3; j += 8) c.fillText("⌃", 512, j * b);
    for (const side of sides) {
      const x = side < 0 ? 0 : 1024;
      const g = c.createLinearGradient(x, 0, x - side * a * 2, 0);
      g.addColorStop(0, "#140d36cc");
      g.addColorStop(1, "#15042d00");
      c.fillStyle = g;
      c.fillRect(x, 0, -side * a * 2, 2048);
    }
  });
  const ground = surface(
    root,
    map,
    w * 2,
    depth,
    0,
    0,
    mid,
    0,
    -Math.PI / 2,
    true,
  );
  ground.material.transparent = false;
  box("#251a4b", 0, -0.53, mid, w * 2 + 0.85, 1, depth + 0.48);
  box(f.accent, 0, -0.08, 6, w * 2, 0.13, 0.16);
  for (const side of sides) {
    at();
    const h = roof ? 1.18 : 3.55;
    box("#37315d", side * (w + 0.32), h / 2, mid, 0.62, h, depth);
    box(f.accent, side * (w + 0.24), h, mid, 0.91, 0.121, depth);
    box(f.trim, w * side, 0.36, mid, 0.13, 0.72, depth);
    for (let j = 0; j < depth / 4; j++) {
      const z = 3.5 - j * 4;
      if (!roof && z >= back + 1.5) {
        if (j % 2 === 0)
          doorway(m, side, z, run.level * 100 + j + (side === 1 ? 21 : 1), w);
        else {
          at(side * w, 0, z, (-side * Math.PI) / 2);
          box(ink, 0, 1.96, 0, 2.9, 2.41, 0.14);
          for (const s of sides)
            box("#658acf", s * 0.68, 1.94, 0.091, 1.22, 2.13, 0.059);
          box("#8a8cbd", 0, 0.889, 0.204, 3, 0.129, 0.362);
          box("#ffcf89", 0, 2.75, 0.15, 1.27, 0.081, 0.056);
        }
        at();
      }
      box(ink, side * (w - 0.123), h * 0.71, z + 1.58, 0.31, 0.78, 0.35);
      box(cream, side * (w - 0.303), h * 0.71, z + 1.58, 0.22, 0.62, 0.28);
      glint(f.accent, side * (w - 0.44), h * 0.71, z + 1.58, 1.8, 1.8, 1);
      pool(f.accent, side * (w - 0.75), 0.042, z + 1.58, 2.96, 3.83);
    }
  }
  // Silhouettes and lit windows below the cutaway.
  for (const side of sides)
    for (let i = 0; i < Math.ceil(depth / 5); i++) {
      const x = side * (w + 3.63 + (i % 3) * 0.82),
        z = 4 - 5 * i,
        y = -1 - (((i + side + 2) * 7) % 6);
      box("#211d45", x, y - 6, z, 5, 12, 4.8);
      box("#514577", x, y, z, 5.11, 0.23, 4.91);
      box("#322550", x, y + 0.5, z, 2.48, 0.94, 2.67);
      for (let j = 0; j < 4; j++)
        for (let n = 0; n < 3; n++)
          box(
            (j + n + i) % 3 ? "#645696" : "#ffb25c",
            x - side * 2.5,
            y - 1 - j * 1.51,
            z + 1.33 - n * 1.4,
            0.081,
            0.79,
            0.81,
          );
    }
  box("#25204b", 0, 1.72, back - 0.19, w * 2, 3.44, 0.416);
  box(f.accent, 0, 3.4, back, w * 2, 0.124, 0.16);
  for (const side of sides) {
    box("#323359", side * 1.1, 1.471, back + 0.165, 2.14, 2.95, 0.27);
    for (let j = 3.6; j < w - 0.7; j += 2.8) {
      box("#19163b", side * j, 1.77, back + 0.18, 2.45, 2.44, 0.28);
      box("#6a73be", side * j, 1.77, back + 0.326, 2.23, 2.26, 0.03);
      box(ink, side * j, 1.77, back + 0.35, 0.07, 2.34, 0.06);
    }
  }
  surface(
    root,
    sign("EXIT  ↑", "#201734", "#fff08c"),
    3.18,
    0.91,
    0,
    2.54,
    back + 0.37,
  );
  m.flush();
  const pieces = assets.group(scene);
  run.walls.forEach((c, i) => {
    if (c.style >= 0 && c.style <= 5) furniture(pieces, c, f.accent, i);
  });
  pieces.flush();
  const interact = mission.tasks.map((t) => {
    const prop = assets.group(scene),
      { box, round, tube, pool, glint } = prop;
    const card = t.kind === "card",
      safe = t.kind === "safe",
      color = card ? "#ffd63f" : safe ? "#ff70f1" : "#40ffff";
    prop.root.position.set(t.x, 0, t.z);
    pool(color, 0, 0.06, 0, 2.78, 2.78);
    glint(color, 0, 0.65, 0, 2.33, 2.33, 1);
    if (card) {
      round(gold, 0, 1.05, 0, 1.18, 0.813, 0.125);
      box(ink, 0, 1.269, 0.07, 1.107, 0.166, 0.026);
      box(cream, -0.249, 0.933, 0.071, 0.322, 0.272, 0.026);
      for (let j = 0; j < 2; j++)
        box(ink, 0.183, 1.008 - j * 0.14, 0.076, 0.379, 0.061, 0.035);
    } else {
      round("#202141", 0, 0.623, 0, 1.31, 1.253, 0.899);
      round(color, 0, 0.87, 0.432, 1.124, 0.553, 0.082);
      if (safe) {
        tube(ink, 0, 0.66, 0.525, 0.555, 0.171, 0.555, Math.PI / 2);
        tube(gold, 0, 0.66, 0.632, 0.282, 0.085, 0.282, Math.PI / 2);
      } else
        for (let j = 0; j < 3; j++)
          box(
            ink,
            -0.124,
            0.74 + j * 0.123,
            0.487,
            0.638 - j * 0.122,
            0.067,
            0.02,
          );
      for (let j = 0; j < 3; j++)
        box(color, j * 0.3 - 0.3, 0.335, 0.473, 0.142, 0.128, 0.053);
    }
    surface(
      prop.root,
      sign(card ? "KEYCARD" : safe ? "SAFE +8" : "HACK", "#26194b", color),
      1.94,
      0.57,
      0,
      1.96,
      0,
    );
    prop.flush();
    const gate = assets.group(scene);
    if (!safe) {
      gate.root.position.set(t.gateX, 0, t.gateZ);
      for (const s of sides) {
        gate.box(ink, s * 1.73, 1, 0, 0.27, 2, 0.745);
        gate.box("#fc4668", s * 1.733, 1.947, 0, 0.34, 0.224, 0.815);
      }
      for (let j = 0; j < 4; j++)
        gate.box("#ff2245", 0, 0.25 + 0.41 * j, 0, 3.37, 0.069, 0.15);
      gate.glint("#ff1648", 0, 0.874, 0, 4.44, 2.65, 1);
      surface(
        gate.root,
        sign(card ? "NEED CARD" : "LOCKED", "#941f49", cream),
        2.3,
        0.606,
        0,
        1.612,
        0.175,
      );
    }
    gate.flush();
    return { prop: prop.root, gate: gate.root, t };
  });
  const escape = new T.Group();
  root.add(escape);
  const ring = new T.Mesh(
    new T.RingGeometry(0.84, 1.144, 32),
    new T.MeshBasicMaterial({ color: 0x81ff53, side: T.DoubleSide }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(0, 0.088, mission.exit);
  escape.add(ring);
  surface(
    escape,
    sign("OPEN", "#124634", "#afff52"),
    2.62,
    0.873,
    0,
    1.46,
    back + 0.39,
  );
  const blue = new T.PointLight(f.accent, 26, 10),
    pink = new T.PointLight(0xff74b6, 16, 9);
  scene.add(blue, pink);
  const rays = 32;
  const views = run.guards.map(() => {
    const geometry = new T.BufferGeometry();
    const p = new T.BufferAttribute(new Float32Array((rays + 2) * 3), 3);
    geometry.setAttribute("position", p);
    geometry.setIndex(
      Array.from({ length: rays }, (_, i) => [0, i + 1, i + 2]).flat(),
    );
    const beam = new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({
        color: 0xffd53c,
        transparent: true,
        opacity: 0.62,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    );
    beam.frustumCulled = false;
    scene.add(beam);
    return { beam, p };
  });
  let drawnTick = -1;
  return () => {
    if (drawnTick === run.tick) return;
    drawnTick = run.tick;
    escape.visible = ready(run);
    blue.position.set(run.x - 2, 3.71, run.z - 2.92);
    pink.position.set(run.x + 3.7, 3.8, run.z + 1.47);
    for (const { t, prop, gate } of interact) {
      prop.visible = !t.done;
      gate.visible = !t.done;
      if (t.kind === "card")
        prop.position.y = 0.132 * Math.sin(run.tick * 0.13);
      if (t.charge && !t.done) prop.rotation.y = 0.071 * Math.sin(run.tick);
    }
    ring.scale.setScalar(1 + 0.13 * Math.sin(run.tick * 0.2));
    views.forEach(({ beam, p }, i) => {
      const g = run.guards[i];
      beam.visible = !g.stun && Math.abs(g.z - run.z) <= 19;
      beam.material.opacity = mission.smoke ? 0.17 : 0.62;
      if (!beam.visible) return;
      beam.material.color.set(
        g.alarm
          ? "#ff284f"
          : g.diversion?.backup
            ? "#ff9740"
            : g.diversion?.hold
              ? "#ffa94d"
              : "#ffda44",
      );
      beam.position.set(g.x, 0.096, g.z);
      for (let j = 0; j <= rays; j++) {
        const a = g.angle + spread * ((2 * j) / rays - 1);
        const d = sight(run.walls, g.x, g.z, a, range(run));
        p.setXYZ(j + 1, d * Math.cos(a), 0, d * Math.sin(a));
      }
      p.needsUpdate = true;
    });
  };
}
