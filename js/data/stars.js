// Star hires (Level 3): invented specialists, each with one perk. Names and lines are in strings.js under stars.
//   perk: research (share faster), style or comfort or handling (points on every car), faults (share fewer),
//         ads (share stronger), tests (weeks off every track test), review (points on every review)
export const STARS = [
  { id: 'calloway', perk: 'research', value: 0.3, fee: 30000, wage: 1800 },
  { id: 'marchetti', perk: 'style', value: 6, fee: 28000, wage: 1700 },
  { id: 'kettering', perk: 'faults', value: 0.25, fee: 32000, wage: 1900 },
  { id: 'walsh', perk: 'ads', value: 0.3, fee: 26000, wage: 1600 },
  { id: 'brennan', perk: 'tests', value: 1, fee: 20000, wage: 1400 },
  { id: 'okafor', perk: 'review', value: 0.4, fee: 34000, wage: 2000 },
  { id: 'pemberton', perk: 'comfort', value: 5, fee: 24000, wage: 1500 },
  { id: 'reyes', perk: 'handling', value: 4, fee: 30000, wage: 1800 },
];
export const starById = (id) => STARS.find((s) => s.id === id) || null;
