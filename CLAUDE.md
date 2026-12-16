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
- Before any upload, run the Playgama game self-check item by item against the build, fix what fails, and tell me which numbered items you could not check yourself.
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
- Layout. There is no fixed stage. The game fills the window at every size, aspect ratio and orientation with no bars, including a square window, using the expand approach from the responsive layout guide. Build each screen in two arrangements, wide and tall, chosen by the shape of the window. Size the interface from the short side of the window, keep it inside the safe area the Bridge reports, re-lay out in place on resize and rotation without losing state, and never let the page scroll. Text is at least 14 CSS pixels and touch targets at least 44 pixels at every size. Build every editor as tabs or steps with about eight controls in view at most, and never shrink text to fit. Test every screen against the size matrix below.
- Controls. Desktop is fully playable with mouse and keyboard and mobile fully by touch, chosen from the Bridge's device type and never from screen width. No keyboard hints on mobile, no touch-only controls on desktop, no Escape key, no fullscreen button, no links to outside sites, a close button on every pop-up, and a long press never selects text.
- Saving. All saving goes through the Bridge storage module and nothing else: never localStorage, sessionStorage, IndexedDB or cookies. Keep the save in a few versioned keys with a migration path, read them in one call at startup, and write only at meaningful moments (a launch, a one-off purchase or upgrade, a level-up, a completed goal, a settings change, each year end), before any ad, and when the page is hidden. Never save on every tick or action. Keep one yearly snapshot inside the save for the rescue option. Keep the save compact (designs stored as their settings, old history summarised) and under 200 KB, measured by a test.
- Sound. Music and sound effects are required, and every sound must be a real audio file supplied by the owner. Write no oscillators or generated tones anywhere, not even as placeholders. A slot with no file yet stays silent. The dyno plays a recorded engine loop for that engine family, pitched up and down with the revs. A mute button is in the top bar from the first build. One volume controller combines the player's mute, the platform's audio state, a platform pause, an open ad and a hidden page, and the game is audible only when none of them applies.
- Ads. Interstitials are requested only when the year-end report closes, after a level-up celebration closes, and after a launch review closes. Never during the guided first build or in the middle of designing. The Bridge decides how often, so add no timers of our own. The one rewarded offer (the investor grant on the year-end report) says an ad will play and what the reward is, is hidden where rewarded ads are not supported, and pays out only in the Bridge's `rewarded` state.
- Language. English is the default. Take the language only from the Bridge.
- Loading. Aim for an initial download under about 5 MB and a first playable frame within about 5 seconds. Load music after game_ready. Nothing loads from outside the archive, and there is no outside analytics.
- Content. No real brands or names. No politics, governments or religion: rule changes in the game come from an invented motoring standards board. No gambling. No emoji used as icons, and no screen that looks like a default template.
- Art. Cars, logos, the engine drawing and charts are drawn in code, because the player designs them. Everything else (interface frames and buttons, icons, backgrounds, characters, factory scenery) sits behind named art slots: draw a first version in code so building is never blocked, and load a file instead whenever one exists in assets/. Keep docs/ASSETS.md in step with the slots the code actually uses.
- Testing. Expose debug hooks on one global object so a headless browser can jump to any screen, set brand level and cash, and take screenshots at each size in the matrix. Report numbers, not impressions: initial download size, time to first playable frame and frame time.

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

The guide gives no pixel sizes for the extremes. Use 360×840 and 840×360. Also resize and rotate in the middle of an editor and on a pop-up.

### Technical decisions already made

- The Bridge's device type can also be `tablet` or `tv`. Tablets get touch controls. A TV is treated as desktop.
- Long lists (suppliers, models, research) scroll inside their own panel. The page itself never scrolls. Playgama item 1.6.3 allows this.
- Art that shows the player's brand colours must be SVG, using marker colours that the code swaps for the real ones (see docs/ASSETS.md).
- Supplied asset files are found through a manifest written by a tool script, never by requesting a file and seeing whether it fails.

## Project layout

- `index.html`: the single page the game runs in. `playgama-bridge-config.json` will sit beside it.
- `css/`: styles.
- `js/sim/`: the simulation. Pure functions, seeded random, no DOM.
- `js/ui/`: screens and input. Reads state, sends actions.
- `js/data/`: content files, `balance.js` for every tunable number, `strings.js` for all player-facing text.
- `assets/audio/`, `assets/art/`, `assets/fonts/`: files supplied against docs/ASSETS.md, each with its licence noted.
- `tests/`: Node test scripts, named `*.test.mjs`. Run with `npm test`.
- `tools/serve.mjs`: the local static server behind `npm start`. Not part of the game.
- `docs/`: design, questions, assets list.

## Current status

Last updated: session 2 (rename, Playgama rules, design revision 2).

Built:
- Folder structure, git repository, README, local server (`npm start`), test command (`npm test`).
- Renamed to Brand New Motors everywhere. The title is one constant in `js/data/strings.js`, and a test checks the page, README and package agree with it.
- `docs/DESIGN.md` revision 2, matching the owner's 27 answers and the Playgama requirements read on 2026-12-15.
- `docs/ASSETS.md` with every audio and art slot.
- `index.html` is still a placeholder page, not the game.

Next:
- Get the owner's answers to the session 2 questions at the end of `docs/QUESTIONS.md`. Questions S1 (how the Bridge script is included) and S2 (first audio files) block the first build.
- Then the first playable slice: Bridge start-up, the garage, the guided first build and first sale (FIRST TWO MINUTES in the design), with the mute button, saving, both arrangements and the debug hooks.

Known bugs:
- None. No game code exists yet.

Unfinished or faked:
- Everything in the design. The tests only check that the project files exist and that the title matches everywhere.
- No audio or art files have been supplied, so every slot in docs/ASSETS.md is empty.
- No Playgama application or publication request exists yet for this game.
- The repository has no remote, so it exists only inside the cloud session that made it.
- This cloud environment cannot reach `bridge.playgama.com`, so a Bridge script loaded from Playgama's CDN cannot be tested here until that host is allowed.
