// The trophy cabinet: four shelves of trophies, each shown in its metal once won (with the date), or as a
// dark shape with what it takes to win it.
import { STRINGS, t } from '../data/strings.js';
import { BALANCE as B } from '../data/balance.js';
import { TROPHIES, TROPHY_SHELVES } from '../data/trophies.js';
import { formatMoney, formatNumber, formatDate } from '../core/format.js';
import { h } from './dom.js';
import { button, dialog } from './kit.js';
import { trophyArt } from './ceremony.js';
import { trophyCount } from '../sim/trophies.js';

const TR = () => STRINGS.trophies;

// What a trophy takes, with its numbers filled in.
export function trophyHow(id) {
  const T = B.trophies;
  return t(`trophies.how.${id}`, {
    sold100: formatNumber(T.sold100), sold10000: formatNumber(T.sold10000), bestSeller: formatNumber(T.bestSeller), shapes: T.shapes,
    speed: T.speed, safety: T.safety, efficiency: T.efficiency, style: T.style, review: T.review, cash: formatMoney(T.cash), orders: T.orders, streak: T.streak,
  });
}

export function openTrophies(state, { onClose } = {}) {
  const earned = state.trophies ? state.trophies.earned : {};
  const shelves = TROPHY_SHELVES.map((shelf) => h('section.tr-shelf', { data: { shelf } },
    h('p.list-head', { text: TR().shelves[shelf] }),
    h('div.tr-row', null, TROPHIES.filter((x) => x.shelf === shelf).map((x) => {
      const won = x.id in earned;
      return h(`div.tr-item${won ? '.is-won' : ''}`, { data: { trophy: x.id } },
        h('span.tr-cup', { html: trophyArt(x.metal) }),
        h('strong.tr-name', { text: TR().names[x.id] }),
        h('span.tr-how', { text: trophyHow(x.id) }),
        h('span.tr-when', { text: won ? t('trophies.earnedOn', { date: formatDate(earned[x.id]) }) : TR().locked }));
    })),
    h('div.tr-board')));
  const body = h('div.tr-body', null,
    h('p.tr-count', { text: t('trophies.count', { count: trophyCount(state), total: TROPHIES.length }) }),
    h('p.hint', { text: TR().intro }),
    h('div.scroll.tr-shelves', null, ...shelves));
  const d = dialog({ title: TR().title, wide: true, className: 'trophy-dialog', body, onClose,
    actions: [button({ label: TR().close, variant: 'primary', className: 'tr-close', onClick: () => d.close() })] });
  return d;
}
