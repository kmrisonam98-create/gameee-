import { type Model, cream, red, ink, gold, sides, TAU } from "./kit";
import type { Item } from "../simulation";

export function human(
  m: Model,
  role: "guard" | "runner" | "thief",
  t: number,
  pace: number,
  jump = 0,
) {
  const { push, pop, ball, round, box, tube } = m;
  const guard = role === "guard",
    runner = role === "runner",
    skin = "#ba602f";
  const shirt = guard ? "#c28e4c" : runner ? "#7839e7" : "#ffaf13";
  const pants = guard ? "#5c3c3c" : "#232c58";
  const stride = Math.sin(t * (guard ? 9 : runner ? 15.8 : 14)) * pace,
    bounce = 0.087 * Math.abs(stride) + 0.018 * Math.sin(t * 4);
  for (const s of sides) {
    const swing = s * stride;
    push(
      s * 0.168,
      0.828 + bounce,
      0,
      0,
      -swing * 0.84 - 0.17 - jump * (s > 0 ? 0.85 : 0.08),
    );
    ball(pants, 0, -0.194, 0, 0.328, 0.573, 0.353);
    push(0, -0.378, 0, 0, 0.34 + Math.max(0, -swing) * 0.97 + jump * 0.84);
    ball(pants, 0, -0.165, 0, 0.27, 0.434, 0.29);
    tube(guard ? ink : cream, 0, -0.275, 0, 0.263, 0.145, 0.263);
    push(0, -0.35, 0.071, 0, -0.21);
    round(guard ? ink : red, 0, 0, 0, 0.35, 0.23, 0.52);
    round(guard ? "#312035" : cream, 0, -0.088, 0.018, 0.38, 0.096, 0.56);
    box(cream, 0, 0.013, -0.264, 0.219, 0.061, 0.018);
    box(ink, 0, -0.142, 0, 0.22, 0.025, 0.32);
    pop();
    pop();
    pop();
  }
  push(
    0,
    0.775 + bounce,
    0,
    0,
    runner ? 0.18 : 0.03,
    runner ? stride * 0.069 : 0,
  );
  round(shirt, 0, 0.35, 0, 0.74, 0.83, 0.53);
  round(guard ? ink : shirt, 0, 0.067, 0, 0.75, 0.117, 0.55);
  if (guard) {
    box(gold, 0, 0.071, 0.294, 0.19, 0.108, 0.038);
    box(ink, 0.18, 0.477, 0.274, 0.19, 0.064, 0.043);
  } else {
    ball(shirt, 0, 0.654, -0.092, 0.87, 0.35, 0.67);
    for (const s of sides) {
      round("#312457", 0.245 * s, 0.406, 0, 0.088, 0.748, 0.622);
      box(gold, 0.245 * s, 0.293, 0.326, 0.106, 0.096, 0.048);
    }
    round("#331653", 0, 0.333, -0.336, 0.65, 0.737, 0.329);
    round(runner ? "#ff7542" : "#7431d7", 0, 0.353, -0.413, 0.574, 0.63, 0.257);
    round(runner ? "#fe354b" : "#4f1cba", 0, 0.201, -0.504, 0.53, 0.274, 0.177);
    box("#ffe88b", 0, 0.279, -0.605, 0.425, 0.027, 0.02);
    for (let j = 0; j < 2; j++)
      box(
        "#ffef77",
        j * 0.067 - 0.033,
        0.483 - j * 0.071,
        -0.548,
        0.083,
        0.14,
        0.03,
        0,
        0,
        -0.7,
      );
  }
  for (const s of sides) {
    const swing = s * stride;
    push(
      s * 0.425,
      0.581,
      0,
      0,
      guard && s === -1 ? -1.34 : swing * 0.94,
      s * (0.22 + 1.02 * jump),
    );
    ball(shirt, 0, -0.137, 0, 0.283, 0.417, 0.313);
    tube(guard ? "#91532d" : cream, 0, -0.26, 0, 0.244, 0.065, 0.247);
    push(0, -0.292, 0, 0, guard ? -0.17 : -1.12);
    ball(skin, 0, -0.126, 0, 0.209, 0.426, 0.23);
    ball(skin, 0, -0.316, 0, 0.237, 0.24, 0.262);
    if (guard && s === -1) {
      tube(ink, 0, -0.44, 0, 0.208, 0.469, 0.208);
      tube("#fff488", 0, -0.69, 0, 0.201, 0.062, 0.201);
    }
    pop();
    pop();
  }
  push(
    0,
    1.137,
    0,
    runner ? 0.15 * Math.sin(5 * t) : 0,
    guard ? -0.24 : runner ? -0.19 : -0.34,
  );
  ball(skin, 0, 0, 0, 1.075, 1.055, 1.023);
  for (const s of sides) {
    ball(skin, s * 0.523, -0.044, 0, 0.201, 0.29, 0.239);
    ball("#ff9464", s * 0.552, -0.062, 0.063, 0.126, 0.176, 0.135);
    ball("white", s * 0.195, 0.01, 0.431, 0.34, 0.39, 0.186);
    ball(ink, s * 0.18, 0.047, 0.513, 0.155, 0.233, 0.085);
    ball(cream, s * 0.167, 0.097, 0.56, 0.056, 0.053, 0.013);
    round(
      ink,
      s * 0.2,
      0.24,
      0.414,
      0.302,
      0.082,
      0.078,
      0,
      0,
      s * (guard ? 0.43 : 0.14),
    );
  }
  ball("#d9763b", 0, -0.111, 0.488, 0.174, 0.14, 0.172);
  ball(ink, 0, 0.146, -0.107, 1.127, 0.955, 1.031);
  if (guard) {
    for (const s of sides)
      ball(ink, s * 0.129, -0.192, 0.463, 0.34, 0.15, 0.097, 0, 0, -s * 0.26);
    tube("#855335", 0, 0.395, 0, 1.224, 0.31, 1.209);
    tube("#4f3031", 0, 0.303, 0, 1.23, 0.096, 1.23);
    ball(ink, 0, 0.28, 0.453, 1, 0.082, 0.679);
    ball(gold, 0, 0.4, 0.614, 0.192, 0.172, 0.08);
  } else {
    for (let j = 0; j < 7; j++)
      ball(
        ink,
        0.33 * Math.cos(j * 0.91),
        0.361 + j * 0.019,
        0.32 * Math.sin(j * 0.91),
        0.649,
        0.488,
        0.618,
        0,
        0,
        0.23,
      );
    for (let i = -1; i <= 1; i++)
      ball(
        "#2d1d30",
        i * 0.26,
        0.55 + 0.057 * i,
        0.241,
        0.536,
        0.475,
        0.648,
        0.1,
        0.21,
        0.44,
      );
    ball(ink, 0, -0.246, 0.441, 0.268, 0.194, 0.118);
    ball("#ff7883", 0, -0.278, 0.49, 0.193, 0.072, 0.036);
    if (runner) {
      tube("#ff393f", 0, 0.176, -0.077, 1.154, 0.144, 1.11);
      ball(red, 0.282, 0.17, -0.586, 0.26, 0.205, 0.211);
      for (const s of sides)
        box(
          red,
          0.382 + 0.064 * s,
          0.15 + s * 0.093,
          -0.88,
          0.139,
          0.07,
          0.581,
          s * 0.28 + 0.12 * Math.sin(t * 21),
          -0.31,
        );
    }
  }
  pop();
  pop();
}

