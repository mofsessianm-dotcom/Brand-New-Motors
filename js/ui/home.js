// The home screen: the title, a lit showroom car, and the way into the game. Shown at every start.
// Time never runs while it is up.
import { GAME_TITLE, STRINGS, t } from '../data/strings.js';
import { newDesign } from '../sim/car.js';
import { brandHexes } from '../sim/state.js';
import { BALANCE as B } from '../data/balance.js';
import { setPauseReason } from '../core/pause.js';
import { renderCar } from './car.js';
import { renderLogo } from './logo.js';
import { h, clear } from './dom.js';
import { button } from './kit.js';

// The car on show: the newest model, or a showroom car in the brand's colours before there is one.
export function heroDesign(state) {
  const latest = state.models[state.models.length - 1];
  if (latest) return latest.design;
  const d = newDesign('coupe');
  return { ...d, style: { ...d.style, paintType: 'metallic', paint: 'brand1', wheels: 'turbine', headlights: 'slim', taillights: 'strip', grille: 'mesh' } };
}

// A game worth continuing: anything at all has happened in it.
export const hasProgress = (s) => s.week > 0 || s.models.length > 0 || s.designs.length > 0;

export function createHome({ store, onContinue, onNewGame, onHowTo, onSettings, onQuit = null }) {
  const stage = h('div.home-stage');
  const badge = h('span.home-badge');
  const actions = h('div.home-actions');
  const el = h('section.home', { hidden: true, 'aria-label': GAME_TITLE },
    h('div.home-light'),
    stage,
    h('div.home-panel', null,
      h('div.home-brandline', null, badge),
      h('h1.home-title', { text: GAME_TITLE }),
      h('p.home-tagline', { text: STRINGS.home.tagline }),
      actions));

  function render() {
    const s = store.get();
    const colours = brandHexes(s);
    stage.innerHTML = `<div class="home-podium"></div><div class="home-car">${renderCar(heroDesign(s), { colours, logo: s.brand.logo, title: s.brand.name })}</div>`;
    badge.innerHTML = renderLogo(s.brand.logo, { colours });
    clear(actions);
    const H = STRINGS.home;
    if (hasProgress(s)) {
      const year = Math.floor(s.week / B.weeksPerYear) + 1;
      const cont = button({ label: H.continue, variant: 'primary', className: 'home-continue', onClick: onContinue });
      cont.append(h('span.home-sub', { text: t('home.continueSub', { brand: s.brand.name, level: s.level, year }) }));
      actions.append(cont, button({ label: H.newGame, className: 'home-new', onClick: onNewGame }));
    } else {
      actions.append(button({ label: H.start, variant: 'primary', className: 'home-start', onClick: onNewGame }));
    }
    actions.append(h('div.home-row', null,
      button({ label: H.howTo, iconName: 'info', className: 'home-howto', onClick: onHowTo }),
      button({ label: H.settings, iconName: 'settings', className: 'home-settings', onClick: onSettings }),
      onQuit ? button({ label: H.quit, className: 'home-quit', onClick: onQuit }) : null));
  }

  return {
    el,
    show() { render(); el.hidden = false; setPauseReason('home', true); },
    hide() { el.hidden = true; setPauseReason('home', false); },
    isOpen: () => !el.hidden,
  };
}
