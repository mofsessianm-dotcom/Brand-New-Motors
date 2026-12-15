# Garage to Glory

A single-player car-brand tycoon game for the browser. Working title.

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
| `docs/QUESTIONS.md` | Open questions about the design. |
| `CLAUDE.md` | Working rules and the current status of the build. |
| `index.html`, `css/`, `js/`, `assets/` | The game itself. |
| `tests/` | Automatic checks. |
| `tools/` | The small local server. Not part of the game. |

## Uploading to a portal

Zip `index.html`, `css`, `js` and `assets`. The other folders are not needed by the game.
