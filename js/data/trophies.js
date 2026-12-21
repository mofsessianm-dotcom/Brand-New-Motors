// The trophy cabinet: collectable trophies beside the level goals, on four shelves. Each is bronze, silver or
// gold by how hard it is. What each needs is worked out in js/sim/trophies.js, its numbers are in
// BALANCE.trophies, and its name and how to earn it are in STRINGS.trophies.
export const TROPHY_SHELVES = ['garage', 'engineering', 'business', 'glory'];
export const TROPHIES = [
  { id: 'first_sale', shelf: 'garage', metal: 'bronze' },
  { id: 'sold_100', shelf: 'garage', metal: 'bronze' },
  { id: 'full_garage', shelf: 'garage', metal: 'bronze' },
  { id: 'five_shapes', shelf: 'garage', metal: 'silver' },
  { id: 'best_seller', shelf: 'garage', metal: 'silver' },
  { id: 'spotless', shelf: 'garage', metal: 'silver' },
  { id: 'speed_demon', shelf: 'engineering', metal: 'silver' },
  { id: 'safe_haven', shelf: 'engineering', metal: 'silver' },
  { id: 'sipper', shelf: 'engineering', metal: 'silver' },
  { id: 'head_turner', shelf: 'engineering', metal: 'gold' },
  { id: 'green_machine', shelf: 'engineering', metal: 'silver' },
  { id: 'rave_review', shelf: 'engineering', metal: 'gold' },
  { id: 'millionaire', shelf: 'business', metal: 'silver' },
  { id: 'back_in_black', shelf: 'business', metal: 'bronze' },
  { id: 'regular', shelf: 'business', metal: 'silver' },
  { id: 'builder', shelf: 'business', metal: 'gold' },
  { id: 'streak', shelf: 'business', metal: 'gold' },
  { id: 'every_shape', shelf: 'business', metal: 'gold' },
  { id: 'podium', shelf: 'glory', metal: 'bronze' },
  { id: 'champion', shelf: 'glory', metal: 'gold' },
  { id: 'award_winner', shelf: 'glory', metal: 'silver' },
  { id: 'clean_sweep', shelf: 'glory', metal: 'gold' },
  { id: 'sold_10000', shelf: 'glory', metal: 'gold' },
  { id: 'legend', shelf: 'glory', metal: 'gold' },
];
export const TROPHY_IDS = TROPHIES.map((x) => x.id);
