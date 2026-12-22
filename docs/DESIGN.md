# DESIGN

Revision 5. Rewritten in session 2 from the owner's answers in `docs/QUESTIONS.md` and the Playgama Game Requirements, updated in session 3 with the answers to questions S1 to S12, in session 6 with the Test Track and reviews, in session 7 with the overdraft, rescue deals and investor grant, and in session 8 with every remaining phase (the "As built (session 8)" notes). Where this document and the Playgama requirements disagree, the requirements win and this document must be corrected.

## GAME

Title: Redline Dynasty. A single-player tycoon game built for Playgama. The player founds a car brand in a one-car garage and grows it into a global icon: designing the brand, designing and engineering cars, sourcing or making parts, running a factory, marketing, and out-competing rival brands.

The title shown in the game always matches the title in the Playgama publication request. It is kept in one constant in the strings file.

The game was called Brand New Motors until 0.17.2; the owner asked for a cooler name in session 8. Its badge is a rev counter with the needle in the red, under a crown.

Besides Playgama, the game exists as an installable desktop app for Windows and Mac (0.18.0), for giving to people directly. It is the same game with no ads, its own save file, and three extra controls: Quit on the home screen, and Full screen and Save and quit in Settings. Those never appear on Playgama.

## PLAYER

It must be readable and winnable by a 10-year-old and still interesting to a 15-year-old. The audience is 13 and over, so nothing babyish: think cool workshop, not toy box. Content stays within PEGI 12: no real brands or names, nothing violent beyond a cartoon crash-test dummy, no politics, governments or religion, and no gambling.

## PILLARS

1. It is MY brand. The player's logo, colours and name appear everywhere: on cars, the factory, ads, and as the interface accent colour.
2. Every number has a reason. Any rating can be tapped to see what raises and lowers it, one plain sentence each.
3. Depth arrives in layers. New systems unlock by brand level, never all at once.
4. No dead ends. Mistakes cost money and reputation, never the save.

## PLATFORM

The game runs on Playgama through its Bridge SDK from the first build, on desktop and on mobile in both orientations. English is the only language for now, and the language is taken only from the Bridge.

It earns from ads only. There are no purchases, leaderboards, multiplayer or sign-in, and none are declared in the publication request.

Interstitial ads are requested at three natural pauses: when the year-end report closes, after a level-up celebration closes, and after a launch review closes. They are never requested during the guided first build or in the middle of designing. The Bridge decides how often an ad actually shows, and the game adds no timers of its own.

There is one rewarded offer, an investor grant on the year-end report. Its button says that an ad will play and what the reward is. It is hidden where rewarded ads are not supported, the player can always decline it, and it pays out only when the ad is watched to the end.

An interstitial never directly follows a rewarded ad. On a year-end report where the player has just opened the rewarded ad, watched to the end or closed early, no interstitial is requested when the report closes. If a brand levels up in the same week the year ends, the celebration comes first and the report second, with one ad break after the report.

Time, input and sound stop during every full-screen ad and resume where they were.

## TIME

One tick is one week. 4 weeks make a month, 48 weeks make a year. Speeds: pause, 1x (one week every 8 seconds, so a game year takes about 6.5 minutes), 2x (4 seconds per week) and 4x (2 seconds per week). 4x unlocks at Level 2. (Until session 8, 1x was a week every 5 seconds; the owner found the weeks went by too fast.) A new game starts paused, and putting the first car on sale starts the clock. Every start opens on the home screen with time stopped, and Continue returns to the garage paused. Time also pauses automatically while an editor or an event is open, while the platform pauses the game, while an ad is open, and while the page is hidden.

A full run to Level 5 spans roughly 40 game years.

## CAR

A car has 10 part slots: chassis, body, powertrain, gearbox, suspension, brakes, tyres, interior, safety kit, tech pack. On top sits cosmetic styling: paint, wheels, lights, grille, spoiler, decals, badge position.

The powertrain slot holds one of three things:

- an engine;
- a hybrid unit, which is an engine design plus a hybrid pack size, built as one item in the Engine Workshop;
- an electric unit, which is a motor and a battery.

Engines and hybrid units use the gearbox slot. For an electric car the gearbox slot is filled and locked by the motor's single-speed drive unit, with one line explaining why.

Every car gets 8 ratings from 0 to 100, worked out from its parts and shape: Performance, Handling, Comfort, Safety, Reliability, Efficiency, Utility, Style. It also shows real-feeling numbers: top speed, acceleration time, fuel use or range, weight, build cost.

Body types unlock by level: hatchback, pickup and sports coupe at Level 1; city car, sedan and SUV at Level 2; van and convertible at Level 3; supercar at Level 5.

The car is drawn side-on by one function, `renderCar`, which every screen uses. Its shape comes from eleven numbers (length, wheelbase, height, ground clearance, bonnet length and slope, windscreen rake, roofline, tail, wheel size, wheel arch size), and each body type is a preset plus the range each number may move in. Styling adds paint (solid, metallic or two-tone, from 20 colours plus the two brand colours), 10 wheel designs, 6 headlights, 6 tail lights, 8 grilles, spoilers, roof racks, stripes and decals, with the brand's logo as a chrome badge on the nose.

Ratings come from a model simple enough to explain: weight is the shell plus every part; drag comes from frontal area and how sleek the shape is; top speed, acceleration and fuel use follow from power, weight, drag, gearbox and tyres; parts add or take points directly. Every rating's "why" compares the car with an ordinary one, part by part and shape by shape, and names the top three boosts and top three drags. Combinations that do not work are shown as hints, and the serious ones (an engine too big for the bay, a car too heavy for its chassis) stop the car being built.

Up to 24 designs can be saved, named, duplicated and compared side by side.

Units are metric by default, with imperial as a setting. The game never reads the browser's locale. Metric shows 0-100 km/h and litres per 100 km. Imperial shows 0-60 mph as its own number from the same acceleration model, and fuel use in miles per gallon (US gallons).

## MAKE OR BUY

Any part can be bought. Engines, bodies and chassis can also be made in-house (gearboxes and interiors later, through research). In-house costs more up front (research, tooling) but less per car, gives unique stats, and earns a Reputation bonus named Prestige. Suspension, tyres, brakes, safety kit and tech pack are always bought. Chassis and Materials tier 2 unlocks a tuning slider (comfort to handling) on any fitted suspension.

Materials: steel, aluminium, carbon fibre, plastics and chips, with battery cells joining the list when hybrids unlock. In-house parts consume materials.

Before Level 3, materials have fixed standard prices, shown as one materials line in a part's unit cost. At Level 3 the materials market opens: prices start to drift weekly from those standard prices, supplier prices loosely follow them, and buying ahead becomes possible. Materials can be bought ahead but never sold back, so this never becomes a trading game.

As built (session 8):

- Six materials: steel, aluminium, carbon fibre, plastics, chips and battery cells. Every bought part has a main material (aluminium and carbon parts by name, glass fibre as plastics, tyres, trim and safety kit as plastics, electrics as chips, hybrid and electric units as cells, everything else steel).
- From Level 3 each price moves every week by up to 2.5% (3.5% for carbon and cells), pulled back towards its standard price, and kept between 70% and 140% of it. 45% of a bought part's price follows its material. The Parts screen shows each price, whether it rose or fell over the last month, and the stock held.
- Buying ahead: 10,000 worth of a material (at standard prices) at a time, at today's price, up to 200,000 a material. Stock covers the material inside in-house parts: when they are paid for, the market price of the covered material is refunded until the stock runs out. Stock is never sold back.
- In-house bodies and chassis open with Chassis and materials research tier 3 at Level 3, in the body shop on the Parts screen: a chassis or a set of body panels, in steel, aluminium or carbon fibre, at three qualities (standard, fine, master; each step adds a point to its strengths and to Reliability). Tooling up costs 25,000 (steel), 40,000 (aluminium) or 65,000 (carbon), plus 30% for each quality step. An in-house part costs well under a comparable bought one, 60% of its cost is material and follows the market, and every sale earns Prestige like an in-house engine. Once tooled, it appears in the Car Designer's part list, marked In-house. The first car sold with an in-house body or chassis meets the Level 3 goal.

