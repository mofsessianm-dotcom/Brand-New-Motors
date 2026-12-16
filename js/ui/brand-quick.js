// The quick brand edit behind the button on the garage sign: rename, or reroll the badge.
// The full Brand Studio is one tap further.
import { STRINGS } from '../data/strings.js';
import { NAME_MAX } from '../data/names.js';
import { paletteHex } from '../data/palette.js';
import { randomLogo } from '../sim/logo.js';
import { checkText } from '../sim/text-filter.js';
import { suggestName } from '../sim/names.js';
import { h } from './dom.js';
import { button, dialog, toast } from './kit.js';
import { renderLogo } from './logo.js';
import { problemText } from './studio.js';

export function openBrandQuickEdit({ store, newSeed, onStudio }) {
  const brand = store.get().brand;
  let rng = newSeed();
  let logo = brand.logo;
  let colours = brand.colours;
  const art = h('span.quick-logo');
  const draw = () => { art.innerHTML = renderLogo(logo, { colours: colours.map(paletteHex) }); };
  const input = h('input.text-input', { type: 'text', maxlength: NAME_MAX, value: brand.name, 'aria-label': STRINGS.brandEdit.name, autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done' });
  const msg = h('p.field-msg');
  const use = h('div.row');
  const check = () => {
    const c = checkText(input.value, { max: NAME_MAX });
    use.replaceChildren();
    msg.classList.toggle('is-bad', !c.ok);
    if (c.ok) { msg.textContent = ''; return c; }
    let suggestion;
    [suggestion, rng] = suggestName(rng, brand.name);
    msg.textContent = problemText(c.reason, NAME_MAX, suggestion);
    if (c.reason === 'rude' || c.reason === 'maker') use.append(button({ label: STRINGS.studio.useSuggestion.replace('{suggestion}', suggestion), onClick: () => { input.value = suggestion; check(); } }));
    return c;
  };
  input.addEventListener('input', check);
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });

  const save = () => {
    const c = check();
    if (!c.ok) return false;
    store.dispatch({ type: 'setBrand', brand: { name: c.text, slogan: store.get().brand.slogan, logo, colours } });
    return true;
  };
  draw();
  const d = dialog({
    title: STRINGS.brandEdit.title,
    body: h('div.form', null,
      h('div.quick-top', null, art,
        button({ label: STRINGS.brandEdit.reroll, iconName: 'reroll', sound: 'ui_reroll', onClick: () => { [logo, colours, rng] = randomLogo(rng, input.value); draw(); } })),
      h('div.field', null, h('span.field-label', { text: STRINGS.brandEdit.name }), input, msg, use)),
    actions: [
      button({ label: STRINGS.brandEdit.studio, iconName: 'brand_studio', onClick: () => { if (save()) { d.close(); onStudio(); } } }),
      button({ label: STRINGS.brandEdit.save, variant: 'primary', sound: 'ui_confirm', onClick: () => { if (save()) { d.close(); toast(STRINGS.brandEdit.saved, 'good'); } } }),
    ],
  });
  return d;
}
