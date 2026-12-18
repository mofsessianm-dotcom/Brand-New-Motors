// The intro: five short pages on what the game is about and how it works. Shown when a new brand
// starts, and again from How to play. It can be skipped at any time.
import { STRINGS, t } from '../data/strings.js';
import { renderCar } from './car.js';
import { renderLogo } from './logo.js';
import { h, clear } from './dom.js';
import { icon } from './icons.js';
import { button, dialog } from './kit.js';

function picture(n, { colours, logo, design }) {
  const car = () => h('div.intro-car', { html: renderCar(design, { colours, logo, fit: true }) });
  switch (n) {
    case 0: return h('div.intro-pic.intro-garage', null, h('span.intro-logo', { html: renderLogo(logo, { colours }) }));
    case 1: return h('div.intro-pic', null, car(), h('div.intro-bars', null, ...[0.72, 0.45, 0.6].map((v) => h('span.intro-bar', null, h('i', { style: { width: `${v * 100}%` } })))));
    case 2: return h('div.intro-pic.intro-flow', null, ...['cash', 'parts_shop', 'check'].flatMap((k, i) => [i ? icon('next', 'intro-arrow') : null, h('span.intro-step', null, icon(k))]).filter(Boolean));
    case 3: return h('div.intro-pic.intro-road', null, ...[1, 2, 3, 4, 5].map((lv) => h(`span.road-stop${lv === 1 ? '.is-now' : ''}`, null, h('span.road-pip', { text: String(lv) }))));
    default: return h('div.intro-pic', null, h('span.moment-star', null, icon('star')));
  }
}

export function openIntro({ colours, logo, design, onDone }) {
  const pages = STRINGS.intro.pages;
  let n = 0;
  const body = h('div.intro');
  const back = button({ label: STRINGS.intro.back, iconName: 'undo', className: 'intro-back', onClick: () => { n -= 1; draw(); } });
  const next = button({ label: STRINGS.intro.next, variant: 'primary', className: 'intro-next', onClick: () => { if (n < pages.length - 1) { n += 1; draw(); } else d.close(); } });
  const d = dialog({ title: STRINGS.intro.title, body, actions: [back, next], onClose: onDone, className: 'intro-dialog', wide: true });
  function draw() {
    clear(body);
    const p = pages[n];
    body.append(picture(n, { colours, logo, design }),
      h('p.intro-step-count', { text: t('intro.step', { n: n + 1, total: pages.length }) }),
      h('h3.intro-title', { text: p.title }),
      h('p.intro-text', { text: p.text }),
      h('div.intro-dots', null, ...pages.map((_, i) => h(`span.intro-dot${i === n ? '.is-on' : ''}`))));
    back.hidden = n === 0;
    next.querySelector('.btn-label').textContent = n === pages.length - 1 ? STRINGS.intro.done : STRINGS.intro.next;
  }
  draw();
  return d;
}
