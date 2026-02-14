import { useEffect, useRef } from 'react'
import { EditorState } from '@codemirror/state'
import {
  EditorView,
  keymap,
  lineNumbers,
  highlightActiveLine,
  highlightActiveLineGutter
} from '@codemirror/view'
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands'
import { markdown, markdownLanguage } from '@codemirror/lang-markdown'
import { languages } from '@codemirror/language-data'
import {
  syntaxHighlighting,
  defaultHighlightStyle,
  bracketMatching
} from '@codemirror/language'
import { searchKeymap, highlightSelectionMatches } from '@codemirror/search'

interface SourceEditorProps {
  content: string
  onChange: (content: string) => void
  onSave?: () => void
}

const darkTheme = EditorView.theme(
  {
    '&': {
      backgroundColor: '#1a1a2e',
      color: '#e0e0e0',
      height: '100%'
    },
    '.cm-content': {
      fontFamily: "'Fira Code', 'Consolas', monospace",
      fontSize: '14px',
      padding: '8px 0'
    },
    '.cm-gutters': {
      backgroundColor: '#16162a',
      color: '#4a4a6a',
      border: 'none'
    },
    '.cm-activeLineGutter': {
      backgroundColor: '#1e1e3a'
    },
    '.cm-activeLine': {
      backgroundColor: '#1e1e3a'
    },
    '&.cm-focused .cm-cursor': {
      borderLeftColor: '#60a5fa'
    },
    '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': {
      backgroundColor: '#264f78'
    },
    '.cm-line': {
      padding: '0 8px'
    }
  },
  { dark: true }
)

export function SourceEditor({
  content,
  onChange,
  onSave
}: SourceEditorProps): JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null)
  const viewRef = useRef<EditorView | null>(null)
  const onChangeRef = useRef(onChange)
  const onSaveRef = useRef(onSave)

  onChangeRef.current = onChange
  onSaveRef.current = onSave

  useEffect(() => {
    if (!containerRef.current) return

    const saveKeymap = keymap.of([
      {
        key: 'Mod-s',
        run: () => {
          onSaveRef.current?.()
          return true
        }
      }
    ])

    const updateListener = EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        onChangeRef.current(update.state.doc.toString())
      }
    })

    const state = EditorState.create({
      doc: content,
      extensions: [
        lineNumbers(),
        highlightActiveLine(),
        highlightActiveLineGutter(),
        history(),
        bracketMatching(),
        highlightSelectionMatches(),
        syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
        markdown({ base: markdownLanguage, codeLanguages: languages }),
        saveKeymap,
        keymap.of([...defaultKeymap, ...historyKeymap, ...searchKeymap]),
        updateListener,
        darkTheme,
        EditorView.lineWrapping
      ]
    })

    const view = new EditorView({
      state,
      parent: containerRef.current
    })

    viewRef.current = view

    return () => {
      view.destroy()
      viewRef.current = null
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Update content when it changes externally (e.g., switching tabs)
  useEffect(() => {
    const view = viewRef.current
    if (!view) return
    const currentContent = view.state.doc.toString()
    if (currentContent !== content) {
      view.dispatch({
        changes: { from: 0, to: currentContent.length, insert: content }
      })
    }
  }, [content])

  return <div ref={containerRef} className="h-full overflow-hidden" />
}
