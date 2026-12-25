import { type Model, cream, ink, gold, sides } from "./kit";
import type { Cover } from "../stealth";
export function furniture(m: Model, c: Cover, accent: string, index: number) {
  const { at, box, round, tube, ball, pool } = m;
  const w = Math.max(c.w, c.d),
    d = Math.min(c.w, c.d);
  at(c.x, 0, c.z, c.d > c.w ? Math.PI / 2 : 0);
  pool("#100a27", 0, 0.066, 0, w + 1, d + 1);
  switch (c.style) {
    case 0: {
      round("#504586", 0, 0.72, 0, w, 1.44, d);
      for (let i = 0; i < Math.floor(w); i++) {
        const x = i - (Math.floor(w) - 1) * 0.5;
        box("#211d43", x, 0.72, d / 2, 0.94, 1.38, 0.023);
        box("#7465be", x, 0.72, d / 2 + 0.02, 0.88, 1.31, 0.032);
        for (let j = 0; j < 3; j++)
          box(ink, x, 1 + j * 0.1, d / 2 + 0.04, 0.5, 0.048, 0.02);
        box(gold, x - 0.28, 0.62, d / 2 + 0.056, 0.093, 0.25, 0.046);
      }
      box("#978bec", 0, 1.45, 0, w, 0.081, d);
      break;
    }
    case 1: {
      const color = ["#39bbc6", "#ec668d", "#fc935b", "#7477f1"][index % 4];
      round("#352d60", 0, 0.4, 0, w, 0.7, d);
      round(cream, 0, 0.87, 0, w, 0.29, d);
      round(color, w * 0.17, 1, 0, w * 0.65, 0.35, d + 0.04);
      round(cream, -w * 0.295, 1.1, 0, 0.7, 0.29, d * 0.79);
      for (const s of sides) {
        box("#a1584e", w * s * 0.489, 0.74, 0, 0.12, 1.48, d);
        box("#f1a56a", w * s * 0.489, 1.46, 0, 0.15, 0.1, d + 0.04);
        box(cream, w * (0.24 + s * 0.04), 1.183, 0, 0.072, 0.015, d * 0.98);
      }
      break;
    }
    case 2: {
      const n = Math.floor(w / 1.48);
      for (const s of sides)
        box("#5e3032", s * w * 0.36, 0.48, 0, 0.195, 0.94, d * 0.75);
      round("#cc773b", 0, 0.94, 0, w, 0.18, d);
      for (let j = 0; j < n; j++) {
        const x = (j - (n - 1) * 0.5) * 1.42;
        round("#7581ab", x, 1.054, 0, 1.14, 0.066, 0.84);
        tube(cream, x - 0.17, 1.13, 0, 0.64, 0.081, 0.64);
        tube("#ec802e", x - 0.16, 1.177, 0.04, 0.44, 0.075, 0.44);
        tube("#68d7cf", x + 0.327, 1.216, -0.219, 0.239, 0.32, 0.239);
      }
      break;
    }
    case 3: {
      box("#653b40", 0, 0.713, 0, w, 1.43, d);
      for (let j = 0; j < 3; j++) {
        box("#f3a872", 0, 0.15 + 0.62 * j, 0, w + 0.063, 0.128, d + 0.15);
        for (let k = 0; k < Math.floor(w / 0.27) && j < 2; k++) {
          const x = k * 0.27 - w * 0.5 + 0.16;
          box(
            ["#ff6179", "#64dada", "#ffe490", "#8963d2", "#42a490"][
              (j + k + index) % 5
            ],
            x,
            0.44 + 0.62 * j,
            d * 0.5,
            0.242,
            0.42 + (k % 2) * 0.09,
            0.16,
          );
        }
      }
      for (let k = 0; k < 3; k++)
        box(
          k % 2 ? gold : "#3db5c3",
          w * 0.21,
          1.5 + k * 0.088,
          0,
          0.73,
          0.082,
          0.504,
          0,
          k * 0.24,
        );
      break;
    }
    case 4: {
      round("#616686", 0, 0.64, 0, w, 1.26, d);
      box("#a399c1", 0, 1.28, 0, w, 0.13, d);
      for (let j = 0; j < 4; j++)
        box(ink, 0, 0.28 + 0.23 * j, d * 0.5, w * 0.85, 0.11, 0.1);
      for (const s of sides) {
        tube("#292441", w * 0.24 * s, 1.35, 0, 1.15, 0.105, 1.15);
        for (let j = 0; j < 3; j++)
          box(
            "#817ca1",
            w * 0.24 * s,
            1.416,
            0,
            0.99,
            0.027,
            0.126,
            0,
            j * 1.046,
          );
        ball(cream, w * 0.24 * s, 1.45, 0, 0.17, 0.113, 0.17);
      }
      break;
    }
    case 5: {
      box("#292345", 0, 0.79, 0, w, 1.58, d);
      box(accent, 0, 1.602, 0, w, 0.09, d + 0.12);
      for (let j = 0.42; j < w; j += 1.3)
        box("#514c79", j - w / 2, 0.77, 0, 0.76, 1.321, d + 0.053);
    }
  }
}
