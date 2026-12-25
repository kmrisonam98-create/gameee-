import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await browser.newPage();
const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.setDefaultTimeout(20000);
try {
  await p.goto(base);
  for (const [i, width] of [1366, 390, 844, 390].entries()) {
    await p.setViewportSize({ width, height: [900, 844, 390, 844][i] });
    await p.waitForTimeout(520);
    await p.screenshot({ path: "test-results/new" + i + ".png" });
    await p.locator(".hero .watch").click();
    await p.waitForFunction(
      () => document.querySelector("dialog video")?.currentTime > 0.35,
    );
    const size = await p
      .locator("dialog video")
      .evaluate((v) => [v.videoWidth, v.videoHeight]);
    assert.deepEqual(size, [832, 468]);
    console.log("Video OK", await p.locator("dialog h2").innerText(), size);
    if (i === 1)
      await p.screenshot({ path: "test-results/preview-mobile.png" });
    await p.getByRole("button", { name: "Close preview" }).click();
    await p.getByRole("button", { name: "Next game" }).click();
  }
  await p.setViewportSize({ width: 1366, height: 860 });
  await p.getByText("Play Now").click();
  await p.getByText("Start Game").waitFor();
  await p.screenshot({ path: "test-results/lobby.png" });
  await p.locator(".cover-wrap .watch").click();
  await p.locator("dialog .btn").click();
  await p.locator(".hop").waitFor();
  await p.locator(".overlay").waitFor({ state: "detached" });
  await p.keyboard.press("Space");
  await p.locator('.hop[aria-disabled="true"]').waitFor();
  await p.keyboard.press("p");
  await p.getByText("Exit").click();
  assert.deepEqual(errors, []);
  console.log("In-game preview launch and jump OK");
} finally {
  await browser.close();
}
