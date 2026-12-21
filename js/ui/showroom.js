// The showroom: every car the brand has ever launched, one at a time on a lit turntable in a showroom
// hall (the `showroom_hall` art slot, drawn in code until a file is supplied), with what it achieved,
// arrows and a strip of every car to move between them, and a swipe on touch screens.
import { STRINGS, t } from '../data/strings.js';
import { RATINGS } from '../data/parts.js';
import { formatMoney, formatNumber, formatDate } from '../core/format.js';
import { play } from '../core/audio.js';
import { artFile, getSvg, recolour } from '../core/assets.js';
import { mixHex } from '../data/palette.js';
import { h, clear } from './dom.js';
import { icon } from './icons.js';
import { button, dialog } from './kit.js';
import { renderCar } from './car.js';
import { renderLogo } from './logo.js';
import { carStats } from '../sim/car.js';
import { statsCtx } from '../sim/research.js';
import { brandHexes } from '../sim/state.js';

const S = () => STRINGS.showroomHall;
let serial = 0;

// The hall: a glass wall onto the city at night, light rails, banners in the brand colours and a polished floor.
export function showroomArt(colours, logo) {
  const svg = getSvg('scenes', 'showroom_hall');
  if (svg) return recolour(svg, colours[0], colours[1]);
  const file = artFile('scenes', 'showroom_hall');
  if (file) return `<img src="${file.path}" alt="" draggable="false" class="sr-art">`;
  serial += 1;
  const u = `sh${serial}`;
  const [one, two] = colours;
  const badge = (x) => (logo ? renderLogo(logo, { colours }).replace('<svg ', `<svg x="${x - 13}" y="44" width="26" height="26" `) : '');
  let city = '';
  let n = 11;
  for (let x = 40; x < 360; x += 9) { n = (n * 9301 + 49297) % 233280; const hgt = 18 + (n % 46); city += `<rect x="${x}" y="${128 - hgt}" width="8" height="${hgt}" fill="#1a2234"/>`; for (let wy = 128 - hgt + 4; wy < 124; wy += 6) if ((n + wy) % 3) city += `<rect x="${x + 2}" y="${wy}" width="1.6" height="2" fill="#ffd58a" fill-opacity=".7"/>`; }
  return `<svg viewBox="0 0 400 220" class="sr-art" aria-hidden="true" preserveAspectRatio="xMidYMax slice">
    <defs><linearGradient id="${u}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1322"/><stop offset="1" stop-color="#2a2238"/></linearGradient>
      <linearGradient id="${u}fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2d33"/><stop offset="1" stop-color="#101113"/></linearGradient>
      <linearGradient id="${u}cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6d8" stop-opacity=".28"/><stop offset="1" stop-color="#fff6d8" stop-opacity="0"/></linearGradient></defs>
    <rect width="400" height="220" fill="#15161a"/>
    <rect x="30" y="24" width="340" height="106" fill="url(#${u}sky)"/>${city}
    ${[30, 98, 166, 234, 302, 370].map((x) => `<rect x="${x - 2}" y="24" width="4" height="106" fill="#2c2e34"/>`).join('')}
    <rect x="30" y="22" width="340" height="4" fill="#3a3c42"/><rect x="30" y="128" width="340" height="4" fill="#3a3c42"/>
    <rect x="0" y="0" width="400" height="14" fill="#0e0f11"/>${[60, 140, 200, 260, 340].map((x) => `<rect x="${x - 14}" y="12" width="28" height="3" rx="1.5" fill="#fff6d8" fill-opacity=".85"/>`).join('')}
    <path d="M168 15L130 186H270L232 15Z" fill="url(#${u}cone)"/>
    ${[[8, one], [372, two]].map(([x, c]) => `<rect x="${x}" y="30" width="20" height="96" fill="${mixHex(c, '#0c0d0f', 0.25)}"/><rect x="${x}" y="30" width="20" height="4" fill="#fff" fill-opacity=".2"/>${badge(x + 10)}`).join('')}
    <rect y="132" width="400" height="88" fill="url(#${u}fl)"/><rect y="132" width="400" height="1.4" fill="#fff" fill-opacity=".12"/>
    <path d="M30 136H370L400 220H0Z" fill="#fff" fill-opacity=".025"/>
    ${[60, 140, 260, 340].map((x) => `<ellipse cx="${x}" cy="150" rx="18" ry="2" fill="#fff6d8" fill-opacity=".08"/>`).join('')}
  </svg>`;
}

/**
 * Opens the showroom.
 * @param modelId  the car to show first (the newest when left out)
 * @param onDesign opens the Car Designer, for the empty showroom
 */
