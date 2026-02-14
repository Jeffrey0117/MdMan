# MdMan Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 建立一個以 Markdown 為核心的本地檔案管理器 + 編輯器桌面應用（概念驗證版本）

**Architecture:** Electron 桌面應用，主進程處理檔案系統操作，渲染進程為 React + TypeScript 應用。Markdown 編輯使用 CodeMirror 6（原始碼 + 分欄模式）和 Milkdown（WYSIWYG 模式）。介面佈局包含左側檔案樹、多分頁、分割視窗。

**Tech Stack:** Electron, React 18, TypeScript, electron-vite, CodeMirror 6, Milkdown, react-markdown, allotment, Tailwind CSS

---

## Phase 1: 專案骨架

### Task 1: 初始化 Electron + React + TypeScript 專案

**Files:**
- Create: 整個專案骨架（由 electron-vite 腳手架產生）
- Modify: `package.json` — 加入專案名稱和描述

**Step 1: 用 electron-vite 腳手架建立專案**

```bash
cd C:\Users\jeffb\Desktop\code
npm create @quick-start/electron@latest MdMan-temp -- --template react-ts
```

**Step 2: 把腳手架生成的檔案搬到 MdMan 目錄**

把 `MdMan-temp/` 裡的所有檔案（除了 `.git`）搬到 `MdMan/`。

**Step 3: 修改 package.json**

把 `name` 改成 `"mdman"`，`description` 改成 `"Local Markdown editor and file manager"`。

**Step 4: 安裝依賴並啟動確認能跑**

```bash
cd C:\Users\jeffb\Desktop\code\MdMan
npm install
npm run dev
```

Expected: Electron 視窗開啟，顯示預設的 React 頁面。

**Step 5: Commit**

```bash
git add .
git commit -m "feat: scaffold electron-vite project with React + TypeScript"
```

---

### Task 2: 安裝核心依賴

**Files:**
- Modify: `package.json`

**Step 1: 安裝 UI 相關依賴**

```bash
npm install allotment tailwindcss @tailwindcss/vite
```

**Step 2: 安裝 Markdown 編輯器相關依賴**

```bash
npm install @codemirror/state @codemirror/view @codemirror/lang-markdown @codemirror/language-data @codemirror/commands @codemirror/search codemirror
npm install react-markdown remark-gfm rehype-raw rehype-sanitize
npm install @milkdown/kit @milkdown/react @milkdown/preset-commonmark @milkdown/preset-gfm @milkdown/theme-nord
```

**Step 3: 設定 Tailwind CSS**

在 `src/renderer/src/assets/main.css` 頂部加入：

```css
@import "tailwindcss";
```

在 `electron.vite.config.ts` 加入 Tailwind CSS Vite 插件：

```typescript
import tailwindcss from '@tailwindcss/vite'

// 在 renderer 的 plugins 陣列加入 tailwindcss()
```

**Step 4: 確認能跑**

```bash
npm run dev
```

Expected: 正常啟動，沒有錯誤。

**Step 5: Commit**

```bash
git add .
git commit -m "feat: install core dependencies (codemirror, milkdown, allotment, tailwind)"
```

---

## Phase 2: 主進程 — 檔案系統服務

### Task 3: 建立 IPC 檔案系統服務

**Files:**
- Create: `src/main/fileService.ts`
- Modify: `src/main/index.ts` — 註冊 IPC handlers
- Modify: `src/preload/index.ts` — 暴露 API 給渲染進程

**Step 1: 建立 fileService.ts**

```typescript
// src/main/fileService.ts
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
```

**Step 2: 在主進程入口註冊 handlers**

修改 `src/main/index.ts`，在 app ready 之後呼叫：

```typescript
import { registerFileHandlers } from './fileService'

// 在 app.whenReady() 裡面加入：
registerFileHandlers()
```

**Step 3: 修改 preload 腳本暴露 API**

```typescript
// src/preload/index.ts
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
```

**Step 4: 建立 TypeScript 型別宣告**

```typescript
// src/preload/index.d.ts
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
```

**Step 5: 確認能跑**

