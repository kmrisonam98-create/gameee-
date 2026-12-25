// Avoid speculative downloads on limited or metered connections.
export function canPreload() {
  const link = (
    navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }
  ).connection;
  return (
    !document.hidden &&
    !link?.saveData &&
    !["slow-2g", "2g", "3g"].includes(link?.effectiveType ?? "")
  );
}
export function loadScene(ghost: boolean) {
  return ghost ? import("./3d/bhoot") : import("./scene");
}
