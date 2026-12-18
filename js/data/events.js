// Random events. Each pauses the game and offers two or three choices. Text is in strings.js under events.
//   level: the brand level it can happen from; need: 'sale' (after the first car is sold), 'factory', 'engineers'
//   options: effects of each choice. cash (negative costs), costShare (a cost as a share of current cash, at
//   least the cash figure), awareness / reputation ({ group or 'all': points }), identity, team ({ team: people })
export const EVENTS = [
  { id: 'paper', level: 1, need: 'sale', options: [{ id: 'yes', awareness: { all: 3 } }, { id: 'no' }] },
  { id: 'school', level: 1, need: 'sale', options: [{ id: 'yes', cash: -300, awareness: { first_timers: 6, families: 3 } }, { id: 'no' }] },
  { id: 'shed', level: 1, options: [{ id: 'sell', cash: 600 }, { id: 'keep', identity: 2 }] },
  { id: 'rally', level: 1, need: 'sale', options: [{ id: 'yes', cash: -1500, reputation: { families: 3, adventurers: 2 }, identity: 2 }, { id: 'no' }] },
  { id: 'rumour', level: 2, need: 'sale', options: [{ id: 'answer', cash: -2000 }, { id: 'ignore', reputation: { all: -2 } }] },
  { id: 'star_post', level: 2, need: 'sale', options: [{ id: 'thanks', awareness: { thrill: 6, first_timers: 3 } }] },
  { id: 'flood', level: 2, need: 'factory', options: [{ id: 'pump', cash: -6000 }, { id: 'wait', reputation: { all: -1.5 }, cash: -1500 }] },
  { id: 'open_day', level: 2, need: 'factory', options: [{ id: 'yes', cash: -2500, awareness: { all: 4 }, reputation: { all: 1 } }, { id: 'no' }] },
  { id: 'poach', level: 3, need: 'engineers', options: [{ id: 'match', cash: -8000 }, { id: 'let_go', team: { engineering: -1 } }] },
  { id: 'trade_fair', level: 3, options: [{ id: 'stand', cash: -9000, awareness: { all: 5 } }, { id: 'no' }] },
  { id: 'film', level: 3, need: 'sale', options: [{ id: 'lend', cash: -12000, awareness: { all: 6 }, identity: 3 }, { id: 'no' }] },
  { id: 'eco_award', level: 3, need: 'sale', options: [{ id: 'enter', cash: -4000, reputation: { eco: 5, commuters: 2 } }, { id: 'no' }] },
  { id: 'heirloom', level: 4, need: 'sale', options: [{ id: 'restore', cash: -15000, reputation: { all: 2 }, identity: 4 }, { id: 'no' }] },
  // A recall is not random: it opens when a model on sale has too many hidden faults (see level4.js).
  { id: 'recall', level: 4, special: true, options: [{ id: 'recall' }, { id: 'quiet' }] },
  { id: 'gala', level: 4, options: [{ id: 'host', cash: -30000, awareness: { executives: 10, thrill: 6 }, reputation: { executives: 4 } }, { id: 'no' }] },
];
export const eventById = (id) => EVENTS.find((e) => e.id === id) || null;
