import { type Model, sides } from "./kit";
import type { Chase, Deck } from "../bhoot";
const dark = "#140d28",
  hair = "#241438",
  skin = "#cf6c36",
  hoodie = "#ffb510",
  cuff = "#fa5514",
  mint = "#73ffe6",
  ice = "#cefff4";

export function runner(
  m: Model,
  s: Chase,
  t: number,
  moving: boolean,
  ground?: number,
) {
  const { round, ball, tube, push, pop } = m;
  const air = s.grace === 0;
  const stride = moving ? Math.sin(s.age * 0.72) : 0;
  const fail = s.reset && !s.advance && !s.caught ? (15 - s.reset) / 15 : 0;
  const panic = s.caught ? Math.sin(t * 41) * 0.09 : 0;
  const bob = air
    ? 0
    : moving
      ? 0.086 * Math.abs(stride)
      : 0.028 * Math.sin(t * 5);
  const exiting = s.advance ? Math.min(1, s.reset / 12) : 1;
  if (ground !== undefined && s.y >= ground) {
    m.at(s.x, ground + 0.035, 0);
    m.pool("#181031", 0, 0, 0, 1.28 / (1 + 0.23 * (s.y - ground)), 0.62);
  }
  m.at(
    s.x + panic,
    s.y + bob + Math.sin(fail * Math.PI) * 0.58,
    -0.38 * (1 - exiting),
    s.facing * 0.95,
    0,
    -s.facing * (fail * 4.6 + (moving ? 0.16 : 0)),
    0.91 * exiting,
  );
  // A flapping scarf and a swinging school bag trail the runner.
  round("#0e777e", 0, 0.91, -0.31, 0.59, 0.68, 0.39);
  round("#20d2b9", 0, 0.79, -0.53, 0.5, 0.3, 0.12);
  for (let i = 0; i < 5; i++) {
    const sway = Math.sin(7 * t - i * 0.58);
    round(
      i === 4 ? "#ffb03f" : "#ff244f",
      -0.1,
      1.17 - 0.04 * i + 0.034 * i * sway,
      -0.34 - 0.165 * i,
      0.19,
      0.095,
      0.225,
      0.27 * sway,
    );
  }
  for (const k of sides) {
    push(k * 0.157, 0.6, 0, 0, air ? k * 0.96 : k * stride * 0.83);
    round("#31317c", 0, -0.215, 0, 0.245, 0.519, 0.26);
    round("#ff3853", 0, -0.443, 0.077, 0.292, 0.237, 0.444);
    round("#fff8da", 0, -0.543, 0.089, 0.313, 0.096, 0.448);
    pop();
    push(
      k * 0.341,
      1.045,
      0.018,
      0,
      s.caught ? -2.59 : air ? k * 1.17 : -0.43 - k * stride * 1.24,
      k * (air ? 0.75 : 0.23),
    );
    round(hoodie, 0, -0.164, 0, 0.244, 0.441, 0.244);
    tube(cuff, 0, -0.332, 0, 0.244, 0.11, 0.248);
    ball(skin, 0, -0.466, 0.017, 0.237, 0.255, 0.231);
    pop();
  }
  round(hoodie, 0, 0.9, 0, 0.657, 0.69, 0.516);
  round(cuff, 0, 0.59, 0, 0.658, 0.106, 0.524);
  round("#ff2455", 0, 1.176, 0, 0.785, 0.197, 0.625);
  push(0, 1.589, 0, 0, -0.066, -stride * 0.067);
  ball(hair, 0, 0.045, -0.101, 1.091, 1.075, 1.022);
  ball(skin, 0, -0.045, 0.094, 1.068, 0.989, 0.923);
  for (const k of sides) {
    ball(skin, k * 0.528, -0.119, 0.068, 0.23, 0.303, 0.213);
    ball("#fffbe3", k * 0.2, -0.024, 0.51, 0.339, 0.368, 0.149);
    ball(dark, k * 0.21, -0.031, 0.57, 0.181, 0.248, 0.09);
    ball("#fffaff", k * 0.21 + 0.028, 0.036, 0.62, 0.065, 0.065, 0.035);
    round(dark, k * 0.197, 0.189, 0.536, 0.257, 0.065, 0.053, 0, 0, -k * 0.34);
    ball(hair, k * 0.44, 0.263, 0.08, 0.292, 0.542, 0.644, 0, 0, k * 0.42);
  }
  ball("#fd9753", 0, -0.147, 0.558, 0.177, 0.146, 0.133);
  ball(dark, 0, -0.304, 0.483, 0.236, s.caught || air ? 0.193 : 0.123, 0.106);
  ball("#fa5677", 0, -0.338, 0.536, 0.135, 0.05, 0.024);
  // Sculpted side-swept hair.
  for (let j = -1; j <= 1; j++)
    ball(
      hair,
      0.296 * j,
      0.391 + 0.051 * j,
      0.235,
      0.6,
      0.458,
      0.62,
      0,
      0,
      0.35,
    );
  ball("#372049", 0.12, 0.529, 0.28, 0.674, 0.372, 0.501, 0, 0, 0.44);
  m.leaf(hair, 0.352, 0.596, 0.169, 0.31, 0.484, 0.372, 0, 0, -0.69);
  pop();
}

