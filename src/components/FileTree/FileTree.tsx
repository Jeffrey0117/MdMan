import { useState, useCallback } from 'react'
import { useAppStore } from '../../stores/appStore'
import { FileTreeItem } from './FileTreeItem'

interface FileEntry {
  name: string
  path: string
  isDirectory: boolean
  extension: string
}

export function FileTree(): JSX.Element {
  const { state, dispatch } = useAppStore()
  const [entries, setEntries] = useState<FileEntry[]>([])

  const handleOpenFolder = useCallback(async () => {
    const folderPath = await window.api.openFolder()
    if (folderPath) {
      dispatch({ type: 'SET_ROOT_PATH', path: folderPath })
      try {
        const dirEntries = await window.api.readDir(folderPath)
        setEntries(dirEntries)
      } catch {
        // silently fail
      }
    }
  }, [dispatch])

  return (
    <div className="h-full bg-gray-800 flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b border-gray-700">
        <span className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Explorer</span>
        <button
          onClick={handleOpenFolder}
          className="text-xs text-gray-400 hover:text-gray-200 px-2 py-0.5 rounded hover:bg-gray-600"
        >
          Open
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">
        {state.rootPath ? (
          entries.length > 0 ? (
            entries.map(entry => (
              <FileTreeItem key={entry.path} entry={entry} depth={0} />
            ))
          ) : (
            <div className="p-3 text-xs text-gray-500">Empty directory</div>
          )
        ) : (
          <div className="p-3 text-xs text-gray-500">
            No folder opened.
            <button
              onClick={handleOpenFolder}
              className="block mt-2 text-blue-400 hover:text-blue-300"
            >
              Open a folder
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
