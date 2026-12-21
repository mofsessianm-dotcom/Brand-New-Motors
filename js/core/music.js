// Which music plays where. Pure: the audio module turns the answer into sound.
// The answer is a list of tiers, best first. The first tier with at least one supplied file plays; when
// it has two or more, they take turns (each plays to its end, then the next starts). A tier with no
// files falls through to the next, so the game always plays the nearest music the owner has supplied.

// The hub's music grows with the brand: the garage, then the national name, then the global player.
const HUB = {
  1: ['music_garage', 'music_garage_2'],
  2: ['music_garage', 'music_garage_2'],
  3: ['music_factory', 'music_factory_2'],
  4: ['music_global', 'music_global_2'],
  5: ['music_global', 'music_global_2'],
};
// Screens for making things, where time stands still: calmer music.
export const STUDIO_SCREENS = ['design', 'price', 'brand', 'workshop'];
// Moments that bring their own music while they are open, most important last.
export const MUSIC_MOMENTS = ['home', 'race', 'awards', 'legend'];
// Tracks that play once instead of looping.
export const MUSIC_ONCE = ['music_legend'];

/**
 * @param screen  the screen on show ('hub', 'design', 'track'...)
 * @param level   the brand's level, 1 to 5
 * @param moment  'home', 'race', 'awards', 'legend' or null
 */
export function musicPlan({ screen = 'hub', level = 1, moment = null } = {}) {
  const hub = HUB[Math.max(1, Math.min(5, Math.round(level) || 1))];
  const garage = HUB[1];
  if (moment === 'legend') return [['music_legend'], ['music_awards'], hub, garage];
  if (moment === 'awards') return [['music_awards'], hub, garage];
  if (moment === 'race') return [['music_race'], hub, garage];
  if (moment === 'home') return [['music_home'], garage];
  if (screen === 'track') return [['music_track'], hub, garage];
  if (STUDIO_SCREENS.includes(screen)) return [['music_studio'], hub, garage];
  return [hub, garage];
}

/** The tracks to play from a plan, given which slots have a file. */
export function pickTracks(plan, hasFile) {
  for (const tier of plan) {
    const ok = tier.filter(hasFile);
    if (ok.length) return ok;
  }
  return [];
}

// ---------- Moments ----------
// A race, awards night or the Legend ceremony says when it opens and closes; whoever runs the music
// listens. Several can be open at once: the most important one wins.
const open = [];
const listeners = new Set();
export function musicMoment(name, on) {
  const i = open.indexOf(name);
  if (on && i < 0) open.push(name);
  if (!on && i >= 0) open.splice(i, 1);
  listeners.forEach((fn) => fn());
}
export const currentMoment = () => open.slice().sort((a, b) => MUSIC_MOMENTS.indexOf(a) - MUSIC_MOMENTS.indexOf(b)).pop() || null;
export function onMusicMoment(fn) { listeners.add(fn); return () => listeners.delete(fn); }
