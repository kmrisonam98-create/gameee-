import { chromium } from "playwright";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { mkdirSync, writeFileSync } from "node:fs";
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import {start,step,roadMilestone} from "./lib/simulation"
import {games} from "./lib/games"
import {zone} from "./lib/routes"
import {createScene} from "./lib/scene"
const canvas=document.querySelector("canvas")
let r,view
window.init=(i)=>{
  r=start(games[i].id,746059)
  r.hp=roadMilestone // Inspect each district even when the driver is stationary.
  view=createScene(canvas,r,"#119867")
  view.frame(16)
}
window.shot=(k)=>{
  while(r.distance<k*(r.auto?173:156)+67&&!r.over)step(r,4)
  if(r.auto&&(k===1||k===2))view.toggleCamera()
  view.frame(33)
  return [zone(r),canvas.toDataURL().split(",")[1]]
}
`,
  },
  write: false,
  bundle: true,
  platform: "browser",
});
mkdirSync("test-results", { recursive: true });
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  for (const i of [0, 2]) {
    const page = await b.newPage();
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (e) => {
      if (e.type() === "error") errors.push(e.text());
    });
    await page.setContent('<canvas style="width:640px;height:372px"></canvas>');
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    await page.evaluate((i) => window.init(i), i);
    for (let k = 0; k < 4; k++) {
      const [zone, base64] = await page.evaluate((k) => window.shot(k), k);
      assert.equal(zone, k);
      writeFileSync(
        "test-results/district" + i + k + ".png",
        Buffer.from(base64, "base64"),
      );
    }
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log("All eight districts rendered");
} finally {
  await b.close();
}
