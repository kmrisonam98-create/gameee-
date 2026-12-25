import * as T from "three";
import { mummy, racer } from "./3d/opponents";
import { games } from "./games";
import { type Run, jumpHeight, clamp, Hz } from "./simulation";
import { curve } from "./routes";
import { objective } from "./floors";
import { kit, release, sign, surface, gold, cream } from "./3d/kit";
import { human, rickshaw, object } from "./3d/actors";
import { street } from "./3d/street";
import { dorm } from "./3d/hostel";

export function createScene(canvas: HTMLCanvasElement, run: Run, skin: string) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(55, 1, 0.16, 160);
  const auto = run.id === games[2].id,
    hostel = !!run.goal;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const assets = kit(),
    actor = assets.group(scene, true);
  const { at, pool, box } = actor;
  const updateWorld = hostel
    ? dorm(scene, assets, run)
    : street(scene, assets, auto);
  const hemi = new T.HemisphereLight(
    hostel ? 0xdddfff : auto ? 0xffdfed : 0xfff7fd,
    hostel ? 0x9587d0 : 0xffd0d7,
    hostel ? 1.34 : 1.72,
  );
  const sun = new T.DirectionalLight(
    hostel ? 0xcddfff : 0xffefd2,
    hostel ? 1.38 : 2.0,
  );
  sun.position.set(-7, 15, hostel ? 2 : -5);
  const rim = new T.DirectionalLight(
    hostel ? 0x8bdfff : 0xbfe8ff,
    hostel ? 0.99 : 0.59,
  );
  rim.position.set(5, 4, 6);
  scene.add(hemi, sun, rim, sun.target);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = T.PCFShadowMap;
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(hostel ? 512 : 768);
  sun.target.position.z = hostel ? 0 : -7;
  const bounds = hostel ? 9 : 17;
  Object.assign(sun.shadow.camera, {
    left: -bounds,
    right: bounds,
    top: bounds,
    bottom: -bounds,
    near: 0.25,
    far: 51,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0003;
  sun.shadow.normalBias = 0.024;
  const plate = auto
    ? surface(
        scene,
        sign("HORN OK", "#ffce19", "#192441"),
        0.977,
        0.346,
        0,
        0,
        0,
      )
    : null;
  const bend = { value: 0 };
  // Project the street and all its obstacles onto the same curve, keeping collisions in lane space.
  if (!hostel)
    scene.traverse((mesh) => {
      if (
        !(mesh instanceof T.Mesh) ||
        !mesh.material.fog ||
        mesh.position.z < -65
      )
        return;
      const material: T.Material = mesh.material;
      material.onBeforeCompile = (shader) => {
        shader.uniforms.trackCurve = bend;
        // Keep overhead banners out of the chase camera on tall portrait screens.
        shader.fragmentShader =
          "varying vec3 trackPosition;\n" +
          shader.fragmentShader.replace(
            "#include <clipping_planes_fragment>",
            `
        #include <clipping_planes_fragment>
        if(trackPosition.z>3.5 && trackPosition.y>4.5 && abs(trackPosition.x)<4.52) discard;`,
          );
        shader.vertexShader =
          "uniform float trackCurve; varying vec3 trackPosition;\n" +
          shader.vertexShader.replace(
            "#include <project_vertex>",
            T.ShaderChunk.project_vertex.replace(
              "mvPosition = modelViewMatrix * mvPosition;",
              `
        mvPosition = modelMatrix * mvPosition;
        trackPosition = mvPosition.xyz;
        float ahead = clamp(-mvPosition.z-2.,0.,60.);
        mvPosition.x += trackCurve * ahead * ahead;
        mvPosition = viewMatrix * mvPosition;`,
            ),
          );
      };
    });
  const ray = new T.Raycaster(),
    floor = new T.Plane(new T.Vector3(0, 1, 0), -0.09);
  const marker = hostel
    ? new T.Mesh(
        new T.RingGeometry(0.22, 0.33, 22),
        new T.MeshBasicMaterial({ color: 0x63fffc, side: T.DoubleSide }),
      )
    : null;
  if (marker) {
    marker.rotation.x = -Math.PI / 2;
    marker.visible = false;
    scene.add(marker);
  }
  let driver = false;

  let width = 0,
    height = 0,
    ratio = Math.min(devicePixelRatio, 1.6),
    avg = 17,
    frames = 0;
  function resize() {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    cam.aspect = width / height;
    cam.fov = hostel ? 53 : clamp(54 + (1.25 - cam.aspect) * 20, 52, 74);
    cam.updateProjectionMatrix();
    renderer.setPixelRatio(
      Math.min(ratio, Math.sqrt(2000000 / (width * height))),
    );
    renderer.setSize(width, height, false);
  }
  let px = 0,
    pz = 0,
    steer = 0,
    heading = 0,
    follow = 0,
    coins = 0,
    flash = -2,
    skid = 0,
    priorTick = 0,
    sx = 0,
    sz = 0;
  let touchHalf = 5;
  const mat = new T.Matrix4(),
    pose = new T.Object3D();
  // Interpolate the road and obstacles between fixed simulation steps.
  // Keep all display coordinates out of collision and replay state.
  const depths = new WeakMap<object, number>();
  let distance = run.distance, heightBefore = jumpHeight(run.jump);
  function beforeStep() {
    if (hostel) return;
    distance = run.distance;
    heightBefore = jumpHeight(run.jump);
    for (const item of run.items) depths.set(item, item.z);
  }
  function frame(dt: number, alpha = 1) {
    avg = 0.93 * avg + 0.07 * dt;
    if (++frames === 12 || frames % 36 === 0) {
      const next = clamp(
        avg > 55 ? 0.72 : ratio + (avg > 26 ? -0.18 : avg < 17 ? 0.08 : 0),
        0.68,
        Math.min(devicePixelRatio, 1.6),
      );
      if (next !== ratio) {
        ratio = next;
        resize();
      }
    }
    if (canvas.clientWidth !== width || canvas.clientHeight !== height)
      resize();
    const t = Math.max(0, run.tick - 1 + alpha) / Hz;
    const center = hostel ? run.z : 0;
    const lift = T.MathUtils.lerp(heightBefore, jumpHeight(run.jump), alpha);
    const hurt = Math.max(0, (run.immune - 32) / 13);
    const blend = 1 - Math.exp(-dt * 0.024);
    steer += (run.vx - steer) * blend * 0.58;
    follow += (run.x - follow) * blend * 0.53;
    px += (run.x - px) * blend;
    pz += (center - pz) * blend;
    if (!priorTick) {
      px = run.x;
      pz = center;
    }
    // Reuse the shadow texture between simulation ticks.
    if (!priorTick || priorTick !== run.tick)
      renderer.shadowMap.needsUpdate = true;
    priorTick = run.tick;
    bend.value = curve(run) * (reduce ? 0.003 : 0.0082);
    skid += ((run.slide ? 1 : 0) - skid) * blend;
    updateWorld(T.MathUtils.lerp(distance, run.distance, alpha));
    if (!hostel) {
      const dusk = T.MathUtils.smoothstep(
        run.distance % (auto ? 692 : 624),
        auto ? 460 : 410,
        auto ? 521 : 468,
      );
      hemi.intensity = 1.72 - dusk * 0.36;
      sun.intensity = 2.0 - dusk * 1.11;
      rim.intensity = 0.59 + dusk * 0.31;
    }
    if (hostel) {
      const m = run.mission!;
      const tilt = 0.974 + clamp(1 - cam.aspect, 0, 1) * 0.18;
      const dist = clamp(9.3 / cam.aspect, 13.25, 22);
      const edge = Math.max(0, m.half - dist * cam.aspect * 0.41);
      const focusZ = clamp(pz - 1.65, m.exit + 2.36, 1.18);
      cam.position.set(
        clamp(follow, -edge, edge),
        dist * Math.sin(tilt),
        dist * Math.cos(tilt) + focusZ,
      );
      sun.position.set(px - 7, 15, pz + 2);
      sun.target.position.set(px, 0, pz);
      cam.rotation.set(-tilt, 0, 0);
    } else {
      if (auto) {
        cam.fov =
          clamp(54 + (1.25 - cam.aspect) * 20, 52, 74) +
          (driver ? 15 : 0) +
          (reduce ? 0 : (run.speed - 0.246) * 60);
        cam.updateProjectionMatrix();
      }
      const narrow = clamp(1.12 - cam.aspect, 0, 1);
      const intro = reduce ? 0 : Math.max(0, 1 - t / 1.4) ** 3;
      const distance =
        Math.max(
          (auto ? 8.71 : 8.18) + narrow * 0.48,
          3.34 / (cam.aspect * Math.tan((cam.fov * Math.PI) / 360)),
        ) +
        intro * 1.1;
      const y = distance * (0.576 + narrow * 0.128) + intro * 0.52;
      const wobble = reduce
        ? 0
        : 0.018 * Math.sin(t * 12) + 0.154 * hurt * Math.sin(t * 56);
      const pitch =
        Math.atan2(y, distance) -
        Math.atan(0.574 * Math.tan((cam.fov * Math.PI) / 360));
      cam.position.set(follow * 0.47 + intro * 1.81, y + wobble, distance);
      cam.rotation.set(
        -pitch,
        intro * 0.127,
        reduce ? 0 : -steer * 0.019 + wobble * 0.026 - bend.value * 2.67,
        "YXZ",
      );
      if (driver) {
        cam.position.set(px, 1.925 + wobble, 0.37);
        cam.rotation.set(
          -0.116,
          -bend.value * 7,
          reduce ? 0 : -steer * 0.046 - bend.value * 4,
          "YXZ",
        );
      }
      touchHalf = Math.max(
        4.15,
        cam.aspect *
          Math.tan((cam.fov * Math.PI) / 360) *
          Math.hypot(distance, y),
      );
    }
    actor.clear();
    if (!hostel && !auto) mummy(actor, run);
    for (const o of run.items) {
      const z = hostel ? o.z :
        (T.MathUtils.lerp(depths.get(o) ?? o.z, o.z, alpha) - run.z) * 2.56;
      if (hostel && Math.abs(z - run.z) > 21) continue;
      if (o.kind === "rival") racer(actor, o, z, run.tick);
      else object(actor, o, t, z);
    }
    run.guards.forEach((g, i) => {
      if (Math.abs(g.z - run.z) > 19) return;
      at(g.x, 0.081, g.z);
      pool("#0d062f", 0, 0, 0, 1.74, 1.24);
      at(
        g.x,
        g.stun ? 0.34 : 0.07,
        g.z,
        Math.PI / 2 - g.angle,
        g.stun ? -1.22 : 0,
        0,
        0.709,
      );
      human(
        actor,
        "guard",
        t + i,
        g.stun || g.alarm || g.wait || g.diversion?.hold ? 0 : 1,
      );
      if (!g.stun && g.diversion) {
        box(
          g.diversion.backup ? "#ee4159" : "#6a2c8c",
          0,
          1.317,
          0,
          0.938,
          0.141,
          0.582,
        );
      }
      if (!g.stun && g.radio) {
        at(g.x, 2.37, g.z);
        for (const side of [-1, 1])
          actor.glint(
            side > 0 ? "#ff2158" : "#47bbff",
            side * 0.235,
            0.09,
            0,
            0.74 + 0.41 * side * Math.sin(t * 21),
            0.87,
            1,
          );
      }
      if (g.stun) {
        at(g.x, 1.08, g.z, t * 4);
        for (let a = 0; a < 3; a++)
          box(
            gold,
            0.45 * Math.cos(a * 2.094),
            0,
            0.45 * Math.sin(a * 2.094),
            0.19,
            0.19,
            0.19,
            0,
            t,
            0.78,
          );
      } else if (g.alarm) {
        at(g.x, 2.23, g.z);
        box("#ff1633", 0, 0, 0, 0.19, 0.45, 0.19);
        box("#ff1633", 0, -0.39, 0, 0.17, 0.17, 0.17);
        actor.glint("#ff1732", 0, 0, 0, 1.14, 1.32, 1);
      }
    });
    if (coins !== run.coins) {
      coins = run.coins;
      flash = t;
      sx = px;
      sz = pz;
    }
    if (t - flash < 0.5) {
      const f = (t - flash) * 2;
      at(sx, 1.142 + f, sz);
      for (let i = 0; i < 12; i++)
        box(
          i % 2 ? cream : gold,
          Math.cos(i * 0.524) * 1.4 * f,
          Math.sin(i * 0.524) * f,
          Math.sin(i * 0.524) * f,
          0.153 * (1 - f),
          0.345 * (1 - f),
          0.127 * (1 - f),
          f * 4,
          i + f * 6,
          i,
        );
    }
    at(px, 0.075, pz);
    pool("#140f2e", 0, 0, 0, auto ? 2.81 : 1.83, auto ? 4.25 : 1.58);
    if (hostel) {
      if (run.vx || run.vz) {
        const goal = Math.atan2(run.vx, run.vz);
        heading +=
          Math.atan2(Math.sin(goal - heading), Math.cos(goal - heading)) *
          blend;
      }
      at(px, 0.064 + hurt * 0.32, pz, heading, 0, -steer * 0.06, 0.803);
      human(actor, "thief", t, run.vx || run.vz ? 1 : 0);
      const o = objective(run);
      at(o.x, 2.54 + 0.13 * Math.sin(t * 5), o.z);
      for (const s of [-1, 1])
        box(o.color, s * 0.167, 0, 0, 0.476, 0.16, 0.158, 0, 0, s * 0.586);
      at(px, 0.111, pz);
      const smoke = run.mission!.smoke;
      actor.pool(smoke ? "#bd72ff" : "#68fff0", 0, 0, 0, 2.13, 2.13);
      for (let j = 0; j < 12; j++) {
        const a = (j * Math.PI) / 6 + t;
        box(
          smoke ? "#f8acff" : "#88ffdf",
          Math.cos(a) * 0.684,
          0,
          Math.sin(a) * 0.684,
          0.22,
          0.057,
          0.061,
          0,
          -a + Math.PI / 2,
        );
        if (smoke)
          actor.glint(
            "#ba81ff",
            Math.cos(a),
            0.56 + 0.25 * Math.sin(t + j),
            Math.sin(a),
            1.41,
            1.31,
            1,
          );
      }
    } else if (auto) {
      const y = 0.03 + 0.021 * Math.sin(t * 21) + 0.29 * hurt,
        roll = -steer * 0.119 + 0.012 * Math.cos(t * 10);
      if (plate) plate.visible = !driver;
      if (driver) {
        at(px, 1.12, -0.55, 0, 0, -steer * 0.034);
        actor.round("#161b33", 0, 0, 0, 3.66, 0.39, 0.51);
        box(gold, 0, 0.205, 0, 3.63, 0.047, 0.47);
        actor.tube("#20233d", 0, 0.197, 0.15, 0.419, 0.19, 0.419, 1.31);
        actor.tube("#48edff", 0, 0.228, 0.255, 0.344, 0.017, 0.344, 1.31);
        box(
          "#ff3644",
          0,
          0.269,
          0.277,
          0.028,
          0.19,
          0.01,
          0,
          0,
          2.44 - 11 * run.speed,
        );
        for (const s of [-1, 1]) {
          box(
            "#232438",
            s * 0.399,
            0.26,
            0.086,
            0.477,
            0.097,
            0.104,
            0,
            0,
            -s * 0.164,
          );
          actor.round("#de6e33", s * 0.512, 0.273, 0.138, 0.199, 0.146, 0.207);
          box(
            "#1e1b37",
            s * 0.98,
            0.723,
            -0.048,
            0.098,
            1.28,
            0.086,
            0,
            0,
            s * 0.19,
          );
        }
      } else {
        at(px, y, 0, -steer * 0.184, 0, roll);
        rickshaw(actor, t, skin);
      }
      if (plate && !driver) {
        pose.position.set(px, y, 0);
        pose.rotation.set(0, -steer * 0.184, roll, "YXZ");
        pose.updateMatrix();
        plate.matrixAutoUpdate = false;
        plate.matrix.multiplyMatrices(
          pose.matrix,
          mat.makeTranslation(0, 0.924, 1.371),
        );
        plate.matrixWorldNeedsUpdate = true;
      }
    } else {
      at(
        px,
        0.039 + lift + 0.59 * hurt + skid * 0.31,
        0,
        Math.PI - steer * 0.379 + hurt * 6.28,
        -skid * 1.244,
        -steer * 0.159,
        1.08 - skid * 0.22,
      );
      human(actor, "runner", t, 1 - skid, Math.min(1, lift));
    }
    if (!hostel && !reduce) {
      at(px, 0, 0);
      for (let i = 0; i < 8; i++) {
        const f = (i * 0.143 + t * (auto ? 2.57 : 2)) % 1;
        const sign = i % 2 === 1 ? 1 : -1;
        if (lift === 0)
          actor.leaf(
            auto ? "#c7b5a5" : "#ffce8f",
            sign * ((auto ? 0.68 : 0.17) + f * 0.28),
            0.062 + 0.29 * f,
            (auto ? 1 : 0.12) + f * 1.46,
            0.12 * (1 - f),
            0.122 * (1 - f),
            0.31 * (1 - f),
          );
      }
    }
    actor.flush();
    renderer.render(scene, cam);
  }
  return {
    beforeStep,
    frame,

    destination(p?: { x: number; z: number }) {
      if (marker) {
        marker.visible = !!p;
        if (p) marker.position.set(p.x, 0.111, p.z);
      }
    },
    toggleCamera() {
      driver = !driver;
      return driver;
    },
    groundPoint(x: number, y: number) {
      const bounds = canvas.getBoundingClientRect();
      ray.setFromCamera(
        new T.Vector2(
          (2 * (x - bounds.left)) / width - 1,
          1 - (2 * (y - bounds.top)) / height,
        ),
        cam,
      );
      return ray.ray.intersectPlane(floor, new T.Vector3());
    },
    worldX: (clientX: number) =>
      ((clientX - canvas.getBoundingClientRect().left) / width - 0.5) *
      2 *
      Math.min(touchHalf, 5.8),
    dispose() {
      release(scene);
      assets.dispose();
      renderer.dispose();
    },
  };
}
