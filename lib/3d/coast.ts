import * as T from "three";
import {
  type Model,
  cream,
  gold,
  ink,
  paint,
  surface,
  sides,
  red,
} from "./kit";

// The distant skyline remains almost still while the promenade moves past.
export function harbour(scene: T.Scene, m: Model) {
  const sea = paint(256, 256, (c) => {
    const g = c.createLinearGradient(0, 0, 256, 0);
    g.addColorStop(0, "#f3938a");
    g.addColorStop(1, "#289eb5");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 400; i++) {
      c.fillStyle = i % 4 ? "#d7faff52" : "#ffe2a79c";
      c.fillRect(
        Math.random() * 256,
        Math.random() * 256,
        Math.random() * 39,
        0.72,
      );
    }
  });
  sea.wrapT = T.RepeatWrapping;
  sea.repeat.y = 6;
  surface(
    m.root,
    sea,
    82,
    126,
    -45,
    -1.5,
    -36,
    0,
    -Math.PI / 2,
  ).material.transparent = false;
  const { box, at, ball } = m;
  for (let i = 0; i < 31; i++) {
    const x = -36 - Math.sin(i) * 5,
      z = 15 - i * 2.86,
      h = 5 + ((i * 13) % 19);
    const c = ["#756d9f", "#738bc2", "#a179a7", "#5e5996"][i % 4];
    box(c, x, h * 0.5 - 2, z, 3.7, h, 3.1);
    box(c, x, h - 1.6, z, 2, 0.95, 1.9);
    for (let j = 1; j < h - 2; j += 2) {
      box("#fdb879", x + 1.88, j, z, 0.083, 0.37, 2.58);
      box("#8db1cf", x, j, z + 1.58, 3.65, 0.69, 0.046);
    }
  }
  for (const z of [-8, -20, -39]) {
    at(-15 + Math.sin(z) * 6, -1.25, z);
    ball(ink, 0, 0, 0, 1.35, 0.89, 4.06);
    box(cream, 0, 1.99, 0, 0.08, 4, 0.08);
    m.banner(
      z === -8 ? "#ff8a59" : cream,
      0.523,
      1.874,
      0,
      2.53,
      3.86,
      1,
      0,
      0.947,
      Math.PI,
    );
  }
  at();
  m.flush();
}
export function promenade(m: Model, i: number) {
  const { box, tube, ball, leaf, at } = m;
  for (let j = 0; j < 12; j++) {
    const z = 2 * j - 11;
    box("#ede5d3", -6.84, 0.594, z, 0.24, 1, 0.24);
    box("#d77c5c", -6.84, 1.14, z, 0.28, 0.16, 2.01);
    box("#f1c88a", -6.84, 0.58, z, 0.13, 0.097, 2.01);
  }
  for (const z of [-9, 4]) {
    tube(ink, -5.66, 2.71, z, 0.107, 5.42, 0.107);
    tube(gold, -5.66, 0.919, z, 0.195, 1.84, 0.195);
    for (const s of sides) {
      box(ink, -5.66 + s * 0.499, 5.42, z, 1.094, 0.12, 0.153, 0, 0, s * 0.39);
      ball("#fff1a2", -5.66 + s * 0.93, 5.71, z, 0.473, 0.489, 0.482);
    }
  }
  const z = i % 2 === 0 ? -2 : 8;
  at(-6.084, 0.14, z);
  box("#a44f37", 0, 0.477, 0, 0.84, 0.158, 2.18);
  box("#af6039", -0.42, 0.887, 0, 0.121, 0.703, 2.18);
  for (const s of sides) box(ink, 0, 0.249, s * 0.793, 0.712, 0.5, 0.135);
  at();
  if (i % 2 === 0) {
    for (let k = 0; k < 5; k++)
      leaf("#299651", -6.276, 0.542, 8 + k * 0.66, 0.953, 1.153, 0.957);
  }
  if (i === 1) {
    for (const s of sides) {
      box("#efca97", s * 6, 6.5, -1.6, 0.759, 13, 0.874, 0, 0, s * 0.126);
      box(red, s * 5.21, 12.881, -1.6, 0.815, 0.341, 0.915);
      for (let j = -4; j <= 4; j++)
        if (j !== 0) {
          const offset = j * 2.3;
          box(
            cream,
            s * 6.019,
            6.328,
            -1.6 + offset * 0.5,
            0.061,
            Math.hypot(offset, 12.47),
            0.061,
            -Math.atan(offset / 12.47),
          );
        }
    }
    box("#fff1b8", 0, 11.2, -1.6, 11.2, 0.741, 0.91);
  }
}
