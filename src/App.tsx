import { RouterProvider } from 'react-router/dom'
import { DatabaseGate } from './components/system/DatabaseGate'
import { router } from './router'

export default function App() {
  return (
    <DatabaseGate>
      <RouterProvider router={router} />
    </DatabaseGate>
  )
}
