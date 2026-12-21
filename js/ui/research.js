// The Research screen: the project in the lab, and the seven branches with what each next tier does.
import { BALANCE as B } from '../data/balance.js';
import { STRINGS, t } from '../data/strings.js';
import { BRANCHES, RESEARCH } from '../data/research.js';
import { projectInfo, focusDiscount } from '../sim/research.js';
import { formatMoney } from '../core/format.js';
import { play } from '../core/audio.js';
import { h, clear } from './dom.js';
import { icon } from './icons.js';
import { button, dialog, toast, progress, tabs } from './kit.js';
import { STARS } from '../data/stars.js';
import { TEAMS, teamOptions, teamPower, wageOf, starInfo, starSlots } from '../sim/staff.js';
import { portrait } from './portraits.js';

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
  const team = h('div.scroll.rs-list.st-list');
  const P = STRINGS.staff;
  let tab = 'lab';
  const tabsHost = tabs({ className: 'rs-tabs', initial: tab, onChange: (id) => { tab = id; }, items: [
    { id: 'lab', label: P.tabs.lab, iconName: 'research', render: () => h('div.rs-pane', null, top, list) },
    { id: 'team', label: P.tabs.team, iconName: 'worker', render: () => h('div.rs-pane', null, team) },
  ] });
  const el = h('div.screen.research', null,
    h('header.screen-head', null, icon('research', 'screen-icon'),
      h('div.screen-head-text', null, h('h1.screen-title', { text: STRINGS.screens.research.name }), h('p.screen-blurb', { text: STRINGS.screens.research.blurb }))),
    tabsHost);

  // ---------- The team ----------
  const teamEffect = (s, id) => {
    const p = teamPower(s, id);
    const B2 = B.staff;
    if (id === 'design') return t('staff.effect.design', { points: Math.round(p * B2.design) });
    return t(`staff.effect.${id}`, { pct: Math.round(p * B2[id] * 100) });
  };
  function renderTeam() {
    const s = state();
    clear(team);
    if (s.level < B.staff.unlockLevel) team.append(h('p.sup-intro', { text: P.locked }));
    for (const id of TEAMS) {
      const tm = s.staff.teams[id];
      const o = teamOptions(s, id);
      team.append(h('section.rs-card.st-team', { data: { team: id } },
        h('div.rs-head', null, icon(id === 'engineering' ? 'research' : id === 'design' ? 'focus_style' : id === 'factory' ? 'factory' : 'marketing', 'rs-icon'), h('strong.rs-name', { text: P.teams[id] }),
          h('span.rs-pips', null, [0, 1, 2, 3, 4].map((i) => h(`span.rs-pip${i < tm.size ? '.is-on' : ''}`)))),
        h('p.rs-sub', { text: P.teamText[id] }),
        h('p.rs-next', { text: tm.size ? teamEffect(s, id) : P.sizeNone }),
        h('p.rs-sub', { text: [tm.size ? t('staff.size', { count: tm.size }) : P.sizeNone, t('staff.skill', { skill: tm.skill }), tm.size ? t('staff.wages', { cost: formatMoney(tm.size * wageOf(tm.skill)) }) : null].filter(Boolean).join(' · ') }),
        s.level >= B.staff.unlockLevel ? h('div.row.st-buttons', null,
          button({ label: o.hire.max ? P.full : t('staff.hire', { cost: formatMoney(o.hire.cost) }), variant: 'primary', locked: !o.hire.ok, sound: null, className: `st-hire st-hire-${id}`, onClick: () => act(id, 'hire', o.hire) }),
          button({ label: o.train.max ? P.maxSkill : t('staff.train', { cost: formatMoney(o.train.cost) }), locked: !o.train.ok, sound: null, className: `st-train st-train-${id}`, onClick: () => act(id, 'train', o.train) }),
          tm.size ? button({ label: P.fire, className: `btn-danger st-fire st-fire-${id}`, onClick: () => act(id, 'fire', o.fire) }) : null) : null));
    }
    // Star hires
    const slots = starSlots(s);
    team.append(h('p.sup-intro.st-stars-head', null, h('strong', { text: P.starsTitle }), h('span', { text: ` ${slots ? P.starsText : P.starsLocked}` })));
    for (const star of STARS) {
      const S2 = STRINGS.stars[star.id];
      const info = starInfo(s, star.id);
      const hired = s.staff.stars.includes(star.id);
      team.append(h(`section.rs-card.st-star${hired ? '.is-hired' : ''}`, { data: { star: star.id } },
        h('div.rs-head', null, h('span.mini-face.st-face', { html: portrait(`star_${star.id}`, hired ? 'happy' : 'neutral') }), h('strong.rs-name', { text: S2.name }), hired ? h('span.mk-tag.is-strength', { text: P.hired }) : null),
        h('p.rs-sub', { text: S2.role }),
        h('p.rs-next', { text: S2.perk }),
        h('p.rs-sub', { text: t('staff.starMeta', { fee: formatMoney(star.fee), wage: formatMoney(star.wage) }) }),
        hired ? button({ label: P.letGo, className: 'btn-danger st-letgo', onClick: () => letGo(star.id) })
          : slots ? button({ label: t('staff.hireStar', { fee: formatMoney(star.fee) }), variant: 'primary', locked: !info.ok, sound: null, className: `st-sign st-sign-${star.id}`, onClick: () => {
            const now = starInfo(state(), star.id);
            if (now.reason === 'full') { play('ui_denied'); toast(P.starsFull, 'warn'); return; }
            if (now.reason === 'cash') { play('ui_denied'); toast(t('staff.cannotAfford', { cost: formatMoney(star.fee) }), 'warn'); return; }
            if (!now.ok) return;
            play('contract_sign');
            store.dispatch({ type: 'hireStar', star: star.id });
            toast(t('staff.signed', { name: S2.name }), 'good');
          } }) : null));
    }
  }
  function act(id, what, option) {
    if (what !== 'fire' && !option.ok) { play('ui_denied'); if (!option.max) toast(t('staff.cannotAfford', { cost: formatMoney(option.cost) }), 'warn'); return; }
    play(what === 'fire' ? 'ui_tap' : 'cash_out');
    store.dispatch({ type: 'changeTeam', team: id, what });
  }
  function letGo(id) {
    const name = STRINGS.stars[id].name;
    const d = dialog({ title: t('staff.letGoTitle', { name }), body: h('p.dialog-text', { text: P.letGoText }),
      actions: [button({ label: P.keep, onClick: () => d.close() }), button({ label: P.letGoYes, className: 'btn-danger st-letgo-yes', onClick: () => { d.close(); store.dispatch({ type: 'letStarGo', star: id }); } })] });
  }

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
  const keyOf = (s) => JSON.stringify([s.research, s.staff, s.level, s.cash >= 300000 ? 1 : Math.floor(s.cash / 500), s.brand.focus]);
  function render() {
    const s = state();
    drawn = keyOf(s);
    renderTeam();
    renderTop();
    clear(list);
    if (s.level < B.research.unlockLevel) list.append(h('p.sup-intro', { text: K.level1 }));
    for (const b of BRANCHES) list.append(card(b));
  }

  let seen = false;
  const stop = store.subscribe((s) => {
    if (!el.isConnected) { if (seen) stop(); return; }
    seen = true;
    if (keyOf(s) !== drawn) render();
  });
  render();
  return { el, leave() { stop(); return true; }, debug: { setTab: (id) => { tabsHost.selectTab(id); return id; } } };
}
