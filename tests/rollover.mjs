import { chromium } from "playwright";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
require("tsx/cjs/api").register();
const { start, step } = require("../lib/simulation.ts");
const { heist } = require("./strategy.ts");
const { floors } = require("../lib/floors.ts");
const r = start("hostel-heist", 1);
const inputs = [];
while (!r.over && r.tick < 2400 && (!r.won || r.transition)) {
  const action = r.transition ? 4 : heist(r);
  step(r, action);
  inputs.push(action);
  if (r.level === 2) break;
}
assert.equal(r.level, 2);
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 640, height: 360 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    const random = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = (a) =>
      a instanceof Uint32Array && a.length === 1 ? a.fill(1) : random(a);
    const raf = window.requestAnimationFrame.bind(window);
    const queue = [];
    window.requestAnimationFrame = (fn) =>
      window.clock ? queue.push(fn) : raf(fn);
    window.frame = (t) => queue.splice(0).forEach((f) => f(t));
  });
  await p.goto(
    (process.env.BASE_URL || "http://127.0.0.1:3000") + "/games/hostel-heist",
  );
  await p.locator(".brief .play:enabled").waitFor();
  await p.evaluate(() => {
    window.clock = true;
    document.querySelector(".brief .play").click();
  });
  await p.locator(".stage canvas").waitFor();
  await p.locator(".stage .overlay").waitFor({ state: "detached" });
  await p.evaluate(() => window.frame(100));
  for (let i = 0; i < inputs.length;) {
    const action = inputs[i++];
    for (let n = 1; n < 6 && action !== 9 && inputs[i] === action; n++) i++;
    await p.evaluate(
      ([a, i]) => {
        const send = (key, type) =>
          window.dispatchEvent(new KeyboardEvent(type, { key }));
        const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "];
        keys.forEach((k) => send(k, "keyup"));
        [a % 3 === 0, a % 3 === 2, a < 3, a >= 6, a === 9].forEach((set, k) => {
          if (set && (a !== 9 || k === 4)) send(keys[k], "keydown");
        });
        window.frame(100 + (i * 1000) / 30 + 0.05);
      },
      [action, i],
    );
  }
  await p.evaluate((i) => {
    window.frame(100 + ((i + 2) * 1000) / 30 + 0.05);
    window.clock = false;
  }, inputs.length);
  await p
    .getByText(floors[1].name, { exact: false })
    .filter({ visible: true })
    .first()
    .waitFor({ timeout: 5000 });
  await p.getByLabel("Pause", { exact: true }).click();
  await p.getByText("End & save").click();
  await p.getByText("Run complete").waitFor();
  const profile = await p.evaluate(() =>
    JSON.parse(localStorage.getItem("kp:guest")),
  );
  assert.equal(profile.level, 2);
  assert.equal(profile.best["hostel-heist"], r.points);
  assert.deepEqual(errors, []);
  console.log(
    "Hostel exit, live 3D floor switch, unlock and retirement passed",
    r.tick,
    r.points,
  );
} finally {
  await browser.close();
}
