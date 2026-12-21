# Ideas for improving the game

Written at the end of session 8, after the owner asked what else could improve the game and the experience. The owner then chose B1 and B2, which were built as 0.10.0 (see `docs/DESIGN.md`, Special orders and Company buildings), then B3, B4, B5, C1 and C2, each marked built below. The rest are not approved or built. They are ranked by how much they would improve the game for the effort. When the owner picks one, it moves into `docs/DESIGN.md` and gets built.

## A. Things that stop the game going live (the owner's part)

These matter more than anything below, because Playgama will not accept the game without them.

1. **Sound.** The game is completely silent. Playgama requires music and sound effects, and the project's rules say every sound must be a real file supplied by the owner. Every slot is already wired, so a file dropped in the right folder plays straight away. A minimum set to start with: one music track for the menus and garage, the button click, the sale chime, the level-up fanfare, the review stamp, and one engine loop. `docs/ASSETS.md` lists every slot with its length and mood.
2. **Art for the required slots.** All art is still drawn in code by Claude. Upload-gate item 2 says the owner must replace or refine the art in Group A of `docs/ASSETS.md`, "required before submission": the fonts, the interface frames and buttons, the main icons, the garage scene, the mechanic portraits and the factory scene.
3. **Play it on a real phone and in the Playgama QA tool.** No ad has been seen yet: the interstitial after a review, a level-up and the year-end report, and the rewarded investor grant. Only the QA tool can show them.

## B. Biggest gains in fun (Claude can build these)

1. **Special orders.** (Built in 0.10.0.) Now and then a customer brings a brief: "A taxi firm wants 20 cars with Comfort 7 or more and a price under $14,000, within three months." Meeting it pays well and lifts Reputation with that buyer group. This puts the most creative part of the game, designing a car, back at the centre in the middle of the game, where play is now mostly waiting for money. It also gives short goals between the level goals.
2. **Fix the late-game money pile-up.** (Built in 0.10.0 as company buildings and a retune. The pictures are on the Money screen's Buildings tab, not on the hub.) Once a factory runs, cash grows into the millions and nothing costs enough to matter, so choices stop meaning anything. Add things worth saving for: a new headquarters, a design centre, a wind tunnel, a second test track, each with a visible effect and a picture on the hub. Then retune costs so money stays tight. This goes with question S13 (how long the whole game should be).
3. **Moments worth watching.** (Built in 0.11.0: watchable races, awards night and the Legend ceremony on a stage with the host, and the sold car driving out of the garage.) Today a motorsport race is a points table and the awards night is a dialog. Make them short scenes: a 20-second animated race with your car in your colours and badge, the awards night on a stage with the host, and a proper ceremony for the Legend ending. Add a car driving out of the garage when one sells.
4. **A trophy cabinet.** (Built in 0.12.0: 24 trophies on four shelves, cups on the garage shelves, no cash rewards.) Collectable achievements that sit beside the level goals: your first electric car, a 9-out-of-10 review, 1,000 sales of one model, one car of every body shape, a racing title, getting out of an overdraft. Each is a trophy on a shelf in the garage. They give players their own reasons to keep going.
5. **Your cars on show from Level 1.** (Built in 0.13.0: the showroom, from the car on the garage lift or the Cars tab.) The museum only opens at Level 5. A showroom from the start, with every car you have launched lit on a stand and its best review, would let children admire what they made, which is the part they will be proudest of.

## C. Clearer for children

1. **A guided first factory run and first prototype.** (Built in 0.14.0: the Level 2 tour, see `docs/DESIGN.md`.) The help pages explain each screen, but Level 2 adds a lot at once (the factory, the Test Track, prototypes). A short guided walk-through with the mechanic, like the first build at Level 1, would teach by doing.
2. **More faces.** (Built in 0.15.0: Sam the mechanic with one-liners in the garage, and portraits for the banker, investor, inspector, shopkeeper, dummy, star hires and buyer groups.) The mechanic and the road tester now have portraits. Next: the banker (overdraft and loan), the investor (rescue deals and the grant), the standards board inspector, the awards-night host and the star hires. Give the mechanic a name and a few lines with the dry sense of humour the art list describes.
3. **Fewer numbers on screen at Level 1.** Show the simple version of each screen first, and the detail behind a "more" button.

## D. Reaching more players

1. **A brand-value leaderboard** (already on the design's Later list). Playgama supports leaderboards. Declaring it in the publication request needs the owner's yes first.
2. **A Russian translation**, then others (already on the Later list). All text is in one file, so this is mostly translation and checking that longer words still fit.
3. **More than one brand per device**, so brothers and sisters sharing a tablet each keep their own game.
4. **Speed on older phones.** Measure the frame time on a cheap phone and simplify the busiest scenes if needed.

## Claude's recommendation

Start with B1 (special orders) and B2 (money), because together they fix the middle of the game, where it now drags. Then B3 (watchable races and ceremonies), because that is what players will remember and talk about. Meanwhile, the owner works on part A, because the game cannot go live without it.
