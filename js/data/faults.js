// The five track tests and the faults each one can find.
// size: 0 minor, 1 medium, 2 serious. What each size costs lives in js/data/balance.js.
// slot: the part of the car the fault belongs to, for the icon and the fix.
export const TESTS = ['brakes', 'handling', 'endurance', 'rough', 'crash'];

const f = (id, test, slot, size) => ({ id, test, slot, size });

export const FAULTS = [
  f('brake_fade', 'brakes', 'brakes', 2),
  f('brake_pull', 'brakes', 'brakes', 1),
  f('pedal_soft', 'brakes', 'brakes', 1),
  f('brake_squeal', 'brakes', 'brakes', 0),

  f('steering_vague', 'handling', 'suspension', 1),
  f('body_roll', 'handling', 'suspension', 1),
  f('tyre_rub', 'handling', 'tyres', 0),
  f('wheel_wobble', 'handling', 'chassis', 2),

  f('overheats', 'endurance', 'powertrain', 2),
  f('oil_leak', 'endurance', 'powertrain', 1),
  f('gearbox_whine', 'endurance', 'gearbox', 0),
  f('clutch_slip', 'endurance', 'gearbox', 1),

  f('door_rattle', 'rough', 'panels', 0),
  f('water_leak', 'rough', 'panels', 1),
  f('trim_loose', 'rough', 'interior', 0),
  f('wiring_short', 'rough', 'tech', 2),

  f('belt_mount', 'crash', 'safety', 2),
  f('door_jam', 'crash', 'panels', 1),
  f('seat_rail', 'crash', 'interior', 1),
  f('bumper_weak', 'crash', 'chassis', 0),
];

const BY_ID = new Map(FAULTS.map((x) => [x.id, x]));
export const faultById = (id) => BY_ID.get(id) || null;
export const faultsOfTest = (test) => FAULTS.filter((x) => x.test === test);
