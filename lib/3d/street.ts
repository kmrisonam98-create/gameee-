import * as T from "three";
import { stretch } from "./districts";
import { harbour, promenade } from "./coast";
import {
  type Model,
  kit,
  paint,
  sign,
  surface,
  cream,
  gold,
  red,
  ink,
  sides,
  TAU,
} from "./kit";

const fronts = [
  "#fc8c66",
  "#48cec2",
  "#ffcb56",
  "#ff799d",
  "#9f83ff",
  "#f5a442",
  "#77c5fe",
  "#f47750",
];
const stores = [
  ["BOMBAY", "ICE CREAM  •  SINCE 1986"],
  ["CHAI CLUB", "ADRAK  •  MASALA"],
  ["GULLY KICKS", "SNEAKER STORE"],
  ["LASSI", "PUNJABI STYLE"],
  ["POP MART", "OPEN 24 HOURS"],
  ["BIRYANI", "DUM SPECIAL"],
  ["KHELPOP", "GAMES ARCADE"],
  ["KULFI", "FRESH MALAI"],
];
function roadTexture(auto: boolean) {
  const map = paint(1024, 1024, (c) => {
    c.fillStyle = auto ? "#626780" : "#df9672";
    c.fillRect(0, 0, 1024, 1024);
    if (!auto) {
      for (let i = 0; i < 16; i++)
        for (let j = -1; j < 8; j++) {
          c.fillStyle = ["#eead7c", "#ffbb88", "#f9b580", "#f3a978"][
            (i * 3 + j * j) % 4
          ];
          c.fillRect(j * 128 + (i % 2) * 64, 64 * i, 126, 62);
        }
    }
    for (let i = 0; i < 75000; i++) {
      c.fillStyle = i % 2 ? "#ffffff1b" : "#12062724";
      c.fillRect(
        Math.random() * 1024,
        Math.random() * 1024,
        Math.random() * 3,
        Math.random() * 5,
      );
    }
    for (const s of sides) {
      const a = c.createLinearGradient(512 + 512 * s, 0, 512 + s * 270, 0);
      a.addColorStop(0, "#1a09397d");
      a.addColorStop(1, "#1a093900");
      c.fillStyle = a;
      c.fillRect(0, 0, 1024, 1024);
      c.fillStyle = auto ? "#ffe27c" : "#ffe1a0";
      c.fillRect(506 + s * 452, 0, 10, 1024);
      if (auto) {
        c.fillStyle = "#f8f1e3";
        for (let i = 0; i < 3; i++) c.fillRect(506 + s * 154, i * 341, 12, 174);
      } else {
        c.fillStyle = "#ce7242";
        for (let i = 0; i < 24; i++) c.fillRect(505 + 420 * s, i * 43, 18, 24);
      }
    }
  });
  map.wrapT = T.RepeatWrapping;
  map.repeat.y = 14;
  return map;
}

