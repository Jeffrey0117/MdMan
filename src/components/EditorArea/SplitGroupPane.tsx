import { useState, useEffect, useCallback } from 'react'
import { useAppStore, type SplitGroup } from '../../stores/appStore'
import { TabBar } from '../TabBar/TabBar'
import { SourceEditor } from '../Editor/SourceEditor'
import { SplitEditor } from '../Editor/SplitEditor'
import { WysiwygEditor } from '../Editor/WysiwygEditor'
import { EditorModeToggle } from '../Editor/EditorModeToggle'
import { ImageViewer } from '../Viewers/ImageViewer'
import { VideoPlayer } from '../Viewers/VideoPlayer'

interface SplitGroupPaneProps {
  group: SplitGroup
}

export function SplitGroupPane({ group }: SplitGroupPaneProps): JSX.Element {
  const { state, dispatch } = useAppStore()
  const activeTab = group.tabs.find((t) => t.id === group.activeTabId)
  const isActiveGroup = group.id === state.activeSplitGroupId

  const [content, setContent] = useState('')
  const [originalContent, setOriginalContent] = useState('')

  useEffect(() => {
    if (!activeTab || activeTab.type !== 'markdown') {
      setContent('')
      setOriginalContent('')
      return
    }

    let cancelled = false
    window.api
      .readFile(activeTab.filePath)
      .then((text) => {
        if (!cancelled) {
          setContent(text)
          setOriginalContent(text)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setContent('')
          setOriginalContent('')
        }
      })

    return () => {
      cancelled = true
    }
  }, [activeTab?.filePath, activeTab?.type])

  const handleChange = useCallback(
    (newContent: string) => {
      setContent(newContent)
      if (activeTab) {
        dispatch({
          type: 'MARK_MODIFIED',
          tabId: activeTab.id,
          isModified: newContent !== originalContent
        })
      }
    },
    [activeTab, originalContent, dispatch]
  )

  const handleSave = useCallback(async () => {
    if (!activeTab) return
    try {
      await window.api.writeFile(activeTab.filePath, content)
      setOriginalContent(content)
      dispatch({
        type: 'MARK_MODIFIED',
        tabId: activeTab.id,
        isModified: false
      })
    } catch {
      // save failed
    }
  }, [activeTab, content, dispatch])

  const handleFocus = useCallback(() => {
    if (!isActiveGroup) {
      dispatch({ type: 'SET_ACTIVE_SPLIT_GROUP', splitGroupId: group.id })
    }
  }, [isActiveGroup, group.id, dispatch])

  const basePath = activeTab?.filePath
    ? activeTab.filePath.substring(
        0,
        activeTab.filePath.replace(/\\/g, '/').lastIndexOf('/')
      )
    : undefined

  const renderContent = (): JSX.Element | null => {
    if (!activeTab) {
      return (
        <div className="flex-1 flex items-center justify-center text-gray-500 text-sm">
          Open a file from the file tree
        </div>
      )
    }

    if (activeTab.type === 'markdown') {
      switch (state.editorMode) {
        case 'source':
          return (
            <SourceEditor
              content={content}
              onChange={handleChange}
              onSave={handleSave}
              filePath={activeTab.filePath}
            />
          )
        case 'split':
          return (
            <SplitEditor
              content={content}
              onChange={handleChange}
              onSave={handleSave}
              basePath={basePath}
              filePath={activeTab.filePath}
            />
          )
        case 'wysiwyg':
          return (
            <WysiwygEditor
              content={content}
              onChange={handleChange}
              onSave={handleSave}
            />
          )
        default:
          return null
      }
    }

    if (activeTab.type === 'image') {
      return <ImageViewer filePath={activeTab.filePath} />
    }

    if (activeTab.type === 'video') {
      return <VideoPlayer filePath={activeTab.filePath} />
    }

    return (
      <div className="flex-1 flex items-center justify-center text-gray-500 text-sm">
        {activeTab.fileName} ({activeTab.type})
      </div>
    )
  }

  return (
    <div
      className={`flex flex-col h-full bg-gray-900 ${isActiveGroup ? 'ring-1 ring-blue-500/30' : ''}`}
      onClick={handleFocus}
    >
      <div className="flex items-center">
        <div className="flex-1 min-w-0">
          <TabBar group={group} />
        </div>
        {activeTab?.type === 'markdown' && (
          <div className="px-2">
            <EditorModeToggle />
          </div>
        )}
      </div>
      <div className="flex-1 overflow-hidden">{renderContent()}</div>
    </div>
  )
}
