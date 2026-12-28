import { BookOpen, Ellipsis, Trash2, RefreshCw, SquarePen } from 'lucide-react'
import { type Paper } from '../../rag/types'
import { short } from '../../data/samples'

import { PDF, Spark } from '../../components/Brand'
import { useWorkspace } from '../../app/context'

export function PaperCard({ p }: { p: Paper }) {
  const { edit, open, setScope, selected, menu, setMenu, choose, color, go, inspect, toggle, retry } =
    useWorkspace()
  return (
    <div
      key={p.id}
      className={'row ' + (selected.includes(p.id) ? 'selected' : '')}
      onClick={() => inspect(p)}
    >
      <input
        aria-label={'Select ' + p.title}
        type="checkbox"
        checked={selected.includes(p.id)}
        onClick={(e) => e.stopPropagation()}
        disabled={p.status !== 'Ready'}
        onChange={() => toggle(p.id)}
      />
      <button className="title plain">
        <PDF />
        <div>
          <strong title={p.title}>{p.title}</strong>
          <small>
            {p.author} &nbsp;·&nbsp; {p.year}
            {p.sample && <span className="demo"> · Sample</span>}
          </small>
        </div>
      </button>
      <div>
        <span style={{ '--tag': color(p.collection) } as React.CSSProperties} className="tag">
          {short(p.collection) || 'Unfiled'}
        </span>
      </div>
      <span className="number">{p.pages.length || '—'}</span>
      <span className={'status ' + p.status}>{p.status}</span>
      <div className="more" onClick={(e) => e.stopPropagation()}>
        <button
          className="plain"
          title={'Actions for ' + p.title}
          onClick={() => setMenu(menu === p.id ? '' : p.id)}
        >
          <Ellipsis />
        </button>
        {menu === p.id && (
          <aside className="menu">
            <button onClick={() => inspect(p)}>
              <BookOpen />
              Details
            </button>
            {p.status === 'Ready' && (
              <button
                onClick={() => {
                  go(1)
                  setScope(p.id)
                }}
              >
                <Spark />
                Ask Copilot
              </button>
            )}
            {edit && (
              <>
                <button
                  onClick={() => {
                    choose(p.id)
                    open('edit')
                    setMenu('')
                  }}
                >
                  <SquarePen />
                  Edit metadata
                </button>
                {p.status === 'Failed' && (
                  <button onClick={() => retry(p)}>
                    <RefreshCw />
                    Retry
                  </button>
                )}
                <button
                  className="danger"
                  onClick={() => {
                    choose(p.id)
                    open('delete')
                    setMenu('')
                  }}
                >
                  <Trash2 />
                  Delete
                </button>
              </>
            )}
          </aside>
        )}
      </div>
    </div>
  )
}