## SUPPLIERS

At Level 1 parts come from the local parts shop and arrive instantly.

From Level 2 there are about 12 invented suppliers, each with a speciality, price level, quality level, on-time reliability, lead time, and a relationship level (0 to 5 stars) that grows with orders and unlocks discounts and exclusive parts. Delivery times begin here. Spot buying is flexible but pricey. Contracts of 24, 48 or 96 weeks are cheaper and carry a penalty for cancelling.

As built (session 8): twelve suppliers. Brindlewick, the local shop, sells a bit of everything from Level 1. At Level 2 eight specialists open: Dunmere (chassis and panels), Orrowby (engines), Halverd (gearboxes), Quillmore (suspension), Marrowcote (brakes), Grippwell (tyres), Tessaly (interior and safety) and Sparrowline (electrics). Tamberlyn (carbon fibre) and Velloran (battery cells for hybrid and electric units) open at Level 3, and Kestrine (performance engines, gearboxes and brakes) at Level 4. Each part in the catalogue is made by one of them, so choosing a part chooses its supplier; a supplier's price level and quality are shown on its card.

- Stars: everything spent with a supplier counts, from the first hand-built car. Stars arrive at 4,000, 15,000, 45,000, 120,000 and 300,000 spent, and each takes 1.5% off that supplier's parts. At three stars the supplier sells its exclusive part (one each for the eight Level 2 specialists).
- Contracts: 24, 48 or 96 weeks for 5%, 8% or 12% off. A contract expects at least 500 a week spent with that supplier and charges any shortfall, and cancelling early costs 250 for every week left. Contracts open at Level 2.
- Deliveries: factory deliveries are due the week after they are ordered. Each supplier is on time 93% to 99% of the time; a late delivery arrives a week later, and a contract makes late deliveries three times rarer. Automatic reordering keeps two weeks of parts, enough to ride out one late delivery. Lead time is expressed through this on-time rate rather than as longer delivery times. Hand-built cars in the garage still get their parts the same day.
- Discounts lower what the brand actually pays for parts, in the garage and the factory. The catalogue price and the car's listed build cost stay as they are, so ratings, price limits and reviews do not move with a deal.

## ENGINE WORKSHOP

Opens at Level 2, from the Parts screen and from the engine list in the Car Designer. The player designs engines: fuel type (petrol, diesel, hybrid, electric), layout and cylinder count (3, 4, 6, 8, 12), size in litres, turbo or supercharger, block material, an economy-to-power tuning slider, and build quality. Outputs: power, torque, weight, fuel use, reliability, smoothness, cost. Pushing an engine harder lowers its reliability.

Hybrid and electric show as locked cards that say what unlocks them, until the Electric research branch reaches the matching tier. A hybrid design is an engine design plus a hybrid pack size. Electric designs use motor power, battery size, range and charge speed.

A dyno test sweeps a rev counter, draws the power and torque curves, and plays a recorded engine loop for that engine's family, pitched up and down with the revs. No sound is ever generated in code. After each run a coach names the engine's biggest weakness in one sentence and what would fix it.

Working each litre harder raises strain, and strain above a comfortable level costs Reliability. The brand's tech level, a simple number for now, caps how much power a litre can make. Research will raise it.

Tooling up an engine is a one-off payment. A saved engine can go in any car it physically fits. A variant of an engine the brand already makes (same fuel, layout, cylinder count and block, and a similar size) costs about a third of the tooling. Each engine uses materials at standard prices. The workshop compares the design with the cheapest supplier engine of similar power and says after how many cars in-house becomes cheaper. A car with an in-house engine earns a small Prestige bonus to Reputation on every sale, and the engine is named on the car's parts list.

Not built yet: hybrid and electric units can be designed once their level is reached, but cannot be fitted to cars.

## BRAND

A brand has a name, a slogan, a logo built in a layered logo maker, two brand colours, and two focus areas chosen from: Speed, Safety, Eco, Luxury, Tough, Value, Style, Reliability. Portside is always the home region.

The game never asks for any of this before play. It opens with a randomly generated brand name and badge already in place, with the two brand colours taken from that badge. An edit button on the garage sign renames the brand or rerolls the badge. After the first sale the mechanic invites the player into the Brand Studio to choose two focus areas, a slogan, colours and a proper logo. Doing so is a Level 1 goal.

The logo is stored as data and drawn by one function, `renderLogo`, which every screen uses. It draws at any size in three ways: full colour, a single colour, and an embossed chrome badge for cars. A logo has up to eight layers (five until the owner asked for more options in session 8): one badge shape (26 to choose from), one or two emblems (63 drawn pictures and the 26 letters), up to two lines of text on a straight or curved line (up to 12 characters each, in wide, bold or classic lettering), and up to four accent shapes (22, some drawn behind the badge, such as wings, crossed flags or a halo). The shape can carry a pattern in a second colour (split, diagonal, top or middle band, stripes, pinstripe, chequer, carbon, sunburst, rings), and the shape and each emblem an outline (none, thin, normal, thick) in any colour. The whole badge has a finish: flat, gloss (a domed highlight), metal (a lit fill and bevel) or enamel (gloss with a silver rim). Each layer can be moved, resized, turned, recoloured and reordered. A layer takes one of eight colours: the two brand colours, deep shades of each, light, dark, gold and silver, so every logo stays in the brand's colours. The logo maker splits each layer's controls into Look and Place tabs, and has undo, redo and a Surprise me button.

Names and slogans can also come from a generator that combines invented name parts.

While changes are free, the sign's edit button opens a quick dialog to rename the brand or reroll the badge, with the full Brand Studio one tap further. The studio is always reachable from the hub. Its focus tab stays locked until the first car is sold.

Colours come from a curated palette of about 24, dark ones included. The first brand colour is the interface accent. For the interface only, it is brightened automatically when its contrast against the background is too low. Cars, the logo and the factory always show the true colour.

Renaming, rerolling the badge and editing the logo, colours or slogan are all free during Level 1. From Level 2 the edit button on the garage sign opens the Brand Studio, and any of those changes costs the same rebrand fee and a small Awareness loss.

Focus areas give no bonus until chosen. Once chosen, each one makes matching research cheaper and matching buyers keener. One focus area can be swapped at most once per game year, for cash and half the Identity score.

The Brand Card sums the brand up: logo, name, slogan, colours, focus areas, founding year, and the three brand meters.

Ratings describe a car. Focus areas describe a brand promise. The link is shown wherever a focus area appears:

| Focus area | Measured by | Research discount |
| --- | --- | --- |
| Speed | Performance and Handling | 20% off Engines |
| Safety | Safety | 20% off Safety |
| Eco | Efficiency | 20% off Electric |
| Luxury | Comfort | 20% off Comfort and Tech |
| Tough | Utility | 20% off Chassis and Materials |
| Style | Style | 20% off Design |
| Reliability | Reliability | 10% off Engines and 10% off Manufacturing |
| Value | Price compared with similar cars | 20% off Manufacturing |

Typed text (brand name, slogan, model names, engine names) is free typing with block lists for rude words and real car makers. A blocked entry gets a friendly message and a suggested alternative. Brand, model and engine names are limited to 16 characters. Slogans can be up to 40. Nothing typed is ever shared with other players.

## BRAND METERS

The player sees three brand meters:

