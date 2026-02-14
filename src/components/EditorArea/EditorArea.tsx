import { Allotment } from 'allotment'
import 'allotment/dist/style.css'
import { useAppStore } from '../../stores/appStore'
import { SplitGroupPane } from './SplitGroupPane'

export function EditorArea(): JSX.Element {
  const { state } = useAppStore()

  if (state.splitGroups.length === 1) {
    return <SplitGroupPane group={state.splitGroups[0]} />
  }

  return (
    <Allotment>
      {state.splitGroups.map((group) => (
        <Allotment.Pane key={group.id}>
          <SplitGroupPane group={group} />
        </Allotment.Pane>
      ))}
    </Allotment>
  )
}