```bash
npm run dev
```

Expected: 正常啟動，沒有編譯錯誤。

**Step 6: Commit**

```bash
git add .
git commit -m "feat: add IPC file system service with preload bridge"
```

---

## Phase 3: 核心 UI 元件

### Task 4: 建立應用骨架佈局（檔案樹 + 分頁 + 內容區）

**Files:**
- Create: `src/renderer/src/components/Layout/AppLayout.tsx`
- Create: `src/renderer/src/stores/appStore.ts`
- Modify: `src/renderer/src/App.tsx`

**Step 1: 建立應用狀態管理（用 React Context + useReducer）**

```typescript
// src/renderer/src/stores/appStore.ts
import { createContext, useContext } from 'react'

export interface TabItem {
  id: string
  filePath: string
  fileName: string
  type: 'markdown' | 'image' | 'video' | 'text' | 'unknown'
  isModified: boolean
}

export interface SplitGroup {
  id: string
  tabs: TabItem[]
  activeTabId: string | null
}

export interface AppState {
  rootPath: string | null
  splitGroups: SplitGroup[]
  activeSplitGroupId: string
  editorMode: 'source' | 'split' | 'wysiwyg'
}

export type AppAction =
  | { type: 'SET_ROOT_PATH'; path: string }
  | { type: 'OPEN_FILE'; filePath: string; splitGroupId?: string }
  | { type: 'CLOSE_TAB'; tabId: string; splitGroupId: string }
  | { type: 'SET_ACTIVE_TAB'; tabId: string; splitGroupId: string }
  | { type: 'SET_EDITOR_MODE'; mode: 'source' | 'split' | 'wysiwyg' }
  | { type: 'MARK_MODIFIED'; tabId: string; isModified: boolean }
  | { type: 'ADD_SPLIT_GROUP' }
  | { type: 'REMOVE_SPLIT_GROUP'; splitGroupId: string }
  | { type: 'SET_ACTIVE_SPLIT_GROUP'; splitGroupId: string }

// Helper: 根據副檔名判斷檔案類型
function getFileType(filePath: string): TabItem['type'] {
  const ext = filePath.split('.').pop()?.toLowerCase() ?? ''
  if (['md', 'markdown'].includes(ext)) return 'markdown'
  if (['png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp', 'svg'].includes(ext)) return 'image'
  if (['mp4', 'webm', 'ogg', 'mov', 'avi'].includes(ext)) return 'video'
  if (['txt', 'json', 'yaml', 'yml', 'toml', 'xml', 'csv'].includes(ext)) return 'text'
  return 'unknown'
}

function getFileName(filePath: string): string {
  return filePath.split(/[/\\]/).pop() ?? filePath
}

export const initialState: AppState = {
  rootPath: null,
  splitGroups: [{ id: 'main', tabs: [], activeTabId: null }],
  activeSplitGroupId: 'main',
  editorMode: 'split'
}

export function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_ROOT_PATH':
      return { ...state, rootPath: action.path }

    case 'OPEN_FILE': {
      const targetGroupId = action.splitGroupId ?? state.activeSplitGroupId
      const targetGroup = state.splitGroups.find(g => g.id === targetGroupId)
      if (!targetGroup) return state

      // 如果已經開啟了，直接切換到該分頁
      const existingTab = targetGroup.tabs.find(t => t.filePath === action.filePath)
      if (existingTab) {
        return {
          ...state,
          splitGroups: state.splitGroups.map(g =>
            g.id === targetGroupId ? { ...g, activeTabId: existingTab.id } : g
          ),
          activeSplitGroupId: targetGroupId
        }
      }

      const newTab: TabItem = {
        id: `tab-${Date.now()}`,
        filePath: action.filePath,
        fileName: getFileName(action.filePath),
        type: getFileType(action.filePath),
        isModified: false
      }

      return {
        ...state,
        splitGroups: state.splitGroups.map(g =>
          g.id === targetGroupId
            ? { ...g, tabs: [...g.tabs, newTab], activeTabId: newTab.id }
            : g
        ),
        activeSplitGroupId: targetGroupId
      }
    }

    case 'CLOSE_TAB': {
      const group = state.splitGroups.find(g => g.id === action.splitGroupId)
      if (!group) return state

      const newTabs = group.tabs.filter(t => t.id !== action.tabId)
      const newActiveTabId =
        group.activeTabId === action.tabId
          ? newTabs[newTabs.length - 1]?.id ?? null
          : group.activeTabId

      return {
        ...state,
        splitGroups: state.splitGroups.map(g =>
          g.id === action.splitGroupId
            ? { ...g, tabs: newTabs, activeTabId: newActiveTabId }
            : g
        )
      }
    }

    case 'SET_ACTIVE_TAB':
      return {
        ...state,
        splitGroups: state.splitGroups.map(g =>
          g.id === action.splitGroupId ? { ...g, activeTabId: action.tabId } : g
        ),
        activeSplitGroupId: action.splitGroupId
      }

    case 'SET_EDITOR_MODE':
      return { ...state, editorMode: action.mode }

    case 'MARK_MODIFIED':
      return {
        ...state,
        splitGroups: state.splitGroups.map(g => ({
          ...g,
          tabs: g.tabs.map(t =>
            t.id === action.tabId ? { ...t, isModified: action.isModified } : t
          )
        }))
      }

    case 'ADD_SPLIT_GROUP': {
      const newGroup: SplitGroup = {
        id: `split-${Date.now()}`,
        tabs: [],
        activeTabId: null
      }
      return {
        ...state,
        splitGroups: [...state.splitGroups, newGroup],
        activeSplitGroupId: newGroup.id
      }
    }

    case 'REMOVE_SPLIT_GROUP': {
      if (state.splitGroups.length <= 1) return state
      const remaining = state.splitGroups.filter(g => g.id !== action.splitGroupId)
      return {
        ...state,
        splitGroups: remaining,
        activeSplitGroupId: remaining[0].id
      }
    }

    case 'SET_ACTIVE_SPLIT_GROUP':
      return { ...state, activeSplitGroupId: action.splitGroupId }

    default:
      return state
  }
}

export const AppContext = createContext<{
  state: AppState
  dispatch: React.Dispatch<AppAction>
} | null>(null)

export function useAppStore() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useAppStore must be used within AppContext.Provider')
  return context
}
```

