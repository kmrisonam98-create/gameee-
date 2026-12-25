// A per-process safety net. The host should also limit requests at the edge.
export function limiter(burst: number, perMinute: number, capacity = 4096) {
  const buckets = new Map<string, { tokens: number; at: number }>();
  return (key: string, now = Date.now()) => {
    const slot = buckets.get(key);
    const tokens = slot
      ? Math.min(
          burst,
          slot.tokens + (Math.max(0, now - slot.at) * perMinute) / 60000,
        )
      : burst;
    if (tokens < 1) return false;
    if (slot) buckets.delete(key);
    else if (buckets.size >= capacity)
      buckets.delete(buckets.keys().next().value!);
    buckets.set(key, { tokens: tokens - 1, at: now });
    return true;
  };
}
export function checkPost(req: Request) {
  const h = req.headers;
  const site = h.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return 403;
  const origin = h.get("origin");
  if (origin) {
    const url = new URL(req.url);
    const host = h.get("host") || url.host;
    if (
      origin !== "https://" + host &&
      !(
        origin === "http://" + host &&
        /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host)
      )
    )
      return 403;
  }
  if (
    h.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  )
    return 415;
  const length = h.get("content-length");
  if (length && (!/^\d+$/.test(length) || Number(length) > maxBody)) return 413;
  if (h.has("content-encoding") && h.get("content-encoding") !== "identity")
    return 415;
  return 0;
}
export const maxBody = 2500;
export type Submission =
  | { action: "profile" }
  | { action: "begin"; game: string; level: number }
  | {
      action: "checkpoint" | "finish";
      game: string;
      offset: number;
      id: string;
      inputs: string;
    };
export function submission(
  value: unknown,
  segment: number,
): Submission | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return;
  const {
    action,
    game,
    level,
    id,
    offset = 0,
    inputs,
  } = value as Record<string, unknown>;
  // Only copy accepted fields. Scores, balances, seeds and prior memory are server-owned.
  if (action === "profile") return { action };
  if (typeof game !== "string" || game.length > 64) return;
  if (action === "begin") {
    if (
      typeof level !== "number" ||
      !Number.isInteger(level) ||
      level < 1 ||
      level > 7
    )
      return;
    return { action, game, level };
  }
  if (action !== "finish" && action !== "checkpoint") return;
  if (
    typeof offset !== "number" ||
    !Number.isSafeInteger(offset) ||
    offset < 0 ||
    offset % segment
  )
    return;
  if (
    typeof id !== "string" ||
    !/^([a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12})$/i.test(
      id,
    )
  )
    return;
  if (
    typeof inputs !== "string" ||
    inputs.length > segment ||
    !/^\d*$/.test(inputs)
  )
    return;
  if (action === "checkpoint" && inputs.length !== segment) return;
  if (!offset && !inputs) return;
  return { action, game, id, offset, inputs };
}
