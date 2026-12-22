# Redline Dynasty: instructions for Claude

The owner of this project is not a programmer. Make the technical decisions, explain them in plain language, and always say exactly how to run and test what was built.

- `docs/DESIGN.md`: the design.
- `docs/QUESTIONS.md`: design questions and the owner's answers.
- `docs/ASSETS.md`: every audio and art slot the owner is sourcing files for.
- `docs/IDEAS.md`: ranked ideas for improving the game, none approved yet.

The game is built for Playgama. The Playgama Game Requirements outrank the design and the owner's prompts. If anything breaks one, tell the owner the requirement number and propose a fix.

## RULES

### Every session

- At the start of every session, read CLAUDE.md, docs/DESIGN.md and docs/QUESTIONS.md, then give me a short plan (what you will build, in what order, what you will leave for later) before writing code.
- Before building anything, re-read the Playgama requirements through the Playgama connection: the Game Requirements (every page, including the game self-check and the platform-specific page) and the Bridge SDK Required steps. They change. Tell me about any item that is new or different.
- Before any upload, run `npm run bridge`, then the Playgama game self-check item by item against the build, fix what fails, and tell me which numbered items you could not check yourself.
- At the end of every session: update Current status in CLAUDE.md, tell me in plain steps how to see and test what changed, and list anything unfinished or faked.
- If a prompt of mine conflicts with docs/DESIGN.md, say so and ask me rather than guessing. If the design changes, update DESIGN.md in the same session.

### Code

- Plain HTML, CSS and JavaScript ES modules. No framework and no build step. The game must run from a simple local static server and from a zipped folder uploaded to Playgama. Relative paths only. File and folder names use only lowercase Latin letters, digits, `.`, `-` and `_`.
- Keep the simulation separate from the screen. js/sim holds pure functions that take state and return new state, with a seeded random generator and no DOM access. Interface code reads state and sends actions.
- All content (parts, suppliers, buyers, rivals, research, events) lives in data files, and every tunable number lives in js/data/balance.js, so balancing never means hunting through logic.
- All player-facing text lives in one strings file, in English, ready for translation later. The game title is one constant in that file and must always match the title in the Playgama publication request.
- Time and animation use fixed ticks or delta time so the game behaves the same at 60, 144 and 165 Hz.
- Every invented brand, supplier, place, publication and character name must be original. Check each against real car makers and real companies, and change any that match.
- Treat visual quality as a feature. A review team will judge this game on its first few minutes, and unpolished games are turned down. Finishing fewer things properly beats stubbing many, and no button may ever do nothing.
- tests/ holds Node scripts that run the simulation without a browser. Run them before telling me a phase is done.

### Playgama

- Bridge first. Include and configure the Playgama Bridge exactly as its setup page and required steps describe: the config file beside index.html, the Bridge script first, initialisation finished before anything of the game loads, loading progress reported, and game_ready sent only when the first playable frame is on screen. Keep every Bridge call inside one small platform module.
- Bridge copy. Use the self-contained option from the setup page: `playgama-bridge.js` from the npm package ships beside index.html and is the first script in the page. `npm run bridge` refreshes it to the latest stable version. Run it before every upload. Tell me if the build check or a moderator ever asks for the CDN version instead.
- Layout. There is no fixed stage. The game fills the window at every size, aspect ratio and orientation with no bars, including a square window, using the expand approach from the responsive layout guide. Build each screen in two arrangements, wide and tall, chosen by the shape of the window. Size the interface from the short side of the window, keep it inside the safe area the Bridge reports, re-lay out in place on resize and rotation without losing state, and never let the page scroll. Text is at least 14 CSS pixels and touch targets at least 44 pixels at every size. Build every editor as tabs or steps with about eight controls in view at most, and never shrink text to fit. Test every screen against the size matrix below.
- Controls. Desktop is fully playable with mouse and keyboard and mobile fully by touch, chosen from the Bridge's device type and never from screen width. No keyboard hints on mobile, no touch-only controls on desktop, no Escape key, no fullscreen button, no links to outside sites, a close button on every pop-up, and a long press never selects text.
- Saving. All saving goes through the Bridge storage module and nothing else: never localStorage, sessionStorage, IndexedDB or cookies. Keep the save in a few versioned keys with a migration path, read them in one call at startup, and write only at meaningful moments (a launch, a one-off purchase or upgrade, a level-up, a completed goal, a settings change, each year end), before any ad, and when the page is hidden. Routine part orders do not save. A background save runs at most once a minute while time is running and something has changed. Never save on every tick or action. Keep one yearly snapshot inside the save for the rescue option. Keep the save compact (designs stored as their settings, old history summarised) and under 200 KB, measured by a test.
- Sound. Music and sound effects are required, and every sound must be a real audio file supplied by the owner: MP3 for every slot, with OGG optional alongside. Exception approved by the owner in session 8 (0.16.0 for music, 0.17.0 for sound effects and engine loops): Claude may find and use free-licence recordings (CC0 or similar, licence checked and recorded in `assets/LICENCES.md`) for any audio slot, editing and layering them but never generating sound. Write no oscillators or generated tones anywhere, not even as placeholders. Play music and engine loops through decoded Web Audio buffers so loops have no gap. Wire every slot so that a file dropped into the right folder plays without code changes. A slot with no file yet stays silent, and building never waits for audio. The dyno plays a recorded engine loop for that engine family, pitched up and down with the revs. A mute button is in the top bar from the first build. One volume controller combines the player's mute, the platform's audio state, a platform pause, an open ad and a hidden page, and the game is audible only when none of them applies.
- Ads. Interstitials are requested only when the year-end report closes, after a level-up celebration closes, and after a launch review closes. Never during the guided first build or in the middle of designing. The Bridge decides how often, so add no timers of our own. The one rewarded offer (the investor grant on the year-end report) says an ad will play and what the reward is, is hidden where rewarded ads are not supported, and pays out only in the Bridge's `rewarded` state. An interstitial never directly follows a rewarded ad.
- Language. English is the default. Take the language only from the Bridge.
- Loading. Aim for an initial download under about 5 MB and a first playable frame within about 5 seconds. Load music after game_ready. Nothing loads from outside the archive, and there is no outside analytics.
- Content. No real brands or names. No politics, governments or religion: rule changes in the game come from an invented motoring standards board. No gambling. No emoji used as icons, and no screen that looks like a default template.
- Art. Cars, logos, the engine drawing and charts are drawn in code, because the player designs them. Everything else (interface frames and buttons, icons, backgrounds, characters, factory scenery) sits behind named art slots: draw a first version in code so building is never blocked, and load a file instead whenever one exists in assets/. SVG preferred, WebP or PNG accepted. No words inside art files. Keep docs/ASSETS.md in step with the slots the code actually uses.
- Testing. Expose debug hooks on one global object so a headless browser can jump to any screen, set brand level and cash, and take screenshots at each size in the matrix. Report numbers, not impressions: initial download size, time to first playable frame and frame time.

### Upload gate

Before any build goes to moderation or is published, all three must be true:

1. Every sound required so far exists (every audio slot in docs/ASSETS.md whose phase is in the build).
2. The art slots marked "required before submission" in docs/ASSETS.md are no longer first code-drawn versions: the owner has replaced or refined them.
3. The game self-check has been run against that build.

Only the owner can waive the gate. Never publish, submit, declare a feature in the publication request, or start qualification traffic without asking the owner first.

Uploading a draft archive purely so the owner can test it in the QA tool is allowed. Before the first such upload, tell the owner what it triggers: the archive is added to the game's form, Playgama unpacks it and runs its automatic build check, and the files become reachable at a public archive address for QA. It does not publish the game or send it to moderation.

### Playgama game entry

- Title: Redline Dynasty (Brand New Motors until 0.17.2). Engine: plain JavaScript. Status: draft. Archives are uploaded for the QA tool only (see Playgama uploads); nothing is published or submitted, and no features are declared.
- Form (filled in session 8, when the owner asked to publish for qualification): category Management, English, desktop, Android and iOS, both orientations, description, how to play and the developer's note. The three covers are Claude's first versions from `tools/covers.html`. No screenshots or trailer yet.
- Application id: `cmxpdxsdl0vzpop0hkqosh8cj`

### Size matrix

Copied from the Playgama responsive layout guide. Sizes are CSS pixels.

| Case | Sizes |
| --- | --- |
| Phone, portrait | 360×640, 390×844, 430×932 |
| Phone, landscape | 844×390, 915×412 |
| Tablet | 768×1024, 1024×768 |
| Square | 640×640 |
| Desktop iframe | 800×450, 1280×720 |
| Desktop full screen | 1366×768, 1920×1080, 2560×1440 |
| Extremes | 9:21 and 21:9 |

The guide gives no pixel sizes for the extremes. Use 360×840 and 840×360 (approved by the owner). Also resize and rotate in the middle of an editor and on a pop-up.

### Technical decisions already made

All approved by the owner in session 3.

