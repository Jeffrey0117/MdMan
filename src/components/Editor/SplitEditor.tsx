import { Allotment } from 'allotment'
import 'allotment/dist/style.css'
import { SourceEditor } from './SourceEditor'
import { MarkdownPreview } from './MarkdownPreview'

interface SplitEditorProps {
  content: string
  onChange: (content: string) => void
  onSave?: () => void
  basePath?: string
  filePath?: string
}

export function SplitEditor({
  content,
  onChange,
  onSave,
  basePath,
  filePath
}: SplitEditorProps): JSX.Element {
  return (
    <Allotment>
      <Allotment.Pane>
        <SourceEditor content={content} onChange={onChange} onSave={onSave} filePath={filePath} />
      </Allotment.Pane>
      <Allotment.Pane>
        <MarkdownPreview content={content} basePath={basePath} />
      </Allotment.Pane>
    </Allotment>
  )
}
