export interface FileEntry {
  name: string
  path: string
  isDirectory: boolean
  extension: string
}

export interface ElectronAPI {
  readDir: (dirPath: string) => Promise<FileEntry[]>
  readFile: (filePath: string) => Promise<string>
  readBinaryFile: (filePath: string) => Promise<ArrayBuffer>
  writeFile: (filePath: string, content: string) => Promise<void>
  copyImage: (sourcePath: string, mdFilePath: string) => Promise<string>
  createDir: (dirPath: string) => Promise<void>
  rename: (oldPath: string, newPath: string) => Promise<void>
  delete: (targetPath: string) => Promise<void>
  exists: (targetPath: string) => Promise<boolean>
  openFolder: () => Promise<string | null>
}

declare global {
  interface Window {
    api: ElectronAPI
  }
}
