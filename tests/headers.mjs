import assert from "node:assert/strict";
const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const seen = new Set();
for (const path of [
  "/",
  "/",
  "/games/hostel-heist",
  "/games/bhoot-se-bhaag",
  "/privacy",
]) {
  const res = await fetch(base + path);
  assert.equal(res.status, 200);
  const get = (k) => res.headers.get(k) || "";
  const policy = get("content-security-policy");
  const nonce = policy.match(/'nonce-([^']+)'/)?.[1];
  assert.ok(nonce && !seen.has(nonce));
  seen.add(nonce);
  assert.match(policy, /frame-ancestors 'none'/);
  assert.match(policy, /object-src 'none'/);
  assert.match(policy, /script-src-attr 'none'/);
  assert.doesNotMatch(
    policy.match(/script-src [^;]+/)[0],
    /unsafe-(eval|inline)/,
  );
  assert.equal(get("x-content-type-options"), "nosniff");
  assert.match(get("cache-control"), /no-store/);
  const html = await res.text();
  const scripts = html.match(/<script\b[^>]*>/g);
  assert.ok(scripts.length > 0);
  for (const tag of scripts)
    assert.ok(tag.includes('nonce="' + nonce + '"'), tag);
}
const media = await fetch(base + "/art/sizes/384-auto.webp");
assert.equal(media.status, 200);
assert.match(media.headers.get("cache-control"), /public/);
console.log(
  "Fresh CSP nonces, Next scripts, browser protections and media caching passed",
);
