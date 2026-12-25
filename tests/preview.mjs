// Capture deterministic game runs with the live renderer. FFmpeg receives 30 silent frames per second.
import { build } from "esbuild";
import { readFileSync, mkdirSync } from "node:fs";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { chromium } from "playwright";
const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
 import {start,step} from './lib/simulation'
 import {heist} from './tests/strategy'
 import {cue} from './lib/routes'
 import {games} from './lib/games'
 import {createScene} from './lib/scene'
 import {createScene as haunt} from './lib/3d/bhoot'

 import {escapeRoute} from './tests/haunted'
 const canvas=document.querySelector("canvas")
 let r,view
 function advance(run){
 const t=run.tick
 if(run.chase)step(run,escapeRoute(run))
 else if(run.goal){
 step(run,t<12?4:heist(run))
 }else{
 const target=t<19?0:t<65?-3:t<100?0:t<138?3:t<172?0:-3
 const x=Math.abs(target-run.x)>.13?Math.sign(target-run.x):0
 const next=run.items.find(o=>cue(o)&&!o.cleared&&(run.z-o.z)/run.speed<13)
 step(run,4+x+(run.auto?(t>69?-3:0):next?.kind==="awning"?3:next||t===48?-3:0))
 }
 }
 window.begin=(i)=>{
 let best=-1,choice=2
 if(i===0||i===2)for(let j=1;j<380;j++){
 const test=start(games[i].id,j)
 let variety=new Set()
 for(let k=0;k<205&&!test.over;k++){advance(test);for(const item of test.items)variety.add(item.kind)}
 const value=test.hp*100+test.coins+variety.size*2
 if(value>best){choice=j;best=value}
 }
 r=start(games[i].id,choice)
 view=(i===3?haunt:createScene)(canvas,r,"#0d955d")
 view.frame(16)
 }
 window.cover=()=>{Object.assign(r.chase,{x:13.2,ghostX:10.8,y:.51,age:32,grace:0});r.vx=1;view.frame(16,1,true)}
 window.restartChase=()=>{Object.assign(r,start(games[3].id,2))}
 window.render=()=>{
 if(!r.over)advance(r)
 if(r.auto&&r.tick===106)view.toggleCamera()
 view.frame(16)
 return canvas.toDataURL("image/jpeg",.95).split(",")[1]
 }`,
  },
  bundle: true,
  write: false,
  platform: "browser",
  minify: true,
});
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const lilita = readFileSync(
  "node_modules/@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2",
).toString("base64");
const outfit = readFileSync(
  "node_modules/@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2",
).toString("base64");
mkdirSync("public/plays", { recursive: true });
try {
  for (const [i, name] of ["chappal", "hostel", "auto", "bhoot"].entries()) {
    if (process.env.ONLY_GAME && name !== process.env.ONLY_GAME) continue;
    const p = await browser.newPage({ viewport: { width: 832, height: 468 } });
    p.on("pageerror", console.error);
    p.on("console", (msg) => {
      if (msg.type() === "error") console.error(msg.text());
    });
    await p.setContent(
      '<style>@font-face{font-family:"Lilita One";src:url(data:font/woff2;base64,' +
        lilita +
        ')}@font-face{font-family:"Outfit Variable";src:url(data:font/woff2;base64,' +
        outfit +
        ")}canvas{width:832px;height:468px}</style><canvas></canvas>",
    );
    await p.addScriptTag({ content: bundle.outputFiles[0].text });
    await p.evaluate(async (i) => {
      await document.fonts.load('82px "Lilita One"');
      await document.fonts.load('900 25px "Outfit Variable"');
      window.begin(i);
    }, i);
    if (i === 3) {
      const sharp = (await import("sharp")).default;
      const data = await p.evaluate(() => {
        window.cover();
        const image = document
          .querySelector("canvas")
          .toDataURL()
          .split(",")[1];
        return image;
      });
      const card = sharp(Buffer.from(data, "base64"));
      await card
        .clone()
        .resize(1280, 720)
        .webp({ quality: 94 })
        .toFile("public/art/bhoot.webp");
      await card
        .clone()
        .resize(1200, 630)
        .jpeg({ quality: 92 })
        .toFile("public/art/bhoot.jpg");
      await p.evaluate(() => window.restartChase());
    }
    const ff = spawn(
      "ffmpeg",
      [
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-f",
        "image2pipe",
        "-framerate",
        "30",
        "-c:v",
        "mjpeg",
        "-i",
        "pipe:0",
        "-an",
        "-c:v",
        "libx264",
        "-threads",
        "2",
        "-preset",
        "fast",
        "-crf",
        "22",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        "public/plays/" + name + ".mp4",
      ],
      { windowsHide: true, stdio: ["pipe", "ignore", "inherit"] },
    );
    const finished = once(ff, "close");
    for (let j = 0; j < 180; j++) {
      const data = await p.evaluate(() => window.render());
      if (!ff.stdin.write(Buffer.from(data, "base64")))
        await once(ff.stdin, "drain");
    }
    ff.stdin.end();
    if ((await finished)[0]) throw Error("encoding failed");
    console.log(name, "captured");
    await p.close();
  }
} finally {
  await browser.close();
}
