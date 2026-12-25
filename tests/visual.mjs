import { chromium } from "playwright";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ hasTouch: true });
p.on("pageerror", (e) => console.log("ERROR", e.message));
p.on("console", (e) => {
  if (["error", "warning"].includes(e.type()))
    console.log(e.text().slice(0, 260));
});
const base = process.env.BASE_URL || "http://127.0.0.1:3100";
try {
  for (const [i, id] of [
    "chappal-se-bach",
    "hostel-heist",
    "auto-rickshaw-madness",
  ].entries()) {
    const [width, height] = [
      [390, 844],
      [844, 390],
      [1280, 800],
    ][i];
    await p.setViewportSize({ width, height });
    await p.goto(base + "/games/" + id, { timeout: 100000 });
    await p.getByText("Start Game").click({ timeout: 80000 });
    await p.waitForTimeout(2800);
    console.log(
      await p
        .locator("body")
        .innerText()
        .then((t) => t.slice(-330)),
    );
    await p.screenshot({ path: "test-results/run" + i + ".png" });
    await p.keyboard.press("p");
    await p.getByText("Resume").click({ timeout: 6000 });
    await p.keyboard.down("ArrowLeft");
    await p.waitForTimeout(350);
    await p.keyboard.up("ArrowLeft");
    await p.keyboard.press("p");
    await p.getByRole("button", { name: "Exit", exact: true }).click();
  }
} finally {
  await b.close();
}
