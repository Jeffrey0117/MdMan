# MdMan 設計文件

## 定位

以 Markdown 為核心的本地檔案管理器 + 編輯器。不只是筆記軟體，是一個「懂 Markdown」的桌面工具。

## 核心概念

### 筆記包（Bundle）

每篇 Markdown 筆記可以有一個同名資料夾，存放相關資源（圖片、影片等）。拖拽/貼上圖片時，自動複製到筆記包資料夾，Markdown 用相對路徑引用。

```
my-notes/
├── 學習筆記.md
├── 學習筆記/          ← 自動建立的同名資料夾
│   ├── screenshot1.png
│   ├── diagram.jpg
│   └── demo.mp4
├── 專案計畫.md
└── 專案計畫/
    └── architecture.png
```

### 多分頁 + 分割視窗

像 IDE 一樣，可以同時開多個檔案（md、圖片、影片），自由分割視窗排列。也可以單純用 MdMan 瀏覽圖片、影片，不一定要跟筆記綁定。

### 三種編輯模式

Markdown 編輯支援三種模式自由切換：
1. 純原始碼模式
2. 左右分欄（左原始碼、右預覽）
3. 所見即所得（WYSIWYG）

## 技術棧

| 層級 | 技術 |
|------|------|
| 桌面框架 | Electron |
| 前端框架 | React + TypeScript |
| Markdown 編輯器 | Milkdown（支援 WYSIWYG + 原始碼模式，插件生態好） |
| 分割視窗 | allotment |
| 檔案樹 | 自製，用 Node.js fs API |
| 樣式 | Tailwind CSS |
| 打包工具 | Vite + electron-builder |
| 腳手架 | electron-vite |

## MVP 功能範圍

### 做的

- 左側檔案樹（瀏覽本地資料夾）
- 多分頁開啟檔案
- 分割視窗（可同時看多個檔案）
- Markdown 三種編輯模式切換
- 圖片預覽（直接在分頁裡看圖片）
- 影片預覽（基本播放）
- 拖拽/貼上圖片到 Markdown，自動複製到筆記包資料夾
- 筆記包（Bundle）自動管理

### 不做（未來再說）

- PDF/TXT 轉 Markdown
- 標籤系統
- 搜尋功能
- 主題切換
- 快捷鍵自訂

## 介面佈局

```
┌─────────────────────────────────────────────────┐
│  MdMan                               [─][□][✕] │
├──────────┬──────────────────────────────────────┤
│          │ [學習筆記.md] [photo.png] [+]  ← 分頁│
│ 檔案樹   ├──────────────────┬───────────────────┤
│          │                  │                   │
│          │   Markdown       │   圖片預覽         │
│          │   編輯區域       │   或其他檔案       │
│          │                  │                   │
│          │                  │                   │
├──────────┴──────────────────┴───────────────────┤
│  狀態列：字數統計 | 編輯模式 | 檔案路徑           │
└─────────────────────────────────────────────────┘
```

## 架構概覽

```
src/
├── main/                 # Electron 主進程
│   ├── index.ts          # 主進程入口
│   └── fileService.ts    # 檔案系統操作（讀寫、複製圖片等）
├── preload/              # 預載腳本
│   └── index.ts          # IPC bridge
└── renderer/             # 渲染進程（React 應用）
    ├── App.tsx
    ├── components/
    │   ├── FileTree/      # 檔案樹元件
    │   ├── TabBar/        # 分頁欄元件
    │   ├── Editor/        # Markdown 編輯器（三種模式）
    │   ├── ImageViewer/   # 圖片預覽
    │   ├── VideoPlayer/   # 影片播放
    │   └── SplitPane/     # 分割視窗
    ├── hooks/             # 自訂 hooks
    ├── stores/            # 狀態管理
    └── utils/             # 工具函式
```

## IPC 通訊

主進程與渲染進程透過 IPC 通訊，處理檔案系統操作：

- `fs:readDir` — 讀取資料夾內容（檔案樹用）
- `fs:readFile` — 讀取檔案內容
- `fs:writeFile` — 寫入檔案
- `fs:copyImage` — 複製圖片到筆記包資料夾
- `fs:createDir` — 建立資料夾
- `fs:rename` — 重新命名
- `fs:delete` — 刪除檔案/資料夾
- `dialog:openFolder` — 開啟資料夾選擇對話框
