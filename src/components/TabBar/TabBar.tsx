import { useCallback } from 'react'
import { useAppStore, type SplitGroup } from '../../stores/appStore'

interface TabBarProps {
  group: SplitGroup
}

export function TabBar({ group }: TabBarProps): JSX.Element {
  const { dispatch } = useAppStore()

  const handleTabClick = useCallback((tabId: string) => {
    dispatch({ type: 'SET_ACTIVE_TAB', tabId, splitGroupId: group.id })
  }, [dispatch, group.id])

  const handleTabClose = useCallback((e: React.MouseEvent, tabId: string) => {
    e.stopPropagation()
    dispatch({ type: 'CLOSE_TAB', tabId, splitGroupId: group.id })
  }, [dispatch, group.id])

  const handleMouseDown = useCallback((e: React.MouseEvent, tabId: string) => {
    if (e.button === 1) {
      e.preventDefault()
      dispatch({ type: 'CLOSE_TAB', tabId, splitGroupId: group.id })
    }
  }, [dispatch, group.id])

  const handleSplitRight = useCallback(() => {
    dispatch({ type: 'ADD_SPLIT_GROUP' })
  }, [dispatch])

  if (group.tabs.length === 0) return <div className="h-9 bg-gray-800 border-b border-gray-700" />

  return (
    <div className="flex bg-gray-800 border-b border-gray-700 overflow-x-auto">
      {group.tabs.map(tab => {
        const isActive = tab.id === group.activeTabId
        return (
          <div
            key={tab.id}
            onClick={() => handleTabClick(tab.id)}
            onMouseDown={(e) => handleMouseDown(e, tab.id)}
            className={`flex items-center gap-2 px-3 py-1.5 text-sm cursor-pointer border-r border-gray-700 min-w-0 ${
              isActive
                ? 'bg-gray-900 text-gray-100 border-t-2 border-t-blue-500'
                : 'bg-gray-800 text-gray-400 hover:bg-gray-750 border-t-2 border-t-transparent'
            }`}
          >
            <span className="truncate max-w-[150px]">
              {tab.isModified && <span className="text-orange-400 mr-1">{'\u25CF'}</span>}
              {tab.fileName}
            </span>
            <button
              onClick={(e) => handleTabClose(e, tab.id)}
              className="text-gray-500 hover:text-gray-200 flex-shrink-0 text-xs leading-none"
            >
              {'\u2715'}
            </button>
          </div>
        )
      })}
      <button
        onClick={handleSplitRight}
        className="flex-shrink-0 px-2 py-1.5 text-gray-500 hover:text-gray-300 text-xs"
        title="Split editor"
      >
        {'\u29C9'}
      </button>
    </div>
  )
}