- The Bridge's device type can also be `tablet` or `tv`. Tablets get touch controls. A TV is treated as desktop.
- Long lists (suppliers, models, research) scroll inside their own panel. The page itself never scrolls. Playgama item 1.6.3 allows this.
- Art that shows the player's brand colours must be SVG, using marker colours that the code swaps for the real ones (see docs/ASSETS.md).
- Supplied asset files are found through a manifest written by a tool script, never by requesting a file and seeing whether it fails.
- There are seven engine loops, with electric as its own.
- MP3 files carry a few milliseconds of silence added by the format. When looping an MP3 buffer, trim leading and trailing silence with loop points. Prefer the OGG copy where the browser can play it.

## Project layout

- `index.html`: the single page the game runs in. `playgama-bridge.js` sits beside it, and `playgama-bridge-config.json` will too.
- `css/`: styles.
- `js/sim/`: the simulation. Pure functions, seeded random, no DOM.
- `js/ui/`: screens and input. Reads state, sends actions.
- `js/data/`: content files, `balance.js` for every tunable number, `strings.js` for all player-facing text.
- `assets/audio/`, `assets/art/`, `assets/fonts/`: files supplied against docs/ASSETS.md, each with its licence noted.
- `tests/`: Node test scripts, named `*.test.mjs`. Run with `npm test`.
- `js/core/`: store, clock, saving, audio, asset lookup, formatting. `js/platform/`: the only file that talks to the Bridge.
- `tools/`: local server (`npm start`), Bridge refresh (`npm run bridge`), asset manifest (`npm run assets`), archive builder (`npm run pack`), the installable desktop app for giving to people (`npm run desktop`, files in `tools/desktop/`), the single-file copy (`npm run standalone`), `screenshots.mjs`, `browser-check.mjs`, `logo-sheet.html`, `covers.html` and `covers.mjs` (the Playgama covers). None of it is part of the game.
- `docs/`: design, questions, assets list.

## How the owner sees a build

The game runs in a cloud session the owner's browser cannot reach. After every build session:

1. Push to GitHub.
2. Upload a draft archive to the Playgama game entry and give the owner the QA tool link from `get_archive_qa_tool_link` (ask for a fresh link every time, never build one).
3. Send the owner screenshots at the sizes in the matrix.

The README has the owner's steps, including the fallback of running the game on their own computer.

## Current status