- Awareness: how many people know the brand. Simulated per buyer group and region.
- Reputation: what they think of it. Simulated per buyer group only. Loyalty is part of Reputation, not a separate number. Prestige is a named Reputation bonus earned by in-house parts, not a meter.
- Identity: how clearly the brand stands for its focus areas. Building cars that fit the focus grows Identity. Cars that contradict it confuse fans and lower it. The higher the Identity, the faster Reputation grows with buyer groups that care about the brand's focus areas.

Awareness and Reputation each show one overall number, with a breakdown by buyer group.

Hype exists only on an upcoming model's launch card. It boosts the new model's sales for about its first 12 weeks, fading week by week, and a share of it turns into lasting Awareness. Brand value is one money figure on the Money screen, used for the loan size, share buy-back prices and the Brand Rankings.

## BUYERS, REGIONS, RIVALS

Eight buyer groups: Families, City Commuters, Thrill Seekers, Adventurers, Eco Fans, Executives, First-Timers, Work Crews. Each has a budget band and three ratings it cares about most. Eco Fans care about Efficiency from Level 1, so Eco play exists from the start through small engines, light bodies and sleek shapes.

Four invented regions open one at a time, never two at once:

1. Portside (home, small), from the start.
2. Highlands (rugged), at Level 3.
3. Metro Bay (rich, eco-minded), at Level 4.
4. Sunreach (huge, price-sensitive), once the player has three dealerships in Metro Bay.

Six invented rival brands with distinct personalities launch cars over time. Before Level 3 they are visible but harmless: they appear in the yearly Brand Rankings and the news feed, and sell only in regions the player has not entered. Until then, Portside buyers compare the player's cars with a used-car baseline. At Level 3 an event announces that the big brands have noticed the player. From then on rivals sell in Portside and Highlands, compete directly, and react to the player's prices.

A group's interest in a car comes from how well its three favourite ratings fit, compared with a used car, and from the price compared with what that fit is worth to them inside their budget. How many actually buy also depends on how many have heard of the brand (Awareness, plus a few passers-by) and what they think of it (Reputation). The pricing screen shows this as one Buyer Verdict card per group: a thumbs level, buyers a month, and one line of reason.

Weekly sales of each model come from how well its ratings fit each group, price fit, Awareness, Reputation, launch hype during about its first 12 weeks, dealer coverage, and how it compares with rival cars or the used-car baseline.

As built (session 8):

- Regions. Portside is home: the garage and factory sell there without dealerships. Each other region has its own number of buyers in each group each month and a budget multiplier: the Highlands (49 buyers a month, heavy on Adventurers and Work Crews, budgets as Portside), Metro Bay (85, many Commuters, Eco Fans and Executives, budgets 1.3 times Portside's) and Sunreach (150, budgets 0.8 times). Awareness is kept per region and group; Reputation stays per group, shared by every region. Flyers only reach Portside; the Ad Maker asks which region once there is more than one.
- Dealerships. The brand sells in a region only through dealerships there: one reaches 55% of its buyers, two 80%, three all of them, and four or five a little more (108% and 115%, from the wider network). They cost 60,000 (Highlands), 150,000 (Metro Bay) and 90,000 (Sunreach) to set up, with 900, 2,000 and 1,400 a week of upkeep each. Closing one mothballs it: no upkeep, and it reopens for half its price. The first dealership in a region introduces the brand there (Awareness starts at the floor).
- Orders and cars sold are counted by region, so the Highlands sales goal and the all-regions goal count real sales. Each week the new orders are taken from every region in turn, so a full waiting list never shuts one region out.
- Rivals. Each rival's cars suit a few buyer groups (starting between 52 and 58 out of 100) and improve by about a point a year, up to 82. Before Level 3 they only appear in the news (new cars every 40 to 70 weeks) and the rankings. From Level 3 they compete in Portside and the Highlands, and from Level 4 everywhere: a group no longer compares a new car with a used one (34), but with a bar raised halfway from a used car to the best rival car for it. A strong rival also makes buyers expect up to 12% off. Rivals react to prices: when the brand's cars average below 85% of what their keenest buyers think they are worth, a price war grows each month in that region (up to 10% more off), and fades when the brand stops undercutting. The price screen names the rival a group would rather buy from.
- Brand Rankings. Every year end, the seven brands are ranked by brand value. Rival brand values start between 70,000 and 150,000. At every year end each rival moves 18% of the way towards a ceiling set by the brand's level (the leader's ceiling is 300,000 at Level 1, 700,000 at Level 2, 1,000,000 at Level 3, 4,500,000 at Level 4 and 8,000,000 at Level 5; the others reach 55% to 88% of it), with a small wobble from year to year. The big brands grow as the player does, so first place is a race that can be won, and lost again. Finishing a year in the top three counts for the Level 3 goal only at Level 3 or above, and first place for the Level 4 goal only at Level 4 or above. The Market screen's Rankings tab shows the latest table and the brand's best place.
- Models on sale at once: 2 at Level 1, 3 at Level 2, 4 at Level 3, 6 at Level 4 and 8 at Level 5.

## FACTORY

Level 1 has no factory. Cars are hand-built to order: one per week, rising to two with better tools and three with a first helper. Buyers pay on order, parts are bought at shop prices when the build starts, and the car is delivered the same week. Buyers wait up to five weeks. Two models can be on sale at once at Level 1 (more at later levels, see Buyers, Regions, Rivals). The first model's first order comes from a neighbour straight away, so the first sale is never left to chance. Rent starts with the first model; until the overdraft exists, the landlord waits when the till is empty.

From Level 2 the player can set up a production line for 30,000, leased at 800 a week. A model pointed at a line is built there and sold from finished stock; a model on no line is still hand-built in the garage.

A line has five stations: body shop, paint, powertrain, assembly, inspection. Each has a machine level from 1 to 5 (3, 5, 8, 11 or 15 cars a week) and is crewed by one to five workers, each handling 3 cars a week, or by robots. A station builds as fast as the lower of its machines and its crew; robots run the machines 1.4 times faster than their rating. The line builds as fast as its slowest station, which the screen marks and the factory scene lights up, with a queue of cars behind it. The player sets a weekly target from 0 to 21; the line builds the lower of the target and its slowest station.

Costs: station upgrades 8,000, 20,000, 50,000 and 120,000; hiring 600; wages 340 a week at a level 1 station, plus half again for each level above; robots 60,000 a station, with upkeep of 250 a week per station level; crew training in three steps of 5,000, 12,000 and 30,000.

Quality: each of the four build stations lets faults through (fewer with training, far fewer with robots), and inspection catches a share of them, more at higher levels and with robots. Faulty cars that reach buyers come back under warranty within six months: each claim costs 14% of the car's build cost and a little Reputation with every buyer group, and the news says how many came back and what it cost. Months without claims earn a good-news line. Each model also carries a hidden-faults share, set when it is launched from the Test Track (see below); it adds to the line's fault rate. Cars launched at Level 1 carry none.

Parts: each line keeps a stock of the ten part slots for its model. One car uses one of each. Parts ordered arrive the following week. Auto-reorder, on by default, keeps about one and a half weeks of parts on hand and on the way; the player can switch it off and order by hand. A line that runs out of any part stops, and the news says which part. With an empty till, suppliers still send parts on account for up to three waiting buyers.

Switching a line to another model costs 6,000 of tooling and two weeks of downtime (the first model takes one week to set up). Parts the new model cannot use are returned for half their price.

Finished cars wait in the yard: four are stored free, each extra car costs 60 a week, and the yard holds 60. Orders the line cannot fill wait up to four weeks, at most 40 per model, then go elsewhere, costing a little Reputation. Stock of a model taken off sale goes to a trader at 70% of its cost.

Each week the factory writes a short report: built, sold, in stock, waiting, lost, storage and warranty costs, the slowest station, and one suggestion.