**Step 2: 建立 AppLayout**

```typescript
// src/renderer/src/components/Layout/AppLayout.tsx
import { Allotment } from 'allotment'
import 'allotment/dist/style.css'
import { FileTree } from '../FileTree/FileTree'
import { EditorArea } from '../EditorArea/EditorArea'
import { StatusBar } from '../StatusBar/StatusBar'

export function AppLayout(): JSX.Element {
  return (
    <div className="flex flex-col h-screen bg-gray-900 text-gray-100">
      <Allotment>
        <Allotment.Pane minSize={150} preferredSize={250} maxSize={400}>
          <FileTree />
        </Allotment.Pane>
        <Allotment.Pane>
          <EditorArea />
        </Allotment.Pane>
      </Allotment>
      <StatusBar />
    </div>
  )
}
```

**Step 3: 建立佔位元件**

分別建立 `FileTree/FileTree.tsx`、`EditorArea/EditorArea.tsx`、`StatusBar/StatusBar.tsx` 的佔位版本，先顯示基本文字。

**Step 4: 修改 App.tsx 整合所有元件**

```typescript
// src/renderer/src/App.tsx
import { useReducer } from 'react'
import { AppContext, appReducer, initialState } from './stores/appStore'
import { AppLayout } from './components/Layout/AppLayout'

function App(): JSX.Element {
  const [state, dispatch] = useReducer(appReducer, initialState)

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      <AppLayout />
    </AppContext.Provider>
  )
}

export default App
```

**Step 5: 確認能跑**

```bash
npm run dev
```

Expected: Electron 視窗開啟，左側有檔案樹佔位區域，右側有編輯區佔位。

**Step 6: Commit**

```bash
git add .
git commit -m "feat: add app layout with split pane, state management, and placeholder components"
```

