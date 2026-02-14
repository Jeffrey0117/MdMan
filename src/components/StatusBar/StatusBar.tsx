import { useAppStore } from '../../stores/appStore'

export function StatusBar(): JSX.Element {
  const { state } = useAppStore()
  const activeGroup = state.splitGroups.find(
    (g) => g.id === state.activeSplitGroupId
  )
  const activeTab = activeGroup?.tabs.find(
    (t) => t.id === activeGroup.activeTabId
  )

  const modeLabel = {
    source: 'Source',
    split: 'Split',
    wysiwyg: 'WYSIWYG'
  }[state.editorMode]

  return (
    <div className="h-6 bg-gray-800 border-t border-gray-700 flex items-center px-3 text-xs text-gray-400 gap-4 select-none">
      <span className="truncate flex-1">
        {activeTab?.filePath ?? 'No file open'}
      </span>
      {activeTab?.type === 'markdown' && <span>{modeLabel}</span>}
      {activeTab?.type === 'markdown' && (
        <span>{activeTab.isModified ? 'Modified' : 'Saved'}</span>
      )}
      {state.splitGroups.length > 1 && (
        <span>Split: {state.splitGroups.length}</span>
      )}
    </div>
  )
}
