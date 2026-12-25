import type { Run } from "./simulation";
import { style } from "./opponents/model";

export const rooms = [
  "Kaali Haveli",
  "Phisal Patti",
  "Do Tukde",
  "Ulti Chaal",
  "Uthal Puthal",
  "Kachchi Zameen",
  "Aakhri Darwaza",
];
export const haunt = "bhoot-se-bhaag";
export const finishX = 15.65;
export function chaseRoom(stage: number, lap = 0) {
  return {
    stage,
    lap,
    cleared: 0,
    falls: 0,
    captures: 0,
    ghostX: -0.56,
    running: false,
    caught: false,
    x: 1.25,
    y: 0,
    vy: 0,
    facing: 1,
    age: 0,
    grace: 3,
    queue: 0,
    reset: 0,
    advance: false,
    trigger: -1,
    second: -1,
    third: -1,
    switchAt: -1,
    delay: -1,
  };
}
export type Chase = ReturnType<typeof chaseRoom>;
export type Deck = { left: number; right: number; y: number };
const ease = (n: number) => Math.max(0, Math.min(1, n));

// A room keeps the same geometry on retries. Reverse the view every lap,
// and change both take-off points and the safe width of the middle island.
export function course(s: Chase) {
  const remix = s.lap > 0;
  const offset = remix ? 0.42 * Math.sin(2.4 * s.stage + 4.3 * s.lap) : 0;
  const edge = [5.85, 7.45, 4.61, 5.65, 5.35, 4.11, 5.4][s.stage - 1] + offset;
  const last =
    [11.95, 12.7, 11.9, 11.45, 11.65, 8.64, 11.4][s.stage - 1] - offset * 0.75;
  const narrow = Math.min(0.42, s.lap * 0.105);
  return { edge, last, narrow };
}

