// The only file that talks to the Playgama Bridge. Everything else in the game calls these functions.
// If the Bridge cannot start, the game still runs, with saving kept in memory only.

const bridge = () => window.bridge;

let online = false;          // the Bridge initialised
let language = 'en';
let deviceType = 'desktop';
let platformId = 'none';
let audioEnabled = true;
let platformPaused = false;
let adOpen = false;
let pendingAd = null;        // resolver of the interstitial being requested
let pendingReward = null;    // resolver of the rewarded ad being requested
let rewardEarned = false;    // the Bridge reported the `rewarded` state for the ad now open
let testRewarded = null;     // test tools only: pretend rewarded ads exist and end this way
let beforeAdHook = null;     // set by the save system: runs before any ad
const memory = new Map();    // fallback storage when the Bridge is unavailable
const listeners = { pause: new Set(), audio: new Set(), ad: new Set(), resize: new Set() };
const counters = { storageReads: 0, storageWrites: 0, adRequests: 0, adsOpened: 0, rewardedRequests: 0, rewardsEarned: 0 };

const AD_START_TIMEOUT_MS = 6000; // if an ad neither opens nor fails, stop waiting and carry on

function emit(kind, value) {
  for (const fn of listeners[kind]) fn(value);
}

function setAdOpen(open) {
  if (adOpen === open) return;
  adOpen = open;
  if (open) counters.adsOpened += 1;
  emit('ad', adOpen);
}

function finishAd(shown) {
  setAdOpen(false);
  if (pendingAd) {
    const done = pendingAd;
    pendingAd = null;
    done(shown);
  }
}

function finishReward() {
  setAdOpen(false);
  if (pendingReward) {
    const done = pendingReward;
    pendingReward = null;
    if (rewardEarned) counters.rewardsEarned += 1;
    done(rewardEarned);
  }
}

export async function init() {
  const b = bridge();
  if (!b || typeof b.initialize !== 'function') return;
  try {
    await b.initialize();
  } catch {
    return;
  }
  online = true;
  try {
    language = String(b.platform.language || 'en').toLowerCase().slice(0, 2);
    deviceType = b.device.type || 'desktop';
    platformId = b.platform.id || 'none';
    audioEnabled = b.platform.isAudioEnabled !== false;

    b.platform.on(b.EVENT_NAME.AUDIO_STATE_CHANGED, (enabled) => {
      audioEnabled = enabled !== false;
      emit('audio', audioEnabled);
    });
    b.platform.on(b.EVENT_NAME.PAUSE_STATE_CHANGED, (paused) => {
      platformPaused = paused === true;
      emit('pause', platformPaused);
    });
    b.advertisement.on(b.EVENT_NAME.INTERSTITIAL_STATE_CHANGED, (state) => {
      if (state === 'opened') setAdOpen(true);
      else if (state === 'closed') finishAd(true);
      else if (state === 'failed') finishAd(false);
    });
    if (b.advertisement.interstitialState === 'opened') setAdOpen(true);
    // A rewarded ad pays out only if the Bridge reports `rewarded` before it closes.
    b.advertisement.on(b.EVENT_NAME.REWARDED_STATE_CHANGED, (state) => {
      if (state === 'opened') setAdOpen(true);
      else if (state === 'rewarded') rewardEarned = true;
      else if (state === 'closed' || state === 'failed') finishReward();
    });
    b.device.on(b.EVENT_NAME.SCREEN_SIZE_CHANGED, () => emit('resize'));
    b.device.on(b.EVENT_NAME.ORIENTATION_STATE_CHANGED, () => emit('resize'));
  } catch {
    // A platform that lacks one of these still gets the defaults above.
  }
}

export function reportLoading(percent) {
  if (!online) return;
  try { bridge().setGameLoadingProgress(Math.max(0, Math.min(100, Math.round(percent)))); } catch { /* optional */ }
}

export function gameReady() {
  if (!online) return;
  try { bridge().platform.sendMessage('game_ready'); } catch { /* optional */ }
}

