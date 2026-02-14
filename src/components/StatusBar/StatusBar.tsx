import { useAppStore } from '../../stores/appStore'

export function StatusBar(): JSX.Element {
  const { state } = useAppStore()
  const activeGroup = state.splitGroups.find(g => g.id === state.activeSplitGroupId)
  const activeTab = activeGroup?.tabs.find(t => t.id === activeGroup.activeTabId)

  return (
    <div className="h-6 bg-gray-800 border-t border-gray-700 flex items-center px-3 text-xs text-gray-400 gap-4">
      <span>{activeTab?.filePath ?? 'No file open'}</span>
      <span>{state.editorMode}</span>
    </div>
  )
}
