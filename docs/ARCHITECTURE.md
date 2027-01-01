# State League Baseball architecture

[Play and setup](../README.md) · [Game loop](#game-loop-and-pitch-lifecycle) · [Rendering](#rendering-and-animation) · [League Universe](#league-universe) · [Storage](#storage-and-privacy) · [Online play](#online-play-and-deployment) · [Checks](#checks-for-contributors)

State League Baseball has three ways to resolve a game. Choose the right one before changing a rule.

| Situation | Who decides the outcome | Where to start |
| --- | --- | --- |
| Play Now, practice, a played Universe fixture | The browser steps a live **Game** | [main.js](../src/main.js), [game.js](../src/game.js) |
| A simulated Universe fixture | A seeded statistical simulation resolves plate appearances | [universe-engine.js](../src/universe-engine.js), [franchise-stats.js](../src/franchise-stats.js) |
| Online play | A Node **Match** steps the shared **Game** and sends state to clients | [server/match.js](../server/match.js), [multiplayer.js](../src/multiplayer.js) |

An adjustment to ball flight affects live play. To change simulated home run totals, check the statistical path too. Replays display recorded outcomes.

## Application map

[The HTML shell](../index.html) hosts a WebGL canvas and a separate HTML interface. Vite loads JavaScript modules from [src](../src). The diagram follows calls and data across the main systems.

```mermaid
flowchart TD
  UI["home.js and HTML controls"] --> App["main.js · boot, input, frame"]
  App -->|local play| Game["game.js · Game"]
  App -->|season management| World["universe.js and universe-engine.js"]
  World -->|scheduled game| Game
  World -->|simulation| Stats["franchise-stats.js"]
  Game -->|completed fixture| World
  App <-->|online| Client["multiplayer.js"]
  Client <-->|WebSocket| Server["Node lobby and Match"]
  Game -->|samples| Replay["replay.js"]
  Game --> View["view.js · Three.js"]
  Replay --> View
  Client --> View
  App -->|HUD and commentary| Output["DOM and audio"]
  World --> Saves["universe-save.js · IndexedDB"]
```

**Navigation.** [home.js](../src/home.js) defines mode names, groups, selection and previews. [main.js](../src/main.js) routes actions and owns the active game, overlays and transitions. To change a menu item, follow its `data-action` through both files. Check [home.css](../src/home.css), [menu-upgrade.css](../src/menu-upgrade.css) and [game-ui.css](../src/game-ui.css) together. Include the extra Continue row when testing saved games.

## Game loop and pitch lifecycle

`boot()` creates the view. `start()` constructs or resumes a game. `frame()` handles controller polling, presentations, replays and simulation. Discrete commands reach `Game.input()`. Held keys reach `Game.tick()`.

```mermaid
sequenceDiagram
  participant UI as Input
  participant Main as main.js
  participant G as Game
  participant R as Replay
  participant V as View
  UI->>Main: Press, aim or hold
  Main->>G: input or aimAt
  loop Local gameplay frame
    loop Each accumulated 1/120 second
      Main->>G: tick with held keys
      Main->>R: record current game
    end
    Main->>Main: refresh HUD and cues
    Main->>V: render current state and presentation time
  end
  opt Replay playback
    R-->>Main: Interpolated sample
    Main->>V: Render sample
  end
```

During a local human batting delivery the frame loop admits at most four ticks of new elapsed time per frame. This keeps a delayed frame from skipping the swing window. The renderer uses the remaining fraction of a tick to position the pitch. Keep scoring and input timing on the simulation clock.

```mermaid
stateDiagram-v2
  [*] --> ready
  ready --> meter: user pitches
  meter --> delivery: release
  ready --> delivery: automatic pitch
  ready --> visit: mound visit
  visit --> ready
  ready --> live: pickoff
  delivery --> live: ball in play
  delivery --> result: pitch resolved
  live --> result: play resolved
  result --> ready: next pitch
  result --> change: switch sides
  change --> ready
  result --> final: game over
  final --> [*]
```

This is the standard game path. Derby, practice and Road to Glory also have mode-specific transitions. `Game.set()` resets phase age and increments the revision. `Game.time` spans phases.

| Change | Follow the play |
| --- | --- |
| Add a pitch | [strategy.js](../src/strategy.js) defines pitches, four-slot repertoires and CPU selection. [rosters.js](../src/rosters.js) validates edits. Check [settings.js](../src/settings.js) and [CSV transfer](../src/roster-transfer.js). |
| Change break or release | `deliver()` fixes the pitch parameters. `pitchPosition()` and [coverage.js](../src/coverage.js) use [batting.js](../src/batting.js) for movement. Match [seam rotation](../src/pitch-ball.js), the grip in [player.js](../src/player.js) and [pitch study](../src/replay-tools.js). |
| Change contact or carry | `pitchStep()` and `contact()` use [batting.js](../src/batting.js) and [ball-contact.js](../src/ball-contact.js). `startPlay()` initializes flight from [flight.js](../src/flight.js). |
| Change defense or baserunning | `liveStep()` coordinates fielders, throws and runners. See [defense.js](../src/defense.js), [fielding.js](../src/fielding.js), [tag.js](../src/tag.js) and [running-game.js](../src/running-game.js). Check `putout()` and `endPlay()` before editing the visible celebration. |
| Change scoring | Trace `result()` and `advance()` in [game.js](../src/game.js), then `recordResult()` and `rates()` in [franchise-stats.js](../src/franchise-stats.js). |

## Rendering and animation

```mermaid
flowchart TD
  Teams["data/teams.js and data/parks.js"] --> Park["park.js · ballpark"]
  Field["ground.js and playing-surface.js"] --> Park
  Bowl["grandstand, sidelines, crowd, video wall"] --> Park
  City["city.js and downtown.js"] --> View["view.js"]
  Park --> View
  Roster["Roster and appearance"] --> Player["player.js · pose"]
  Uniform["league-uniform.js and athlete GLBs"] --> Player
  Motion["baseball-mocap.js and movement helpers"] --> Player
  Player --> View
  Cameras["Runner, defense and tour cameras"] --> View
  View --> Canvas["WebGL canvas"]
```

- **Geometry.** [ground.js](../src/ground.js) stores field positions as `[x,z]` in meters. Home is the origin, center field is negative Z and first base is positive X. World points add Y for height. Check [park dimensions](../src/data/parks.js), [fence calculations](../src/data/teams.js) and flight together when moving a wall.
- **Scene lifetime.** [View.setPark](../src/view.js) keys the park by club, lighting, quality and other visual settings. It disposes old scenes on a switch. `View.rebuild()` reuses actors by role, appearance and team. Update the corresponding key if a new setting changes cached geometry.
- **First pitch.** `View.prepareField()` draws the field into a one-pixel scissor before the first ready frame, restoring the renderer and actor visibility before display. The warm-up pays the first shader and buffer costs during setup. Pitching and fielding share the same roster objects across camera cuts.
- **Close plays.** [basepaths.js](../src/basepaths.js) reserves a lane beside each occupied bag. The view positions the receiver and plants one cleat on a force while [tag.js](../src/tag.js) evaluates possession and contact in simulation coordinates. Replay records changes of possession, slide contact and rulings between regular samples, then interpolates the last part of the throw and the glove sweep. Stride phase comes from cumulative distances and speeds along the route.
- **Players.** [league-uniform.js](../src/league-uniform.js) loads bundled athlete meshes. [baseball-mocap.js](../src/baseball-mocap.js) samples animation clips with a Three.js mixer. [local-uniform.js](../src/local-uniform.js) maps the current club’s jersey in bind space and keeps one removable cap on a scanned player. [player.js](../src/player.js) combines those samples with procedural poses, [running](../src/running.js), equipment and hand placement. Check both handednesses in the [portrait studio](../src/portrait.js) and in play. Local hit-by-pitch detection can use a posed mesh. Headless games use the geometric fallback.
- **Presentation.** [pregame-plan.js](../src/pregame-plan.js) and [pregame.js](../src/pregame.js) coordinate opening scenes. [broadcast.js](../src/broadcast.js), [pa.js](../src/pa.js) and [field-audio.js](../src/field-audio.js) handle commentary, announcements and field sounds. [replay.js](../src/replay.js) samples the play and retains highlights. [replay-studio.js](../src/replay-studio.js) supplies editing controls. [highlights.js](../src/highlights.js) stores exported media.

## Careers, event modes and custom parks

```mermaid
flowchart LR
  Home["home.js"] --> Actions["main.js → event-menu.js"]
  Actions --> Rules["events.js · career and tournament state"]
  Actions --> Designer["park-editor.js · search and placement"]
  Designer --> Geometry["data/parks.js · fence, caps and decks"]
  Designer --> Props["park-pieces.js · scenery and mascot"]
  Designer --> Field["ground.js · turf and lettering"]
  Geometry --> View["park.js · 3D park"]
  Props --> View
  Field --> View
  Rules --> Game["game.js · position lock or manager controls"]
  Game --> Results["completeEvent · progress and results"]
  Results --> Actions
```

The original hitter career still uses the showcase path. The new careers use a role and player slot with promotion thresholds of 40 and 105 XP. Event brackets, career progress and the single park design use separate `slb:events:v1:` local storage keys. Custom parks keep the host club identity and carry their own dimensions, seating and items. The park cache includes the design so editing a park invalidates its geometry.

## Online seasons

[seasons.js](../server/seasons.js) keeps schedules and results by invite code. Both players must agree to the same fixture before the lobby launches it. Existing room logic handles reconnects and forfeits. Both players disconnecting through the grace period releases the fixture for retry. Season results do not change ranked Elo.

The server saves public profile fields, club IDs, fixtures and results in `seasons.json` under `SLB_DATA_DIR`. Use a persistent directory to retain seasons across deployments. Supabase standings sync excludes these files. One server owns the schedule.

## League Universe

[universe-data.js](../src/universe-data.js) rotates divisional opponents, interdivision pairings and series order by year. League Universe stores the schedule version at opening day. The scoreboard and simulation both honor that version through the end of the season. Older saves keep their remaining fixtures and switch to the new calendar at the next opening day. Each club plays 50 home games and 50 on the road.

Fast simulation uses detached cards in [universe-engine.js](../src/universe-engine.js). These carry the ratings, roles, workload and morale inputs used by the shared game engine. Played and watched games receive full rosters. Each save in [universe-save.js](../src/universe-save.js) stores the active year and references to sealed seasons. Archive rows, revisions and slot summaries commit in one IndexedDB transaction. Older single-object saves migrate at their next write. The primary and checkpoint snapshots can reference the same archive rows.

[league-legacy.js](../src/league-legacy.js) builds player timelines and the all-time team from regular season lines. The top ten, lineup and three starters rank career points against each role’s ballot threshold. The rankings include active players and are independent of the election. [scouting.js](../src/scouting.js) projects each hit relative to the host park’s fence at its spray angle. Legacy scores without a park use an estimated wall.

[league-race.js](../src/league-race.js) advances the final day's scores together, half an inning at a time. [season-trailer.js](../src/season-trailer.js) combines season captions with rendered play frames in a local canvas and offers an MP4 or WebM download. The export is silent and contains the names, numbers and appearances shown on screen. It never uploads the file.

[league-network.js](../src/league-network.js) assembles weekly editions and the champion's postseason route from daily boxes and series results. [league-theater.js](../src/league-theater.js) displays the channel, chapter controls and the press conference. Weekly editions only read scores through their cutoff day. [coverage.js](../src/coverage.js) reveals completed half-innings of the seeded parallel slate. [replay-tools.js](../src/replay-tools.js) measures fielder paths up to first possession. Odds attach to plate appearances so an overturned call restores the prior chart.

Custom players use the same transaction checks and CPU eligibility as other players. League moves update club and assignment while retaining the player UID, original roster identity and watchlist link. Older saves can safely discard the obsolete protection flag.

[league-stories.js](../src/league-stories.js) selects season, series and career chapters. [film-recording.js](../src/film-recording.js) stores replay samples and league player IDs for eligible live finishes. [story-play.js](../src/story-play.js) either restores the samples or checks a reconstructed play against the archived result before screening it. Playback and the post-play celebration share a camera. Only a championship clincher gets a trophy. [league-theater.js](../src/league-theater.js) schedules the booth audio in [story-voice.js](../src/story-voice.js) separately for the pitch, contact, victory and trophy lift.

[development.js](../src/development.js) manages facility budgets, ten-game training reviews, career leaders and broadcast facts. Each live affiliate game replaces exactly one simulation at the chosen level in `advanceDay`. Major and affiliate results use separate stats and standings.

`leagueBaseline()` samples the nine regular hitters and three starting pitchers per organization. It passes league-relative offsets into simulated major-league matchups so that training gains across the entire league do not inflate scoring. The cache is scoped to the world, simulation day and current stats table. The simulation leaves stored player ratings intact. Minor leagues and games played on the field use their own calculations.

[pitching-decisions.js](../src/pitching-decisions.js) records each pitching change and the most recent go-ahead run in played and simulated games. Starting late carries that record and the active bullpen into live play. A replay review can restore the previous lead. The winning starter needs five innings when relief is available. For a shorter start, the game selects an effective reliever from outs, runs, hits, walks and strikeouts. Saved box scores append the decision to each new pitching row. Earlier rows can omit it.

Live CPU teams and fast simulations check each pitcher's runs allowed between batters. With relief available, a starter yields after four runs in innings one through three or five thereafter. A reliever yields after three. Fatigue and late-game matchups can trigger earlier changes. A pitching change leaves the game score intact.

The pregame director uses the current lineup's manager. [pregame-plan.js](../src/pregame-plan.js) matches an existing full recording or pairs the given and family names of a new hire. [broadcast.js](../src/broadcast.js) plays those sections of the original recordings. Career films use the host’s recorded award and career reads with years and exact totals in the graphics. First hits and home runs use the game and inning from the saved box. A missing archived play falls back to its milestone card.

`readiness()` combines recent pitching workload with a gradual return after injury. Game-day penalties apply to copies of the roster. Training pauses during recovery and records missed games in the offseason development report.

`broadcastLineup()` adds prior championships to the team copy used by the presentation. Only previous home games in the current season count toward the defending champion's home opener.

```mermaid
flowchart TD
  Open["Create or load a slot"] --> Schedule["fixtures for the current day"]
  Open -->|new fantasy league| Draft["universe-draft.js · 18 rounds"]
  Draft -->|900 picks complete| Schedule
  Schedule -->|play one| Live["Game and recordWorldGame"]
  Schedule -->|simulate| Sim["runMatch and simulateGame"]
  Live --> Day["advanceDay"]
  Day -->|remaining fixtures| Sim
  Sim --> Finish["finish each fixture"]
  Day -->|played result| Finish
  Finish --> Decisions["pitching-decisions.js · W, L and SV"]
  Decisions --> Table["Boxes, standings and statistics"]
  Table -->|more games| Schedule
  Table -->|championship complete| Year["nextYear and season archive"]
  Year --> Schedule
  Table --> Guide["club-guide.js · club history and season leaders"]
  Table --> Save["Save slot with revision"]
  Save --> Directory["Slot summary in the same transaction"]
  Year --> Save
```

[universe.js](../src/universe.js) owns the selected slot, UI and save queue. [universe-engine.js](../src/universe-engine.js) owns the world and its seeded random stream. [universe-data.js](../src/universe-data.js) defines league structure and the calendar.

1. `createWorld()` builds organizations from active rosters and generated affiliates. Player IDs index `s.people`. A trade changes roster membership while the ID keeps the player's career attached.
2. `recordWorldGame()` checks the slot, year and day before passing a played box to `advanceDay()`. The engine validates the fixture and resolves the other games. [All-Star Weekend](../src/all-star-weekend.js) uses exhibitions that leave the schedule unchanged.
3. The regular season spans 100 days. The engine schedules the festival at day 50 and builds the postseason bracket at day 100. `nextYear()` captures the completed season through [universe-archive.js](../src/universe-archive.js). Career hit charts combine available archived locations with current hits.
4. When changing Hall of Fame rules, distinguish eligibility from election and loading existing results. `restoreHallVotes()` recovers recorded winning ballots from affected older saves.

The active draft is saved with the league. The engine blocks day advancement until every club has a legal roster. `universe-staff.js` supplies manager experience, morale, trade projections and career highlights from recorded game lines. `universe-city.js` derives championship years and the venue season from the yearbook. Stadium builder changes stay separate from league history.

## Storage and privacy

| Data | Location and owner |
| --- | --- |
| Universe slots 1–10 | [universe-save.js](../src/universe-save.js) uses the `seasons` object store in IndexedDB database `slb-universe`. A transaction checks the slot revision before writing. Slot labels use compact `summary-<slot>` entries so opening the selector does not load every world. Restore swaps the current snapshot with its backup. Delete removes the slot, summary, revision and backup. |
| Exhibition and legacy games | [checkpoint.js](../src/checkpoint.js) stores JSON in local storage. Restore reconnects player references and reconstructs trajectories. Universe, practice and multiplayer bypass this path. [franchise-saves.js](../src/franchise-saves.js) manages legacy seasons separately. |
| Player edits and audio | [rosters.js](../src/rosters.js) validates local storage overrides. [walkups.js](../src/walkups.js) uses IndexedDB for personal tracks. [pa.js](../src/pa.js) stores pronunciation clips in local storage. |
| Replay library | [highlights.js](../src/highlights.js) uses IndexedDB `slb-highlights`. In-memory replay frames and exported videos have separate lifetimes. |

Browser storage belongs to the current origin. Local development, preview and GitHub Pages can therefore show different saves. A second tab with an outdated Universe revision must reopen the league before saving.

[The Vite development plugin](../vite.config.js) reads optional personal defaults outside the repository on loopback. [Local likenesses](../src/local-likeness.js) are keyed separately from roster data. Keep private assets out of source, `public/`, fixtures and screenshots. Roster exports can include edited names and ratings. Review them before sharing. See [private local defaults](../README.md#private-local-defaults).

For individual uniforms, the loopback server matches a roster entry to a local GLB by its lowercase, hyphenated name. It exposes a team and position URL for the matching file. The browser loads the uniform after the scan so a late scan cannot overwrite the fitted model. The game expects a compatible skeleton. A general 3D file may need rigging and fitting before use.

## Online play and deployment

```mermaid
flowchart TD
  Push["Push to main"] --> CI["GitHub Actions · tests and build"]
  CI --> Pages["GitHub Pages · static dist"]
  Pages --> Browser["Browser"]
  Browser <-->|WebSocket| Lobby["server/lobby.js"]
  Lobby <-->|commands and state| Match["server/match.js · Game"]
  Lobby --> League["server/league.js"]
  League --> Disk["players.json"]
  League -->|optional sync| DB["server/standings.js · Supabase"]
```

[online.js](../src/online.js) manages profile and lobby controls. [multiplayer.js](../src/multiplayer.js) sends commands with the current turn. [The lobby](../server/lobby.js) manages rooms, matchmaking, spectators and reconnects. [Match](../server/match.js) applies each player's controls and steps the game at 120 Hz. The lobby targets 30 updates per second. Clients reconstruct player references and smooth fielding between updates while pitch timing follows server state.

Private lineup sharing requires both players' consent and excludes spectators. The client sends selected starter fields, including names and ratings. Personal meshes, recordings and custom pitch mixes stay outside that message.

- [Pages workflow](../.github/workflows/pages.yml) runs on pushes to `main` and manual dispatch. It installs dependencies, runs unit and full-game checks, builds with `VITE_MULTIPLAYER_URL`, and deploys `dist/` under `/Baseball/`.
- [server.js](../server.js) serves the built game, `/health` and WebSocket route `/multiplayer`. The [Render blueprint](../render.yaml) specifies `multiplayer-host` with automatic deployment disabled. A Pages push alone does not update that server. Coordinate releases when changing the wire format or shared simulation.
- [server/league.js](../server/league.js) retains player records on disk. [Optional standings sync](../server/standings.js) uses server-only environment variables and [this schema](../server/standings.sql). Never put server secrets in Vite client variables. Live rooms reside in process memory.

## Checks for contributors

| Change | Commands or manual checks |
| --- | --- |
| Gameplay, rules or replay | `npm test` and `npm run test:games`. Check the same close play live and on replay. |
| League progression | `npm run test:seasons`. Exercise save, reopen, backup and restore in a disposable slot. |
| Stadium, player or camera | `npm run test:parks`, `npm run test:visual`, `npm run benchmark` and `npm run test:memory`. Inspect [browser checks](../scripts/browser-check.mjs) for scene coverage. |
| Client deployment | `npm run build` then `npm run preview`. Verify the production game opens without private development files. |
| Multiplayer | `npm run dev:multiplayer` builds and starts the Node host. Open two browser sessions, join a room and check reconnect, a half-inning change and final scoring. |
