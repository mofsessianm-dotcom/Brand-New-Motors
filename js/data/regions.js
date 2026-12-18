// The four regions, opening one at a time. Names and descriptions are in strings.js under regions.
//   level:    the brand level that opens it (Sunreach opens instead when Metro Bay has `after` dealerships)
//   buyers:   people looking for a car each month, by buyer group (Portside uses the counts in buyers.js)
//   budget:   multiplies every group's budget there
//   dealer:   setting up one dealership, and its upkeep a week
export const REGIONS_DATA = [
  { id: 'portside', level: 1, home: true, budget: 1 },
  { id: 'highlands', level: 3, budget: 1, dealer: { cost: 60000, upkeep: 900 },
    buyers: { families: 7, commuters: 5, thrill: 3, adventurers: 12, eco: 3, executives: 2, first_timers: 5, work_crews: 12 } },
  { id: 'metro_bay', level: 4, budget: 1.3, dealer: { cost: 150000, upkeep: 2000 },
    buyers: { families: 12, commuters: 22, thrill: 8, adventurers: 4, eco: 14, executives: 10, first_timers: 10, work_crews: 5 } },
  { id: 'sunreach', level: 4, after: { region: 'metro_bay', dealers: 3 }, budget: 0.8, dealer: { cost: 90000, upkeep: 1400 },
    buyers: { families: 30, commuters: 36, thrill: 10, adventurers: 12, eco: 8, executives: 6, first_timers: 30, work_crews: 18 } },
];
export const regionById = (id) => REGIONS_DATA.find((r) => r.id === id) || null;
