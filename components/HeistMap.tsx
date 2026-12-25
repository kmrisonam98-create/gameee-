import { objective, ready } from "@/lib/floors";
import type { Run } from "@/lib/simulation";
export function mapState(r: Run) {
  const m = r.mission!;
  const current = objective(r);
  const hold = m.tasks.find((t) => !t.done && t.charge);
  return {
    half: m.half,
    exit: m.exit,
    x: r.x,
    z: r.z,
    tasks: m.tasks.map((t) => ({ ...t })),
    snacks: r.items,
    guards: r.guards.map(({ x, z, stun }) => ({ x, z, stun })),
    walls: r.walls,
    smoke: m.smoke,
    charges: m.charges,
    current,
    open: ready(r),
    instruction: hold
      ? (hold.kind === "safe" ? "Opening safe " : "Hacking ") +
        Math.floor((hold.charge * 100) / (hold.kind === "safe" ? 33 : 24)) +
        "%"
      : current.label,
    angle: (Math.atan2(current.x - r.x, r.z - current.z) * 180) / Math.PI,
  };
}
export function HeistMap({
  data: d,
  go,
}: {
  data: ReturnType<typeof mapState>;
  go: (x: number, z: number) => void;
}) {
  const top = d.exit - 2,
    width = d.half * 2,
    depth = 6 - top;
  return (
    <svg
      className="heist-map"
      role="button"
      tabIndex={0}
      aria-label="Hostel map. Tap a destination or press Enter for the next objective"
      viewBox={[-d.half, top, width, depth].join(" ")}
      preserveAspectRatio="none"
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          e.stopPropagation();
          go(d.current.x, d.current.z);
        }
      }}
      onPointerDown={(e) => {
        const b = e.currentTarget.getBoundingClientRect();
        const x = ((e.clientX - b.left) * width) / b.width - d.half,
          z = top + ((e.clientY - b.top) * depth) / b.height;
        const dist = (p: { x: number; z: number }) =>
          Math.hypot(p.x - x, p.z - z);
        const closest = [
          ...d.snacks,
          ...d.tasks.filter((t) => !t.done),
          { x: 0, z: d.exit },
        ].sort((a, b) => dist(a) - dist(b))[0];
        if (dist(closest) < 2.1) go(closest.x, closest.z);
        else go(x, z);
      }}
    >
      <rect
        x={-1.8}
        y={top}
        width={3.6}
        height={1.65}
        fill={d.open ? "#aeff55" : "#8576a3"}
      />
      {d.walls.map(
        (w, i) =>
          w.style >= 0 && (
            <rect
              key={i}
              x={w.x - w.w / 2}
              y={w.z - w.d / 2}
              width={w.w}
              height={w.d}
              rx=".24"
              fill={w.style > 5 ? "#ff374e" : "#6e6b93"}
            />
          ),
      )}
      {d.snacks.map((o, i) => (
        <circle key={i} cx={o.x} cy={o.z} r=".75" fill="#ffd330" />
      ))}
      {d.tasks.map(
        (o, i) =>
          !o.done && (
            <rect
              key={i}
              x={o.x - 0.81}
              y={o.z - 0.81}
              width="1.62"
              height="1.62"
              fill={
                o.kind === "card"
                  ? "#ff932d"
                  : o.kind === "safe"
                    ? "#ff6def"
                    : "#49f8ff"
              }
            />
          ),
      )}
      {d.guards.map((g, i) => (
        <circle
          key={i}
          cx={g.x}
          cy={g.z}
          r=".68"
          fill={g.stun ? "#737498" : "#ff4159"}
        />
      ))}
      <circle
        cx={d.current.x}
        cy={d.current.z}
        r="1.39"
        fill="none"
        stroke="#fff"
        strokeWidth=".31"
      />
      <circle
        cx={d.x}
        cy={d.z}
        r=".95"
        fill="#afff5d"
        stroke="#fff"
        strokeWidth=".33"
      />
    </svg>
  );
}
