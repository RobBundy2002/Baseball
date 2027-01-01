# State League Baseball

[Play online or against the CPU](https://state-league-baseball.onrender.com/Baseball/) · [GitHub Pages edition](https://robbundy2002.github.io/Baseball/)

Choose from 50 fictional state clubs and play an exhibition or manage a club in League Universe. The away club bats first and the home club hosts. Select a logo to browse teams, then choose your side, difficulty, 1–9 innings and a day, sunset or night game.

For contributors, see the [architecture guide and diagrams](docs/ARCHITECTURE.md).

## Where to start

Press any button at the title screen. Use ↑ and ↓ and Enter, a pointer or a controller to pick a mode. **Play Now** opens the team picker. Choose your side on the team card. **Options** lets you swap sides or pick a random matchup or rivalry. **Options → Scout** compares ratings, starting pitchers and park dimensions. **My matchups** saves combinations and lets you replay your last exhibition. **Continue** appears when a saved game is available.

- **Play Now → Edit lineup** on either team card lets you select a starting pitcher, swap players, use the bench and change the batting order. The arrows move a hitter with their defensive position. Choose **Use lineup** on each club, then **Play ball**. Matchup changes follow a club when you swap sides and clear when you return to the main menu. Saved games keep their lineups.
- **Full pregame** opens with a park tour and the visiting lineup. The managers meet the umpire at home plate. Both clubs line up for the anthem, with five jets arriving 51 seconds in. Home starters warm up as the PA calls their names. The first baseman sends grounders around the infield while outfielders play catch. After the manager is introduced, the catcher throws to the shortstop covering second. Relievers stay seated until you choose **Subs → Warm up**. Press **N** for the next scene or **Space** to skip. Choose Abbreviated or Instant in settings for a shorter start.
- **Stadium Explorer** or the park name below **Play ball** opens the grandstand, skyline, dugout, bullpen, outfield and aerial cameras. Use the arrow keys to switch views. Choose a park and light without changing the matchup. [Virginia's Rotunda camera](https://robbundy2002.github.io/Baseball/?park=VA) shows the Charlottesville backdrop. Its geometry takes inspiration from [UVA's Rotunda report, figures 172–173](https://officearchitect.virginia.edu/sites/officearchitect/files/2024-02/UVARotundaHSRUpdate2022.pdf#page=289). The Chapel tour uses [UVA Today's exterior photograph](https://news.virginia.edu/content/renovations-slated-university-chapel) as a modeling reference. All venues and sponsor brands are fictional.
- **Derby** gives one hitter ten outs against a pitcher. A home run keeps the round going. A miss, foul or ball in the park costs an out. Takes are free. Play solo or draw an eight-hitter bracket. Win three matchups for the title. CPU hitters use their own ratings, with longest homer breaking a tie. The leaderboard stays in this browser.
- **Road to Glory** offers an original hitter career and a separate path from AA to the majors as a pitcher, two-way player or position player. Pick **Original hitter career** to continue a previous hitter save.
- **More modes** includes Postseason, Tournament, Vintage seasons, Manager mode, a four-club Fantasy draft, and Park designer. Each competition saves progress in the current browser.
- **Play Now → Options → Rivalry** sets up a nearby opponent and tracks your exhibition series.
- **Extras → League Central** ranks all 800 exhibition players. Search by name, club or number, change the ranking category or select a player for a full card. For standings and season statistics in a new league, open League Universe.

- **Practice → Guided tutorial** runs four live drills. Practice batting and pitching separately with unlimited pitches.
- **Customize → Settings** changes graphics quality, camera distance, commentary, adaptive difficulty, controller input and key assignments. In a game, use **Esc → Game settings**.
- **Customize → Rosters** edits players. Open **League Universe** to start a season and manage a lineup.
- **Continue** reopens an unfinished game. Exhibitions and legacy seasons have separate checkpoints. The game saves between pitches, when the page closes if possible, and on **Esc → Save & leave**. A manual save can capture a live throw. Browser storage must be available. Finish or abandon a game to clear its checkpoint. Replays and uniform stains last only for the open session.

## SLB Sports

The title screen rotates through ballparks every 12 seconds. The featured player belongs to the host club. Play Now keeps your chosen teams. Reduced motion pauses the rotation.

Rivalry games and the franchise championship have their own broadcast graphics.

Choose SLB Sports, Coastline or Night Shift in settings, or let Auto match the presentation to the game. Franchise home and road splits start accumulating with newly played games.

**Pause → More → Scoreboard & charts** shows both lineups and the current hitter. Scroll below it for pitch counts by location and projected hit directions. The white square marks the strike zone. Each chart covers the team at bat.

The score display tracks the current pitcher's pitch count. Home run distances use the ball’s first landing point. Replay shows launch angle and hang time. In **Customize → Settings → Broadcast**, turn on **Pure Broadcast** to keep the score, essential controls and major highlights while hiding routine player cards and giving the crowd more airtime. **Pitch velocity** and **Automatic replays** are separate options. All three start off. The strike zone clears at release. Rookie timing assistance stays visible. **Settings → Controls** restores on-screen hints. Choose **More → SLB Tonight** on the final score screen to review up to five highlights from that game.

## First game

Try one inning on Rookie as the away team. Space skips the lineup and flyover. The CPU automatically starts its windup after 2.9 seconds for each new batter and 2.1 seconds between pitches. Follow the shrinking white ring, aim over the plate and swing when the ring turns green. Earlier swings tend to pull the ball. A late swing favors the opposite field. You can also square up early and hold a bunt through the pitch.

| Situation | Controls |
| --- | --- |
| Bat | Mouse or WASD to aim. Space swings, X swings for power and B bunts. Let it pass to take a pitch. |
| Check swing | Press C early in the swing to pull the bat back. |
| Steal | Z shortens your lead. C extends it. D sets a double steal with runners on first and second and third open. E before release toggles a steal of an open second or third base. Watch for a pickoff and press A to get back. |
| Hold runners | K throws to the lead runner's bag when a steal is possible. The catcher throws automatically on a steal. Press the target base key early to speed up the transfer. |
| Pitch | 1–4 select the four pitches shown for this pitcher. Aim with mouse or WASD. An inside pitch that hits a batter who takes it awards first base. Space starts the meter. Press Space again in the green band. |
| Set the defense | F cycles through standard, infield in, guard lines and deep positioning before starting the meter. |
| Field | WASD moves the marked fielder. Space chases the intercept point. Rookie shows the landing circle and chases automatically until you steer. Q switches fielders. Shift dives and J jumps for a catch at the wall. |
| Throw | Press 1, 2, 3 or 4 before or after the catch to throw to first, second, third or home. Redirect a cutoff by queuing a new base. With a force at second and fewer than two outs, E queues second then first. Z cancels pending throws and leaves a throw already in flight alone. Fielders run to the bag when that is faster. Outfielders have to get the ball back in. If you leave it in their hands, they make a backup throw after a short delay. |
| Run | Runners start automatically. Tap W at a bag to advance one base. Hold W to keep rounding and release it to stop at the next bag. S holds at the next bag, A returns when allowed and Q cycles through runners. F switches between the runner camera and overhead view. Click a runner card to select one player. Click it again for everyone. Runners touch up before advancing on a caught fly. X selects a headfirst slide, B a hook slide and D a feet-first slide. |
| Substitute | Press T between pitches to bring in a pinch hitter or relief pitcher. Start a reliever warming up about 26 seconds of game time before bringing them in. A cold arm loses speed and command for six pitches. |
| Replay | R replays the last pitch and ensuing play. Choose Contact to slow down the swing on a ball put in play, adjust speed, drag the timeline or step through the play. Press R or Space to return. Grip & break shows the release coordinates, illustrated grip and pitch path in slow motion. Line cam follows a play at the bag at quarter speed. Freeze tag switches to the close play and Opposite angle reverses the view. Flight arc follows a home run to its landing marker. The postgame screen also has a highlight reel. |
| Pause | Esc opens the line score, last five completed plate appearances and walk-up volume. |

In the runner view, the green marker tracks the ball. The small field map shows your runner in green, other runners in blue, defenders in orange and the ball in white. You can advance during the return throw. A reversal takes time and a defender with the ball can tag a runner between bases.

Home-run trots follow the hitter around the bases. Inside-the-park homers go straight to the home-plate celebration. On a walk-off the team rushes the hitter, including after a sacrifice fly. Space skips the celebration.

Arrow keys also move and clicking the field works like Space. Use a desktop keyboard and mouse with hardware-accelerated WebGL 2.

Standard Xbox and PlayStation gamepads use the left stick for movement, aim and baserunning. The D-pad maps right, up, left and down to first, second, third and home or pitch slots 1–4. A / Cross swings, pitches and chases. B / Circle swings for power. X / Square bunts. Y / Triangle switches players. LB dives and RB steals. The triggers adjust leads. Press the left stick for a pickoff, the right stick for a shift, View / Create to replay and Start / Options to pause or resume. Use the keyboard or mouse for menus and substitutions.

The CPU considers the game situation when bringing in relief or sending a pinch hitter. Adaptive difficulty is optional and updates between plate appearances. The game tracks scores, steals, passed balls, wild pitches, errors, tagging and force plays. Open **Box score** from pause or the final screen.

## Pitch selection

In **Customize → Rosters**, choose a starter or reliever, open **Motion**, and assign four pitches. Choosing one already in another slot swaps the two. **Default pitches** restores the generated mix. Select **Save player** to keep your changes. In a game, use **1–4** or the D-pad to select a pitch. The menu shows estimated speeds when pitch velocity is enabled. Command, fatigue and the pitcher's arm affect delivery.

The 18 choices include fastball, two-seam, sinker, cutter, slider, gyro slider, sweeper, curveball, 12-6 curve, knuckle curve, slurve, changeup, circle change, splitter, forkball, screwball, palmball and knuckleball. Replay's **Grip & break** shows the grip and flight. Roster CSV files store four names separated by vertical bars in the optional `pitchMix` column.

## Personal rosters

Choose **Customize → Rosters**, pick any club, then select a player. Edit the name, hometown, jersey number, player model and ratings, then choose **Save player**. Each team has nine batters, a starting pitcher, three bench players and three relievers. Men's and women's models use identical gameplay and rating rules.

**Bats** and **Throws** control handedness independently. Left-handed hitters use the opposite batter's box. Left-handed pitchers use a mirrored camera, release point and pitch break. Pick Balanced, Open, Compact or Upright under **Stance**. These choices follow the player in exhibitions, franchise games and replays. CSV files use `L` or `R` in the `bats` and `throws` columns, plus the stance name in `stance`.

Choose a skin tone and hair color, then click the 3D portrait to see a side view. **Face & build**, **Equipment** and **Motion** let you adjust height, weight, face, hair, eyes, accessories and movement styles. **Race or ethnicity** is optional and stays in the profile. Appearance and identity are independent of ratings. CSV files include the two color choices and omit the identity field. Exporting a club includes all its names, so keep those files private.

**Import / export** accepts a CSV, spreadsheet rows or pasted names. Review all changes before saving. A name alone fills the next slot on the selected club. For multiple teams, enter one player per line, for example

```csv
Name,Team,Model,Hometown,Slot
Avery Kim,VA,Woman,"Richmond, VA",1
Sam Ellis,WA,Man,"Seattle, WA",10
```

Slots 1–9 bat in this order (C, 1B, 2B, 3B, SS, LF, CF, RF, DH), 10 is the starter, 11–13 are bench players and 14–16 are relievers. Export one roster or all edited players to get a full column template. An import replaces the fields shown in the preview for those slots. Keep backup files private if they contain real names.

**Settings → Pregame** offers Full, Abbreviated and Instant. The full presentation introduces both starting lineups, the home mascot and the ballpark. The teams line the basepaths for a solo instrumental rendering of the melody from the [1918 Service Version of The Star-Spangled Banner, pages 2–3](https://www.loc.gov/item/ihas.100010134/). The pitcher and catcher warm up during the home lineup. Batting practice is available in Practice. Use **N** for the next scene or **Space** for first pitch. Abbreviated takes about 17 seconds. Instant skips the opening. A pitching change brings the reliever in from the bullpen with an original rock entrance. Assign a different track in the roster editor. Press Space to skip the run-in.

Every player has an entrance track. Select a built-in track or use a local audio file you have permission to play, up to 25 MB. A preview plays the first 4.2 seconds. Walk-ups fade when the pitch starts. Track and volume changes save immediately.

The broadcast uses recorded introductions for the league roster. To add a pronunciation, save the player first, then choose **Add name clip** in the roster editor. Choose a WAV of their full name up to 1.7 seconds and 300 KB. A player without a matching clip gets a generic call. An optional private `announcer.json` next to the local roster maps names to base64 WAVs. Only the loopback dev server loads these recordings. The game never submits names to a speech service. Turn off commentary in game settings to silence the announcer and interviews. After the final out, an on-field interview features the winning team's standout player. Press Space to skip it or select Interview on the final screen to watch again.

League Universe saves use IndexedDB. Profiles and legacy seasons use localStorage. Name clips use localStorage. Uploaded walk-up tracks use IndexedDB. They are scoped to this browser profile and website origin. Other people using the same profile can see your edits. Clearing site storage removes them. The public site and localhost have separate saves. A CSV transfers player details and built-in selections, but excludes audio files and franchise history.

## Pregame, defense and replay

In **Play Now → Weather & warmups**, choose the local forecast, clear skies, passing showers or gusts. Warm up with six batting or pitching reps. Choose **Play ball** from the pause menu or after warmups to begin a fresh exhibition.

Before pitching, pause and choose **Position defense**. Select an alignment and adjust fielders by up to four meters in the infield or nine in the outfield. Positive numbers move toward first base or deeper into the field. F cycles presets and clears offsets.

In a single replay, scrub to the start of a sequence and choose **Set in**, then **Set out** at its end. **Clear loop** restores normal playback.

In **Road to Glory**, choose an optional goal before each game. Meeting the goal earns four bonus XP. The career journal records the outcome.

## Club history and park tours

In the uniform room, select the home and visiting outfits independently. Each club has nine options, including 1940s road flannel, a 1970s pullover and 1980s powder blue.

Each club uses its state's admission year as its founding year. The original thirteen use their Constitution ratification years. See the [State Department table, Appendix B](https://2017-2021.state.gov/wp-content/uploads/2020/11/2020-Order-of-Precedence-October-2020.pdf#page=19). Club legends and origin stories are fictional.

Choose **Tour park** for the featured team or open **Stadium Explorer → Guided tour**. Selecting a camera ends the tour. Open **Club guide** from League Universe to see the selected league's records and roster. Posters default to fictional players.

## Park designer

**Download park** saves a JSON file with the venue, wall profile, turf, seating and placed features. Use **Open park file** to preview it in another browser. Saving, touring or hosting replaces the previous local design. Files exclude rosters and account data.

Open **More modes → Park designer**. Search for a feature, pick a result and click a blue seating section. The dark sections protect scoreboard, signage and center-field sightlines. Place grass lettering directly on the turf. Select a numbered marker to move, resize or remove it. Grandstands and bleachers use fixed sizes.

Expand **Field, seating and host city** to adjust five fence distances, wall height, seat color, mowing pattern and host city. **Save design** stores one layout in the current browser. **Tour park** and **Play here** save it before opening the venue. An exhibition here uses the host club and a preset visiting club.

## League Universe

New leagues start in 2026. In **History**, open **All-time team** for the live top ten, best lineup by position and three starters. **League films** lets you select a season, play it or render a silent, captioned trailer. Choose **Save season trailer** when rendering finishes. Review the file before sharing since local players may appear in it.

- **Championship archive** opens with title clinchers. Choose **Full series** to follow every game or **All Cup games** to play a single entry. **Walk-offs** includes games before the clincher. **Season walk-offs** has a year selector and includes every round.
- **Career film** follows debuts, firsts, club changes, highlights, records and titles. Retired players and inductees have individual ceremonies. The **Ring ceremony** on Today features the previous championship roster.
- New played or watched championship finishes and walk-offs can use their saved replay samples. Archived simulations use the box score to reconstruct plays. When the available evidence cannot support a matching play, the film uses the result card.

- **Farm system** lets you play or watch scheduled seven-inning AAA and AA games. Every other game on the date is simulated. On an off day, advance the whole league one day. Academy players train without scheduled games.
- **Watch broadcast** runs both teams automatically. Pause to set 1×, 2× or 4× speed. Between pitches you can take over either side for the rest of the game. Graphics cover championship history, current form and milestones.
- **Today → State League Network** and **History → State League Network** open the same channel. Select a season, watch a seven-day recap, or choose **Road to the Cup** after the championship. It follows the eventual champion through each round, including losses. The archive labels reconstructions and recorded plays separately.
- **Replay → Fielding route** compares the path to the first touch with a straight line. The first step starts at 20 cm of movement. Catch chance and pitch spin are estimates. **Grip & break** shows pitch movement and location. Pause to see the home win estimate over the course of the game.
- **Final score → More → Press conference** shows captioned player and manager answers drawn from the game. The usual on-field interview still runs separately.
- Custom players can change clubs, sign elsewhere, and move through the farm system under the same rules as generated players. Their watchlist entries and player IDs stay with them. These moves affect only that league save.
- **Front office → Development** gives each club three facility upgrades per season. Assign players to ten-game training reviews. Choose standard or accelerated rehab for injuries. Faster returns carry a setback risk.
- **Front office → Free agents** accepts custom annual offers after the championship. Players can counter low bids and other clubs can outbid you.
- **History → All-time leaders** combines archived seasons and the current year. Career averages require 1,000 at-bats and ERA requires 300 innings.

Open a player profile and use **Player comparison** to select a second player from any organization. Switch between seasons and career totals to compare production. The seven ratings describe each player's current skills.

League games display the home club's title history. The defending champion gets a special presentation at its first home game.

From an empty slot, select your club and choose **50-team fantasy draft** to redistribute all 900 active players. Pick first in an 18-round snake draft or finish automatically. A manual pick saves the draft after the CPU teams finish their turns. **Create league** keeps the current rosters. The four-club draft in More modes is a separate competition.

Manage a staff, review chemistry and morale, negotiate extensions, and compare the three-year payroll impact of a trade. During the offseason, scout up to five prospects per club and make one international academy signing per club. Championship years appear on the infield fascia, and each park progresses through construction, suites and a ring of honor over its first four seasons.

Each browser can hold ten independent leagues. Select an empty slot and choose **Create league**, or use **New league** to find a free slot. Choose **Manage league** to rename, back up or delete the selected league. Deletion requires confirmation.

After Opening Day, choose **Standings → Wild card race** to see the three wild-card places in each conference and the clubs chasing them.

At midseason, play or watch the All-Star Game and Futures Game, enter the Derby, or try Hit to the gaps. These exhibitions leave the simulated results and standings intact. Newly completed seasons retain box scores, milestones, daily highlights and a record book for later review. Older saves may lack those details.

In **History → Hall of Fame**, retired hitters with at least 600 career points and pitchers with at least 500 get up to five ballots beginning the year after retirement. Each year, 99 simulated voters weigh career production, top seasons and awards. You can cast one additional vote per candidate. Election requires 75 votes even if you skip voting. Advance the season to see results in History. Earlier yearbooks retain their original totals.

Every inductee gets a bronze monument at their final club’s park, including players already in the Hall. Use **History → View monument** or **Cities → Monuments** and select a name in the camera menu. The court displays up to three statues at a time.

## Legacy season saves

**Extras → Legacy saves** appears only if this browser already has a Franchise save. Open an old season there to continue playing or export a backup. Legacy seasons keep their own rules and histories. They do not automatically transfer into League Universe.

The trophy room tracks championship seasons, awards and records. Retire a number to reserve it across seasons or restore it later. Winning a played championship triggers a skippable team celebration.

Each regular season has 49 games per club, one against every opponent. The best eight qualify for single-elimination playoffs, with the higher seed hosting. Play games or simulate them. Played and simulated games both update the standings and batting, pitching and fielding totals. Check season and career leaders, records and awards. Trades, training, batting order, injuries and rehab affect upcoming games. The front office handles contracts, annual budgets, free agency and a rookie draft. Payroll and roster rules are simplified for the game.

Profile edits follow player identities through trades. Existing seasons retain trained ratings. A season backup includes ratings, player IDs, schedules, history and office data. You can opt in to include saved player edits. Keep exports private. Identity fields, developer roster defaults, uploaded tracks, unfinished games and replays are excluded.

## Local development

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open [the local game](http://127.0.0.1:5173/Baseball/) or use the address Vite prints if that port is taken. See [visual tests and performance benchmarks](scripts/README.md) for optional Playwright checks. Run `npm test` for rules and simulated game checks. Run `npm run build` and `npm run preview` to try the production bundle. A push to main runs the same tests and builds the GitHub Pages site. The base path is set in `vite.config.js`.

### Broadcast and replay studio

Choose **Full** presentation for a narrated stadium opening, situational analysis, a midgame interview with the home manager in solo games, and a postgame interview. Automatic replays and the postgame highlight reel are off by default. During celebrations, move the pointer or tap the field to reveal **Skip**.

After a play press **R** or open **More → SLB Tonight** on the final screen. Compare the current and prior pitch from the same pitcher with **Pitch tunnel**. Select **Walk-off** for automatic camera cuts on a winning play, or pick a camera and speed yourself.

Open **Replay studio**, enter start and end times in seconds, then **Preview** or **Export clip**. Keep the tab visible. Recording takes place in real time and saves an MP4 or WebM with the score and player label. Supported browsers include the stadium crowd, play effects and selected recap calls once loaded. No microphone or music is recorded. **Extras → Replay Library** stores the last 12 exports in this browser, subject to available storage. Check the player names before sharing a recording made with a personal lineup.

### Play with a friend

[Open the hosted game](https://state-league-baseball.onrender.com/Baseball/). In **Play Now**, choose **Play with a friend**, then **Host lobby** and **Copy invite**. The visitor opens the link and selects **Join lobby**. The host starts the game.

**Online Play** opens the player profile, ranked standings, matchmaking, friends and recent games. Names and badges are visible to other players. Use your public ID for friends. Keep the downloaded private key secret. It signs you in on another browser. Without this key, clearing browser storage loses access. Friends and the last 50 games are cached per browser. The server stores ratings and match records under `SLB_DATA_DIR` (default `~/.local/share/slb-online`). The free Render service can lose local records on restart.

### Keeping online standings across deployments

1. Run [server/standings.sql](server/standings.sql) in the SQL Editor of the dedicated Baseball Supabase project.
2. In the Render web service environment set `SLB_SUPABASE_REF` to the Baseball project reference and `SLB_SUPABASE_SECRET` to its server secret key. Keep both out of Vite variables, GitHub Pages and source control.
3. Deploy a single multiplayer server. Check the storage indicator in Online Play and confirm a completed game's record survives a server restart.

The server loads standings before accepting players. It saves public profile IDs, display names, badges, ratings, career totals and the last 50 results. Recovery credentials and custom lineups stay out of the database. A failed sync retries while the process is running. Without either setting the server uses local storage.

Run `npm test` for unit and integration checks and `npm run test:games` to play a scripted game in each of the 50 parks.

- **Find opponent** and **Ranked** pair players for three innings. Ranked games use Elo with a starting rating of 1200. Pick your club in Play Now before joining either queue. The ranked search starts within 100 Elo and expands by 100 every five seconds.
- **Host season** accepts two to eight distinct clubs. Each player selects a different club in Online Play before hosting or joining with the five-character season code. Close registration, then both players choose Ready for each fixture. Each matchup gets three innings at each park. The top two by wins, run differential and then sign-up order advance to a championship game. Rejoin with the same browser profile and code.
- **Host a 4-player cup** uses one code for two one-inning semifinals. Winners stay connected for the final.
- **Host a derby** gives each side ten outs with its highest-power starter. A take costs an out. Ties go to one-out rounds.
- **Host lobby** supports a pitch clock, mercy rule, full ceremony and team changes. Spectators can watch by code. The host and guest can request a rematch on the final screen. Quick chat offers preset messages. Rejoin after refreshing from Online Play in the original tab.
- **Optional private lineup** requires consent from both players and a separate send action. A shared game blocks spectators. The server relays ten names, models, handedness and ratings to the opponent. Neither ratings history nor the leaderboard stores those lineups. Only share with someone you trust.

In solo exhibitions, challenge a close called pitch against your team, including ball four and strike three. When batting with nobody on, you can also challenge a close force out at first. Watch the replay and return to see the ruling. An overturned call updates the count, runners, scores and player stats. Two unsuccessful challenges are allowed. On defense, open Subs for three mound visits. Choose a command boost, short rest or extra bullpen time. With a runner on base, Q switches the pickoff motion and K throws over.

In **Stadium Explorer**, choose Free roam. Move with WASD, use Q and E for height, drag or use arrow keys to look around and hold Shift to fly faster.

Run `npm run dev:multiplayer` after installing dependencies. Open [the multiplayer game](http://localhost:3001/Baseball/), choose **Play Now**, select both teams, innings and your side, then choose **Play with a friend → Host lobby**. Share the invite link or give your friend the server URL and five-character code. They choose **Join lobby** and the host selects **Start game**. On the same Wi-Fi, use the server computer's LAN address on the second device.

The home side pitches first. Aim with the mouse or WASD. Press Space to start the meter and again to release. The other player swings with Space, X or B and controls runners after contact. Both players can pause with P. Keep the tab open through a brief disconnect. The server holds the game for 90 seconds and the browser retries automatically. Closing the game or restarting the server ends the room.

The Node server runs one simulation per room using league rosters. Private matches have a narrated stadium opening and an option for full pregame ceremonies. Both players must finish or skip it before the first pitch. Replays are available after the game. Substitutions and single-player saves are disabled. For internet play, run a single Node 24 instance with `npm ci`, `npm run build` and `npm start`. Route HTTPS and WebSocket upgrades for `/multiplayer` to the same port (default 3001 or `PORT`). Serve the game at `/Baseball/`. The GitHub Pages workflow connects to the same Render server, so both sites share rooms. To connect another static site, set `VITE_MULTIPLAYER_URL` to its full secure WebSocket URL before building.

### Private local defaults

The loopback development server can load `~/.config/state-league-baseball/roster.json` outside the repository. The file is optional. Use club codes, positions, and fictional example data like this.

```json
{
  "WA": {
    "players": {
      "SP": {"name": "Casey Ellis", "model": "woman"},
      "RF": {"name": "Morgan Lee", "model": "man"}
    }
  }
}
```

Reload the page after editing the file. Player defaults support `bats` and `throws` (L or R), as well as `contact`, `power`, `speed`, `field` and `arm` (1–99). You can also override a club's `nickname`, `mascot`, and `primary` hex color. Browser edits take precedence. Restore defaults and save to return to the local version. Anyone with access to the running game on this computer can view these defaults. LAN mode, preview, production builds and GitHub Pages skip the private file.

## Scope and artwork

Three.js draws the field, articulated players, uniforms, baseball, crowd and stadium scenery in real time. Each state has a seeded roster and ballpark configuration with its own name, dimensions, colors, seating and regional scenery. Parks share construction pieces. Club marks use original SVG illustrations with related mascot designs, a club palette and state initials. Barlow and Barlow Condensed are bundled through Fontsource. OpenAI Sound generated the effects, crowd ambience, 16 instrumental walk-ups, an additional relief entrance, park and team introductions and play-by-play clips. The game chooses recorded lines for the weather, matchup and live play. Sound levels and fades were adjusted for playback.

This is a stylized 3D game. Steal outcomes, catches, tagging up, hit scoring, substitutions and CPU decisions are simplified. Ties start each extra half with a runner on second. Pitcher decisions favor the pitcher who recorded the most outs. Commentary is event-based and uses a limited set of prerecorded lines. Private matches require a running room server. Saves stay on the device.

[See the visual feature checklist](VISUAL_IDEAS.md).
