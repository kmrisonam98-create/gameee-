import type { Run } from "../lib/simulation";
import { course } from "../lib/bhoot";
export function escapeRoute(run: Run) {
  const s = run.chase!;
  const { edge, last } = course(s);
  if (s.stage === 6) {
    const jump =
      s.grace &&
      [edge - 0.95, edge + 3.78, edge + 8.51].some(
        (x) => s.x >= x && s.x < x + 0.39,
      );
    return 4 + (s.lap % 2 ? -1 : 1) - (jump ? 3 : 0);
  }
  const first = s.stage === 4 ? edge - 1.63 : edge - 0.27;
  const second =
    s.stage === 7 ? last - 1.04 : s.stage === 4 ? last - 1.09 : last - 0.23;
  if (
    s.stage === 7 &&
    s.grace === 3 &&
    s.x > edge + 1 &&
    (s.switchAt < 0 || s.age - s.switchAt < 36)
  )
    return 4;
  const jump =
    s.grace &&
    ((s.x >= first && s.x < edge + 0.25) ||
      (s.x >= second && s.x < last + 0.52));
  return 4 + (s.lap % 2 ? -1 : 1) - (jump ? 3 : 0);
}