---

### Task 5: 實作檔案樹元件

**Files:**
- Create: `src/renderer/src/components/FileTree/FileTree.tsx`
- Create: `src/renderer/src/components/FileTree/FileTreeItem.tsx`

**Step 1: 實作 FileTree 主元件**

FileTree 元件負責：
- 「開啟資料夾」按鈕
- 呼叫 `window.api.openFolder()` 選擇根目錄
- 呼叫 `window.api.readDir()` 讀取目錄內容
- 遞迴顯示檔案樹
- 點擊檔案時 dispatch `OPEN_FILE`

**Step 2: 實作 FileTreeItem 元件**

FileTreeItem 是遞迴元件，負責：
- 顯示檔案/資料夾名稱和圖示
- 資料夾可以展開/收合
- 點擊檔案觸發開啟

**Step 3: 確認能跑**

```bash
npm run dev
```

Expected: 左側顯示「開啟資料夾」按鈕，點擊後能瀏覽檔案系統，看到樹狀結構。

**Step 4: Commit**

```bash
git add .
git commit -m "feat: implement file tree component with recursive directory browsing"
```

---

### Task 6: 實作分頁欄

**Files:**
- Create: `src/renderer/src/components/TabBar/TabBar.tsx`
- Modify: `src/renderer/src/components/EditorArea/EditorArea.tsx`

**Step 1: 實作 TabBar 元件**

TabBar 元件負責：
- 顯示當前 SplitGroup 的所有分頁
- 當前活躍分頁高亮
- 點擊分頁切換
- 點擊 X 關閉分頁
- 修改過的檔案顯示圓點指示
- 中鍵點擊關閉分頁

**Step 2: 在 EditorArea 整合 TabBar**

EditorArea 顯示 TabBar + 當前分頁的內容（暫時只顯示檔案路徑）。

**Step 3: 確認能跑**

```bash
npm run dev
```

Expected: 在檔案樹中點擊檔案，分頁欄出現新分頁，可以切換和關閉。

**Step 4: Commit**

```bash
git add .
git commit -m "feat: implement tab bar with open, close, and switch functionality"
```

---

## Phase 4: Markdown 編輯器

### Task 7: 實作 CodeMirror 原始碼編輯器

**Files:**
- Create: `src/renderer/src/components/Editor/SourceEditor.tsx`

**Step 1: 實作 SourceEditor**

SourceEditor 用 CodeMirror 6 建立 Markdown 原始碼編輯器：
- 使用 `@codemirror/lang-markdown` 提供語法高亮
- 載入檔案內容
- 編輯時 dispatch `MARK_MODIFIED`
- 支援基本快捷鍵（Ctrl+S 儲存）
- 深色主題

**Step 2: 在 EditorArea 整合 — 當 editorMode='source' 且檔案類型為 markdown 時顯示 SourceEditor**

**Step 3: 確認能跑**

```bash
npm run dev
```

Expected: 開啟 .md 檔案後，顯示 CodeMirror 編輯器，可以編輯 Markdown 原始碼。

**Step 4: Commit**

```bash
git add .
git commit -m "feat: implement CodeMirror source editor for markdown"
```

---

### Task 8: 實作 Markdown 預覽

**Files:**
- Create: `src/renderer/src/components/Editor/MarkdownPreview.tsx`

**Step 1: 實作 MarkdownPreview**

使用 `react-markdown` + `remark-gfm` 渲染 Markdown 預覽：
- 支援 GFM（表格、刪除線、任務列表等）
- 圖片路徑轉換（相對路徑 → 絕對路徑，使用 `file://` 協議）
- 基本樣式（標題、列表、程式碼區塊等）

**Step 2: 確認能跑**

```bash
npm run dev
```

Expected: 能渲染 Markdown 內容為 HTML。

**Step 3: Commit**

```bash
git add .
git commit -m "feat: implement markdown preview with react-markdown and GFM support"
```

---

### Task 9: 實作分欄模式（原始碼 + 預覽）

**Files:**
- Create: `src/renderer/src/components/Editor/SplitEditor.tsx`

