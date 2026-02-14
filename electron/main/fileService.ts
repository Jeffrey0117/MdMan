import { ipcMain, dialog, BrowserWindow } from 'electron'
import * as fs from 'node:fs/promises'
import * as path from 'node:path'

export interface FileEntry {
  name: string
  path: string
  isDirectory: boolean
  extension: string
}

export function registerFileHandlers(): void {
  ipcMain.handle('fs:readDir', async (_event, dirPath: string): Promise<FileEntry[]> => {
    const entries = await fs.readdir(dirPath, { withFileTypes: true })
    return entries
      .filter(entry => !entry.name.startsWith('.'))
      .map(entry => ({
        name: entry.name,
        path: path.join(dirPath, entry.name),
        isDirectory: entry.isDirectory(),
        extension: path.extname(entry.name).toLowerCase()
      }))
      .sort((a, b) => {
        if (a.isDirectory && !b.isDirectory) return -1
        if (!a.isDirectory && b.isDirectory) return 1
        return a.name.localeCompare(b.name)
      })
  })

  ipcMain.handle('fs:readFile', async (_event, filePath: string): Promise<string> => {
    return fs.readFile(filePath, 'utf-8')
  })

  ipcMain.handle('fs:readBinaryFile', async (_event, filePath: string): Promise<ArrayBuffer> => {
    const buffer = await fs.readFile(filePath)
    return buffer.buffer
  })

  ipcMain.handle('fs:writeFile', async (_event, filePath: string, content: string): Promise<void> => {
    await fs.writeFile(filePath, content, 'utf-8')
  })

  ipcMain.handle('fs:copyImage', async (_event, sourcePath: string, mdFilePath: string): Promise<string> => {
    const mdName = path.basename(mdFilePath, path.extname(mdFilePath))
    const mdDir = path.dirname(mdFilePath)
    const bundleDir = path.join(mdDir, mdName)

    await fs.mkdir(bundleDir, { recursive: true })

    const fileName = path.basename(sourcePath)
    const destPath = path.join(bundleDir, fileName)
    await fs.copyFile(sourcePath, destPath)

    return `${mdName}/${fileName}`
  })

  ipcMain.handle('fs:createDir', async (_event, dirPath: string): Promise<void> => {
    await fs.mkdir(dirPath, { recursive: true })
  })

  ipcMain.handle('fs:rename', async (_event, oldPath: string, newPath: string): Promise<void> => {
    await fs.rename(oldPath, newPath)
  })

  ipcMain.handle('fs:delete', async (_event, targetPath: string): Promise<void> => {
    await fs.rm(targetPath, { recursive: true, force: true })
  })

  ipcMain.handle('fs:exists', async (_event, targetPath: string): Promise<boolean> => {
    try {
      await fs.access(targetPath)
      return true
    } catch {
      return false
    }
  })

  ipcMain.handle('dialog:openFolder', async (): Promise<string | null> => {
    const window = BrowserWindow.getFocusedWindow()
    if (!window) return null

    const result = await dialog.showOpenDialog(window, {
      properties: ['openDirectory']
    })

    if (result.canceled || result.filePaths.length === 0) return null
    return result.filePaths[0]
  })
}