The factory supports up to three production lines. The second (400,000) and third (900,000) can be bought from Level 4. A bigger plant has bigger bills: the second line's lease is 5,000 a week and the third's 10,000 (changed in session 8 with the money fix, when they were 800 like the first).

Factory sales move Reputation and Awareness less per car than hand-built ones, but every buyer group hears a share of each sale.

## TEST TRACK AND REVIEWS

Opens at Level 2, as a door on the hub. From then on a new car is not put on sale directly: the price screen builds one prototype (1,000 plus the car's build cost), which goes to the track. The track holds one prototype at a time. Cars launched at Level 1 stay as they are, with no review.

Every new design hides faults: usually one or two, up to six. Before any test the engineers say how many to expect (one or two, a few, plenty) and why: low Reliability, the orange hints in the designer and a brand-new in-house engine each add to the list, and high Reliability shortens it. Which faults they are is decided when the prototype is built, with weak areas of the car more likely to hide one.

Five tests each hunt one kind of fault: brake test (400, one week), handling course (500, one week), endurance run (900, two weeks), rough road (500, one week) and crash test with a cartoon dummy (1,400, one week). Tests run one after another while time runs, and can be booked one at a time or all together. A finished test shows a measured result (stopping distance, lap time, distance covered, ride score, safety stars) and every fault of its kind. There are 20 faults, four per test, each minor, medium or serious.

A found fault can be fixed on the spot for 500, 1,300 or 2,800. The player may launch at any time. Whatever was not found and fixed goes on sale with the car: a minor fault affects about 1 car in 50, a medium one 1 in 25, a serious one 1 in 14. Those cars come back as warranty claims, whether the car is line-built or hand-built later. A prototype can also be scrapped; the design stays in the Car Designer and the money is gone.

Launch day is a short reveal: the car under a dust sheet, one tap to pull it off. Then the motoring magazine, Portside Driver, publishes its road test with a score out of 10:

- The car itself, from 1 to 10: a blend of its three best ratings (40%) and the average of all eight (60%). An ordinary car scores about 4.5, a well-chosen Level 2 car about 7.
- The price: half a point for a bargain, 0.7 off for a steep price, judged against what the buyers who value the car most think it is worth.
- Faults left in the car: the road tester always meets a serious one, usually a medium one and sometimes a minor one. Each costs 1.4, 0.8 or 0.4.
- Properly tested: 0.3 extra when all five tests were run and nothing was left to fix.

The review page names the car's best and worst rating, any fault the tester met, the price verdict, and shows how the score adds up. Every review is kept as a cutting in the Press tab of the Test Track.

A review moves the brand. For twelve weeks the car gets more buyers (or fewer) the further the score is from 5.5, fading week by week: this is the launch hype described under Brand Meters. A good score also lifts Awareness with every buyer group at once, and Reputation moves 0.9 points with every group for each point above or below 6.

An interstitial ad is requested when the review closes.

The road tester's portrait sits beside the review's title. The crash-test dummy rides the crash test row: cheerful after a good crash test, dizzy after a bad one.

## MARKETING AND REPUTATION

Channels unlock by level: flyers at Level 1; radio and billboards at Level 2; magazines and TV at Level 3; online creators, motorsport team and auto show at Level 4.

An Ad Maker asks for a target group, a message (one of the 8 ratings) and a tone. Ads that match the car's real strengths work best, and ads that overclaim backfire in reviews. From Level 2 a motoring magazine scores every new car out of 10 with a generated review (see Test Track and Reviews).

As built (session 8): flyers stay a one-button buy (220 for four weeks of a little Awareness with everyone in Portside). Every other channel goes through the Ad Maker, four steps with at most eight choices on screen: the car (any model on sale), the target buyer group, the message (one of the eight ratings, each marked as a real strength, fair, or an overclaim for that car) and the tone. The whole campaign is paid up front. Up to three campaigns run at once, one per channel.

| Channel | Opens | Cost | Weeks | What it is good at |
| --- | --- | --- | --- | --- |
| Radio | Level 2 | 900 a week | 4 | Reaching one group |
| Billboards | Level 2 | 1,300 a week | 6 | A little with everyone |
| Magazines | Level 3 | 2,600 a week | 4 | One group, plus a little Reputation with it |
| TV | Level 3 | 6,500 a week | 4 | A lot of Awareness |
| Online creators | Level 4 | 4,200 a week | 6 | One group, plus Identity when the message is a real strength |

Each week an ad adds Awareness with its target group and a share with every other group. It works 30% better when the message is a real strength (the car's rating is 60 or more) and 30% worse when it overclaims (below 45), 25% better when the message is one of the target group's three favourite ratings, and 20% worse when it is not. Tones: honest (plain, small backlash), bold (20% more reach, bigger backlash) and fun (10% more reach, spreads further beyond the target).

Overclaiming backfires twice. While the ad runs, the target group's Reputation drops every week. And the press remembers for 36 weeks: a car launched from the Test Track in that time that is also weak at the claimed rating loses 0.8 points in its review for each such claim (at most two), and the review says so.

The yearly awards night starts at Level 4.

## RESEARCH AND STAFF

Research opens at Level 2. Seven branches with five tiers each: Engines, Electric, Chassis and Materials, Safety, Comfort and Tech, Manufacturing, Design.

The Electric branch opens with the others. Its first tier is energy-saving technology that improves the Efficiency of any engine. Its second tier, available from Level 3, unlocks hybrids. Its third tier, available from Level 4, unlocks full electric.

As built (session 8): the lab works on one project at a time, paid for when it starts. Tiers 1 and 2 open at Level 2, tier 3 at Level 3, tier 4 at Level 4 and tier 5 at Level 5. They cost 10,000, 25,000, 60,000, 140,000 and 300,000 and take 6, 10, 16, 24 and 32 weeks. A focus area takes its discount off the matching branch, as in the Brand table. A project can be stopped, but the money spent is gone.

What each branch does:

- Engines: every tier raises the tech level by one, so in-house engines can make more power per litre.
- Electric: tier 1 adds 4 Efficiency to every car; tier 2 unlocks hybrid units (from Level 3); tier 3 unlocks full electric units (from Level 4); tier 4 makes battery cells 20% cheaper; tier 5 adds 15% range and 3 more Efficiency.
- Chassis and materials: tier 1 makes every shell 4% lighter; tier 2 adds 3 Handling and 3 Comfort; tier 3 unlocks in-house bodies and chassis (from Level 3); tier 4 another 4% lighter; tier 5 adds 4 Safety and 4 Utility.
- Safety: 4 Safety on every car per tier.
- Comfort and tech: 3 Comfort per tier, plus a little Style at tiers 3 and 5.
- Manufacturing: every tier removes 12% of the faults the lines make; tiers 2 and 4 make station upgrades 10% cheaper each.
- Design: 3 Style on every car per tier.

Research bonuses apply to every car the brand makes, old models included, the moment a tier finishes. They are added after the parts and shape, so a rating's "why" list still explains the design itself.

Hybrid and electric units designed in the Engine Workshop can now be fitted to cars once researched. An electric car's gearbox slot holds the motor's single-speed drive unit and cannot be changed; its fuel-use figure is replaced by a range in kilometres (or miles), worked out from the battery, the car's weight and shape, and range research. Battery cells come from Velloran, so a Velloran contract and stars make hybrid and electric units cheaper.

Four teams (Engineering, Design, Factory, Marketing), each with a size and a skill level. Three star-hire slots with perks open at Level 3.

As built (session 8): teams open at Level 2 and live on the Team tab of the Research screen. Each team holds up to five people (1,500 to hire each) and has a skill from 1 to 5. Wages are 450 a week per person at skill 1, plus 30% for every skill level above it, paid with the rent. Training raises the whole team's skill by one for 2,500 per person times the skill being left. Each skill level above 1 makes the team 25% more effective. Per person at skill 1:

- Engineering: research moves 12% faster.
- Design: 0.8 Style on every car (rounded).
- Factory: 3% of line faults removed.
- Marketing: every ad 5% stronger.

Star hires open at Level 3: three seats, eight invented specialists, each with a signing fee (20,000 to 34,000), a weekly wage (1,400 to 2,000) and one perk: research 30% faster (chief engineer), +6 Style (car designer), 25% fewer line faults (production chief), ads 30% stronger (marketing director), every track test a week shorter but never under one (test driver), +0.4 on every review (press officer), +5 Comfort (comfort engineer) or +4 Handling (development driver). Letting a star go ends the perk; the fee is not refunded.

## MONEY

Cash, a weekly profit and loss, a bank loan sized by brand value, and the brand value figure itself.

Brand value is one money figure: 4,000 for each brand level, plus 180 for each point of overall Awareness and Reputation times the brand level, plus 30 weeks of recent average operating profit: what selling cars earns after parts, wages, bills, the buildings' running costs and warranty. Money put into research, equipment, tooling, ads and buying a building does not make the brand worth less. The Money screen shows it, and a tap shows the three parts.

The investor grant is the one rewarded offer. It sits on the year-end report: 1,500 per brand level plus 2% of the year's income, at most 60,000. The button says an ad will play and how much it pays. It is hidden where rewarded ads are not supported, pays out only when the Bridge reports the ad was watched to the end, can be taken once per report, and a report whose grant was taken closes without an interstitial.

The bank loan (from Level 2): up to half the brand value, at least 10,000, in steps of 5,000. It is repaid every week for 96 weeks with 8% on top, taken with the other bills, and can be paid off early (the rest of what is owed, no more). One loan at a time, and none while a rescue is due. It lives on the Money screen.

Bills (rent, wages, the factory lease, warranty repairs, parts) are always paid in full, so an empty till goes below zero rather than leaving a bill unpaid. A hand-built car that sells for more than its parts cost is still built when the till is empty.

Going broke: when cash drops below zero at the end of a week, an event pauses the game and explains a 12-week overdraft. The full explanation appears the first time, and again only if a year has passed since the last overdraft began; a quick dip after that gets a short warning instead. Speed is capped at 1x while cash is negative. The overdraft closes as soon as cash is back at zero or above. If cash is still below zero when the overdraft ends, time stops until the player picks a rescue deal (the choice can be put off, but the calendar will not move until one is taken or money arrives):

- An investor clears the debt and adds a cushion (6,000 per brand level, or a tenth of brand value if that is more), and takes 10% of every profitable week from then on. Losing weeks pay them nothing. This can happen up to three times, 30% in total. A share can be bought back from the Money screen at any time for 1.25 times its share of brand value, at least 15,000.
- Sell equipment: robots, machine upgrades and the second and third lines sell for half what they cost. The first line stays, with level 1 machines and one worker a station. Offered only when the sale would clear the debt.
- Reload the last yearly snapshot, if one exists.
- Back to the garage. This one is always available when no other rescue is. The bank takes the factory and clears the debt, and the player restarts hand-building with a small grant.
  - Kept: the brand, logo, brand level, unlocked regions, research, designs, the museum and most Reputation.
  - The factory is gone and can be leased again at a discount.
  - Dealerships are mothballed. They cost nothing while closed and reopen for half their original price.
  - Weekly fixed costs after the reset are low enough that the player cannot slide straight back into the red: the helper leaves, so only the garage rent remains, and the grant of 3,000 covers a full year of it with no sales at all.
  - The first production line can be set up again for half price, once.

There is no game over screen.

## SPECIAL ORDERS

Added in session 8 at the owner's request (idea B1 in `docs/IDEAS.md`), so that designing a car stays at the centre of the middle of the game. From Level 2, every 8 to 16 weeks (the first about 3 weeks after reaching Level 2) a customer brings a brief. Customers are described, never named (a taxi firm, a driving school, a farm co-op: sixteen of them, two for each buyer group), so no invented company name can match a real one.

- The brief: one rating at a minimum (the group's favourite), or two from Level 3; sometimes (about one in three) a body shape the brand can already build, with one rating. A minimum is 50 to 58 at Level 2, rising to 66 to 74 at Level 5, but never more than 10 points above the brand's best car for that rating, so a brief is always within reach of a better design.
- The batch: about 30% of what the brand's fastest line (or the garage) builds in the delivery time, from 4 cars at Level 2 to 260 at Level 5. The price per car is the middle of the group's budget plus 10% (Level 2) to 18% (Level 5). Delivering the last car pays a bonus of 12% of the order's value and lifts Reputation with that group by 2.
- An offer waits 10 weeks for an answer; two can wait at once. The player answers on the Orders tab of the Market screen: "Choose a car" lists every model on sale against the brief, what each car would earn, and whether it has enough spare cars to finish in time (the best one is picked already); "Turn down" lets it go. One order at a time.
- Delivery takes 12 weeks at Level 2, 14 at Level 3 and 16 at Levels 4 and 5. The order's cars come from what is left once the usual buyers are served, so an order never keeps buyers waiting: to deliver it, the player raises the line's weekly target or upgrades the line (a model built in the garage uses the garage's spare time). Order cars sell at the order's price and count as sales.
- Missing the deadline: the customer keeps what arrived (already paid) and Reputation with the group drops by 1. With three quarters delivered at the deadline, the customer waits 4 more weeks, once.
- The hub's Goals tab shows the order in progress (delivered so far, weeks left, on track or behind) or a nudge when an offer is waiting, with a button to the Orders tab. The advisor names an order the player can take with a car already on sale, ahead of the level goal.

## COMPANY BUILDINGS

Added in session 8 at the owner's request (idea B2, "the money fix"): once a factory runs, cash piled up into the millions with nothing worth buying. Six buildings, each with three levels, bought one level at a time on the Buildings tab of the Money screen. Each card shows a picture that grows with the level, what the current and next level do, the price and the weekly running cost; buying asks first.

| Building | Levels open at | Price | Running cost a week | Effect (level 1 / 2 / 3) |
| --- | --- | --- | --- | --- |
| Design Studio | 2, 3, 4 | 60,000 / 400,000 / 1,500,000 | 200 / 1,000 / 4,000 | +3/+6/+9 Style and +1/+2/+3 Comfort on every car |
| Proving Ground | 2, 3, 4 | 50,000 / 350,000 / 1,200,000 | 150 / 800 / 3,000 | +2/+4/+6 Reliability and +1/+2/+3 Safety on every car |
| Flagship Showroom | 2, 3, 4 | 90,000 / 500,000 / 1,800,000 | 250 / 1,200 / 4,500 | 5% / 10% / 15% more buyers everywhere |
| Wind Tunnel | 3, 4, 5 | 300,000 / 900,000 / 4,000,000 | 800 / 2,500 / 6,000 | +3/+6/+9 Efficiency and +1/+2/+3 Performance on every car |
| Training Academy | 3, 4, 5 | 250,000 / 800,000 / 3,500,000 | 700 / 2,000 / 5,000 | 8% / 16% / 24% fewer faults on the lines |
| Headquarters | 3, 4, 5 | 400,000 / 1,200,000 / 5,000,000 | 1,000 / 3,000 / 7,500 | one more model on sale for each level, and Reputation grows by 0.04 / 0.08 / 0.12 a week with every group, up to 90 |

Running costs are paid with the bills every week and shown as their own line in the books; they count in brand value's operating profit, but the price does not. With the bots playing as sensible players (taking orders and buying buildings when their profit covers the running costs three times over), the levels arrive within about 3% of the weeks they did before, and the cash at the Legend ceremony is 1.1 to 16 million instead of 7 to 35 million. Level 4, with three lines, still earns far more than it can spend; the remaining fix waits for question S13.

## SHOWROOM

Added in session 8 at the owner's request (idea B5), so that from Level 1 children can admire what they made. Every car the brand has ever launched stands in the showroom, one at a time, on a lit turntable in a showroom hall (a glass wall onto the city at night, light rails, banners with the badge in the brand colours, a polished floor, a slow light sweeping across the car). Beside it: the car's name, whether it is still on sale or retired, a Best seller ribbon for the model that sold most, its magazine score, when it was launched, how many sold, its price and what it has taken in sales, its body and engine, and the three ratings it is best at. Arrows, a swipe on touch screens, and a strip of every car move between them; the newest car is shown first. With no car launched yet, the empty stand says the first car will stand there, with a button to the Car Designer.

It opens from the car on the garage lift (tapping it shows that car) and from a button at the top of the hub's Cars tab. Nothing new is saved: it shows the models as they are. The museum (Level 5) is unchanged.

## TROPHY CABINET

Added in session 8 at the owner's request (idea B4). Twenty-four collectable trophies beside the level goals, on four shelves of six, each bronze, silver or gold by how hard it is. They pay nothing, so they never change how fast the brand grows; they are for pride and for players' own goals. Each is won once and kept for good, with the date.

- Garage days: First sale (sell a car); Hundred club (100 sales); Fully kitted (the better tools and the helper); Shape shifter (launch five body shapes); Best seller (1,000 of one model); Spotless (launch a car with every test run and every fault fixed).
- Engineering: Speed demon, Safe haven, Sipper and Head turner (a car on sale with Performance 90, Safety 90, Efficiency 95 or Style 88 or more); Green machine (an electric car on sale); Rave review (a review of 9 or more).
- Business: Millionaire (1,000,000 in the bank); Back in the black (get out of an overdraft); Regular customers (five special orders delivered); Master builder (all six company buildings); On a roll (every monthly target met six months running); Full set (a car of every body shape).
- Glory: On the podium (a top-three race finish); Champions (the championship); Award winner; Clean sweep (all four awards in one year); Ten thousand (10,000 sales); Legend.

Trophies are checked at the end of every week and straight after a launch, a purchase or becoming a Legend. A trophy won brings a message with a button to the cabinet (several at once share one message) and a news line. The cabinet opens from a trophy button on the garage shelves, which shows how many are won; on the shelves themselves the first nine trophies won stand as little cups in their metal, in place of the boxes. In the cabinet a trophy not yet won is a dark shape with what it takes. An older save gets the trophies it already deserves at the next check.

## PROGRESSION

Level 1 Garage Start-up: the garage, Car Designer, Brand Studio, the local parts shop, hand-built cars, Portside buyers, flyers. Body types: hatchback, pickup, sports coupe.

Level 2 Local Maker: factory, test track and reviews, research, Engine Workshop, suppliers and contracts, radio and billboards, 4x speed. Body types: city car, sedan, SUV.

Level 3 National Name: Highlands region, dealerships, rivals compete directly, materials market, in-house bodies and chassis, hybrids (through research), star hires, magazines and TV. Body types: van, convertible.

Level 4 Global Player: Metro Bay and then Sunreach, full electric (through research), online creators, motorsport, auto shows, awards night, regulations from an invented motoring standards board, recalls, a second and third production line.

Level 5 Legend: concept cars, supercars, brand museum, endless challenges.

Each of the first four levels has four visible goals. The numbers are starting values to tune.

- Level 1: sell the first car; give the brand an identity in the Brand Studio; sell 12 cars; save the deposit for a factory unit (50,000, tuned up from 20,000 so that Level 1 lasts about 60 weeks).
- Level 2: build 100 cars on the line; launch a car that scores 7 out of 10 or better; fit an engine of the player's own design to a production car; reach Reputation 40.
- Level 3: sell 2,000 cars in Highlands (tuned up from 500 in session 8, when the bots met it within a year of opening the region); have three models on sale at once; make a body or chassis in-house; finish a year in the top three of the Brand Rankings.
- Level 4: sell cars in all four regions; launch a hybrid or electric car that scores 8 or better; win a motorsport season; finish a year at number one in the Brand Rankings.

Every level mixes volume goals with goals that speed cannot rush.

Reaching Level 5 is the win. It triggers the Legend ceremony, a short ending that tells the brand's story from its real history (first car, best review, biggest seller, awards), then offers to keep playing with endless challenges.

Pacing is tuned in game weeks, with test bots: Level 2 at about week 60, Level 3 at about week 350, Level 4 at about week 950, Level 5 at about week 1,900. Measured at the end of session 8 (tests/bot-late.js, six seeds): Level 3 at weeks 316 to 497, Level 4 at weeks 626 to 769, Level 5 at weeks 672 to 960. Levels 3 and 4 are shorter than the targets, because once the brand reaches a level its business stops growing (its brand value levels off within a year or two), so the goals are met as soon as the new features are bought. Question S13 asks the owner whether to keep the shorter game or add growth at Levels 3 and 4. Week 60 for Level 2 is roughly 10 minutes of real time, because Level 1 is different from later levels: a new player is paused more than half the time (guided build, Brand Studio) and plays mostly at 1x. From Level 2 on, assuming a player spends about 40% of real time paused in editors and averages 1.5x speed, the targets are roughly Level 3 in 35 minutes, Level 4 in 90 minutes and Level 5 in 3 hours.

Features named above but not yet described ( regulations, recalls, motorsport, auto shows, awards night, concept cars, brand museum, endless challenges) each get a paragraph in this document at the start of the phase that builds them, before any code.

## LEVEL 4

As built (session 8). Each of these opens at Level 4.

- Motorsport (Marketing screen): entering the national championship costs 40,000 a season, with a weekly budget of 2,000 (club), 5,000 (serious) or 9,000 (works). The brand races one of its cars on sale against the six rival teams in eight races a year, six weeks apart from week 3. A car's pace is half its Performance, 30% its Handling and 20% its Reliability, plus 5 or 10 for a serious or works budget and 4 for the development driver star hire, plus 3 for each season the team has finished (up to four seasons, so 12), plus up to 10 either way of luck. Rival pace starts at 86 and grows by 1.1 a year until it stops at 104 (4 more for the sporty Ventano). A team in its first season seldom wins: experience is what turns a fast car into a champion, so the title takes a few years. A car can break down (more often the lower its Reliability) and score nothing. Points go 10, 6, 4, 3, 2, 1, 0. Podiums lift Awareness with Thrill Seekers, Executives and First-Timers; winning the season (at the year end) lifts Awareness and Reputation with everyone and meets the Level 4 goal. A team joining mid-season races from the next date. Entry carries over to the next season until the team withdraws.
- Watching a race (added in session 8, idea B3): every race is kept with its full finishing order, and when one is run a message offers to watch it, without stopping the game. The race on screen lasts about 20 seconds: start lights on a gantry in the brand colour, then the seven cars (the player's own car, and the rivals' race cars in their paint) on a scrolling circuit with a grandstand, the camera following the player's car, a lap counter and the player's position. Cars swap places along the way and cross the line in exactly the order the race was run; a car that broke down slows to a stop at the side. It ends with the results, the points and the championship standing, and can be skipped. The season's races can be watched again from the motorsport card. Sounds: `race_start`, `track_passby` when the player overtakes, `crowd_roar` for a podium, `crowd_applause` otherwise.
- The auto show (Marketing screen): in week 24 of every year. A small stand costs 20,000 and a big one 60,000. The car shown brings Awareness with everyone (3 or 6), 1.5 Reputation with every group that rates the car's best rating among its favourites, and 2 Identity.
- Awards night (at every year end): Car of the Year (the best review among cars launched that year, at least 8.2), Greenest Car (Efficiency at least 82), Safest Car (Safety at least 82) and Best Value (a bargain-priced launch that year reviewed at least 7). The bars rise each year after year 8. Every award won adds 3 Awareness and 2 Reputation with everyone. Winners are listed on the Market screen's Rankings tab. Since session 8 (idea B3) the night is a ceremony on a stage, shown before the year-end report: the host welcomes everyone, then opens one envelope per category, and the winner rolls onto the stage, the player's car with confetti and a fanfare, or a rival's car (Car of the Year Ashcombe Royal, Greenest Verdale Electric, Safest Oldfield & Crane, Best Value Brennick Autos) to applause. It ends with the night's winners. It can be skipped, and waits to be seen if the game is closed first.
- The Motoring Standards Board (an invented body, no government): from Level 4, a new minimum rating is announced every 96 weeks (the first about 24 weeks after reaching Level 4) and comes into force 48 weeks after its announcement: Safety 50, Efficiency 45, Safety 58, Efficiency 55, Reliability 55, Safety 65, Efficiency 62. Each model on sale that breaks a rule in force is fined 800 a week and costs 0.1 Reputation with every group a week. Rules show on the Market screen's Regions tab, and the Car Designer warns about a design that falls short of a rule in force or announced. A model's design cannot change, so the fix is a new compliant model.
- Recalls: once a month, a model on sale that has sold cars and has a hidden-fault share of 5% or more forces a choice, once per model. Recalling costs 10% of its build cost for every car sold, cures its faults for future cars and adds 1 Reputation with everyone; keeping quiet costs 3 Reputation with everyone.
- The best review of a hybrid or electric car is recorded for the Level 4 goal.

## LEVEL 5 AND THE LEGEND

As built (session 8).

- Reaching Level 5 is the win. Instead of the usual celebration, the Legend ceremony tells the brand's story in five pages on the awards stage (the host opens it, the cars roll on, the trophy comes out, and confetti falls on the brand's badge on the last page), from its real history: how many years since it began and its first car (drawn); its best-reviewed car and score; its biggest seller, how many cars it sold in all, how many models and in how many regions; its awards, championships and best place in the Brand Rankings; and a closing page. It ends with "Keep building" and a way into the museum. An ad break follows, as after any level-up.
- The brand museum opens from the Brand Card in the Brand Studio at Level 5: every model the brand ever launched (drawn, with its launch date, cars sold and review), the milestones (founding and each level reached) and its trophies (championships and awards). It can replay the ceremony.
- Concept cars: at Level 5 the auto show can show any saved design, on sale or not, as a concept car. Its Awareness and Reputation effects are doubled, and it adds 5 more Identity.
- Supercars unlock at Level 5 (see Car).
- Endless challenges: after the ceremony one challenge at a time appears in the Goals list, each with a reward of 150,000 to 300,000 and 2 Reputation with everyone: sell 3,000 more cars, win another championship, launch a car that scores 9.5, reach Reputation 85, have eight models on sale at once, win three more awards, finish a year at number one again, or run fifteen dealerships. A met challenge pays at once and the next is drawn.

## EVENTS

As built (session 8): from the end of the guided start, a random event happens every 20 to 40 weeks (the first around week 16). The game pauses on a dialog with two or three choices; closing it without choosing takes the last, cautious one. Events the brand has seen least come up first, and each has a level it can happen from and sometimes a condition (a first sale, a factory, engineers on staff). Fourteen events so far: a newspaper interview, a school visit, a find in the shed, a charity rally, a rumour online, a famous driver's post, a flooded yard, a factory open day, a rival poaching an engineer, a trade fair, a film crew, an eco award, restoring one of the brand's first cars, and a charity gala. Choices cost money and move Awareness, Reputation, Identity or staff. A choice that costs nothing can always be taken, even in debt. Rule changes from the motoring standards board are part of Level 4 (see Level 4 below).

## FIRST TWO MINUTES

Changed in session 8 at the owner's request (the first version had no start screen and opened straight in the garage; the owner found the game unintuitive, with no home screen, no intro and no clear objective).

- The home screen opens at every start: the title, the brand's badge, and its newest car (or a showroom car in the brand's colours) lit on a podium, with Start your brand, or Continue (brand, level and year) and New game, plus How to play and Settings. Time never runs on it. A new game over an existing one asks first.
- A new brand begins with the intro: five short illustrated pages, skippable, and shown again from How to play (home screen and Settings). One garage and one big idea (the aim: a legendary motor brand); design cars people want (buyer groups want different things); price it, build it, sell it (press play to run the clock); grow level by level (four goals each, and what each level opens); become a Legend (Level 5; watch your cash).
- Then the guided first build, as before, with a random brand name and badge on the sign: pick a body, an engine and a paint colour, set a price, sell the first car. The guide teaches by doing, one step at a time, with a highlighted target and never a wall of text. Putting the first car on sale starts the clock, the first sale happens within two minutes and gets a celebration, and a returning player never sees the guide again.
- After the guide, the same bar on the hub becomes the advisor: one next step at a time with a button that goes there (open Design, press play, open the Money screen...), worked out from the state and the first unmet level goal (`js/sim/advice.js`). A closed tip stays away until the next step changes.
- The hub's Goals tab opens with the Road to Legend (five stops, the current one lit, and what the next level opens), then this month's targets, then the level goals.
- Every screen explains itself (added in session 8 at the owner's request, so children know what to do in every panel): a ? button in the top bar opens that screen's help, in short sentences and everyday words: what the screen is for, three or four numbered steps, a line for each of its tabs, and one tip. The first time a screen opens after the guided first build, its help opens by itself once; Settings has a switch to turn that off. Which screens have been explained is kept with the settings, so it carries over to a new brand.
- Characters give the game a face (added in session 8 at the owner's request, then widened in 0.15.0 when the owner asked for more faces). The mechanic is called Sam: a cap and overalls in the brand's colours with the badge on the cap, a dry sense of humour. Sam speaks the guide, the advisor, every screen's help (labelled "Sam, your mechanic"), the first-sale celebration and the level-up, and stands by the lift in the garage working a spanner while a car is being built; every tap on Sam brings a different one-liner, every other one about how the brand is doing right now (no car yet, being broke, a factory, half a million in the bank, five trophies, Level 4). The magazine's road tester sits beside every review, happy for a good score and worried for a poor one. The bank manager gives the overdraft warning, introduces the rescue deals and sits on the loan card; the investor stands behind the investor deal, the year-end grant and the shares on the Money screen; the standards board inspector heads the rules card and brings recalls; the crash-test dummy rides the crash test (cheerful after a good one, dizzy after a bad one); the parts shop owner greets the player on the Level 1 Parts screen; each of the eight star hires and the eight buyer groups has a face (buyers smile on the price screen when they like the car); and each random event has someone telling it. Everyone has three moods (neutral, happy, worried), drawn in code until the owner supplies the portraits listed in `docs/ASSETS.md`.

## LEVEL 2 TOUR

Added in session 8 at the owner's request (idea C1 in `docs/IDEAS.md`): Level 2 opens a lot at once (the factory, the Test Track, prototypes), so the mechanic walks the player through a first factory run and a first prototype, teaching by doing like the guided first build at Level 1.

- It starts on the hub once the Level 2 celebration closes, in the same bar as the guide, with the mechanic's face, a label ("Factory tour · 1 of 4", "Test Track tour · 2 of 3"), one short line, a button that goes where the step happens (Open Factory, Press play...) and a glow on the thing to tap.
- Factory tour, four steps: set up the first production line (if the brand cannot afford it yet, the line says how much to save and to keep selling); choose the car the line builds; press play and wait for the first cars off the line; tap the slowest station to see how to speed it up (looking is enough, because speeding a line up means raising every station, which costs more than a first step should).
- Test Track tour, three steps: design a car and build a prototype from the price screen; book the tests; then, as the tests run, press play, fix each problem found, and launch. The launch and the magazine review end the tour.
- Each step ends by itself as soon as the player has done it, so a player who goes ahead on their own skips the steps already done. Scrapping the prototype goes back to building one. The close button skips the whole tour.
- It shows on the hub, the Factory and the Test Track, and on Design and the price screen only while building the first prototype. While the player only has to wait (the line setting up, tests running), it shows just on the hub and the screen where it is happening. On a narrow hub, where the bar would leave too little room for the garage, it leads the Goals tab instead, and the door it names still glows. Money trouble (the overdraft, a rescue) comes before it on the hub.
- The Factory and Test Track help pages do not open by themselves while the tour runs (the ? button still opens them).
- Ads keep to their three natural pauses during the tour: none falls in the middle of a step, because each follows a dialog closing (the Level 2 celebration before the tour begins, the year-end report, the first review after the tour ends).
- A brand saved before the tour: one still at Level 1 gets it; one already at Level 2 starts it and skips what it has done; one past Level 2 never sees it.

## FUN AND RETENTION

Added in session 8 at the owner's request. The game has to give a reason to keep playing at every scale of time:

- Seconds: every sale shows its takings floating up from the cash readout, and on the hub the car that sold drives off the lift and out of the garage; buyers react to a price change at once on the price screen; the car being built sits on the lift.
- Minutes: monthly targets (below), special orders from Level 2, launches and their magazine reviews, random events with a choice, the first sale of each new model.
- A session: the level's four goals, each ticked off with a toast; the year-end report as a natural break that shows what sold and what is next; the advisor always naming the next step.
- Long term: company buildings to save for, the Road to Legend and what each level opens (a factory and the Test Track, then regions and rivals, then motorsport, then the Legend), the Brand Rankings against six rivals, motorsport titles, awards, the museum, and endless challenges after the Legend.

Monthly targets (`js/sim/targets.js`, numbers in `targets` in the balance file): once the first car is sold, every month sets two targets (three from Level 3), chosen from: sell N cars this month (last month's sales plus 15%, at least one more, at least 2), make a profit this month (last month's plus 15%, at least 800 at Level 1 rising to 60,000 at Level 5), raise overall Awareness (by 3 at Level 1 down to 1.5; not offered above 85), and from the factory, build N cars on the line. Each target met pays a cash bonus at once (400 at Level 1, 1,500, 5,000, 15,000 and 40,000 at Level 5). Meeting every target in a month grows a streak that adds 10% to the bonus for each month, up to 50%; missing one resets it. Targets pay cash only, so they never shortcut a level goal (bots reach the levels at the same weeks with and without them).

## SAVING

All saving goes through the Bridge storage module and nothing else. The save lives in a few versioned keys, read in one call at startup before the first frame of gameplay, with a migration path for older versions. Missing or unreadable data is treated as a new player.

The game writes only at meaningful moments: a car launch, a one-off purchase or upgrade, a level-up, a completed goal, a settings change, each year end, before any ad, and when the page is hidden. It never saves on every tick or every action. Routine weekly orders and hand-building a car do not trigger a write on their own. Instead, a background save runs at most once a minute while time is running and something has changed.

One yearly snapshot is kept inside the save for the rescue option.

The save stays compact: designs are stored as their settings, and old history is summarised. The budget is 200 KB in total, measured by a test.

## SOUND

The game has music and sound effects, and every sound is a recorded or produced audio file supplied by the owner, as MP3 with OGG optional alongside.

Music (widened in 0.15.0, when the owner asked for various background tracks): twelve music slots, chosen by where the player is and what is happening. The home screen has its theme; the garage and every screen without its own track play the brand's current tracks, which grow with the level (two garage tracks at Levels 1 and 2, two at Level 3, two at Levels 4 and 5, each pair taking turns); the editors (Car Designer, price screen, Brand Studio, Engine Workshop) have a calmer track; the Test Track has its own; and a race, awards night and the Legend ceremony each bring their own music while they are on, the most important one winning when several are open. Tracks crossfade when the place changes, and a track that is still welcome keeps playing. A missing file falls back to the nearest music that exists, so one missing track never leaves a place silent. Music is fetched only when first needed, after the game is playable. Tracks are songs with real endings: when one ends, the next of its pair starts, or it starts again from the top when it plays alone. Every track is a real recording: the game never makes music in code. The owner approved (0.16.0) using free-licence music Claude finds, and all twelve slots now hold public-domain (CC0) tracks from FreePD, levelled to the same loudness; the owner can replace any of them by dropping in a file. Sound effects and engine loops followed in 0.17.0: every effect and the seven engines are built from public-domain (CC0) recordings (Kenney's packs, OpenGameArt and Freesound), cut, layered and levelled by Claude, never generated. Music and engine loops play through decoded audio buffers so loops have no gap. Every slot is wired from the first build, so a file dropped into the right folder plays without code changes. A slot with no file yet stays silent, which is fine during development: building never waits for audio, but nothing goes to moderation until every sound required so far exists. A mute button sits in the top bar from the first build.

One volume controller owns the master volume. The game is audible only when none of these applies: the player's mute, the platform's mute, a platform pause, an open ad, a hidden page.

## LOOK AND FEEL

Big moments are staged, not listed (0.15.0, at the owner's request for more immersion, excitement and satisfaction): a level-up is a spinning burst of light with a gold medal carrying the new level, Sam's congratulations, and each thing the level opens popping in as a card, under confetti; launch day is a press event, with spotlights sweeping the covered car on its stand, a crowd of photographers with cameras flashing, and pulling the cover off sets off a flash, a sweep of light across the paint and confetti; the magazine's score counts up as its stamp lands; cash rolls to its new value with a green or red glow, and when cars sell on the garage screen, coins fly from the car on the lift to the cash. The garage lives: Sam works at the lift, and the windows show the season (snow in winter, rain in early spring and late autumn, clear skies otherwise). All of it respects the reduced-motion setting.

A dark showroom, chosen by the owner in session 8 in place of the first look (flat art with thick dark outlines on navy), to look polished and premium. Graphite surfaces with hairline edges and soft depth, warm white text, and the player's brand colour as the one accent: on primary buttons (a lit, glossy fill), the active tab's underline, gauges and progress. Type is Archivo: the wide extra-bold cut for titles and signs, the regular cut from regular to bold for everything else. Pictures are lit rather than outlined: cars are shaded like studio renders (a highlight along the shoulder, a horizon reflection on the doors, tinted glass, metal wheels with brake discs, a soft shadow and floor reflection), and scenes use pools of lamp light and polished floors (the garage at night, a daylit factory hall, a dusk proving ground). One consistent icon set, never emoji. A confident, slightly cheeky voice, short sentences, and no jargon without a tooltip.

Cars, logos, the engine drawing and charts are always drawn in code, because the player designs them. Everything else (interface frames and buttons, icons, backgrounds, characters, factory scenery) sits behind named art slots listed in `docs/ASSETS.md`: a first version is drawn in code, and a supplied file replaces it whenever one exists. Files are SVG where possible, with WebP or PNG accepted. Art files never contain words, so translation stays cheap. The game is not submitted until the owner has replaced or refined the art the player sees most, which `docs/ASSETS.md` marks as required.

The game fills the window at every size, shape and orientation, with no bars. Each screen has a wide arrangement and a tall arrangement. Every editor is built as tabs or steps with about eight controls in view at most, and text is never shrunk to fit.

## LATER

Not in the first release. Each of these opens more partner platforms.

- A Russian translation.
- A brand-value leaderboard.
- A share button.
