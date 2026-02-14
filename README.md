# MdMan

A local-first Markdown editor and file manager. Think HackMD, but fully offline — no image hosting, no cloud dependency. Just open a folder, write Markdown, drag in images, and everything stays on your machine.

## Why

- Tired of finding image hosting services every time you want to add a picture to a note
- Want a simple, fast Markdown editor that manages files locally
- Need to view images and videos alongside your notes without switching apps

## Features

- **Three editing modes** — Source code, split preview, and WYSIWYG (powered by CodeMirror 6 and Milkdown)
- **File manager** — Browse and manage local folders with a sidebar file tree
- **Multi-tab & split panes** — Open multiple files side by side, like an IDE
- **Image & video viewer** — Preview images (with zoom/pan) and play videos directly in tabs
- **Note bundles** — Drag an image into your Markdown and it auto-copies to a same-name folder with relative path references. Move the `.md`, the images follow
- **Local-first** — No accounts, no cloud, no internet required. Your files, your disk

## Note Bundle Convention

```
notes/
  meeting.md
  meeting/
    screenshot.png
    diagram.jpg
```

When you drag `screenshot.png` into `meeting.md`, MdMan copies it to `meeting/` and inserts `![](meeting/screenshot.png)`.

## Getting Started

```bash
git clone https://github.com/Jeffrey0117/MdMan.git
cd MdMan
npm install
npm run dev
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Desktop | Electron |
| Frontend | React 18 + TypeScript |
| Bundler | Vite |
| Source editor | CodeMirror 6 |
| WYSIWYG editor | Milkdown v7 |
| Preview | react-markdown + remark-gfm |
| Split panes | allotment |
| Styling | Tailwind CSS |

## Project Structure

```
electron/
  main/           # Main process — IPC handlers, file system service
  preload/        # Preload script — window.api bridge
src/
  components/
    Editor/        # SourceEditor, SplitEditor, WysiwygEditor, MarkdownPreview
    EditorArea/    # Tab management, split group panes
    FileTree/      # File tree sidebar
    TabBar/        # Tab bar with close, switch, split
    StatusBar/     # Bottom status bar
    Viewers/       # ImageViewer, VideoPlayer
  stores/          # App state (React Context + useReducer)
```

## Roadmap

- [ ] PDF / TXT to Markdown conversion
- [ ] Search across files
- [ ] Tag system
- [ ] Theme customization
- [ ] Keyboard shortcut configuration

## License

MIT
