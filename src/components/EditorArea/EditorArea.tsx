import { useAppStore } from '../../stores/appStore'
import { TabBar } from '../TabBar/TabBar'

export function EditorArea(): JSX.Element {
  const { state } = useAppStore()
  const activeGroup = state.splitGroups.find(g => g.id === state.activeSplitGroupId)
  const activeTab = activeGroup?.tabs.find(t => t.id === activeGroup?.activeTabId)

  return (
    <div className="flex flex-col h-full bg-gray-900">
      {activeGroup && <TabBar group={activeGroup} />}
      <div className="flex-1 flex items-center justify-center text-gray-500">
        {activeTab ? (
          <span>File: {activeTab.fileName} ({activeTab.type})</span>
        ) : (
          <span>Open a file from the file tree</span>
        )}
      </div>
    </div>
  )
}
