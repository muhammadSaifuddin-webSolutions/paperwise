import { ChevronRight, PanelLeft, CircleHelp } from 'lucide-react'

import { pages } from '../app/format'
import { useWorkspace } from '../app/context'

export function Header() {
  const { screen, open, drawer, setDrawer, small, collapse } = useWorkspace()
  return (
    <header>
      <button
        title="Toggle sidebar"
        className="plain"
        onClick={() =>
          matchMedia('(max-width: 850px)').matches ? setDrawer(!drawer) : collapse(!small)
        }
      >
        <PanelLeft />
      </button>
      <em />
      <button className="plain crumb" onClick={() => open('account')}>
        Workspace
      </button>
      <ChevronRight />
      <b>{pages[screen]}</b>
      <button className="plain local" onClick={() => open('help')}>
        <span />
        Local mode
      </button>
      <em />
      <button className="plain" title="Help" onClick={() => open('help')}>
        <CircleHelp />
      </button>
    </header>
  )
}
