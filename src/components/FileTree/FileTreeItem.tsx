import { useState, useCallback } from 'react'
import { useAppStore } from '../../stores/appStore'

interface FileEntry {
  name: string
  path: string
  isDirectory: boolean
  extension: string
}

interface FileTreeItemProps {
  entry: FileEntry
  depth: number
}

export function FileTreeItem({ entry, depth }: FileTreeItemProps): JSX.Element {
  const { dispatch } = useAppStore()
  const [expanded, setExpanded] = useState(false)
  const [children, setChildren] = useState<FileEntry[]>([])
  const [loaded, setLoaded] = useState(false)

  const handleToggle = useCallback(async () => {
    if (!entry.isDirectory) {
      dispatch({ type: 'OPEN_FILE', filePath: entry.path })
      return
    }

    if (!loaded) {
      try {
        const entries = await window.api.readDir(entry.path)
        setChildren(entries)
        setLoaded(true)
      } catch {
        // silently fail for inaccessible directories
      }
    }
    setExpanded(prev => !prev)
  }, [entry, loaded, dispatch])

  const icon = entry.isDirectory ? (expanded ? '\u25BE' : '\u25B8') : '\u25CF'

  return (
    <div>
      <div
        className="flex items-center gap-1 px-2 py-0.5 cursor-pointer hover:bg-gray-700 text-sm truncate"
        style={{ paddingLeft: `${depth * 12 + 8}px` }}
        onClick={handleToggle}
      >
        <span className="text-gray-400 w-3 text-xs flex-shrink-0">{icon}</span>
        <span className="truncate">{entry.name}</span>
      </div>
      {expanded && children.map(child => (
        <FileTreeItem key={child.path} entry={child} depth={depth + 1} />
      ))}
    </div>
  )
}
