// Every piece of the interface kit on one screen. Opened from the test tools.
import { STRINGS } from '../data/strings.js';
import { formatSpeed, formatFuelUse, formatWeight } from '../core/format.js';
import { h } from './dom.js';
import { button, panel, tabs, slider, ratingBar, statTile, toast, dialog, term, rich } from './kit.js';

export function buildKitGallery(getSettings) {
  const K = STRINGS.kit;
  const units = getSettings().units;
  return h('div.screen.gallery', null,
    h('header.screen-head', null, h('div.screen-head-text', null, h('h1.screen-title', { text: K.title }))),
    h('div.scroll.gallery-grid', null,
      panel({ title: K.buttons }, h('div.row', null,
        button({ label: K.primary, variant: 'primary', sound: 'ui_confirm', onClick: () => toast(K.toastText, 'good') }),
        button({ label: K.secondary, onClick: () => toast(K.toastText) }),
        button({ label: K.disabled, iconName: 'lock', locked: true, onClick: () => toast(STRINGS.locked.replace('{level}', '2'), 'warn') }),
        button({ iconName: 'settings', variant: 'round', title: STRINGS.nav.settings, onClick: () => toast(K.toastText) }))),
      panel({ title: K.ratings },
        ratingBar({ label: K.ratingNames.performance, value: 62, why: K.whyPerformance }),
        ratingBar({ label: K.ratingNames.comfort, value: 38, why: K.whyComfort }),
        ratingBar({ label: K.ratingNames.efficiency, value: 81, why: K.whyEfficiency })),
      panel({ title: K.stats }, h('div.stat-grid', null,
        statTile({ label: K.topSpeed, value: formatSpeed(168, units), iconName: 'car_designer' }),
        statTile({ label: K.fuelUse, value: formatFuelUse(6.4, units), iconName: 'research' }),
        statTile({ label: K.weight, value: formatWeight(1040, units), iconName: 'parts_shop' }))),
      panel({ title: K.tabs }, tabs({ items: [
        { id: 'a', label: K.tabA, render: () => h('p.tab-text', { text: K.tabAText }) },
        { id: 'b', label: K.tabB, render: () => h('p.tab-text', { text: K.tabBText }) },
        { id: 'c', label: K.tabC, render: () => h('p.tab-text', { text: K.tabCText }) },
      ] })),
      panel({ title: K.slider }, slider({ label: K.sliderLabel, value: 40 })),
      panel({ title: K.glossary },
        h('p.tab-text', null, rich(K.glossaryText, { reputation: term('reputation'), identity: term('identity') })),
        h('div.row', null,
          button({ label: K.toast, onClick: () => toast(K.toastText, 'good') }),
          button({ label: K.dialog, onClick: () => dialog({ title: K.dialogTitle, body: h('p.dialog-text', { text: K.dialogBody }) }) })))));
}
