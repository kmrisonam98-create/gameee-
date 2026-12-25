import { chromium } from "playwright";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
require("tsx/cjs/api").register();
const { start, step } = require("../lib/simulation.ts");
const { escapeRoute } = require("./haunted.ts");
import assert from "node:assert/strict";
const base = "http://127.0.0.1:3100";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage();
  // The emulator's optional theme blocks its local script on slow CDNs.
  await p
    .context()
    .route(
      /^https:\/\/(unpkg\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//,
      (route) => route.abort(),
    );
  p.on("pageerror", (e) => console.log(e.message));
  let submitted;
  p.on("request", (request) => {
    if (
      request.method() === "POST" &&
      request.url() === base + "/api/play" &&
      request.postDataJSON().action === "finish"
    )
      submitted = request;
  });
  p.on("response", (r) => {
    if (r.url().includes("api/play")) console.log("api", r.status());
  });
  await p.goto(base + "/games/auto-rickshaw-madness", { timeout: 90000 });
  console.log("Waiting for account controls");
  const account = p.getByRole("button", { name: "Player profile" });
  await p.locator(".brief .play:enabled").waitFor({ timeout: 90000 });
  await account.click();
  const login = p.getByText("Sign in with Google");
  await login.waitFor();
  const [win] = await Promise.all([
    p.waitForEvent("popup", { timeout: 90000 }),
    login.click(),
  ]);
  await p.waitForTimeout(700);
  console.log(await p.locator("dialog[open]").innerText());
  assert.equal(new URL(win.url()).hostname, "127.0.0.1");
  await win.waitForTimeout(1200);
  console.log(await win.locator("body").innerText());
  const addAccount = win.getByText("Add new account");
  const generate = win.getByText("Auto-generate user information");
  await win.waitForLoadState("domcontentloaded");
  await addAccount.click();
  await generate.click();
  await win
    .getByText("Sign in with Google.com", { exact: true })
    .last()
    .click();
  await p.getByText("Sign out").waitFor();
  await p.getByRole("button", { name: "Close", exact: true }).click();
  await p.getByText("Start Game").click({ timeout: 70000 });
  await p
    .getByText("Saved to account", { exact: false })
    .waitFor({ timeout: 110000 });
  console.log("cloud", await p.locator(".overlay").innerText());
  assert.ok(submitted);
  const duplicate = await p.request.post(base + "/api/play", {
    headers: { authorization: submitted.headers().authorization },
    data: submitted.postDataJSON(),
  });
  assert.equal(duplicate.status(), 409);
  assert.equal(
    (
      await p.request.post(base + "/api/play", { data: { action: "profile" } })
    ).status(),
    401,
  );
  const direct = await p.request.get(
    "http://" +
      (process.env.FIRESTORE_EMULATOR_HOST || "127.0.0.1:8088") +
      "/v1/projects/demo-khelpop/databases/(default)/documents/players",
  );
  assert.equal(direct.status(), 403);
  console.log(
    "Duplicate run, anonymous API and direct database access rejected",
  );
  const again = await p.request.post(base + "/api/play", {
    headers: { authorization: submitted.headers().authorization },
    data: {
      action: "begin",
      game: "auto-rickshaw-madness",
      level: 1,
      prior: { examples: ["invalid"] },
    },
  });
  assert.equal(again.status(), 200);
  const { prior } = await again.json();
  assert.ok(prior.examples.length > 0 && prior.examples.length <= 24);
  assert.ok(prior.examples.every((x) => /^[0-2]{9}$/.test(x)));
  console.log("Server restored private opponent memory");
  await p.waitForTimeout(1600);
  const haunt = (data) =>
    p.request.post(base + "/api/play", {
      headers: { authorization: submitted.headers().authorization },
      data: { game: "bhoot-se-bhaag", ...data },
    });
  assert.equal((await haunt({ action: "begin", level: 7 })).status(), 400);
  const begin = await haunt({ action: "begin", level: 1 });
  assert.equal(begin.status(), 200);
  const session = await begin.json();
  const runner = start(session.game, session.seed, 1);
  let inputs = "";
  while (runner.tick < 960) {
    const n = escapeRoute(runner);
    inputs += n;
    step(runner, n);
  }
  assert.ok(runner.won);
  const finish = {
    action: "checkpoint",
    inputs: inputs.slice(0, 900),
    id: session.id,
    score: 999999,
  };
  assert.equal((await haunt(finish)).status(), 422);
  await p.waitForTimeout(Math.ceil((inputs.length * 1000) / 30));
  const checkpoint = await haunt(finish);
  assert.equal(checkpoint.status(), 200);
  assert.equal((await haunt(finish)).status(), 409);
  const saved = await haunt({
    ...finish,
    action: "finish",
    inputs: inputs.slice(900),
    offset: 900,
  });
  assert.equal(saved.status(), 200);
  const next = await saved.json();
  const midway = await checkpoint.json();
  assert.equal(midway.plays, next.plays);
  const snapshot = start(session.game, session.seed, 1);
  for (const input of inputs.slice(0, 900)) step(snapshot, Number(input));
  assert.equal(next.coins - midway.coins, runner.coins - snapshot.coins);
  assert.equal(midway.best[session.game], snapshot.points);
  assert.equal(
    (
      await haunt({
        ...finish,
        action: "finish",
        inputs: inputs.slice(900),
        offset: 900,
      })
    ).status(),
    409,
  );
  assert.equal(next.room, 7);
  assert.equal(next.level, 1);
  assert.equal(next.best[session.game], runner.points);
  assert.ok(next.awards.includes("Ghost Dodger"));
  assert.equal((await haunt({ action: "begin", level: 7 })).status(), 200);
  console.log(
    "Server verified bhoot replay, rejected locked stage and early submission, unlocked all seven",
  );
  const pts = parseInt(await p.locator(".score").innerText());
  await p.getByRole("button", { name: "Exit", exact: true }).click();
  await p.reload();
  await p.getByText("Best " + pts + " · Leaderboard").click();
  await p.locator(".row").first().waitFor();
  console.log("leaderboard", await p.locator("dialog[open]").innerText());
  assert.ok(
    (await p.locator("dialog .row").allTextContents()).some((t) =>
      t.endsWith(String(pts)),
    ),
  );
  await p.getByRole("button", { name: "Close", exact: true }).click();
  await account.click();
  await p.getByText("Sign out").click();
  await p.getByText("Guest player").waitFor();
  console.log("sign-out passed");
} finally {
  await browser.close();
}
