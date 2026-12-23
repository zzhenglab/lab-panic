# Lab Panic! · Browser edition

[Play the game](https://zzhenglab.github.io/lab-panic/)

![Lab Panic! title screen](docs/share.jpg)

Drive a small robot around a chemistry lab. Get a rack to the sonic bath, collect it on green and deliver it before time runs out. Later rounds add a centrifuge, powder X-ray diffraction (PXRD), two jobs at once and a penguin with right of way.

## Controls

- Computer — click a station, or drive with WASD or arrows and use Space. V switches camera. In robot view A/D turn and W/S drive. Escape pauses. H toggles the route.
- Phone — tap a station to travel and interact, or drag the joystick and tap Use. Tap Robot to switch camera. Portrait and landscape use different layouts.
- Driving for 2.5 seconds in robot view triggers five seconds of faster movement and double delivery base points. Try collecting as soon as the instrument turns green.
- Choose English or Simplified Chinese on the title screen. Best scores, language and sound preference stay in browser storage. The game has no accounts, tracking scripts or research recorder. The host may log web requests.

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
| src/main.js | English and Chinese UI, audio, touch and keyboard input |
| src/bonus.js | Visual puzzles for rotor balance and diffraction peaks |
| smoke.mjs and challenge.mjs | Optional Chrome playthroughs via Playwright Core. Run node smoke.mjs and node challenge.mjs from the repository root. Pass the deployed URL as an argument to test the live version. |
| test.mjs | Simulated route completion, frame rates, rotation and inventory checks |
| docs | Public deployment, including the built game.js |

After editing, run tests, rebuild and commit the source and docs together. Check a complete round in each orientation and test robot view, pause, mute, reload and sharing. GitHub Pages publishes main /docs. Revert the relevant commit and rebuild to roll back. Never add private development archives, floor plans, access tokens or research data.

## Credits

Zheng Lab · Lab Panic! Original logo, icon and Side Pocket music from the game. AI-assisted title artwork. The 3D world is drawn in real time. See [third-party notices](docs/credits.txt) for Three.js, Lilita One and Plus Jakarta Sans. This is a simplified game, not laboratory training.
