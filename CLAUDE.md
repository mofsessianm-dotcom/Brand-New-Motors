# Brand New Motors: instructions for Claude

The owner of this project is not a programmer. Make the technical decisions, explain them in plain language, and always say exactly how to run and test what was built.

- `docs/DESIGN.md`: the design.
- `docs/QUESTIONS.md`: design questions and the owner's answers.
- `docs/ASSETS.md`: every audio and art slot the owner is sourcing files for.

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
- Sound. Music and sound effects are required, and every sound must be a real audio file supplied by the owner: MP3 for every slot, with OGG optional alongside. Write no oscillators or generated tones anywhere, not even as placeholders. Play music and engine loops through decoded Web Audio buffers so loops have no gap. Wire every slot so that a file dropped into the right folder plays without code changes. A slot with no file yet stays silent, and building never waits for audio. The dyno plays a recorded engine loop for that engine family, pitched up and down with the revs. A mute button is in the top bar from the first build. One volume controller combines the player's mute, the platform's audio state, a platform pause, an open ad and a hidden page, and the game is audible only when none of them applies.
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

- Title: Brand New Motors. Engine: plain JavaScript. Status: draft, nothing uploaded or published, no features declared.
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
- `tools/`: local server (`npm start`), Bridge refresh (`npm run bridge`), asset manifest (`npm run assets`), archive builder (`npm run pack`), `screenshots.mjs`, `browser-check.mjs`, `logo-sheet.html`. None of it is part of the game.
- `docs/`: design, questions, assets list.

## How the owner sees a build

The game runs in a cloud session the owner's browser cannot reach. After every build session:

1. Push to GitHub.
2. Upload a draft archive to the Playgama game entry and give the owner the QA tool link from `get_archive_qa_tool_link` (ask for a fresh link every time, never build one).
3. Send the owner screenshots at the sizes in the matrix.

The README has the owner's steps, including the fallback of running the game on their own computer.

## Current status

Last updated: end of session 5 (the factory was started by a helper session that ran out of usage, then finished and checked by the main session).

### Phases

| Phase | State |
| --- | --- |
| Project setup, Playgama rules, design revisions 1 to 3 | Built |
| Foundation (platform, layout, saving, audio, kit, settings, debug tools) | Built |
| Brand Studio and `renderLogo` | Built |
| Car Designer, `renderCar`, parts catalogue, car stats model | Built |
| Level 1 loop (buyers, pricing, hand-building, sales, money, flyers, year-end report, guide) | Built. The guided first build is basic. |
| Engine Workshop | Built. Hybrid and electric units can be designed but not fitted to cars. The tech level is fixed at 1. |
| Factory (Level 2) | Built, with the gaps listed below. |
| Test Track, prototypes, hidden faults, launch reveal, reviews, press clippings | Not built |
| Overdraft and rescue deals, rewarded ad | Not built |
| Suppliers with contracts and delivery, research, staff, rivals, regions after Portside, marketing beyond flyers, Levels 3 to 5 features | Not built |

### Factory: gaps and caveats

- Money still piles up once a line runs: in the factory bot's seed 1, cash is about 33,000 at the end of Year 1 and 2.8 million at the end of Year 5 (it was 3.4 million before the lease went from 250 to 800 a week and the wage from 300 to 340). The cause is that the later money sinks (research, dealerships, staff, more marketing) do not exist yet. Tightening further is a cliff: at a lease of 1,500 and a wage of 450 the bot goes broke and stays broke. Rebalance when those systems arrive.
- There is no overdraft. Factory bills can take cash below zero for a player who over-hires; at Level 1 the landlord still waits instead. The overdraft and rescue phase must handle negative cash.
- The animation was measured in headless desktop Chromium (60 frames a second, worst frame 33 ms), not on a real low-end laptop.
- The second and third lines are checked by tests and the layout audit, but not clicked through in the browser check.
- `factory_outside` and the five `station_` scene art slots are not used by the scene yet.

### Stand-in for the review-score goal

Level 2 has four goals. One of them, "launch a car that scores 7 out of 10 or better", needs reviews, which are not built. The factory bot (`playLevel2` in `tests/bot.js`) meets the other three goals for real, then sets the review stat itself with the existing `debugSetStat` action so it can reach Level 3. A real player cannot reach Level 3 until the review system exists.

### Where hidden faults plug in

Every model on sale has a `hiddenFaults` number: the share of cars with a fault the design itself causes, from 0 to 1. It is created as 0 in `launchModel` in `js/sim/reduce.js`. The factory adds it to the line's defect rate in `js/sim/factory.js` (in `lineStatus`, and in `produce` where finished cars are counted as good or faulty), so faulty cars flow into the warranty bills. A test proves a model with hidden faults sends faulty cars to stock. The Test Track phase only needs to set `hiddenFaults` when a model launches with faults still undiscovered.

### Last measured results (end of session 5)

- `npm test`: 46 tests, 46 pass, 0 fail. Nine are factory tests (bottleneck rule; fixing the bottleneck raises output and upgrading another station does not; a part running out stops the line and auto-reorder prevents it; inspection and training cut defects; robots faster and steadier; switching model costs tooling and downtime; storage costs and lost buyers; warranty follows defects, including hidden faults; long runs stay valid; the factory bot's pacing).
- `node tools/browser-check.mjs`: 98 of 98 checks pass, seven of them factory checks.
- `node tools/screenshots.mjs`: all eight factory views at 15 sizes, 0 problems in normal text and 0 in large text. Existing screens re-checked with no regressions.
- `node tests/bot.js`: Level 1 sensible bot reaches Level 2 at week 60 on average (40 to 77); careless bot averages week 142 and never goes below 3,680 cash. Factory bot meets the three real Level 2 goals at week 355 on average (279 to 389); lowest cash in any run 497.

### Playgama uploads

- `brand-new-motors-0.1.0` (archive `cmxpj8mpe15x5op0hmo5ltd80`): foundation and Brand Studio. Build check passed.
- `brand-new-motors-0.2.0` (archive `cmxpmn1191efcop0ht2lzmshe`): adds the Car Designer, the Level 1 loop and the Engine Workshop. Build check passed.
- `brand-new-motors-0.3.0` (archive `cmxsdv3he0kr2pf0h5dj8ms9c`): adds the factory. Build check passed, Bridge 2.5.3 found. Draft for the QA tool only.

### GitHub

- The repository is `mofsessianm-dotcom/Brand-New-Motors`, branch `main`. Everything up to the end of session 5 is pushed. Start every new session from it.

### Still true from earlier sessions

- No audio or art files have been supplied. All art is the first code-drawn version and the game is silent.
- No interstitial has been seen: the local test platform reports ads as unsupported. Confirm `adBreak` in the Playgama QA tool.
- Fonts are the device's own until `display.woff2` and `body.woff2` are supplied.
- Invented names were checked against the list of real car makers by a test, not searched one by one against all real companies.

### Next session, in order

1. Ask the owner what they found play-testing 0.3.0 and fix anything broken first (the working document's fix-it prompts).
2. Prompt 6 of the owner's working document: the Test Track and review system. It was skipped when the factory (Prompt 7) was built first. Its done-when includes reaching Level 3 through the goals alone, which removes the review-goal stand-in in the factory bot.
3. Then Prompts 8 to 14 in order.
