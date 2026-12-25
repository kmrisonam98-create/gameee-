import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
require("tsx/cjs/api").register();
const { games, url, site, artwork } = require("../lib/games.ts");
const base = new URL(
  process.argv.slice(2).find((arg) => !arg.startsWith("--")) ||
    "http://127.0.0.1:3000",
);
const local = ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname);
if (!local)
  assert.equal(base.protocol, "https:", "Use HTTPS for deployed sites");
const accounts = !process.argv.includes("--guest");
async function request(path, expectedType, status = 200, opts = {}) {
  const res = await fetch(new URL(path, base), {
    redirect: "manual",
    signal: AbortSignal.timeout(15000),
    ...opts,
  });
  assert.equal(
    res.status,
    status,
    path + " returned HTTP " + res.status + ", expected " + status,
  );
  if (expectedType)
    assert.match(res.headers.get("content-type") || "", expectedType, path);
  return res;
}
const nonces = new Set();
async function page(path) {
  const res = await request(path, /text\/html/);
  const policy = res.headers.get("content-security-policy") || "";
  const scripts = policy.match(/(?:^|;\s*)script-src ([^;]+)/)?.[1] || "";
  const nonce = scripts.match(/'nonce-([^']+)'/)?.[1];
  assert.ok(
    nonce && !nonces.has(nonce),
    "Missing or reused script nonce on " + path,
  );
  nonces.add(nonce);
  assert.doesNotMatch(scripts, /'unsafe-(eval|inline)'/);
  assert.match(policy, /frame-ancestors 'none'/);
  assert.match(res.headers.get("cache-control") || "", /private|no-store/);
  const html = await res.text();
  const tags = html.match(/<script\b[^>]*>/g) || [];
  assert.ok(
    tags.length && tags.every((tag) => tag.includes('nonce="' + nonce + '"')),
    "Check page script nonces on " + path,
  );
  assert.ok(
    /<title>[^<]*KhelPop/.test(html),
    path + " does not serve the KhelPop app",
  );
  const canonical = html.match(/rel="canonical" href="([^"]+)"/)?.[1];
  assert.ok(
    canonical && new URL(canonical).href === new URL(path, site).href,
    "Check the canonical URL for " + path,
  );
  return html;
}
async function asset(path, type) {
  const res = await request(path, type);
  assert.ok((await res.arrayBuffer()).byteLength > 256, path + " is empty");
}
await page("/");
// Repeat a URL to catch shared caches replaying a nonce.
await page("/");
await page("/privacy");
const xml = await (await request("/sitemap.xml", /xml/)).text();
const robots = await (await request("/robots.txt", /text\/plain/)).text();
assert.ok(robots.includes(site + "/sitemap.xml"));
for (const path of ["/", "/privacy", ...games.map(url)])
  assert.ok(
    xml.includes("<loc>" + site + path + "</loc>"),
    "Sitemap missing " + path,
  );
await asset("/arcade.mp3", /audio\//);
for (const game of games) {
  const html = await page(url(game));
  const poster = artwork(game, true);
  const cover = poster.replace(".webp", ".jpg");
  assert.ok(
    html.includes('property="og:image" content="' + site + cover + '"'),
    "Check share image for " + game.id,
  );
  for (const path of new Set([poster, artwork(game), cover]))
    await asset(path, /image\//);
  for (const path of new Set([poster, artwork(game)]))
    for (const width of [384, 768])
      await asset("/art/sizes/" + width + "-" + path.slice(5), /image\/webp/);
  await asset("/plays/" + game.art + ".mp4", /video\/mp4/);
  console.log("Page, metadata and media passed for", game.name);
}
for (const game of games) {
  const res = await request(
    "/api/play?game=" + game.id,
    /json/,
    accounts ? 200 : 503,
  );
  assert.match(res.headers.get("cache-control") || "", /no-store/);
  if (accounts)
    assert.ok(
      Array.isArray(await res.json()),
      "Leaderboard unavailable for " + game.id,
    );
  else await res.body.cancel();
}
const res = await request("/api/play", /json/, accounts ? 401 : 503, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: '{"action":"profile"}',
});
await res.body.cancel();
console.log(
  "Release checks passed",
  base.origin,
  accounts ? "with public boards and sign-in protection" : "in guest-only mode",
);
