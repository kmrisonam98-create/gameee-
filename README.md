# KhelPop

Original browser arcade for https://khelpop.xyz. Next.js App Router, strict TypeScript, Tailwind CSS, Three.js and optional Firebase. All four games require WebGL 2. Bhoot Se Bhaag uses a side view of a 3D stage. There are no advertising scripts or trackers.

## Run locally

Use Node 24.12 or newer on the 24.x line and npm. On Windows use npm.cmd if PowerShell blocks npm.ps1. In this workspace you can also use the local runtime with PowerShell.

```powershell
$env:Path = "$PWD\.tools\runtime\node_modules\node\bin;$env:Path"
```

The local runtime is excluded from the release ZIP. After extracting the ZIP, open a terminal in the directory containing package.json and use an installed Node 24.12 or newer on the 24.x line. Guest play works without an environment file.

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Select a game, read its objective and choose Start Game. Play with touch, WASD or the arrow keys. Press P or Escape to pause and resume. Leaving the page or tab pauses play. All four games are endless. The HUD clock counts up. Three hits end a street run or heist. Hostel exits lead directly to the next floor and restore one life, up to three. After the rooftop, patrols get faster on subsequent circuits. Each street run cycles through four districts, with a 150 point bonus for each 45 seconds survived. Use Pause → End & save to retire and share a score. Exit leaves the run at the last saved checkpoint. Auto colours unlock automatically at 30, 80 and 150 lifetime coins. Select a colour before starting. Daily objectives rotate at midnight India time and award 20 coins once per day, using the run’s start date.

Without Firebase, the profile and top ten runs per game use local storage. Favorites and recent titles belong to the browser. Google sign-in appears when all four Firebase web settings are supplied. Guest and cloud progress stay separate. Shared challenge links use the current hostname so local links are local to that machine. Shared scores are informal challenges. Only verified runs appear in global rankings.

## Playing the games

- In Bhoot Se Bhaag, hold anywhere on the play area to run toward the glowing gate. Swipe up to jump or tap with a second finger while running. Drag sideways to change direction. Arrow keys and Space work on desktop. The ghost stays back until your first input, then floats across gaps and catches up when you stop. Getting caught or falling restarts the room. Each gate earns 200 points and three coins, with 250 extra points at the seventh gate. The next circuit reverses direction and shifts the gaps.
- Chase physics and platform positions live in `lib/bhoot.ts`. Three.js uses those same surfaces in `lib/3d/bhoot.ts`. The character and gate models live in `lib/3d/haunted.ts`. Recent jumps affect how quickly a ledge moves. Retries keep the same timing.

- Chappal Se Bach shuffles ten obstacle patterns as you run through four districts. Drag or use left and right to steer through green gates and dodge fruit carts. Swipe up or press Space to jump hurdles and gaps. Swipe down or press the down arrow to slide under awnings. Timing a gate, slide or jump correctly earns 40 points.
- Auto Rickshaw Madness takes you from Marine Drive to the Night Market. Swipe or use left and right to change lanes. Hold Gas (up) or Brake (down) and release to cruise. Press C or tap the camera to switch between chase and driver views. Watch for oncoming traffic and merges. Close passes and high speed earn bonus points. In both street games, five consecutive coins double pickup points until the next collision.
- In Hostel Heist, tap the floor or mini-map, drag the joystick, or use WASD. The white ring on the map and a floating chevron mark the next objective. The lime dot is you, red dots are wardens, and yellow dots are snacks. Sneak up behind wardens for 65 points. Tap Smoke or press Space for three seconds of cover, twice per floor.
- Find the gold cards and stand near cyan control panels for 0.8 seconds to open security gates. Crossing each open gate sets a checkpoint. Stand beside the optional pink safe for 1.1 seconds for 8 coins and 200 points. Collect every snack and reach the green exit. Dorm Wing, Mess Hall, Library Maze and Rooftop Relay have separate floor plans in `lib/floors.ts`. Replay digit 9 activates smoke only in Hostel Heist.
- `node tests/hostel.mjs` exercises all four maps with an isolated guest profile. `node tests/rollover.mjs` plays the first floor to the exit, checks the automatic 3D map change, then retires and verifies the unlock. To regenerate only the hostel preview, set ONLY_GAME to hostel before running `node tests/preview.mjs`.
- `lib/routes.ts` implements the shuffled street layouts, vehicle motion and scoring. `lib/stealth.ts` implements patrols, visibility and tap routing. Camera choices stay local. The same 30 Hz movement inputs drive both the game and the server replay. Deploy client and server together when these rules change.

Sound effects start with the Play gesture. The speaker button in each game saves the mute preference for this browser. `lib/sound.ts` reads shared cues from `public/arcade.mp3` with Web Audio, including jump, pickup, hazard, alarm, horn and gate effects. Audio stays separate from simulation and score verification. The first game launch loads one small effects file. Pausing or leaving stops active sounds.

