import type { Run, Item } from "../simulation";
import { guess, style, chance } from "./model";
const smooth = (x: number) => {
  const v = Math.max(0, Math.min(x, 1));
  return v * v * (3 - 2 * v);
};
function say(r: Run, line: string, ticks = 28) {
  r.event = line;
  r.eventTicks = ticks;
}
export function encounter(r: Run) {
  const b = r.brain;
  if (b.waves !== b.nextAttack) {
    b.waves++;
    return false;
  }
  // Let the previous wave resolve. A rival entering through a passing truck
  // would obscure both the vehicle and the signal to counter-steer.
  const occupied = (lane: number) =>
    r.items.some(
      (o) => o.kind !== "coin" && Math.abs(o.x - lane) < 1.9 && o.z < r.z + 4.2,
    );
  if (
    r.auto &&
    (r.items.some((o) => o.kind !== "coin" && !o.cleared) ||
      ((r.x > 1 || occupied(3)) && (r.x < -1 || occupied(-3))))
  ) {
    r.next = r.tick + 1;
    return true;
  }
  b.waves++;
  b.nextAttack += 3 + Number(chance(r) < 0.38);
  b.attacks++;
  if (r.auto) {
    // A fast driver attracts a longer sprint. A frequent braker gets a slower cut-in.
    const pace = -style(r, 6);
    const preferLeft = r.x > 1 || (r.x >= -1 && chance(r) < 0.5);
    const from = occupied(3) || (preferLeft && !occupied(-3)) ? -3 : 3;
    const target = guess(r) * 3;
    r.items.push({
      kind: "rival",
      x: from,
      z: r.z + 2.7,
      from,
      born: r.tick,
      speed: 0,
      drift: 0,
      paint: b.attacks % 2,
      boost: pace,
      velocity: 0.128 + pace * 0.035,
      target,
    });
    say(r, b.attacks % 2 ? "Rani overtakes!" : "Sultan overtakes!");
    r.next = r.tick + 78;
  } else {
    const aim = guess(r) * 3;
    const fake = chance(r) < 0.37 + Math.abs(style(r, 3)) * 0.22;
    const from = aim === 0 ? (chance(r) < 0.5 ? -2.8 : 2.8) : aim * 0.88;
    const release = r.tick + (fake ? 25 : 14);
    b.throw = { from, aim, fake, start: r.tick, release, end: release + 30 };
    if (fake) b.feints++;
    say(r, "Mummy ji!", 15);
    r.next = release + 18;
  }
  return true;
}
export function launch(r: Run) {
  const shot = r.brain.throw;
  if (!shot || r.tick !== shot.release) return;
  const { aim, from } = shot;
  r.items.push({
    kind: "slipper",
    x: from,
    z: r.z - 6.15,
    drift: 0,
    speed: 0,
    born: r.tick,
    from,
    target: aim,
    duration: 30,
  });
  if (shot.fake) say(r, "Jhansa!", 18);
  // The lane is locked before the real throw. A late dodge always works.
}
export function thrown(o: Item, r: Run) {
  const u = (r.tick - o.born!) / o.duration!;
  o.x = o.from! + (o.target! - o.from!) * smooth(u);
  o.speed = 6.15 / o.duration!;
  o.z = r.z - 6.15 * (1 - u);
}
export function rival(o: Item, r: Run) {
  const age = r.tick - o.born!,
    pace = o.boost!;
  const origin = o.from!;
  if (age <= 26) {
    o.z = r.z + 2.7 - ((7.2 + pace * 0.65) * age) / 26;
    if (age === 26) {
      // Commit once. Deliberately leave the player time to counter-steer.
      const read = guess(r) * 3;
      o.lane = chance(r) < 0.68 ? read : o.target;
      if (o.lane !== origin) {
        r.brain.blocks++;
        say(r, o.paint ? "Rani cuts in!" : "Sultan cuts in!", 25);
      }
    }
  } else {
    const x = origin + (o.lane! - origin) * smooth((age - 34) / 18);
    o.drift = x - o.x;
    o.x = x;
    if (age > 51) o.z += Math.max(0.079, r.speed - o.velocity!);
  }
  if (age < 52) return true;
  const gap = Math.abs(r.x - o.x);
  if (Math.abs(o.z - r.z) < 0.94 && gap < 1.46) return false;
  if (o.z > r.z + 0.94 && !o.cleared) {
    o.cleared = true;
    r.bonus += 90;
    r.passes++;
    say(r, "Rival beaten! +90");
  }
  return true;
}
