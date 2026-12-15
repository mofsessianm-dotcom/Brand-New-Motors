# Open design questions

Raised in session 1. Nothing here has been decided. When the owner answers, record the answer under the question and update DESIGN.md in the same session.

## A. Contradictions inside the design

1. **Title.** "Hot Rod: Garage to Glory" is a real 2004 PC car game. The rules say names that match real products must change. Rename now, or keep it as a working title only and rename before release?
2. **Home region.** BRAND says the player chooses a home region. REGIONS says Portside is home and regions unlock in a fixed order. Which is it?
3. **One-click start versus the full brand.** FIRST TWO MINUTES starts the game with a name and one of three badges. BRAND needs a slogan, a layered logo, two colours and two focus areas. When does the player choose the rest, and can focus areas be changed later, given that the Identity score depends on them?
4. **Engine Workshop before electrics.** The Engine Workshop opens at Level 2 and offers hybrid and electric. PROGRESSION unlocks hybrids and electric at Level 4. Are those two fuel types hidden until Level 4? If so, the Eco focus, the Eco Fans group, the Electric research branch and the battery cells material have little to do for the first 90 minutes.
5. **In-house parts before materials.** In-house engines arrive at Level 2 and consume materials. The materials market arrives at Level 3. What do in-house engines cost at Level 2?
6. **Suspension.** It is not in the "can be made in-house" list and not in the "always bought" list. Which?
7. **Region order.** REGIONS says four regions unlock in order. Level 3 unlocks Highlands and Level 4 unlocks "all regions", so Metro Bay and Sunreach arrive together. Together, or one after the other inside Level 4?
8. **Two kinds of autosave.** MONEY mentions reloading "the last yearly autosave". The rules say autosave every in-game month. Proposal: a monthly rolling autosave plus a separate snapshot kept once a year for the rescue option. Agreed?
9. **No dead ends versus the rescue deals.** What happens when the player has already given away profit share, has no equipment left to sell, and goes broke again? Can the investor's share stack up to 100%? Is the share permanent or can it be bought back?
10. **"Winnable" with no ending.** PLAYER says winnable. Level 5 is endless and there is no game over. Is reaching Level 5 the win, and does it get an ending moment?

## B. The clock

11. **Game years fly by.** At 1x a year lasts 96 seconds. Reaching Level 5 in 3 hours at 1x is about 112 game years, less whatever time is spent paused in editors. A 12-week supplier contract lasts 24 seconds. The 8-week bankruptcy countdown lasts 16 seconds at 1x and 4 seconds at 4x. Is that the feel you want, or should a week take longer, or should the pacing targets count paused editor time too?
12. **Pacing at 2x and 4x.** The targets are stated for 1x. A player on 4x would reach Level 2 in under 3 minutes. Acceptable, or should progress depend on goals that speed alone cannot rush?

## C. Things that clash with the rules or the audience

13. **Brand colour as the interface accent.** The interface is navy and charcoal. A player who picks navy, black or dark grey gets an unreadable accent. Options: limit the palette to colours that work, or let them pick anything and brighten the accent automatically for the interface only. Which? And which of the two brand colours is the accent?
14. **Typed names.** A free-text brand name and slogan let a player type a real car brand or something rude, and the design says no real brands. Options: free typing with a block list, or building the name from word lists only. Which?
15. **Two different lists of eight.** Car ratings are Performance, Handling, Comfort, Safety, Reliability, Efficiency, Utility, Style. Brand focus areas are Speed, Safety, Eco, Luxury, Tough, Value, Style, Reliability. They overlap but do not match, and ads use the first list while brands use the second. For a 10-year-old this is easy to confuse. Keep both lists, or make the focus areas the same eight words as the ratings?
16. **Too many similar meters.** The design names awareness, reputation, hype, loyalty, Identity, brand prestige, brand value and brand level. Reputation and awareness are tracked per buyer group and per region, which is 8 x 4 = 32 pairs of numbers. Which of these does the player actually see, and may the rest be merged?
17. **Screen density.** At 800x450 with 14-pixel text and 44-pixel touch targets, a screen holds roughly eight rows of controls. Screens like the Car Designer (10 slots, 7 styling options, 8 ratings, 5 stats) will have to be split into tabs or steps. Flagging so it is expected, not a surprise.
18. **Sound.** The dyno plays an engine sound, but the design says nothing else about audio. Is there music and are there interface sounds? Browsers block sound until the first click, and portals expect a mute button.

## D. Gaps that need an answer before the matching system is built

19. **Which portal, and how does the game earn money?** This decides the SDK, the save system, ad breaks (which must pause the game) and the upload format. The design mentions neither ads nor purchases.
20. **Level goals.** Each level has "3 or 4 visible goals" but none are listed. Shall I propose them for your approval?
21. **Unlock schedule.** Nine body types and eight marketing channels "unlock over time", but only a few are tied to a level (supercars at 5, flyers at 1, TV at 3, motorsport and auto shows at 4). Shall I propose the rest?
22. **Level 1 without a factory.** Cars are "hand-built". How many per week, and do supplier lead times apply? The first sale has to happen inside two minutes, so the guided build needs parts to arrive instantly.
23. **Rivals before Level 3.** Rivals "compete directly" from Level 3. Are they visible but harmless before that, or absent?
24. **Features named but never described.** Events, test track, dealerships, regulations, recalls, concept cars, awards night, brand museum, endless challenges, extra production lines. Each needs a paragraph of design before it is built. They are all Level 2 or later, so this does not block the first sessions.
25. **Focus areas and research.** Focus areas make "matching research cheaper", but there are eight focus areas and seven research branches with different names. Value and Tough have no obvious branch. Shall I propose a mapping?
26. **Electric and hybrid cars in the part slots.** Does an electric car still have a gearbox slot? Does a hybrid carry an engine and a motor and battery in the one slot?
27. **Imperial units.** In imperial the acceleration figure becomes 0-60 mph, which is a slightly different test from 0-100 km/h, not a conversion. Fine to show 0-60 mph as its own number?
