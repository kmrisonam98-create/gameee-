import * as T from "three";
import type { Run } from "../simulation";
import { venue } from "../bhoot";
import { kit, release, paint, type Model } from "./kit";
import { runner, ghost, gate, deck } from "./haunted";
const skies = [
  ["#170f42", "#7448b8", "#ed7faa"],
  ["#091745", "#3166bc", "#ad8cfa"],
  ["#230c45", "#aa3f8e", "#ffa173"],
  ["#081639", "#146a8a", "#55d5ce"],
  ["#200d51", "#5c41b6", "#d380f9"],
  ["#101338", "#3651b7", "#5fcfe1"],
  ["#220c32", "#932f7a", "#ff775d"],
];
function evening(stage: number) {
  return paint(8, 512, (c) => {
    const gradient = c.createLinearGradient(0, 0, 0, 512);
    const colors = skies[stage - 1];
    gradient.addColorStop(0, colors[0]);
    gradient.addColorStop(0.43, colors[1]);
    gradient.addColorStop(0.72, colors[2]);
    gradient.addColorStop(1, "#120f32");
    c.fillStyle = gradient;
    c.fillRect(0, 0, 8, 512);
  });
}
function skyline(m: Model) {
  const { ball, leaf, glint, box, tube } = m;
  m.at(11.8, 3.15, -10);
  glint("#ffe8b2", 0, 0, -0.2, 6.04, 6.04, 1);
  ball("#fff7bd", 0, 0, 0, 2.75, 2.75, 0.162);
  for (const [x, y, w] of [
    [-0.53, 0.45, 0.34],
    [0.71, -0.28, 0.38],
    [0.54, -0.63, 0.2],
    [-0.29, 0.77, 0.17],
  ])
    ball("#ffe0a3", x, y, 0.085, w, w, 0.014);
  m.at();
  for (let i = 0; i < 69; i++) {
    const x = ((i * 37.172 + i * i * 1.432) % 26) - 4,
      y = 1.6 + ((i * 16.155 + i * i * 0.0614) % 10);
    const size = i % 7 === 0 ? 0.12 : 0.054;
    glint("#fff2df", x, y, -11, size * 1.8, size * 1.8, 1);
    if (i % 7 === 0) {
      leaf("#fff9d7", x, y, -11, size * 1.8, 0.023, 0.025);
      leaf("#fff9d7", x, y, -11, 0.023, size * 2.36, 0.025);
    }
  }
  for (let row = 0; row < 2; row++) {
    const stone = row ? "#24143e" : "#49316a";
    for (let i = -3; i <= 10; i++) {
      const x = i * 2.33 + row * 0.86;
      const y = -1.89 + 0.87 * Math.cos(i * 5.1 + row * 2) - row * 0.39;
      m.at(x, y, row ? -4.6 : -7.46);
      box(stone, 0, -6, 0, 2.36, 12, 0.8);
      box(stone, 0, 0, 0, 2.47, 0.19, 0.96);
      if (i % 3 === row) {
        for (const k of [-1, 1]) {
          tube(stone, k * 0.69, 0.68, 0, 0.528, 1.57, 0.528);
          ball(stone, k * 0.69, 1.45, 0, 0.754, 0.72, 0.733);
          leaf(stone, k * 0.69, 1.87, 0, 0.12, 0.562, 0.12);
          box("#ffaf71", k * 0.69, 0.904, 0.271, 0.103, 0.354, 0.067);
        }
      } else {
        box(stone, 0, 0.26, 0, 1.25, 0.75, 0.81);
        box(stone, 0, 0.64, 0, 1.65, 0.107, 0.94);
        ball(stone, 0, 0.72, 0, 1.25, 1.24, 1.21);
        leaf(stone, 0, 1.411, 0, 0.157, 0.664, 0.157);
      }
      for (let j = -2; j <= 2; j++) {
        if ((i + j + row) % 3 === 0) continue;
        const tint = row ? "#f49a77" : "#bf7293";
        box(tint, j * 0.43, -0.64, 0.429, 0.129, 0.29, 0.079);
        ball(tint, j * 0.43, -0.508, 0.429, 0.129, 0.146, 0.079);
      }
    }
  }
  m.flush();
}
export function createScene(
  canvas: HTMLCanvasElement,
  run: Run,
  _skin: string,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  const world = new T.Scene(),
    camera = new T.OrthographicCamera(-9, 9, 5, -5, 0.1, 65);
  const assets = kit(),
    bg = assets.group(world),
    m = assets.group(world, true);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let chapter = run.chase!.stage,
    sky = evening(chapter);
  world.background = sky;
  world.add(new T.HemisphereLight(0xfff9fa, 0xb1adff, 1.52));
  const sun = new T.DirectionalLight(0xfff2da, 2.05);
  sun.position.set(-6, 9, 6);
  world.add(sun);
  const rim = new T.DirectionalLight(0x71e7ff, 2.46);
  rim.position.set(2, 3, -6);
  world.add(rim);
  skyline(bg);
  let w = 0,
    h = 0,
    ratio = 1,
    average = 17,
    frames = 0,
    center = 8.5;
  const previous = { ...run.chase! }, display = { ...previous };
  function beforeStep() {
    Object.assign(previous, run.chase!);
  }
  function frame(dt: number, alpha = 1, poster = false) {
    const current = run.chase!;
    const t = Math.max(0, run.tick - 1 + alpha) / 30;
    let s = current;
    // Never blend across a respawn or a change of room.
    if (alpha < 1 && !current.reset && current.stage === previous.stage &&
        current.age === previous.age + 1) {
      s = Object.assign(display, current);
      s.x = previous.x + (current.x - previous.x) * alpha;
      s.y = previous.y + (current.y - previous.y) * alpha;
      s.ghostX = previous.ghostX + (current.ghostX - previous.ghostX) * alpha;
    }
    if (chapter !== s.stage) {
      chapter = s.stage;
      canvas.style.transform = s.lap % 2 ? "scaleX(-1)" : "";
      sky.dispose();
      sky = evening(chapter);
      world.background = sky;
    }
    average = 0.93 * average + 0.07 * Math.min(dt, 80);
    const width = canvas.clientWidth || 1,
      height = canvas.clientHeight || 1;
    if (width !== w || height !== h || ++frames % 45 === 0) {
      const max = Math.min(
        1.7,
        devicePixelRatio,
        Math.sqrt(1450000 / (width * height)),
      );
      const quality =
        w !== width || h !== height
          ? max
          : Math.min(
              max,
              Math.max(
                0.7,
                ratio + (average > 25 ? -0.2 : average < 18 ? 0.1 : 0),
              ),
            );
      if (w !== width || h !== height || ratio !== quality) {
        w = width;
        h = height;
        ratio = quality;
        renderer.setPixelRatio(ratio);
        renderer.setSize(w, h, false);
        const aspect = w / h;
        const span = Math.max(
          10.7,
          Math.min(19.9, aspect * 14.4),
          aspect * 8.25,
        );
        camera.left = -span / 2;
        camera.right = span / 2;
        camera.top = span / 2 / aspect;
        camera.bottom = -camera.top;
        camera.updateProjectionMatrix();
      }
    }
    const view = camera.right;
    const aim =
      view >= 9.93
        ? 8.03
        : Math.max(view - 2, Math.min(17.99 - view, s.x + 0.03));
    center =
      s.age <= 1 || reduce
        ? aim
        : center + (aim - center) * Math.min(1, dt * 0.012);
    const y = poster ? 1.47 : camera.top * 0.32;
    if (poster) center = 12.48;
    const zoom = poster ? 2.87 : 1;
    if (camera.zoom !== zoom) {
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
    }
    camera.position.set(center, y + 3.45, 23);
    camera.lookAt(center, y, 0);
    m.clear();
    const { decks, door } = venue(s);
    for (const p of decks) deck(m, p);
    gate(m, door, t, s.advance);

    ghost(m, s, t);
    runner(
      m,
      s,
      t,
      !!run.vx && !s.reset,
      decks.find((p) => s.x >= p.left && s.x <= p.right)?.y,
    );
    m.flush();
    renderer.render(world, camera);
  }
  return {
    beforeStep,
    frame,
    destination() {},
    toggleCamera() {
      return false;
    },
    groundPoint() {
      return null;
    },
    worldX() {
      return 0;
    },
    dispose() {
      sky.dispose();
      canvas.style.transform = "";
      release(world);
      assets.dispose();
      renderer.dispose();
    },
  };
}
