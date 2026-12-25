import type { Run } from "../lib/simulation";
import { objective } from "../lib/floors";
import { routeInput, routeTo } from "../lib/stealth";
const paths = new WeakMap<Run, { x: number; z: number }[]>();
export function heist(r: Run) {
  const obj = objective(r);
  if (r.guards.some((g) => g.alarm > 4) && r.mission!.charges) return 9;
  if (Math.hypot(obj.x - r.x, obj.z - r.z) < 0.5) return 4;
  let path = paths.get(r);
  if (!path?.length || r.immune === 45) {
    path = routeTo(r.walls, r.x, r.z, obj.x, obj.z);
    paths.set(r, path);
  }
  return routeInput(r, path);
}
