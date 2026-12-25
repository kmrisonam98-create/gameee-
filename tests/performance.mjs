// Use the same viewport and browser for local before/after comparisons.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const slug of [
    "",
    "chappal-se-bach",
    "auto-rickshaw-madness",
    "hostel-heist",
    "bhoot-se-bhaag",
  ]) {
    const p = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => {
      window.violations = [];
      document.addEventListener("securitypolicyviolation", (e) =>
        window.violations.push([e.effectiveDirective, e.blockedURI]),
      );
      window.measure = { bytes: 0, draws: 0 };
      const proto = WebGL2RenderingContext.prototype;
      const sub = proto.bufferSubData;
      proto.bufferSubData = function (
        target,
        offset,
        data,
        sourceOffset,
        length,
      ) {
        window.measure.bytes += length
          ? length * data.BYTES_PER_ELEMENT
          : data.byteLength;
        return sub.apply(this, arguments);
      };
      for (const fn of [
        "drawElements",
        "drawArrays",
        "drawElementsInstanced",
        "drawArraysInstanced",
      ]) {
        const draw = proto[fn];
        proto[fn] = function () {
          window.measure.draws++;
          return draw.apply(this, arguments);
        };
      }
    });
    await p.goto(base + (slug ? "/games/" + slug : "/"));
    await p.locator(slug ? ".brief .play:enabled" : ".hero").waitFor();
    await p.waitForTimeout(1200);
    const load = await p.evaluate(() => {
      const entries = performance.getEntriesByType("resource");
      return {
        kb: Math.round(entries.reduce((a, b) => a + b.transferSize, 0) / 1024),
        imagesKB: Math.round(
          entries
            .filter(
              (e) => e.initiatorType === "img" || e.name.includes("/art/"),
            )
            .reduce((a, b) => a + b.transferSize, 0) / 1024,
        ),
        js: entries.filter((e) => e.name.endsWith(".js")).length,
        paint: Math.round(
          performance.getEntriesByName("first-contentful-paint")[0]?.startTime,
        ),
      };
    });
    if (slug) {
      const start = Date.now();
      await p.locator(".brief .play").tap();
      await p.locator(".stage canvas").waitFor();
      await p.locator(".stage .overlay").waitFor({ state: "detached" });
      load.open = Date.now() - start;
      Object.assign(
        load,
        await p.evaluate(
          () =>
            new Promise((resolve) => {
              const times = [];
              let last = 0,
                begin = 0;
              requestAnimationFrame(function frame(now) {
                if (!begin) {
                  begin = now;
                  window.measure.bytes = window.measure.draws = 0;
                }
                if (last) times.push(now - last);
                last = now;
                if (now - begin < 3600) return requestAnimationFrame(frame);
                times.sort((a, b) => a - b);
                const n = times.length,
                  c = document.querySelector(".stage canvas");
                resolve({
                  fps: Math.round((n * 1000) / (now - begin)),
                  p95: Math.round(times[Math.floor(n * 0.95)]),
                  stalls: times.filter((x) => x > 51).length,
                  uploadKB: Math.round(window.measure.bytes / n / 1024),
                  draws: Math.round(window.measure.draws / n),
                  pixels: c.width * c.height,
                });
              });
            }),
        ),
      );
    }
    const violations = await p.evaluate(() => window.violations);
    console.log(slug || "home", JSON.stringify(load));
    assert.deepEqual(errors, []);
    assert.deepEqual(violations, []);
    await p.close();
  }
} finally {
  await browser.close();
}