function wheels(m: Model, s: number, car: boolean) {
  for (const k of sides)
    if (car || k > 0) {
      m.tube(
        ink,
        s * 0.775,
        0.37,
        k * 0.86,
        0.739,
        0.221,
        0.739,
        0,
        0,
        Math.PI / 2,
      );
      m.tube(
        "#b7c6d5",
        s * 0.889,
        0.37,
        k * 0.86,
        0.41,
        0.046,
        0.41,
        0,
        0,
        Math.PI / 2,
      );
    }
}
export function rickshaw(m: Model, t: number, skin: string, roof?: string) {
  const { ball, box, round, tube, glint } = m,
    yellow = roof ?? "#ffb100",
    black = "#19162b";
  for (const s of sides) wheels(m, s, false);
  tube(ink, 0, 0.36, -1.16, 0.739, 0.24, 0.739, 0, 0, Math.PI / 2);
  round(black, 0, 0.419, 0, 1.65, 0.2, 2.521);
  round(skin, 0, 0.784, 0.16, 1.695, 0.832, 2.307);
  round(skin, 0, 0.82, -0.979, 1.37, 0.788, 0.91);
  round("#363044", 0, 1.204, -1.04, 1.378, 0.928, 0.285);
  round("#5cadd0", 0, 1.573, -1.14, 1.28, 0.78, 0.123);
  round(ink, 0, 1.19, 0.35, 1.534, 0.502, 0.704);
  round("#2b263e", 0, 1.57, 0.46, 1.463, 0.65, 0.277);
  round(yellow, 0, 1.622, 1.144, 1.73, 1.149, 0.36);
  round(yellow, 0, 2.16, 0.04, 1.821, 0.356, 2.542);
  round(roof ?? "#ffca1e", 0, 2.259, 0.042, 1.649, 0.219, 2.35);
  round(black, 0, 1.71, 1.314, 1.231, 0.603, 0.084);
  round("#384263", 0, 1.71, 1.369, 1.105, 0.498, 0.044);
  round("#6c839f", -0.251, 1.76, 1.396, 0.541, 0.352, 0.024);
  round("#6c839f", 0.266, 1.76, 1.396, 0.424, 0.352, 0.024);
  box(cream, 0, 1.259, 1.34, 1.706, 0.056, 0.037);
  box(ink, 0, 1.184, 1.346, 1.702, 0.058, 0.04);
  round(black, 0, 0.462, 1.33, 1.91, 0.159, 0.166);
  round("#bec9c8", 0, 0.524, 1.39, 1.793, 0.041, 0.075);
  for (const s of sides) {
    tube(black, s * 0.73, 1.639, -1, 0.09, 0.94, 0.09);
    round(black, s * 0.72, 1.503, 0.192, 0.104, 1.145, 0.305);
    box(black, s * 0.902, 1.69, -0.894, 0.405, 0.072, 0.064);
    round(ink, s * 1.095, 1.788, -0.884, 0.222, 0.351, 0.137);
    round("#82daf0", s * 1.095, 1.79, -0.797, 0.18, 0.263, 0.05);
    round(black, s * 0.68, 0.877, 1.31, 0.242, 0.47, 0.148);
    round("#ff3048", s * 0.68, 0.939, 1.39, 0.192, 0.228, 0.064);
    box("#ffd541", s * 0.68, 0.75, 1.39, 0.171, 0.079, 0.038);
    glint("#ff4355", s * 0.68, 0.941, 1.438, 0.29, 0.31, 1);
    box("#251d33", s * 0.68, 0.274, 1.148, 0.328, 0.372, 0.09);
    for (let i = 0; i < 6; i++) {
      ball(
        i % 2 ? gold : "#ff5c11",
        s * (0.71 - i * 0.11),
        2.09 + 0.044 * Math.cos(i * 1.11),
        1.348,
        0.131,
        0.122,
        0.127,
      );
    }
    box(
      "#ff394e",
      s * 0.874,
      1.381,
      1.31,
      0.09,
      0.557,
      0.06,
      0.085 * Math.sin(t * 12),
      0,
      s * Math.sin(t * 10) * 0.11,
    );
  }
  for (const y of [0.63, 0.68]) box(black, 0, y, 1.336, 0.628, 0.025, 0.051);
}

