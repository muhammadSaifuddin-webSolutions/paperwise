import { Plus, ChevronsUpDown, Settings, Layers } from 'lucide-react'
import { short } from '../data/samples'

import { pages, icons } from '../app/format'
import { Logo } from '../components/Brand'
import { useWorkspace } from '../app/context'

export function Sidebar() {
  const { identity, w, role, admin, edit, docs, screen, group, open, color, go } = useWorkspace()
  function nav(i: number) {
    const Icon = icons[i]
    return (
      <button
        title={pages[i]}
        key={i}
        className={screen === i && !group ? 'active' : ''}
        onClick={() => go(i)}
      >
        <Icon />
        {pages[i]}
      </button>
    )
  }
  return (
    <nav>
      <Logo />
      <button className="space" onClick={() => open('account')}>
        <span>
          <Layers />
        </span>
        <strong>{w.name}</strong>
        <ChevronsUpDown />
      </button>
      <section>{pages.slice(0, 4).map((_, i) => nav(i))}</section>
      <section className="collections">
        <div className="label">
          Collections
          {edit && (
            <button title="New collection" onClick={() => open('group')}>
              <Plus />
            </button>
          )}
        </div>
        {w.groups.map((g) => (
          <button key={g} className={g === group ? 'active' : ''} onClick={() => go(0, g)}>
            <i style={{ background: color(g) }} />
            <span title={g}>{short(g)}</span>
            <small>{docs.filter((p) => p.collection === g).length}</small>
          </button>
        ))}
      </section>
      <section className="bottom">
        {admin && (
          <>
            <div className="label">Workspace</div>
            {nav(4)}
            {nav(5)}
          </>
        )}
        <button onClick={() => open(admin ? 'settings' : 'help')}>
          <Settings />
          {admin ? 'Settings' : 'Help'}
        </button>
      </section>
      <button className="profile" onClick={() => open('account')}>
        <span>
          {identity
            .split(' ')
            .map((x) => x[0])
            .join('')
            .slice(0, 2)
            .toUpperCase()}
        </span>
        <div>
          <b>{identity}</b>
          <small>{role}</small>
        </div>
        <ChevronsUpDown />
      </button>
    </nav>
  )
}
