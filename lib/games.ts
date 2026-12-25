export const games = [
  {
    id: "chappal-se-bach",
    name: "Chappal Se Bach",
    category: "Arcade",
    art: "chappal",
    rival: "Mummy Ji",
    challenge:
      "Dodge the same way twice and she might catch on. Watch her wrist for fake throws.",
    tagline: "Jump, slide and dodge flying chappals!",
    objective:
      "Run endless laps through four neighbourhoods. Jump gaps, slide under awnings and follow the green gates. Three hits and you’re out!",
    controls:
      "Drag or use ← → to steer. Swipe up or press Space to jump. Swipe down or press ↓ to slide.",
    achievement: "Chappal Champ",
  },
  {
    id: "hostel-heist",
    name: "Hostel Heist",
    category: "Stealth",
    art: "hostel",
    rival: "The night wardens",
    challenge:
      "They remember your hiding spots, switch patrols and radio for backup. Mix up your route.",
    tagline: "Sneak past the wardens. Escape with the loot!",
    objective:
      "Steal every snack and reach the exit to advance. Each floor restores one life. Collect keycards to open gates. Stand by blue panels to hack them or crack the pink safe for 8 bonus coins.",
    controls:
      "Tap the floor or mini-map, drag the joystick or use WASD. Sneak behind guards to stun them. Space or Smoke hides you for 3 seconds.",
    achievement: "Midnight Ninja",
  },
  {
    id: "auto-rickshaw-madness",
    name: "Auto Rickshaw Madness",
    category: "Racing",
    art: "auto",
    rival: "Rani & Sultan",
    challenge:
      "These rivals learn how you steer and brake. Watch their indicators before a cut-in.",
    tagline: "Weave through rush hour and chase close calls!",
    objective:
      "Drive through endless rush hour until your third crash. Watch for lane changes, cows and oncoming cars. Score extra for close overtakes and collect coins to unlock auto colours.",
    controls:
      "Tap, swipe or use ← → to change lanes. Hold Gas (↑) or Brake (↓) to set your speed. Switch views with the camera button or C.",
    achievement: "Gully Racer",
  },
  {
    id: "bhoot-se-bhaag",
    name: "Bhoot Se Bhaag",
    category: "Platformer",
    art: "bhoot",
    rival: "Haveli ka bhoot",
    challenge:
      "The ghost floats across gaps. It starts chasing when you move and catches up if you stop.",
    tagline: "Bhoot peeche hai! Reach the glowing gate.",
    objective:
      "Outrun the ghost and jump over shifting floors to reach the green gate. Get caught or fall and you retry the room. Every seven gates, the chase changes direction.",
    controls:
      "Hold anywhere to run toward the gate. Swipe up to jump. Drag sideways to turn. On a keyboard, use ← → and Space.",
    achievement: "Ghost Dodger",
  },
] as const;
export type Game = (typeof games)[number];
export type Id = Game["id"];
export const site = "https://khelpop.xyz";
export const findGame = (value: unknown) => games.find((g) => g.id === value);
export const url = (game: Game) => "/games/" + game.id;
export const artwork = (game: Game, featured = false) =>
  "/art/" + (featured && game === games[0] ? "feature" : game.art) + ".webp";
export function daily(now = Date.now()) {
  const day = Math.floor((now + 19800000) / 86400000);
  return {
    day,
    game: games[day % games.length],
    target: [250, 300, 250, 300][day % games.length],
    expires: (day + 1) * 86400000 - 19800000,
  };
}
export const skins = [
  ["Classic", 0, "#119867"],
  ["Jamun", 30, "#9d58ff"],
  ["Mirchi", 80, "#ff4045"],
  ["Bubblegum", 150, "#ff66be"],
] as const;
