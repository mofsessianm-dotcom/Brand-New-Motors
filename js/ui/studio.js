// The Brand Studio: logo maker, name and slogan, colours, focus areas and the Brand Card.
// The player works on a draft. Saving sends one setBrand action; focus areas have their own action.
import { BALANCE as B } from '../data/balance.js';
import { STRINGS, t } from '../data/strings.js';
import { PALETTE, paletteHex } from '../data/palette.js';
import { NAME_MAX, SLOGAN_MAX } from '../data/names.js';
import { FOCUS_AREAS } from '../data/focus.js';
import { BUYER_GROUPS } from '../data/buyers.js';
import { LOGO_SHAPES, LOGO_EMBLEMS, LOGO_LETTERS, LOGO_ACCENTS, TEXT_PATHS, COLOUR_ROLES, LOGO_LIMITS as L, LOGO_PATTERNS, LOGO_FINISHES, OUTLINE_WIDTHS, TEXT_FONTS, shapeById, accentById } from '../data/logo-parts.js';
import { dateOf } from '../sim/state.js';
import { rebrandCost, checkBrand, focusChange } from '../sim/reduce.js';
import { randomLogo, makeLayer, clampLayer, roleHex } from '../sim/logo.js';
import { checkText } from '../sim/text-filter.js';
import { suggestName, suggestSlogan } from '../sim/names.js';
import { overallAwareness, overallReputation, overallIdentity, awarenessOfGroup } from '../sim/meters.js';
import { formatMoney } from '../core/format.js';
import { play } from '../core/audio.js';
import { h, clear } from './dom.js';
import { icon } from './icons.js';
import { button, tabs, slider, segmented, field, ratingBar, toast, dialog } from './kit.js';
import { renderLogo } from './logo.js';
import { accentIsBrightened } from './theme.js';

const HISTORY_MAX = 60;
const copy = (o) => JSON.parse(JSON.stringify(o));
const draftOf = (brand) => copy({ name: brand.name, slogan: brand.slogan, logo: brand.logo, colours: brand.colours });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// The message shown under a text box when what was typed is not allowed.
export function problemText(reason, max, suggestion) {
  return t(`studio.problems.${reason}`, { max, suggestion });
}

