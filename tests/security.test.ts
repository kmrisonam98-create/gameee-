import test from "node:test";
import assert from "node:assert/strict";
import { checkPost, limiter, submission } from "../lib/play-policy";
import { checkpointTicks } from "../lib/simulation";

const request = (headers: Record<string, string> = {}) =>
  new Request("https://khelpop.xyz/api/play", {
    method: "POST",
    headers: { "content-type": "application/json; charset=utf-8", ...headers },
  });
test("Browser writes accept same-origin JSON and reject other origins and encodings", () => {
  assert.equal(
    checkPost(
      request({
        origin: "https://khelpop.xyz",
        "sec-fetch-site": "same-origin",
      }),
    ),
    0,
  );
  assert.equal(checkPost(request({ origin: "https://other.invalid" })), 403);
  assert.equal(checkPost(request({ origin: "null" })), 403);
  assert.equal(checkPost(request({ "sec-fetch-site": "cross-site" })), 403);
  assert.equal(checkPost(request({ "content-type": "text/plain" })), 415);
  assert.equal(checkPost(request({ "content-encoding": "gzip" })), 415);
  assert.equal(checkPost(request({ "content-length": "2501" })), 413);
});
test("Run validation only forwards movement data and verified session identifiers", () => {
  const begin = { action: "begin", game: "hostel-heist", level: 1 };
  assert.deepEqual(
    submission({ ...begin, seed: 3, prior: {}, best: 999 }, checkpointTicks),
    begin,
  );
  const data = {
    action: "checkpoint",
    game: "hostel-heist",
    id: "3dfb97d6-0324-433a-931c-c6044ab9422e",
    offset: 0,
    inputs: "4".repeat(checkpointTicks),
  };
  assert.deepEqual(
    submission(
      { ...data, score: 15421, coins: 30000, state: {} },
      checkpointTicks,
    ),
    data,
  );
  for (const invalid of [
    { inputs: "" },
    { inputs: "a" },
    { offset: -1 },
    { offset: 17 },
    { id: "" },
    { action: "random" },
    { inputs: "4".repeat(checkpointTicks + 1) },
  ]) {
    assert.equal(
      submission({ ...data, ...invalid }, checkpointTicks),
      undefined,
    );
  }
  assert.equal(
    submission({ ...data, action: "finish", inputs: "" }, checkpointTicks),
    undefined,
  );
  assert.ok(
    submission(
      { ...data, offset: checkpointTicks, action: "finish", inputs: "" },
      checkpointTicks,
    ),
  );
});
test("Rate limits use separate balances, refill over time and reject repeated bursts", () => {
  const allow = limiter(2, 60);
  assert.ok(allow("a", 100));
  assert.ok(allow("a", 100));
  assert.ok(!allow("a", 100));
  assert.ok(allow("b", 100));
  assert.ok(!allow("a", 1099));
  assert.ok(allow("a", 1100));
  assert.ok(!allow("a", 1100));
});