function sky(scene: T.Scene, auto: boolean) {
  const geo = new T.SphereGeometry(146, 40, 24);
  const positions = geo.getAttribute("position"),
    colors = [];
  for (let i = 0; i < positions.count; i++) {
    const f = Math.max(0, positions.getY(i) / 146);
    const c = new T.Color(auto ? 0xffb267 : 0xffe5ab)
      .lerp(new T.Color(auto ? 0xff8596 : 0x65d8ff), Math.min(1, f * 5.5))
      .lerp(new T.Color(auto ? 0x7053cc : 0x3872e5), Math.min(1, f * 1.45));
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  scene.add(
    new T.Mesh(
      geo,
      new T.MeshBasicMaterial({
        side: T.BackSide,
        vertexColors: true,
        fog: false,
      }),
    ),
  );
  const sun = paint(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 126);
    g.addColorStop(0, "#fffef4");
    g.addColorStop(0.23, "#fffdee");
    g.addColorStop(0.25, "#ffefacbb");
    g.addColorStop(1, "#ffefac00");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
  const m = surface(
    scene,
    sun,
    auto ? 72 : 44,
    auto ? 72 : 44,
    auto ? -19 : -11,
    auto ? 12 : 18,
    -89,
  );
  m.material.fog = false;
  m.material.depthWrite = false;
  return m;
}
function palm(m: Model, x: number, z: number, height: number) {
  const { push, pop, tube, leaf, ball } = m;
  push(x, 0, z, 0, 0, x > 0 ? 0.08 : -0.08);
  tube("#985239", 0, height * 0.5, 0, 0.24, height, 0.24);
  for (let j = 0; j < 6; j++)
    tube("#673f3f", 0, height - j * 0.42, 0, 0.26, 0.08, 0.26);
  for (let j = 0; j < 9; j++) {
    push(0, height, 0, (TAU * j) / 9, 0, 0.16 + (j % 3) * 0.17);
    const shade = ["#66c738", "#0ba565", "#158969"][j % 3];
    leaf(shade, 0.94, 0, 0, 2.4, 0.32, 0.86);
    leaf(shade, 2.06, -0.38, 0, 1.55, 0.25, 0.62, 0, 0, -0.74);
    pop();
  }
  for (const s of sides)
    ball("#924b28", s * 0.26, height - 0.23, 0.28, 0.48, 0.55, 0.48);
  pop();
}

function shop(m: Model, side: number, z: number, index: number, auto: boolean) {
  const { at, push, pop, box, leaf, tube, ball, round, root } = m;
  const shade = fronts[index % 8],
    accent = fronts[(index + 3) % 8],
    dark = "#273557";
  const h = 7.4 + ((index * 7) % 4) * 1.36;
  // Local +Z faces into the street.
  at(side * 7.65, 0, z, (-side * Math.PI) / 2);
  box(shade, 0, h / 2, -2.9, 8, h, 5.8);
  box(cream, 0, h, -2.9, 8.14, 0.26, 6.2);
  box(shade, 0, h + 0.35, -0.06, 8, 0.54, 0.22);
  box("#593648", 0, 0.32, 0.05, 8, 0.58, 0.18);
  box("#393250", 0, 1.59, 0.09, 6.74, 2.7, 0.18);
  box("#372235", 0, 0.8, 0.33, 6.7, 1.2, 0.5);
  box(cream, 0, 1.45, 0.43, 6.9, 0.17, 0.7);
  for (let j = -2; j <= 2; j++) {
    box("#766085", j * 1.25, 2.1, 0.15, 0.985, 1, 0.08);
    for (let k = 0; k < 3; k++)
      box(
        fronts[(index + j + 8 + k) % 8],
        j * 1.25 + (k - 1) * 0.24,
        1.72,
        0.6,
        0.17,
        0.39,
        0.17,
      );
  }
  box("#2a2648", 0, 3.59, 0.16, 6.72, 1.35, 0.31);
  const text = stores[index % 8];
  const board = surface(
    root,
    sign(
      text[0],
      ["#eb385a", "#006c78", "#6638ca", "#eb5421"][index % 4],
      "#fff7d8",
      text[1],
    ),
    6.59,
    1.24,
    side * 7.31,
    3.62,
    z,
    (-side * Math.PI) / 2,
  );
  board.renderOrder = 1;
  for (let i = 0; i < 12; i++) {
    const x = (i - 5.5) * 0.59,
      c = i % 2 ? cream : accent;
    box(c, x, 2.72, 0.85, 0.59, 0.13, 1.64, 0.29);
    box(c, x, 2.32, 1.6, 0.59, 0.37, 0.09);
  }
  for (const s of sides) {
    const x = s * 1.9;
    box(cream, x, 5.68, 0.09, 1.81, 2.52, 0.3);
    box(dark, x, 5.68, 0.25, 1.56, 2.27, 0.11);
    for (const f of sides) {
      box("#5887a6", x + f * 0.35, 5.72, 0.313, 0.61, 2.04, 0.06);
      box(accent, x + f * 1.06, 5.71, 0.21, 0.44, 2.24, 0.14);
    }
    box(cream, x, 6.94, 0.28, 2.57, 0.17, 0.69);
    if (h > 8.5)
      for (let i = 0; i < 2; i++) {
        box(cream, x + (i - 0.5) * 1.3, h - 1.0, 0.04, 1.13, 1.42, 0.2);
        box(dark, x + (i - 0.5) * 1.3, h - 1, 0.16, 0.98, 1.26, 0.1);
      }
  }
  box(cream, 0, 4.38, 0.52, 7.7, 0.22, 1.13);
  for (let i = -10; i <= 10; i++)
    box(dark, i * 0.36, 4.92, 0.99, 0.043, 1, 0.05);
  box(dark, 0, 5.42, 0.99, 7.36, 0.09, 0.09);
  for (const s of sides) {
    box("#bc5837", s * 2.82, 4.62, 0.74, 0.91, 0.41, 0.45);
    for (let k = -1; k <= 1; k++) {
      leaf("#289350", s * 2.82 + k * 0.32, 4.99, 0.77, 0.64, 0.68, 0.67);
      ball("#ff6178", s * 2.82 + k * 0.33, 5.19, 1, 0.25, 0.25, 0.25);
    }
  }
  if (index % 2) {
    tube("#313857", 1.5, h + 0.8, -1.7, 1.91, 1.6, 1.91);
    for (let j = 0; j < 3; j++)
      tube("#232543", 1.5, h + 0.3 + j * 0.58, -1.7, 1.97, 0.06, 1.97);
  } else {
    box("#ffb964", -1.4, h + 0.8, -1.1, 2.6, 1.6, 2.25);
    box(cream, -1.4, h + 1.6, -1.1, 2.83, 0.12, 2.48);
  }
  // Shopkeeper, pavement and a street fruit cart.
  push(-1.6, 0, 0.26);
  ball("#bb643c", 0, 1.97, 0, 0.57, 0.63, 0.6);
  ball(ink, 0, 2.16, 0, 0.63, 0.39, 0.67);
  ball("#f0544b", 0, 1.42, 0, 0.72, 0.85, 0.47);
  pop();
  if (index % 3 !== 1) {
    push(1.24, 0, 2.04);
    for (const dx of sides)
      for (const dz of sides)
        tube(ink, dx * 0.9, 0.4, dz * 0.45, 0.72, 0.12, 0.72, Math.PI / 2);
    box("#20a6af", 0, 0.93, 0, 2.59, 0.59, 1.13);
    box(gold, 0, 1.23, 0, 2.7, 0.12, 1.25);
    for (let j = 0; j < 18; j++)
      leaf(
        [red, gold, "#80cc39"][Math.floor(j / 6)],
        ((j % 6) - 2.5) * 0.37,
        1.39,
        Math.floor(j / 6) * 0.33 - 0.35,
        0.39,
        0.36,
        0.39,
      );
    pop();
  } else {
    for (const s of sides) {
      push(1.9 * s, 0, 1.65);
      tube("#c85c3b", 0, 0.36, 0, 0.82, 0.72, 0.82);
      leaf("#48b747", 0, 1.04, 0, 1.18, 1.19, 1.18);
      pop();
    }
  }
  at();
  if (index % 2 === 0) palm(m, side * 5.84, z - 3.1, auto ? 6.8 : 5.4);
  else {
    const p = side * 5.52;
    tube(dark, p, 2.58, z - 3.58, 0.115, 5.16, 0.115);
    tube(ink, p, 0.61, z - 3.58, 0.24, 1.22, 0.24);
    box(
      dark,
      p - side * 0.49,
      5.12,
      z - 3.58,
      1.08,
      0.12,
      0.14,
      0,
      0,
      -0.24 * side,
    );
    round(dark, p - side * 1.31, 5.26, z - 3.58, 0.93, 0.21, 0.43);
    box("#fff6af", p - side * 1.31, 5.14, z - 3.58, 0.84, 0.04, 0.34);
  }
  if (index % 3 === 1) {
    // Road-facing shop blade.
    box("#2b2647", side * 6.99, 5.88, z + 2.72, 1.34, 2.48, 0.23);
    surface(
      root,
      sign(index % 2 ? "POP" : "TEA", "#fe345b", "#fff6b2"),
      1.3,
      1,
      side * 6.99,
      5.9,
      z + 2.86,
    );
  }
}

function district(m: Model, index: number, auto: boolean) {
  const { box, tube, banner, ball } = m;
  for (const s of sides) {
    box("#e7b796", s * 6.4, 0.04, 0, 2.94, 0.35, 24);
    for (let j = 0; j < 24; j++)
      box(
        j % 2 ? (auto ? gold : cream) : auto ? ink : red,
        s * 4.99,
        0.13,
        j - 11.5,
        0.33,
        0.33,
        1,
      );
    if (auto && s === -1) {
      promenade(m, index);
      continue;
    }
    for (let j = -1; j <= 1; j++)
      shop(
        m,
        s,
        8 * j,
        ((index * 3 + j + 1) * 7 + (s === 1 ? 3 : 0)) % 12,
        auto,
      );
    for (let j = 0; j < 2; j++)
      box(
        "#332f4e",
        s * (5.65 + j * 0.45),
        5.7 + j * 0.41,
        0,
        0.033,
        0.033,
        24,
      );
  }
  for (let row = 0; row < (auto ? 0 : 2); row++) {
    const z = row * 11 - 6;
    for (let i = -10; i <= 10; i++) {
      const x = i * 0.55,
        y = 7.04 + x * x * 0.048 + row * 0.7;
      box("#39364c", x, y, z, 0.596, 0.032, 0.032, 0, 0, x * 0.096);
      banner(
        [gold, red, "#21ceb7", "#ff6fc5", cream][(i + 10 + index + row) % 5],
        x,
        y - 0.32,
        z,
        0.48,
        0.68,
        1,
        0,
        0,
        x * 0.096,
      );
      if (i % 2 === 0) ball("#fff7b2", x, y, z + 0.05, 0.12, 0.12, 0.12);
    }
  }
  if (index === 2) {
    for (const s of sides) {
      const x = s * 5.57;
      box("#bd5345", x, 3.65, 3.15, 0.95, 7.3, 1.09);
      for (let j = 0; j < 3; j++)
        box(cream, x, j * 2.3 + 0.5, 3.15, 1.17, 0.25, 1.31);
      tube(cream, x, 8.76, 3.15, 1.8, 1.44, 1.8);
      ball("#ec6846", x, 9.52, 3.15, 2, 1.92, 2);
      tube(gold, x, 10.49, 3.15, 0.15, 0.86, 0.15);
    }
    box("#c84b45", 0, 7.37, 3.15, 12.6, 1.23, 1.26);
    box(cream, 0, 8.11, 3.15, 12.94, 0.31, 1.53);
    surface(
      m.root,
      sign(auto ? "MARINE DRIVE" : "MIRCHI BAZAAR", "#aa2944", "#ffedb6"),
      7.06,
      1.07,
      0,
      7.36,
      3.8,
    );
  }
  m.flush();
}
export function street(
  scene: T.Scene,
  assets: ReturnType<typeof kit>,
  auto: boolean,
) {
  scene.background = new T.Color("#ffebbf");
  scene.fog = new T.FogExp2(auto ? "#ffb181" : "#ffeddb", 0.022);
  const sunlight = sky(scene, auto);
  if (auto) harbour(scene, assets.group(scene));
  const map = roadTexture(auto);
  const road = surface(
    scene,
    map,
    10,
    140,
    0,
    -0.01,
    -56,
    0,
    -Math.PI / 2,
    true,
  );
  const distant = assets.group(scene);
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * 3.6,
      h = 9 + ((i * 13) % 10);
    distant.box(auto ? "#915881" : "#bd7b71", x, h * 0.5, -64, 3.65, h, 3.7);
    distant.box(auto ? "#915881" : "#bd7b71", x, h, -64, 2.5, 1.4, 2.5);
  }
  distant.flush();
  road.geometry.dispose();
  road.geometry = new T.PlaneGeometry(10, 140, 1, 96);
  road.material.transparent = false;
  const warm = scene.fog.color.clone(),
    dark = new T.Color("#503981");
  const skyMesh = scene.children.find(
    (child) =>
      child instanceof T.Mesh && child.geometry instanceof T.SphereGeometry,
  ) as T.Mesh<T.SphereGeometry, T.MeshBasicMaterial>;
  const white = new T.Color(0xffffff),
    night = new T.Color("#563378");
  const blocks = Array.from({ length: 4 }, (_, i) => {
    const m = assets.group(scene);
    district(m, i, auto);
    return [
      m.root,
      ...[1, 2, 3].map((k) => {
        const part = assets.group(scene);
        stretch(part, auto, k, i);
        return part.root;
      }),
    ];
  });
  const length = auto ? 173 : 156;
  return (travel: number) => {
    map.offset.y = (travel / 10) % 1;
    const position = travel % (length * 4);
    const fade =
      T.MathUtils.smoothstep(position, length * 3 - 53, length * 3 + 4) *
      (1 - T.MathUtils.smoothstep(position, length * 4 - 55, length * 4));
    skyMesh.material.color.lerpColors(white, night, fade);
    sunlight.material.opacity = 1 - fade;
    scene.fog!.color.lerpColors(warm, dark, fade);
    road.material.color.lerpColors(white, night, fade * 0.51);
    blocks.forEach((options, i) => {
      const z = ((travel + 72 - i * 24) % 96) - 72;
      const district = Math.floor((travel - z + 12) / length) % 4;
      options.forEach((block, idx) => {
        block.visible = idx === district && z > -69;
        if (block.visible) block.position.z = z;
      });
    });
  };
}
