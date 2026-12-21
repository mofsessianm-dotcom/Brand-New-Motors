// Every tunable number in the game lives here.
export const BALANCE = {
  // Time
  weeksPerMonth: 4,
  weeksPerYear: 48,
  msPerWeek: 8000,          // at 1x (5,000 until session 8, when the owner found weeks went by too fast)
  speeds: [1, 2, 4],
  speed4UnlockLevel: 2,
  maxFrameMs: 250,          // longest step a single frame may add to the clock

  // Start
  startCash: 5000,
  maxLevel: 5,

  // Goals (starting values to tune)
  goalFirstSale: 1,
  goalLevel1Sales: 12,
  factoryDeposit: 50000,
  goalLineBuilds: 100,
  goalReviewScore2: 7,
  goalReputation2: 40,
  goalHighlandsSales: 2000,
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

  // Buyers. With no rivals yet, every car is compared with a used car.
  market: {
    likeWeights: [0.45, 0.33, 0.22], // how much each of a group's three favourite ratings counts
    usedCarFit: 34,          // a car has to beat this to be worth buying new
    fitFull: 72,             // a fit this high is as tempting as it gets
    payLowShare: 0.85,       // a barely-good-enough car is worth this share of the low budget
    priceCheap: 0.8,         // at this share of what it is worth, everyone who likes it buys
    priceDear: 1.25,         // at this share, nobody does
    budgetStretch: 1.1,      // nobody pays more than this share of their top budget
    reachBase: 0.04,         // passers-by: the share of a group that finds the garage on its own
    reachPerPoint: 0.006,    // extra share reached per point of Awareness
    reputationBase: 0.6, reputationGain: 0.008,
    loveAt: 58, wantAt: 46,  // ratings above and below these get a mention
    thumbs: [0.12, 0.38, 0.64],
    suggestKeep: 0.88,       // the suggested range keeps at least this share of the best monthly profit
    priceStep: 50, priceMaxShare: 3.2,
    factoryPull: 3,          // once the brand has a factory, this many times more buyers come looking
  },

  // Level 1: hand-building in the garage
  garage: {
    capacity: 1,             // cars a week by hand
    toolsCost: 2400, toolsCapacity: 2,
    helperCost: 1200, helperWage: 260, helperCapacity: 3,
    rent: 60,               // a week
    modelsMax: 2,            // models on sale at once at Level 1
    queueWeeks: 5,           // buyers will not wait longer than this
    firstOrderMaxShare: 1.35, // the neighbour's first order comes only if the price is within this share of the cost
  },
  flyers: { cost: 220, weeks: 4, awarenessPerWeek: 0.8 },
  awareness: { perSale: 0.6, decay: 0.025, floor: 2 },
  reputation: { perSale: 0.5, neutral: 50 },
  identity: { perFitSale: 0.5, perMisfitSale: -0.3, fitAt: 55, misfitAt: 38 },
  ledgerWeeks: 24, ledgerMonths: 24,

  // Engine Workshop (Level 2). Size is litres; power kW; torque Nm; weight kg.
  engine: {
    unlockLevel: 2, hybridLevel: 3, electricLevel: 4, enginesMax: 16, startTech: 1,
    cylinders: [3, 4, 6, 8, 12],
    sizeRange: { 3: [0.75, 1.5], 4: [1.0, 2.8], 6: [1.8, 4.2], 8: [3.0, 6.4], 12: [4.5, 7.5] },
    specBase: { petrol: 42, diesel: 30 }, specTune: { petrol: 26, diesel: 16 },   // kW per litre, economy to power
    boost: { none: 1, turbo: 1.38, super: 1.28 },
    cylinderBreathing: 0.012,       // extra power per cylinder beyond four, at the same size
    techSpecBase: 62, techSpecStep: 14, // most kW per litre the brand's tech level allows
    torquePerLitre: 88, torqueEconomy: 14, torqueDiesel: 1.35, torqueBoost: { none: 1, turbo: 1.35, super: 1.25 },
    weightBase: 38, weightPerLitre: 26, weightPerCylinder: 9, blockWeight: { iron: 1, alu: 0.72 }, veeWeight: 1.06, boostWeight: { none: 0, turbo: 14, super: 18 },
    comfortSpecBase: 50, comfortSpecStep: 6, dieselStress: 1.1, bigCylinder: 0.6, bigCylinderStress: 0.25,
    reliabilityBase: 78, reliabilityQuality: 18, stressFree: 1, stressCost: 90, boostReliability: { none: 0, turbo: -5, super: -3 }, aluReliability: -2,
    smooth: { i3: 35, i4: 50, i6: 82, v6: 68, v8: 78, v12: 95 }, smoothDiesel: -10, smoothQuality: 8, smoothTune: -6,
    thirstBase: 2.9, thirstPerLitre: 1.55, thirstPerCylinder: 0.07, thirstTuneBase: 0.86, thirstTune: 0.32, thirstDiesel: 0.74, thirstBoost: { none: 1, turbo: 1.04, super: 1.1 }, thirstTech: 0.02,
    materialPerKg: { iron: 2.2, alu: 5.5 }, chipsCost: 20,
    labourBase: 180, labourPerCylinder: 55, qualityCost: 250, qualityPerCylinder: 40, boostCost: { none: 0, turbo: 320, super: 380 },
    toolingBase: 9000, toolingPerCylinder: 2600, toolingPerLitre: 1200, toolingBoost: 3000, toolingQuality: 4000, variantShare: 0.35, variantSizeGap: 0.3,
    prestigePerSale: 0.15,          // extra Reputation per sale of a car with an in-house engine
    redline: { petrol: 6000, diesel: 4500 }, redlineTune: 1500,
    // Electric and hybrid units
    motorRange: [40, 400], batteryRange: [20, 120], chargeRange: [7, 250], packRange: [1, 20],
    motorTorque: 2.6, motorWeightBase: 45, motorWeightPerKw: 0.35, batteryWeightPerKwh: 6.2, kwhPerKm: 0.16,
    cellCostPerKwh: 140, motorCostPerKw: 9, chargerCostPerKw: 6, electricTooling: 30000, electricToolingPerKw: 60,
    hybridKwPerKwh: 6, hybridThirstCut: 0.035, hybridToolingExtra: 9000,
  },

  // The factory (Level 2). Capacities are cars a week.
  factory: {
    unlockLevel: 2, linesMax: 3, extraLinesLevel: 4,
    lineCost: [30000, 400000, 900000],   // setting up the first, second and third line
    leasePerLine: [800, 5000, 10000],    // a week, for the first, second and third line (a bigger plant has bigger bills)
    levelMax: 5,
    levelCapacity: [3, 5, 8, 11, 15],    // what a station's machines can handle at levels 1 to 5
    upgradeCost: [8000, 20000, 50000, 120000], // to reach levels 2 to 5
    perWorker: 3,                        // cars a week one worker can handle
    workersMax: 5, hireCost: 600,
    wage: 340, wageStep: 0.5,            // a week, at a level 1 station; each station level adds this share (better machines need skilled hands)
    robotCost: 60000, robotUpkeep: 250, robotBoost: 1.4, // upkeep is a week per station level; // robots run a station this much faster than its machines' rating
    trainingMax: 3, trainingCost: [5000, 12000, 30000],
    // Quality. Each of the four build stations adds faults; inspection catches a share of them.
    faultWorker: 0.04, faultRobot: 0.01,
    trainingCut: [0, 0.25, 0.45, 0.6],   // share of worker faults removed by training levels 0 to 3
    inspectionCatch: [0.3, 0.5, 0.65, 0.78, 0.88], inspectionRobotBonus: 0.06,
    // Switching a line to another model
    toolingCost: 6000, toolingWeeks: 2, setupWeeks: 1, partsReturnShare: 0.5,
    // Targets, stock and orders
    targetStart: 2, targetMax: 21,
    yardFree: 4, yardMax: 60, storageCost: 60, // cars stored free, the most the yard holds, cost per extra car a week
    backlogMax: 40, backlogWeeks: 4, lostOrderReputation: 0.15,
    clearanceShare: 0.7,                 // stock of a model taken off sale is sold to a trader at this share of its cost
    // Parts
    reorderWeeks: 2,                     // auto-reorder keeps this many weeks of parts on hand and on the way, enough to ride out one late delivery
    creditCars: 3,                       // with an empty till, the supplier still sends parts on account for this many waiting buyers
    // Sales from stock
    // A factory sells far more cars than a garage, so each sale moves Reputation less than a hand-built one,
    // but its cars are seen all over town, so every buyer group hears a share of it.
    reputationPerSale: 0.028, reputationSpread: 0.3, prestigePerSale: 0.005,
    awarenessPerSale: 0.2,               // a hand-built sale spreads the word by 0.6
    // Warranty
    warrantyMonths: 6,                   // a faulty car's claim lands some time in the next few months
    claimCostShare: 0.14,                // repair bill as a share of the car's build cost
    claimReputation: 0.15,               // Reputation lost with every buyer group per claim
    cleanNewsEveryMonths: 6,
    qualityTipAt: 0.06,                  // the weekly report suggests better quality above this defect rate
  },

  // The Test Track (Level 2): prototypes, hidden faults, the launch and the magazine review.
  track: {
    unlockLevel: 2,
    prototypeBase: 1000, prototypeShare: 1,   // a prototype costs the base plus this share of the car's build cost
    // The five tests: what each costs and how many weeks it takes.
    tests: {
      brakes: { cost: 400, weeks: 1 },
      handling: { cost: 500, weeks: 1 },
      endurance: { cost: 900, weeks: 2 },
      rough: { cost: 500, weeks: 1 },
      crash: { cost: 1400, weeks: 1 },
    },
    // How many faults a new design hides. Engineers can estimate this before any test.
    faultsBase: 1.5,                 // even a careful design hides a problem or two
    faultsReliabilityFrom: 62,       // every point of Reliability below this adds...
    faultsPerReliability: 1 / 12,    // ...this many faults
    faultsPerWarning: 0.7,           // each orange hint in the designer
    faultsOwnEngine: 0.6,            // an engine nobody has built before
    faultsMax: 6,
    riskBands: [1.6, 3.2],           // expected faults below the first is low risk, above the second is high
    // What each size of fault does. Index 0 is minor, 1 medium, 2 serious.
    faultShare: [0.02, 0.04, 0.07],  // share of cars built that carry the fault
    fixCost: [500, 1300, 2800],
    hiddenMax: 0.5,
    // The magazine review, out of 10.
    review: {
      topShare: 0.4,                 // how much the three best ratings count, against the average of all eight
      low: 42, high: 72,             // a blend this low scores 1, this high scores 10
      value: { bargain: 0.5, fair: 0, pricey: -0.7 },
      bargainAt: 0.78, priceyAt: 1,   // price compared with what the buyers who value the car most think it is worth
      noticeChance: [0.45, 0.75, 1], // how likely the road tester is to hit a fault left in the car
      faultPenalty: [0.4, 0.8, 1.4],
      cleanBonus: 0.3,               // every test run and nothing left to fix
      headlines: 3,                  // headline variants per score band
    },
    // Launch buzz: a good review brings extra buyers for a while, a bad one keeps them away.
    buzzFrom: 5.5, buzzPerPoint: 0.14, buzzMin: -0.3, buzzMax: 0.6,
    buzzWeeks: 12,
    awarenessPerBuzz: 10,            // Awareness gained with every buyer group for a full-strength buzz
    reputationPerPoint: 0.9, reputationFrom: 6, // Reputation with every buyer group for each point above or below this score
    clippingsMax: 12,
  },

  // Suppliers (Level 2): contracts, relationship stars and deliveries.
  suppliers: {
    unlockLevel: 2,
    starSpend: [4000, 15000, 45000, 120000, 300000], // total spend that earns stars 1 to 5
    starDiscount: 0.015,             // off that supplier's parts for every star
    exclusiveStars: 3,               // stars needed for the supplier's exclusive part
    contractWeeks: [24, 48, 96],
    contractDiscount: [0.05, 0.08, 0.12], // for 24, 48 and 96 weeks
    contractMinimum: 500,            // a contract expects at least this much spent a week; the shortfall is charged
    cancelShare: 0.5,                // cancelling costs this share of the minimum for every week left
    contractLateCut: 3,              // under contract, late deliveries are this many times rarer
  },

  // Research (Level 2): one project at a time, paid up front.
  research: {
    unlockLevel: 2,
    tierLevel: [2, 2, 3, 4, 5],       // brand level each tier needs
    cost: [10000, 25000, 60000, 140000, 300000],
    weeks: [6, 10, 16, 24, 32],
    hybridLevel: 3, electricLevel: 4, inhouseLevel: 3, // the unlocks also need these brand levels
  },

  // Marketing (Level 2): the Ad Maker and its channels. Flyers stay a one-button buy (see flyers).
  marketing: {
    campaignsMax: 3,
    channels: {
      radio: { level: 2, perWeek: 900, weeks: 4, reach: 1.6, spill: 0.4 },
      billboards: { level: 2, perWeek: 1300, weeks: 6, reach: 1.1, spill: 0.8 },
      magazines: { level: 3, perWeek: 2600, weeks: 4, reach: 2.8, spill: 0.25, reputation: 0.15 },
      tv: { level: 3, perWeek: 6500, weeks: 4, reach: 4.2, spill: 0.6 },
      creators: { level: 4, perWeek: 4200, weeks: 6, reach: 3.6, spill: 0.3, identity: 0.15 },
    },
    tones: { honest: { reach: 1, spill: 1, backfire: 0.5 }, bold: { reach: 1.2, spill: 1, backfire: 1.5 }, fun: { reach: 1.1, spill: 1.3, backfire: 1 } },
    honestAt: 60, overclaimAt: 45,   // a message rating at or above honestAt is a strength; below overclaimAt it overclaims
    fitHonest: 1.3, fitOverclaim: 0.7,
    likedBoost: 1.25, unlikedCut: 0.8, // the message is, or is not, one of the target group's three favourite ratings
    overclaimReputation: 0.25,       // Reputation lost a week with the target group, times the tone's backfire
    overclaimWeeks: 36,              // how long the press remembers an ad that overclaimed
    reviewPenalty: 0.8,              // points off a review for a claim the car cannot back up
  },

  // Staff (Level 2): four teams, and three star-hire slots from Level 3.
  staff: {
    unlockLevel: 2, starsLevel: 3, starSlots: 3,
    teamMax: 5, skillMax: 5,
    hireCost: 1500,                  // per person
    wage: 450,                       // a week per person at skill 1
    wageSkillStep: 0.3,              // each skill level above 1 adds this share to the wage
    trainCost: 2500,                 // per person, times the skill level being left
    skillStep: 0.25,                 // each skill level above 1 makes a team this much more effective
    // What one person at skill 1 does
    engineering: 0.12,               // extra weeks of research progress a week
    design: 0.8,                     // Style on every car
    factory: 0.03,                   // share of line faults removed
    marketing: 0.05,                 // share added to every ad's reach
  },

  // Regions and dealerships (Level 3).
  regions: {
    dealersMax: 5,
    coverage: [0, 0.55, 0.8, 1, 1.08, 1.15], // share of a region's buyers reached with 0 to 5 dealerships
    reopenShare: 0.5,                // a mothballed dealership reopens for this share of its price
  },

  // Rival brands.
  rivals: {
    activeLevel: 3,                  // from here they compete in Portside and the Highlands
    everywhereLevel: 4,              // from here, in every region the player sells in
    fitMax: 82,                      // the best their cars ever suit a group
    share: 0.5,                      // a rival raises the bar this share of the way from a used car to its own car
    pricePressure: 0.12,             // how much a strong rival lowers what buyers will pay
    warStep: 0.02, warMax: 0.1,      // a price war grows this much a month when the player undercuts, up to the max
    warAt: 0.85,                     // the player undercuts when their prices average below this share of what buyers think cars are worth
    launchGap: [40, 70],             // weeks between one rival's new cars
    // Brand value: every year end each rival moves this share of the way towards a ceiling set by the
    // player's level (the leader's ceiling here; the others' are their share of it, in rivals.js).
    valueCeiling: [300000, 700000, 1000000, 4500000, 8000000],
    valueApproach: 0.18,
  },

  // Models on sale at once, by brand level.
  modelsMax: [2, 3, 4, 6, 8],

  // Materials market and in-house bodies and chassis (Level 3).
  materials: {
    unlockLevel: 3,
    drift: 0.025, pull: 0.04,        // weekly random move, and how hard prices are pulled back to standard
    min: 0.7, max: 1.4,
    follow: 0.45,                    // share of a bought part's price that moves with its material
    lot: 10000,                      // buying ahead: this much material, at standard prices, per purchase
    stockMax: 200000,
    historyWeeks: 24,
  },
  inhouse: {
    level: 3,
    tooling: { steel: 25000, aluminium: 40000, carbon: 65000 },
    qualityTooling: 0.3,             // each quality step adds this share to the tooling
    materialShare: 0.6,              // share of an in-house part's cost that is material
    prestigePerSale: 0.1,            // Reputation per hand-built sale with an in-house body or chassis
  },

  // Random events.
  events: { firstWeek: 16, gap: [20, 40] },

  // The bank loan (Level 2).
  loan: { level: 2, valueShare: 0.5, min: 10000, weeks: 96, interest: 0.08, step: 5000 },

  // Level 4: motorsport, the auto show, awards night, the standards board and recalls.
  motorsport: {
    level: 4,
    entry: 40000,                    // entering a season
    budgets: [2000, 5000, 9000],     // a week, for a club, serious or works team
    budgetPace: [0, 5, 10],          // pace each budget adds
    driverPace: 4,                   // the development driver (star hire)
    races: 8, raceGap: 6,            // races a season, weeks apart (the first in week 3 of the year)
    points: [10, 6, 4, 3, 2, 1, 0],
    rivalPace: 86, rivalGrowth: 1.1, // rival teams' pace at the start, and what they gain a year
    rivalPaceMax: 104,               // where the rival teams stop improving
    experiencePace: 3, experienceMax: 4, // pace each finished season adds to the player's team, for up to this many seasons
    luck: 10,
    dnfFrom: 100, dnfShare: 260,     // chance of not finishing: (dnfFrom - Reliability) / dnfShare
    winAwareness: 4, winReputation: 1.5, raceAwareness: 0.6,
  },
  autoShow: { level: 4, week: 24, stands: { small: 20000, large: 60000 }, awareness: { small: 3, large: 6 }, reputation: 1.5, identity: 2 },
  awards: {
    level: 4,
    // What a car needs to beat the rivals' best in each category, at Level 4, and how fast the bar rises a year.
    carOfYear: { review: 8.2, rise: 0.05 },
    greenest: { efficiency: 82, rise: 0.4 },
    safest: { safety: 82, rise: 0.4 },
    value: { review: 7, rise: 0.03 },
    reputation: 2, awareness: 3,
  },
  rules: {
    level: 4, gap: 96, notice: 48,
    fine: 800,                       // a week, for each model on sale that breaks a rule in force
    reputation: 0.1,                 // lost a week with every group, for each model breaking a rule
    schedule: [
      { rating: 'safety', min: 50 }, { rating: 'efficiency', min: 45 }, { rating: 'safety', min: 58 },
      { rating: 'efficiency', min: 55 }, { rating: 'reliability', min: 55 }, { rating: 'safety', min: 65 }, { rating: 'efficiency', min: 62 },
    ],
  },
  recalls: { level: 4, faultsAt: 0.05, costShare: 0.1, reputationIgnore: 3, reputationRecall: 1 },

  // Level 5: concept cars at the auto show, and the endless challenges after the Legend ceremony.
  // Monthly targets (js/sim/targets.js): short goals set from last month, each paying a bonus.
  targets: {
    startAfterSales: 1,                       // they begin once the first car is sold
    perMonth: [2, 2, 3, 3, 3],                // targets a month, by level
    reward: [400, 1500, 5000, 15000, 40000],  // cash for each target met, by level (a bonus, not a living)
    streakBonus: 0.1, streakMax: 5,           // +10% for each month in a row with every target met, up to +50%
    sellMin: 2, sellGrowth: 0.15,             // sell: last month's sales plus 15% (at least one more)
    profitMin: [800, 3000, 9000, 25000, 60000], profitGrowth: 0.15,
    awarenessGain: [3, 2.5, 2, 1.5, 1.5], awarenessCap: 85,
    buildMin: 6, buildGrowth: 0.15,
  },

  // Special orders (js/sim/orders.js): a customer asks for a batch of cars that meet a brief, at a set price.
  orders: {
    level: 2,                                 // they start at Level 2
    firstAfterWeeks: 3,                       // the first arrives this soon after reaching Level 2
    gap: [8, 16],                             // weeks between new offers
    offersMax: 2,                             // offers waiting at once
    offerWeeks: 10,                           // an offer waits this long for an answer
    deliveryWeeks: [0, 12, 14, 16, 16],       // weeks to deliver once accepted, by level
    capacityShare: 0.3,                       // the batch is about this share of what the brand's fastest line (or the garage) builds in that time
    countMin: [0, 4, 8, 16, 24], countMax: [0, 30, 90, 180, 260],
    needMin: [0, 50, 56, 62, 66],             // lowest minimum a brief asks for a rating, by level
    needSpread: 8,                            // up to this many points above it
    needReach: 10,                            // never more than this many points above the brand's best car for that rating
    twoNeedsLevel: 3,                         // from here a brief can ask for two ratings
    bodyChance: 0.35,                         // chance a brief also asks for a body shape
    pricePremium: [0, 0.1, 0.12, 0.15, 0.18], // the customer pays the middle of the group's budget plus this share
    bonusShare: 0.12,                         // on completion, a bonus of this share of the order's value
    reputation: 2,                            // Reputation with the customer's group for an order delivered in full
    failReputation: 1,                        // lost with that group when the deadline passes
    graceShare: 0.75, graceWeeks: 4,          // with this share delivered at the deadline, the customer waits this much longer, once
  },

  // Company buildings (js/sim/buildings.js): three levels each, bought with cash, with a weekly running cost.
  // The price is an investment (it does not lower brand value); the running cost counts, like wages.
  buildings: {
    design_studio: { level: [2, 3, 4], cost: [60000, 400000, 1500000], upkeep: [200, 1000, 4000], ratings: { style: [3, 6, 9], comfort: [1, 2, 3] } },
    proving_ground: { level: [2, 3, 4], cost: [50000, 350000, 1200000], upkeep: [150, 800, 3000], ratings: { reliability: [2, 4, 6], safety: [1, 2, 3] } },
    showroom: { level: [2, 3, 4], cost: [90000, 500000, 1800000], upkeep: [250, 1200, 4500], demand: [0.05, 0.1, 0.15] },
    wind_tunnel: { level: [3, 4, 5], cost: [300000, 900000, 4000000], upkeep: [800, 2500, 6000], ratings: { efficiency: [3, 6, 9], performance: [1, 2, 3] } },
    academy: { level: [3, 4, 5], cost: [250000, 800000, 3500000], upkeep: [700, 2000, 5000], faultCut: [0.08, 0.16, 0.24] },
    headquarters: { level: [3, 4, 5], cost: [400000, 1200000, 5000000], upkeep: [1000, 3000, 7500], models: [1, 1, 1], reputation: [0.04, 0.08, 0.12], reputationMax: 90 },
  },

  // The trophy cabinet (js/sim/trophies.js). Trophies pay nothing: they are for pride, so they never change the pace.
  // Sam's one-liners in the garage: when the brand counts as rich, a trophy collector, and a global name.
  quips: { richCash: 500000, trophies: 5, bigLevel: 4 },
  trophies: {
    sold100: 100, sold10000: 10000, bestSeller: 1000, shapes: 5,
    speed: 90, safety: 90, efficiency: 95, style: 88, review: 9,
    cash: 1000000, orders: 5, streak: 6,
    shelfShown: 9,                // trophies drawn on the garage shelves at most
  },

  legend: {
    conceptBoost: 2, conceptIdentity: 5,
    challenges: [
      { id: 'sell_year', target: 3000, reward: 250000 },
      { id: 'title', target: 1, reward: 300000 },
      { id: 'review_95', target: 9.5, reward: 200000 },
      { id: 'reputation', target: 85, reward: 200000 },
      { id: 'models', target: 8, reward: 150000 },
      { id: 'awards_year', target: 3, reward: 250000 },
      { id: 'number_one', target: 1, reward: 300000 },
      { id: 'dealers', target: 15, reward: 200000 },
    ],
    rewardReputation: 2,
  },

  // Going broke: the overdraft, the rescue deals, the investors and the rewarded grant.
  money: {
    overdraftWeeks: 12,              // how long the bank waits once cash drops below zero
    explainGapWeeks: 48,             // the full overdraft explanation is shown again only after this long
    // Rescue: an investor
    sharesMax: 3, shareOfProfit: 0.1, // each deal gives away this share of every profitable week
    investorCushion: 6000,           // paid on top of clearing the debt, for each brand level
    investorValueShare: 0.1,         // or this share of brand value, if that is more
    buyBackPremium: 1.25,            // buying a share back costs this many times its share of brand value
    buyBackMin: 15000,
    // Rescue: sell equipment
    resaleShare: 0.5,                // machines, robots and extra lines sell for this share of what they cost
    // Rescue: back to the garage
    garageGrant: 3000,
    garageReputationKeep: 0.9,       // "most" Reputation is kept
    releaseDiscount: 0.5,            // the first line costs this share of its price when leased again
    // Brand value: one money figure for what the name is worth
    valuePerLevel: 4000,
    valuePerMeterPoint: 180,         // for each point of Awareness and of Reputation, times the brand level
    valueProfitWeeks: 30,            // plus this many weeks of recent average profit
    // The rewarded offer on the year-end report: an investor grant
    grantPerLevel: 1500, grantIncomeShare: 0.02, grantMax: 60000,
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
