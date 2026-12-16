// The eight focus areas a brand can stand for. Ratings and research branches match docs/DESIGN.md.
export const FOCUS_AREAS = [
  { id: 'speed', icon: 'focus_speed', ratings: ['performance', 'handling'], research: { engines: 0.2 } },
  { id: 'safety', icon: 'focus_safety', ratings: ['safety'], research: { safety: 0.2 } },
  { id: 'eco', icon: 'focus_eco', ratings: ['efficiency'], research: { electric: 0.2 } },
  { id: 'luxury', icon: 'focus_luxury', ratings: ['comfort'], research: { comfort: 0.2 } },
  { id: 'tough', icon: 'focus_tough', ratings: ['utility'], research: { chassis: 0.2 } },
  { id: 'style', icon: 'focus_style', ratings: ['style'], research: { design: 0.2 } },
  { id: 'reliability', icon: 'focus_reliability', ratings: ['reliability'], research: { engines: 0.1, manufacturing: 0.1 } },
  { id: 'value', icon: 'focus_value', ratings: [], research: { manufacturing: 0.2 } },
];
export const FOCUS_IDS = FOCUS_AREAS.map((f) => f.id);
