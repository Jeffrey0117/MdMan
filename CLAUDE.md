# MdMan

Local-first Electron Markdown editor + file manager. Open a folder, write Markdown, drag in images — everything stays on disk, no cloud.

## Stack
- Electron 33 (desktop shell) + electron-builder (packaging) + electron-updater (auto-update)
- React 18 + TypeScript (strict) — renderer UI
- Vite 5 + vite-plugin-electron — bundler & dev server
- CodeMirror 6 — source-mode editor; Milkdown v7 (`@milkdown/kit`, preset-commonmark/gfm, theme-nord) — WYSIWYG editor
- react-markdown + remark-gfm + rehype-raw/-sanitize — preview rendering
- allotment — resizable split panes; Tailwind CSS 3 + PostCSS — styling
- Vitest 2 + Playwright (`_electron`) — testing

## Directory structure

```
electron/
  main/
    index.ts        ← App entry, BrowserWindow setup, single-instance lock
    fileService.ts  ← All fs:* + dialog:* IPC handlers (read/write/copyImage/rename/delete)
    update.ts       ← electron-updater wiring
  preload/
    index.ts        ← contextBridge: exposes window.api (typed IPC wrappers)
src/
  main.tsx          ← React root mount
  App.tsx           ← Root component, AppContext.Provider
  stores/
    appStore.ts     ← AppState + appReducer (useReducer) + useAppStore hook
  components/
    Editor/         ← SourceEditor, SplitEditor, WysiwygEditor, MarkdownPreview, EditorModeToggle
    EditorArea/     ← EditorArea, SplitGroupPane (tab/split orchestration)
    FileTree/       ← FileTree, FileTreeItem (sidebar)
    TabBar/         ← TabBar
    StatusBar/      ← StatusBar
    Viewers/        ← ImageViewer, VideoPlayer
    Layout/         ← AppLayout
test/
  e2e.spec.ts       ← Playwright Electron e2e (currently boilerplate template, not MdMan-specific)
build/              ← App icons (icns/ico/png)
docs/plans/         ← Design + implementation planning docs
```

## Key concepts

- **IPC bridge**: Renderer never touches `fs` directly. All file ops go through `window.api.*` (preload) → `ipcRenderer.invoke('fs:...')` → handlers in `fileService.ts`. Add new ops in all three layers (handler + preload wrapper + `FileEntry`/api type).
- **Note bundles** (`fs:copyImage`): Dragging an image into `meeting.md` copies it to a same-name sibling folder `meeting/` and returns the relative path `meeting/screenshot.png` to insert. Move the `.md` and its images travel with it.
- **Three editor modes**: `editorMode: 'source' | 'split' | 'wysiwyg'` in app state. Source = CodeMirror, WYSIWYG = Milkdown, split = side-by-side editor + preview. Default is `split`.
- **State model** (`appStore.ts`): Single `useReducer` over `AppState` { rootPath, splitGroups[], activeSplitGroupId, editorMode }. A `SplitGroup` holds its own tabs + active tab — this is how IDE-style split panes work. File type (markdown/image/video/text/unknown) is derived from extension in `getFileType`.
- **`webSecurity: false`** is set on the BrowserWindow so local image/video file paths load directly — be aware when handling untrusted content.
- **Path alias**: `@/` → `src/` (configured in both `vite.config.ts` and `tsconfig.json`).

## Commands

```bash
npm install        # install deps
npm run dev        # Vite dev server + launch Electron (hot reload)
npm run build      # tsc typecheck → vite build → electron-builder (packaged app)
npm run preview    # preview the built renderer
npm test           # pretest builds with --mode=test, then runs vitest (Playwright Electron e2e)
```

## Coding rules
- TypeScript `strict` is on — keep it typed.
- Reducer follows immutable updates (spread, `.map`, never mutate state) — match that pattern in `appStore.ts`.
- New file-system capabilities must be added in three places: `fileService.ts` handler, `preload/index.ts` api wrapper, and the shared `FileEntry`/api types.
