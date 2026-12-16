// Startup order required by Playgama for plain JavaScript games:
// 1. the Bridge initialises, with nothing of the game loaded or drawn;
// 2. the game loads, reporting progress to the Bridge;
// 3. game_ready is sent once the first playable frame is on screen.
// This file imports only the platform module. Everything else loads after step 1.
import * as platform from './platform/platform.js';

const startedAt = performance.now();

async function boot() {
  await platform.init();
  const { loadGame } = await import('./main.js');
  const afterReady = await loadGame((percent) => platform.reportLoading(percent), startedAt);
  platform.gameReady();
  afterReady();
}

boot();
