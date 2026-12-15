const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fnxNative', {
  isElectron: true,
  getAirGap: () => ipcRenderer.invoke('vault:get-airgap'),
  setAirGap: (val) => ipcRenderer.invoke('vault:set-airgap', val),
  saveFile: (name, content) => ipcRenderer.invoke('vault:save-file', name, content),
  openFile: () => ipcRenderer.invoke('vault:open-file'),
});
