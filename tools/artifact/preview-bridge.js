// A stand-in for the Playgama Bridge, used ONLY in the claude.ai test build (tools/pack-artifact.mjs).
// It is not part of the game and never ships to Playgama. It gives the game's platform module what it
// reads from the Bridge: language, device type, audio state, no ads, and storage. Saves go to the
// viewer's private area of the artifact's database (claude.use("db"), under data/users/<id>), so a
// test run survives a reload. If that cannot be reached, saving stays in memory. If a read fails,
// writes are refused for that visit, so a bad connection can never overwrite a real save.
(function () {
  'use strict';
  var noop = function () {};
  var EVENT_NAME = {
    AUDIO_STATE_CHANGED: 'audio_state_changed', PAUSE_STATE_CHANGED: 'pause_state_changed',
    INTERSTITIAL_STATE_CHANGED: 'interstitial_state_changed', REWARDED_STATE_CHANGED: 'rewarded_state_changed',
    SCREEN_SIZE_CHANGED: 'screen_size_changed', ORIENTATION_STATE_CHANGED: 'orientation_state_changed',
  };
  var touch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  var memory = {};
  var remote = null;      // { db, base } once connected
  var readOk = true;      // false after a failed read: writes are refused for this visit
  var chain = Promise.resolve();

  function withTimeout(promise, ms) {
    return Promise.race([promise, new Promise(function (resolve) { setTimeout(function () { resolve(null); }, ms); })]);
  }

  function connect() {
    if (!window.claude || typeof window.claude.use !== 'function') return Promise.resolve(null);
    return withTimeout(Promise.all([window.claude.use('db'), window.claude.use('user')]).then(function (both) {
      var db = both[0]; var user = both[1];
      if (!db || !user || typeof user.id !== 'function') return null;
      return Promise.resolve(user.id()).then(function (id) { return id ? { db: db, base: 'data/users/' + id } : null; });
    }).catch(function () { return null; }), 6000);
  }

  var storage = {
    get: function (keys) {
      if (!remote) return Promise.resolve(keys.map(function (k) { return k in memory ? memory[k] : null; }));
      return Promise.all(keys.map(function (k) {
        return remote.db.doc(remote.base + '/' + k).get().then(function (snap) {
          if (snap.exists) return snap.data().value;
          if (snap.metadata && snap.metadata.fromCache) readOk = false; // not known to be empty
          return null;
        });
      })).catch(function () { readOk = false; return keys.map(function () { return null; }); });
    },
    set: function (keys, values) {
      keys.forEach(function (k, i) { memory[k] = values[i]; });
      if (!remote) return Promise.resolve();
      if (!readOk) return Promise.reject(new Error('the save could not be read this visit, so nothing is written over it'));
      // One write at a time, in order.
      chain = chain.then(function () {
        return Promise.all(keys.map(function (k, i) { return remote.db.doc(remote.base + '/' + k).set({ value: values[i], at: Date.now() }); }));
      });
      return chain;
    },
  };

  window.bridge = {
    EVENT_NAME: EVENT_NAME,
    initialize: function () { return connect().then(function (r) { remote = r; }); },
    setGameLoadingProgress: noop,
    platform: { id: 'claude_preview', language: 'en', isAudioEnabled: true, on: noop, sendMessage: noop },
    device: { type: touch ? 'mobile' : 'desktop', safeArea: { top: 0, bottom: 0, left: 0, right: 0 }, on: noop },
    advertisement: { isInterstitialSupported: false, isRewardedSupported: false, interstitialState: 'closed', on: noop, showInterstitial: noop, showRewarded: noop },
    storage: storage,
  };
  // The test build opens with the test tools (the bug button in the top bar).
  window.BNM_TEST_TOOLS = true;
})();
