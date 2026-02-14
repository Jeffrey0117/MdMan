/// <reference types="vite/client" />
/// <reference path="../electron/preload/index.d.ts" />

interface Window {
  // expose in the `electron/preload/index.ts`
  ipcRenderer: import('electron').IpcRenderer
}
