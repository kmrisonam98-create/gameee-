import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const errors = [];
const p = await browser.newPage({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
});
p.on("pageerror", (e) => errors.push(e.message));
p.setDefaultTimeout(15000);
const btn = (name) => p.getByRole("button", { name, exact: true });
const cdp = await p.context().newCDPSession(p);
async function drag(x, y, dx, dy) {
  const touch = (type, x, y) =>
    cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x, y }],
    });
  await touch("touchStart", x, y);
  await touch("touchMove", x + dx, y + dy);
  await p.waitForTimeout(440);
  await touch("touchEnd");
}
try {
  await p.goto(base, { timeout: 60000 });
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [844, 390],
    [1024, 768],
    [1366, 820],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(450);
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.equal(
      await p
        .locator(".cards")
        .first()
        .evaluate(
          (e) => getComputedStyle(e).gridTemplateColumns.split(" ").length,
        ),
      width <= 760 ? 2 : 4,
    );
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await btn("Next game").tap();
  assert.equal(await p.locator(".hero h1").textContent(), "Hostel Heist");
  await p.locator(".card .like").first().tap();
  await p.reload();
  await p
    .getByRole("navigation", { name: "Mobile" })
    .getByText("Favorites")
    .tap();
  await p.locator("dialog").getByText("Chappal Se Bach").waitFor();
  await btn("Close").tap();
  await btn("Daily").tap();
  await p.locator("dialog .challenge").waitFor();
  await btn("Close").tap();
  await btn("Search games").tap();
  await p.getByRole("searchbox").fill("Hostel");
  await p.getByRole("searchbox").press("Enter");
  await p.getByText("Start Game").tap();
  await p.locator(".stage canvas").waitFor();
  await p.waitForTimeout(1100);
  const joystick = await p.locator(".joystick").boundingBox();
  await drag(joystick.x + 40, joystick.y + 40, 48, 0);
  await btn("Pause").tap();
  await p.getByText("Resume").tap();
  await btn("Pause").tap();
  await p.getByRole("button", { name: "Exit", exact: true }).click();
  await p.goto(base + "/games/auto-rickshaw-madness?beat=2");
  await p.getByText("Friend challenge · Beat 2 points").waitFor();
  await p.getByText("Start Game").tap();
  await p.waitForTimeout(1000);
  await drag(140, 420, 40, 0);
  const fps = await p.evaluate(
    () =>
      new Promise((resolve) => {
        let n = 0;
        const start = performance.now();
        function frame(time) {
          if (time - start >= 3000)
            resolve(Math.round((n * 1000) / (time - start)));
          else {
            n++;
            requestAnimationFrame(frame);
          }
        }
        requestAnimationFrame(frame);
      }),
  );
  console.log("Headless browser frames/s", fps);
  await p
    .getByText("Saved on device", { exact: false })
    .waitFor({ timeout: 100000 });
  const memory = await p.evaluate(
    () =>
      JSON.parse(localStorage.getItem("kp:guest")).habits[
        "auto-rickshaw-madness-1"
      ],
  );
  assert.ok(memory.examples.length > 0 && memory.examples.length <= 24);
  const points = parseInt(await p.locator(".score").innerText());
  assert.ok(points > 0);
  const [card] = await Promise.all([
    p.waitForEvent("download"),
    btn("Score card").click(),
  ]);
  assert.equal(card.suggestedFilename(), "KhelPop-" + points + ".png");
  assert.match(await p.getByText("WhatsApp").getAttribute("href"), /wa.me/);
  await btn("Retry").tap();
  await p.waitForTimeout(800);
  await btn("Pause").tap();
  await btn("Exit").tap();
  await p.reload();
  await p.getByText("Best " + points + " · Leaderboard").waitFor();
  await p.goto(base);
  await p.getByText("Recently Played").waitFor();
  assert.deepEqual(errors, []);
  console.log("Browser checks passed", points);
} finally {
  await browser.close();
}