export function ghost(m: Model, s: Chase, t: number) {
  const { ball, round, leaf, glint } = m;
  const bob = 0.12 * Math.sin(5 * t);
  const x = s.ghostX;
  const alarm = s.x - x < 1.48;
  const y = 1.42 + bob + Math.max(0, s.y) * 0.24;
  m.at(x, y, 0, 0.36, 0, -0.12, s.caught ? 1.17 : 1);
  glint("#27dbf6", 0, 0.02, -0.93, 4.31, 4.38, 1);
  ball(ice, 0, 0.18, 0, 1.67, 1.83, 1.46);
  ball("#92faff", -0.126, -0.335, 0, 1.53, 1.31, 1.37);
  for (let i = 0; i < 7; i++) {
    const u = i / 6;
    const w = 1.22 - u;
    ball(
      i < 3 ? "#94ffed" : "#56dadf",
      -0.32 - 1.37 * u,
      -0.59 -
        0.24 * Math.sin(u * 4) +
        u * 0.21 +
        0.14 * u * Math.sin(7 * t - 4 * u),
      -0.05,
      w,
      w * 0.84,
      w * 0.95,
    );
  }
  for (const k of sides) {
    const lean = Math.sin(t * 6 + k);
    ball(
      "#b4fff6",
      k * 0.813,
      -0.295 + lean * 0.135,
      0.279,
      0.425,
      0.466,
      0.829,
      0.4 * lean,
      0,
      -k * 0.2,
    );
    for (let j = -1; j <= 1; j++)
      ball(
        ice,
        k * (0.79 + j * 0.108),
        -0.31 + 0.128 * lean + 0.071 * (1 - Math.abs(j)),
        0.66,
        0.147,
        0.196,
        0.29,
      );
    ball(dark, k * 0.286, 0.28, 0.67, 0.377, 0.47, 0.154, 0, 0, k * 0.39);
    ball(
      alarm ? "#ff3e53" : mint,
      k * 0.269,
      0.268,
      0.753,
      0.108,
      0.173,
      0.044,
    );
    round(dark, k * 0.301, 0.482, 0.705, 0.437, 0.097, 0.092, 0, 0, k * 0.397);
  }
  ball(dark, 0, -0.139, 0.693, 0.574, 0.387 + 0.068 * Math.sin(6 * t), 0.168);
  ball("#ff3c80", 0, -0.25, 0.767, 0.339, 0.122, 0.046);
  for (const k of sides)
    leaf("#fcfff9", k * 0.158, -0.064, 0.781, 0.09, 0.16, 0.064);
  m.at(x, 0, 0);
  for (let j = 0; j < 5; j++) {
    const u = (t * 0.91 + j * 0.21) % 1;
    glint(
      "#79f9ff",
      -1.04 - 1.79 * u,
      1.24 + Math.sin(j * 8.1 + t * 3) * 0.49,
      0,
      0.37 * (1 - u),
      0.56 * (1 - u),
      1,
    );
  }
}

export function gate(m: Model, x: number, t: number, open: boolean) {
  const { box, ball, round, tube, glint } = m;
  m.at(x, 0, -0.68);
  const wall = "#39255a",
    trim = "#8063b6",
    light = open ? "#fff8b3" : "#61ffac";
  glint("#49ffac", 0, 1.47, -0.75, 4.6, 5.22, 1);
  for (const [color, w, h, z] of [
    [wall, 2.55, 2.34, 0],
    [trim, 2.18, 2.22, 0.12],
    [light, 1.96, 2.12, 0.215],
    ["#063d48", 1.693, 2, 0.29],
  ] as const) {
    box(color, 0, h * 0.5, z, w, h, 0.3);
    ball(color, 0, h, z, w, w * 0.89, 0.3);
  }
  for (const k of sides) {
    tube(wall, k * 1.216, 1.136, 0.14, 0.394, 2.288, 0.445);
    for (const y of [0.177, 2.109, 2.321])
      round(trim, k * 1.218, y, 0.16, 0.532, 0.186, 0.52);
    round("#ffc95c", k * 1.229, 1.423, 0.443, 0.132, 0.37, 0.113);
    glint("#ffaf28", k * 1.229, 1.423, 0.53, 0.78, 0.94, 1);
    round(light, k * 0.145, 2.42, 0.52, 0.475, 0.138, 0.084, 0, 0, -k * 0.72);
  }
  glint("#00ffa2", 0, 1.49, 0.496, 1.79, 3.25, 1);
  box(light, 0, 0.059, 0.647, 1.88, 0.118, 1.29);
  for (let i = 0; i < 12; i++) {
    const u = (t * 0.35 + i * 0.261) % 1;
    glint(
      light,
      Math.sin(i * 31.6) * 0.74,
      0.15 + u * 2.15,
      0.617,
      0.093,
      0.187,
      1,
    );
  }
}

export function deck(m: Model, p: Deck) {
  const w = p.right - p.left;
  m.at(p.left + w / 2, p.y, 0);
  m.box("#100c25", 0, -6.22, 0, w, 12, 2.02);
  m.box("#352051", 0, -0.372, 0, w, 0.68, 2.088);
  m.box("#705699", 0, -0.119, 0, w, 0.246, 2.13);
  m.box("#c4b5ff", 0, -0.024, 1.069, w, 0.058, 0.048);
  m.box("#211337", 0, -0.23, 1.061, w, 0.067, 0.045);
  for (let i = 0; i < Math.floor(w / 0.92); i++) {
    const x = (i + 0.5) * 0.92 - w / 2;
    m.box(i % 3 ? "#503471" : "#442868", x, -0.43, 1.06, 0.867, 0.295, 0.073);
    if (i % 3 !== 1)
      m.box("#251544", x + 0.286, -0.79, 1.022, 0.854, 0.305, 0.068);
  }
}
