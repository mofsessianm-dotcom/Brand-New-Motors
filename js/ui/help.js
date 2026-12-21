// Help for every screen: what it is for, what to do, its tabs and a tip, in short, plain sentences.
// Opened from the ? button in the top bar, and once on its own the first time a screen opens.
import { STRINGS, t } from '../data/strings.js';
import { h } from './dom.js';
import { icon } from './icons.js';
import { button, dialog } from './kit.js';

export const hasHelp = (screen) => !!STRINGS.help[screen];

// `face`: the mechanic's portrait, who does the explaining.
export function openHelp(screen, { face = '', onClose } = {}) {
  const H = STRINGS.help[screen] || STRINGS.help.hub;
  const U = STRINGS.helpUi;
  const body = h('div.help', null,
    h('div.help-say', null, face ? h('span.help-face', { html: face }) : null, h('div.moment-said', null, face ? h('span.moment-who', { text: STRINGS.cast.mechanic }) : null, h('p.help-what', { text: H.what }))),
    h('h3.help-head', { text: U.steps }),
    h('ol.help-steps', null, ...H.steps.map((step, i) => h('li.help-step', null, h('span.help-num', { text: String(i + 1) }), h('span', { text: step })))),
    H.tabs ? h('h3.help-head', { text: U.tabs }) : null,
    H.tabs ? h('dl.help-tabs', null, ...Object.entries(H.tabs).flatMap(([name, line]) => [h('dt', { text: name }), h('dd', { text: line })])) : null,
    h('p.help-tip', null, icon('info'), h('span', null, h('strong', { text: `${U.tip}: ` }), document.createTextNode(H.tip))));
  const d = dialog({ title: t('helpUi.title', { screen: H.name }), body, wide: true, className: 'help-dialog', onClose,
    actions: [button({ label: U.gotIt, variant: 'primary', className: 'help-ok', onClick: () => d.close() })] });
  return d;
}
