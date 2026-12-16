# Brand New Motors

A single-player car-brand tycoon game for the browser, built for Playgama.

Status: project set up, no game yet. The page currently shows a placeholder.

## What you need

Node.js version 18 or newer. It is free: download the "LTS" installer from nodejs.org and click through it. Nothing else needs installing.

## Run the game

1. Open a terminal in this folder.
   - Windows: open the folder in File Explorer, click the address bar, type `cmd`, press Enter.
   - Mac: right-click the folder in Finder and choose "New Terminal at Folder".
2. Type this and press Enter:

   ```bash
   npm start
   ```

3. Open the address it prints, `http://localhost:8080`, in Chrome, Edge, Firefox or Safari.
4. To stop the server, click the terminal and press Ctrl+C.

Double-clicking `index.html` will not work. Browsers block the game's script files unless they come from a server, which is what `npm start` provides.

## Run the tests

```bash
npm test
```

This runs the game's rules without a browser and prints a pass or fail line for each check.

## Where things are

| Folder | What is in it |
| --- | --- |
| `docs/DESIGN.md` | The game design. The source of truth. |
| `docs/QUESTIONS.md` | Questions about the design, with answers. |
| `docs/ASSETS.md` | Every sound and picture the game needs, with file names. |
| `CLAUDE.md` | Working rules and the current status of the build. |
| `index.html`, `css/`, `js/`, `assets/` | The game itself. |
| `tests/` | Automatic checks. |
| `tools/` | The small local server. Not part of the game. |

## Uploading to Playgama

Not yet. The build must first pass every item of the Playgama game self-check. When it does, the upload is a zip of `index.html`, the Bridge config file, `css`, `js` and `assets`. The other folders are not part of the game.
