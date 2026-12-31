# Local visual checks

Install the locked packages with `npm ci` and run `npx playwright install chromium` once. These optional checks run separately from `npm test` and the Pages deployment.

- Run `npm run test:visual` to render a fixed delivery at a fictional home park and exercise the real roster editor. The test edits all three customization sections, saves, reopens the editor, verifies the fields and compares the scene and form to the PNGs under `test/visual`.
- Run `npm run test:visual -- --update` only for an intentional change. Inspect both generated PNGs, run the comparison again and include the approved baselines with the change.
- Run `npm run benchmark` for two viewport sizes in headless Chromium with GPU support. Set `SOFTWARE=1` for SwiftShader or `FRAMES=60` to collect a longer sample. The default is 24 measured frames after four warm-up frames per size. The renderer uses fixed animation steps and device scale 1. Hardware availability, thermal load and headless GPU emulation affect timing.

Checks build an isolated fixture outside the app bundle and use fresh browser storage, a dedicated loopback server and built-in fictional rosters. They exclude the personal roster middleware and private audio. No live development server is required.

- Run `node scripts/browser-check.mjs live-parks` for a first pitch, fielding cut and replay in each park. Review `parks-25.png` and `parks-50.png` under `node_modules/.cache/baseball-checks/`. The accompanying `live-parks.json` separates cold setup, first fielding cut, replay start and 95th-percentile live submission time. Each measurement covers work submitted by JavaScript and excludes waiting for the display.
- Run `node scripts/league-soak.mjs 25` to check assignments, playoffs and pitching decisions over 25 seasons.

## Interpreting results

The image comparison uses Playwright's pinned Chromium and SwiftShader. A pixel counts as changed when any RGB channel differs by more than 24. More than 0.3% changed pixels fails a snapshot. `VISUAL_THRESHOLD` overrides the allowed fraction, for example `VISUAL_THRESHOLD=0`. Review highlighted changes in `node_modules/.cache/baseball-checks/*.diff.png` alongside the corresponding `*.actual.png`. System font rasterization can differ between operating systems.

The benchmark records frame intervals and JavaScript submission times in milliseconds in `node_modules/.cache/baseball-checks/frames.json`. It reports median and 95th-percentile frame intervals, average FPS, the renderer name and Three.js draw calls, triangles, geometry and texture counts. The counts describe the final sampled frame. Compare similar machines and rendering backends. A SwiftShader run measures software rendering and does not predict hardware-accelerated gameplay. The test tracks renderer performance during pitching and excludes menu navigation, loading and audio.
