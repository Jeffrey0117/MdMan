import { useAppStore } from '../../stores/appStore'

const modes = [
  { key: 'source' as const, label: 'Source' },
  { key: 'split' as const, label: 'Split' },
  { key: 'wysiwyg' as const, label: 'WYSIWYG' }
]

export function EditorModeToggle(): JSX.Element {
  const { state, dispatch } = useAppStore()

  return (
    <div className="flex items-center gap-0.5 bg-gray-700 rounded p-0.5">
      {modes.map((mode) => (
        <button
          key={mode.key}
          onClick={() => dispatch({ type: 'SET_EDITOR_MODE', mode: mode.key })}
          className={`px-2 py-0.5 text-xs rounded transition-colors ${
            state.editorMode === mode.key
              ? 'bg-blue-600 text-white'
              : 'text-gray-300 hover:bg-gray-600'
          }`}
        >
          {mode.label}
        </button>
      ))}
    </div>
  )
}
