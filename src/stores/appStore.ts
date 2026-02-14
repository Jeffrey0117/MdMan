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
