import assert from "node:assert/strict";
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ hasTouch: true });
const errors = [];
p.setDefaultTimeout(24000);
p.on("pageerror", (e) => {
  errors.push(e.message);
  console.log(e.message);
});
p.on("console", (msg) => {
  if (msg.type() === "error") console.log(msg.text().slice(0, 200));
});
const workers = [];
p.on("worker", (worker) => workers.push(worker.url()));
await p.addInitScript(() => {
  window.reports = [];
  const Original = window.Worker;
  window.Worker = class extends Original {
    constructor(url, options) {
      super(url, options);
      if (options?.name !== "KhelPopRivals") return;
      this.addEventListener("message", ({ data }) => {
        if (data.error) console.error(data.error);
        window.reports.push(data);
      });
      this.addEventListener("error", (e) =>
        console.error("Worker failed", e.message),
      );
    }
  };
});
mkdirSync("test-results", { recursive: true });
const pause = async () => {
  await p.keyboard.press("p");
  // A short idle street run can end while a screenshot is being written.
  await p
    .getByText("Resume", { exact: true })
    .or(p.locator(".duel-result"))
    .waitFor();
};
const quit = async () => {
  await pause();
  await p.getByRole("button", { name: "Exit", exact: true }).click();
};
try {
  await p.goto(base);
  assert.equal(workers.length, 0);
  const homepage = await p.evaluate(() =>
    performance.getEntriesByType("resource").map((r) => r.name),
  );
  for (const [id, model, width, height] of [
    ["chappal-se-bach", "runner", 1180, 730],
    ["auto-rickshaw-madness", "traffic", 390, 844],
    ["hostel-heist", "stealth", 390, 844],
    ["bhoot-se-bhaag", "haunted", 390, 844],
  ]) {
    await p.setViewportSize({ width, height });
    await p.goto(base + "/games/" + id);
    const before = workers.length;
    await p.locator(".opponent-card").waitFor();
    assert.equal(workers.length, before);
    await p.getByText("Start Game").click();
    await p.locator(".overlay").waitFor({ state: "detached" });
    await p.waitForFunction(() => window.reports.length > 0);
    const first = await p.evaluate(() => window.reports[0]);
    assert.ok(first.ready, JSON.stringify(first));
    await p.waitForFunction(() =>
      window.reports.some((r) => r.scores?.length === 9),
    );
    assert.equal(workers.length, before + 1);
    assert.ok(!homepage.includes(workers.at(-1)));
    if (model === "stealth") await p.keyboard.down("ArrowUp");
    await p.waitForFunction(() => window.reports.at(-1).tick >= 50);
    if (model === "traffic") await p.waitForTimeout(520);
    if (model === "runner") await p.waitForTimeout(225);
    await p.screenshot({ path: "test-results/duel-" + model + ".png" });
    const metrics = await p.evaluate(async () => {
      const frames = [];
      await new Promise((resolve) => {
        let start, last;
        function draw(t) {
          start ??= t;
          if (last) frames.push(t - last);
          last = t;
          if (t - start < 3000) requestAnimationFrame(draw);
          else resolve();
        }
        requestAnimationFrame(draw);
      });
      const reports = window.reports.filter((r) => r.scores);
      const p95 = (a) => a.sort((a, b) => a - b)[Math.floor(0.95 * a.length)];
      return {
        fps: Math.round(
          (1000 * frames.length) / frames.reduce((a, b) => a + b, 0),
        ),
        frameP95: p95(frames),
        workerP95: p95(reports.map((r) => r.ms)),
        samples: reports.length,
        liveTensors: [...new Set(reports.map((r) => r.tensors))],
      };
    });
    if (model === "stealth") await p.keyboard.up("ArrowUp");
    console.log(model, metrics, workers.at(-1));
    assert.deepEqual(metrics.liveTensors, [0]);
    assert.ok(metrics.samples > 3);
    await p.screenshot({ path: "test-results/foe-" + model + ".png" });
    await quit();
  }
  await p.setViewportSize({ width: 844, height: 390 });
  await p.goto(base + "/games/auto-rickshaw-madness");
  await p.evaluate(() => {
    window.Worker = class {
      constructor() {
        throw new Error("No worker support");
      }
    };
  });
  await p.getByText("Start Game").tap();
  await p.locator(".overlay").waitFor({ state: "detached" });
  await p.getByText("Rani overtakes!", { exact: false }).waitFor();
  await p
    .getByText("Saved on device", { exact: false })
    .waitFor({ timeout: 90000 });
  assert.match(
    await p.locator(".duel-result").innerText(),
    /[1-9]\d* rival sprints/,
  );
  assert.equal(await p.evaluate(() => window.reports.length), 0);
  await p.getByRole("button", { name: "Exit", exact: true }).tap();
  assert.deepEqual(errors, []);
  console.log("Fallback, pause, and exit passed");
} finally {
  await b.close();
}
