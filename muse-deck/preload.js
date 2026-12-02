'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('deck', {
  setRatios: (ratios) => ipcRenderer.send('deck:set-ratios', ratios),
  onRatios: (callback) => ipcRenderer.on('deck:ratios', (_e, ratios) => callback(ratios)),
});
