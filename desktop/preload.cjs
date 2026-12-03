'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('tagasubaybay', {
  loadData: () => ipcRenderer.invoke('records:load'),
  saveData: data => ipcRenderer.invoke('records:save', data),
  openProjector: () => ipcRenderer.invoke('projector:open'),
  checkUpdate: () => ipcRenderer.invoke('updates:check'),
  downloadUpdate: () => ipcRenderer.invoke('updates:download'),
  installUpdate: () => ipcRenderer.invoke('updates:install'),
  onUpdate: callback => {
    const listener = (_event, value) => callback(value);
    ipcRenderer.on('updates:status', listener);
    return () => ipcRenderer.removeListener('updates:status', listener);
  }
});
