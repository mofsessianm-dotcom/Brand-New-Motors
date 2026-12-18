// The Research screen: the project in the lab, and the seven branches with what each next tier does.
import { BALANCE as B } from '../data/balance.js';
import { STRINGS, t } from '../data/strings.js';
import { BRANCHES, RESEARCH } from '../data/research.js';
import { projectInfo, focusDiscount } from '../sim/research.js';
import { formatMoney } from '../core/format.js';
import { play } from '../core/audio.js';
import { h, clear } from './dom.js';
import { icon } from './icons.js';
import { button, dialog, toast, progress } from './kit.js';

const K = STRINGS.research;
const BRANCH_ICONS = { engines: 'engine_workshop', electric: 'focus_eco', chassis: 'factory', safety: 'focus_safety', comfort: 'focus_luxury', manufacturing: 'station_assembly', design: 'focus_style' };
const pct = (v) => Math.round(v * 100);

// One tier's effects in words.
export function effectText(fx) {
  const out = [];
  if (fx.tech) out.push(K.effects.tech);
  if (fx.ratings) out.push(t('research.effects.ratings', { list: Object.entries(fx.ratings).map(([r, v]) => `+${v} ${STRINGS.ratings[r]}`).join(', ') }));
  for (const key of ['weight', 'faultCut', 'upgradeCut', 'cellCut', 'range']) if (fx[key]) out.push(t(`research.effects.${key}`, { pct: pct(fx[key]) }));
  if (fx.unlock) out.push(K.effects.unlock[fx.unlock]);
  return out.join('. ');
}

export function createResearch({ store }) {
  const state = () => store.get();
  const top = h('div.rs-top');
  const list = h('div.scroll.rs-list');
  const el = h('div.screen.research', null,
    h('header.screen-head', null, icon('research', 'screen-icon'),
      h('div.screen-head-text', null, h('h1.screen-title', { text: STRINGS.screens.research.name }), h('p.screen-blurb', { text: STRINGS.screens.research.blurb }))),
    top, list);

  function cancelDialog() {
    const d = dialog({ title: K.cancelTitle, body: h('p.dialog-text', { text: K.cancelText }),
      actions: [button({ label: K.keep, onClick: () => d.close() }), button({ label: K.cancelYes, className: 'btn-danger rs-cancel-yes', onClick: () => { d.close(); store.dispatch({ type: 'cancelResearch' }); } })] });
  }

  function renderTop() {
    const s = state();
    clear(top);
    const p = s.research.project;
    if (!p) { top.append(h('div.rs-project.panel', null, icon('research', 'rs-project-icon'), h('span.rs-main', null, h('strong', { text: K.projectNone })))); return; }
    top.append(h('div.rs-project.panel.is-busy', null, icon(BRANCH_ICONS[p.branch], 'rs-project-icon'),
      h('span.rs-main', null, h('strong', { text: t('research.project', { branch: K.branches[p.branch], tier: p.tier }) }),
        progress(1 - p.left / p.total), h('span.rs-sub', { text: `${t('research.projectLeft', { weeks: Math.ceil(p.left) })} · ${effectText(RESEARCH[p.branch][p.tier - 1])}` })),
      button({ label: K.cancel, className: 'btn-danger rs-cancel', onClick: cancelDialog })));
  }

  function card(branch) {
    const s = state();
    const done = s.research.done[branch];
    const info = projectInfo(s, branch);
    const pips = h('span.rs-pips', { role: 'img', 'aria-label': t('research.tiers', { done }) }, [0, 1, 2, 3, 4].map((i) => h(`span.rs-pip${i < done ? '.is-on' : ''}${s.research.project && s.research.project.branch === branch && i === done ? '.is-busy' : ''}`)));
    const off = focusDiscount(s, branch);
    const body = [
      h('div.rs-head', null, icon(BRANCH_ICONS[branch], 'rs-icon'), h('strong.rs-name', { text: K.branches[branch] }), pips),
      h('p.rs-sub', { text: K.blurbs[branch] }),
    ];
    if (done >= 5) body.push(h('p.rs-next', null, icon('check'), h('span', { text: K.done })));
    else {
      body.push(h('p.rs-next', { text: t('research.next', { effect: effectText(RESEARCH[branch][done]) }) }));
      const meta = [t('research.tier', { tier: done + 1 }), t('research.weeks', { weeks: info.weeks })];
      if (off > 0) meta.push(t('research.focusOff', { pct: pct(off) }));
      body.push(h('p.rs-sub', { text: meta.join(' · ') }));
      if (info.reason === 'level') body.push(h('p.chip.rs-lock', null, icon('lock'), h('span', { text: t('research.locked', { tier: info.tier, level: info.level }) })));
      else if (!(s.research.project && s.research.project.branch === branch)) {
        body.push(button({ label: t('research.start', { cost: formatMoney(info.cost) }), variant: 'primary', locked: !info.ok, sound: null, className: `rs-start rs-start-${branch}`, onClick: () => {
          const now = projectInfo(state(), branch);
          if (now.reason === 'busy') { play('ui_denied'); toast(K.busy, 'warn'); return; }
          if (now.reason === 'cash') { play('ui_denied'); toast(t('research.cannotAfford', { cost: formatMoney(now.cost) }), 'warn'); return; }
          if (!now.ok) return;
          play('ui_confirm');
          store.dispatch({ type: 'startResearch', branch });
          toast(K.started, 'good');
        } }));
      }
    }
    return h('section.rs-card', { data: { branch } }, body);
  }

  let drawn = '';
  function render() {
    const s = state();
    drawn = JSON.stringify([s.research, s.level, s.cash >= 300000 ? 1 : Math.floor(s.cash / 1000), s.brand.focus]);
    renderTop();
    clear(list);
    if (s.level < B.research.unlockLevel) list.append(h('p.sup-intro', { text: K.level1 }));
    for (const b of BRANCHES) list.append(card(b));
  }

  let seen = false;
  const stop = store.subscribe((s) => {
    if (!el.isConnected) { if (seen) stop(); return; }
    seen = true;
    if (JSON.stringify([s.research, s.level, s.cash >= 300000 ? 1 : Math.floor(s.cash / 1000), s.brand.focus]) !== drawn) render();
  });
  render();
  return { el, leave() { stop(); return true; } };
}
