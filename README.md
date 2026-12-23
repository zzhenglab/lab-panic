# Lab Panic! Lite · Browser edition

[Play the game](https://zzhenglab.github.io/lab-panic/)

![Lab Panic! title screen](docs/share.jpg)

Drive a small robot around a chemistry lab. Get a rack to the sonic bath, collect it on green and deliver it before time runs out. Later rounds add a centrifuge, powder X-ray diffraction (PXRD), two jobs at once and a penguin with right of way. It waddles across the aisles in round 4 and rides a robot vacuum in rounds 5 and 6.

The clock turns red at halfway. Listen for a countdown over the last ten seconds. Finish with five seconds or less to see a special result. Run `node timer-check.mjs` to check the warning, pause, countdown and restart.

## [96 wells · Train AI](https://zzhenglab.github.io/lab-panic/#plate)

Choose **Learn Robotic Synthesis → 96 wells · Train AI**. Press Load plate. The humanoid moves the plate and the simulated liquid handler colors eight wells at a time. Reward a correct color with +1 or give −1 for a mismatch. Auto-score can take over. Press V to cycle the team, robot eye and plate views. Try a shuffled plate to see what stuck.

This game uses a contextual bandit in `src/reward.js`. For each of three shapes it tracks the mean reward for each color. It picks the highest value, breaking ties randomly. Untried colors start at zero. The target colors are used for scoring, never for choosing an action. The second plate tests the same mapping with feedback disabled. Reset clears memory. Training stays in this browser session. Arm motion is animated separately and the learner only chooses colors. This exercise has no lab protocols or physical hardware connection.

Run `node plate-check.mjs` to test both plates with mouse and touch controls. The scene and controls are in `src/plate-scene.js` and `src/plate.js`.

## [Learn Robotic Synthesis](https://zzhenglab.github.io/lab-panic/#learn)

Transfer a sealed vial from a holder to a mixer. Complete the straight transfer, then try the offset pickup. Use the humanoid or switch to a gantry. The humanoid uses an articulated arm with an automatically repositioned base. This is a visual teaching model with illustrative dimensions, assisted alignment and simplified travel limits. It does not model contact forces, validate a real robot's joint limits, run chemistry or send hardware commands.

- Move with WASD or arrows. R/F and the mouse wheel adjust height. Space closes and releases the jaws. On a phone hold the corresponding controls.
- Press V or tap the inset to cycle the bench, eye and wrist views. Gantry mode has bench and wrist views.
- The 6 DOF panel adds yaw, pitch and roll to XYZ travel. Lift first and level the wrist before placing the vial. G or Align assists with centering. Escape returns to the menu.
- The lesson lives in src/lesson.js, src/motion.js, src/bench.js and src/human.js. Run `node lesson-check.mjs` with Chrome installed to exercise both transfers. The Steam date on the menu is an announcement, not a release control. Update it in src/main.js when the store listing changes.

## Controls

- Computer — click a station or press Enter for the suggested station. You can also drive with WASD or arrows and use Space. V switches camera. In robot view A/D turn and W/S drive. Escape pauses. H toggles the route.
- Phone — tap a station to travel and interact, or drag the joystick and tap the action button. Tap Robot to switch camera. Portrait and landscape use different layouts.
- Driving for 2.5 seconds in robot view triggers five seconds of faster movement and double delivery base points. Try collecting as soon as the instrument turns green.
- The browser edition is English-only. Best scores and the sound preference stay in browser storage. The game has no accounts, tracking scripts or research recorder. The host may log web requests.

At the end of a round, Share score generates a challenge link. The round and target score are in the fragment after #. This is a friendly challenge, with no verified leaderboard. Some rounds offer an optional rotor or diffraction puzzle. Press A or B or tap a diagram. The clock pauses until you answer or skip.

## Develop

Requires a recent Node.js LTS and a WebGL 2 browser. Run these commands in the repository root.

```sh
npm ci
npm test
npm run build
python -m http.server 8080 --bind 127.0.0.1 --directory docs
```

Open http://127.0.0.1:8080. The built files in docs also work on an ordinary HTTPS static host. This is a separate solo web game. Steam releases are managed independently.

| File | Purpose |
| --- | --- |
| src/play.js | Rounds, positioning, steering, rack ownership, instrument timers and scoring |
| src/room.js | Three.js models, cameras and lighting |
| src/main.js | English UI, audio, touch and keyboard input |
| src/bonus.js | Visual puzzles for rotor balance and diffraction peaks |
| smoke.mjs and challenge.mjs | Optional Chrome playthroughs via Playwright Core. Run node smoke.mjs and node challenge.mjs from the repository root. Pass the deployed URL as an argument to test the live version. |
| test.mjs | Simulated route completion, frame rates, rotation and inventory checks |
| docs | Public deployment, including the built game.js |

After editing, run tests, rebuild and commit the source and docs together. Check a complete round in each orientation and test robot view, pause, mute, reload and sharing. GitHub Pages publishes main /docs. Revert the relevant commit and rebuild to roll back. Never add private development archives, floor plans, access tokens or research data.

## Credits

Zheng Lab · Lab Panic! Original logo, icon and Side Pocket music from the game. AI-assisted title artwork. The 3D world is drawn in real time. See [third-party notices](docs/credits.txt) for Three.js, Lilita One and Plus Jakarta Sans. This is a simplified game, not laboratory training.

Browser tests default to Chrome. Set the LP_ENGINE environment variable to msedge for Edge or webkit for Playwright WebKit. Install the corresponding browser before running those tests. Use `node controls-check.mjs` to check phone rotation, language preferences and keyboard shortcuts. Run `node layout-check.mjs` for clipping and overlap checks.
