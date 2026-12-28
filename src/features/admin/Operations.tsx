import { Users } from 'lucide-react'
import { timing, date, readable } from '../../app/format'
import { useWorkspace } from '../../app/context'

export function Operations() {
  const { w, docs, ready, open, inspect, retry } = useWorkspace()
  const replies = w.threads.flatMap((t) => t.replies)
  const avg = (a: number[]) => (a.length ? timing(a.reduce((s, x) => s + x) / a.length) : '—')
  return (
    <>
      <div className="heading">
        <h1>Operations</h1>
        <button onClick={() => open('members')}>
          <Users />
          Members
        </button>
      </div>
      <div className="metrics">
        {['Ready', 'Pending', 'Processing', 'Failed'].map((a) => (
          <div key={a}>
            {a}
            <h2>{docs.filter((p) => p.status === a).length}</h2>
          </div>
        ))}
      </div>
      <section className="panel">
        <h2>Browser health · IndexedDB online</h2>
        <p>
          {replies.length} requests · {avg(replies.map((r) => r.ms))} average retrieval ·{' '}
          {avg(replies.map((r) => r.gen))} average synthesis ·{' '}
          {readable(docs.reduce((s, d) => s + (d.size || 0), 0))} originals
        </p>
        <p>
          {ready.reduce((s, d) => s + d.chunks.length, 0)} passages ·{' '}
          {replies.filter((r) => r.rating === 'Flag citation').length} flagged ·{' '}
          {replies.filter((r) => r.rating === 'Helpful').length} helpful
        </p>
        {replies.slice(-10).map((r) => (
          <details key={r.id}>
            <summary>
              {r.model} · {timing(r.ms + r.gen)} · {r.rating}
            </summary>
            {r.id} · {r.trace.join(' → ')} {r.comment}
          </details>
        ))}
      </section>
      <h2>Ingestion jobs</h2>
      {docs
        .filter((p) => !p.sample)
        .map((p) => (
          <div className="panel flex" key={p.id}>
            <button onClick={() => inspect(p)}>{p.title}</button>
            {p.status} · Attempt {p.attempt} · {timing(p.ms)} {p.error}
            {p.status === 'Failed' && <button onClick={() => retry(p)}>Retry</button>}
          </div>
        ))}
      {!docs.some((p) => !p.sample) && <p>No uploaded files yet.</p>}
      <section className="panel">
        <h2>Recent events</h2>
        {w.logs.map((x) => (
          <details key={x.id}>
            <summary>
              {date(x.time)} · {x.actor} · {x.event.split(' ')[0]}
            </summary>
            {x.event} · {x.id}
          </details>
        ))}
      </section>
    </>
  )
}
