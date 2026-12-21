// The six invented rival brands. Names, mottos and car names are in strings.js under rivals.
//   fit:     how well their cars suit each buyer group at the start, 0 to 100 (a used car is 34)
//   growth:  fit points they gain a year, up to fitMax in balance.js
//   home:    the region they come from; they sell everywhere the player has not yet entered, and
//            from Level 3 in Portside and the Highlands too (Level 4: everywhere)
//   value:   their brand value at the start of the game
//   share:   their share of the leader's ceiling (balance.js rivals.valueCeiling): how big they get
export const RIVALS = [
  { id: 'brennick', home: 'sunreach', fit: { first_timers: 52, commuters: 50, families: 44 }, growth: 1.1, value: 80000, share: 0.65 },
  { id: 'oldfield', home: 'portside', fit: { families: 54, commuters: 46, executives: 40 }, growth: 1.0, value: 118000, share: 0.88 },
  { id: 'tarrow', home: 'highlands', fit: { adventurers: 56, work_crews: 56, families: 40 }, growth: 1.0, value: 70000, share: 0.55 },
  { id: 'verdale', home: 'metro_bay', fit: { eco: 56, commuters: 50, first_timers: 44 }, growth: 1.3, value: 75000, share: 0.6 },
  { id: 'ventano', home: 'metro_bay', fit: { thrill: 58, executives: 46 }, growth: 1.2, value: 95000, share: 0.75 },
  { id: 'ashcombe', home: 'metro_bay', fit: { executives: 58, families: 42, thrill: 42 }, growth: 0.9, value: 132000, share: 1.0 },
];
export const rivalById = (id) => RIVALS.find((r) => r.id === id) || null;

// How each rival's race car looks in a race replay: a body, a paint colour from the paint list, and race styling.
export const RIVAL_RACE_CARS = {
  brennick: { body: 'supercar', paint: 'sky', spoiler: 'lip', decal: 'roundel', wheels: 'five' },
  oldfield: { body: 'supercar', paint: 'white', spoiler: 'duck', decal: 'check', wheels: 'dish' },
  tarrow: { body: 'supercar', paint: 'sand', spoiler: 'wing', decal: 'star', wheels: 'twin' },
  verdale: { body: 'supercar', paint: 'lime', spoiler: 'lip', decal: 'roundel', wheels: 'aero' },
  ventano: { body: 'supercar', paint: 'red', spoiler: 'wing', decal: 'flames', wheels: 'star' },
  ashcombe: { body: 'supercar', paint: 'black', spoiler: 'duck', decal: 'check', wheels: 'mesh' },
};
// Who takes an award on awards night when the player's car does not.
export const AWARD_RIVALS = { car_of_year: 'ashcombe', greenest: 'verdale', safest: 'oldfield', best_value: 'brennick' };
