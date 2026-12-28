import { Trash2 } from 'lucide-react'

import { useWorkspace } from '../../app/context'
import { form } from '../../components/forms'

export function ChatDialogs() {
  const { w, modal, open, setScope, setThreadId, current, busy, threads, active, commit } =
    useWorkspace()
  return (
    <>
      {' '}
      {modal === 'feedback' &&
        form(
          (data) => {
            const reply = active?.replies.find((r) => r.id === current)
            if (reply) {
              reply.comment = String(data.get('comment'))
              commit('Citation feedback ' + current)
            }
            open('')
          },
          <textarea name="comment" placeholder="Which reference needs correction?" maxLength={500} />,
        )}
      {modal === 'history' && (
        <>
          {!threads.length && <p>No conversations yet.</p>}
          {threads.map((t) => (
            <div className="flex item" key={t.id}>
              <button
                disabled={!!busy}
                onClick={() => {
                  setThreadId(t.id)
                  setScope(t.scope)
                  open('')
                }}
              >
                {t.replies[0]?.q.slice(0, 50)}
              </button>
              <button
                title="Delete chat"
                disabled={!!busy}
                onClick={() => {
                  w.threads = w.threads.filter((x) => x !== t)
                  commit('Deleted chat')
                }}
              >
                <Trash2 />
              </button>
            </div>
          ))}
        </>
      )}
    </>
  )
}
