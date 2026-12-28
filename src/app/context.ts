import { type WorkspaceState } from '../app/useWorkspace'
import { createContext, useContext } from 'react'
export const WorkspaceContext = createContext<WorkspaceState | null>(null)
export function useWorkspace() {
  const state = useContext(WorkspaceContext)
  if (!state) throw Error('Workspace missing')
  return state
}
