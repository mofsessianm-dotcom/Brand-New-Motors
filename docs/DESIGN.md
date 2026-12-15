# DESIGN

## GAME

Working title: Garage to Glory (I may rename it). A single-player tycoon game for web game portals. The player founds a car brand in a one-car garage and grows it into a global icon: designing the brand, designing and engineering cars, sourcing or making parts, running a factory, marketing, and out-competing rival brands.

## PLAYER

It must be readable and winnable by a 10-year-old and still interesting to a 15-year-old. The portal audience is 13 and over, so nothing babyish: think cool workshop, not toy box. Content stays within PEGI 12: no real brands, nothing violent beyond a cartoon crash-test dummy.

## PILLARS

1. It is MY brand. The player's logo, colours and name appear everywhere: on cars, the factory, ads, and as the interface accent colour.
2. Every number has a reason. Any rating can be tapped to see what raises and lowers it, one plain sentence each.
3. Depth arrives in layers. New systems unlock by brand level, never all at once.
4. No dead ends. Mistakes cost money and reputation, never the save file.

## TIME

One tick is one week. 4 weeks make a month, 48 weeks make a year. Speeds: pause, 1x (one week every 2 seconds), 2x, 4x. Time pauses automatically while an editor or an event is open.

## CAR

A car has 10 part slots: chassis, body, engine (or motor and battery), gearbox, suspension, brakes, tyres, interior, safety kit, tech pack. On top sits cosmetic styling: paint, wheels, lights, grille, spoiler, decals, badge position.

Every car gets 8 ratings from 0 to 100, worked out from its parts and shape: Performance, Handling, Comfort, Safety, Reliability, Efficiency, Utility, Style. It also shows real-feeling numbers: top speed, 0-100 km/h time, fuel use or range, weight, build cost.

Body types, unlocked over time: city car, hatchback, sedan, SUV, pickup, van, sports coupe, convertible, supercar.

Units are metric or imperial by player setting, defaulting from the player's locale.

## MAKE OR BUY

Any part can be bought from a supplier. Engines, bodies and chassis can also be made in-house (gearboxes and interiors later, through research). In-house costs more up front (research, tooling) but less per car, gives unique stats, and earns a brand prestige bonus. Tyres, brakes, safety kit and tech pack are always bought.

Six materials have prices that drift weekly: steel, aluminium, carbon fibre, plastics, chips, battery cells. In-house parts consume materials, and supplier prices loosely follow them.

## SUPPLIERS

About 12 invented suppliers, each with a speciality, price level, quality level, on-time reliability, lead time, and a relationship level (0 to 5 stars) that grows with orders and unlocks discounts and exclusive parts. Spot buying is flexible but pricey. Contracts of 12, 24 or 48 weeks are cheaper and carry a penalty for cancelling.

## ENGINE WORKSHOP

The player designs engines: fuel type (petrol, diesel, hybrid, electric), layout and cylinder count (3, 4, 6, 8, 12), size in litres, turbo or supercharger, block material, an economy-to-power tuning slider, and build quality. Outputs: power, torque, weight, fuel use, reliability, smoothness, cost. Pushing an engine harder lowers its reliability. Electric designs use motor power, battery size, range and charge speed. A dyno test shows a power curve and plays an engine sound synthesised from the design.

## BRAND

Name, slogan, a logo built in a layered logo maker, two brand colours, a home region, and two focus areas chosen from: Speed, Safety, Eco, Luxury, Tough, Value, Style, Reliability. Focus areas make matching research cheaper and matching buyers keener. Building cars that fit the focus grows an Identity score that boosts loyalty. Cars that contradict it confuse fans.

## BUYERS, REGIONS, RIVALS

Eight buyer groups: Families, City Commuters, Thrill Seekers, Adventurers, Eco Fans, Executives, First-Timers, Work Crews. Each has a budget band and three ratings it cares about most.

Four invented regions, unlocked in order: Portside (home, small), Highlands (rugged), Metro Bay (rich, eco-minded), Sunreach (huge, price-sensitive).

Six invented rival brands with distinct personalities launch cars over time and react to the player's prices.

Weekly sales of each model come from how well its ratings fit each group, price fit, awareness, reputation, hype, dealer coverage, and how it compares with rival cars.

## FACTORY

A production line of five stations: body shop, paint, powertrain, assembly, inspection. Each has a level from 1 to 5 and is staffed by workers or robots. Line output equals the slowest station, and that bottleneck is highlighted. Inspection level and training set the defect rate, which drives warranty costs and reliability reputation. Running out of a part stops the line. An auto-reorder toggle keeps things simple for players who want that.

## MARKETING AND REPUTATION

Channels unlock over time: flyers, radio, billboards, magazines, TV, online creators, motorsport team, auto show. An Ad Maker asks for a target group, a message (one of the 8 ratings) and a tone. Ads that match the car's real strengths work best, and ads that overclaim backfire in reviews. Awareness and reputation are tracked per buyer group and region. A motoring magazine scores every new car out of 10 with a generated review.

## RESEARCH AND STAFF

Seven research branches with five tiers each: Engines, Electric, Chassis and Materials, Safety, Comfort and Tech, Manufacturing, Design. Four teams (Engineering, Design, Factory, Marketing), each with a size and a skill level, plus three star-hire slots with perks.

## MONEY

Cash, a weekly profit and loss, and a bank loan sized by brand value. If cash stays below zero for 8 weeks the player picks a rescue deal: an investor takes a share of profits, sell equipment, or reload the last yearly autosave. There is no game over screen.

## PROGRESSION

Level 1 Garage Start-up: Brand Studio, Car Designer, spot-bought parts, hand-built cars, local buyers, flyers.

Level 2 Local Maker: factory, test track and reviews, research, Engine Workshop, supplier contracts.

Level 3 National Name: Highlands region, dealerships, rivals compete directly, materials market, in-house bodies and chassis, star hires, TV.

Level 4 Global Player: all regions, hybrids and electric, motorsport, auto shows, regulations, recalls, extra production lines.

Level 5 Legend: concept cars, supercars, awards night, brand museum, endless challenges.

Each level has 3 or 4 visible goals. Target pacing at 1x speed: Level 2 in about 10 minutes, Level 3 in about 35, Level 4 in about 90, Level 5 in about 3 hours.

## FIRST TWO MINUTES

The game opens directly in the garage. One panel offers a pre-filled random brand name and three badges, and one click starts the game. A guided build follows: pick a body, an engine and a paint colour, set a price, sell the first car. The first sale happens within two minutes and gets a celebration.

## LOOK AND FEEL

Bold flat vector art with thick dark outlines and soft highlights, all drawn in code as SVG or canvas, with no bitmap art. A deep navy and charcoal interface with the player's own brand colour as the accent. One consistent icon set. A confident, slightly cheeky voice, short sentences, and no jargon without a tooltip.
