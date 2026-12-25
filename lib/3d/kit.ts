import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export const TAU = Math.PI * 2,
  sides = [-1, 1],
  ink = "#201932",
  cream = "#fff2cf",
  gold = "#ffb91a",
  red = "#ff304d";
export function paint(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext("2d")!);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
export function halo() {
  return paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.42, "#ffffff9c");
    g.addColorStop(0.75, "#ffffff28");
    g.addColorStop(1, "#ffffff00");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
}
export function surface(
  parent: T.Object3D,
  map: T.Texture,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  ry = 0,
  rx = 0,
  lit = false,
) {
  const opts = { map, transparent: true, alphaTest: 0.02, side: T.DoubleSide };
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    lit ? new T.MeshLambertMaterial(opts) : new T.MeshBasicMaterial(opts),
  );
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, 0, "YXZ");
  m.receiveShadow = lit;
  parent.add(m);
  return m;
}
export function sign(
  label: string,
  background: string,
  fg: string,
  detail = "",
) {
  return paint(512, 144, (c) => {
    c.fillStyle = background;
    c.fillRect(0, 0, 512, 144);
    c.strokeStyle = fg;
    c.lineWidth = 4;
    c.strokeRect(8, 8, 496, 128);
    c.fillStyle = fg;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = '82px "Lilita One",sans-serif';
    c.fillText(label, 256, detail ? 56 : 74, 458);
    if (detail) {
      c.font = '900 25px "Outfit Variable",sans-serif';
      c.fillText(detail, 256, 110, 446);
    }
  });
}
function flag() {
  const geo = new T.BufferGeometry();
  geo.setAttribute(
    "position",
    new T.Float32BufferAttribute([-0.5, 0.5, 0, 0, -0.5, 0, 0.5, 0.5, 0], 3),
  );
  geo.computeVertexNormals();
  return geo;
}
type Part = (
  color: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  rx?: number,
  ry?: number,
  rz?: number,
) => void;

