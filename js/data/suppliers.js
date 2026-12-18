// Invented parts suppliers. Level 1 buys everything from the local shop; the others open at their level.
// Names and descriptions are in strings.js under suppliers.<id> and supplierDesk.speciality.<id>.
//   slots:  the part slots they make
//   onTime: the chance a factory delivery arrives the week it is due (a contract cuts the misses to a third)
//   price:  how their prices compare, for the player: 'low', 'fair' or 'high' (the numbers are in parts.js)
//   quality: 'basic', 'good' or 'premium', for the player
export const SUPPLIERS = [
  { id: 'brindlewick', level: 1, slots: ['chassis', 'panels', 'powertrain', 'gearbox', 'suspension', 'brakes', 'tyres', 'interior', 'safety', 'tech'], onTime: 0.98, price: 'fair', quality: 'basic' },
  { id: 'dunmere', level: 2, slots: ['chassis', 'panels'], onTime: 0.96, price: 'fair', quality: 'good' },
  { id: 'orrowby', level: 2, slots: ['powertrain'], onTime: 0.95, price: 'high', quality: 'good' },
  { id: 'halverd', level: 2, slots: ['gearbox'], onTime: 0.96, price: 'fair', quality: 'good' },
  { id: 'quillmore', level: 2, slots: ['suspension'], onTime: 0.97, price: 'fair', quality: 'good' },
  { id: 'marrowcote', level: 2, slots: ['brakes'], onTime: 0.98, price: 'fair', quality: 'premium' },
  { id: 'grippwell', level: 2, slots: ['tyres'], onTime: 0.99, price: 'low', quality: 'good' },
  { id: 'tessaly', level: 2, slots: ['interior', 'safety'], onTime: 0.97, price: 'fair', quality: 'premium' },
  { id: 'sparrowline', level: 2, slots: ['tech'], onTime: 0.93, price: 'low', quality: 'basic' },
  { id: 'tamberlyn', level: 3, slots: ['chassis', 'panels'], onTime: 0.94, price: 'high', quality: 'premium' },
  { id: 'velloran', level: 3, slots: ['powertrain', 'gearbox'], onTime: 0.96, price: 'high', quality: 'premium', cells: true },
  { id: 'kestrine', level: 4, slots: ['powertrain', 'gearbox', 'brakes'], onTime: 0.95, price: 'high', quality: 'premium' },
];
export const supplierById = (id) => SUPPLIERS.find((s) => s.id === id) || null;
