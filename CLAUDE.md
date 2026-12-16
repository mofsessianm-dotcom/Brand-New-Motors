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

Last updated: session 4 (foundation and Brand Studio built).

Built and checked:
- Platform module (`js/platform/platform.js`): Bridge first, loading progress, game_ready, language, device type, pause and audio state, safe area, storage, `adBreak`.
- Responsive layout (wide and tall arrangements, sized from the short side), screen manager, top bar, garage hub, seven placeholder screens.
- Game state, actions and reducer, seeded random, weekly tick, goals, news feed. Save version 2 with a migration from version 1.
- Saving through Bridge storage only: three versioned keys, one read at startup, yearly snapshot, background save, export and import.
- Audio manager with all 63 slots wired. Every slot is silent until a file is supplied.
- Interface kit, settings panel, debug tools (`?debug=1`) and hooks on `window.BNM`.
- Brand Studio: layered logo maker, `renderLogo`, name and slogan with block lists, colours, focus areas, Brand Card, quick edit on the garage sign, rebrand fee from Level 2.
- `npm test` (19 tests), `node tools/browser-check.mjs` (62 checks in a real browser), `node tools/screenshots.mjs` (every screen at the 15 matrix sizes with automatic layout checks).

Rules that came out of this session:
- Every logo anywhere in the game is drawn by `renderLogo` in `js/ui/logo.js`. Never draw a logo another way.
- New screens are added to `VIEWS` in `tools/screenshots.mjs` and must pass at every size, in normal and large text (`LARGE=1`).
- After changing anything under `assets/`, run `npm run assets`.

Next:
- The guided first build: Car Designer, the local parts shop, pricing and the first sale (FIRST TWO MINUTES in the design). Until it exists, the first sale can only be faked with the test tools.
- The rewarded ad, and calling `adBreak` at the three agreed pauses once those moments exist.

Playgama uploads:
- `brand-new-motors-0.1.0` (archive id `cmxpj8mpe15x5op0hmo5ltd80`): draft for the QA tool only. Automatic build check passed, Bridge 2.5.3 found. Uploading from this cloud environment works.

Known bugs:
- None known.

Unfinished or faked:
- Design, Parts, Factory, Market, Marketing, Research and Money are placeholder screens that say so.
- Nothing in the game changes cash, sales, Awareness, Reputation or Identity yet, apart from rebranding and the test tools. The meters are stored and shown but nothing moves them.
- The units setting is saved and applied, but the only place it shows is the interface kit page in the test tools.
- No audio or art files have been supplied. All art on screen is the first code-drawn version, and the game is silent.
- No interstitial has been seen: the local test platform reports ads as unsupported. `adBreak` has to be confirmed in the Playgama QA tool.
- Fonts are the device's own until `display.woff2` and `body.woff2` are supplied.
- Starting brand names and generator parts were checked against the list of real car makers by a test, not searched one by one against all real companies.