// Each shape is one draw call. Nested transforms let the same rig serve moving and static models.
export function kit() {
  const shapes = {
    box: new T.BoxGeometry(),
    round: new RoundedBoxGeometry(1, 1, 1, 1, 0.19),
    ball: new T.SphereGeometry(0.5, 12, 9),
    leaf: new T.SphereGeometry(0.5, 7, 5),
    tube: new T.CylinderGeometry(0.5, 0.5, 1, 12),
    flag: flag(),
    glow: new T.PlaneGeometry(),
  };
  const lit = new T.MeshPhongMaterial({ shininess: 22, specular: 0x191627 });
  const matte = new T.MeshLambertMaterial({ side: T.DoubleSide });
  const glow = new T.MeshBasicMaterial({
    transparent: true,
    map: halo(),
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const part = new T.Object3D(),
    color = new T.Color();
  function group(parent: T.Object3D, dynamic = false) {
    const root = new T.Group();
    parent.add(root);
    const parents = [new T.Matrix4()];
    const transform = new T.Object3D();
    function pose(
      x: number,
      y: number,
      z: number,
      yaw = 0,
      pitch = 0,
      roll = 0,
      scale = 1,
    ) {
      transform.position.set(x, y, z);
      transform.rotation.set(pitch, yaw, roll, "YXZ");
      transform.scale.setScalar(scale);
      transform.updateMatrix();
    }
    function at(x = 0, y = 0, z = 0, yaw = 0, pitch = 0, roll = 0, scale = 1) {
      pose(x, y, z, yaw, pitch, roll, scale);
      parents[0].copy(transform.matrix);
      depth = 0;
    }
    let depth = 0;
    function push(
      x: number,
      y: number,
      z: number,
      yaw = 0,
      pitch = 0,
      roll = 0,
      scale = 1,
    ) {
      pose(x, y, z, yaw, pitch, roll, scale);
      const next = (parents[depth + 1] ??= new T.Matrix4());
      next.multiplyMatrices(parents[depth++], transform.matrix);
    }
    function pop() {
      depth--;
    }
    const batches: T.InstancedMesh[] = [];
    const colors = new Map<string | number, T.Color>();
    function build(key: keyof typeof shapes, capacity: number): Part {
      const geo = dynamic
        ? shapes[key]
        : key === "round"
          ? shapes.box
          : key === "ball"
            ? shapes.leaf
            : shapes[key];
      const m = new T.InstancedMesh(
        geo,
        key === "glow"
          ? glow
          : !dynamic || key === "box" || key === "flag" || key === "leaf"
            ? matte
            : lit,
        capacity,
      );
      m.count = 0;
      m.frustumCulled = !dynamic;
      m.receiveShadow = key !== "glow";
      m.castShadow = dynamic ? key !== "glow" : key === "box" || key === "leaf";
      if (dynamic) m.instanceMatrix.setUsage(T.DynamicDrawUsage);
      root.add(m);
      batches.push(m);
      return (c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) => {
        if (m.count >= capacity)
          throw new Error("Scene batch capacity exceeded: " + key);
        part.position.set(x, y, z);
        part.scale.set(w, h, d);
        part.rotation.set(rx, ry, rz, "YXZ");
        part.updateMatrix();
        part.matrix.premultiply(parents[depth]);
        m.setMatrixAt(m.count, part.matrix);
        let tint = colors.get(c);
        if (!tint) {
          tint = color.set(c).clone();
          if (colors.size < 128) colors.set(c, tint);
        }
        m.setColorAt(m.count++, tint);
      };
    }
    const box = build("box", dynamic ? 540 : 1350),
      tube = build("tube", dynamic ? 420 : 230),
      round = build("round", dynamic ? 265 : 140),
      ball = build("ball", 270),
      leaf = build("leaf", 300),
      banner = build("flag", 120),
      glint = build("glow", 120);
    function pool(
      c: string,
      x: number,
      y: number,
      z: number,
      w: number,
      d: number,
    ) {
      glint(c, x, y, z, w, d, 1, -Math.PI / 2);
    }
    function clear() {
      for (const m of batches) m.count = 0;
      at();
    }
    function flush() {
      for (const m of batches) {
        m.visible = m.count > 0;
        if (!dynamic) {
          // Static groups finish once. Discard unused reserved capacity before the first GPU upload.
          if (!m.count) {
            root.remove(m);
            continue;
          }
          m.instanceMatrix = new T.InstancedBufferAttribute(
            m.instanceMatrix.array.slice(0, m.count * 16),
            16,
          );
          if (m.instanceColor)
            m.instanceColor = new T.InstancedBufferAttribute(
              m.instanceColor.array.slice(0, m.count * 3),
              3,
            );
        } else if (m.count) {
          for (const attr of [m.instanceMatrix, m.instanceColor]) {
            if (!attr) continue;
            attr.clearUpdateRanges();
            attr.addUpdateRange(0, m.count * attr.itemSize);
            attr.needsUpdate = true;
          }
        }
      }
    }
    return {
      root,
      at,
      push,
      pop,
      box,
      tube,
      round,
      ball,
      leaf,
      banner,
      glint,
      pool,
      clear,
      flush,
    };
  }
  return {
    group,
    dispose() {
      for (const shape of Object.values(shapes)) shape.dispose();
      lit.dispose();
      matte.dispose();
      glow.map?.dispose();
      glow.dispose();
    },
  };
}
export type Model = ReturnType<ReturnType<typeof kit>["group"]>;
export function release(scene: T.Scene) {
  const materials = new Set<T.Material>(),
    geos = new Set<T.BufferGeometry>();
  scene.traverse((o) => {
    if (o instanceof T.InstancedMesh) o.dispose();
    if (o instanceof T.Mesh || o instanceof T.Sprite) {
      if (o instanceof T.Mesh) geos.add(o.geometry);
      for (const m of [o.material].flat()) materials.add(m);
    }
    if (o instanceof T.DirectionalLight) o.shadow.dispose();
  });
  for (const m of materials) {
    if ("map" in m && m.map instanceof T.Texture) m.map.dispose();
    m.dispose();
  }
  for (const g of geos) g.dispose();
}
