import { chromium } from "playwright";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { mkdirSync } from "node:fs";
const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const game = "/games/bhoot-se-bhaag";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
mkdirSync("test-results", { recursive: true });
try {
  const p = await b.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  await p.goto(base);
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [844, 390],
    [1024, 768],
    [1366, 860],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(425);
    assert.equal(await p.locator(".card").count(), 4);
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await p.getByRole("button", { name: "Feature Bhoot Se Bhaag" }).tap();
  await p.waitForTimeout(750);
  await p.screenshot({ path: "test-results/bhoot-home.png" });
  await p.getByRole("button", { name: "Platformer", exact: true }).click();
  assert.equal(await p.locator(".card").count(), 1);
  await p.locator(".card a").click();
  await p.waitForURL(base + game);
  assert.equal(await p.locator("select option:disabled").count(), 6);
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: "test-results/bhoot-lobby.png" });
  await p.getByText("Start Game").tap();
  await p.locator(".overlay").waitFor({ state: "detached" });
  const cdp = await p.context().newCDPSession(p);
  const btn = (name) => p.getByRole("button", { name, exact: true });
  assert.equal(await p.locator(".pad button").count(), 0);
  const at = (x, y, id = 1) => ({ x, y, id });
  const touch = (type, ...touchPoints) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  const motion = (state) =>
    p.locator('canvas[data-motion="' + state + '"]').waitFor({ timeout: 4000 });
  await motion("ready");
  await p.screenshot({ path: "test-results/bhoot-mobile.png" });
  await touch("touchStart", at(113, 620));
  await motion("chasing");
  await touch("touchEnd");
  await motion("caught");
  await motion("ready");
  await touch("touchStart", at(113, 620));
  await touch("touchMove", at(114, 551));
  await touch("touchEnd");
  await motion("jump");
  await motion("ready");
  await p.setViewportSize({ width: 844, height: 390 });
  await p.waitForTimeout(380);
  await p.screenshot({ path: "test-results/bhoot-land.png" });
  await touch("touchStart", at(690, 300));
  await motion("chasing");
  await touch("touchStart", at(690, 300), at(140, 255, 2));
  await motion("jump");
  await touch("touchEnd");
  await btn("Pause").tap();
  await btn("Resume").tap();
  await btn("Pause").tap();
  await btn("Exit").tap();
  console.log(
    "Filter, lobby, button-free swipe, capture, multi-touch, resize, pause and exit passed",
  );
  await p.close();
  // Feed a winning input recording through browser key events with a fixed clock.
  const sim = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
 import {start,step} from "./lib/simulation"
 import {escapeRoute} from "./tests/haunted"
 const r=start("bhoot-se-bhaag",23)
 const inputs=[]
 while(r.chase.cleared<9 && r.tick<1300){const action=escapeRoute(r);inputs.push([action,r.chase.stage,r.chase.age]);step(r,action)}
 globalThis.expected={inputs,points:r.points,won:r.won}
 `,
    },
    bundle: true,
    write: false,
  });
  const swipe = process.argv.includes("--swipe");
  const q = await b.newPage(
    swipe
      ? {
          viewport: { width: 390, height: 844 },
          hasTouch: true,
          isMobile: true,
        }
      : { viewport: { width: 1140, height: 670 } },
  );
  q.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  await q.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window);
    window.callbacks = [];
    window.requestAnimationFrame = (cb) => {
      if (window.testClock) {
        window.callbacks.push(cb);
        return window.callbacks.length;
      }
      return raf(cb);
    };
    window.runFrame = (ms) => {
      for (const fn of window.callbacks.splice(0)) fn(ms);
    };
  });
  await q.goto(base + game);
  await q.addScriptTag({ content: sim.outputFiles[0].text });
  const expected = await q.evaluate(() => window.expected);
  assert.ok(expected.won);
  await q.locator(".brief .play:enabled").waitFor();
  await q.evaluate(() => {
    window.testClock = true;
    document.querySelector(".brief .play").click();
  });
  await q.locator(".stage canvas").waitFor();
  await q.locator(".overlay").waitFor({ state: "detached" });
  await q.evaluate(() => window.runFrame(100));
  const screen = await q.context().newCDPSession(q);
  const point = (type, y) =>
    screen.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x: 161, y, id: 3 }],
    });
  let i = 0,
    holding = false;
  while (i < expected.inputs.length) {
    const [input, stage, age] = expected.inputs[i];
    let count = 1;
    while (
      count < 5 &&
      expected.inputs[i + count]?.[0] === input &&
      expected.inputs[i + count][1] === stage
    )
      count++;
    i += count;
    if (swipe) {
      if (holding && (age === 0 || input === 4)) {
        await point("touchEnd");
        holding = false;
      }
      if (!holding && input !== 4) {
        await point("touchStart", 616);
        holding = true;
      }
      if (input < 3) {
        await point("touchMove", 555);
        await point("touchMove", 616);
      }
      await q.evaluate((i) => window.runFrame(100 + (i * 1000) / 30 + 0.02), i);
    } else
      await q.evaluate(
        ({ input, i }) => {
          const send = (key, type) =>
            window.dispatchEvent(new KeyboardEvent(type, { key }));
          for (const key of ["ArrowRight", "ArrowLeft", " "])
            send(key, "keyup");
          if (input % 3 !== 1)
            send(input % 3 === 2 ? "ArrowRight" : "ArrowLeft", "keydown");
          if (input < 3) send(" ", "keydown");
          window.runFrame(100 + (i * 1000) / 30 + 0.02);
        },
        { input, i },
      );
    if (!swipe && age <= 31 && age + count > 31)
      await q.screenshot({ path: "test-results/room" + stage + ".png" });
  }
  if (holding) await point("touchEnd");
  await q.evaluate(() => {
    window.testClock = false;
    document.querySelector('[aria-label="Pause"]').click();
  });
  await q.getByText("End & save").click();
  await q.getByText("Run complete").waitFor({ timeout: 4000 });
  const guest = await q.evaluate(() =>
    JSON.parse(localStorage.getItem("kp:guest")),
  );
  assert.equal(guest.room, 7);
  assert.equal(guest.plays, 1);
  assert.ok(guest.awards.includes("Ghost Dodger"));
  assert.ok(expected.inputs.length > 900);
  assert.equal(guest.level, 1);
  assert.equal(guest.best["bhoot-se-bhaag"], expected.points);
  await q.reload();
  await q.waitForFunction(
    () => document.querySelector(".brief select")?.value === "7",
  );
  assert.deepEqual(errors, []);
  console.log(
    "Nine rooms, checkpoint, mirrored controls, saved score, achievement and reload passed",
    expected.points,
    swipe ? "touch" : "keyboard",
  );
} finally {
  await b.close();
}