Last updated: end of session 8 (0.18.0). Session 6 built the Test Track and reviews (Prompt 6 of the owner's working document). Session 7 built the overdraft, rescue deals and investor grant from the design document. In session 8 the owner asked for every remaining phase to be built in one go, with play-testing at the end: suppliers, research, marketing, staff, regions and rivals, materials, events and the bank loan, Level 4, Level 5 and the Legend ending, then whole-game bots and pacing. The whole game can now be played from the garage to the Legend ending. After play-testing screenshots, the owner asked for a significant visual overhaul ("more polished and premium, less AI"), done as 0.7.0. After playing it, the owner reported that the game was not intuitive, had no home screen, ran its weeks too fast and gave no reason to play, and asked for fun and retention to be designed in; that, and a second graphics pass, became 0.8.0.

### Phases

| Phase | State |
| --- | --- |
| Project setup, Playgama rules, design revisions 1 to 5 | Built |
| Foundation (platform, layout, saving, audio, kit, settings, debug tools) | Built |
| Brand Studio and `renderLogo` | Built |
| Car Designer, `renderCar`, parts catalogue, car stats model | Built |
| Level 1 loop (buyers, pricing, hand-building, sales, money, flyers, year-end report, guide) | Built. The guided first build is basic. |
| Engine Workshop | Built. The Engines research branch raises the tech level; hybrid and electric units fit cars once researched. |
| Factory (Level 2) | Built, with the gaps listed below. |
| Test Track, prototypes, hidden faults, launch reveal, reviews, press cuttings | Built, with the gaps listed below. |
| Overdraft and rescue deals, investors, brand value, rewarded investor grant | Built, with the gaps listed below. |
| Suppliers with contracts and delivery, research, Ad Maker and channels, staff and star hires | Built in session 8 |
| Regions and dealerships, rivals and Brand Rankings, materials market, in-house bodies and chassis, events, bank loan | Built in session 8 |
| Level 4 (motorsport, auto show, awards night, standards board, recalls), Level 5 (Legend ending, museum, concept cars, endless challenges) | Built in session 8 |
| Whole-game bot (`tests/bot-late.js`) and pacing | Built. The game is shorter than the design's targets: see "Session 8: gaps and caveats" and question S13. |
| Visual overhaul (dark showroom look, Archivo fonts, shaded cars, lit scenes) | Built in session 8. See "Session 8: the visual overhaul". |
| Home screen, intro, next-step advisor, Road to Legend, monthly targets, slower weeks | Built in session 8. See "Session 8: onboarding and retention". |
| Special orders, company buildings, money retune | Built in session 8 (0.10.0). See "Session 8: special orders and the money fix". |
| Watchable races, awards night and Legend ceremony on a stage, sold cars driving out | Built in session 8 (0.11.0). See "Session 8: moments worth watching". |
| Trophy cabinet | Built in session 8 (0.12.0). See "Session 8: the trophy cabinet". |
| Showroom from Level 1 | Built in session 8 (0.13.0). See "Session 8: the showroom". |
| Level 2 tour: guided first factory run and first prototype | Built in session 8 (0.14.0). See "Session 8: the Level 2 tour". |
| More faces, music system, staged moments and garage life | Built in session 8 (0.15.0). See "Session 8: faces, music and big moments". |
| Music: twelve public-domain tracks in the music slots | Done in session 8 (0.16.0). See "Session 8: the music (0.16.0)". |
| Sound effects and engine loops: every audio slot filled | Done in session 8 (0.17.0). See "Session 8: sound effects (0.17.0)". |

### Test Track: how it is built

- Rules: `js/sim/track.js` (pure). Content: `js/data/faults.js` (5 tests, 20 faults). Numbers: `track` in `js/data/balance.js`. Screen: `js/ui/track.js`. Reveal and review dialogs: `js/ui/moments.js`.
- State: `prototype` (one at a time: design, name, price, faults each hidden, found or fixed, tests done, tests booked, weeks left) and `pendingReview` (the model whose launch the player has not seen yet; it survives a reload). Every model has `review` (null for cars launched at Level 1) and `hiddenFaults`. Save version 7, with a migration from 6.
- From Level 2 the price screen offers "Build a prototype" in place of "Put on sale". The reducer still accepts `launchModel` at any level, because tests and the debug tools use it; the interface never sends it from Level 2.
- A review is written at launch by `writeReview`, and `reviewBreakdown` shows how the score adds up. `buzzFactor` in the weekly step turns the score into extra or fewer orders for 12 weeks.
- Debug hooks: `BNM.trackReady('new' | 'running' | 'found' | 'fixed')`, `BNM.trackTab(id)`, `BNM.track()`.
- The hub now has nine doors (Track is new). They sit in three rows of three, or five and four where the window is wide, or on a phone held sideways.

### Test Track: gaps and caveats

- The review goal is easy for anyone who tests properly: the bot's second car scores 9.3 in every run. A plain car scores about 4.5 and a car with the better Level 2 parts about 7, so the goal still needs a deliberate design, but the top of the scale is reached early. Retune `track.review` in the balance file when research and Level 3 parts arrive.
- Every model on sale at Level 2 counts toward the two-model limit, so a player with two cars on sale must take one off before launching a third. The launch button says so.
- The prototype's drive on the track is a simple animation (the road moves, the car bobs, shakes, brakes or meets the barrier). It was checked to start and stop with the game clock, not measured for frame time.
- The interstitial after a review is requested through the same `adBreak` call as the others. Those were seen working in the QA tool (0.17.0); the one after a review has not been.
- The `dummy` portrait rides the crash test row (0.15.0). (Overclaiming ads, recalls and `bestEcoReview` were added in session 8.)
- The older browser check "the top bar and the garage sign show the saved logo" depended on a random logo and failed about one run in several. It now looks for the brand name anywhere on the sign.

### Session 8: how the new phases are built

- Suppliers and contracts: built. `js/data/suppliers.js` (12), `js/sim/suppliers.js`, `js/ui/suppliers.js` (the Parts screen). Save version 9. Exclusive, carbon (Level 3) and performance (Level 4) parts added to `js/data/parts.js`. Deliveries can be a week late; auto-reorder now keeps two weeks of parts. Bots call `botTick`, which takes a rescue if one is due.
- Research: built. `js/data/research.js`, `js/sim/research.js`, `js/ui/research.js`. Save version 10. Car stats now take a stats context (`statsCtx(state)`: level plus research bonus) wherever a level was passed; a plain level still works and means no research. Hybrid and electric units fit cars once researched (electric cars get the fixed `gb_single` gearbox and a range figure).
- Marketing: built. `js/sim/marketing.js`, Ad Maker in `createMarketing` (`js/ui/loop-screens.js`). Save version 11. Overclaims feed `writeReview` through `brokenClaims`. `staffBoost` adds the Marketing team's boost.
- Staff: built. `js/sim/staff.js`, `js/data/stars.js`, Team tab of the Research screen. Save version 12. Staff effects reach cars through `statsCtx` (Design team, star perks for Style, Comfort, Handling, Factory faults), research speed, ads, track test length (`testWeeks`) and reviews (`press`).
- Regions, dealerships, rivals and rankings: built. `js/data/regions.js`, `js/data/rivals.js`, `js/sim/regions.js`, `js/sim/rivals.js`, Market screen tabs (`createMarket`). Save version 13. Orders carry their region as `group@region` (Portside orders stay plain group ids). `verdicts(state, ratings, price, region)` works per region; without a region it adds up every region the brand sells in. Rival competition starts at Level 3 (`B.rivals.share` softens it; real brands lose about half their orders at the old price and recover most by trimming about 6%).
- Materials market and in-house bodies and chassis: built. `js/data/materials.js` (in-house parts are generated into `PARTS` with `inhouse: true`, `supplier: null`), `js/sim/materials.js`, Parts screen cards. Save version 14. `slotCosts(design, ctx, suppliers, materials)`; in-house material use is logged as `mat:<material>` in the weekly supplier spend and drawn from stock. Test hook `BNM.setResearch(branch, tier)`.
- Events and the bank loan: built. `js/data/events.js`, `js/sim/events.js` (also the loan), event dialog `openEvent` in `js/ui/moments.js`, loan card on the Money screen. Save version 15. Bots and `BNM.skipWeeks` take an open event's last (cautious) option. Test hook `BNM.openEvent(id)`.
- Level 4: built. `js/sim/level4.js` (motorsport, auto show, awards night, standards board rules, recalls), cards on the Marketing screen and the Market screen. Save version 16. Recalls reuse the event dialog (`events.open = { id: 'recall', model }`). `stats.bestEcoReview` is set at launch for hybrid and electric cars.
- Level 5: built. `js/sim/legend.js` (the story from real history, endless challenges), `openLegend` and `openMuseum` in `js/ui/moments.js`, museum button on the Brand Card, challenge on the hub. Save version 17. Test hooks `BNM.setFlag`, `BNM.meetGoals()` (Level 4 only), `BNM.showLegend()`, `BNM.showMuseum()`.
- Whole-game bot: `tests/bot-late.js` plays from Level 3 to the Legend ending (`node tests/bot-late.js 1,2,3` for any seeds); `npm test` plays seed 2 all the way through and checks there is no rescue, the save stays valid and small, and the challenges begin.
- Late tuning: brand value counts operating profit (spending on research, equipment, tooling and ads no longer lowers it); rival brand values move 18% a year towards a ceiling set by the player's level (`rivals.valueCeiling`); the Highlands goal is 2,000 cars; rival race teams start at pace 86, gain 1.1 a year and stop at 104, and the player's team gains 3 pace for each finished season, up to four (`level4.seasons`, no save version change: old saves read it as 0); each week new orders are taken from every region in turn, so a full waiting list no longer shuts one region out (before, Sunreach sold nothing).

### Session 8: the visual overhaul

- Direction (now in DESIGN.md, Look and feel): a dark showroom. Graphite surfaces with hairline edges and soft shadows replaced the thick dark outlines and hard offset shadows; warm white text; the brand colour is the one accent (glossy primary buttons via `--brand-fill`, the active tab's underline, gauges). Tokens are at the top of `css/game.css` (`--edge`, `--edge-hi`, `--sheen`, `--shadow-1`, `--shadow-2`, `--well`, `--radius-sm`, `--font-ui`).
- Type: `assets/fonts/display.woff2` (Archivo Expanded ExtraBold, 14.5 KB) for screen, panel and dialog titles and signs only; `assets/fonts/body.woff2` (Archivo, variable 400 to 700, 35 KB) for everything else, numbers and controls included. Both SIL OFL, recorded in `assets/LICENCES.md` and `docs/ASSETS.md`; the owner can replace them. The loader in `js/main.js` declares each face for every weight, so the browser never fakes bold.
- Cars (`js/ui/car.js`): same geometry, new drawing. Paint is a studio gradient with a shoulder highlight and a horizon line; ends and sill are shaded; arches cast a soft shadow; tinted glass with glints and satin-black pillars clipped to the glass; wheels with lit metal, brake discs and calipers (red on sporty designs); gradient lamps and grilles; door seams with a lit edge; chrome handles; a soft ground shadow and contact shadows. The default `stroke()` is now a soft thin edge; with a colour it still draws a bar at full width.
- Scenes: the garage (`js/ui/scene-garage.js`) is a workshop at night with lamp pools, polished floor, steel roller door, a backlit brand sign and a lift in a muted brand colour. The factory floor and workers (`js/ui/scene-factory.js`, CSS) and the dusk proving ground (CSS) were repainted. The engine drawing (`js/ui/engine-art.js`) is shaded metal.
- The layout audit (`tools/screenshots.mjs`) gained a check for text wider than its own box (it found long stat figures running out of their tiles, now wrapped) and a `SIZES=` filter for quick looks.
- `tools/pack-artifact.mjs` builds a copy for a claude.ai artifact preview in `dist/artifact/`: no Playgama Bridge (saving in memory only, ads off, the device counts as desktop), and `#debug` opens the test tools there.

### Session 8: onboarding and retention

- The owner's play-test: not intuitive, no real home screen, weeks too fast on the hub, no intro to the mechanics or purpose, no objective; then: design the game for fun and retention. DESIGN.md's "FIRST TWO MINUTES" (which said "no start screen") was rewritten to match, and a "FUN AND RETENTION" section added.
- Home screen (`js/ui/home.js`): shown at every start, holding time (`setPauseReason('home')`); Start your brand, or Continue and New game (asks first), How to play, Settings. Things left waiting at the last close (a report, a review, a rescue, an event) show after Continue (`showPending`).
- Intro (`js/ui/intro.js`): five pages, on a new brand from the home screen or Settings' New game, and from How to play. The test tools' `BNM.newGame(seed)` skips it; `BNM.skipHome()`, `BNM.showHome()`, `BNM.showIntro()` are new hooks.
- Time: `msPerWeek` 8000 (was 5000); a new game starts paused; the first car put on sale (`launchModel` with no models yet) starts the clock; a loaded game opens paused.
- Advisor (`js/sim/advice.js`, pure; shown by `js/ui/guide.js` on the hub once the guide is done): rescue, overdraft, first design, first price, nothing on sale, press play, then the first unmet level goal with the screen to open. Text in `STRINGS.advice`.
- Monthly targets (`js/sim/targets.js`, `targets` in balance): save version 18. Cash bonuses only (an earlier version also gave Reputation and made the factory bot reach Level 3 at week 226 instead of about 400, so it was removed). Shown on the Goals tab under the Road to Legend; met targets appear in the news.
- Sales pop their week's takings from the cash readout (`topbar.popCash`).
- Fix found on the way: an event whose choices all cost money could not be answered in debt. The cheapest choice is now always allowed (`optionOk(state, option, ev)`), with a test.
- Graphics pass 2: hub doors show pictures (`js/ui/door-art.js`); the garage gained a ceiling beam and columns, night windows with the city outside, a pegboard tool wall, a tool chest in the brand colour, an oil drum and extinguisher, a framed badge poster, floor markings, stains, a drain, a vignette and drifting dust (new slots in `docs/ASSETS.md`); the Designer stands the car on a turntable under softboxes (`renderCar(..., { podium: true })`); cars show seats and a steering wheel through the glass, a door crease and a side marker.

### Session 8: badge creator and third graphics pass (0.9.0)

- Badge creator (owner: "allow more options"): `js/data/logo-parts.js` gained 8 shapes, 14 emblems, 10 accents, `LOGO_PATTERNS`, `LOGO_FINISHES`, `OUTLINE_WIDTHS`, `TEXT_FONTS`, colours `b1deep`, `b2deep`, `gold`, `silver`, and limits of 8 layers, 2 emblems, 2 texts and 4 accents. Layer fields `o`, `oc` (outline), `p`, `pc` (pattern), `f` (lettering) and `logo.finish` are optional, so every older logo stays valid; no save version change. `renderLogo` draws them in full colour (the chrome car badge and one-colour mode ignore them); the finish overlay ignores the pointer so layers can still be dragged. `checkBrand` keeps the finish and filters every text line. The editor (`logoTab` in `js/ui/studio.js`) has Look and Place tabs.
- Backgrounds: `js/ui/backdrops.js` draws the Test Track landscape and the factory hall (code versions of `track_backdrop` and `factory_wall`); screens have backdrops behind their panels (blueprint grid on the Designer and Engine Workshop, a dotted grid on Research, a skyline on Market, Marketing and Money, light streaks everywhere).
- Cars: a lit roofline edge, tyre sidewall detail, drilled discs on sporty wheels, projector headlights (square and swept), a fuel or charging flap, and chrome window surrounds with the chrome grille.

### Session 8: help on every screen (0.9.1)

- The owner asked for better instructions so children know what to do in every panel. `STRINGS.help` has one entry per screen (garage, Brand Studio, Designer, price screen, Parts, Engine Workshop, factory, Test Track, Money, Marketing, Market, Research): `what`, three or four `steps`, `tabs` and a `tip`; a test keeps every line short. `js/ui/help.js` shows it; the top bar's ? button (`tb-help`, new `help` icon) opens it for the current screen.
- First visits: `helpOnFirstVisit` in `js/main.js` opens a screen's help once, after the guide is done, unless Settings' switch is off. `settings.autoHelp` and `settings.helpSeen` live in the settings save (no version change; older settings turn help on). Automated browsers (`navigator.webdriver`) skip it unless `window.BNM_AUTO_HELP` is set, which the browser check does to test it. `BNM.openHelp(id)` is a test hook.

### Session 8: character portraits (0.9.2)

- The owner asked for portraits of the mechanic and the reviewer. `js/ui/portraits.js` draws first versions of the `mechanic` and `reviewer` slots in three moods (neutral, happy, worried) as SVG in a round frame: the mechanic in a cap and overalls in the brand's colours with the badge on the cap and a red rag; the road tester with grey hair, round glasses, a driving jacket, scarf and notebook. A supplied `assets/art/characters/<who>_<mood>.svg` (recoloured) or `.webp`/`.png` replaces the drawing.
- Where they appear: the guide bar and advisor (worried for overdraft and rescue advice, happy when a level is close or at the guide's sell step), every screen's help (`openHelp(screen, { face })`), the first-sale celebration (happy), the overdraft warning (worried) and the magazine review (by score band). On a narrow review, the tester and the score share the top row and the headline goes below (a container query on `.review-page`).
- New test hook `BNM.showFirstSale()` and audit view `first-sale`; a new test draws every character in every mood.
- Checks: `npm test` 92 of 92; browser check 171 of 171; layout audit of all 93 views (90 player-facing, plus the kit, test tools and logo sheet) at 15 sizes in both text sizes, 2,790 screenshots, 0 problems on player screens. The logo sheet, a test-tools page players never see, flags badge lettering under 14px on phones at normal text size, as it always would; earlier audits left it out.
- Ideas for what to improve next, ranked, are in `docs/IDEAS.md` (owner asked; nothing there is approved).

### Session 8: special orders and the money fix (0.10.0)

- The owner chose ideas B1 and B2 from `docs/IDEAS.md`. Both are now in DESIGN.md (Special orders, Company buildings) with every number.
- Special orders: `js/data/orders.js` (16 described customers, two per buyer group, never named), `js/sim/orders.js` (offers, briefs, `orderFit`, `orderPlan`, accept and decline, `ordersWeek`), deliveries inside `runWeek` (an order takes the cars left once the usual buyers are served, so it never keeps them waiting), `orders` in balance. Random choices use a generator derived from the seed and the week, so orders never shift the rest of the game's random numbers. Screens: `js/ui/orders.js` (the Market screen's new Orders tab, which leads from Level 2; the "Which car?" dialog with the best fit picked already; the hub's Goals-tab card). The advisor's `order_ready` step points at an order a car on sale can take and finish.
- Company buildings: `js/data/buildings.js`, `js/sim/buildings.js` (`buildingInfo`, `buyBuilding`, `buildingBonus`, `buildingsUpkeep`, `buildingsWeek` for the headquarters' Reputation), `buildings` in balance. Effects reach cars through `statsCtx` (ratings and fault cut, buildings in its cache key), buyers through `verdicts` (the showroom), `modelsMax` (the headquarters) and Reputation. Running costs are `week.buildings` in the books (`weekCosts(w)` in `js/sim/week.js` adds up a week), counted in brand value; the price is not. Screens: `js/ui/buildings.js` (the Money screen's new Buildings tab, with a confirmation before each purchase) and `js/ui/building-art.js` (code-drawn pictures of the 24 `building_<id>_<level>` slots, in the brand colours, with the badge on the showroom and headquarters).
- Money retune: the second and third lines' lease is now 5,000 and 10,000 a week (`factory.leasePerLine` is a list, `lineWeeklyCost(line, index)`); Level 5 buildings' top levels cost 3.5 to 5 million.
- Save version 19 (orders, buildings) with a migration from 18. New actions `acceptOrder`, `declineOrder`, `buyBuilding`, test action `debugOrderOffer`. Test hooks `BNM.ordersReady('offer' | 'active')`, `BNM.buildingsReady()`, `BNM.moneyTab(id)`. Audit views `market-orders`, `market-order-active`, `order-pick`, `hub-order`, `money-buildings`, `building-confirm`.
- Bots: `botOrders` (takes an order a car can finish with spare cars and earns on) and `botBuildings` (cheapest next level, with a cushion, while profit covers running costs three times over) in `tests/bot.js`; both bots raise a line's target for an order once the line is running.
- Measured with the bots (before, then after): Level 2 at week 52 (unchanged; orders start at Level 2); Level 3 at weeks 295 to 440, average 356, then 294 to 408, average 354; Level 4 at 608 to 714, then 565 to 676; Level 5 at 720 to 1,008 (average 800), then 672 to 864 (average 776). Cash at the Legend: 7 to 35 million, then 1.1 to 16 million (median about 7 million). Bots deliver most orders they take (about 50 delivered, 8 missed across six whole games).
- Checks: `npm test` 101 of 101 (9 new: orders, buildings, pictures, save version 19; the whole-game test also checks the bot delivered an order and built four buildings); browser check 183 of 183 (12 new, clicking through orders and buildings); layout audit of all 96 player-facing views at 15 sizes in both text sizes, 2,880 screenshots, 0 problems.
- Fixed on the way: the bank loan box on the Money screen had 12rem of empty height (a flex basis in a column), which squeezed the tabs; on wide screens the Money screen now puts the cash cards and loan on the left and the tabs on the right. The Market screen's five tabs drop their icons and wrap to a second row on narrow screens.

### Session 8: moments worth watching (0.11.0)

- The owner chose idea B3 from `docs/IDEAS.md`. DESIGN.md (Level 4, Level 5, Fun and retention) describes it.
- Races: `motorsportWeek` now keeps each race's whole finishing order and the car that raced (`season.races[i].order`, `.model`; no save version change, older races simply cannot be replayed). `js/ui/race-motion.js` (pure) works out every car's position over time so they finish in exactly that order; `js/ui/race.js` draws it: start lights, parallax scenery (the `race_backdrop` slot, code-drawn until supplied), the player's car and the rivals' race cars (`RIVAL_RACE_CARS` in `js/data/rivals.js`), lap counter and position, finish, results. Measured frame time in headless Chromium: 16.7 ms average (a steady 60 frames a second).
- A finished race offers itself in a toast with a Watch button (`toast(text, kind, action)` in the kit); the motorsport card lists the season's races to watch again.
- Awards night: `awardsNight` records `level4.night` = { year, results for all four categories (a rival from `AWARD_RIVALS` when the player did not win), seen }; new action `closeAwards`. `openAwards` in `js/ui/ceremony.js` runs the ceremony before the year-end report (`showReport` in `js/main.js` shows it first), and a night left unseen shows after Continue.
- The stage (`stageArt`, the new `ceremony_stage` slot), `trophyArt` and `confetti` are shared with the Legend ceremony (`openLegend`), which now plays on the stage with the host. The host is a new code-drawn portrait (`host` slot).
- The garage: when cars sell while the hub is open, the best seller of the week drives off the lift and out of the scene (`hub.driveOut`, Web Animations, skipped with reduced motion).
- Dialogs with moving pictures use a solid backdrop (`dialog({ solid: true })`): the blurred backdrop has to be redrawn every frame behind animation, which halved the frame rate in tests.
- Checks: `npm test` 105 of 105 (4 new: race records, the replay's finishing order and breakdowns, awards night, the host and stage drawings); browser check 196 of 196 (13 new: the Watch toast, the race, its frame time, results, replays from the Marketing screen, awards night before the report, the drive-out, the Legend stage); layout audit of the new and affected views (races, awards, Legend, museum, report, Marketing at Level 4, hub) at 15 sizes in both text sizes, 330 screenshots, 0 problems. The full audit was last run on 0.10.0.
- The layout audit skips what is inside `[data-clipped]` frames (the race track, the stage) and `[data-moving]` elements (the car driving out); the frames themselves are still checked. New audit views `race-start`, `race-finish`, `marketing-races`, `awards-reveal`, `awards-results`. Test hooks `BNM.raceReady(n)`, `BNM.watchRace(i)`, `BNM.awardsReady(wins, withReport)`, `BNM.showAwards()`, `BNM.driveOut()`.

### Session 8: the trophy cabinet (0.12.0)

- The owner chose idea B4. DESIGN.md has a Trophy cabinet section with every trophy.
- `js/data/trophies.js` (24 trophies, four shelves, a metal each), `js/sim/trophies.js` (`trophyConditions`, `checkTrophies`; numbers in `trophies` in balance). Trophies pay nothing. Save version 20 (`trophies.earned`: the week each was won) with a migration from 19; an older save gets what it deserves at the next check. Checked at the very end of each week (after the year end, so a title or award counts that week) and straight after a launch, a purchase, taking an order or becoming a Legend.
- Screens: `js/ui/trophies.js` (the cabinet dialog), a trophy button on the garage shelves with the count (`hub.js`; the bottom left corner where the scene has no shelves), cups drawn on the shelves in place of the boxes (`shelfCups` in `js/ui/scene-garage.js`, up to `trophies.shelfShown`), a new `trophy` icon, `trophyArt(metal)` in `js/ui/ceremony.js` (gold, silver, bronze), a message with a See button when trophies are won (one message for several).
- Test hooks `BNM.trophiesReady()`, `BNM.openTrophies()`. Audit views `trophies`, `hub-trophies`.
- Checks: `npm test` 108 of 108 (3 new: the trophy list, winning and keeping trophies, trophies through a whole game and an older save); browser check 201 of 201 (5 new: the trophy message, the shelf button and its count, the cabinet, how to win, closing); full layout audit of all 103 player-facing views at 15 sizes in both text sizes, 3,090 screenshots, 0 problems.
- Also fixed: the monthly-target streak line read "1 months in a row".
- Also fixed: when the hub came back in the same moment as the advisor bar appeared, the garage picture was measured before the bar took its space, drawn too tall and squashed (the shelves could drop out). The hub now measures again on the next frame (`redraw`).

### Session 8: the showroom (0.13.0)

- The owner chose idea B5. DESIGN.md has a Showroom section.
- `js/ui/showroom.js`: `openShowroom(state, { modelId, onDesign })` and `showroomArt` (the new `showroom_hall` slot, code-drawn). Every launched model on a turntable (`renderCar(..., { podium: true })`), facts from the model and its current ratings, arrows, a swipe, and a strip of every car (a wrapping grid: on wide screens it scrolls on its own, on tall screens it grows and the dialog scrolls). Nothing new in the save.
- Ways in: the car on the garage lift is now a button (`hub-lift-car`, opens that car), and a button at the top of the hub's Cars tab (`cars-showroom`). Test hooks `BNM.openShowroom(id)`, `BNM.showroomReady()`. Audit views `showroom`, `showroom-empty`.
- Checks: `npm test` 109 of 109 (1 new: the hall drawing and the showroom's words); browser check 207 of 207 (6 new: the empty showroom and its Design button, the Cars tab button, arrows, the strip, the lift car). Layout audit of the showroom views and every hub and home view at 15 sizes in both text sizes, 0 problems after the fix below.
- Fixed on the way: in large text on a short phone held sideways, the home screen's panel ran off the top and bottom (badge and Settings cut off). The audit had missed it because the `home-continue` view left a pop-up over it. On windows 460px tall or less the wide home panel drops the tagline and uses a smaller title, and the panel can scroll as a last resort; the audit view now closes the pop-up.

### Session 8: the Level 2 tour (0.14.0)

- The owner chose idea C1. DESIGN.md has a Level 2 Tour section.
- `js/sim/tour.js` (pure): `TOUR_STEPS` (wait, line, model, run, neck, proto, test, launch, done), `nextTour` (runs after every action, right after the Level 1 guide's step, so each step ends by itself when its condition holds), `tourNext` (the slowest-station step, ended by looking: the factory screen sends it when a station's dialog opens), `tourForSave`. New actions `skipTour`, `tourNext`, test action `debugSetTour`; `debugSetLevel` to Level 2 or above ends the tour, so the older test hooks and audit views are unchanged. Save version 21 (`tour`) with a migration from 20.
- The bar: `tourEntry(state, screen)` in `js/ui/guide.js` says what to show on each screen at each step (line, button, glow, the mechanic's mood, "Factory tour · 2 of 4"). The glow is now kept on its target by a MutationObserver (panels rebuild as numbers change and tabs switch), without restarting the pulse; the Level 1 guide uses it too. On a narrow hub the tour leads the Goals tab (`next-card is-tour` in `js/ui/hub.js`, with its own close button) instead of the bar. Money trouble comes first. The Factory and Test Track help pages wait while the tour runs (`helpOnFirstVisit` in `js/main.js` marks them seen).
- Text in `STRINGS.tour`. No new art or sound slots: it uses the mechanic's portrait.
- Test hooks `BNM.tourReady(step)` ('line', 'model', 'run', 'neck', 'proto', 'test', 'testing', 'fix', 'launch') and `BNM.firstCar()`. Audit views `tour-hub`, `tour-factory`, `tour-model`, `tour-neck`, `tour-design`, `tour-price`, `tour-track`, `tour-fix`, `tour-testing`.
- Checks: `npm test` 112 of 112 (3 new: the tour step by step from a bot's Level 2 brand, every step's line on every screen, save version 21); browser check 223 of 223 (16 new, clicking through the whole tour like a player, from the Factory door to the launch, plus the help staying shut and the close button); layout audit of the tour views at 15 sizes in both text sizes, 270 screenshots, 0 problems (after moving the tour into the Goals tab on narrow hubs, where it first squeezed the garage).

### Session 8: faces, music and big moments (0.15.0)

- The owner asked for more faces (idea C2), a graphics overhaul "for more immersion and excitement and satisfaction", and "various background music tracks". The music request conflicts with the rule that every sound is a file the owner supplies (and Playgama item 3.3.2 rejects music made in code), so this build adds the music system and its slots, not music. The owner was asked whether Claude may look for free-licence music instead.
- Faces: `js/ui/portraits.js` gained one shared drawer (`PEOPLE`, with hair, headwear, clothes and extras to choose from) and 21 new characters: the banker, investor, inspector, shopkeeper, the eight star hires (`star_<id>`), the eight buyer groups (`buyer_<id>`), and `drawDummy` (worried is dizzy). Where they appear: the overdraft warning and rescue deals (the bank manager speaks; each deal has a face), the loan card, the investors' shares and the year-end grant, the Market screen's rules card, every random event (`EVENT_FACES` in `js/ui/moments.js`), the crash test row, the star cards, the price screen and Market buyers tab, the Level 1 Parts screen. `say(face, who, text)` in `js/ui/moments.js` is the speaking layout. The help dialog labels Sam.
- Sam: the mechanic is named Sam (`STRINGS.cast`). `js/ui/garage-life.js`: `mechanicFigure` (the new `mechanic_figure` slot, code-drawn, arm animated while a car is being built), `quipFor(state, n)` (`STRINGS.quips`: ten general lines and seven about the brand's situation; thresholds in `quips` in balance), `weatherFor(month)`. The hub places Sam left of the lift (`hub-mech`), with a speech bubble on each tap (`hub-bubble`). The garage windows show snow, rain or clear skies by month (`weatherArt` in `js/ui/scene-garage.js`; the scene redraws when the season changes).
- Music: `js/core/music.js` (pure): `musicPlan({ screen, level, moment })` gives tiers of tracks, best first; `pickTracks` takes the first tier with files; `musicMoment(name, on)` lets the race, awards night and the Legend ceremony claim the music while open. `js/core/audio.js` gained `setPlaylist`: tracks of a tier take turns (no loop, the next starts when one ends), a lone track loops, `music_legend` plays once. `js/main.js` calls `updateMusic` on every screen change, level change, home screen change and moment. Twelve music slots (`music_home`, `music_garage`, `music_garage_2`, `music_studio`, `music_track`, `music_factory`, `music_factory_2`, `music_global`, `music_global_2`, `music_race`, `music_awards`, `music_legend`), all listed in `docs/ASSETS.md`.
- Big moments: `openLevelUp(level, onClose, state)` is a staged celebration (spinning rays, gold medal, Sam, unlock cards popping in, confetti); `openReveal` is a press event (spotlights, a stand, a crowd with cameras flashing; the cover flies off with a flash, a light sweep and confetti); the review's score counts up as the stamp lands (`countUp`); the top bar's cash rolls to its new value with a glow (`rollCash` in `js/ui/topbar.js`); coins fly from the lift car to the cash when cars sell on the hub (`coinBurst` in `js/ui/kit.js`). All of it respects reduced motion. `h()` in `js/ui/dom.js` now accepts a style string.
- Test hooks `BNM.showLevelUp(level)`. Audit views `level-up`, `level-up-4`, `hub-sam`, `reveal-off`.
- Checks: see the 0.15.0 upload entry under Playgama uploads.

### Session 8: the music (0.16.0)

- The owner approved using free-licence music Claude finds (CLAUDE.md's Sound rule now says so). All twelve music slots hold public-domain (CC0) tracks from FreePD, by Kevin MacLeod, Alexander Nakarada, Bryan Teoh, Rafael Krux and Brian Boyko; `assets/LICENCES.md` lists each track, its composer and how it was changed. They came from the FreePD folder of the public `SoundSafari/CC0-1.0-Music` collection on GitHub (fetched from raw.githubusercontent.com); tracks whose tags pointed elsewhere (a "Royalty Free" album, which is the composer's attribution-required catalogue, or a composer's own shop) were left out, as were the collection's Pixabay and Chosic folders, whose licences are not CC0.
- Claude cannot listen to audio. Tracks were chosen by title, the composer's known style and measurements (length, tempo, loudness, brightness, how much they vary), so the owner should listen and swap any that do not fit: dropping a file with the same name replaces it.
- Processing: trimmed to at most 2.5 minutes with a 3-second fade (shorter tracks kept whole with a 1-second fade), levelled with two-pass loudness normalisation to about -16 LUFS, 96 kbps stereo MP3 at 44.1 kHz, cover art and old tags removed (title, composer and a CC0 note written back). About 1.8 MB each, 20 MB in all; each track is fetched only when it is first needed, so the initial download is unchanged.
- Playback: music tracks are now songs, never looped inside the buffer: when one ends, the next of its pair starts, or the same one from the top when it plays alone (`nextTrack` in `js/core/audio.js`).
- The browser check now restores any real file it replaces with a test sound (it used to delete them afterwards), and checks that the shipped music plays. A new test makes sure every supplied sound has a line in `assets/LICENCES.md`.

### Session 8: sound effects (0.17.0)

- The owner approved free-licence sound effects too (the question named engine sounds as well, so those were done). All 51 effect slots, the seven engine loops and the factory hum are built from CC0 recordings: Kenney's packs, OpenGameArt entries licensed CC0 (through the `zuujis-cc0` mirror on GitHub, every file checked against its published SHA-256) and one Freesound recording (the drum roll, through `SoundSafari/CC0-1.0-Music`). Meta's Oculus Audio Pack was considered and left out: it is CC BY 4.0 and would need a credit line in the game. Code- or AI-synthesised packs (sound "as code", agent-designed effects) were left out on purpose (Playgama item 3.3.2).
- Built by a script kept outside the repository (the recipe is summarised per file in `assets/LICENCES.md`): cut to the lengths in `docs/ASSETS.md`, two recordings layered or placed in sequence where the slot describes two sounds, levelled by peak (interface ticks about -9 dBFS, actions -5, celebrations -3, long sounds capped on average loudness), mono, 96 kbps MP3 plus OGG (the game prefers OGG where the browser plays it). Loops use an equal-power crossfade; engines are levelled to the same average loudness.
- Stand-ins: `track_squeal` is a car accelerating hard (no CC0 tyre squeal anywhere reachable) and `garage_door` is a chain winch; a few others are close cousins (a clock being wound for the ratchet, a gas-leak hiss for the spray gun, a steam engine for the diesel). Claude cannot listen: the owner should listen and replace any that do not fit.
- Code: one-shot sounds now start past the near-silence an MP3 carries at its start (`play` in `js/core/audio.js` starts at the trimmed start). The browser check's silent-slot and dyno checks were updated now that every slot has a file. The licence test now requires a file for every audio slot.
- Size: 2.2 MB for the effects and engines (both formats); the archive is about 23 MB with the music.

### Session 8: Playgama QA run, fixes and the standalone copy (0.17.1 and 0.17.2)

- The owner asked to publish for qualification. Order required by Playgama: ask about QA alone, then a separate yes to publish, and both again if the archive changes. The owner said yes to QA on 0.17.0. **The game has not been published, and the owner has not yet waived upload-gate item 2 (art).**
- QA in agent mode on 0.17.0 (Playwright driving the QA tool, following `certification.md`): all 57 checks answered, 54 good and 3 failed, all three the same flaw (the garage sign, below), no page errors. Seen for the first time with the real Bridge: interstitials (after a level-up and at a year end from Year 2) freeze the week and silence the sound, then play resumes; the investor grant pays only after a watched ad ($5,400 paid), pays nothing when closed early or failed, and is hidden when unsupported; platform pause, platform mute (also across a reload) and the in-game mute all work; the save comes back after a reload. Later years were reached with the test hook `BNM.skipWeeks`, then played by real clicks.
- In the "closed early" check the QA tool sends `open` and then `close` 18 ms later while its own ad window is still up, so the game's sound comes back behind that window. That is the tool's signal, not a fault in the game.
- Reaching the QA tool needs two hosts allowed in the cloud environment: `developer.playgama.com`, and `<archive id>.games.playgama.net` for each archive. Both were approved by the owner for 0.17.0; a new archive needs its own.
- Fixed in 0.17.1: brand names ran onto the right edge of the garage sign, because the sign's width was guessed for a narrower typeface (now measured, `nameWidth` in `js/ui/scene-garage.js`; very long wide names are squeezed to fit); a level-up in the same week as a year end opened both dialogs on top of each other (now the celebration, then the report, with one ad break: `celebrating` in `js/main.js`); two duplicate keys tidied. Fixed in 0.17.2: an interstitial could follow a rewarded ad the player had closed early (`rewardedShown` in `js/main.js`). Three new browser checks cover these.
- Standalone copy: `npm run standalone` writes `dist/standalone/<title>.html`, the whole game in one file (28 MB) that plays offline by double-clicking. The owner asked for it to give to a friend. `tools/pack-standalone.mjs` joins the code with esbuild (fetched by npx, not a dependency) and packs fonts and MP3s inside; `tools/standalone/local-bridge.js` stands in for the Bridge: no ads, and saves in that browser's localStorage. The no-localStorage rule is for the Playgama game, and that archive contains none of this. Tested in Chromium from disk with the network off: starts in 0.4 s, sound plays, the save survives closing, no outside requests. Not tested in Safari, Firefox or on Windows or a Mac.
- Checks (0.17.2): `npm test` 116 of 116; browser check 240 of 240 (it now needs about 80 seconds, so give it 150); layout audit of the garage, home, level-up and report views at 15 sizes in both text sizes, 150 screenshots, 0 problems.

### Session 8: the new name and the desktop app (0.18.0)

- The owner asked for "a real game, a self-contained piece of software that can save and be installed" for a friend without Claude, renamed first "to something cooler". Claude chose **Redline Dynasty**; web searches found no game, app or company of that name (no trademark register was searched). The title constant, page title, docs, tests, covers and the Playgama draft form all changed; the zip is now `redline-dynasty-<version>.zip`. Save keys (`bnm_*`), the `BNM` test global, the repository name and older upload records keep the old name.
- The game's own badge (a rev counter in the red under a crown) is `tools/desktop/icon.svg`: the app icon, the installer picture and the badge on the covers. It is not in the Playgama zip.
- `npm run desktop` (`tools/pack-desktop.mjs`) builds, on Linux: `dist/desktop/Redline Dynasty Setup <version>.exe` (Windows 10 and 11, 64-bit, 130 MB) and a zipped Mac app for Apple silicon and for Intel (138 and 144 MB, macOS 13 or later). `npm run desktop win`, `mac` or `stage` builds one part. It needs `apt-get install wine64 wine32:i386` (after `dpkg --add-architecture i386`) and `xvfb`; Electron, electron-builder, @electron/packager and rcodesign are fetched at fixed versions and are not dependencies. Wine crashed at start with the cloud session's full environment, so the tools get a short list of variables.
- `tools/desktop/main.cjs` is the window: it serves the same game files as `app://game/`, blocks all internet access, opens in full screen the first time and remembers the choice, lets one copy run at a time, and on any way of closing asks the game to save and waits for it. `preload.cjs` is the only link between page and computer (read and write the save, full screen, quit). `installer.nsh` adds a welcome page, installs for the current user without an administrator password, and closes a running copy politely.
- Saves are one file, `save.json`, in the player's app data folder (`%APPDATA%\Redline Dynasty`, or `~/Library/Application Support/Redline Dynasty`), written to a new file and swapped in, with the save before it kept as `save.json.bak` and used if the main one is damaged. Uninstalling leaves them. `tools/standalone/local-bridge.js` stands in for the Bridge in both the app and the single file.
- In the game: `platform.getDesktopApp()` is null on Playgama. In the app it adds a Quit button on the home screen, and Full screen and "Save and quit" in Settings. Playgama rules forbid a full screen button, so never show these there.
- Not signed: Windows shows "Windows protected your PC" (More info, Run anyway) and macOS blocks the first open (System Settings, Privacy & Security, Open Anyway). Removing the warnings needs a paid certificate for each. README.md has the steps to give the friend.
- Tested: the app on Linux (sound, every screen, a brand five weeks in made with the test hooks, full screen with F11 and Alt+Enter, quit and reopen, a damaged save, a second copy, no outside requests); the Windows installer clicked through under Wine, then the installed game started, saved, quit, reopened and uninstalled. **Wine cannot draw the game's window**, so how it looks on real Windows has not been seen; one of seven starts there ended when Wine's graphics process failed. The Mac apps have only had their files and signature inspected: nobody has opened one.
- Checks: `npm test` 117 of 117 (1 new); browser check 240 of 240; layout audit of the home screen and hub at 15 sizes in both text sizes, 60 screenshots, 0 problems; the app's home and settings at 8 window sizes in both text sizes, 0 problems.

### Session 8: gaps and caveats

- The monthly targets are tuned by tests and a quick look at what the bots earn, not by people; whether they feel achievable month to month needs the owner's play-test.
- Money after 0.10.0: Level 4, with three lines, still earns about 150,000 a week, so cash at the Legend is still millions on some seeds. The bots buy every building they can by then; the rest of the fix depends on question S13. The building pictures are on the Buildings tab; the hub itself does not show them (the idea in `docs/IDEAS.md` said it would). Special orders and buildings are tuned by bots, not people.
- Pacing: the bots reach Level 3 at weeks 316 to 497 (design: about 350), Level 4 at weeks 626 to 769 (design: about 950) and Level 5 at weeks 672 to 960 (design: about 1,900), so the whole game was about 80 minutes of play rather than 3 hours. With the slower 8-second week (session 8), the same week counts come to roughly 2 hours by the design's own conversion (40% of time paused, 1.5x average speed). A brand stops growing soon after each level-up, so the goals are met as soon as the new features are bought. Question S13 in `docs/QUESTIONS.md` asks the owner what to do.
- Every new system is tuned by bots and tests, not by people. The bots never use the Ad Maker's overclaims, the auto show's concept option, the loan or most events on purpose, so those numbers are set by hand.
- Races can be watched (0.11.0), but the player cannot steer or influence a race while it plays; it shows a result already decided. Rival car launches are news only.
- The museum is still text and drawn cars. The stage, host, trophy and race scenery are Claude's code-drawn first versions.
- Every character now has a code-drawn portrait (0.15.0): the mechanic Sam, the road tester, the host, the banker, the investor, the inspector, the shopkeeper, the crash-test dummy, the eight star hires and the eight buyer groups. They are Claude's first versions; the owner's portraits replace them by file.
- The visual overhaul is still code-drawn art made by Claude, so it does not meet upload-gate item 2 (the owner replacing or refining the required art slots), and Playgama item 4.3.1 still needs the owner's judgement. The player's logo keeps its own style (it is the player's design). The icons are the same set as before.
- Every audio slot has a file (music 0.16.0, effects and engines 0.17.0), all public-domain recordings chosen and edited by Claude without listening. Upload-gate item 1 (every required sound exists) is met, subject to the owner listening; item 2 (the owner's art) still fails.

### Going broke: how it is built

- Rules: `js/sim/money.js` (pure). Numbers: `money` in `js/data/balance.js`. Dialogs: `openOverdraft`, `openRescue` and the grant panel in `js/ui/moments.js`. Money screen: `createMoney` in `js/ui/loop-screens.js`, which now redraws itself as time passes.
- Bills are paid in full every week, so cash can go below zero. Before this session the landlord and the factory waited when the till was empty; that is gone. A hand-built car that sells for more than its parts is still built from an overdraft.
- State: `money` = { overdraft (start and end week, or null), rescueDue, shares (0 to 3), rescues, factoryLost, lastStart, explain }. Save version 8, with a migration from 7.
- `overdraftWeek` runs at the end of each week: it opens the overdraft below zero, closes it at zero or above, and sets `rescueDue` when the 12 weeks run out. While `rescueDue` and cash is below zero, the reducer refuses `tick`, so time cannot move until a rescue is taken.
- Rescue deals: `takeRescue` handles investor, sell and garage. "Go back a year" is handled in `js/main.js` from the save system's yearly snapshot, because the snapshot lives outside the game state.
- Investors take their cut in the weekly step (`investorCut`), shown in the books as `investors`.
- The investor grant: `platform.rewardedAd` resolves true only after the Bridge's `rewarded` state; only then does the interface dispatch `takeGrant`. `platform.isRewardedSupported` hides the offer. A report whose grant was taken closes without `adBreak`.
- Debug hooks: `BNM.brokeReady('overdraft' | 'due' | 'investor')`, `BNM.showRescue()`, `BNM.setRewarded('rewarded' | 'closed' | null)`. The last one only fakes rewarded ads locally, for tests; it is off unless called.

### Going broke: gaps and caveats

- The grant was checked in the Playgama QA tool with its test ads (0.17.0): paid once when watched, nothing when closed early or failed, hidden when unsupported. No real advert has been seen.
- The rewarded placement is called `investor_grant`. The Bridge config file has no rewarded placements listed; if a platform needs one mapped, add it to `playgama-bridge-config.json`.
- None of the bots ever goes below zero, so the overdraft and rescue numbers are tuned by hand, not by bots. A careless bot that overspends would be worth adding.
- The rescue deals now show the bank manager and a face for each deal (0.15.0).
- The bank loan was built in session 8 (loan card on the Money screen).

### Factory: gaps and caveats

- Money once a line runs: before 0.10.0 the whole-game bot ended with 7 to 35 million and nothing to spend it on. Company buildings and the retune (see "Session 8: special orders and the money fix") bring that to 1.1 to 16 million, with the top buildings still to buy. Cash still reaches about a million by the end of Level 2 on most seeds, because only the first level of each Level 2 building opens there.
- With one model on sale and a fully crewed line, a factory only just breaks even. The bot stays afloat because its second car arrives. A player who hires ahead of demand will now meet the overdraft.
- The animation was measured in headless desktop Chromium (60 frames a second, worst frame 33 ms), not on a real low-end laptop.
- The second and third lines are checked by tests and the layout audit, but not clicked through in the browser check.
- `factory_outside` and the five `station_` scene art slots are not used by the scene yet.

### Last measured results (end of session 8)

- After the onboarding, retention and second graphics work (0.8.0): `npm test` 90 of 90 pass; `node tools/browser-check.mjs` 168 of 168 (first playable frame 189 ms, 1,409,187 bytes in 105 requests, save 24,440 bytes, factory animation average 17.2 ms, worst 66.6 ms); layout audit of 87 views (the home screen, intro, continue screen and hub with the advisor are new) at 15 sizes in both text sizes, 2,610 screenshots, 0 problems. On narrow screens, and short ones in the tall arrangement, the next step shows at the top of the Goals tab instead of in the bar (`adviceInBar`), because the bar left too little room for the garage.
- The numbers below are from earlier in the session:

- `npm test`: 87 tests, 87 pass, 0 fail (about 15 seconds). 26 are new this session, covering every new system, and one plays a whole game from a new save to the Legend ending (seed 2: Level 5 in week 672, no rescue). A finished game's save is about 30 KB.
- `node tools/browser-check.mjs`: 160 of 160 checks pass, 35 of them new (suppliers, research, staff, the Ad Maker, regions, rivals, materials, events, the loan, Level 4 and Level 5 screens). After the visual overhaul: first playable frame 138 ms, initial download 1,349,262 bytes in 100 requests (the two fonts add about 50 KB). Factory animation: average frame 17.1 ms, worst 50 ms over 240 frames. Save 24,294 bytes.
- `node tools/screenshots.mjs`: all 83 player-facing views at 15 sizes, in normal and large text: 2,490 screenshots, 0 problems before the overhaul. After it, with the new check for text wider than its box: 56 flags, all long stat figures; after the fix, those 13 views were audited again at every size in both text sizes with 0 problems. Run them in groups of about 20 neighbouring views (the order in `tools/screenshots.mjs`, split at report/workshop-design, pricing-proto/overdraft and team-stars/market-regions), because running all 83 in one game piles up state the test hooks do not expect.
- `node tests/bot.js`: Level 2 at week 50 on average (35 to 63); careless bot averages week 126. Factory bot reaches Level 3 at week 408 on average (316 to 497); lowest cash in any run -6,216 (one brief overdraft).
- `node tests/bot-late.js 1,2,3,4,5,6`: Level 4 at weeks 626 to 769, Level 5 at weeks 672 to 960. Every seed meets every goal; the bots end with 4.5 to 11 million in cash.
- The archive `brand-new-motors-0.6.0.zip` was 405,520 bytes (98 files, 1,249 KB unpacked).

### Playgama uploads

- `brand-new-motors-0.1.0` (archive `cmxpj8mpe15x5op0hmo5ltd80`): foundation and Brand Studio. Build check passed.
- `brand-new-motors-0.2.0` (archive `cmxpmn1191efcop0ht2lzmshe`): adds the Car Designer, the Level 1 loop and the Engine Workshop. Build check passed.
- `brand-new-motors-0.3.0` (archive `cmxsdv3he0kr2pf0h5dj8ms9c`): adds the factory. Build check passed, Bridge 2.5.3 found. Draft for the QA tool only.
- `brand-new-motors-0.4.0` (archive `cmxsh22730usfpf0hoqygarbn`): adds the Test Track and reviews. Build check passed, Bridge 2.5.3 found. Draft for the QA tool only.
- `brand-new-motors-0.4.1` (archive `cmxsh51fo0uzbpf0hadm13ycx`): the same, with review scores shown to one decimal on the goal list. Build check passed, Bridge 2.5.3 found. Draft for the QA tool only.
- `brand-new-motors-0.5.0` (archive `cmxsj4tzp0osirj0h40497u1i`): adds the overdraft, rescue deals, investors, brand value and the investor grant. Build check passed, Bridge 2.5.3 found. Draft for the QA tool only.
- `brand-new-motors-0.6.0` (archive `cmxsrixtl1v9zpf0hd2tcxwuo`): every remaining phase (session 8), playable to the Legend ending. Build check passed, Bridge 2.5.3 found. Draft for the QA tool only.
- `brand-new-motors-0.7.0` (archive `cmxstoq9v01x7mr0h5gbr49xo`): the visual overhaul. Build check passed, Bridge 2.5.3 found. Draft for the QA tool only.
- `brand-new-motors-0.7.1` (archive `cmxsts2330288mr0hd02n0raf`): the same, with the page background before loading changed from navy to graphite. Build check passed, Bridge 2.5.3 found. Draft for the QA tool only.
- `brand-new-motors-0.8.0` (archive `cmxtfued3156sjl0hp5if7svt`): home screen, intro, next-step advisor, Road to Legend, monthly targets, slower weeks, the event fix and the second graphics pass. Build check passed, Bridge 2.5.3 found. Draft for the QA tool only.
- `brand-new-motors-0.9.0` (archive `cmxtjidy4207igy0h643arrwf`): the badge creator overhaul, the track landscape, the factory hall, screen backdrops and more car detail. Build check passed, Bridge 2.5.3 found. Draft for the QA tool only. Layout audit: 87 views, 15 sizes, both text sizes, 2,610 screenshots, 0 problems; `npm test` 90 of 90; browser check 168 of 168.
- `brand-new-motors-0.9.1` (archive `cmxwhs2mx746ejl0hnwqcwqzg`): help on every screen. Build check passed, Bridge 2.5.3 found. Draft for the QA tool only. Layout audit: 89 views (the help dialog added), 15 sizes, both text sizes, 2,670 screenshots, 0 problems; `npm test` 91 of 91; browser check 171 of 171.
- `brand-new-motors-0.9.2` (archive `cmxwjv958b1emgy0hcvqczmsh`, 498,246 bytes): portraits of the mechanic and the road tester. Build check passed, Bridge 2.5.3 found. Draft for the QA tool only.
- `brand-new-motors-0.10.0` (archive `cmxwtqr2zbn9vgy0hktpb9v08`, 520,877 bytes): special orders, company buildings and the money retune. Build check passed, Bridge 2.5.3 found. Draft for the QA tool only.
- `brand-new-motors-0.11.0` (archive `cmxwvl2287ngwjl0hggtd8wq4`, 537,873 bytes): watchable races, awards night and the Legend ceremony on a stage, sold cars driving out. Build check passed, Bridge 2.5.3 found. Draft for the QA tool only.
- `brand-new-motors-0.12.0` (archive `cmxx5m2r38cu0jl0hhx5u4oem`, 544,817 bytes): the trophy cabinet. Build check passed, Bridge 2.5.3 found. Draft for the QA tool only.
- `brand-new-motors-0.13.0` (archive `cmxx6h9jed09igy0hl2q4h3vd`, 550,163 bytes): the showroom, and the home screen fix for short screens in large text. Build check passed, Bridge 2.5.3 found. Draft for the QA tool only.
- `brand-new-motors-0.14.0` (archive `cmxxrrops15fck10hlcuxm7lh`, 555,146 bytes): the Level 2 tour (guided first factory run and first prototype). Build check passed, Bridge 2.5.3 found. Draft for the QA tool only. Full layout audit before upload: all 114 player-facing views at 15 sizes in both text sizes, 3,420 screenshots, 0 problems.
- `brand-new-motors-0.15.0` (archive `cmxxuovs5035qo90hxcuo0gh7`, 573,424 bytes): faces for every character, Sam in the garage, the music system (no music files yet), the staged level-up and launch, the counting score, rolling cash and coins. Build check passed, Bridge 2.5.3 found. Draft for the QA tool only. Checks: `npm test` 115 of 115 (6 new: every face, Sam's lines and the weather, the music plan, plus the save and tour tests carried over); browser check 236 of 236 (13 new: the music following screens, Sam and the bubble, buyer faces, the level-up, cash rolling, the rescue faces, the dummy, the launch party); layout audit of all 118 player-facing views at 15 sizes in both text sizes, 3,540 screenshots, then the garage and level-up views again after two fixes (Sam's tap area overlapped the car's; lettering in a brand's badge was drawn too small to read on Sam's cap), 0 problems. The audit now treats lettering inside the player's badge as part of the picture (the brand's name is always on screen as real text too). First playable frame 241 ms; 1,693,066 bytes in 125 requests.
- `brand-new-motors-0.16.0` (archive `cmxxw314z056io90hru27vj2n`, 21,042,599 bytes): the twelve public-domain music tracks. Build check passed, Bridge 2.5.3 found. Draft for the QA tool only. Checks: `npm test` 116 of 116; browser check 237 of 237 (the shipped music plays on the hub, the Test Track switches to its own track); no layout changes since 0.15.0, so no new audit. First playable frame 204 ms; 1,693,614 bytes in 125 requests (music is fetched later).
- `brand-new-motors-0.17.0` (archive `cmxxxpmcd07uumy0hpa0nc1ww`, 22,942,820 bytes): every sound effect and engine loop, from public-domain recordings. Build check passed, Bridge 2.5.3 found. Draft for the QA tool only. This is the one to play-test. Checks: `npm test` 116 of 116; browser check 237 of 237. First playable frame 208 ms; 1,697,249 bytes in 125 requests.
- `brand-new-motors-0.17.1` (archive `cmxy9awzt0s93my0h1fk3rbmw`, 22,943,364 bytes): the garage sign and level-up fixes from the QA run. Build check passed, Bridge 2.5.3 found. Draft for the QA tool only.
- `brand-new-motors-0.17.2` (archive `cmxy9h43p0q8wo90hfves42yd`, 22,943,390 bytes): the same, with the early-closed ad fix. Build check passed, Bridge 2.5.3 found. Draft for the QA tool only.
- `redline-dynasty-0.18.0` (archive `cmxydp9vf141nmy0haqaki73w`, 22,943,791 bytes): the new name, with new covers and form title to match. Build check passed, Bridge 2.5.3 found. Draft for the QA tool only. This is the one to publish if the owner says yes.
- claude.ai test build (owner only, slug `4db6bc92-1d8b-4c52-a980-e45547bc20a1`, still 0.17.0 under the old name, version `1797897535-413e`): built with `TEST=1 node tools/pack-artifact.mjs`. `tools/artifact/preview-bridge.js` stands in for the Bridge in that copy only: saves go to the viewer's private area of the artifact's database (declared `db` and `user`), writes are refused after a failed read, ads are off, and the test tools (bug button) are on. Update it by publishing the rebuilt `dist/artifact` files to the same slug.
- claude.ai artifact preview (owner only, slug `82e8e489-2c35-406d-8ff6-c86306347512`): built with `node tools/pack-artifact.mjs`, now from 0.8.0, without the Bridge or the font files (fonts come from Google Fonts there); progress is not saved between visits.

### GitHub

- The repository is `mofsessianm-dotcom/Brand-New-Motors`, branch `main`. Start every new session from it.

### Still true from earlier sessions

- No art files have been supplied. All art is the first code-drawn version. All sound is public-domain recordings Claude added in 0.16.0 (music) and 0.17.0 (effects and engines).
- Ads have been seen working in the Playgama QA tool with its test ads (0.17.0), never with real ones.
- Fonts: Archivo was supplied by Claude in session 8 (see the visual overhaul notes); the owner has not reviewed it.
- Invented names were checked against the list of real car makers by a test, not searched one by one against all real companies. The magazine's name, Portside Driver, was added in session 6 and has not been searched either. The same goes for session 8's names (12 suppliers, 6 rival brands, 3 regions, 8 star hires, the Motoring Standards Board, the Metro Bay Auto Show): none contains a real car maker's name, but none was searched against all real companies.

### Next session, in order

0. Ask how the desktop app looked on the friend's real computer (nobody has seen it on Windows or a Mac), and fix anything reported. Ask whether the owner likes the name Redline Dynasty.
0. Publishing: 0.18.0 needs the QA question again (a short re-check of the sign and the title is enough), then a separate yes that also waives the art rule, then `publish_for_qualification`.
1. Ask the owner what they found play-testing 0.15.0 (the test build artifact, or the QA tool): do the new faces, Sam in the garage, the level-up and launch moments feel exciting, does the Level 2 tour make the factory and the Test Track clear, do children find the showroom (tap the car on the lift) and enjoy it, are the trophies worth chasing, are races fun to watch, does awards night feel like a ceremony, do special orders and buildings work for them? Fix anything broken first.
2. Ask the owner to listen to the music, the sound effects and the engines, and say which to swap (especially the stand-ins: the tyre squeal and the roller door). Then which idea in `docs/IDEAS.md` to build next (all of group B, C1 and C2 are built; C3 fewer numbers at Level 1, then group D, are next).
3. Ask the owner to answer question S13 (how long the whole game should be), then retune Level 4's earnings and add growth at Levels 3 and 4 to match.
4. Sound and art: wire any files the owner has supplied. More portraits (banker, investor, inspector, host, star hires) use the same template in `js/ui/portraits.js`.
