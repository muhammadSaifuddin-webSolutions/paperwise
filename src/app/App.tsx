import { type Workspace } from '../storage/workspaces'
import { WorkspaceContext } from '../app/context'
import { useWorkspaceState } from '../app/useWorkspace'
import { Shell } from './Shell'
export function App({ spaces }: { spaces: Workspace[] }) {
  const state = useWorkspaceState(spaces)
  return (
    <WorkspaceContext.Provider value={state}>
      <Shell />
    </WorkspaceContext.Provider>
  )
}