**Step 1: 實作 SplitEditor**

SplitEditor 用 Allotment 做左右分欄：
- 左邊：SourceEditor（CodeMirror）
- 右邊：MarkdownPreview
- 編輯左邊時右邊即時更新

**Step 2: 在 EditorArea 整合 — 當 editorMode='split' 時顯示 SplitEditor**

**Step 3: 確認能跑**

```bash
npm run dev
```

Expected: Markdown 檔案以左右分欄顯示，左邊編輯右邊即時預覽。

**Step 4: Commit**

```bash
git add .
git commit -m "feat: implement split editor mode with live preview"
```

---

### Task 10: 實作 WYSIWYG 模式（Milkdown）

**Files:**
- Create: `src/renderer/src/components/Editor/WysiwygEditor.tsx`

**Step 1: 實作 WysiwygEditor**

使用 Milkdown + @milkdown/react 建立所見即所得編輯器：
- 使用 `@milkdown/preset-commonmark` 和 `@milkdown/preset-gfm`
- 載入 Markdown 內容
- 編輯時同步更新 Markdown 原始碼
- 基本樣式

**Step 2: 在 EditorArea 整合 — 當 editorMode='wysiwyg' 時顯示 WysiwygEditor**

**Step 3: 確認能跑**

```bash
npm run dev
```

Expected: Markdown 檔案以所見即所得模式顯示，可以直接編輯渲染後的內容。

**Step 4: Commit**

```bash
git add .
git commit -m "feat: implement WYSIWYG editor with Milkdown"
```

---

### Task 11: 實作編輯模式切換

**Files:**
- Create: `src/renderer/src/components/Editor/EditorModeToggle.tsx`
- Modify: `src/renderer/src/components/EditorArea/EditorArea.tsx`

**Step 1: 實作 EditorModeToggle**

簡單的三個按鈕切換編輯模式：
- 原始碼 | 分欄 | 所見即所得
- 當前模式高亮顯示
- 切換時保留編輯內容

**Step 2: 整合到 EditorArea**

在 TabBar 右側顯示 EditorModeToggle。

**Step 3: 確認能跑**

```bash
npm run dev
```

Expected: 可以在三種模式間自由切換，內容不遺失。

**Step 4: Commit**

```bash
git add .
git commit -m "feat: implement editor mode toggle (source/split/wysiwyg)"
```

---

## Phase 5: 檔案預覽

### Task 12: 實作圖片預覽

**Files:**
- Create: `src/renderer/src/components/Viewers/ImageViewer.tsx`
- Modify: `src/renderer/src/components/EditorArea/EditorArea.tsx`

**Step 1: 實作 ImageViewer**

簡單的圖片預覽元件：
- 用 `file://` 協議載入本地圖片
- 支援縮放（滾輪）
- 支援拖拽平移
- 置中顯示

**Step 2: 在 EditorArea 整合 — 當檔案類型為 image 時顯示 ImageViewer**

**Step 3: 確認能跑**

```bash
npm run dev
```

Expected: 在檔案樹中點擊圖片檔案，在新分頁中顯示圖片預覽。

**Step 4: Commit**

```bash
git add .
git commit -m "feat: implement image viewer with zoom and pan"
```

---

### Task 13: 實作影片播放

**Files:**
- Create: `src/renderer/src/components/Viewers/VideoPlayer.tsx`
- Modify: `src/renderer/src/components/EditorArea/EditorArea.tsx`

**Step 1: 實作 VideoPlayer**

簡單的影片播放元件：
- 用 HTML5 `<video>` 標籤
- 用 `file://` 協議載入本地影片
- 基本控制（播放、暫停、音量、進度條）

**Step 2: 在 EditorArea 整合 — 當檔案類型為 video 時顯示 VideoPlayer**

**Step 3: 確認能跑**

```bash
npm run dev
```

Expected: 點擊影片檔案，在新分頁中播放影片。

**Step 4: Commit**

```bash
git add .
git commit -m "feat: implement video player with basic controls"
```

---

## Phase 6: 筆記包 + 圖片插入

