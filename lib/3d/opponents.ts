import { type Model, ink, gold, cream, red, sides, TAU } from "./kit";
import type { Run, Item } from "../simulation";
import { rickshaw } from "./actors";

export function mummy(m: Model, r: Run) {
  const shot = r.brain.throw;
  if (!shot || r.tick >= shot.end) return;
  const age = r.tick - shot.start,
    after = r.tick - shot.release;
  const bluff = shot.fake && age < 11;
  const target = bluff
    ? shot.aim === 0
      ? -3 * Math.sign(shot.from)
      : 0
    : shot.aim;
  const { at, ball, round, tube, push, pop, pool } = m;
  // The broken ring follows her gaze, including the false start.
  at(target, 0.074, -2.65);
  const radius = 0.88 + 0.08 * Math.sin(age * 0.6);
  for (let j = 0; j < 12; j++) {
    const a = (TAU * j) / 12 + age * 0.05;
    round(
      j % 3 ? red : cream,
      Math.sin(a) * radius,
      0,
      Math.cos(a) * radius,
      0.34,
      0.045,
      0.11,
      0,
      a,
    );
  }
  if (after > 14) return;
  const hand = -Math.sign(shot.from);
  const swing = bluff
    ? Math.sin((Math.PI * age) / 11) * 0.88
    : Math.max(0, Math.min(1, (after + 6) / 6));
  const exit = Math.max(0, after / 14) ** 2;
  const skin = "#e99058",
    pink = "#e41465",
    plum = "#7b155b";
  at(
    shot.from - hand * 6 * exit,
    0.09 + 0.45 * Math.sin(exit * Math.PI),
    -15.74,
    (target - shot.from) * 0.12,
    0,
    0.08 * hand * (1 - 2 * swing),
    1.36,
  );
  pool("#431331", 0, 0.01, 0, 2.35, 1.43);
  for (const s of sides) round(plum, 0.22 * s, 0.09, 0.08, 0.35, 0.18, 0.59);
  tube(pink, 0, 0.56, 0, 0.94, 0.86, 0.79);
  tube(gold, 0, 0.23, 0, 0.965, 0.085, 0.81);
  ball(plum, 0, 1.23, 0, 1.05, 1, 0.76);
  round(pink, 0, 1.24, 0.28, 1.23, 0.44, 0.19, 0, 0, 0.72);
  round(gold, 0, 1.13, 0.38, 1.08, 0.065, 0.06, 0, 0, 0.72);
  ball(gold, 0.28, 1.48, 0.41, 0.18, 0.18, 0.085);
  ball(ink, 0, 2.25, -0.09, 1.42, 1.37, 1.16);
  ball(ink, 0.12, 2.88, -0.28, 0.78, 0.63, 0.75);
  ball(skin, 0, 2.09, 0.14, 1.36, 1.22, 1.12);
  for (const s of sides) {
    ball(ink, s * 0.33, 2.59, 0.38, 0.78, 0.34, 0.52, 0, 0, -s * 0.35);
    ball(gold, s * 0.67, 1.89, 0.18, 0.19, 0.3, 0.14);
    ball(cream, s * 0.252, 2.14, 0.635, 0.365, 0.37, 0.14);
    ball(
      ink,
      s * 0.223 + 0.025 * (target - shot.from),
      2.14,
      0.7,
      0.153,
      0.2,
      0.073,
    );
    round(ink, s * 0.26, 2.32, 0.7, 0.39, 0.085, 0.075, 0, 0, s * 0.33);
  }
  ball(red, 0, 2.4, 0.645, 0.11, 0.125, 0.075);
  ball("#cc7045", 0, 2, 0.683, 0.135, 0.133, 0.12);
  ball(plum, 0, 1.853, 0.62, 0.28, 0.078 + 0.16 * swing, 0.07);
  ball(plum, -hand * 0.53, 1.39, 0, 0.4, 0.47, 0.5);
  ball(skin, -hand * 0.61, 1.17, 0.1, 0.3, 0.52, 0.33, 0, 0, -hand * 0.2);
  ball(gold, -hand * 0.55, 0.98, 0.2, 0.31, 0.12, 0.29);
  push(hand * 0.52, 1.48, 0, 0, -0.43 + 2.42 * swing, -hand * 0.55);
  ball(plum, 0, 0.12, 0, 0.45, 0.54, 0.44);
  tube(skin, 0, 0.55, 0, 0.28, 0.67, 0.3);
  for (const y of [0.68, 0.78]) tube(gold, 0, y, 0, 0.34, 0.064, 0.34);
  ball(skin, 0, 0.91, 0, 0.36, 0.36, 0.36);
  if (after < 0) {
    round(ink, 0, 1.42, 0.035, 0.52, 1.17, 0.14);
    round(red, 0, 1.43, 0.11, 0.5, 1.13, 0.11);
    for (const s of sides)
      round(cream, s * 0.1, 1.54, 0.19, 0.092, 0.48, 0.092, 0, 0, s * 0.46);
  }
  pop();
}

export function racer(m: Model, o: Item, z: number, tick: number) {
  const age = tick - o.born!,
    roof = o.paint ? "#ff389a" : "#00e5da";
  const { at, round, glint, pool } = m;
  at(o.x, 0.045, z, -o.drift * 0.55, 0, -o.drift * 0.12, 0.98);
  pool(ink, 0, 0.015, 0, 2.96, 4.25);
  rickshaw(m, tick / 30, o.paint ? "#591ca4" : "#163877", roof);
  round(ink, 0, 2.49, 1, 2.1, 0.12, 0.42, -0.2);
  for (const s of sides) {
    round(ink, s * 0.62, 2.37, 1, 0.105, 0.29, 0.2);
    round(cream, s * 0.13, 2.39, 0, 0.13, 0.048, 2.32);
    round(ink, s * 0.47, 0.37, 1.33, 0.23, 0.21, 0.34);
    if (age < 28)
      glint(
        "#38faff",
        s * 0.47,
        0.37,
        1.59,
        0.54,
        0.59 + Math.sin(age) * 0.12,
        1,
      );
  }
  round(ink, 0, 0.88, 1.34, 0.94, 0.51, 0.085);
  const signal = Math.sign((o.lane ?? o.from!) - o.from!);
  if (signal && age < 52 && age % 8 < 6) {
    for (const s of sides)
      round(
        "#ffed24",
        0,
        0.88 + s * 0.086,
        1.4,
        0.425,
        0.088,
        0.05,
        0,
        0,
        -signal * s * 0.49,
      );
    glint("#ff9d00", signal * 0.69, 0.78, 1.47, 0.94, 0.91, 1);
  } else {
    for (const s of sides)
      round(roof, 0.155 * s, 0.88, 1.4, 0.12, 0.32, 0.044, 0, 0, -0.34);
  }
}