export function openShowroom(state, { modelId = null, onDesign, onClose } = {}) {
  const cars = state.models.slice().sort((a, b) => a.launchedWeek - b.launchedWeek || a.id - b.id);
  const colours = brandHexes(state);
  const ctx = statsCtx(state);
  const top = cars.reduce((best, m) => (m.sold > (best ? best.sold : 0) ? m : best), null);
  let index = Math.max(0, cars.findIndex((m) => m.id === modelId));
  if (modelId === null) index = cars.length - 1;

  const carBox = h('div.sr-car');
  const stage = h('div.sr-stage', { data: { clipped: '' } }, h('div.sr-back', { html: showroomArt(colours, state.brand.logo) }), carBox, h('div.sr-sweep'));
  const info = h('div.sr-info');
  const strip = h('div.sr-strip');
  const prev = button({ iconName: 'next', variant: 'round', title: S().prev, ariaLabel: S().prev, className: 'sr-prev', onClick: () => go(-1) });
  const next = button({ iconName: 'next', variant: 'round', title: S().next, ariaLabel: S().next, className: 'sr-next', onClick: () => go(1) });
  const counter = h('span.chip.sr-count');
  const nav = h('div.row.sr-nav', null, prev, counter, next);
  const body = h('div.sr-body', null, h('div.sr-show', null, stage, nav), info, strip);
  const actions = [button({ label: S().close, variant: cars.length ? 'primary' : 'secondary', className: 'sr-close', onClick: () => d.close() })];
  const d = dialog({ title: t('showroomHall.title', { brand: state.brand.name }), wide: true, solid: true, className: 'showroom-dialog', body, actions, onClose });

  // A swipe across the stage moves to the next or previous car.
  let downX = null;
  stage.addEventListener('pointerdown', (e) => { downX = e.clientX; });
  stage.addEventListener('pointerup', (e) => { if (downX === null) return; const dx = e.clientX - downX; downX = null; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); });

  if (!cars.length) {
    body.classList.add('is-empty');
    nav.hidden = true; strip.hidden = true;
    carBox.append(h('div.sr-empty-stand'));
    info.append(h('p.sr-empty', { text: S().empty }), onDesign ? button({ label: S().design, variant: 'primary', className: 'sr-design', onClick: () => { d.close(); onDesign(); } }) : null);
    return d;
  }

  const thumbs = cars.map((m, i) => {
    const b = h('button.sr-thumb', { type: 'button', 'aria-pressed': 'false', title: m.name, data: { model: m.id } },
      h('span.sr-thumb-art', { html: renderCar(m.design, { colours, logo: state.brand.logo, fit: true, ground: false }) }), h('span.sr-thumb-name', { text: m.name }));
    b.addEventListener('click', () => { if (i !== index) { play('ui_tap'); show(i, i > index ? 1 : -1); } });
    strip.append(b);
    return b;
  });

  function facts(m) {
    const st = carStats(m.design, ctx);
    const best = RATINGS.slice().sort((a, b) => st.ratings[b] - st.ratings[a]).slice(0, 3);
    const sold = m.sold === 0 ? S().soldNone : m.sold === 1 ? S().soldOne : t('showroomHall.sold', { count: formatNumber(m.sold) });
    const engine = m.design.ownEngine && m.design.parts.powertrain === 'own' ? t('showroomHall.ownEngine', { engine: m.design.ownEngine.name || '' }) : STRINGS.parts[m.design.parts.powertrain] || '';
    clear(info).append(
      h('h3.sr-name', { text: m.name }),
      h('div.row.sr-chips', null,
        h(`span.chip.sr-state${m.onSale ? '.is-on' : ''}`, { text: m.onSale ? S().onSale : S().offSale }),
        top && top.id === m.id && m.sold > 0 ? h('span.chip.sr-ribbon', null, icon('star'), h('span', { text: S().bestSeller })) : null),
      m.review ? h('div.sr-review', null, h('span.sr-stamp', { text: m.review.score.toFixed(1) }), h('span', { text: t('showroomHall.review', { magazine: STRINGS.review.magazine, score: m.review.score.toFixed(1) }) }))
        : h('p.hint', { text: S().noReview }),
      h('ul.sr-facts', null,
        h('li', null, icon('calendar'), h('span', { text: t('showroomHall.launched', { date: formatDate(m.launchedWeek) }) })),
        h('li', null, icon('car_designer'), h('span', { text: sold })),
        h('li', null, icon('cash'), h('span', { text: `${t('showroomHall.price', { price: formatMoney(m.price) })} · ${t('showroomHall.earned', { money: formatMoney(Math.round(m.revenue)) })}` })),
        h('li', null, icon('parts_shop'), h('span', { text: [STRINGS.bodies[m.design.body], engine].filter(Boolean).join(' · ') }))),
      h('p.list-head', { text: S().bestAt }),
      h('div.row.sr-best', null, best.map((r) => h('span.chip', { text: `${STRINGS.ratings[r]} ${Math.round(st.ratings[r])}` }))));
  }

  function show(i, dir = 0) {
    index = i;
    const m = cars[i];
    const art = h(`div.sr-car-art${dir ? (dir > 0 ? '.from-right' : '.from-left') : ''}`, { html: renderCar(m.design, { colours, logo: state.brand.logo, podium: true, title: m.name }) });
    clear(carBox).append(art);
    facts(m);
    counter.textContent = t('showroomHall.count', { n: i + 1, total: cars.length });
    thumbs.forEach((b, k) => b.setAttribute('aria-pressed', k === i ? 'true' : 'false'));
    // Keep the chosen car in view inside the strip, without moving the rest of the dialog.
    const tb = thumbs[i];
    if (tb.offsetTop < strip.scrollTop) strip.scrollTop = tb.offsetTop;
    else if (tb.offsetTop + tb.offsetHeight > strip.scrollTop + strip.clientHeight) strip.scrollTop = tb.offsetTop + tb.offsetHeight - strip.clientHeight;
    prev.classList.toggle('is-locked', i === 0);
    next.classList.toggle('is-locked', i === cars.length - 1);
  }
  function go(step) {
    const i = index + step;
    if (i < 0 || i >= cars.length) { play('ui_denied'); return; }
    play('ui_tap');
    show(i, step);
  }

  show(index);
  return d;
}
