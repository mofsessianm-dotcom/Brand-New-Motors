// The audio manager. Plays real audio files only: nothing here creates sound in code.
// A slot with no file is silent. One controller decides whether the game is audible.
import { AUDIO_SLOTS, LOOPING_SLOTS } from '../data/audio-slots.js';
import { audioFile } from './assets.js';
import { pickTracks, MUSIC_ONCE } from './music.js';

const SLOT = new Map(AUDIO_SLOTS.map((s) => [s.name, s]));
const SILENCE_THRESHOLD = 0.002; // samples quieter than this count as the padding MP3 adds
const MUSIC_FADE_S = 0.5;

let ctx = null;
let master = null;
let soundBus = null;
let musicBus = null;
let canOgg = false;
const raw = new Map();      // name -> ArrayBuffer, fetched but not yet decoded
const buffers = new Map();  // name -> { buffer, loopStart, loopEnd }
const fetching = new Map(); // name -> Promise
const silence = new Set();  // reasons the game must be silent right now
const volume = { sound: 0.8, music: 0.6 };
let wantedMusic = null;
let music = null;           // { name, source, gain }
let playlist = [];          // the tracks taking turns; one track loops on its own
let playlistKey = '';
const stats = { played: 0, loopsStarted: 0, skippedNoFile: 0, skippedLocked: 0, musicStarted: 0 };

