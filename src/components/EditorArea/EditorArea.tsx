import { useState, useEffect, useCallback } from 'react'
import { useAppStore } from '../../stores/appStore'
import { TabBar } from '../TabBar/TabBar'
import { SourceEditor } from '../Editor/SourceEditor'
import { SplitEditor } from '../Editor/SplitEditor'
import { WysiwygEditor } from '../Editor/WysiwygEditor'
import { MarkdownPreview } from '../Editor/MarkdownPreview'
import { EditorModeToggle } from '../Editor/EditorModeToggle'
import { ImageViewer } from '../Viewers/ImageViewer'
import { VideoPlayer } from '../Viewers/VideoPlayer'

export function EditorArea(): JSX.Element {
  const { state, dispatch } = useAppStore()
  const activeGroup = state.splitGroups.find(
    (g) => g.id === state.activeSplitGroupId
  )
  const activeTab = activeGroup?.tabs.find(
    (t) => t.id === activeGroup?.activeTabId
  )

  const [content, setContent] = useState('')
  const [originalContent, setOriginalContent] = useState('')

  // Load file content when active tab changes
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
      // save failed silently
    }
  }, [activeTab, content, dispatch])

  const basePath = activeTab?.filePath
    ? activeTab.filePath.substring(
        0,
        activeTab.filePath.replace(/\\/g, '/').lastIndexOf('/')
      )
    : undefined

  const renderContent = () => {
    if (!activeTab) {
      return (
        <div className="flex-1 flex items-center justify-center text-gray-500">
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

    // For other non-markdown files, show file info
    return (
      <div className="flex-1 flex items-center justify-center text-gray-500">
        <span>
          {activeTab.fileName} ({activeTab.type})
        </span>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-gray-900">
      <div className="flex items-center">
        <div className="flex-1 min-w-0">
          {activeGroup && <TabBar group={activeGroup} />}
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
