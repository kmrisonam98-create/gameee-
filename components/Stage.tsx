"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Camera,
  CloudFog,
  Volume2,
  VolumeX,
  Zap,
  Coins,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Share2,
  Download,
  MessageCircle,
  Copy,
  X,
} from "lucide-react";
import { type Game, games, url, artwork } from "@/lib/games";
import {
  start,
  step,
  checkpointTicks,
  Hz,
  clamp,
  type Run,
} from "@/lib/simulation";
import { HeistMap, mapState } from "./HeistMap";
import { loadScene } from "@/lib/warmup";
import { rooms, haunt } from "@/lib/bhoot";
import {
  gameSounds,
  silence,
  muted,
  toggleSound,
  unlockAudio,
} from "@/lib/sound";
import { floors, ready } from "@/lib/floors";
import { useArcade } from "./Arcade";
import { opponentWorker } from "@/lib/opponents/client";
import { chapters, zone, cue } from "@/lib/routes";
import { routeInput, routeTo } from "@/lib/stealth";
type Session = Awaited<ReturnType<ReturnType<typeof useArcade>["begin"]>>;
type Props = {
  game: Game;
  level: number;
  session: Session;
  skin: string;
  target: number;
  exit: () => void;
  retry: (level: number) => void;
  error: string;
  busy: boolean;
};
type Phase = "loading" | "playing" | "paused" | "over" | "failed";
function snapshot(r: Run) {
  const warning = r.items.find(
    (o) => !o.cleared && cue(o) && r.z - o.z < r.speed * 39,
  );
  const action = warning ? cue(warning) : "";
  const now = warning && (r.z - warning.z) / r.speed < 18;
  const alert = r.guards.some((g) => g.alarm);
  return {
    slide: r.slide,
    map: r.mission ? mapState(r) : null,
    chase: r.chase && {
      stage: r.chase.stage,
      falls: r.chase.falls,
      captures: r.chase.captures,
      running: r.chase.running,
      caught: r.chase.caught,
      cleared: r.chase.cleared,
      guide: r.chase.lap % 2 ? "← Escape" : "Escape →",
    },
    floor: r.level,
    floors: r.floorsCleared,
    location: r.chase
      ? (r.chase.lap ? "×" + (r.chase.lap + 1) + " · " : "") +
        rooms[r.chase.stage - 1]
      : r.goal
        ? r.initialLevel +
          r.floorsCleared -
          Number(r.won) +
          " · " +
          floors[r.level - 1].name
        : chapters[+r.auto][zone(r)],
    speed: Math.round(r.speed * Hz * 2.56 * 3.6),
    distance: Math.round(r.distance),
    passes: r.passes,
    tags: r.tags,
    duels: r.brain.attacks,
    feints: r.brain.feints,
    blocks: r.brain.blocks,
    calls: r.brain.calls,
    ambushes: r.brain.patrols,
    alert,
    message: alert
      ? "Spotted! Hide"
      : r.mission && ready(r) && !r.eventTicks
        ? "Reach the green exit"
        : warning
          ? action +
            (now ? " NOW!" : " · " + Math.ceil((r.z - warning.z) * 2.56) + " m")
          : r.eventTicks
            ? r.event
            : "",
    urgent: now || alert,
    hp: r.hp,
    streak: r.streak,
    jump: r.jump,
    points: r.points,
    elapsed: Math.floor(r.tick / Hz),
    coins: r.coins,
    won: r.won,
    count: r.goal - r.items.length,
    goal: r.goal,
  };
}
export function Stage({
  game,
  level,
  session,
  skin,
  target,
  exit,
  retry,
  error,
  busy,
}: Props) {
  const { finish, profile } = useArcade();
  const [hud, update] = useState(() =>
    snapshot(start(game.id, session.seed, level, session.prior ?? undefined)),
  );
  const [phase, setPhase] = useState<Phase>("loading");
  const [status, setStatus] = useState("");
  const [saved, setSaved] = useState(false);
  const modal = useRef<HTMLDialogElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    joystick = useRef<HTMLDivElement>(null);
  const retire = useRef(() => {}),
    pause = useRef(() => {}),
    direction = useRef<(dir: number) => void>(() => {}),
    release = useRef(() => {});
  const hop = useRef(() => {}),
    duck = useRef(() => {}),
    pedal = useRef(0),
    camera = useRef(() => {});
  const [driver, setDriver] = useState(false);
  const [quiet, setQuiet] = useState(muted);
  const hideInSmoke = useRef(() => {}),
    navigate = useRef<(x: number, z: number) => void>(() => {});
  const stealth = game === games[1],
    auto = game === games[2],
    chase = game.id === haunt;
  useEffect(() => {
    const dialog = modal.current!,
      element = canvas.current!;
    dialog.showModal();
    let live = true,
      paused = false,
      frame = 0,
      last = 0,
      acc = 0,
      inputs = "",
      drag = false,
      swiped = false;
    let targetX: number | undefined,
      held = 0,
      originX = 0,
      originY = 0,
      dx = 0,
      dz = 0;
    let view:
      ReturnType<(typeof import("@/lib/scene"))["createScene"]> | undefined;
    const keys = new Set<string>(),
      run = start(game.id, session.seed, level, session.prior ?? undefined);
    const sound = gameSounds(run);
    let heldAt = 0,
      jumpQueued = false,
      slideQueued = false;
    let path: ReturnType<typeof routeTo> = [];
    let bomb = false;
    let rivals: ReturnType<typeof opponentWorker>;
    let avgFrame = 17;
    let lastAction = 0;
    hideInSmoke.current = () => {
      if (!paused && run.mission?.charges && !run.mission.smoke) bomb = true;
    };
    navigate.current = (x, z) => {
      if (!paused && !run.over) path = routeTo(run.walls, run.x, run.z, x, z);
    };
    camera.current = () => {
      if (auto && view && !paused && !run.over) setDriver(view.toggleCamera());
    };
    hop.current = () => {
      if (!paused && !run.slide && (chase || !run.jump) && !run.over)
        jumpQueued = true;
    };
    duck.current = () => {
      if (!paused && !run.jump && !run.slide && !run.over) slideQueued = true;
    };
    let finger: number | undefined;
    let airborneDirection = 0;
    const reset = () => {
      finger = undefined;
      airborneDirection = 0;
      held = dx = dz = pedal.current = 0;
      path = [];
      bomb = false;
      slideQueued = false;
      jumpQueued = false;
      drag = false;
      keys.clear();
      targetX = undefined;
      if (joystick.current) joystick.current.style.transform = "";
    };
    const lose = () => {
      if (live) {
        paused = true;
        setPhase("failed");
      }
    };
    let pending = Promise.resolve();
    let syncFailed = false;
    let rebuild: (() => void) | undefined;
    function checkpoint() {
      const chunk = inputs;
      inputs = "";
      if (syncFailed) return;
      const state = structuredClone(run);
      pending = pending
        .then(async () => {
          if (!syncFailed) await finish(session, state, chunk, true);
        })
        .catch(() => {
          syncFailed = true;
          setStatus(
            "Score sync stopped. Check your connection and start a new run to reconnect.",
          );
        });
    }
    retire.current = () => {
      if (!paused || run.over) return;
      if (!run.tick) {
        exit();
        return;
      }
      run.over = true;
      rivals?.close();
      update(snapshot(run));
      void done();
    };
    const done = async () => {
      setPhase("over");
      setStatus("Saving score…");
      try {
        await pending;
        if (syncFailed) throw new Error("Checkpoint failed");
        const next = await finish(session, run, inputs);
        const badges = next.awards.filter((a) => !profile.awards.includes(a));
        setStatus(
          [
            next.daily !== profile.daily ? "+20 daily coins" : "",
            ...badges,
            run.points > (profile.best[game.id] || 0)
              ? "New personal best!"
              : "",
            session.uid ? "Saved to account" : "Saved on device",
          ]
            .filter(Boolean)
            .join(" · "),
        );
        setSaved(true);
      } catch {
        setStatus(
          "Score couldn’t be saved. Your connection or session may have expired.",
        );
      }
    };
    function loop(time: number) {
      if (!live || paused || !view) return;
      const dt = last ? Math.max(0, Math.min(250, time - last)) : 0;
      last = time;
      acc += dt;
      const prev = run.tick;
      while (acc >= 1000 / Hz && !run.over) {
        acc -= 1000 / Hz;
        const hor =
          Number(keys.has("arrowright") || keys.has("d")) -
          Number(keys.has("arrowleft") || keys.has("a"));
        const vert =
          Number(keys.has("arrowdown") || keys.has("s")) -
          Number(keys.has("arrowup") || keys.has("w"));
        let x = held || hor || dx || airborneDirection;
        if (targetX !== undefined)
          x =
            Math.abs(targetX - run.x) > (auto ? 0.151 : 0.125)
              ? Math.sign(targetX - run.x)
              : 0;
        if (stealth && (x || vert || dz)) path = [];
        const y = stealth
          ? vert || dz
          : auto
            ? pedal.current || vert
            : jumpQueued
              ? -1
              : slideQueued
                ? 1
                : 0;
        const input = bomb
          ? 9
          : path.length
            ? routeInput(run, path)
            : 4 + x + y * 3;
        bomb = false;
        jumpQueued = slideQueued = false;
        inputs += input;
        const floor = run.level;
        view.beforeStep();
        step(run, input, rivals);
        if (floor !== run.level) {
          reset();
          path = [];
          rebuild?.();
        }
        if (!run.over && inputs.length === checkpointTicks) checkpoint();
        sound.update(run);
        if (run.chase) {
          if (!run.jump) airborneDirection = 0;
          if (
            run.chase.reset &&
            (!run.chase.advance || finger !== undefined || airborneDirection)
          )
            reset();
        }
        if (run.immune === 45) path = [];
        view.destination(path.at(-1));
      }
      avgFrame = 0.9 * avgFrame + 0.1 * dt;

      // Keep control feedback immediate, even when the map and score update at a lower frequency.
      const action =
        Number(!!run.jump) +
        2 * Number(!!run.slide) +
        4 * Number(!!run.chase?.caught) +
        8 * Number(!!run.chase?.running) +
        16 * Number(!!run.mission?.smoke);
      if (
        prev !== run.tick &&
        (action !== lastAction ||
          run.over ||
          run.immune === 45 ||
          Math.floor(run.tick / (avgFrame < 30 ? 2 : 3)) !==
            Math.floor(prev / (avgFrame < 30 ? 2 : 3)))
      ) {
        lastAction = action;
        update(snapshot(run));
      }
      view.frame(dt, run.over ? 1 : Math.min(1, (acc * Hz) / 1000));
      if (run.over) {
        rivals?.close();
        void done();
        return;
      }
      frame = requestAnimationFrame(loop);
    }
    pause.current = () => {
      if (!view || run.over) return;
      paused = !paused;
      reset();
      if (paused) {
        silence();
        cancelAnimationFrame(frame);
        setPhase("paused");
      } else {
        unlockAudio();
        last = 0;
        setPhase("playing");
        frame = requestAnimationFrame(loop);
      }
    };
    const blur = () => {
      if (!paused && !run.over && view) pause.current();
    };
    const hide = () => {
      if (document.hidden) blur();
    };
    function lane(dir: number) {
      targetX = clamp(Math.round((targetX ?? run.x) / 3) * 3 + 3 * dir, -3, 3);
    }
    direction.current = (dir) => {
      if (auto) lane(dir);
      else {
        targetX = undefined;
        held = dir;
        heldAt = run.tick;
      }
    };
    release.current = () => {
      if (held && !chase && run.tick - heldAt < 4)
        targetX = clamp(run.x + held * 0.25 * (4 - run.tick + heldAt), -4, 4);
      held = 0;
    };
    function key(e: KeyboardEvent) {
      const k = e.key.toLowerCase();
      if (
        chase &&
        e.repeat &&
        ["a", "d", "arrowleft", "arrowright"].includes(k)
      ) {
        e.preventDefault();
        return;
      }
      if (stealth && k === " " && !paused && !run.over) {
        e.preventDefault();
        if (!e.repeat) hideInSmoke.current();
        return;
      }
      if (auto && k === "c" && !e.repeat) {
        camera.current();
        return;
      }
      if (
        !auto &&
        !stealth &&
        !chase &&
        (k === "arrowdown" || k === "s") &&
        !paused &&
        !run.over
      ) {
        e.preventDefault();
        if (!e.repeat) duck.current();
        return;
      }
      if (
        !stealth &&
        !auto &&
        !paused &&
        !run.over &&
        [" ", "w", "arrowup"].includes(k)
      ) {
        e.preventDefault();
        if (!e.repeat) hop.current();
        return;
      }
      if (k === "p" || (k === " " && e.target === dialog)) {
        e.preventDefault();
        if (!e.repeat) pause.current();
        return;
      }
      if (
        ![
          "a",
          "s",
          "w",
          "d",
          "arrowup",
          "arrowdown",
          "arrowleft",
          "arrowright",
        ].includes(k) ||
        paused
      )
        return;
      e.preventDefault();
      if (e.type === "keyup") {
        keys.delete(k);
        return;
      }
      if (auto) {
        if (["arrowright", "d", "arrowleft", "a"].includes(k)) {
          if (!e.repeat) lane(k === "d" || k === "arrowright" ? 1 : -1);
        } else keys.add(k);
      } else {
        targetX = undefined;
        keys.add(k);
      }
    }
    const pad = joystick.current?.parentElement;
    // One thumb can run and jump repeatedly. A second touch also jumps.
    function chasePointer(e: PointerEvent) {
      if (!run.chase || run.chase.reset) return;
      if (e.type === "pointerdown") {
        if (finger !== undefined) {
          hop.current();
          return;
        }
        element.setPointerCapture(e.pointerId);
        finger = e.pointerId;
        originX = e.clientX;
        originY = e.clientY;
        airborneDirection = 0;
        held = run.chase.lap % 2 ? -1 : 1;
        swiped = false;
        return;
      }
      if (finger !== e.pointerId) return;
      if (e.type === "pointercancel" || e.type === "lostpointercapture") {
        finger = undefined;
        held = airborneDirection = 0;
        return;
      }
      const mx = e.clientX - originX;
      const up = originY - e.clientY;
      if (up >= 20 && up > Math.abs(mx) * 0.65) {
        if (!swiped) hop.current();
        swiped = true;
        originX = e.clientX;
        originY = e.clientY;
      } else if (Math.abs(mx) >= 32 && Math.abs(mx) > Math.abs(up) * 1.4) {
        held = Math.sign(mx);
        originX = e.clientX;
        originY = e.clientY;
      } else if (up < -12) {
        originY = e.clientY;
        originX = e.clientX;
        swiped = false;
      }
      if (e.type === "pointerup") {
        // A flick that ends in midair still carries through to landing.
        airborneDirection = jumpQueued || run.jump ? held : 0;
        held = 0;
        finger = undefined;
      }
    }
    function pointer(e: PointerEvent) {
      if (chase && view && !paused && !run.over) return chasePointer(e);
      if (e.type === "lostpointercapture") return;
      if (!view || paused || run.over || !e.isPrimary) return;
      if (e.type === "pointerdown") {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        drag = true;
        path = [];
        swiped = false;
        const bounds =
          e.currentTarget === pad ? pad?.getBoundingClientRect() : null;
        originX = bounds ? bounds.left + bounds.width / 2 : e.clientX;
        originY = bounds ? bounds.top + bounds.height / 2 : e.clientY;
      }
      if (!drag) return;
      const x = e.clientX - originX,
        z = e.clientY - originY;
      if (stealth) {
        const len = Math.hypot(x, z);
        if (len >= 9) swiped = true;
        dx = Math.abs(x) > Math.max(6, len * 0.35) ? Math.sign(x) : 0;
        dz = Math.abs(z) > Math.max(6, len * 0.35) ? Math.sign(z) : 0;
        if (joystick.current)
          joystick.current.style.transform =
            "translate(" +
            (x * 26) / Math.max(26, len) +
            "px," +
            (z * 26) / Math.max(26, len) +
            "px)";
      } else if (auto) {
        if (Math.abs(x) > 24) {
          lane(Math.sign(x));
          originX = e.clientX;
          swiped = true;
        }
        if (e.type === "pointerup" && !swiped)
          targetX = clamp(Math.round(view.worldX(e.clientX) / 3) * 3, -3, 3);
      } else {
        if (!swiped && Math.abs(z) > 27 && Math.abs(z) > Math.abs(x) * 0.7) {
          if (z < 0) hop.current();
          else duck.current();
          swiped = true;
        }
        if (!swiped && Math.abs(x) > 6)
          targetX = clamp(view.worldX(e.clientX), -4, 4);
        if (!swiped && e.type === "pointerup")
          targetX = clamp(view.worldX(e.clientX), -4, 4);
      }
      if (e.type === "pointerup" || e.type === "pointercancel") {
        drag = false;
        if (stealth) {
          reset();
          if (
            !swiped &&
            e.type === "pointerup" &&
            e.currentTarget === element
          ) {
            const p = view.groundPoint(e.clientX, e.clientY);
            if (p) path = routeTo(run.walls, run.x, run.z, p.x, p.z);
          }
        }
      }
    }
    const areas = [element, pad].filter(Boolean) as HTMLElement[];
    const events = [
      "pointerdown",
      "pointerup",
      "pointercancel",
      "lostpointercapture",
      "pointermove",
    ] as const;
    for (const area of areas)
      for (const ev of events) area.addEventListener(ev, pointer);
    window.addEventListener("keydown", key);
    const up = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", hide);
    element.addEventListener("webglcontextlost", lose);
    loadScene(chase)
      .then(({ createScene }) => {
        if (!live) return;
        rebuild = () => {
          view?.dispose();
          view = createScene(element, run, skin);
        };
        view = createScene(element, run, skin);
        view.frame(16);
        rivals = opponentWorker();
        sound.start();
        setPhase("playing");
        frame = requestAnimationFrame(loop);
        hide();
      })
      .catch((error) => {
        console.error("KhelPop renderer setup failed", error);
        lose();
      });
    return () => {
      live = false;
      silence();
      rivals?.close();
      cancelAnimationFrame(frame);
      view?.dispose();
      dialog.close();
      for (const area of areas)
        for (const ev of events) area.removeEventListener(ev, pointer);
      window.removeEventListener("keydown", key);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", hide);
      element.removeEventListener("webglcontextlost", lose);
    };
  }, []);
  const over = phase === "over",
    failed = phase === "failed";

  return (
    <dialog
      ref={modal}
      className={"stage " + game.art}
      aria-label={game.name}
      onCancel={(e) => {
        e.preventDefault();
        if (over || failed) exit();
        else pause.current();
      }}
    >
      <div className="hud">
        {hud.chase ? (
          <div
            className="room-number"
            aria-label={"Room " + hud.chase.stage + " of 7"}
          >
            {hud.chase.stage}/7
          </div>
        ) : (
          <div className="lives" aria-label={hud.hp + " lives"}>
            {[1, 2, 3].map((n) => (
              <Heart key={n} fill={hud.hp >= n ? "#ff5571" : "#aaa"} />
            ))}
          </div>
        )}
        <strong>
          {hud.points} <small>PTS</small>
        </strong>
        <span>
          {stealth ? (
            hud.count + "/" + hud.goal + " snacks"
          ) : (
            <>
              <Coins fill="gold" />
              {hud.coins}
            </>
          )}
        </span>
        <span>
          <Timer />
          {Math.floor(hud.elapsed / 60)}:
          {String(hud.elapsed % 60).padStart(2, "0")}
        </span>
        <button
          className="round audio-toggle"
          aria-label={quiet ? "Enable sound" : "Mute sound"}
          onClick={() => setQuiet(toggleSound())}
        >
          {quiet ? <VolumeX /> : <Volume2 />}
        </button>
        <button
          className="round"
          aria-label="Pause"
          onClick={() => pause.current()}
        >
          <Pause fill="currentColor" />
        </button>
      </div>
      <div className="route-info">
        <div className="road-stats">
          <b>{hud.location}</b>
          <span>
            {stealth ? (
              <>
                {hud.map?.instruction}{" "}
                <ArrowUp
                  size={15}
                  strokeWidth={3}
                  style={{
                    display: "inline",
                    transform: "rotate(" + hud.map?.angle + "deg)",
                  }}
                />
              </>
            ) : hud.chase ? (
              hud.chase.guide
            ) : auto ? (
              hud.speed + " km/h · " + hud.passes + " passed"
            ) : (
              hud.distance + " m"
            )}
          </span>
        </div>
        {hud.map && (
          <HeistMap data={hud.map} go={(x, z) => navigate.current(x, z)} />
        )}
        {auto && (
          <button
            className="switch-view"
            aria-label="Switch camera"
            aria-pressed={driver}
            onClick={() => camera.current()}
          >
            <Camera size={18} />
            {driver ? "Chase" : "Driver"}
          </button>
        )}
      </div>
      {hud.message ? (
        <div className={"chain prompt" + (hud.urgent ? " urgent" : "")}>
          {hud.message}
        </div>
      ) : (
        hud.streak >= 5 && (
          <div className="chain">
            <Zap fill="gold" size={18} /> 2× · {hud.streak} streak
          </div>
        )
      )}
      {(stealth ? hud.count : hud.coins) > 0 && (
        <div
          className="pickup"
          key={"pickup-" + (stealth ? hud.count : hud.coins)}
        >
          {stealth ? "+100" : hud.streak >= 5 ? "+50" : "+25"}
        </div>
      )}
      <canvas
        ref={canvas}
        aria-label={game.objective}
        data-motion={
          hud.chase
            ? hud.chase.caught
              ? "caught"
              : hud.jump
                ? "jump"
                : hud.chase.running
                  ? "chasing"
                  : "ready"
            : undefined
        }
      />
      {hud.hp < 3 && <div key={"hit-" + hud.hp} className="hit" aria-hidden />}
      {chase ? (
        <div className="chase-help">
          <span>Hold to run · Swipe ↑ to jump</span>
          <span>← → Move · Space to jump</span>
        </div>
      ) : (
        <div className="pad">
          {stealth ? (
            <>
              <div className="joystick" aria-label="Drag joystick">
                <div ref={joystick} />
              </div>
              {hud.map && (
                <button
                  className="round smoke"
                  aria-label="Smoke bomb"
                  disabled={!hud.map.charges || !!hud.map.smoke}
                  onClick={() => hideInSmoke.current()}
                >
                  <CloudFog />
                  <span>
                    {hud.map.smoke
                      ? Math.ceil(hud.map.smoke / Hz) + "s"
                      : "Smoke ×" + hud.map.charges}
                  </span>
                </button>
              )}
            </>
          ) : (
            [-1, 1].map((dir) => (
              <button
                key={dir}
                aria-label={dir < 0 ? "Move left" : "Move right"}
                className="round"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  direction.current(dir);
                }}
                onLostPointerCapture={() => release.current()}
                onClick={(e) => {
                  if (!e.detail) {
                    direction.current(dir);
                    setTimeout(() => release.current(), 135);
                  }
                }}
              >
                {dir < 0 ? <ArrowLeft /> : <ArrowRight />}
              </button>
            ))
          )}
          {auto && (
            <div className="maneuvers">
              {[1, -1].map((v) => (
                <button
                  key={v}
                  className={"round " + (v > 0 ? "brake" : "gas")}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    pedal.current = v;
                  }}
                  onLostPointerCapture={() => {
                    if (pedal.current === v) pedal.current = 0;
                  }}
                  onKeyDown={(e) => {
                    if (e.key === " " || e.key === "Enter") pedal.current = v;
                  }}
                  onKeyUp={() => (pedal.current = 0)}
                  onBlur={() => (pedal.current = 0)}
                >
                  {v > 0 ? "Brake" : "Gas"}
                </button>
              ))}
            </div>
          )}
          {!stealth && !auto && (
            <div className="maneuvers">
              <button
                className="round slide"
                aria-label="Slide"
                aria-disabled={!!hud.jump || !!hud.slide}
                onPointerDown={() => duck.current()}
                onClick={(e) => {
                  if (!e.detail) duck.current();
                }}
              >
                <ArrowDown />
              </button>
              <button
                className="round hop"
                aria-label="Jump"
                aria-disabled={!!hud.jump || !!hud.slide}
                onPointerDown={() => hop.current()}
                onClick={(e) => {
                  if (!e.detail) hop.current();
                }}
              >
                <ArrowUp />
              </button>
            </div>
          )}
          <span className="hint">
            {stealth
              ? "Tap the map to move · Space for smoke"
              : auto
                ? "← → steer · ↑ gas · ↓ brake · C camera"
                : "← → dodge · ↑ jump · ↓ slide"}
          </span>
        </div>
      )}
      {phase !== "playing" && (
        <div className="overlay">
          <section className="panel">
            <h2>
              {failed
                ? chase
                  ? "Display unavailable"
                  : "3D unavailable"
                : over
                  ? hud.hp
                    ? "Run complete"
                    : stealth
                      ? "Busted!"
                      : "Game over"
                  : phase === "loading"
                    ? "Loading…"
                    : "Paused"}
            </h2>
            {failed ? (
              <p>
                {chase
                  ? "Reload the page to restart the game."
                  : "Enable WebGL 2 or try a browser with hardware acceleration."}
              </p>
            ) : over ? (
              <>
                {hud.won && chase && <b>Haveli escaped!</b>}
                <div className="score">{hud.points} pts</div>
                <p>
                  +{hud.coins} coins ·{" "}
                  {hud.chase
                    ? hud.chase.cleared + " rooms cleared"
                    : stealth
                      ? hud.floors +
                        " floors cleared · " +
                        hud.tags +
                        " stunned"
                      : hud.distance +
                        " m" +
                        (auto ? " · " + hud.passes + " overtakes" : "")}
                </p>
                <p className="duel-result">
                  {hud.chase
                    ? "Room " +
                      hud.chase.stage +
                      " · " +
                      hud.chase.falls +
                      " falls · " +
                      hud.chase.captures +
                      " catches"
                    : stealth
                      ? hud.ambushes +
                        " patrol changes · " +
                        hud.calls +
                        " backup calls"
                      : auto
                        ? hud.duels +
                          " rival sprints · " +
                          hud.blocks +
                          " cut-ins"
                        : hud.duels + " throws · " + hud.feints + " fakes"}
                </p>
                {target >= 0 && (
                  <p>
                    {hud.points > target
                      ? "Friend challenge won!"
                      : "Target to beat · " + target}
                  </p>
                )}
                <p role="status">{status}</p>
              </>
            ) : (
              <p>{status || game.controls}</p>
            )}

            {error && <p role="alert">{error}</p>}
            <div className="flex flex-wrap justify-center gap-3 my-4">
              {phase === "paused" && (
                <button className="btn" onClick={() => pause.current()}>
                  <Play /> Resume
                </button>
              )}
              {phase === "paused" && (
                <button className="btn" onClick={() => retire.current()}>
                  End &amp; save
                </button>
              )}
              {over && (
                <button
                  className="btn"
                  disabled={busy || status === "Saving score…"}
                  onClick={() =>
                    retry(saved ? (hud.chase?.stage ?? hud.floor) : level)
                  }
                >
                  <RotateCcw />
                  Retry
                </button>
              )}
              <button
                className="btn secondary"
                disabled={status === "Saving score…"}
                onClick={exit}
              >
                <X />
                Exit
              </button>
            </div>
            {over && <Share game={game} points={hud.points} />}
          </section>
        </div>
      )}
    </dialog>
  );
}
function Share({ game, points }: { game: Game; points: number }) {
  const [msg, note] = useState("");
  const link = location.origin + url(game) + "?beat=" + points;
  const text =
    "I scored " + points + " in " + game.name + " on KhelPop. Can you beat me?";
  async function card() {
    try {
      const img = new Image();
      img.src = artwork(game, true);
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = 960;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#ffda35";
      ctx.fillRect(0, 0, 1080, 960);
      ctx.drawImage(img, 0, 0, 1080, 604);
      ctx.fillStyle = "#161219";
      ctx.fillRect(0, 600, 1080, 9);
      ctx.textAlign = "center";
      ctx.font = '55px "Lilita One"';
      ctx.fillText(game.name, 540, 687);
      ctx.font = '120px "Lilita One"';
      ctx.fillText(points + " points", 540, 815);
      ctx.font = 'bold 42px "Outfit Variable"';
      ctx.fillText("Beat my score at khelpop.xyz", 540, 907);
      const a = document.createElement("a");
      a.href = canvas.toDataURL();
      a.download = "KhelPop-" + points + ".png";
      a.click();
    } catch {
      note("Couldn’t download. Try sharing the link.");
    }
  }
  return (
    <div className="share">
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(link);
            note("Challenge link copied!");
          } catch {
            note(link);
          }
        }}
      >
        <Copy />
        Challenge
      </button>
      <a
        target="_blank"
        rel="noreferrer"
        href={"https://wa.me/?text=" + encodeURIComponent(text + " " + link)}
      >
        <MessageCircle />
        WhatsApp
      </a>
      <button onClick={card}>
        <Download />
        Score card
      </button>
      {typeof navigator.share === "function" && (
        <button
          onClick={() =>
            navigator
              .share({ text, url: link })
              .catch(() => note("Sharing cancelled"))
          }
        >
          <Share2 />
          Share
        </button>
      )}
      {msg && <p role="status">{msg}</p>}
    </div>
  );
}
