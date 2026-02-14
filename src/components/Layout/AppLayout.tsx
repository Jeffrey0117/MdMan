import { Allotment } from 'allotment'
import 'allotment/dist/style.css'
import { FileTree } from '../FileTree/FileTree'
import { EditorArea } from '../EditorArea/EditorArea'
import { StatusBar } from '../StatusBar/StatusBar'

export function AppLayout(): JSX.Element {
  return (
    <div className="flex flex-col h-screen bg-gray-900 text-gray-100">
      <div className="flex-1 overflow-hidden">
        <Allotment>
          <Allotment.Pane minSize={150} preferredSize={250} maxSize={400}>
            <FileTree />
          </Allotment.Pane>
          <Allotment.Pane>
            <EditorArea />
          </Allotment.Pane>
        </Allotment>
      </div>
      <StatusBar />
    </div>
  )
}