export function initAudio() {
  canOgg = document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"') !== '';
  const unlock = () => {
    if (ctx) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    ctx = new Ctx();
    master = ctx.createGain();
    soundBus = ctx.createGain();
    musicBus = ctx.createGain();
    soundBus.connect(master);
    musicBus.connect(master);
    master.connect(ctx.destination);
    apply();
    for (const name of [...raw.keys()]) decode(name);
    window.removeEventListener('pointerdown', unlock, true);
    window.removeEventListener('keydown', unlock, true);
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
}

// The single volume controller. Reasons: 'player', 'platform', 'pause', 'ad', 'hidden'.
export function setSilence(reason, on) {
  if (on) silence.add(reason); else silence.delete(reason);
  apply();
}

export function setVolumes(sound, music_) {
  volume.sound = Math.max(0, Math.min(1, sound));
  volume.music = Math.max(0, Math.min(1, music_));
  apply();
}

function apply() {
  if (!ctx) return;
  const audible = silence.size === 0;
  master.gain.value = audible ? 1 : 0;
  soundBus.gain.value = volume.sound;
  musicBus.gain.value = volume.music;
  // Anything but the player's own mute stops playback entirely, so loops hold their place.
  const stopped = [...silence].some((r) => r !== 'player');
  if (stopped && ctx.state === 'running') ctx.suspend().catch(() => {});
  if (!stopped && ctx.state !== 'running') ctx.resume().catch(() => {});
}

function fetchSlot(name) {
  if (buffers.has(name) || raw.has(name)) return Promise.resolve();
  if (fetching.has(name)) return fetching.get(name);
  const slot = SLOT.get(name);
  const path = slot && audioFile(slot.dir, name, canOgg);
  if (!path) return Promise.resolve();
  const job = fetch(path)
    .then((r) => (r.ok ? r.arrayBuffer() : null))
    .then((data) => {
      if (!data) return undefined;
      raw.set(name, { data, mp3: path.endsWith('.mp3') });
      return ctx ? decode(name) : undefined;
    })
    .catch(() => {})
    .finally(() => fetching.delete(name));
  fetching.set(name, job);
  return job;
}

function decode(name) {
  const item = raw.get(name);
  if (!item || !ctx) return Promise.resolve();
  raw.delete(name);
  return new Promise((resolve) => {
    const done = (buffer) => {
      if (buffer) {
        buffers.set(name, { buffer, ...loopPoints(buffer, item.mp3) });
        if (wantedMusic === name && (!music || music.name !== name)) startMusic(name);
      }
      resolve();
    };
    try {
      const p = ctx.decodeAudioData(item.data, done, () => done(null));
      if (p && p.catch) p.catch(() => {});
    } catch {
      done(null);
    }
  });
}

// MP3 files carry a little silence at each end. Loop inside it so there is no gap.
function loopPoints(buffer, mp3) {
  if (!mp3) return { loopStart: 0, loopEnd: buffer.duration };
  const d = buffer.getChannelData(0);
  let a = 0;
  let b = d.length - 1;
  while (a < b && Math.abs(d[a]) < SILENCE_THRESHOLD) a += 1;
  while (b > a && Math.abs(d[b]) < SILENCE_THRESHOLD) b -= 1;
  return { loopStart: a / buffer.sampleRate, loopEnd: (b + 1) / buffer.sampleRate };
}

// Fetches the files for these slots ahead of time. Slots without a file are skipped.
export function preload(names) {
  return Promise.all(names.map(fetchSlot));
}

export function slotsUpToPhase(phase, dirs) {
  return AUDIO_SLOTS.filter((s) => s.phase <= phase && dirs.includes(s.dir)).map((s) => s.name);
}

// Plays a one-shot sound. Does nothing if the slot has no file or audio is not unlocked yet.
export function play(name, gain = 1) {
  const item = buffers.get(name);
  if (!ctx) { stats.skippedLocked += 1; fetchSlot(name); return; }
  if (!item) { stats.skippedNoFile += 1; fetchSlot(name); return; }
  if (silence.size) return;
  const src = ctx.createBufferSource();
  src.buffer = item.buffer;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(g);
  g.connect(soundBus);
  // Start past the near-silence an MP3 carries at its start, so clicks land on the tap.
  src.start(0, item.loopStart || 0);
  stats.played += 1;
}

// Starts a looping sound (factory hum, an engine on the dyno). Returns a handle, or null if silent.
export function startLoop(name, { rate = 1, gain = 1 } = {}) {
  const item = buffers.get(name);
  if (!ctx || !item) { fetchSlot(name); return null; }
  const src = ctx.createBufferSource();
  src.buffer = item.buffer;
  src.loop = true;
  src.loopStart = item.loopStart;
  src.loopEnd = item.loopEnd;
  src.playbackRate.value = rate;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(g);
  g.connect(soundBus);
  src.start(0, item.loopStart);
  stats.loopsStarted += 1;
  return {
    setRate(r) { src.playbackRate.setTargetAtTime(Math.max(0.25, Math.min(4, r)), ctx.currentTime, 0.05); },
    setGain(v) { g.gain.setTargetAtTime(v, ctx.currentTime, 0.05); },
    stop() { try { src.stop(); } catch { /* already stopped */ } },
  };
}

const hasFile = (name) => { const slot = SLOT.get(name); return !!(slot && audioFile(slot.dir, name, canOgg)); };

// Plays the first tier of a music plan (see music.js) that has files. Tracks of the same tier take
// turns; a plan that gives the same tracks again leaves the music playing undisturbed.
export function setPlaylist(plan) {
  const tracks = pickTracks(plan, hasFile);
  const key = tracks.join(',');
  if (key === playlistKey) return;
  playlistKey = key;
  playlist = tracks;
  if (!tracks.length) { stopMusic(); return; }
  // Still welcome: keep it playing; when it ends, the next track of the new list follows.
  if (music && tracks.includes(music.name)) return;
  setMusic(tracks[0]);
}

function stopMusic() {
  wantedMusic = null;
  if (!music || !ctx) { music = null; return; }
  const old = music; const now = ctx.currentTime;
  old.gain.gain.setValueAtTime(old.gain.gain.value, now);
  old.gain.gain.linearRampToValueAtTime(0, now + MUSIC_FADE_S);
  try { old.source.stop(now + MUSIC_FADE_S); } catch { /* already stopped */ }
  music = null;
}

// Music tracks are songs with real endings, so they are not looped inside the buffer: when one ends,
// the next of its list starts, or the same one again from the top when it plays alone. A one-off
// (the Legend ceremony) just ends.
function nextTrack(src) {
  if (!music || music.source !== src) return;
  if (MUSIC_ONCE.includes(music.name)) { music = null; return; }
  const at = playlist.indexOf(music.name);
  const next = playlist.length ? playlist[(at + 1) % playlist.length] : music.name;
  if (buffers.has(next)) startMusic(next); else setMusic(next);
}

// Chooses the music track. Loads it if needed and crossfades from the current one.
export function setMusic(name) {
  wantedMusic = name;
  if (music && music.name === name) return;
  if (buffers.has(name)) startMusic(name);
  else fetchSlot(name);
}

function startMusic(name) {
  const item = buffers.get(name);
  if (!ctx || !item) return;
  const now = ctx.currentTime;
  if (music) {
    const old = music;
    old.gain.gain.setValueAtTime(old.gain.gain.value, now);
    old.gain.gain.linearRampToValueAtTime(0, now + MUSIC_FADE_S);
    try { old.source.stop(now + MUSIC_FADE_S); } catch { /* already stopped */ }
  }
  const src = ctx.createBufferSource();
  src.buffer = item.buffer;
  src.loop = false;
  src.onended = () => nextTrack(src);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(1, now + MUSIC_FADE_S);
  src.connect(g);
  g.connect(musicBus);
  src.start(0);
  music = { name, source: src, gain: g };
  stats.musicStarted += 1;
}

export function audioState() {
  return {
    unlocked: !!ctx,
    contextState: ctx ? ctx.state : 'none',
    audible: silence.size === 0,
    silenceReasons: [...silence],
    masterGain: master ? master.gain.value : null,
    volumes: { ...volume },
    loaded: [...buffers.keys()],
    waitingToDecode: [...raw.keys()],
    music: music ? music.name : null,
    wantedMusic,
    playlist: [...playlist],
    looping: LOOPING_SLOTS,
    ...stats,
  };
}
