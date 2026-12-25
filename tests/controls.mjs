import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage({
  hasTouch: true,
  isMobile: true,
  viewport: { width: 390, height: 844 },
});
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.setDefaultTimeout(15000);
const cdp = await p.context().newCDPSession(p);
const touch = (type, x = 0, y = 0) =>
  cdp.send("Input.dispatchTouchEvent", {
    type,
    touchPoints: type === "touchEnd" ? [] : [{ x, y }],
  });
const btn = (name) => p.getByRole("button", { name, exact: true });
async function start(id) {
  await p.goto(base + "/games/" + id);
  await p.getByText("Start Game").tap();
  await p.locator(".stage .overlay").waitFor({ state: "detached" });
  await p.waitForFunction(
    () => document.querySelector(".stage canvas")?.width > 0,
  );
}
async function exit() {
  await btn("Pause").tap();
  await btn("Exit").tap();
}
try {
  await start("chappal-se-bach");
  await touch("touchStart", 190, 330);
  await touch("touchMove", 191, 423);
  await touch("touchEnd");
  await p.locator(".slide[aria-disabled=true]").waitFor();
  await p.locator(".slide[aria-disabled=false]").waitFor();
  await p.waitForTimeout(115);
  await btn("Jump").tap();

  await p.locator(".hop[aria-disabled=true]").waitFor();
  await exit();
  await start("hostel-heist");
  await p.locator(".heist-map").focus();
  await p.keyboard.press("Enter");
  await p.waitForFunction(() =>
    document.querySelector(".hud").innerText.includes("1/4"),
  );
  await btn("Smoke bomb").tap();
  await p.locator(".smoke:disabled").waitFor();
  await exit();
  await start("auto-rickshaw-madness");
  await btn("Switch camera").tap();
  assert.equal(await btn("Switch camera").getAttribute("aria-pressed"), "true");
  await p.screenshot({ path: "test-results/driver.png" });
  for (const label of ["Gas", "Brake"]) {
    const box = await btn(label).boundingBox();
    await touch("touchStart", box.x + 25, box.y + 25);
    await p.waitForFunction((gas) => {
      const n = parseInt(document.querySelector(".road-stats span").innerText);
      return gas ? n >= 90 : n < 57;
    }, label === "Gas");
    await touch("touchEnd");
  }
  await p.keyboard.press("c");
  await p.locator(".switch-view[aria-pressed=false]").waitFor();
  await exit();
  assert.deepEqual(errors, []);
  console.log(
    "Swipe down, jump, tap navigation, driver camera, gas and brake passed",
  );
} finally {
  await b.close();
}
