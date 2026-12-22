// A stand-in for the Playgama Bridge, used ONLY in the two copies made for playing away from Playgama:
// the desktop app (tools/desktop) and the single file (tools/pack-standalone.mjs). It never ships to Playgama.
// It gives the platform module what it reads from the Bridge: language, device type, sound on, no ads, and
// storage. In the desktop app saves go to a file on the computer, through `desktopShell` (tools/desktop/preload.cjs).
// In the single file they go to that browser's localStorage. The Playgama build does neither: its saves go
// through the Bridge only.
(function () {
  'use strict';
  var noop = function () {};
  var PREFIX = 'redline-dynasty:';
  var shell = window.desktopShell || null;
  var touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  var memory = {};

  function read(key) {
    if (key in memory) return memory[key];
    try {
      var text = shell ? shell.read(key) : window.localStorage.getItem(PREFIX + key);
      return text === null || text === undefined ? null : JSON.parse(text);
    } catch (e) { return null; }
  }

  // Sounds and music sit inside the page as text. The game asks for them by path, as it always does.
  var realFetch = window.fetch ? window.fetch.bind(window) : null;
  window.fetch = function (url, options) {
    var node = typeof url === 'string' ? document.querySelector('script[data-file="' + url + '"]') : null;
    if (!node) return realFetch ? realFetch(url, options) : Promise.reject(new Error('no such file'));
    var text = atob(node.textContent.trim());
    var bytes = new Uint8Array(text.length);
    for (var i = 0; i < text.length; i += 1) bytes[i] = text.charCodeAt(i);
    return Promise.resolve(new Response(bytes.buffer, { status: 200 }));
  };

  window.bridge = {
    EVENT_NAME: {
      AUDIO_STATE_CHANGED: 'audio_state_changed', PAUSE_STATE_CHANGED: 'pause_state_changed',
      INTERSTITIAL_STATE_CHANGED: 'interstitial_state_changed', REWARDED_STATE_CHANGED: 'rewarded_state_changed',
      SCREEN_SIZE_CHANGED: 'screen_size_changed', ORIENTATION_STATE_CHANGED: 'orientation_state_changed',
    },
    initialize: function () { return Promise.resolve(); },
    setGameLoadingProgress: noop,
    platform: { id: 'standalone', language: 'en', isAudioEnabled: true, on: noop, sendMessage: noop },
    device: { type: touch ? 'mobile' : 'desktop', safeArea: { top: 0, bottom: 0, left: 0, right: 0 }, on: noop },
    advertisement: { isInterstitialSupported: false, isRewardedSupported: false, interstitialState: 'closed', on: noop, showInterstitial: noop, showRewarded: noop },
    storage: {
      get: function (keys) { return Promise.resolve(keys.map(read)); },
      set: function (keys, values) {
        var texts = {};
        keys.forEach(function (k, i) { memory[k] = values[i]; texts[k] = JSON.stringify(values[i]); });
        // The app answers whether the file was written; the game keeps the change and tries again if not.
        if (shell) return shell.write(texts).then(function (ok) { if (!ok) throw new Error('not saved'); });
        keys.forEach(function (k) {
          // A browser that blocks saving still plays; the brand just lasts until the page closes.
          try { window.localStorage.setItem(PREFIX + k, texts[k]); } catch (e) { /* memory only */ }
        });
        return Promise.resolve();
      },
    },
    desktopApp: shell ? { quit: shell.quit, isFullScreen: shell.isFullScreen, setFullScreen: shell.setFullScreen } : null,
  };

  // Closing the app: the game saves on `pagehide`, so ask it to, then tell the app that it may close.
  if (shell) shell.onClosing(function () { window.dispatchEvent(new Event('pagehide')); });
})();
