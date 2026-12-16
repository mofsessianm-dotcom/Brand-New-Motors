// A test page: thirty random valid cars at a glance. Opened from the test tools.
import { STRINGS } from '../data/strings.js';
import { randomDesign } from '../sim/car.js';
import { h, clear } from './dom.js';
import { button } from './kit.js';
import { renderCar } from './car.js';

export function buildCarSheet(getContext) {
  let page = 0;
  const grid = h('div.scroll.sheet-grid.car-sheet');
  const fill = () => {
    clear(grid);
    const { colours, logo } = getContext();
    let rng = 1000 + page * 97;
    for (let i = 1; i <= 30; i += 1) {
      let design;
      [design, rng] = randomDesign(rng);
      grid.append(h('div.sheet-cell', null, h('span.sheet-car', { html: renderCar(design, { colours, logo }) }),
        h('span.sheet-n', { text: `${page * 30 + i} · ${STRINGS.bodies[design.body]}` })));
    }
    grid.scrollTop = 0;
  };
  fill();
  return h('div.screen.gallery', null,
    h('header.screen-head', null, h('div.screen-head-text', null, h('h1.screen-title', { text: STRINGS.designer.cars.title })),
      button({ label: STRINGS.designer.cars.more, iconName: 'reroll', sound: 'ui_reroll', onClick: () => { page += 1; fill(); } })),
    grid);
}