The Gameplay button plays a silent six-second clip captured directly from each game. On desktop, hovering a card shows the same preview when motion preferences allow it. To refresh clips after changing the models, install FFmpeg and Chrome and run `node tests/preview.mjs`. This overwrites the four MP4s in public/plays. The 3D renderer entry point is lib/scene.ts with environment and character code under lib/3d. Regenerating the Bhoot preview also exports the cover from the live 3D scene.

With Chrome installed, start the production server and set BASE_URL to its local URL. Run the following checks from the project directory.

- `npm test` checks scoring, input replay, obstacle variety and all four hostel floors.
- `node tests/routes.mjs` renders eight district screenshots into test-results using a test-only health override to reach the later sections.
- `node tests/controls.mjs` exercises swipe, jump, tap routing, throttle, braking and both Auto cameras.
- `node tests/browser.mjs` checks responsive navigation, touch controls, guest saves, score cards and replay.
- `node tests/previews.mjs` checks the four video previews and in-game launch.
- `node tests/sound.mjs` checks real audio buffer playback across all four games, muted retries, persistence and narrow HUD layouts.
- `node tests/bhoot.mjs` checks mobile navigation, swipe and multi-touch controls, ghost captures and nine gates using recorded keyboard inputs on a fixed animation clock. Use `node tests/bhoot.mjs --swipe` to clear those nine gates with one-finger gestures in portrait. Both runs verify a mirrored lap, automatic checkpoint, single play count, saved guest score and unlock after reload.
- `node tests/visual.mjs` captures portrait, landscape and desktop gameplay.
- `node tests/motion.mjs` samples frame rates after gameplay starts. Results depend on the device, browser and GPU.

## Adaptive opponents

Mummy Ji predicts the next lane and sometimes fakes a throw. Once she commits, a late dodge can beat her. Rani and Sultan sprint past the player, signal a lane change and try to cut in. Their pace reflects recent acceleration and braking. Wardens can leave a patrol to watch a familiar route or hiding place and radio another guard after spotting the player. Smoke conceals new movements. Detours use a bounded path search and a maximum of two wardens at once.

A small online kernel classifier compares six features against up to 24 recent movement samples. It learns during play without a downloaded model or a training job. After the first frame, a Web Worker loads TensorFlow.js Core and the CPU kernels needed for two matrix products. At most one prediction is outstanding. The simulation samples three times a second and uses each prediction ten ticks later. A seeded random misread on 26% of lane decisions and a limited reaction time give players room to bluff.

Checkpoints and completed runs update a private per-game profile with separate memory for each hostel floor and starting room. Up to 18 samples carry into the next run. Route and hiding-place counts decay and use the floor's original orientation. Guests use local browser storage. For accounts the server freezes prior memory at the start of a session and independently replays inputs before saving results. The integer calculation used for replay also handles slow or unavailable workers without waiting on the render thread.

Run `npm test` for gameplay, memory and replay checks. With the production server running, `node tests/opponents.mjs` checks the worker in all four games, timing, tensor disposal and fallback play in Chrome. Use real devices to validate phone-specific performance before deploying.

## Connect production Firebase

1. Create or select a Firebase project. Register a web app, create a Firestore database in Native mode near your application server, enable Google in Authentication and add khelpop.xyz and any other actual application hostname to Authorized domains. Add localhost only for development if needed.
2. Copy .env.example to .env.local for development. Fill the four NEXT_PUBLIC_FIREBASE variables from the web app config. Rebuild after changing these. Use the authDomain from Firebase, usually PROJECT_ID.firebaseapp.com.
3. Use application default credentials on a managed Google runtime. Else supply FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY through the hosting secret manager from a dedicated service account. The key supports escaped newlines. Grant only the Firestore data and Firebase Auth user lookup permissions required by the server. Never put server keys in NEXT_PUBLIC variables, source control or chat.
4. Authenticate the Firebase CLI with an authorized account. Check the target project before applying the rules. They deny all direct client reads and writes, so use a dedicated database or review existing rule requirements before deployment.

```sh
firebase login
firebase deploy --only firestore:rules --project YOUR_PROJECT_ID
```

The server checks Google-backed Firebase ID tokens, including revocation, and owns the random seed, start time, floor or starting room and single active run. The browser submits movement inputs every 900 ticks (30 seconds of play), then sends the remaining inputs at retirement or game over. The server requires the current offset and replays each segment from its own stored simulation state. Requests that exceed the chunk size, continue after death, arrive too soon or repeat a checkpoint are rejected. Firestore updates the run, profile, unlocks and personal best together, awarding only new coins and counting each run once. The current run has no total time limit. A new run replaces the previous one. Checkpoints save rewards. Reloading starts a fresh run. Scores are recomputed without trusting client totals. Input replay cannot prove a human played. Apply hosting rate limits to /api/play, monitor costs and unusual scoring, and restrict write-capable credentials. Public rankings return the top 20 first names and scores only. For deletion remove players/{uid} including the runs subcollection, boards/{gameId}/scores/{uid} for each game and the Auth user. 

## Deploy to khelpop.xyz

