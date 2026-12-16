// Level goals. Each is checked against state by js/sim/goals.js.
//   stat:  state.stats[stat] >= target
//   cash:  state.cash >= target
//   flag:  state.flags[flag] is true
//   meter: the overall brand meter (awareness, reputation or identity) >= target
import { BALANCE as B } from './balance.js';

export const GOALS = [
  { id: 'first_sale', level: 1, stat: 'carsSold', target: B.goalFirstSale },
  { id: 'brand_identity', level: 1, flag: 'brandIdentity' },
  { id: 'sell_12', level: 1, stat: 'carsSold', target: B.goalLevel1Sales },
  { id: 'factory_deposit', level: 1, cash: true, target: B.factoryDeposit },

  { id: 'line_100', level: 2, stat: 'carsBuiltOnLine', target: B.goalLineBuilds },
  { id: 'review_7', level: 2, stat: 'bestReview', target: B.goalReviewScore2 },
  { id: 'own_engine', level: 2, flag: 'ownEngineFitted' },
  { id: 'reputation_40', level: 2, meter: 'reputation', target: B.goalReputation2 },

  { id: 'highlands_500', level: 3, stat: 'carsSoldHighlands', target: B.goalHighlandsSales },
  { id: 'three_models', level: 3, stat: 'modelsOnSale', target: B.goalModelsOnSale },
  { id: 'in_house_part', level: 3, flag: 'inHouseBodyOrChassis' },
  { id: 'ranking_top3', level: 3, flag: 'rankedTopThree' },

  { id: 'all_regions', level: 4, stat: 'regionsSoldIn', target: B.goalRegions },
  { id: 'eco_review_8', level: 4, stat: 'bestEcoReview', target: B.goalReviewScore4 },
  { id: 'motorsport_win', level: 4, flag: 'motorsportSeasonWon' },
  { id: 'ranking_first', level: 4, flag: 'rankedFirst' },
];

export const STAT_KEYS = [
  'carsSold', 'carsBuiltOnLine', 'bestReview',
  'carsSoldHighlands', 'modelsOnSale', 'regionsSoldIn', 'bestEcoReview',
];
export const FLAG_KEYS = [
  'brandIdentity', 'ownEngineFitted', 'inHouseBodyOrChassis', 'rankedTopThree',
  'motorsportSeasonWon', 'rankedFirst',
];
