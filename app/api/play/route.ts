import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { randomInt, randomUUID } from "node:crypto";
import { checkPost, limiter, maxBody, submission } from "@/lib/play-policy";
import { config, cloud } from "@/lib/config";
import {
  empty,
  Hz,
  start,
  applyInputs,
  checkpointTicks,
  type Run,
  reward,
  memoryKey,
  type Profile,
} from "@/lib/simulation";
import { findGame, games } from "@/lib/games";
import { haunt, rooms } from "@/lib/bhoot";

export const runtime = "nodejs";
const privateJson = (value: unknown, status = 200) =>
  Response.json(value, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      ...(status === 429 ? { "Retry-After": "3" } : {}),
    },
  });
const error = (status: number) => privateJson({ error: status }, status);
const allowVerification = limiter(180, 900, 1);
const allowAccount = limiter(18, 36);
const allowStart = limiter(6, 15);
const allowRead = limiter(400, 2400, 1);
const boards = new Map<
  string,
  { expires: number; rows: Promise<{ name: string; score: number }[]> }
>();

function admin() {
  const projectId = config.projectId;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  return (
    getApps()[0] ??
    initializeApp({
      projectId,
      ...(clientEmail && privateKey
        ? { credential: cert({ projectId, clientEmail, privateKey }) }
        : {}),
    })
  );
}
export async function GET(req: Request) {
  const game = findGame(new URL(req.url).searchParams.get("game"));
  if (!game) return error(400);
  if (!cloud) return error(503);
  if (!allowRead("public")) return error(429);
  let entry = boards.get(game.id);
  try {
    if (!entry || Date.now() >= entry.expires) {
      // One read for simultaneous requests. Only four known game IDs can be keys.
      const rows = getFirestore(admin())
        .collection("boards/" + game.id + "/scores")
        .orderBy("score", "desc")
        .limit(20)
        .get()
        .then((s) =>
          s.docs.map((doc) => ({
            name: String(doc.get("name") || "Player").slice(0, 20),
            score: Number(doc.get("score")),
          })),
        );
      entry = { expires: Date.now() + 10000, rows };
      boards.set(game.id, entry);
    }
    return Response.json(await entry.rows, {
      headers: { "Cache-Control": "public, max-age=5, s-maxage=10" },
    });
  } catch {
    if (entry === boards.get(game.id)) boards.delete(game.id);
    return error(503);
  }
}
async function readBody(req: Request) {
  const reader = req.body?.getReader();
  if (!reader) return null;
  const chunks = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > maxBody) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks).toString());
}
export async function POST(req: Request) {
  if (!cloud) return error(503);
  const rejected = checkPost(req);
  if (rejected) return error(rejected);
  const token = req.headers
    .get("authorization")
    ?.match(/^Bearer ([^\s]{1,8192})$/)?.[1];
  if (!token) return error(401);
  const body = submission(
    await readBody(req).catch(() => null),
    checkpointTicks,
  );
  if (!body) return error(400);
  if (!allowVerification("verify")) return error(429);
  try {
    const account = await getAuth(admin())
      .verifyIdToken(token, true)
      .catch(() => null);
    if (!account || account.firebase.sign_in_provider !== "google.com")
      return error(401);
    if (
      !allowAccount(account.uid) ||
      (body.action === "begin" && !allowStart(account.uid))
    )
      return error(429);
    const db = getFirestore(admin());
    const player = db.collection("players").doc(account.uid);
    const current = player.collection("runs").doc("active");
    if (body.action === "profile")
      return privateJson((await player.get()).data() ?? empty());
    const game = findGame(body.game);
    if (!game) return error(400);
    const response = await db.runTransaction(async (tx) => {
      const [profile, active] = await tx.getAll(player, current);
      const p = (profile.data() ?? empty()) as Profile;
      const session = active.data();
      const now = Date.now();
      if (body.action === "begin") {
        if (session && now - session.created < 1500) return error(429);
        const level = game === games[1] || game.id === haunt ? body.level : 1;
        const unlocked =
          game.id === haunt
            ? Math.min(rooms.length, p.room ?? p.phera ?? 1)
            : p.level;
        if (!Number.isInteger(level) || level < 1 || level > unlocked)
          return error(400);
        const run = {
          game: game.id,
          level,
          prior: p.habits?.[memoryKey(game.id, level)] ?? null,
          seed: randomInt(1, 2147483647),
          id: randomUUID(),
          created: now,
        };
        tx.set(current, run);
        return privateJson(run);
      }
      if (
        !session ||
        session.id !== body.id ||
        session.game !== game.id ||
        (body.offset ?? 0) !== (session.offset ?? 0)
      )
        return error(409);
      if (
        now - session.created + 150 <
        ((body.offset + body.inputs.length) * 1000) / Hz
      )
        return error(422);
      const checkpoint = body.action === "checkpoint";
      const state: Run = session.state
        ? JSON.parse(session.state)
        : start(
            game.id,
            session.seed,
            session.level,
            session.prior ?? undefined,
          );
      const previousCoins = session.state ? state.coins : undefined;
      if (state.tick !== body.offset || state.id !== game.id) return error(409);
      const result =
        !checkpoint && state.tick && body.inputs === ""
          ? state
          : applyInputs(state, body.inputs);
      if (
        !result ||
        (checkpoint && result.over) ||
        now - session.created + 150 < (result.tick * 1000) / Hz
      )
        return error(422);
      const updated = reward(p, result, session.created, previousCoins);
      if (result.points > (p.best[game.id] ?? 0)) {
        tx.set(
          db.collection("boards/" + game.id + "/scores").doc(account.uid),
          {
            score: result.points,
            name:
              String(account.name || "Player")
                .trim()
                .split(/\s+/)[0]
                .slice(0, 20) || "Player",
          },
        );
      }
      tx.set(player, updated);
      if (checkpoint)
        tx.update(current, {
          state: JSON.stringify(result),
          offset: result.tick,
        });
      else tx.delete(current);
      return privateJson(updated);
    });
    if (response.ok && body.action !== "begin") boards.delete(game.id);
    return response;
  } catch {
    return error(503);
  }
}
