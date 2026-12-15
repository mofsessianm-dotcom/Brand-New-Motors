# Garage to Glory: instructions for Claude

The owner of this project is not a programmer. Make the technical decisions, explain them in plain language, and always say exactly how to run and test what was built.

The design lives in `docs/DESIGN.md`. Open design questions and the owner's answers live in `docs/QUESTIONS.md`.

## RULES

- At the start of every session, read CLAUDE.md and docs/DESIGN.md, then give me a short plan (what you will build, in what order, what you will leave for later) before writing code.
- Plain HTML, CSS and JavaScript ES modules. No framework and no build step. The game must run from a simple local static server and from a zipped folder uploaded to a web portal. Relative paths only. No CDN links: bundle fonts and icons locally and check their licences allow it.
- Keep the simulation separate from the screen. js/sim holds pure functions that take state and return new state, with a seeded random generator and no DOM access. Interface code reads state and sends actions.
- All content (parts, suppliers, buyers, rivals, research, events) lives in data files, and every tunable number lives in js/data/balance.js, so balancing never means hunting through logic.
- All player-facing text lives in one strings file, in English, ready for translation later.
- Saves: one versioned save object with a migration path, written through a small storage wrapper (localStorage for now) so a portal SDK can be swapped in later. Autosave every in-game month and after every major action.
- Layout: a 16:9 stage that scales to the window. Everything must be readable and usable at 800x450 and at 1920x1080, with mouse and keyboard and with touch. No text under 14 CSS pixels at 800x450, and touch targets at least 44 pixels.
- Time and animation use fixed ticks or delta time so the game behaves the same at 60, 144 and 165 Hz.
- Never use the Escape key, never add a fullscreen button, never link to outside sites.
- Every invented brand, supplier, place, publication and character name must be original. Check each against real car makers and real companies, and change any that match.
- Treat visual quality as a feature. A portal review team will judge this game on its first few minutes, and unpolished games are turned down. Finishing fewer things properly beats stubbing many, and no button may ever do nothing.
- tests/ holds Node scripts that run the simulation without a browser. Run them before telling me a phase is done.
- At the end of every session: update Current status in CLAUDE.md, tell me in plain steps how to see and test what changed, and list anything unfinished or faked.
- If a prompt of mine conflicts with docs/DESIGN.md, say so and ask me rather than guessing. If the design changes, update DESIGN.md in the same session.

## Project layout

- `index.html`: the single page the game runs in.
- `css/`: styles.
- `js/sim/`: the simulation. Pure functions, seeded random, no DOM.
- `js/ui/`: screens and input. Reads state, sends actions.
- `js/data/`: content files, plus `balance.js` for every tunable number and `strings.js` for all player-facing text.
- `assets/fonts/`, `assets/icons/`: bundled locally, each with its licence file.
- `tests/`: Node test scripts, named `*.test.mjs`. Run with `npm test`.
- `tools/serve.mjs`: the local static server behind `npm start`. Not part of the game.
- `docs/`: design and open questions.

## Current status

Last updated: session 1 (project setup).

Built:
- Folder structure, git repository, README, local server (`npm start`), test command (`npm test`).
- `docs/DESIGN.md` saved word for word (only Markdown headings added).
- `index.html` is a placeholder page, not the game.

Next:
- Get the owner's answers to `docs/QUESTIONS.md` and update DESIGN.md with them.
- Then the first playable slice: the garage, quick brand start, guided first build and first sale (FIRST TWO MINUTES in the design).

Known bugs:
- None. No game code exists yet.

Unfinished or faked:
- Everything in the design. `tests/setup.test.mjs` only checks the project files exist.
- The working title clashes with a real 2004 car game, "Hot Rod: Garage to Glory" (see QUESTIONS.md, question 1).
- The repository has no remote yet, so it exists only inside the cloud session that made it.
