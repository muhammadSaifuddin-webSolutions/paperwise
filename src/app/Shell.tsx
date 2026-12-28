import { Logo } from '../components/Brand'
import { Chat } from '../features/chat/Chat'
import { Library } from '../features/library/Library'
import { Evaluations } from '../features/admin/Evaluations'
import { Operations } from '../features/admin/Operations'
import { Review } from '../features/review/Review'
import { DialogHost } from '../components/DialogHost'
import { Sidebar } from '../components/Sidebar'
import { Header } from '../components/Header'
import { useWorkspace } from '../app/context'

export function Shell() {
  const { spaces, role, admin, screen, modal, drawer, setDrawer, small, menu, setMenu, message, enter } =
    useWorkspace()
  if (!role)
    return (
      <main className="login">
        <div className="panel">
          <Logo />
          <h2>Sign in locally</h2>
          <p>Select a device profile and workspace. Profiles simulate access for this demo.</p>
          {spaces.flatMap((s) =>
            s.members.map((m) => (
              <button key={s.id + m.name} className="item" onClick={() => enter(m.name, s)}>
                {m.name} · {s.name} · {m.role}
              </button>
            )),
          )}
        </div>
      </main>
    )
  return (
    <div
      className={'app ' + (drawer ? 'drawer ' : '') + (small ? 'small' : '')}
      onClick={() => menu && setMenu('')}
    >
      {drawer && <div className="shade" onClick={() => setDrawer(false)} />}
      <Sidebar />
      <main>
        <Header />
        <div className="content">
          {
            [<Library />, <Chat />, <Review />, <Review review />, <Evaluations />, <Operations />][
              admin || screen < 4 ? screen : 0
            ]
          }
        </div>
      </main>
      {modal && <DialogHost />}{' '}
      {message && (
        <div role="alert" className="toast">
          {message}
        </div>
      )}
    </div>
  )
}
