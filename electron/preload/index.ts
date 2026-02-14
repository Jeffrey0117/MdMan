import { contextBridge, ipcRenderer } from 'electron'

export interface FileEntry {
  name: string
  path: string
  isDirectory: boolean
  extension: string
}

const api = {
  readDir: (dirPath: string): Promise<FileEntry[]> =>
    ipcRenderer.invoke('fs:readDir', dirPath),
  readFile: (filePath: string): Promise<string> =>
    ipcRenderer.invoke('fs:readFile', filePath),
  readBinaryFile: (filePath: string): Promise<ArrayBuffer> =>
    ipcRenderer.invoke('fs:readBinaryFile', filePath),
  writeFile: (filePath: string, content: string): Promise<void> =>
    ipcRenderer.invoke('fs:writeFile', filePath, content),
  copyImage: (sourcePath: string, mdFilePath: string): Promise<string> =>
    ipcRenderer.invoke('fs:copyImage', sourcePath, mdFilePath),
  createDir: (dirPath: string): Promise<void> =>
    ipcRenderer.invoke('fs:createDir', dirPath),
  rename: (oldPath: string, newPath: string): Promise<void> =>
    ipcRenderer.invoke('fs:rename', oldPath, newPath),
  delete: (targetPath: string): Promise<void> =>
    ipcRenderer.invoke('fs:delete', targetPath),
  exists: (targetPath: string): Promise<boolean> =>
    ipcRenderer.invoke('fs:exists', targetPath),
  openFolder: (): Promise<string | null> =>
    ipcRenderer.invoke('dialog:openFolder')
}

contextBridge.exposeInMainWorld('api', api)