import { obstacle } from "./props";
export function object(m: Model, o: Item, t: number, z: number) {
  if (
    !["cow", "hole", "slipper", "coin", "snack", "car", "taxi"].includes(o.kind)
  )
    return obstacle(m, o, z, t);
  const { x, kind } = o;
  const { at, tube, box, ball, round, pool, glint } = m;
  at(x, 0.018, z);
  const size =
    kind === "car"
      ? 2.8
      : kind === "cow"
        ? 2.34
        : kind === "coin"
          ? 0.91
          : 1.39;
  pool("#282034", 0, 0.003, 0, size, size * 1.12);
  switch (kind) {
    case "taxi":
    case "car": {
      const taxi = kind === "taxi",
        front = (o.velocity ?? 0) < 0;
      const color = taxi
        ? gold
        : ["#fb4265", "#0b9db2", "#ff8b0f", "#653db3", "#99d9fa"][o.paint ?? 0];
      at(x, 0.024, z, -o.drift * 0.92);
      if (taxi) {
        round(ink, 0, 1.81, -0.11, 0.727, 0.268, 0.337);
        box(gold, 0, 1.815, 0.071, 0.584, 0.134, 0.065);
      }
      for (const s of sides) wheels(m, s, true);
      round(color, 0, 0.69, 0, 1.879, 0.81, 3.087);
      round("#252c4b", 0, 1.19, -0.19, 1.685, 0.87, 1.893);
      round("#5887b3", 0, 1.32, 0.74, 1.502, 0.552, 0.109, 0.26);
      round(color, 0, 1.663, -0.191, 1.66, 0.191, 1.85);
      round(ink, 0, 0.671, 1.56, 1.03, 0.388, 0.037);
      box(cream, 0, 0.563, 1.584, 0.56, 0.162, 0.063);
      for (const s of sides) {
        round(
          front ? cream : red,
          s * 0.682,
          0.815,
          1.526,
          0.348,
          0.242,
          0.108,
        );
        round(ink, s * 0.946, 1.258, 0.59, 0.19, 0.157, 0.267);
        glint(
          front ? "#fff3bf" : "#ff2541",
          0.69 * s,
          0.812,
          1.603,
          front ? 1.15 : 0.562,
          front ? 0.78 : 0.402,
          1,
        );
        if (
          o.lane !== o.from &&
          o.z < 2 &&
          s === Math.sign((o.lane ?? 0) - (o.from ?? 0)) &&
          Math.sin(t * 19) > 0
        )
          glint("#ffbf1f", 0.84 * s, 0.91, 1.64, 0.984, 0.689, 1);
      }
      break;
    }
    case "cow": {
      at(x, 0.04, z, 0.39 * Math.sin(t * 3), -0.07);
      ball(cream, 0, 0.878, -0.275, 1.46, 1.31, 1.927);
      ball(ink, 0.321, 1.346, -0.312, 0.683, 0.309, 0.878);
      ball(cream, 0, 1.237, 0.567, 1.274, 1.282, 1.268);
      ball("#f58490", 0, 1.021, 1.093, 1.076, 0.598, 0.606);
      for (const s of sides) {
        ball(ink, s * 0.21, 1.12, 1.35, 0.1, 0.1, 0.1);
        ball("white", s * 0.253, 1.464, 1.041, 0.336, 0.35, 0.198);
        ball(ink, s * 0.239, 1.471, 1.117, 0.184, 0.208, 0.081);
        ball(
          "#bb8038",
          s * 0.469,
          1.841,
          0.54,
          0.218,
          0.589,
          0.222,
          0,
          0,
          -s * 0.431,
        );
        ball(
          cream,
          s * 0.682,
          1.432,
          0.635,
          0.569,
          0.257,
          0.274,
          0,
          0,
          s * 0.58,
        );
        for (const f of sides) {
          tube(cream, s * 0.438, 0.43, f * 0.521 - 0.2, 0.263, 0.772, 0.263);
          tube(ink, s * 0.438, 0.092, f * 0.521 - 0.2, 0.304, 0.183, 0.302);
        }
      }
      break;
    }
    case "hole": {
      tube("#e49749", 0, 0.028, 0, 2.062, 0.063, 1.974);
      tube("#211f2d", 0, 0.07, 0, 1.84, 0.07, 1.76);
      tube("#110e23", 0, 0.118, 0, 1.376, 0.03, 1.29);
      for (let i = 0; i < 9; i++)
        ball(
          "#71656b",
          Math.sin(i * 0.7) * 0.87,
          0.156,
          Math.cos(i * 0.7) * 0.827,
          0.283,
          0.171,
          0.246,
        );
      break;
    }
    case "slipper": {
      // Face the player while tumbling so the white straps stay readable.
      at(
        x,
        o.born !== undefined
          ? 1.05 +
              1.83 * Math.min(1, Math.max(0, -z / 15.74)) +
              0.69 * Math.sin(Math.PI * Math.max(0, -z / 15.74))
          : 1.048 + 0.165 * Math.sin(z * 1.2),
        z,
        0.24 * Math.sin(7 * t),
        1.13 + 0.152 * Math.cos(t * 6),
      );
      m.push(0, 0, 0, t * 4 + o.x);
      ball("#d21e35", 0, 0, 0, 1.059, 0.309, 2.036);
      round("#fc2c42", 0, 0.049, 0, 0.922, 0.183, 1.56);
      ball("#ff554b", 0, 0.13, 0, 1, 0.178, 1.946);
      for (const s of sides)
        round(
          cream,
          0.192 * s,
          0.288,
          -0.147,
          0.153,
          0.178,
          1.041,
          0,
          s * 0.407,
        );
      tube(cream, 0, 0.202, -0.583, 0.168, 0.26, 0.168);
      m.pop();
      break;
    }
    case "coin": {
      const y = 0.973 + Math.sin(6 * t + z) * 0.11;
      glint("#ffb01d", 0, y, -0.04, 1.7, 1.7, 1);
      at(x, y, z, 0.86 * Math.sin(t * 5 + z * 0.3), -0.18);
      tube("#f48c00", 0, 0, 0, 1.04, 0.219, 1.04, Math.PI / 2);
      tube("#ffe144", 0, 0, 0.12, 0.935, 0.073, 0.935, Math.PI / 2);
      tube("#ffae00", 0, 0, 0.167, 0.74, 0.058, 0.74, Math.PI / 2);
      round("#fffb98", 0, 0, 0.216, 0.169, 0.56, 0.061, 0, 0, -0.127);
      ball(cream, -0.219, 0.305, 0.161, 0.157, 0.146, 0.097);
      break;
    }
    case "snack": {
      pool("#ffbb47", 0, 0.015, 0, 1.77, 1.68);
      at(
        x,
        0.716 + 0.127 * Math.sin(5 * t + z),
        z,
        0.347 * Math.sin(t),
        -0.47,
        0.141,
      );
      round(red, 0, 0, 0, 0.824, 1.029, 0.425);
      ball(gold, 0, 0, 0.205, 0.698, 0.689, 0.155);
      box(cream, 0, 0.049, 0.295, 0.546, 0.156, 0.049, 0, 0, 0.287);
      for (const s of sides) box(gold, 0, s * 0.523, 0, 0.879, 0.124, 0.333);
      for (let i = 0; i < 3; i++)
        ball(
          "#fff7ac",
          0.49 * Math.sin(t * 2 + (i * TAU) / 3),
          0.71 + 0.136 * Math.sin(4 * t + i),
          0.23,
          0.061,
          0.134,
          0.067,
        );
    }
  }
}
