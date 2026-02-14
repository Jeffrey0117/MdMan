import { useReducer } from 'react'
import { AppContext, appReducer, initialState } from './stores/appStore'
import { AppLayout } from './components/Layout/AppLayout'

function App(): JSX.Element {
  const [state, dispatch] = useReducer(appReducer, initialState)

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      <AppLayout />
    </AppContext.Provider>
  )
}

export default App
