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

  // Car designs
  designsMax: 24,

  // Car stats model. Kept simple enough to explain in a sentence each.
  car: {
    airDensity: 1.2, rollResistance: 0.012, driveEfficiency: 0.86,
    accelK: 1.22, accelPower: 0.82, accel60Share: 0.93, accelMin: 2.2,
    fuelWeightShare: 0.45, fuelDragShare: 0.3, fuelWeightRef: 1150, fuelDragRef: 0.66,
    frontalShare: 0.84,
    cdSleek: 0.09, cdClearance: 0.25, cdArch: 0.006, cdMin: 0.22, cdMax: 0.6,
    perfPowerShare: 0.72, perfPowerLow: 30, perfPowerHigh: 190, perfSpeedLow: 120, perfSpeedHigh: 270,
    handlingBase: 52, handlingPerKg: 1 / 45, handlingHeight: 45, handlingClearance: 110, handlingWheelbase: 8, handlingGrip: 40, handlingWheel: 20, handlingWidth: 25,
    comfortBase: 46, comfortWheelbase: 12, comfortPerKg: 1 / 90, comfortWheel: 30, comfortHeight: 8,
    safetyBase: 34, safetyPerKg: 1 / 38, safetyBrakeGain: 25, safetyBrakeMin: -18, safetyBrakeMax: 8, safetyOpenTop: -6,
    reliabilityBase: 62, reliabilityTorque: 1 / 8, reliabilityLoad: 1 / 25, reliabilityStressFrom: 140, reliabilityStress: 1 / 8,
    efficiencyWorst: 13.5, efficiencyBest: 3.8,
    utilityBase: 8, utilityCargo: 0.55, utilitySeat: 4, utilityLength: 10, utilityHeight: 22, utilityClearance: 130, utilityTorque: 1 / 14, utilityTorqueMin: -6, utilityTorqueMax: 14, crewCabCargo: -20,
    styleBase: 44, styleSleek: 22, styleWheel: 45, styleHeight: 14,
    bayPerBonnet: 1.4, baySlack: 0.3,
    whyMin: 1,            // contributions smaller than this are not worth mentioning
    heavyPart: 1.3,       // a part this many times the ordinary weight is called heavy
  },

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
