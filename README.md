# Redline Dynasty

A single-player car-brand tycoon game for the browser, built for Playgama.

Status: playable from the garage to the Legend ending (Level 5), with endless challenges after it. It opens on a home screen, a new brand starts with a short intro, every screen has a ? button that explains it in simple steps, every character has a drawn portrait (Sam the mechanic chats in the garage), customers bring special orders from Level 2, six company buildings give profits something to buy, championship races can be watched, awards night and the Legend ending happen on a stage, a trophy cabinet collects 24 trophies, a showroom puts every car you have made on show, the mechanic walks you through your first factory run and first prototype at Level 2, the hub always shows the next step and monthly targets, and time waits for you until your first car is on sale. Built: the Brand Studio, the Car Designer, the Engine Workshop, the Level 1 loop, the factory, the Test Track with magazine reviews, the overdraft and rescue deals with the investor grant and the bank loan, suppliers and contracts, research, staff and star hires, the Ad Maker, regions and dealerships, rivals and the Brand Rankings, the materials market and in-house bodies and chassis, random events, and the Level 4 and Level 5 features (motorsport, auto show, awards night, standards board, recalls, concept cars, museum). It has a dark showroom look with shaded cars and lit scenes (session 8's visual overhaul). It has music, sound effects and engine sounds (public-domain recordings, listed in `assets/LICENCES.md`), and all art is still drawn in code. The latest draft on Playgama is 0.17.0, for testing only: nothing is published. `CLAUDE.md` has the full status.

## Playing a build

The game is built in a cloud session that your browser cannot reach, so there are two ways to play it.

### 1. In the Playgama QA tool (the usual way, nothing to install)

After each build session, Claude uploads a draft copy of the game to the Redline Dynasty entry in your Playgama developer console and gives you a link.

1. Sign in to your Playgama developer account in your browser.
2. Open the link Claude gives you. It opens the game in the Playgama QA tool, with the real Playgama Bridge around it, and preset window sizes including phone, tablet and square.
3. To try it on your phone, open the same link there while signed in.

What a draft upload does: it adds the build to the game's entry, Playgama unpacks it and runs its automatic build check, and the files become reachable at a public address used for testing. It does not publish the game and does not send it to moderation. Only you can do that, in the console.

### 2. On your own computer (the fallback, works offline)

You need Node.js version 18 or newer. It is free: download the "LTS" installer from nodejs.org and click through it.

1. Open the project's page on GitHub while signed in, click the green Code button, then Download ZIP, and unzip it.
2. Open a terminal in the unzipped folder.
   - Windows: open the folder in File Explorer, click the address bar, type `cmd`, press Enter.
   - Mac: right-click the folder in Finder and choose "New Terminal at Folder".
3. Type this and press Enter:

   ```bash
   npm start
   ```

4. Open the address it prints, `http://localhost:8080`, in Chrome, Edge, Firefox or Safari.
5. To stop the server, click the terminal and press Ctrl+C.

While the server is running you can also ask Claude for a "local QA tool link". It opens the Playgama QA tool around the copy running on your computer.

Double-clicking `index.html` will not work. Browsers block the game's script files unless they come from a server, which is what `npm start` provides.

## Run the tests

```bash
npm test
```

This runs the game's rules without a browser and prints a pass or fail line for each check.

## Test tools

Add `?debug=1` (or `#debug`) to the game's address to get a bug button in the top bar. It can add cash, skip weeks, change level, jump to any screen (including the interface kit and a page of twenty random logos), and export or import the save as text.

## After adding art or sound files

```bash
npm run assets
```

This tells the game which slots now have files.

## Refresh the Playgama Bridge

```bash
npm run bridge
```

This replaces `playgama-bridge.js` with the latest stable version. Claude runs it before every upload.

## Where things are

| Folder | What is in it |
| --- | --- |
| `docs/DESIGN.md` | The game design. The source of truth. |
| `docs/QUESTIONS.md` | Questions about the design, with answers. |
| `docs/ASSETS.md` | Every sound and picture the game needs, with file names. |
| `CLAUDE.md` | Working rules and the current status of the build. |
| `index.html`, `css/`, `js/`, `assets/` | The game itself. |
| `tests/` | Automatic checks. |
| `tools/` | The local server and the Bridge refresh script. Not part of the game. |

## Submitting to Playgama

Not yet. A build goes to moderation only after it passes the upload gate in `CLAUDE.md`: every required sound exists, the required art has been refined, and the Playgama game self-check has been run. When it does, the upload is a zip of `index.html`, `playgama-bridge.js`, the Bridge config file, `css`, `js` and `assets`. The other folders are not part of the game.

## The game as software to install

This is for giving the game to someone who just wants to play it. Claude builds it with:

```bash
npm run desktop
```

That makes three files in `dist/desktop`. Send the one that matches their computer, by Google Drive, Dropbox or a USB stick (they are too big for email).

**Windows 10 or 11: `Redline Dynasty Setup <version>.exe`**

1. Double-click it.
2. If Windows says "Windows protected your PC", click **More info**, then **Run anyway**. It says this about any program without a paid certificate.
3. Click Next, Install, Finish. The game starts, and there is an icon on the desktop.

**Mac (macOS 13 or later): the Mac zip.** Apple silicon is for Macs with an M chip, Intel is for older ones.

1. Double-click the zip, then drag Redline Dynasty into Applications.
2. Open it. The Mac refuses the first time.
3. Open System Settings, Privacy & Security, scroll down and click **Open Anyway**.

The game plays with no internet and has no ads. It saves by itself, and when it closes. F11 switches full screen on and off. A newer version installs over the old one and keeps the save.

## The game in one file

```bash
npm run standalone
```

This writes `dist/standalone/Redline Dynasty.html`: the whole game in one file. Send it to someone, they save it to their computer and double-click it. It plays in their browser with no internet, has no ads, and keeps their progress in that browser.