### Task 14: 實作圖片拖拽/貼上到 Markdown

**Files:**
- Modify: `src/renderer/src/components/Editor/SourceEditor.tsx`
- Modify: `src/renderer/src/components/Editor/WysiwygEditor.tsx`

**Step 1: 在 SourceEditor 加入拖拽/貼上圖片處理**

監聽 `drop` 和 `paste` 事件：
1. 取得圖片檔案路徑（或剪貼簿中的圖片）
2. 呼叫 `window.api.copyImage(sourcePath, currentMdPath)` 複製到筆記包資料夾
3. 在游標位置插入 `![](相對路徑)`

**Step 2: 在 WysiwygEditor 加入相同功能**

**Step 3: 確認能跑**

```bash
npm run dev
```

Expected: 拖拽圖片到編輯器，圖片自動複製到筆記包資料夾，Markdown 中插入相對路徑引用。

**Step 4: Commit**

```bash
git add .
git commit -m "feat: implement image drag-and-drop with automatic bundle copy"
```

---

## Phase 7: 分割視窗

### Task 15: 實作多分割視窗

**Files:**
- Modify: `src/renderer/src/components/EditorArea/EditorArea.tsx`
- Modify: `src/renderer/src/stores/appStore.ts`

**Step 1: 修改 EditorArea 支援多個 SplitGroup**

用 Allotment 水平分割多個編輯區域，每個區域有自己的 TabBar 和內容區。

**Step 2: 加入「分割視窗」的互動**

- 右鍵選單或按鈕：「在右側分割中開啟」
- 拖拽分頁到另一個分割區域
- 空的分割區域自動關閉

**Step 3: 確認能跑**

```bash
npm run dev
```

Expected: 可以把檔案開到新的分割視窗，同時看多個檔案。

**Step 4: Commit**

```bash
git add .
git commit -m "feat: implement multi-split editor panes"
```

---

## Phase 8: 狀態列 + 收尾

### Task 16: 實作狀態列

**Files:**
- Modify: `src/renderer/src/components/StatusBar/StatusBar.tsx`

**Step 1: 實作完整的 StatusBar**

顯示：
- 當前檔案路徑
- 編輯模式（原始碼/分欄/所見即所得）
- 字數統計（Markdown 檔案）
- 游標位置（行:列）

**Step 2: 確認能跑**

```bash
npm run dev
```

Expected: 底部狀態列正確顯示各項資訊。

**Step 3: Commit**

```bash
git add .
git commit -m "feat: implement status bar with file info and word count"
```

---

### Task 17: 快捷鍵與檔案儲存

**Files:**
- Modify: `src/renderer/src/components/Editor/SourceEditor.tsx`
- Modify: `src/renderer/src/components/Editor/WysiwygEditor.tsx`

**Step 1: 實作 Ctrl+S 儲存**

在編輯器中監聯 Ctrl+S / Cmd+S：
1. 取得當前編輯內容
2. 呼叫 `window.api.writeFile()` 寫入檔案
3. dispatch `MARK_MODIFIED(false)`

**Step 2: 確認能跑**

```bash
npm run dev
```

Expected: 修改檔案後按 Ctrl+S，檔案儲存成功，分頁標題的修改指示消失。

**Step 3: Commit**

```bash
git add .
git commit -m "feat: implement file save with Ctrl+S shortcut"
```

---

### Task 18: Electron 視窗設定與應用收尾

**Files:**
- Modify: `src/main/index.ts`

**Step 1: 設定 Electron 視窗**

- 視窗標題：「MdMan」
- 預設大小：1200x800
- 最小大小：800x600
- 啟用 `webSecurity: false`（允許載入本地 `file://` 資源）
- 設定 CSP 允許本地圖片和影片

**Step 2: 確認完整流程**

```bash
npm run dev
```

Expected: 完整流程可用 — 開啟資料夾 → 瀏覽檔案 → 開啟 Markdown → 編輯 → 插入圖片 → 切換模式 → 儲存。

**Step 3: Commit**

```bash
git add .
git commit -m "feat: configure electron window and finalize MVP"
```
