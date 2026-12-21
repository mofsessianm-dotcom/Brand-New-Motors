// Special order customers. Each belongs to one buyer group and may ask for one of these body shapes.
// They are described, never named, so no invented company name can match a real one. Text is in
// STRINGS.orders.customers.
export const CUSTOMERS = [
  { id: 'holiday_lets', group: 'families', bodies: ['suv', 'sedan', 'hatchback'] },
  { id: 'school_run', group: 'families', bodies: ['suv', 'hatchback'] },
  { id: 'car_share', group: 'commuters', bodies: ['city', 'hatchback'] },
  { id: 'taxi_firm', group: 'commuters', bodies: ['sedan', 'hatchback'] },
  { id: 'racing_school', group: 'thrill', bodies: ['coupe', 'convertible'] },
  { id: 'film_studio', group: 'thrill', bodies: ['convertible', 'coupe'] },
  { id: 'safari_tours', group: 'adventurers', bodies: ['suv', 'pickup'] },
  { id: 'mountain_rescue', group: 'adventurers', bodies: ['pickup', 'suv'] },
  { id: 'green_couriers', group: 'eco', bodies: ['city', 'van'] },
  { id: 'campus', group: 'eco', bodies: ['city', 'hatchback'] },
  { id: 'hotel_chain', group: 'executives', bodies: ['sedan'] },
  { id: 'chauffeurs', group: 'executives', bodies: ['sedan', 'suv'] },
  { id: 'driving_school', group: 'first_timers', bodies: ['hatchback', 'city'] },
  { id: 'student_club', group: 'first_timers', bodies: ['city', 'hatchback'] },
  { id: 'builders', group: 'work_crews', bodies: ['pickup', 'van'] },
  { id: 'farm_coop', group: 'work_crews', bodies: ['pickup', 'van'] },
];
export const customerById = (id) => CUSTOMERS.find((c) => c.id === id);