// Every trick changes solid ground itself. Both physics and Three.js read this list.
export function venue(s: Chase) {
  const { edge, last, narrow } = course(s);
  const a = s.trigger < 0 ? -1 : s.age - s.trigger;
  const b = s.second < 0 ? -1 : s.age - s.second;
  const c = s.switchAt < 0 ? -1 : s.age - s.switchAt;
  const open = ease(a / 4),
    split = ease(b / 4);
  let left = edge;
  let right = edge + (2.48 + narrow) * open;
  let end = last;
  let exit = last + (2.23 + narrow) * split;
  let y = 0;
  const slide = ease((c - s.delay) / 8);
  switch (s.stage) {
    case 1:
      // Innocent stretch of stone, then a second rip next to the gate.
      break;
    case 2:
      // The whole first hole follows the jump.
      left += 1.15 * slide;
      right += 1.15 * slide;
      // A fake second gap snaps shut, then opens on the opposite edge.
      exit =
        last +
        1.32 * split * (1 - ease((b - 4) / 4)) +
        2.26 * ease((b - 8) / 4);
      break;
    case 3:
      // Break off the front half of the apparently safe landing.
      right += (1.16 - narrow * 0.45) * slide;
      exit += 0.83 * ease((b - 7) / 5);
      break;
    case 4: {
      // A travelling hole. Wait for the left bank to come back.
      const wave = 0.5 - 0.5 * Math.cos(Math.max(0, a) * 0.135);
      left -= 1.55 * wave;
      right -= 1.55 * wave;
      end -= 0.96 * ease(b / 6);
      break;
    }
    case 5:
      // A step springs up, then drops below the exit when stepped on.
      y = 1.12 * open - 1.92 * ease(c / 8);
      exit += 0.45 * split;
      break;
    case 6:
      // The apparent landing splits into two stepping stones. The floor
      // directly before the door drops out on the third approach.
      right += 0.42 * slide;
      end = edge + 4.56 - 0.37 * slide;
      exit = end + (2.1 + narrow) * split;
      break;
    case 7: {
      // The floor carries the runner away from the gate and back again.
      const sway = Math.sin(Math.max(0, c) * 0.105);
      right += 0.6 * slide - 0.67 * sway;
      end -= 0.88 * slide + 0.67 * sway;
      exit = last + (2.81 + narrow) * split;
      break;
    }
  }
  if (s.lap) exit += 0.25 * Math.sin(s.lap * 1.8 + s.stage) * ease((b - 5) / 5);
  const decks: Deck[] = [
    { left: -2.6, right: left, y: 0 },
    { left: right, right: end, y },
    { left: Math.min(15.16, exit), right: 18, y: 0 },
  ];
  if (s.stage === 6) {
    const lip = edge + 8.67;
    const drop = s.third < 0 ? 0 : ease((s.age - s.third) / 4);
    decks[2].right = lip;
    decks.push({ left: lip + (15.04 - lip) * drop, right: 18, y: 0 });
  }
  return { decks, door: finishX };
}
function restart(r: Run) {
  const s = r.chase!;
  const wrap = s.advance && s.stage === rooms.length;
  const next = chaseRoom(
    wrap ? 1 : s.stage + Number(s.advance),
    s.lap + Number(wrap),
  );
  next.falls = s.falls;
  next.captures = s.captures;
  next.cleared = s.cleared;
  if (!s.advance) next.delay = s.delay;
  r.chase = next;
  r.jump = 0;
  r.x = -3.26;
}
export function chaseStep(r: Run, dx: number, jump: boolean) {
  const s = r.chase!;
  if (s.reset) {
    if (--s.reset === 0) restart(r);
    return;
  }
  if (s.lap % 2) dx = -dx;
  if (!s.running && !dx && !jump) return;
  s.running = true;
  const previous = venue(s).decks[1];
  const onIsland =
    s.grace === 3 &&
    Math.abs(s.y - previous.y) < 0.02 &&
    s.x >= previous.left - 0.1 &&
    s.x <= previous.right + 0.1;
  s.age++;
  if (jump) s.queue = 4;
  if (s.queue && s.grace) {
    s.vy = 0.396;
    s.queue = s.grace = 0;
  }
  if (s.queue) s.queue--;
  if (dx) s.facing = dx;
  if (s.y >= -0.02 || s.grace || s.vy > 0 || onIsland)
    s.x = Math.max(0.46, Math.min(finishX, s.x + dx * 0.166));

  const { edge, last } = course(s);
  if (s.trigger < 0 && s.x >= edge - 2.62) {
    s.trigger = s.age;
    // Read early-jump habits once so a failed attempt remains learnable.
    if (s.delay < 0) s.delay = style(r, 6) < -0.14 ? 6 : 2;
  }
  const landing = [5, 6, 7].includes(s.stage);
  if (s.switchAt < 0 && (landing ? onIsland : s.x > edge - 0.32))
    s.switchAt = s.age;
  if (s.second < 0 && s.x >= last - (s.stage === 1 ? 1.98 : 2.45))
    s.second = s.age;
  if (s.stage === 6 && s.third < 0 && s.x >= edge + 6.6) s.third = s.age;
  const { decks, door } = venue(s);
  const island = decks[1];
  if (onIsland && s.grace) {
    if (s.stage === 7) s.x += island.right - previous.right;
    if (s.stage === 5) s.y += island.y - previous.y;
  }
  const was = s.y;
  s.y += s.vy;
  s.vy -= 0.03;
  s.grace = Math.max(0, s.grace - 1);
  for (const p of decks) {
    if (
      s.x < p.left - 0.1 ||
      s.x > p.right + 0.1 ||
      was < p.y - 0.01 ||
      s.y > p.y ||
      s.vy > 0
    )
      continue;
    s.y = p.y;
    s.vy = 0;
    s.grace = 3;
  }
  r.x = (s.x - 8.5) * 0.45;
  r.jump = s.grace ? 0 : 1;
  if (s.y < -1.32) {
    s.falls++;
    s.reset = 15;
    return;
  }
  // The ghost glides over holes. It follows a sprint but closes slowly
  // enough to let the player ride the moving ledge in the final room.
  if (Math.abs(s.x - door) > 0.56 || s.grace !== 3) {
    const gap = s.x - s.ghostX;
    const speed = 0.048 + s.stage * 0.003 + Math.min(0.009, s.lap * 0.002);
    s.ghostX += speed + 0.124 * ease((gap - 3.95) / 0.73);
    if (s.x - s.ghostX <= 0.76) {
      s.captures++;
      s.caught = true;
      s.reset = 19;
      r.event = "Pakde gaye!";
      r.eventTicks = 19;
    }
    return;
  }
  s.cleared++;
  r.coins += 3;
  r.points += 200;
  s.advance = true;
  s.reset = 16;
  if (s.stage === rooms.length) {
    r.won = true;
    r.points += 250;
    s.reset = 48;
    r.event = "Bach gaye! Next lap";
    r.eventTicks = 48;
  }
}
