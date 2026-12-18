// Interface art slots. Each frame, button and control is drawn in CSS first. When a file exists in
// assets/art/ui/, it is recoloured with the brand colours and handed to the CSS as a variable,
// and the matching class on the root switches the drawing off.
import { getSvg, recolour } from '../core/assets.js';
import { brandHexes } from '../sim/state.js';

export const UI_SLOTS = [
  'panel', 'panel_raised', 'card', 'card_selected', 'card_locked',
  'button_primary', 'button_secondary', 'button_pressed', 'button_round',
  'tab', 'tab_active', 'topbar', 'slider_track', 'slider_knob', 'toggle_off', 'toggle_on',
  'meter_frame', 'speech_bubble', 'tooltip', 'stamp_score',
];

export function applyArtFrames(root, state) {
  const [one, two] = brandHexes(state);
  for (const slot of UI_SLOTS) {
    const svg = getSvg('ui', slot);
    root.classList.toggle(`art-${slot}`, !!svg);
    if (svg) root.style.setProperty(`--art-${slot}`, `url("data:image/svg+xml,${encodeURIComponent(recolour(svg, one, two))}")`);
  }
}
