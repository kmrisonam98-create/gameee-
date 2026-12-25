"use client";
import { floors } from "@/lib/floors";
import { rooms, haunt } from "@/lib/bhoot";
import { unlockAudio, silence } from "@/lib/sound";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Play, Trophy, Coins, Star, Gamepad2 } from "lucide-react";
import { type Id, findGame, games, daily, skins } from "@/lib/games";
import { useArcade } from "./Arcade";
import { Like, Cards, Watch } from "./Home";
import { Stage } from "./Stage";

import { GameArt } from "./GameArt";
import { canPreload, loadScene } from "@/lib/warmup";
import "./game.css";

export default function GamePage({ id }: { id: Id }) {
  const game = findGame(id)!;
  const { profile, ready, ranks, now, begin } = useArcade();
  const [floor, setFloor] = useState(0),
    [skin, setSkin] = useState(0);
  const [target, setTarget] = useState(-1);
  const [loading, setLoading] = useState(false),
    [error, setError] = useState("");
  const [playing, setPlaying] = useState<Awaited<
    ReturnType<typeof begin>
  > | null>(null);
  const [activeLevel, setActiveLevel] = useState(1);
  useEffect(() => {
    const value = new URLSearchParams(location.search).get("beat");
    setTarget(value && /^\d{1,12}$/.test(value) ? Number(value) : -1);
  }, [id]);
  useEffect(() => {
    const warm = () => {
      if (canPreload()) void loadScene(id === haunt).catch(() => {});
    };
    if (window.requestIdleCallback) {
      const job = window.requestIdleCallback(warm, { timeout: 1200 });
      return () => window.cancelIdleCallback(job);
    }
    const job = window.setTimeout(warm, 350);
    return () => window.clearTimeout(job);
  }, [id]);
  const d = daily(now);
  async function launch(level: number) {
    silence();
    unlockAudio();
    setLoading(true);
    setError("");
    try {
      const [session] = await Promise.all([
        begin(game.id, level),
        loadScene(game.id === haunt),
      ]);
      setActiveLevel(level);
      setPlaying(session);
    } catch {
      setError(
        "Couldn’t start this run. Check your connection and try again in a moment.",
      );
    } finally {
      setLoading(false);
    }
  }
  const opened =
    game.id === haunt
      ? (profile.room ?? profile.phera ?? 1)
      : game === games[1]
        ? profile.level
        : 1;
  const chosen = Math.min(floor || opened, opened);
  return (
    <>
      <Link href="/" className="back">
        <ArrowLeft size={20} /> All games
      </Link>
      <section className="lobby panel">
        <div className="cover-wrap">
          <GameArt className="cover" game={game} featured />
          <Watch
            game={game}
            onStart={ready && !loading ? () => launch(chosen) : undefined}
          />
        </div>
        <div className="brief">
          <div className="flex gap-3 flex-wrap font-bold items-center">
            <span className="eyebrow">{game.category}</span>
            Endless{" "}
            <span className="flex items-center gap-1">
              <Coins fill="gold" size={19} />
              {profile.coins}
            </span>
          </div>
          <h1>{game.name}</h1>
          <p>{game.objective}</p>
          <p className="flex gap-2 my-4">
            <Gamepad2 />
            {game.controls}
          </p>
          {target >= 0 && (
            <strong className="mission">
              Friend challenge · Beat {target} points
            </strong>
          )}
          {now > 0 && d.game === game && (
            <strong className="mission">
              <Star fill="gold" size={19} />
              {profile.daily === d.day
                ? "Daily challenge complete"
                : "Daily challenge · Score " + d.target + " for 20 bonus coins"}
            </strong>
          )}
          {game === games[1] && (
            <label>
              Hostel floor
              <select
                value={chosen}
                onChange={(e) => setFloor(+e.target.value)}
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n} disabled={n > profile.level}>
                    {n} · {floors[n - 1].name} · {floors[n - 1].guards.length}{" "}
                    wardens {n > profile.level ? "(locked)" : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
          {game.id === haunt && (
            <label>
              Start from
              <select
                value={chosen}
                onChange={(e) => setFloor(+e.target.value)}
              >
                {rooms.map((name, i) => (
                  <option key={name} value={i + 1} disabled={i + 1 > opened}>
                    Room {i + 1} · {name}
                    {i + 1 > opened ? " (locked)" : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
          {game === games[2] && (
            <label>
              Auto skin
              <select value={skin} onChange={(e) => setSkin(+e.target.value)}>
                {skins.map(([name, price], i) => (
                  <option key={name} disabled={price > profile.coins} value={i}>
                    {name}{" "}
                    {price > profile.coins
                      ? " · unlock at " + price + " coins"
                      : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="opponent-card">
            <b>VS</b>
            <div>
              <strong>{game.rival}</strong>
              <p>{game.challenge}</p>
            </div>
          </div>
          {error && !playing && <p role="alert">{error}</p>}
          <div className="actions mt-5">
            <button
              className="btn play"
              onClick={() => launch(chosen)}
              disabled={loading || !ready}
            >
              <Play fill="currentColor" />
              {loading ? "Loading…" : "Start Game"}
            </button>
            <Like game={game} />
          </div>
          <button className="best" onClick={() => ranks(game)}>
            <Trophy fill="gold" />
            Best {profile.best[id] || 0} · Leaderboard
          </button>
        </div>
      </section>
      <div className="heading">
        <h2>More Games</h2>
      </div>
      <Cards list={games.filter((g) => g !== game)} />
      {playing && (
        <Stage
          key={playing.id + playing.seed}
          game={game}
          level={activeLevel}
          session={playing}
          skin={skins[skins[skin][1] <= profile.coins ? skin : 0][2]}
          target={target}
          exit={() => {
            setFloor(0);
            setPlaying(null);
          }}
          retry={launch}
          error={error}
          busy={loading}
        />
      )}
    </>
  );
}