export function createStudio({ store, previewColours, newSeed, onLeft, onMuseum }) {
  let draft = draftOf(store.get().brand);
  let typed = { name: draft.name, slogan: draft.slogan }; // what is in the text boxes, valid or not
  let undoStack = [];
  let redoStack = [];
  let selected = 1;
  let logoPane = 'look';   // the badge editor's two tabs: what a layer looks like, and where it sits
  let rng = newSeed();
  let focusPick = [...store.get().brand.focus];
  let activeTab = 'logo';

  const hexes = () => draft.colours.map(paletteHex);
  const saved = () => draftOf(store.get().brand);
  const dirty = () => !same(draft, saved());
  const nameCheck = () => checkText(typed.name, { max: NAME_MAX });
  const sloganCheck = () => checkText(typed.slogan, { max: SLOGAN_MAX, allowEmpty: true });

  // ---- Frame ----
  const body = h('div.studio-body');
  const status = h('span.studio-status');
  const undoBtn = button({ iconName: 'undo', variant: 'round', title: STRINGS.studio.undo, onClick: () => undo() });
  const redoBtn = button({ iconName: 'redo', variant: 'round', title: STRINGS.studio.redo, onClick: () => redo() });
  const discardBtn = button({ label: STRINGS.studio.discard, onClick: () => discard() });
  const saveBtn = button({ label: STRINGS.studio.save, variant: 'primary', sound: 'ui_confirm', onClick: () => save() });
  const tabBar = tabs({
    className: 'studio-tabs',
    items: ['logo', 'name', 'colours', 'focus', 'card'].map((id) => ({ id, label: STRINGS.studio.tabs[id], render: () => h('span') })),
    onChange: (id) => { activeTab = id; renderTab(); },
  });
  tabBar.querySelector('.tabs-body').remove();
  const el = h('div.screen.studio', null, tabBar, body,
    h('footer.studio-foot', null, undoBtn, redoBtn, status, discardBtn, saveBtn));

  function refreshFoot() {
    const isDirty = dirty();
    const cost = rebrandCost(store.get());
    undoBtn.classList.toggle('is-locked', !undoStack.length);
    redoBtn.classList.toggle('is-locked', !redoStack.length);
    discardBtn.classList.toggle('is-locked', !isDirty);
    saveBtn.classList.toggle('is-locked', !isDirty);
    saveBtn.querySelector('.btn-label').textContent = cost ? t('studio.rebrand', { cost: formatMoney(cost) }) : STRINGS.studio.save;
    status.textContent = isDirty ? (cost ? t('studio.costNote', { cost: formatMoney(cost) }) : STRINGS.studio.unsaved) : STRINGS.studio.saved;
    status.classList.toggle('is-dirty', isDirty);
  }

  // Every change to the draft goes through here, so undo and the live preview always work.
  function change(mutate, { keepRedo = false, rerender = true } = {}) {
    const before = copy(draft);
    mutate(draft);
    if (same(before, draft)) return;
    undoStack.push(before);
    if (undoStack.length > HISTORY_MAX) undoStack.shift();
    if (!keepRedo) redoStack = [];
    afterChange(rerender);
  }

  function afterChange(rerender = true) {
    previewColours(hexes());
    refreshFoot();
    if (rerender) renderTab();
  }

  function restore(from, to) {
    if (!from.length) { play('ui_denied'); return; }
    to.push(copy(draft));
    draft = from.pop();
    typed = { name: draft.name, slogan: draft.slogan };
    selected = Math.min(selected, draft.logo.layers.length - 1);
    afterChange();
  }
  const undo = () => restore(undoStack, redoStack);
  const redo = () => restore(redoStack, undoStack);

  function discard() {
    if (!dirty()) { play('ui_denied'); return; }
    change((d) => { Object.assign(d, saved()); });
    typed = { name: draft.name, slogan: draft.slogan };
    selected = Math.min(selected, draft.logo.layers.length - 1);
    renderTab();
  }

  // Returns true when the draft is now the saved brand.
  function save(quiet) {
    if (!dirty()) { if (!quiet) play('ui_denied'); return true; }
    if (!checkBrand(draft)) { if (!quiet) toast(STRINGS.studio.fixName, 'warn'); return false; }
    const cost = rebrandCost(store.get());
    if (cost > store.get().cash) { toast(t('studio.cannotAfford', { cost: formatMoney(cost) }), 'warn'); return false; }
    store.dispatch({ type: 'setBrand', brand: draft });
    if (dirty()) return false;
    draft = saved();
    typed = { name: draft.name, slogan: draft.slogan };
    if (!quiet) toast(cost ? STRINGS.studio.rebrandToast : STRINGS.studio.savedToast, 'good');
    afterChange();
    return true;
  }

  // ================= Logo tab =================
  let stage = null;
  let selBox = null;

  function drawStage() {
    if (!stage) return;
    stage.querySelector('.stage-art').innerHTML = renderLogo(draft.logo, { colours: hexes(), interactive: true });
    placeSelection();
  }

  function placeSelection() {
    if (!stage || !selBox) return;
    const g = stage.querySelector(`[data-layer="${selected}"]`);
    if (!g) { selBox.hidden = true; return; }
    const r = g.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    selBox.hidden = false;
    const pad = 4;
    const left = Math.max(0, r.left - s.left - pad);
    const top = Math.max(0, r.top - s.top - pad);
    selBox.style.left = `${left}px`;
    selBox.style.top = `${top}px`;
    selBox.style.width = `${Math.min(s.width - left, r.width + pad * 2)}px`;
    selBox.style.height = `${Math.min(s.height - top, r.height + pad * 2)}px`;
  }

  function logoTab() {
    const layers = draft.logo.layers;
    selected = Math.max(0, Math.min(selected, layers.length - 1));
    const layer = layers[selected];

    // Stage: tap a layer to select it, drag to move it.
    selBox = h('div.stage-select', { hidden: true });
    stage = h('div.stage', null, h('div.stage-art'), selBox);
    let drag = null;
    stage.addEventListener('pointerdown', (e) => {
      const g = e.target.closest('[data-layer]');
      if (!g) return;
      const index = Number(g.dataset.layer);
      if (index !== selected) { selected = index; play('ui_tab'); renderControls(); placeSelection(); }
      const rect = stage.querySelector('svg').getBoundingClientRect();
      drag = { index, startX: e.clientX, startY: e.clientY, scale: 104 / rect.width, before: copy(draft), x: draft.logo.layers[index].x, y: draft.logo.layers[index].y, moved: false };
      stage.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    stage.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const l = draft.logo.layers[drag.index];
      const next = clampLayer({ ...l, x: drag.x + (e.clientX - drag.startX) * drag.scale, y: drag.y + (e.clientY - drag.startY) * drag.scale });
      if (next.x === l.x && next.y === l.y) return;
      drag.moved = true;
      draft.logo.layers[drag.index] = next;
      drawStage();
    });
    const endDrag = () => {
      if (!drag) return;
      if (drag.moved) {
        undoStack.push(drag.before);
        if (undoStack.length > HISTORY_MAX) undoStack.shift();
        redoStack = [];
        play('part_fit');
        refreshFoot();
      }
      drag = null;
    };
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);

    const surprise = button({ label: STRINGS.studio.surprise, iconName: 'reroll', variant: 'primary', sound: 'ui_reroll', onClick: () => {
      change((d) => { let logo; let colours; [logo, colours, rng] = randomLogo(rng, d.name); d.logo = logo; d.colours = colours; });
      selected = draft.logo.layers.findIndex((l) => l.kind === 'emblem');
      renderTab();
    } });

    const controls = h('div.scroll.studio-controls');
    const left = h('div.studio-stage-col', null, stage, surprise);
    const root = h('div.studio-logo', null, left, controls);

    function setLayer(patch, opts) {
      change((d) => { d.logo.layers[selected] = clampLayer({ ...d.logo.layers[selected], ...patch }); }, opts);
    }

    function renderControls() {
      clear(controls);
      const cur = draft.logo.layers[selected];
      const countOf = (kind) => draft.logo.layers.filter((l) => l.kind === kind).length;
      const counts = { text: countOf('text'), accent: countOf('accent'), emblem: countOf('emblem') };
      const room = draft.logo.layers.length < L.layersMax;

      // Layer row, top layer first, as in every drawing tool.
      const chips = h('div.layer-row', { role: 'group', 'aria-label': STRINGS.studio.layers });
      const order = draft.logo.layers.map((l, i) => i).reverse();
      for (const i of order) {
        const l = draft.logo.layers[i];
        chips.append(h(`button.layer-chip${i === selected ? '.is-active' : ''}`, { type: 'button', on: { click: () => { selected = i; play('ui_tab'); renderControls(); placeSelection(); } } },
          h('span', { text: STRINGS.studio.kinds[l.kind] })));
      }
      if (counts.emblem < L.emblemsMax && room) {
        chips.append(button({ label: STRINGS.studio.addEmblem, iconName: 'plus', className: 'layer-add', onClick: () => {
          change((d) => { d.logo.layers.push(makeLayer('emblem', 'star', { c: 'light', s: 0.4, y: -26 })); }, { rerender: false });
          selected = draft.logo.layers.length - 1; renderTab();
        } }));
      }
      if (counts.text < L.textsMax && room) {
        chips.append(button({ label: STRINGS.studio.addText, iconName: 'plus', className: 'layer-add', onClick: () => {
          change((d) => { d.logo.layers.push(makeLayer('text', '', { text: STRINGS.studio.defaultText, path: 'straight', c: 'light', y: 30, s: 0.7 })); }, { rerender: false });
          selected = draft.logo.layers.length - 1; renderTab();
        } }));
      }
      if (counts.accent < L.accentsMax && room) {
        chips.append(button({ label: STRINGS.studio.addAccent, iconName: 'plus', className: 'layer-add', onClick: () => {
          change((d) => { d.logo.layers.push(makeLayer('accent', 'underline', { c: 'light' })); }, { rerender: false });
          selected = draft.logo.layers.length - 1; renderTab();
        } }));
      }
      controls.append(chips);

      // Two tabs: what this layer looks like, and where it sits.
      controls.append(segmented({ ariaLabel: STRINGS.studio.layers, value: logoPane, className: 'studio-pane',
        options: ['look', 'place'].map((id) => ({ id, label: STRINGS.studio.panes[id] })), onChange: (id) => { logoPane = id; play('ui_tab'); renderControls(); } }));
      const swatchRow = (value, label, onPick) => {
        const row = h('div.swatch-row', { role: 'group', 'aria-label': label });
        for (const role of COLOUR_ROLES) {
          row.append(h(`button.swatch${value === role ? '.is-active' : ''}`, { type: 'button', title: STRINGS.studio.roles[role], 'aria-label': STRINGS.studio.roles[role],
            style: { background: roleHex(role, hexes()) }, on: { click: () => { play('paint_spray'); onPick(role); } } }));
        }
        return field(label, row);
      };
      const choice = (label, value, ids, names, onPick) => field(label, segmented({ ariaLabel: label, value, options: ids.map((id) => ({ id: String(id), label: names[id] })), onChange: onPick }));
      const removable = cur.kind === 'text' || cur.kind === 'accent' || (cur.kind === 'emblem' && counts.emblem > 1);

      if (logoPane === 'look') {
        if (cur.kind === 'text') {
          const msg = h('p.field-msg');
          const input = h('input.text-input', { type: 'text', maxlength: L.textMax, value: cur.text, 'aria-label': STRINGS.studio.textLabel, autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false' });
          input.addEventListener('input', () => {
            const c = checkText(input.value, { max: L.textMax });
            let suggestion;
            [suggestion] = suggestName(rng);
            msg.textContent = c.ok ? '' : problemText(c.reason, L.textMax, suggestion);
            msg.classList.toggle('is-bad', !c.ok);
            if (c.ok) setLayer({ text: c.text }, { rerender: false });
            drawStage();
          });
          controls.append(field(STRINGS.studio.textLabel, input), msg,
            choice(STRINGS.studio.textPath, cur.path, TEXT_PATHS, STRINGS.studio.paths, (id) => setLayer({ path: id, y: id === 'straight' ? cur.y : 0 })),
            choice(STRINGS.studio.font, cur.f || 'wide', TEXT_FONTS, STRINGS.studio.fonts, (id) => setLayer({ f: id })));
        } else {
          controls.append(button({ label: STRINGS.studio.change[cur.kind], iconName: 'next', className: 'btn-wide', onClick: () => openPicker(cur.kind) }));
        }
        controls.append(swatchRow(cur.c, STRINGS.studio.colour, (role) => setLayer({ c: role })));
        if (cur.kind === 'shape') {
          // The whole badge's finish, and the shape's pattern and outline.
          controls.append(choice(STRINGS.studio.finish, draft.logo.finish || 'flat', LOGO_FINISHES, STRINGS.studio.finishes, (id) => change((d) => { d.logo.finish = id; })),
            button({ label: `${STRINGS.studio.pattern}: ${STRINGS.studio.patterns[cur.p || 'none']}`, iconName: 'next', className: 'btn-wide studio-pattern', onClick: () => openPicker('pattern') }));
          if (cur.p && cur.p !== 'none') controls.append(swatchRow(cur.pc || 'b2', STRINGS.studio.patternColour, (role) => setLayer({ pc: role })));
        }
        if (cur.kind === 'shape' || cur.kind === 'emblem') {
          const o = cur.o ?? (cur.kind === 'shape' ? 2 : 0);
          controls.append(choice(STRINGS.studio.outline, String(o), OUTLINE_WIDTHS.map((_, k) => k), STRINGS.studio.outlines, (id) => setLayer({ o: Number(id) })));
          if (o > 0) controls.append(swatchRow(cur.oc || 'dark', STRINGS.studio.outlineColour, (role) => setLayer({ oc: role })));
        }
      } else {
        // Size and turn. The stage follows while dragging; the change is recorded on release.
        let before = null;
        const live = (patch) => { if (!before) before = copy(draft); draft.logo.layers[selected] = clampLayer({ ...draft.logo.layers[selected], ...patch }); drawStage(); };
        const commit = () => { if (before && !same(before, draft)) { undoStack.push(before); redoStack = []; refreshFoot(); } before = null; };
        controls.append(
          slider({ label: STRINGS.studio.size, value: Math.round(cur.s * 100), min: L.scaleMin * 100, max: L.scaleMax * 100, step: 2, format: (v) => `${v}%`, onInput: (v) => live({ s: v / 100 }), onChange: commit }),
          slider({ label: STRINGS.studio.turn, value: cur.r, min: -180, max: 180, step: 5, format: (v) => `${v}°`, onInput: (v) => live({ r: v }), onChange: commit }));
        // Order, centre, remove.
        const move = (dir) => {
          const j = selected + dir;
          if (j < 0 || j >= draft.logo.layers.length) { play('ui_denied'); return; }
          change((d) => { const a = d.logo.layers; [a[selected], a[j]] = [a[j], a[selected]]; }, { rerender: false });
          selected = j; renderTab();
        };
        controls.append(h('div.row.layer-actions', null,
          button({ iconName: 'up', label: STRINGS.studio.forward, onClick: () => move(1), locked: selected === draft.logo.layers.length - 1 }),
          button({ iconName: 'down', label: STRINGS.studio.back, onClick: () => move(-1), locked: selected === 0 }),
          button({ iconName: 'centre', label: STRINGS.studio.centre, onClick: () => setLayer({ x: 0, y: 0, r: 0 }) })));
        controls.append(h('p.hint', { text: STRINGS.studio.dragHint }));
      }
      if (removable) {
        controls.append(button({ iconName: 'trash', label: STRINGS.studio.remove, className: 'btn-danger layer-remove', onClick: () => {
          change((d) => { d.logo.layers.splice(selected, 1); }, { rerender: false });
          selected = Math.max(0, selected - 1); renderTab();
        } }));
      }
    }

    // A grid of every option, each drawn on the player's own logo.
    function openPicker(kind) {
      const base = copy(draft.logo);
      const grid = (ids, apply) => {
        const g = h('div.pick-grid');
        for (const id of ids) {
          const preview = copy(base);
          apply(preview.layers[selected], id, preview);
          const b = h(`button.pick${base.layers[selected].art === id ? '.is-active' : ''}`, { type: 'button', 'aria-label': id.replace(/_/g, ' '), html: renderLogo(preview, { colours: hexes() }) });
          b.addEventListener('click', () => { play('part_fit'); d.close(); change((dr) => { apply(dr.logo.layers[selected], id, dr.logo); }); });
          g.append(b);
        }
        return g;
      };
      let content;
      if (kind === 'pattern') {
        content = grid(LOGO_PATTERNS, (l, id) => { l.p = id; if (!l.pc) l.pc = 'b2'; });
        content.querySelectorAll('.pick').forEach((b, k) => b.classList.toggle('is-active', (base.layers[selected].p || 'none') === LOGO_PATTERNS[k]));
      } else if (kind === 'shape') {
        content = grid(LOGO_SHAPES.map((s) => s.id), (l, id, logo) => {
          const was = shapeById(l.art); const now = shapeById(id);
          l.art = id;
          // Keep an untouched emblem sitting nicely inside the new shape.
          const em = logo.layers.find((x) => x.kind === 'emblem');
          if (em && Math.abs(em.s - was.fit * l.s) < 0.02 && Math.abs(em.y - was.dy * l.s) < 0.6) { em.s = now.fit * l.s; em.y = now.dy * l.s; }
        });
      } else if (kind === 'emblem') {
        content = tabs({ items: [
          { id: 'pictures', label: STRINGS.studio.pictures, render: () => grid(LOGO_EMBLEMS, (l, id) => { l.art = id; }) },
          { id: 'letters', label: STRINGS.studio.letters, render: () => grid(LOGO_LETTERS, (l, id) => { l.art = id; }) },
        ], initial: base.layers[selected].art.startsWith('letter_') ? 'letters' : 'pictures' });
      } else {
        content = grid(LOGO_ACCENTS.map((a) => a.id), (l, id, logo) => {
          l.art = id;
          // Accents that belong behind the badge go to the back when first chosen.
          if (accentById(id).behind) { const i = logo.layers.indexOf(l); logo.layers.splice(i, 1); logo.layers.unshift(l); }
        });
      }
      const d = dialog({ title: STRINGS.studio.pick[kind], body: content, wide: true, onClose: () => { selected = Math.min(selected, draft.logo.layers.length - 1); renderTab(); } });
    }

    renderControls();
    requestAnimationFrame(drawStage);
    new ResizeObserver(placeSelection).observe(stage);
    return root;
  }

  // ================= Name tab =================
  function nameTab() {
    const preview = h('div.sign-preview');
    const drawPreview = () => {
      preview.style.background = hexes()[0];
      clear(preview).append(h('span.sign-logo', { html: renderLogo(draft.logo, { colours: hexes() }) }),
        h('span.sign-text', null, h('strong.sign-name', { text: draft.name }), h('span.sign-slogan', { text: draft.slogan || STRINGS.studio.sloganEmpty })));
      preview.style.color = getComputedStyle(el).getPropertyValue('--on-brand') || '#0b1220';
    };

    function box(key, label, max, check, okText, suggest) {
      const input = h('input.text-input', { type: 'text', maxlength: max, value: typed[key], 'aria-label': label, autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done' });
      const count = h('span.slider-value');
      const msg = h('p.field-msg');
      const use = h('div.row');
      const refresh = () => {
        const c = check();
        count.textContent = `${typed[key].length} / ${max}`;
        clear(use);
        if (c.ok) {
          msg.textContent = typed[key] ? okText : '';
          msg.classList.remove('is-bad');
        } else {
          let suggestion;
          [suggestion, rng] = suggest(rng);
          msg.textContent = problemText(c.reason, max, suggestion);
          msg.classList.add('is-bad');
          if (c.reason === 'rude' || c.reason === 'maker') {
            use.append(button({ label: t('studio.useSuggestion', { suggestion }), onClick: () => { input.value = suggestion; apply(); } }));
          }
        }
      };
      const apply = () => {
        typed[key] = input.value;
        const c = check();
        if (c.ok) change((d) => { d[key] = c.text; }, { rerender: false });
        refresh();
        drawPreview();
      };
      input.addEventListener('input', apply);
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });
      refresh();
      return { input, block: h('div.field', null, h('span.field-head', null, h('span.field-label', { text: label }), count), input, msg, use), set(v) { input.value = v; apply(); } };
    }

    const nameBox = box('name', STRINGS.studio.nameLabel, NAME_MAX, nameCheck, STRINGS.studio.nameOk, (r) => suggestName(r, draft.name));
    const sloganBox = box('slogan', STRINGS.studio.sloganLabel, SLOGAN_MAX, sloganCheck, STRINGS.studio.sloganOk, suggestSlogan);
    drawPreview();
    return h('div.scroll.studio-form', null, preview,
      nameBox.block,
      button({ label: STRINGS.studio.suggestName, iconName: 'reroll', sound: 'ui_reroll', onClick: () => { let n; [n, rng] = suggestName(rng, draft.name); nameBox.set(n); } }),
      sloganBox.block,
      button({ label: STRINGS.studio.suggestSlogan, iconName: 'reroll', sound: 'ui_reroll', onClick: () => { let s; [s, rng] = suggestSlogan(rng); sloganBox.set(s); } }));
  }

  // ================= Colours tab =================
  let colourSlot = 0;
  function coloursTab() {
    const grid = h('div.colour-grid', { role: 'group' });
    for (const c of PALETTE) {
      const active = draft.colours[colourSlot] === c.id;
      grid.append(h(`button.swatch.swatch-big${active ? '.is-active' : ''}`, { type: 'button', 'aria-label': c.id, title: c.id, style: { background: c.hex },
        on: { click: () => {
          play('paint_spray');
          change((d) => {
            const other = 1 - colourSlot;
            if (d.colours[other] === c.id) d.colours[other] = d.colours[colourSlot]; // picking the other colour swaps the two
            d.colours[colourSlot] = c.id;
          });
        } } }));
    }
    const note = accentIsBrightened(hexes()[0]) ? STRINGS.studio.accentNote : STRINGS.studio.accentPlain;
    return h('div.scroll.studio-form', null,
      h('div.colour-preview', null,
        h('span.colour-logo', { html: renderLogo(draft.logo, { colours: hexes() }) }),
        h('div.colour-side', null,
          h('span.btn.btn-primary.sample', { text: STRINGS.studio.sample }),
          h('span.progress.sample-bar', null, h('span.progress-fill', { style: { width: '62%' } })))),
      segmented({ ariaLabel: STRINGS.studio.colour, value: String(colourSlot),
        options: [{ id: '0', label: STRINGS.studio.mainColour }, { id: '1', label: STRINGS.studio.secondColour }],
        onChange: (id) => { colourSlot = Number(id); renderTab(); } }),
      grid,
      h('p.hint', { text: note }));
  }

  // ================= Focus tab =================
  function focusTab() {
    const s = store.get();
    const unlocked = s.stats.carsSold >= 1;
    const chosen = s.brand.focus;
    const list = h('div.focus-list');
    for (const f of FOCUS_AREAS) {
      const text = STRINGS.focus[f.id];
      const on = focusPick.includes(f.id);
      const inner = [icon(f.icon, 'focus-icon'), h('span.focus-main', null, h('strong.focus-name', { text: text.name }), h('span.focus-text', { text: text.text })),
        h('span.goal-mark', null, on ? icon('check') : null)];
      if (!unlocked) { list.append(h('div.focus-card.is-locked', null, inner)); continue; }
      list.append(h(`button.focus-card${on ? '.is-on' : ''}`, { type: 'button', 'aria-pressed': on ? 'true' : 'false', on: { click: () => {
        if (on) focusPick = focusPick.filter((x) => x !== f.id);
        else if (focusPick.length >= 2) { play('ui_denied'); toast(STRINGS.studio.focusPickTwo, 'warn'); return; }
        else focusPick = [...focusPick, f.id];
        play('ui_toggle');
        renderTab();
      } } }, inner));
    }
    const head = h('div.focus-head');
    if (!unlocked) {
      head.append(h('p.chip.focus-lock', null, icon('lock'), h('span', { text: STRINGS.studio.focusLocked })));
    } else {
      const verdict = focusPick.length === 2 ? focusChange(s, focusPick) : { ok: false, reason: 'pick' };
      let note = chosen.length < 2 ? STRINGS.studio.focusIntro : t('studio.focusSwapNote', { cost: formatMoney(B.focusSwapFee) });
      if (verdict.reason === 'too_soon') note = t('studio.focusTooSoon', { weeks: verdict.weeksLeft });
      if (verdict.reason === 'one_at_a_time') note = STRINGS.studio.focusOne;
      if (verdict.reason === 'cash') note = t('studio.focusCash', { cost: formatMoney(B.focusSwapFee) });
      const label = chosen.length < 2 ? STRINGS.studio.focusChoose : t('studio.focusSwap', { cost: formatMoney(B.focusSwapFee) });
      head.append(h('p.hint', { text: note }),
        button({ label, variant: 'primary', sound: 'ui_confirm', locked: !verdict.ok, onClick: () => {
          if (!verdict.ok) { toast(note, 'warn'); return; }
          store.dispatch({ type: 'setFocus', focus: focusPick });
          focusPick = [...store.get().brand.focus];
          toast(verdict.first ? STRINGS.studio.focusChosen : STRINGS.studio.focusSwapped, 'good');
          renderTab();
        } }));
    }
    return h('div.scroll.studio-form', null, head, list);
  }

  // ================= Brand Card tab =================
  function cardTab() {
    const s = store.get();
    const founded = dateOf(s.brand.foundedWeek).year;
    const breakdown = (valueOf) => () => h('div', null, h('p.popover-sub', { text: STRINGS.studio.byGroup }),
      h('ul.group-list', null, BUYER_GROUPS.map((g) => h('li', null, h('span', { text: STRINGS.buyers[g] }), h('strong', { text: String(Math.round(valueOf(g))) })))));
    const focusChips = s.brand.focus.length
      ? s.brand.focus.map((id) => h('span.chip', null, icon(FOCUS_AREAS.find((f) => f.id === id).icon), h('span', { text: STRINGS.focus[id].name })))
      : [h('span.hint', { text: STRINGS.studio.noFocus })];
    const [one, two] = hexes();
    // From Level 5 the card leads to the brand museum.
    const museum = s.level >= 5 && onMuseum ? button({ label: STRINGS.museum.open, iconName: 'star', variant: 'primary', className: 'museum-open', onClick: onMuseum }) : null;
    return h('div.scroll.studio-form', null, museum,
      h('section.brand-card', null,
        h('div.card-top', { style: { background: one } },
          h('span.card-logo', { html: renderLogo(draft.logo, { colours: [one, two], title: draft.name }) })),
        h('div.card-body', null,
          h('h2.card-name', { text: draft.name }),
          h('p.card-slogan', { text: draft.slogan || STRINGS.studio.sloganEmpty }),
          h('div.row.card-row', null,
            h('span.dot', { style: { background: one }, title: STRINGS.studio.mainColour }),
            h('span.dot', { style: { background: two }, title: STRINGS.studio.secondColour }),
            h('span.card-founded', { text: t('studio.founded', { year: founded }) })),
          h('div.row.card-row', null, focusChips),
          h('div.card-variants', null,
            h('span.variant', null, h('span.variant-art', { html: renderLogo(draft.logo, { mode: 'mono', colour: '#eef2fa' }) }), h('span', { text: STRINGS.studio.oneColour })),
            h('span.variant', null, h('span.variant-art', { html: renderLogo(draft.logo, { mode: 'chrome' }) }), h('span', { text: STRINGS.studio.chrome }))))),
      h('section.panel.card-meters', null,
        ratingBar({ label: STRINGS.meters.awareness, value: overallAwareness(s), why: STRINGS.meters.whyAwareness, extra: breakdown((g) => awarenessOfGroup(s, g)) }),
        ratingBar({ label: STRINGS.meters.reputation, value: overallReputation(s), why: STRINGS.meters.whyReputation, extra: breakdown((g) => s.meters.reputation[g]) }),
        ratingBar({ label: STRINGS.meters.identity, value: overallIdentity(s), why: STRINGS.meters.whyIdentity })));
  }

  function renderTab() {
    stage = null; selBox = null;
    const build = { logo: logoTab, name: nameTab, colours: coloursTab, focus: focusTab, card: cardTab }[activeTab];
    clear(body).append(build());
    el.dataset.tab = activeTab;
  }

  renderTab();
  refreshFoot();

  return {
    el,
    selectTab(id) { tabBar.selectTab(id); },
    // Called before the player goes somewhere else. Returns true if it is fine to leave now.
    leave(go) {
      const done = () => { previewColours(null); onLeft(); };
      if (!dirty()) { done(); return true; }
      if (!checkBrand(draft)) { toast(STRINGS.studio.fixName, 'warn'); draft = saved(); done(); return true; }
      const cost = rebrandCost(store.get());
      if (!cost) { save(true); done(); return true; }
      const d = dialog({
        title: STRINGS.studio.leaveTitle,
        body: h('p.dialog-text', { text: t('studio.leaveBody', { cost: formatMoney(cost) }) }),
        actions: [
          button({ label: STRINGS.studio.leaveDrop, onClick: () => { draft = saved(); d.close(); done(); go(); } }),
          button({ label: t('studio.leavePay', { cost: formatMoney(cost) }), variant: 'primary', sound: 'ui_confirm', onClick: () => { d.close(); if (save()) { done(); go(); } } }),
        ],
      });
      return false;
    },
    // For tests and the debug hooks.
    debug: {
      draft: () => copy(draft), dirty, save: () => save(), undo, redo,
      surprise: () => { change((d) => { let logo; let colours; [logo, colours, rng] = randomLogo(rng, d.name); d.logo = logo; d.colours = colours; }); },
      setName: (v) => { typed.name = v; const c = nameCheck(); if (c.ok) change((d) => { d.name = c.text; }); return c; },
    },
  };
}
