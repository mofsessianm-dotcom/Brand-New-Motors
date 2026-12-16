// Every tunable number in the game lives here.
export const BALANCE = {
  // Time
  weeksPerMonth: 4,
  weeksPerYear: 48,
  msPerWeek: 5000,          // at 1x
  speeds: [1, 2, 4],
  speed4UnlockLevel: 2,
  maxFrameMs: 250,          // longest step a single frame may add to the clock

  // Start
  startCash: 5000,
  maxLevel: 5,

  // Goals (starting values to tune)
  goalFirstSale: 1,
  goalLevel1Sales: 12,
  factoryDeposit: 20000,
  goalLineBuilds: 100,
  goalReviewScore2: 7,
  goalReputation2: 40,
  goalHighlandsSales: 500,
  goalModelsOnSale: 3,
  goalRankingTop: 3,
  goalRegions: 4,
  goalReviewScore4: 8,

  // News feed
  newsMax: 30,
  flavourGapMin: 6,         // weeks between flavour lines
  flavourGapMax: 14,

  // History kept in the save, one summary row per year
  historyMaxYears: 60,

  // Saving
  saveBackgroundMs: 60000,  // background save at most this often
  saveBudgetBytes: 200000,

  // Interface
  toastMs: 3600,
  minContrastAccent: 3,     // accent colour against the interface background
  minContrastBadge: 2.2,    // badge emblem against badge shape
};
