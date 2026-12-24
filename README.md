# State League Baseball

[Play in a desktop browser](https://robbundy2002.github.io/Baseball/)

Pick two of 50 fictional state clubs for a single-player exhibition against the CPU. Click either team logo to search by state, city, mascot or club. **Play as** chooses which dugout is yours. The away team bats first and the home team hosts the game.

Choose 1, 3, 5, 7 or 9 innings, three difficulty levels and three lighting presets. Your browser remembers the last matchup and settings. Refreshing ends an active game.

## First game

Try one inning on Rookie as the away team. Press Space to skip the lineup intro, then Space to call for a pitch. Follow the shrinking white ring. If the ball is over the plate, aim at the ring and swing when it turns green.

| Situation | Controls |
| --- | --- |
| Bat | Mouse or WASD to aim. Space to call for a pitch, then Space to swing or X for power. Let it pass to take a pitch. |
| Pitch | 1 fastball, 2 slider, 3 curve, 4 changeup. Aim with mouse or WASD. Space starts the meter. Press Space again in the green band. |
| Field | WASD moves the marked fielder. Hold Space to chase the intercept point. Q switches fielders. The glove catches automatically within reach. |
| Throw | Queue a throw before or after the catch. Press 1, 2, 3 or 4 for first, second, third or home. |
| Run | Runners start automatically. W advances another base, S holds at the next bag and A returns when allowed. Q cycles through individual runners and the whole group. |
| Pause | Esc opens the line score and recent plays. The controls panel is also available in game. |

Arrow keys also move and a click on the field works like Space. The game is designed for keyboard and mouse with hardware-accelerated WebGL 2.

## Local development

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open [the local game](http://127.0.0.1:5173/Baseball/) or use the address Vite prints if that port is taken. Run `npm test` for rules and simulated game checks. Run `npm run build` and `npm run preview` to try the production bundle. A push to main runs the same tests and builds the GitHub Pages site. The base path is set in `vite.config.js`.

## Scope and artwork

Three.js draws the field, articulated players, uniforms, baseball, crowd and stadium scenery in real time. Each state has a seeded roster and ballpark configuration with its own name, dimensions, colors, seating and regional scenery. Parks share construction pieces. Club marks use original SVG illustrations with related mascot designs, a club palette and state initials. Barlow and Barlow Condensed are bundled through Fontsource. The bat, mitt and stadium sounds were created with OpenAI Sound.

This is a stylized exhibition game. Catching, tag-ups, throws, hit scoring and runner decisions use simplified rules. Tied games start each extra half with a runner on second. There are no steals, substitutions, season management or online multiplayer.
