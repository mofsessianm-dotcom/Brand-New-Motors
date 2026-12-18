// The six invented rival brands. Names, mottos and car names are in strings.js under rivals.
//   fit:     how well their cars suit each buyer group at the start, 0 to 100 (a used car is 34)
//   growth:  fit points they gain a year, up to fitMax in balance.js
//   home:    the region they come from; they sell everywhere the player has not yet entered, and
//            from Level 3 in Portside and the Highlands too (Level 4: everywhere)
//   value:   their brand value at the start of the game, and how fast it grows each year
export const RIVALS = [
  { id: 'brennick', home: 'sunreach', fit: { first_timers: 52, commuters: 50, families: 44 }, growth: 1.1, value: 90000, valueGrowth: 0.21 },
  { id: 'oldfield', home: 'portside', fit: { families: 54, commuters: 46, executives: 40 }, growth: 1.0, value: 110000, valueGrowth: 0.2 },
  { id: 'tarrow', home: 'highlands', fit: { adventurers: 56, work_crews: 56, families: 40 }, growth: 1.0, value: 80000, valueGrowth: 0.205 },
  { id: 'verdale', home: 'metro_bay', fit: { eco: 56, commuters: 50, first_timers: 44 }, growth: 1.3, value: 70000, valueGrowth: 0.225 },
  { id: 'ventano', home: 'metro_bay', fit: { thrill: 58, executives: 46 }, growth: 1.2, value: 100000, valueGrowth: 0.2 },
  { id: 'ashcombe', home: 'metro_bay', fit: { executives: 58, families: 42, thrill: 42 }, growth: 0.9, value: 150000, valueGrowth: 0.19 },
];
export const rivalById = (id) => RIVALS.find((r) => r.id === id) || null;
