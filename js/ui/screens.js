// The screen manager: one screen on show at a time, laid out again in place when the window changes.
import { STRINGS } from '../data/strings.js';
import { SCREENS, screenById } from '../data/screens.js';
import { setPauseReason } from '../core/pause.js';
import { h, clear } from './dom.js';
import { icon } from './icons.js';

// A screen that is not built yet says so plainly.
function placeholder(sc) {
  const text = STRINGS.screens[sc.id];
  return h('div.screen.placeholder', null,
    h('header.screen-head', null, icon(sc.icon, 'screen-icon'),
      h('div.screen-head-text', null, h('h1.screen-title', { text: text.name }), h('p.screen-blurb', { text: text.blurb }))),
    h('section.panel.placeholder-body', null,
      icon(sc.icon, 'placeholder-icon'),
      h('h2.placeholder-title', { text: STRINGS.placeholder.title }),
      h('p.placeholder-text', { text: text.soon }),
      h('p.placeholder-note', { text: STRINGS.placeholder.body }),
      sc.editor ? h('p.chip.placeholder-paused', null, icon('pause'), h('span', { text: STRINGS.time.editorPaused })) : null));
}

export function createScreens({ host, hub, onChange }) {
  const custom = new Map(); // extra screens registered by other modules, such as the interface kit
  let current = null;

  function show(id) {
    const sc = custom.has(id) ? { id, editor: false } : screenById(id);
    if (current === sc.id) return;
    current = sc.id;
    clear(host);
    if (sc.id === 'hub') host.append(hub.el);
    else if (custom.has(sc.id)) host.append(custom.get(sc.id)());
    else host.append(placeholder(sc));
    setPauseReason('editor', !!sc.editor);
    if (sc.id === 'hub') { hub.render(); hub.redraw(); }
    onChange(sc.id);
  }

  return {
    show,
    current: () => current,
    register(id, build) { custom.set(id, build); },
    ids: () => [...SCREENS.map((s) => s.id), ...custom.keys()],
  };
}
