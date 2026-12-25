import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ isMobile: true, hasTouch: true });
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
const base = process.env.BASE_URL || "http://127.0.0.1:3000";
mkdirSync("test-results", { recursive: true });
try {
  // Only this isolated Playwright context starts with all four floors unlocked.
  await p.addInitScript(() =>
    localStorage.setItem(
      "kp:guest",
      JSON.stringify({
        best: {},
        coins: 0,
        level: 4,
        awards: [],
        daily: 0,
        plays: 0,
      }),
    ),
  );
  for (const [index, [width, height]] of [
    [390, 844],
    [844, 390],
    [1180, 720],
    [360, 760],
  ].entries()) {
    await p.setViewportSize({ width, height });
    await p.goto(base + "/games/hostel-heist");
    await p.locator(".brief select").selectOption(String(index + 1));
    await p.getByText("Start Game").tap();
    await p
      .locator(".stage .overlay")
      .waitFor({ state: "detached", timeout: 18000 });
    const map = p.locator(".heist-map");
    await map.waitFor();
    const target = map.locator('circle[stroke="#fff"]').first();
    const box = await target.boundingBox();
    await p.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await p.waitForFunction(
      () => document.querySelector(".hud").innerText.includes("1/"),
      null,
      { timeout: 9500 },
    );
    await p.screenshot({ path: "test-results/hostel" + (index + 1) + ".png" });
    await p.keyboard.press("Space");
    await p.locator(".smoke:disabled").waitFor({ timeout: 3000 });
    await p.getByRole("button", { name: "Pause" }).tap();
    await p.getByRole("button", { name: "Exit", exact: true }).tap();
    console.log(
      "Floor",
      index + 1,
      "map routing, snack, smoke and exit passed",
      width,
      height,
    );
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
