import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({ hasTouch: true });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
const base = process.env.BASE_URL || "http://127.0.0.1:3000";
try {
  for (const [i, g] of [
    "chappal-se-bach",
    "auto-rickshaw-madness",
    "hostel-heist",
    "bhoot-se-bhaag",
  ].entries()) {
    const [width, height] = [
      [1180, 730],
      [390, 844],
      [390, 844],
      [844, 390],
    ][i];
    await p.setViewportSize({ width, height });
    await p.goto(base + "/games/" + g);
    await p.getByText("Start Game").click();
    await p.locator(".overlay").waitFor({ state: "detached" });
    await p.waitForFunction(
      () => document.querySelector(".stage canvas")?.width > 0,
    );
    console.log(
      g,
      await p.evaluate(
        () =>
          new Promise((resolve) => {
            let start;
            let count = 0;
            const test = (time) => {
              start ??= time;
              if (time - start < 2800) {
                count++;
                requestAnimationFrame(test);
              } else {
                const c = document.querySelector("canvas");
                resolve({
                  fps: Math.round((count * 1000) / (time - start)),
                  resolution: [c.width, c.height],
                  hud: document.querySelector(".hud").innerText,
                });
              }
            };
            requestAnimationFrame(test);
          }),
      ),
    );
    await p.screenshot({ path: "test-results/motion" + i + ".png" });
    if (i === 0 || i === 3) {
      await p.keyboard.press("Space");
      await p
        .locator(
          i === 3 ? 'canvas[data-motion="jump"]' : ".hop[aria-disabled=true]",
        )
        .waitFor({ timeout: 4000 });
    }
    await p.keyboard.press("p");
    await p.getByRole("button", { name: "Exit", exact: true }).click();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