export const getLanguage = () => language;
export const getDeviceType = () => deviceType;
export const getPlatformId = () => platformId;
export const isOnline = () => online;
// The installed desktop app (tools/desktop) offers its window here: full screen and quitting.
// The Playgama Bridge has nothing of the kind, so on Playgama this is null and neither control exists.
export const getDesktopApp = () => (online && bridge().desktopApp) || null;
// Tablets and phones are played by touch. Desktop and TV use mouse and keyboard.
export const isTouchDevice = () => deviceType === 'mobile' || deviceType === 'tablet';
export const isAudioEnabled = () => audioEnabled;
export const isPlatformPaused = () => platformPaused;
export const isAdOpen = () => adOpen;
export const getCounters = () => ({ ...counters });

export function getSafeArea() {
  const zero = { top: 0, bottom: 0, left: 0, right: 0 };
  if (!online) return zero;
  try {
    const a = bridge().device.safeArea;
    if (!a) return zero;
    const px = (v) => (Number.isFinite(v) && v > 0 ? v : 0);
    return { top: px(a.top), bottom: px(a.bottom), left: px(a.left), right: px(a.right) };
  } catch {
    return zero;
  }
}

export function on(kind, fn) {
  listeners[kind].add(fn);
  return () => listeners[kind].delete(fn);
}

// ---- Storage: the only way the game saves ----

// Reads several keys in one call. Missing keys come back as null.
export async function storageGet(keys) {
  counters.storageReads += 1;
  if (!online) return keys.map((k) => (memory.has(k) ? memory.get(k) : null));
  try {
    const data = await bridge().storage.get(keys);
    return keys.map((k, i) => (Array.isArray(data) ? data[i] : data && data[k]) ?? null);
  } catch {
    return keys.map(() => null);
  }
}

// Writes several keys in one call. Returns true when the write succeeded.
export async function storageSet(keys, values) {
  counters.storageWrites += 1;
  if (!online) {
    keys.forEach((k, i) => memory.set(k, values[i]));
    return true;
  }
  try {
    await bridge().storage.set(keys, values);
    return true;
  } catch {
    return false;
  }
}

// ---- Ads ----

export function setBeforeAd(fn) {
  beforeAdHook = fn;
}

// Asks the Bridge for an interstitial at a natural pause. The Bridge decides whether one shows.
// Resolves true if an ad was shown and closed, false otherwise. The game continues either way.
export async function adBreak(placement) {
  if (!online || pendingAd) return false;
  let supported = false;
  try { supported = bridge().advertisement.isInterstitialSupported === true; } catch { supported = false; }
  if (!supported) return false;
  counters.adRequests += 1;
  if (beforeAdHook) {
    try { await beforeAdHook(); } catch { /* an ad must never be blocked by a failed save */ }
  }
  return new Promise((resolve) => {
    pendingAd = resolve;
    setTimeout(() => {
      if (pendingAd === resolve && !adOpen) finishAd(false);
    }, AD_START_TIMEOUT_MS);
    try {
      bridge().advertisement.showInterstitial(placement);
    } catch {
      finishAd(false);
    }
  });
}

// ---- Rewarded ads ----

// Offers that need a rewarded ad are hidden when this is false.
export function isRewardedSupported() {
  if (testRewarded) return true;
  if (!online) return false;
  try { return bridge().advertisement.isRewardedSupported === true; } catch { return false; }
}

// Shows a rewarded ad the player asked for. Resolves true only if the Bridge reported the
// `rewarded` state, which means the ad was watched to the end. Closing early or a failed ad gives false.
export async function rewardedAd(placement) {
  if (pendingReward || pendingAd || !isRewardedSupported()) return false;
  counters.rewardedRequests += 1;
  if (beforeAdHook) {
    try { await beforeAdHook(); } catch { /* an ad must never be blocked by a failed save */ }
  }
  rewardEarned = false;
  return new Promise((resolve) => {
    pendingReward = resolve;
    if (testRewarded) {
      setAdOpen(true);
      setTimeout(() => { rewardEarned = testRewarded === 'rewarded'; finishReward(); }, 150);
      return;
    }
    setTimeout(() => { if (pendingReward === resolve && !adOpen) finishReward(); }, AD_START_TIMEOUT_MS);
    try { bridge().advertisement.showRewarded(placement); } catch { finishReward(); }
  });
}

// Test tools only: 'rewarded' or 'closed' makes rewardedAd end that way without the Bridge; null switches it off.
export function setTestRewarded(mode) {
  testRewarded = mode === 'rewarded' || mode === 'closed' ? mode : null;
}
