import { type Model, sides, gold, ink, cream, sign, surface } from "./kit";
import { chapters } from "../routes";

export function stretch(m: Model, auto: boolean, k: number, i: number) {
  const { box, round, leaf, ball, tube, glint, banner } = m;
  const night = k === 3;
  const pink = "#ff338f",
    ice = "#51faff",
    navy = "#242445",
    brick = "#be553d";
  for (const s of sides) {
    const x = 5.36 * s;
    for (let j = 0; j < 8; j++) {
      const z = j * 3 - 10.5;
      box(
        auto ? (j % 2 ? ink : gold) : night ? "#8a376a" : "#cc6d53",
        x,
        0.16,
        z,
        1.15,
        0.32,
        3.06,
      );
      if (auto && k === 1) {
        box(navy, x, 4.26, z, 1, 8.5, 3.11);
        box("#545787", s * 4.885, 3.9, z, 0.18, 7.6, 0.18);
        for (const y of [0.83, 4.65, 7.63])
          box(y === 4.65 ? pink : ice, 4.71 * s, y, z, 0.18, 0.139, 3.09);
        box(ink, 2.6 * s, 8.23, z, 5.4, 0.5, 3.07);
        box(ice, 2.16 * s, 7.91, z, 0.46, 0.22, 2.33);
        for (const y of [1.65, 3])
          box(cream, s * 4.7, y, z, 0.18, 0.3, 1.68, y < 2 ? -0.69 : 0.69);
        glint(ice, 4.64 * s, 1, z, 1.51, 2.44, 1);
      } else if (auto && k === 2) {
        box(cream, x, 0.59, z, 0.78, 0.96, 3.08);
        box("#ee5b43", x, 1.24, z, 0.29, 0.21, 3.08);
        box(cream, x, 1.3, z, 0.21, 1.55, 0.21);
        const h = 11.8 - Math.abs(z) * 0.84;
        box(cream, x, h * 0.5, z, 0.096, h, 0.096);
        box("#ff5429", x, h, z, 0.28, 0.3, 4.05, z < 0 ? -0.699 : 0.699);
        if (j === 4) box("#fb4b46", x, 6, 0, 1.19, 12.5, 0.95);
        if (j % 2 === 0) glint(cream, s * 5.08, 1.26, z, 0.78, 0.79, 1);
      } else if (night) {
        const c = [ice, pink, gold, "#9c63ff"][(i + j + (s === 1 ? 0 : 1)) % 4];
        const h = 7 + ((i * 9 + j * 3) % 8);
        box(j % 2 ? navy : "#493466", 8 * s, h * 0.5, z, 5.45, h, 3.06);
        box(c, s * 5.22, 4.3, z, 0.2, 0.25, 3.1);
        box(ink, s * 5.23, 2, z, 0.15, 3.23, 2.65);
        for (let a = 0; a < 4; a++)
          box(a % 3 ? c : ink, s * 5.2, 5.25 + a * 1.43, z, 0.17, 0.61, 2.38);
        for (let a = 0; a < 3; a++)
          box(
            a === 1 ? c : cream,
            4.994 * s,
            3.45,
            z - 1 + a,
            1.12,
            0.22,
            1,
            0.0,
            -0.38 * s,
          );
        tube(c, 4.79 * s, 2.66, z, 0.53, 0.92, 0.53);
        glint(c, 4.53 * s, 2.61, z, 1.95, 2.26, 1);
      } else if (k === 1) {
        box(brick, x + 1.5 * s, 3.3, z, 3.3, 6.63, 3.06);
        box("#f49655", x, 3.41, z, 0.82, 6.82, 0.53);
        box("#873940", x, 2.24, z + 1.42, 0.86, 3.76, 1.97);
        ball("#873940", x, 4.016, z + 1.42, 0.9, 2, 1.97);
        box(cream, x, 5.76, z, 0.83, 0.22, 3.07);
        box(brick, x, 6.9, z, 1.24, 1.06, 1.51);
        if (j % 4 === 1) {
          tube("#e07149", x, 4, z, 2, 8, 2);
          tube(cream, x, 8, z, 2.37, 0.5, 2.37);
          ball("#ed9c35", x, 8.38, z, 2.16, 2.45, 2.16);
          tube(gold, x, 9.88, z, 0.16, 1.24, 0.16);
        }
      } else {
        box("#4cae70", 8 * s, 0.25, z, 6, 0.49, 3.13);
        round("#159463", x, 0.88, z, 1.4, 1.28, 3.18);
        for (let a = 0; a < 4; a++)
          leaf(
            a % 2 ? pink : cream,
            x - 0.42 * s,
            1.56,
            z - 1.24 + a * 0.8,
            0.49,
            0.53,
            0.45,
          );
        const h = 3.4 + ((j + i) % 3);
        tube("#75412f", x + s, h * 0.5, z, 0.64, h, 0.67);
        for (let a = 0; a < 3; a++)
          leaf(
            ["#148566", "#23b871", (i + j) % 3 ? "#93da41" : "#ff739b"][a],
            x + s * (a === 1 ? -0.46 : 1),
            h + a * 1.16,
            z,
            4.47,
            3.6,
            4.25,
          );
      }
    }
  }
  if (night || (!auto && k === 2)) {
    for (const z of [-8, 4])
      for (let n = -6; n <= 6; n++) {
        const x = n * 0.812,
          y = 6.58 + x * x * 0.051;
        box(ink, x, y, z, 0.92, 0.056, 0.09, 0, 0, x * 0.102);
        if (night) {
          ball(n % 2 ? pink : gold, x, y - 0.44, z, 0.61, 0.88, 0.61);
          glint(n % 2 ? pink : gold, x, y - 0.44, z + 0.27, 1.62, 1.66, 1);
        } else banner(n % 2 ? "#ff4946" : gold, x, y - 0.37, z, 0.74, 0.83, 1);
      }
  }
  if (i % 2 === 0) {
    box(auto ? navy : brick, 0, 6.66, 9, 10.6, 1.46, 0.55);
    for (const s of sides)
      box(auto ? navy : brick, s * 4.86, 3.34, 9, 0.46, 6.68, 0.55);
    surface(
      m.root,
      sign(
        chapters[+auto][k].toUpperCase(),
        auto ? "#143349" : "#932c41",
        auto ? ice : cream,
      ),
      6.67,
      1.3,
      0,
      6.66,
      9.31,
    );
  }
  m.flush();
}