Use a Node host supporting the Next.js server runtime, for example Vercel. Static file hosting alone cannot run the verification API.

For a guest-only preview, run `npm run check:release -- --guest` against the local production server. For the public site with Firebase configured, run `npm run check:release -- https://khelpop.xyz` from the checkout with dev dependencies installed. The check verifies page titles, canonical URLs, sitemap entries, all four game cards, social images, video clips, audio, public boards and rejection of anonymous profile requests. It does not submit scores or sign anyone in. An unexpected redirect or a parked domain fails the check.

1. Push the project without ignored files to your own private repository, import it as a Next.js project and select Node 24. Configure the production web variables and server secrets there. Leave all emulator variables unset. Run npm ci and npm run build. A self-hosted server starts with npm start behind an HTTPS reverse proxy. Forward Authorization and preserve the configured opener policy for Google popups.
2. Connect khelpop.xyz in your hosting dashboard. Use the exact DNS records shown there at your registrar, keep unrelated mail records intact, and wait for HTTPS validation. Set the apex as primary and redirect www if you use it. Canonical URLs and the sitemap are set in lib/games.ts.
3. Set up the privacy@khelpop.xyz mailbox or update app/privacy/page.tsx to the correct address. Review the privacy text and retention practices before launch.
4. Verify a real Google login on the production origin, a ranked run, reload, sign-out, cross-device save, sharing and /sitemap.xml. Test on real iOS Safari and Android Chrome in both orientations. Set billing alerts and server rate limits. The after-library element on the homepage is a hidden reservation for a future nonintrusive placement outside gameplay.

## Performance and security at launch

- Ship the root `proxy.ts` and run the Next.js server. Each HTML response uses a fresh script nonce. Leave HTML, React Server Component responses and account data out of shared caches. Serve static files with the cache headers supplied by Next. Purge cached media when replacing a file under the same name.
- Terminate HTTPS at a trusted host and preserve the public Host, Origin and Authorization headers. Restrict accepted Host values to your domains. Keep the emulator settings out of production. Google login requires the configured Firebase Auth domain. Test the popup and check the browser console for policy violations on your final domain.
- Set shared rate limits at the hosting firewall for `/api/play`, with separate budgets for reads and writes. The app's token buckets and 10-second leaderboard cache apply to one server process. They reset on cold starts and scale independently across instances. Allow normal bursts of game starts and checkpoints. Monitor 429 responses, Firebase reads and authentication costs.
- Keep the generated WebP variants in `public/art/sizes`. Run `node scripts/optimize-art.mjs` after changing the originals. Check performance using several runs on the same machine with other builds and browser tests stopped.

## Checks

```sh
npm test
npm run typecheck
npm run build
npm start
```

In another terminal against the local production build, run the checks below. Omit `--guest` when testing a Firebase-enabled deployment.

```sh
npm run check:release -- --guest
node tests/headers.mjs
node tests/performance.mjs
npm audit --omit=dev
```

The performance check uses Chromium with a 390 × 844 touch viewport at 2× density. It records transferred resources, first contentful paint, tap-to-game time, animation frame intervals and dynamic WebGL buffer uploads. These short software-rendered runs help compare builds. Check sustained frame pacing and thermal throttling on physical phones before launch.

With Chrome installed and the production server running, use another terminal for `node tests/browser.mjs`. It checks several viewport widths, touch input, a complete guest round, downloaded score card, retry and local persistence. Set BASE_URL to http://127.0.0.1:3000 for `node tests/visual.mjs` to capture game screenshots in test-results. The tests use Chrome software rendering for headless compatibility.

For isolated Firebase checks, use the Firebase CLI with a compatible Java runtime. Start the emulators in a separate terminal.

```sh
firebase emulators:start --only auth,firestore --project demo-khelpop
```

Start a fresh dev process with these environment variables for the emulator test only. Do not use production credentials or expose the emulators publicly.

```dotenv
NEXT_PUBLIC_FIREBASE_API_KEY=demo-key
NEXT_PUBLIC_FIREBASE_PROJECT_ID=demo-khelpop
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=demo-khelpop.firebaseapp.com
NEXT_PUBLIC_FIREBASE_APP_ID=1:123:web:123
NEXT_PUBLIC_AUTH_EMULATOR=http://127.0.0.1:9099
FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099
FIRESTORE_EMULATOR_HOST=127.0.0.1:8088
```

```sh
npm run dev -- -p 3100 -H 127.0.0.1
node tests/auth.mjs
```

The second command runs from a separate terminal. It uses the emulator Google popup, completes a ranked round, checks persistence and rankings, verifies duplicate rejection and access restrictions, then signs out.

## Extend

Game metadata lives in lib/games.ts. Add a deterministic fixed-step rule set to lib/simulation.ts, rendering to lib/scene.ts and control bindings to components/Stage.tsx. Screens, sharing, cards, sitemap and rankings are reusable. Keep game logic independent of wall-clock rendering. Test complete and truncated input logs. See ARTWORK.md for the original illustration prompts.
