// The screens of the game. `editor: true` means time pauses while it is open.
export const SCREENS = [
  { id: 'hub', icon: 'garage', level: 1 },
  { id: 'brand', icon: 'brand_studio', level: 1, editor: true },
  { id: 'design', icon: 'car_designer', level: 1, editor: true },
  { id: 'parts', icon: 'parts_shop', level: 1 },
  { id: 'factory', icon: 'factory', level: 2 },
  { id: 'track', icon: 'test_track', level: 2 },
  { id: 'market', icon: 'market', level: 1 },
  { id: 'marketing', icon: 'marketing', level: 1 },
  { id: 'research', icon: 'research', level: 2 },
  { id: 'money', icon: 'money', level: 1 },
];

export function screenById(id) {
  return SCREENS.find((s) => s.id === id) || SCREENS[0];
}
