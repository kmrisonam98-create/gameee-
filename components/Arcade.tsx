"use client";
import {
  useCallback,
  useContext,
  createContext,
  useState,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Trophy,
  Search,
  UserRound,
  House,
  Heart,
  X,
  Coins,
  CalendarDays,
  LogOut,
  ChevronDown,
  Medal,
  Gamepad2,
  Zap,
  Clock3,
  Star,
  Check,
} from "lucide-react";
import type { User } from "firebase/auth";
import { cloud } from "@/lib/config";
import {
  games,
  daily,
  url,
  findGame,
  type Id,
  type Game,
  skins,
} from "@/lib/games";
import {
  empty,
  reward,
  memoryKey,
  type Profile,
  type Run,
} from "@/lib/simulation";
import { GameArt } from "./GameArt";
import type { Habits } from "@/lib/opponents/model";

type Panel = "account" | "daily" | "board" | "search" | "favorites";
type Session = {
  id: string;
  seed: number;
  created: number;
  uid?: string;
  prior?: Habits | null;
};
function useStore() {
  const [profile, setProfile] = useState(empty);
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState("");
  const [favorites, setFav] = useState<Id[]>([]);
  const [recent, setRecent] = useState<Id[]>([]);
  const [scores, setScores] = useState<Partial<Record<Id, number[]>>>({});
  const [panel, show] = useState<Panel | null>(null);
  const [now, tick] = useState(0);
  const [board, setBoard] = useState<Game>(games[0]);
  const ranks = (g: Game) => {
    setBoard(g);
    show("board");
  };
  function read<T>(key: string, fallback: T): T {
    try {
      return (
        JSON.parse(localStorage.getItem("kp:" + key) || "null") ?? fallback
      );
    } catch {
      return fallback;
    }
  }
  function write(key: string, v: unknown) {
    try {
      localStorage.setItem("kp:" + key, JSON.stringify(v));
    } catch {
      setProblem("Device storage unavailable. Progress lasts for this visit.");
    }
  }
  async function request<T>(u: User, body: object): Promise<T> {
    const res = await fetch("/api/play", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + (await u.getIdToken()),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(
        process.env.NEXT_PUBLIC_AUTH_EMULATOR ? 60000 : 18000,
      ),
    });
    if (!res.ok) throw new Error(String(res.status));
    return res.json();
  }
  useEffect(() => {
    let timer: number;
    function scheduleDaily() {
      clearTimeout(timer);
      const time = Date.now();
      tick(time);
      timer = window.setTimeout(scheduleDaily, daily(time).expires - time + 50);
    }
    scheduleDaily();
    document.addEventListener("visibilitychange", scheduleDaily);
    const currentIds = (key: string) => [
      ...new Set(
        read<string[]>(key, [])
          .map(
            (id) =>
              findGame(id === "shaadi-ka-lafda" ? "bhoot-se-bhaag" : id)?.id,
          )
          .filter((id): id is Id => !!id),
      ),
    ];
    setFav(currentIds("favorites"));
    setRecent(currentIds("recent"));
    setScores(read("scores", {}));
    let active = true,
      off: (() => void) | undefined,
      version = 0;
    async function change(u: User | null) {
      const seq = ++version;
      setUser(u);
      setReady(false);
      setProblem("");
      setProfile(empty());
      try {
        const p = u
          ? await request<Profile>(u, { action: "profile" })
          : read("guest", empty());
        if (active && seq === version) {
          setProfile(p);
          setReady(true);
        }
      } catch {
        if (active && seq === version)
          setProblem(
            "Couldn’t load your account. Reload or sign out to play as a guest.",
          );
      }
    }
    if (cloud)
      import("@/lib/auth")
        .then((a) => {
          if (active) off = a.observe(change);
        })
        .catch(() => {
          change(null);
          setProblem("Google sign-in unavailable. Playing locally.");
        });
    else change(null);
    return () => {
      active = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", scheduleDaily);
      off?.();
    };
  }, []);
  const toggle = (id: Id) => {
    const list = favorites.includes(id)
      ? favorites.filter((i) => i !== id)
      : [id, ...favorites];
    setFav(list);
    write("favorites", list);
  };
  async function begin(game: Id, level: number): Promise<Session> {
    const session = user
      ? {
          ...(await request<Session>(user, { action: "begin", game, level })),
          uid: user.uid,
        }
      : {
          id: "guest",
          prior: profile.habits?.[memoryKey(game, level)],
          seed: crypto.getRandomValues(new Uint32Array(1))[0],
          created: Date.now(),
        };
    const list = [game, ...recent.filter((i) => i !== game)];
    setRecent(list);
    write("recent", list);
    return session;
  }
  async function finish(
    session: Session,
    run: Run,
    inputs: string,
    checkpoint = false,
  ) {
    if (session.uid !== user?.uid) throw new Error("Account changed");
    const next = user
      ? await request<Profile>(user, {
          action: checkpoint ? "checkpoint" : "finish",
          offset: run.tick - inputs.length,
          id: session.id,
          game: run.id,
          inputs,
        })
      : reward(profile, run, session.created);
    if (!user) {
      write("guest", next);
      const updated = {
        ...scores,
        [run.id]: [...(scores[run.id] ?? []), run.points]
          .sort((a, b) => b - a)
          .slice(0, 10),
      };
      write("scores", updated);
      setScores(updated);
    }
    setProfile(next);
    return next;
  }
  return {
    profile,
    user,
    ready,
    favorites,
    recent,
    scores,
    problem,
    setProblem,
    toggle,
    panel,
    show,
    board,
    ranks,
    now,
    begin,
    finish,
  };
}
const Context = createContext<ReturnType<typeof useStore> | null>(null);
export const useArcade = () => useContext(Context)!;
export function Logo() {
  return (
    <Link href="/" aria-label="KhelPop home" className="brand">
      <img src="/icon.svg" alt="" />
      Khel<span>Pop</span>
    </Link>
  );
}
export function Arcade({ children }: { children: ReactNode }) {
  const s = useStore();
  const { show, panel, ranks, user } = s;
  const path = usePathname();
  const game = findGame(path.split("/").pop()) || games[0];
  const close = useCallback(() => show(null), [show]);
  useEffect(() => {
    close();
  }, [path, close]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        !panel &&
        !document.querySelector(".stage") &&
        !(e.target instanceof HTMLInputElement)
      ) {
        e.preventDefault();
        show("search");
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [panel, show]);
  return (
    <Context.Provider value={s}>
      <a href="#main" className="skip">
        Skip to games
      </a>
      <header className="top">
        <nav aria-label="Main" className="wrap">
          <Logo />
          <button
            className="search"
            onClick={() => show("search")}
            aria-label="Search games"
          >
            <Search />
            <span>Search games...</span>
            <kbd>/</kbd>
          </button>
          <button
            className="navrank"
            aria-label="Leaderboard"
            onClick={() => ranks(game)}
          >
            <Trophy fill="#ffcc21" />
            <span>Leaderboard</span>
          </button>
          <button
            className="account"
            aria-label="Player profile"
            onClick={() => show("account")}
          >
            <span className="avatar">
              {user ? user.displayName?.[0] || "P" : <UserRound fill="white" />}
            </span>
            <ChevronDown size={18} />
          </button>
        </nav>
      </header>
      <main className="wrap" id="main">
        {s.problem && (
          <button className="notice" onClick={() => show("account")}>
            {s.problem}
          </button>
        )}
        {children}
      </main>
      <footer className="wrap">
        <Logo />
        <Link href="/privacy">Privacy policy</Link>
        <span>© KhelPop</span>
      </footer>
      <nav className="bottom" aria-label="Mobile">
        <Link href="/" aria-current={path === "/" ? "page" : undefined}>
          <House />
          Home
        </Link>
        <button onClick={() => show("favorites")}>
          <Heart />
          Favorites
        </button>
        <button onClick={() => show("daily")}>
          <CalendarDays />
          Daily
        </button>
        <button onClick={() => ranks(game)}>
          <Trophy />
          Ranks
        </button>
        <button onClick={() => show("account")}>
          <UserRound />
          Profile
        </button>
      </nav>
      {panel && <Popup close={close} panel={panel} />}
    </Context.Provider>
  );
}
function Popup({ close, panel }: { close: () => void; panel: Panel }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { favorites } = useArcade();
  const [query, setQuery] = useState("");
  const router = useRouter();
  useEffect(() => {
    const elem = ref.current!;
    elem.showModal();
    elem.querySelector("input")?.focus();
    return () => elem.close();
  }, []);
  const filtered = games.filter((g) =>
    panel === "favorites"
      ? favorites.includes(g.id)
      : (g.name + " " + g.category)
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
  );
  return (
    <dialog
      aria-labelledby="title"
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <div className="flex justify-between items-center gap-3 mb-5">
          <h2 id="title">
            {
              {
                account: "Player profile",
                daily: "Daily challenge",
                search: "Search games",
                favorites: "Favorites",
                board: "Leaderboard",
              }[panel]
            }
          </h2>
          <button className="round" onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        {panel === "account" ? (
          <Account />
        ) : panel === "board" ? (
          <Ranks />
        ) : panel === "daily" ? (
          <Daily />
        ) : (
          <>
            {panel === "search" && (
              <input
                type="search"
                aria-label="Game name or category"
                placeholder="Search by name or category"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && filtered.length) {
                    close();
                    router.push(url(filtered[0]));
                  }
                }}
              />
            )}
            {filtered.map((g) => (
              <Link className="result" key={g.id} onClick={close} href={url(g)}>
                <GameArt game={g} small />
                {g.name}
              </Link>
            ))}
            {!filtered.length && (
              <p>
                {panel === "search"
                  ? "No games found. Try a different title."
                  : "Tap the heart on a game to save it here."}
              </p>
            )}
          </>
        )}
      </section>
    </dialog>
  );
}
function Account() {
  const { profile: p, user, problem, setProblem } = useArcade();
  const [busy, setBusy] = useState(false);
  async function auth() {
    setBusy(true);
    setProblem("");
    try {
      const a = await import("@/lib/auth");
      if (user) await a.logout();
      else await a.login();
    } catch {
      setProblem(
        "Sign-in change didn’t complete. Check your connection and allow pop-ups.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <h3>{user?.displayName || "Guest player"}</h3>
      <div className="stats">
        <span>
          <Coins fill="gold" />
          {p.coins} coins
        </span>
        <span>
          <Gamepad2 />
          {p.plays} plays
        </span>
        <span>Hostel floor {p.level}</span>
        <span>Room {p.room ?? p.phera ?? 1}/7</span>
      </div>
      <h3>Personal bests</h3>
      {games.map((g) => (
        <div className="row" key={g.id}>
          {g.name}
          <b>{p.best[g.id] ?? "—"}</b>
        </div>
      ))}
      <h3 className="mt-4">Achievements</h3>
      <p>
        {p.awards.length
          ? p.awards
              .map((a) => (a === "Baraat Boss" ? "Ghost Dodger" : a))
              .join(" · ")
          : "Win a game to earn your first badge."}
      </p>
      <p className="my-3">
        {skins.filter((s) => p.coins >= s[1]).length} of 4 auto skins unlocked
      </p>
      <p>
        {user
          ? "Cloud saves on. Guest progress stays separate."
          : "Guest progress stays on this device."}
      </p>
      {cloud && (
        <button className="btn mt-4" disabled={busy} onClick={auth}>
          {user ? (
            <>
              <LogOut /> Sign out
            </>
          ) : (
            "Sign in with Google"
          )}
        </button>
      )}
      {problem && <p role="alert">{problem}</p>}
    </>
  );
}
function Ranks() {
  const { profile, board, ranks, scores } = useArcade();
  const [rows, setRows] = useState<{ name: string; score: number }[] | null>(
    null,
  );
  const [fail, setFail] = useState(false);
  useEffect(() => {
    if (!cloud) return;
    const c = new AbortController();
    setRows(null);
    setFail(false);
    fetch("/api/play?game=" + board.id, { signal: c.signal })
      .then((res) => {
        if (!res.ok) throw Error();
        return res.json();
      })
      .then(setRows)
      .catch(() => {
        if (!c.signal.aborted) setFail(true);
      });
    return () => c.abort();
  }, [board]);
  return (
    <>
      <select
        aria-label="Game"
        value={board.id}
        onChange={(e) => ranks(findGame(e.target.value)!)}
      >
        {games.map((g) => (
          <option key={g.id} value={g.id}>
            {g.name}
          </option>
        ))}
      </select>
      <div className="stats">
        <Medal /> Your best <b>{profile.best[board.id] ?? "—"}</b>
      </div>
      {!cloud ? (
        <>
          <h3>Top runs on this device</h3>
          {scores[board.id]?.length ? (
            scores[board.id]?.map((score, i) => (
              <div className="row" key={i}>
                {i + 1}. Guest<b>{score}</b>
              </div>
            ))
          ) : (
            <p>Finish a round to record your first score.</p>
          )}
        </>
      ) : fail ? (
        <p>Rankings unavailable. Reopen to try again.</p>
      ) : rows === null ? (
        <p>Loading…</p>
      ) : rows.length ? (
        rows.map((r, i) => (
          <div key={i} className="row">
            {i + 1}. {r.name}
            <b>{r.score}</b>
          </div>
        ))
      ) : (
        <p>No ranked runs yet. Sign in and set the first score!</p>
      )}
    </>
  );
}
export function Timer() {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const update = () => {
      if (!document.hidden && !document.querySelector(".stage"))
        setNow(Date.now());
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);
  if (!now) return <>--:--:--</>;
  return <>{new Date(daily(now).expires - now).toISOString().slice(11, 19)}</>;
}
export function Daily() {
  const { profile, now, show } = useArcade();
  if (!now) return null;
  const { game, target, day } = daily(now);
  const done = profile.daily === day;
  return (
    <div className="challenge">
      <div>
        <span className="flex gap-2 items-center font-bold">
          <Zap fill="gold" />
          Daily challenge · <Clock3 size={18} />
          <Timer />
        </span>
        <h3>
          Score {target} in {game.name}
        </h3>
        <p>
          {done
            ? "Complete! 20 bonus coins earned."
            : "Earn 20 bonus coins in one run."}
        </p>
      </div>
      <Link href={url(game)} onClick={() => show(null)} className="btn">
        {done ? <Check /> : <Star fill="white" />}
        {done ? "Play again" : "Take challenge"}
      </Link>
    </div>
  );
}
