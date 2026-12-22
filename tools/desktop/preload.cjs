// The only bridge between the game's page and the desktop app: reading and writing the save,
// full screen, and quitting. The page can reach nothing else on the computer.
'use strict';
const { contextBridge, ipcRenderer } = require('electron');

const start = ipcRenderer.sendSync('save:load') || {};
let fullScreen = ipcRenderer.sendSync('window:is-fullscreen');
ipcRenderer.on('window:fullscreen', (e, on) => { fullScreen = on === true; });

const writes = new Set(); // saves still on their way to the disk

contextBridge.exposeInMainWorld('desktopShell', {
  read: (key) => (typeof start[key] === 'string' ? start[key] : null),
  write: (texts) => {
    const job = ipcRenderer.invoke('save:write', texts).catch(() => false);
    writes.add(job);
    job.then(() => writes.delete(job));
    return job;
  },
  isFullScreen: () => fullScreen,
  setFullScreen: (on) => ipcRenderer.send('window:set-fullscreen', on === true),
  quit: () => ipcRenderer.send('app:quit'),
  // Runs the game's own save, waits until every write has landed, then lets the app close.
  onClosing: (save) => {
    ipcRenderer.on('app:closing', async () => {
      try { save(); } catch { /* close anyway */ }
      for (let calm = 0; calm < 2;) { // a write can start another one, so look twice
        await new Promise((r) => setTimeout(r, 20));
        if (writes.size) { calm = 0; await Promise.all(writes); } else calm += 1;
      }
      ipcRenderer.send('app:saved');
    });
  },
});
