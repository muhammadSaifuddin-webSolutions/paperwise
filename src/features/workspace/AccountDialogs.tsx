import { Flowchart } from '../../components/Flowchart'
import { X, Check, LogOut, Users, Layers } from 'lucide-react'

import { create } from '../../storage/workspaces'

import { useWorkspace } from '../../app/context'

import { form } from '../../components/forms'

export function AccountDialogs() {
  const { spaces, identity, w, admin, docs, modal, open, busy, say, commit, enter } = useWorkspace()
  return (
    <>
      {' '}
      {modal === 'help' && (
        <>
          <Flowchart />
          <p>
            Upload a text PDF, then click its title to check page text and extracted fields. Choose
            papers with the checkboxes to build a comparison.
          </p>
          <p>
            Copilot retrieves excerpts. Select a citation to inspect its source. Enable optional model
            downloads in Settings.
          </p>
          <p>
            This is a single-device app. Clearing site data removes papers and chats. Profiles simulate
            roles on a trusted device.
          </p>
        </>
      )}
      {modal === 'account' && (
        <>
          <p>Local profiles · Role simulation on this browser</p>
          {spaces.map((s) =>
            s.members
              .filter((m) => m.name === identity)
              .map((m) => (
                <button key={s.id} className="item" onClick={() => enter(m.name, s)}>
                  <Layers />
                  {s.name} · {m.role}
                  {s === w && <Check />}
                </button>
              )),
          )}
          <h3>New workspace</h3>
          {form(
            (data) => {
              const s = create(String(data.get('name')), identity)
              if (
                !s.name.trim() ||
                busy ||
                docs.some((p) => ['Pending', 'Processing'].includes(p.status))
              )
                return say('Enter a workspace name and wait for jobs to finish.')
              spaces.push(s)
              commit('Created workspace', undefined, s)
              enter(identity, s)
            },
            <input name="name" maxLength={36} required placeholder="Workspace name" />,
            'Create workspace',
          )}
          {admin && (
            <button className="item" onClick={() => open('members')}>
              <Users />
              Manage members
            </button>
          )}
          <button className="item" onClick={() => enter('signed-out', w)}>
            <LogOut />
            Sign out / switch profile
          </button>
        </>
      )}
      {modal === 'members' && admin && (
        <>
          <p>Demo roles only. Anyone on this browser can switch profiles.</p>
          {w.members.map((m) => (
            <div className="flex item" key={m.name}>
              {m.name}{' '}
              {m.name === identity ? (
                ' · Admin'
              ) : (
                <>
                  <select
                    value={m.role}
                    onChange={(e) => {
                      m.role = e.target.value
                      commit('Updated role')
                    }}
                  >
                    {['Reader', 'Editor', 'Admin'].map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                  <button
                    title="Remove member"
                    onClick={() => {
                      w.members = w.members.filter((a) => a !== m)
                      commit('Removed member')
                    }}
                  >
                    <X />
                  </button>
                </>
              )}
            </div>
          ))}
          {form(
            (data) => {
              const name = String(data.get('member')).trim()
              if (!name || name === 'signed-out' || w.members.some((m) => m.name === name))
                return say('Choose a unique profile name')
              w.members.push({ name, role: 'Reader' })
              commit('Added reader')
            },
            <input name="member" required placeholder="Local display name" maxLength={36} />,
            'Add reader',
          )}
        </>
      )}
    </>
  )
}
