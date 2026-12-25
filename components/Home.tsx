"use client";
import { GameArt } from "./GameArt";
import { canPreload } from "@/lib/warmup";
import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Heart,
  Star,
  Play,
  ArrowRight,
  ArrowLeft,
  Flame,
  LayoutGrid,
  Joystick,
  CarFront,
  Ghost,
  Footprints,
  History,
  Zap,
  Shuffle,
  Clapperboard,
  X,
} from "lucide-react";
import { artwork, games, url, type Game, findGame } from "@/lib/games";
import { useArcade, Daily, Timer } from "./Arcade";

const filters = [
  ["All Games", LayoutGrid, "white"],
  ["Arcade", Joystick, "#ffbd19"],
  ["Stealth", Ghost, "#be99ff"],
  ["Racing", CarFront, "#72dfff"],
  ["Platformer", Footprints, "#ff9072"],
  ["Favorites", Heart, "#ff7895"],
] as const;
export function Like({ game }: { game: Game }) {
  const { favorites, toggle } = useArcade();
  const active = favorites.includes(game.id);
  return (
    <button
      className="round like"
      aria-pressed={active}
      aria-label={
        (active ? "Remove from favorites: " : "Add to favorites: ") + game.name
      }
      onClick={() => toggle(game.id)}
    >
      <Heart fill={active ? "#ff668f" : "none"} />
    </button>
  );
}
export function Watch({ game, onStart }: { game: Game; onStart?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className="watch"
        aria-label={"Preview " + game.name}
        onClick={() => {
          setOpen(true);
          ref.current?.showModal();
        }}
      >
        <Clapperboard size={19} />
        Gameplay
      </button>
      <dialog
        className="preview"
        aria-label={game.name + " gameplay"}
        ref={ref}
        onClick={(e) => {
          if (e.target === ref.current) ref.current.close();
        }}
        onClose={() => setOpen(false)}
      >
        {open && (
          <section>
            <div className="preview-header">
              <h2>{game.name}</h2>
              <button
                className="round"
                aria-label="Close preview"
                onClick={() => ref.current?.close()}
              >
                <X />
              </button>
            </div>
            <video
              autoPlay
              muted
              playsInline
              loop
              controls
              poster={artwork(game)}
              aria-label={"Recorded gameplay of " + game.name}
              src={"/plays/" + game.art + ".mp4"}
            />
            <div className="preview-footer">
              <span>{game.controls}</span>
              {onStart ? (
                <button
                  className="btn"
                  onClick={() => {
                    ref.current?.close();
                    onStart();
                  }}
                >
                  <Play size={17} fill="currentColor" />
                  Start Game
                </button>
              ) : (
                <Link
                  href={url(game)}
                  className="btn"
                  onClick={() => ref.current?.close()}
                >
                  <Play size={17} fill="currentColor" />
                  Play Now
                </Link>
              )}
            </div>
          </section>
        )}
      </dialog>
    </>
  );
}
function Featured() {
  const [idx, set] = useState(0),
    game = games[idx];
  return (
    <section
      className={"hero slide" + idx}
      aria-label="Featured games"
      aria-roledescription="carousel"
    >
      <GameArt key={idx} className="keyart" game={game} featured />
      <div className="burst" />
      <div className="dotscreen" />
      <svg className="doodle" viewBox="0 0 100 100" aria-hidden>
        <path d="m27 55 15-43 9 4-19 41ZM41 67l42-39 7 10-46 34Zm11 15 42-15 3 9-43 11Z" />
      </svg>
      <div className="herotext" aria-live="polite">
        <div className="eyebrow">
          <Star fill="#ffdf38" color="#ffdf38" size={17} />
          Featured Game
        </div>
        <h1>
          {["Chappal", "Hostel", "Auto Rickshaw", "Bhoot"][idx]}{" "}
          <span>{["Se Bach", "Heist", "Madness", "Ka Lafda"][idx]}</span>
        </h1>
        <p>{game.tagline}</p>
        <div className="actions">
          <Link className="btn play" href={url(game)}>
            <Play fill="currentColor" />
            Play Now
          </Link>
          <Like game={game} />
        </div>
      </div>
      <Watch game={game} />
      <div className="pager">
        {games.map((g, i) => (
          <button
            key={g.id}
            aria-label={"Feature " + g.name}
            aria-current={i === idx}
            onClick={() => set(i)}
          />
        ))}
      </div>
      <div className="arrows">
        <button
          className="round"
          aria-label="Previous game"
          onClick={() => set((idx + games.length - 1) % games.length)}
        >
          <ArrowLeft />
        </button>
        <button
          className="round"
          aria-label="Next game"
          onClick={() => set((idx + 1) % games.length)}
        >
          <ArrowRight />
        </button>
      </div>
    </section>
  );
}
export function Cards({ list }: { list: readonly Game[] }) {
  const pending = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(pending.current), []);
  const [clip, setClip] = useState<Game | null>(null);
  return (
    <div className={list.length === 4 ? "cards four" : "cards"}>
      {list.map((game) => (
        <article
          className="card"
          key={game.id}
          onPointerEnter={(e) => {
            if (
              e.pointerType === "mouse" &&
              canPreload() &&
              matchMedia(
                "(hover:hover) and (prefers-reduced-motion: no-preference)",
              ).matches
            )
              pending.current = window.setTimeout(() => setClip(game), 180);
          }}
          onPointerLeave={() => {
            window.clearTimeout(pending.current);
            setClip(null);
          }}
        >
          <Link href={url(game)}>
            <div className="thumb">
              <GameArt game={game} />
              {clip === game && (
                <video
                  aria-hidden
                  muted
                  autoPlay
                  loop
                  playsInline
                  poster={"/art/sizes/384-" + game.art + ".webp"}
                  src={"/plays/" + game.art + ".mp4"}
                />
              )}
              <span className="badge3d">
                {clip === game
                  ? "GAMEPLAY"
                  : game.art === "bhoot"
                    ? "3D · NEW"
                    : "3D"}
              </span>
            </div>
            <div className="caption">
              <div>
                <h3>{game.name}</h3>
                <span>{game.category}</span>
              </div>
              <span className="round">
                <Play size={19} fill="currentColor" />
              </span>
            </div>
          </Link>
          <Like game={game} />
        </article>
      ))}
    </div>
  );
}
export default function Home() {
  const { favorites, recent, show } = useArcade();
  const [filter, change] = useState("All Games");
  const router = useRouter();
  const all = filter === filters[0][0];
  const list = games.filter(
    (g) =>
      all ||
      filter === g.category ||
      (filter === "Favorites" && favorites.includes(g.id)),
  );
  return (
    <>
      <Featured />
      <div className="tools">
        <div role="group" aria-label="Filter games" className="filters">
          {filters.map(([label, Icon, color]) => (
            <button
              key={label}
              aria-pressed={label === filter}
              onClick={() => change(label)}
            >
              <Icon fill={color} />
              {label}
            </button>
          ))}
        </div>
        <button className="daily" onClick={() => show("daily")}>
          <Zap fill="#ffcf03" />
          Daily Challenge
          <span>
            <Timer />
          </span>
        </button>
      </div>
      <section aria-live="polite">
        <div className="heading">
          <h2>
            <Flame fill="#ff6639" />
            {all
              ? "Popular Games"
              : filter === "Favorites"
                ? filter
                : filter + " Games"}
          </h2>
          <button
            className="shuffle"
            onClick={() =>
              router.push(url(games[Math.floor(Math.random() * games.length)]))
            }
          >
            <Shuffle size={19} />
            Surprise Me
          </button>
        </div>
        {list.length ? (
          <Cards list={list} />
        ) : (
          <p className="panel">Tap the heart on a game to save it here.</p>
        )}
      </section>
      {recent.length > 0 && (
        <section>
          <div className="heading">
            <h2>
              <History />
              Recently Played
            </h2>
          </div>
          <div className="recents">
            {recent.map(findGame).map(
              (g) =>
                g && (
                  <Link className="result" href={url(g)} key={g.id}>
                    <GameArt game={g} small />
                    {g.name}
                  </Link>
                ),
            )}
          </div>
        </section>
      )}
      <div className="mt-9">
        <Daily />
      </div>
      <div id="after-library" hidden aria-hidden="true" />
    </>
  );
}
