import { type Model, cream, red, ink, sides, gold } from "./kit";
import { type Item } from "../simulation";
export function obstacle(m: Model, o: Item, z: number, t: number) {
  const { at, round, tube, box, ball, leaf, banner, pool, glint } = m;
  const { kind, x } = o;
  const wood = "#994832",
    sand = "#ffa441",
    teal = "#0cc3bf",
    steel = "#a5c5d7",
    asphalt = "#26243b";
  const wide = ["gap", "turn", "hurdle", "awning"].includes(kind);
  at(wide ? 0 : x, 0.038, z);
  if (!wide) pool("#271c39", 0, 0.027, 0, 2.69, 2.52);
  switch (kind) {
    case "gap":
      box("#22152f", 0, 0, 0, 9.67, 0.073, 2.44);
      box("#0a1222", 0, 0.048, 0, 9, 0.048, 1.74);
      for (let j = -8; j <= 8; j++)
        for (const s of sides)
          box(
            j % 2 ? gold : ink,
            j * 0.551,
            0.071,
            s * 1.147,
            0.54,
            0.056,
            0.235,
            0,
            0.18,
          );
      for (let i = -5; i <= 5; i++)
        glint(
          "#ff641e",
          i * 0.9,
          0.11 + 0.078 * Math.sin(t * 8 + i),
          0,
          0.92,
          0.275,
          1,
        );
      break;
    case "hurdle":
      for (const s of sides) {
        box(ink, 4.15 * s, 0.649, 0, 0.227, 1.32, 0.42);
        box(ink, 4.15 * s, 0.094, 0, 0.537, 0.201, 1.43);
        ball(red, 4.15 * s, 1.333, 0, 0.334, 0.335, 0.33);
      }
      for (let j = -8; j <= 8; j++)
        box(
          j % 2 ? cream : red,
          j * 0.559,
          0.689,
          0,
          0.558,
          0.598,
          0.266,
          0,
          0,
          -0.09,
        );
      for (let i = -1; i <= 1; i++)
        for (const s of sides)
          box(
            ink,
            3 * i + s * 0.195,
            0.696,
            0.158,
            0.501,
            0.101,
            0.061,
            0,
            0,
            -s * 0.48,
          );
      break;
    case "awning":
      for (const s of sides)
        box("#603244", s * 4.58, 1.697, 0, 0.196, 3.4, 0.225);
      for (let j = -9; j <= 9; j++) {
        box(
          j % 2 ? "#bb2771" : "#8a2366",
          j * 0.51,
          2.454,
          0,
          0.514,
          1.708,
          0.479,
        );
        banner(j % 2 ? gold : cream, j * 0.51, 1.555, 0.198, 0.53, 0.392, 1);
      }
      box(gold, 0, 3.28, 0.213, 9.74, 0.102, 0.125);
      for (let i = -1; i <= 1; i++)
        for (const s of sides)
          for (let j = 0; j < 2; j++)
            box(
              "#fffa8b",
              3 * i + s * 0.298,
              2.109 + j * 0.536,
              0.264,
              0.73,
              0.164,
              0.048,
              0,
              0,
              s * 0.57,
            );
      break;
    case "turn": {
      const dir = Math.sign(x);
      for (let j = -3; j <= 3; j++) {
        const pos = j * 1.322;
        if (dir * pos > 1) continue;
        box("#23405d", pos, 0.84, 0, 1.309, 1.681, 0.627);
        for (const s of sides)
          box(
            gold,
            pos,
            0.868 + s * 0.321,
            0.32,
            0.264,
            0.954,
            0.058,
            0,
            0,
            dir * s * 0.662,
          );
      }
      for (const k of [1.31, 4.51]) {
        tube("#1d384a", k * dir, 1.831, 0, 0.174, 3.72, 0.174);
        ball("#49ff99", k * dir, 3.716, 0, 0.32, 0.32, 0.32);
      }
      box("#4bfc93", dir * 2.91, 3.45, 0, 3.38, 0.158, 0.275);
      break;
    }
    case "drum":
      m.push(0, 0.816, 0, 0, t * 6);
      tube("#da3839", 0, 0, 0, 1.579, 1.694, 1.579, 0, 0, Math.PI / 2);
      for (const s of sides) {
        tube(cream, s * 0.47, 0, 0, 1.614, 0.155, 1.614, 0, 0, Math.PI / 2);
        tube(ink, s * 0.811, 0, 0, 1.653, 0.069, 1.653, 0, 0, Math.PI / 2);
      }
      for (let i = 0; i < 6; i++)
        box(
          gold,
          0,
          0.793 * Math.cos(i * 1.047),
          0.793 * Math.sin(i * 1.047),
          0.641,
          0.049,
          0.183,
          i * 1.047,
        );
      m.pop();
      break;
    case "crate":
      round(wood, 0, 0.597, 0, 1.779, 1.214, 1.351);
      for (let i = 0; i < 4; i++)
        box(sand, 0, 0.177 + i * 0.276, 0.682, 1.579, 0.252, 0.092);
      for (const s of sides)
        box(wood, 0, 0.607, 0.75, 1.861, 0.142, 0.147, 0, 0, s * 0.526);
      break;
    case "cart":
      for (const s of sides) {
        tube(ink, 0.818 * s, 0.432, 0, 0.811, 0.197, 0.811, 0, 0, Math.PI / 2);
        box(wood, 0.914 * s, 1.639, 0, 0.105, 2.473, 0.119);
      }
      box(teal, 0, 0.936, 0, 2.146, 0.823, 1.6);
      box(gold, 0, 1.318, 0, 2.264, 0.168, 1.672);
      for (let i = -3; i <= 3; i++) {
        box(i % 2 ? red : cream, i * 0.305, 2.777, 0, 0.31, 0.22, 2.02, 0.15);
        banner(i % 2 ? red : cream, i * 0.305, 2.466, 1.01, 0.309, 0.339, 1);
        for (let k = 0; k < 3; k++)
          leaf(
            [gold, "#6ada4a", red][k],
            i * 0.302,
            1.558,
            k * 0.47 - 0.43,
            0.382,
            0.365,
            0.368,
          );
      }
      break;
    case "cone":
      for (const s of sides) {
        round(ink, s * 0.54, 0.076, 0, 0.842, 0.164, 0.845);
        for (let i = 0; i < 6; i++)
          tube(
            i % 2 ? "#ff5611" : cream,
            0.54 * s,
            0.238 + i * 0.187,
            0,
            0.665 - i * 0.096,
            0.192,
            0.665 - i * 0.096,
          );
      }
      box("#fe5811", 0, 0.693, 0, 2.171, 0.199, 0.18);
      break;
    case "bike":
      m.push(0, 0, 0, -o.drift * 0.94, 0, -o.drift * 1.1);
      for (const s of sides) {
        tube(ink, 0, 0.357, s * 0.666, 0.684, 0.248, 0.684, 0, 0, Math.PI / 2);
        tube(
          steel,
          0,
          0.357,
          s * 0.666,
          0.345,
          0.257,
          0.345,
          0,
          0,
          Math.PI / 2,
        );
        ball(ink, s * 0.233, 0.621, 0, 0.226, 0.666, 0.366);
        round("#f05e31", s * 0.323, 1.138, -0.212, 0.206, 0.687, 0.234, 0.63);
      }
      round(teal, 0, 0.731, 0, 0.657, 0.473, 1.392);
      box(ink, 0, 0.857, -0.591, 1.031, 0.108, 0.102);
      round("#ee562c", 0, 1.235, 0.026, 0.691, 0.787, 0.516, -0.24);
      ball("#40234d", 0, 1.893, -0.163, 0.775, 0.795, 0.791);
      box(cream, 0, 1.967, 0.213, 0.532, 0.087, 0.05);
      box(red, 0, 0.778, 0.754, 0.431, 0.156, 0.094);
      m.pop();
      break;
    case "bus":
    case "truck": {
      const bus = kind === "bus",
        paint = bus ? "#f34c45" : "#1688a8";
      pool("#211b30", 0, 0.025, 0, 3.021, 6.443);
      for (const s of sides)
        for (const f of sides)
          tube(
            ink,
            s * 1.014,
            0.475,
            f * 1.794,
            0.957,
            0.363,
            0.957,
            0,
            0,
            Math.PI / 2,
          );
      round(paint, 0, 0.975, 0, 2.317, 1.218, 5.241);
      round(bus ? cream : sand, 0, 2.101, 0, 2.28, 2.17, 5.16);
      if (bus) {
        for (let i = 0; i < 5; i++)
          box("#243656", 0, 2.264, -2.008 + i, 2.34, 1.06, 0.827);
        round("#283452", 0, 2.274, 2.573, 2.001, 1.054, 0.138);
        box(paint, 0, 1.539, 2.625, 2.18, 0.154, 0.074);
      } else {
        for (let i = -3; i <= 3; i++)
          box(wood, 0, 1.855 + i * 0.319, 2.57, 2.145, 0.087, 0.117);
        box(steel, 0, 1.879, 2.654, 0.077, 2.098, 0.093);
      }
      for (const s of sides) {
        round(ink, 0.94 * s, 0.967, 2.594, 0.313, 0.631, 0.14);
        box(red, 0.94 * s, 1.072, 2.681, 0.23, 0.232, 0.073);
        box(gold, 0.94 * s, 0.837, 2.681, 0.23, 0.129, 0.073);
      }
      box(asphalt, 0, 0.547, 2.632, 2.342, 0.225, 0.158);
      box(gold, 0, 0.892, 2.656, 0.653, 0.229, 0.087);
      break;
    }
  }
}
