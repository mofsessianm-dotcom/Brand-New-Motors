// The seven research branches and what each tier does. Every number a tier changes is here.
// Effects (all optional, added up over the tiers done):
//   tech: +1 to the brand's tech level (how much power an in-house engine may make per litre)
//   ratings: points added to every car's ratings
//   weight: share taken off every car's shell weight
//   faultCut: share of factory faults removed; upgradeCut: share off station upgrades
//   cellCut: share off the cost of battery cells; range: extra share of electric range
//   unlock: 'hybrid', 'electric' or 'inhouse' (in-house bodies and chassis)
export const BRANCHES = ['engines', 'electric', 'chassis', 'safety', 'comfort', 'manufacturing', 'design'];

export const RESEARCH = {
  engines: [{ tech: 1 }, { tech: 1 }, { tech: 1 }, { tech: 1 }, { tech: 1 }],
  electric: [{ ratings: { efficiency: 4 } }, { unlock: 'hybrid' }, { unlock: 'electric' }, { cellCut: 0.2 }, { range: 0.15, ratings: { efficiency: 3 } }],
  chassis: [{ weight: 0.04 }, { ratings: { handling: 3, comfort: 3 } }, { unlock: 'inhouse' }, { weight: 0.04 }, { ratings: { safety: 4, utility: 4 } }],
  safety: [{ ratings: { safety: 4 } }, { ratings: { safety: 4 } }, { ratings: { safety: 4 } }, { ratings: { safety: 4 } }, { ratings: { safety: 4 } }],
  comfort: [{ ratings: { comfort: 3 } }, { ratings: { comfort: 3 } }, { ratings: { comfort: 3, style: 1 } }, { ratings: { comfort: 3 } }, { ratings: { comfort: 3, style: 2 } }],
  manufacturing: [{ faultCut: 0.12 }, { faultCut: 0.12, upgradeCut: 0.1 }, { faultCut: 0.12 }, { faultCut: 0.12, upgradeCut: 0.1 }, { faultCut: 0.12 }],
  design: [{ ratings: { style: 3 } }, { ratings: { style: 3 } }, { ratings: { style: 3 } }, { ratings: { style: 3 } }, { ratings: { style: 3 } }],
};
