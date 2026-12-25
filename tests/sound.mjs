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
  viewport: { width: 320, height: 648 },
});
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
await p.addInitScript(() => {
  window.heard = [];
  const play = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (when, offset, duration) {
    const data = this.buffer.getChannelData(0);
    const hz = this.buffer.sampleRate;
    let peak = 0;
    for (
      let i = Math.floor(offset * hz);
      i < (offset + duration) * hz && i < data.length;
      i++
    )
      peak = Math.max(peak, Math.abs(data[i]));
    window.heard.push({
      id: Math.round(offset / 1.2),
      peak,
      running: this.context.state,
    });
    return play.apply(this, arguments);
  };
});
const btn = (name) => p.getByRole("button", { name, exact: true });
async function enter(id) {
  await p.goto(base + "/games/" + id);
  await p.getByText("Start Game").tap();
  await p.locator(".stage canvas").waitFor();
  await p.locator(".overlay").waitFor({ state: "detached" });
  await p.waitForTimeout(600);
  const fits = await p
    .locator(".hud")
    .evaluate((e) =>
      [...e.children].every(
        (el) =>
          el.getBoundingClientRect().left >= 0 &&
          el.getBoundingClientRect().right <= innerWidth,
      ),
    );
  assert.ok(fits, id + " HUD");
}
async function exit() {
  await btn("Pause").tap();
  await btn("Exit").tap();
}
try {
  await p.goto(base);
  assert.equal(
    await p.evaluate(
      () =>
        performance
          .getEntriesByType("resource")
          .filter((r) => r.name.endsWith("arcade.mp3")).length,
    ),
    0,
  );
  for (const [id, cue] of [
    ["bhoot-se-bhaag", 0],
    ["chappal-se-bach", 0],
    ["hostel-heist", 6],
    ["auto-rickshaw-madness", 7],
  ]) {
    await enter(id);
    await btn("Mute sound").waitFor();
    if (id === "bhoot-se-bhaag") await p.keyboard.press("Space");
    else if (cue === 0) await btn("Jump").tap();
    if (cue === 6) await btn("Smoke bomb").tap();
    await p.waitForFunction((n) => window.heard.some((s) => s.id === n), cue, {
      timeout: 12000,
    });
    const seen = await p.evaluate(() => window.heard);
    assert.ok(seen.every((s) => s.running === "running" && s.peak > 0.015));
    console.log(
      id,
      "audio",
      seen.map((x) => x.id),
    );
    if (id === "bhoot-se-bhaag") {
      await btn("Mute sound").tap();
      const count = await p.evaluate(() => window.heard.length);
      await p.waitForTimeout(1080);
      await p.keyboard.press("Space");
      await p.waitForTimeout(950);
      assert.equal(await p.evaluate(() => window.heard.length), count);
      await exit();
      await enter(id);
      await btn("Enable sound").waitFor();
      await p.keyboard.press("Space");
      assert.deepEqual(await p.evaluate(() => window.heard), []);
      await btn("Enable sound").tap();
      await p.waitForFunction(() => window.heard.length > 0);
    }
    await exit();
  }
  assert.deepEqual(errors, []);
  console.log(
    "Audio, mute persistence, pause and small-screen controls passed",
  );
} finally {
  await b.close();
}
