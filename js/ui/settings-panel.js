// The settings panel, and the new game confirmation.
import { STRINGS, t } from '../data/strings.js';
import { h } from './dom.js';
import { button, dialog, slider, toggle, segmented, field } from './kit.js';

export function openSettings({ getSettings, changeSetting, getBrandName, onNewGame, onHowTo, desktopApp = null }) {
  const s = getSettings();
  const pct = (v) => `${v}%`;
  const body = h('div.form', null,
    desktopApp ? toggle({ label: STRINGS.settings.fullScreen, value: desktopApp.isFullScreen(), onChange: (v) => desktopApp.setFullScreen(v) }) : null,
    slider({ label: STRINGS.settings.sound, value: s.sound, format: pct,
      onInput: (v) => changeSetting('sound', v, false), onChange: (v) => changeSetting('sound', v, true) }),
    slider({ label: STRINGS.settings.music, value: s.music, format: pct,
      onInput: (v) => changeSetting('music', v, false), onChange: (v) => changeSetting('music', v, true) }),
    field(STRINGS.settings.units, segmented({
      ariaLabel: STRINGS.settings.units, value: s.units,
      options: [{ id: 'metric', label: STRINGS.settings.metric }, { id: 'imperial', label: STRINGS.settings.imperial }],
      onChange: (v) => changeSetting('units', v, true) })),
    field(STRINGS.settings.textSize, segmented({
      ariaLabel: STRINGS.settings.textSize, value: s.textSize,
      options: [{ id: 'normal', label: STRINGS.settings.normal }, { id: 'large', label: STRINGS.settings.large }],
      onChange: (v) => changeSetting('textSize', v, true) })),
    toggle({ label: STRINGS.settings.reducedMotion, value: s.reducedMotion, onChange: (v) => changeSetting('reducedMotion', v, true) }),
    toggle({ label: STRINGS.helpUi.autoSetting, value: s.autoHelp !== false, onChange: (v) => changeSetting('autoHelp', v, true) }),
    onHowTo ? button({ label: STRINGS.home.howTo, iconName: 'info', className: 'settings-howto', onClick: () => { d.close(); onHowTo(); } }) : null,
    button({ label: STRINGS.settings.newGame, variant: 'secondary', className: 'btn-danger', onClick: () => confirmNewGame() }),
    desktopApp ? button({ label: STRINGS.settings.quit, variant: 'secondary', className: 'settings-quit', onClick: () => desktopApp.quit() }) : null);

  const d = dialog({ title: STRINGS.settings.title, body });

  function confirmNewGame() {
    const c = dialog({
      title: STRINGS.settings.newGameTitle,
      body: h('p.dialog-text', { text: t('settings.newGameBody', { brand: getBrandName() }) }),
      actions: [
        button({ label: STRINGS.settings.newGameNo, variant: 'secondary', onClick: () => c.close() }),
        button({ label: STRINGS.settings.newGameYes, variant: 'primary', sound: 'ui_confirm', className: 'btn-danger', onClick: () => { c.close(); d.close(); onNewGame(); } }),
      ],
    });
  }
  return d;
}
