// Buyer groups and regions. Awareness is tracked per group and region, Reputation per group.
// budget: what the group expects to pay for a new car, low to high.
// likes: the three ratings it cares about most, most important first.
// portside: how many people in the group are looking for a car in Portside each month.
export const BUYERS = [
  { id: 'families', budget: [7000, 13000], likes: ['safety', 'comfort', 'utility'], portside: 9 },
  { id: 'commuters', budget: [5500, 9500], likes: ['efficiency', 'reliability', 'comfort'], portside: 12 },
  { id: 'thrill', budget: [9000, 17000], likes: ['performance', 'handling', 'style'], portside: 4 },
  { id: 'adventurers', budget: [8000, 14000], likes: ['utility', 'reliability', 'handling'], portside: 5 },
  { id: 'eco', budget: [6500, 11000], likes: ['efficiency', 'safety', 'style'], portside: 5 },
  { id: 'executives', budget: [13000, 24000], likes: ['comfort', 'style', 'performance'], portside: 2 },
  { id: 'first_timers', budget: [4500, 7500], likes: ['efficiency', 'reliability', 'style'], portside: 8 },
  { id: 'work_crews', budget: [7000, 12000], likes: ['utility', 'reliability', 'efficiency'], portside: 7 },
];
export const BUYER_GROUPS = BUYERS.map((b) => b.id);
export const REGIONS = ['portside', 'highlands', 'metro_bay', 'sunreach'];
export const buyerById = (id) => BUYERS.find((b) => b.id === id);
