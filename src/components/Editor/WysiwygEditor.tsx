import { useEffect } from 'react'
import { Editor, rootCtx, defaultValueCtx } from '@milkdown/kit/core'
import { commonmark } from '@milkdown/kit/preset/commonmark'
import { gfm } from '@milkdown/kit/preset/gfm'
import { history } from '@milkdown/kit/plugin/history'
import { listener, listenerCtx } from '@milkdown/kit/plugin/listener'
import { Milkdown, MilkdownProvider, useEditor } from '@milkdown/react'
import { nord } from '@milkdown/theme-nord'
import nordCss from '@milkdown/theme-nord/style.css?raw'
import './wysiwyg-editor.css'

interface WysiwygEditorProps {
  content: string
  onChange: (content: string) => void
  onSave?: () => void
}

function MilkdownEditor({
  content,
  onChange,
  onSave
}: WysiwygEditorProps): JSX.Element {
  useEditor(
    (root) =>
      Editor.make()
        .config(nord)
        .config((ctx) => {
          ctx.set(rootCtx, root)
          ctx.set(defaultValueCtx, content)
          ctx.get(listenerCtx).markdownUpdated((_ctx, markdown, prevMarkdown) => {
            if (markdown !== prevMarkdown) {
              onChange(markdown)
            }
          })
        })
        .use(commonmark)
        .use(gfm)
        .use(history)
        .use(listener),
    []
  )

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        onSave?.()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onSave])

  return <Milkdown />
}

export function WysiwygEditor({
  content,
  onChange,
  onSave
}: WysiwygEditorProps): JSX.Element {
  useEffect(() => {
    const style = document.createElement('style')
    style.textContent = nordCss
    document.head.appendChild(style)
    return () => { document.head.removeChild(style) }
  }, [])

  return (
    <div className="h-full overflow-y-auto bg-gray-900 wysiwyg-editor">
      <MilkdownProvider>
        <MilkdownEditor content={content} onChange={onChange} onSave={onSave} />
      </MilkdownProvider>
    </div>
  )
}
