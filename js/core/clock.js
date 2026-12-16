// Turns real time into game weeks. Uses delta time, so it runs the same at 60, 144 and 165 Hz.
import { BALANCE as B } from '../data/balance.js';
import { effectiveSpeed } from '../sim/reduce.js';
import { isHeld } from './pause.js';
import { backgroundSave } from './save.js';

const FRAME_SAMPLES = 240;
const frames = new Float32Array(FRAME_SAMPLES);
let frameCount = 0;

export function createClock(store, onProgress) {
  let last = 0;
  let acc = 0; // milliseconds of game time collected toward the next week, at 1x

  function frame(now) {
    requestAnimationFrame(frame);
    const raw = last ? now - last : 0;
    last = now;
    if (raw > 0 && raw < 1000) { frames[frameCount % FRAME_SAMPLES] = raw; frameCount += 1; }
    const state = store.get();
    const running = !state.paused && !isHeld();
    if (running) {
      acc += Math.min(raw, B.maxFrameMs) * effectiveSpeed(state);
      let guard = 0;
      while (acc >= B.msPerWeek && guard < 8) {
        acc -= B.msPerWeek;
        store.dispatch({ type: 'tick' });
        guard += 1;
      }
      backgroundSave(now);
    }
    onProgress(acc / B.msPerWeek, running);
  }
  requestAnimationFrame(frame);

  return {
    reset() { acc = 0; },
    isRunning() { const s = store.get(); return !s.paused && !isHeld(); },
  };
}

// Frame times over the last few seconds, in milliseconds.
export function frameStats() {
  const n = Math.min(frameCount, FRAME_SAMPLES);
  if (!n) return { samples: 0, averageMs: 0, p95Ms: 0, worstMs: 0 };
  const list = Array.from(frames.slice(0, n)).sort((a, b) => a - b);
  const round = (v) => Math.round(v * 10) / 10;
  return {
    samples: n,
    averageMs: round(list.reduce((a, b) => a + b, 0) / n),
    p95Ms: round(list[Math.min(n - 1, Math.floor(n * 0.95))]),
    worstMs: round(list[n - 1]),
  };
}
