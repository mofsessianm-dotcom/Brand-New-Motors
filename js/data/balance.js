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

  // Brand
  rebrandFreeUntilLevel: 1,   // name, logo, colours and slogan are free to change up to this level
  rebrandFee: 2000,
  rebrandAwarenessLoss: 0.1,  // share of Awareness lost by a rebrand
  focusSwapFee: 5000,
  focusSwapGapWeeks: 48,      // one focus area can be swapped at most this often
  focusSwapIdentityKeep: 0.5, // share of Identity kept after a swap
  startAwareness: 2,
  startReputation: 8,
  startIdentity: 0,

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
