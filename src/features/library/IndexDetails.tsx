import { useState } from 'react'
import { database } from '../../storage/database'
import { MINILM, HASH } from '../../storage/vectorStore'
import type { Paper } from '../../rag/types'
import { date, readable } from '../../app/format'
import { useWorkspace } from '../../app/context'

export function IndexDetails({ paper }: { paper: Paper }) {
  const { edit, w, retry } = useWorkspace()
  const [names, setNames] = useState<string[]>([])
  async function refresh() {
    const db = await database()
    const ids = await Promise.all(
      [HASH, MINILM].map((name) => db.getKey('vectors', [w.id, paper.id, name])),
    )
    setNames(ids.flatMap((key, i) => (key ? [i ? 'MiniLM' : 'Hash384'] : [])))
  }
  const first = paper.chunks[0]
  return (
    <details
      onToggle={(e) => {
        if (e.currentTarget.open) void refresh()
      }}
    >
      <summary>File & index details</summary>
      <p>
        {paper.filename || 'Sample'} · {readable(paper.size || 0)} · {paper.status} ·{' '}
        {date(paper.created)} · {paper.uploader || 'Demo'} · {w.name}
      </p>
      <p>
        {paper.parser} · {paper.index} · {paper.chunks.length} chunks
      </p>
      <p>IndexedDB / vectors · {names.join(' + ') || 'No stored index'} · 384 dimensions per chunk</p>
      {first && (
        <details>
          <summary>Inspect chunks</summary>
          {paper.chunks.slice(0, 20).map((c) => (
            <p key={c.id}>
              <strong>
                p. {c.page} · {c.id} · {c.text.length} characters
              </strong>
              <br />
              {c.text}
            </p>
          ))}
          {paper.chunks.length > 20 && <small>Showing the first 20 chunks.</small>}
        </details>
      )}
      <small>SHA-256 · {paper.hash}</small>
      {edit && !paper.sample && paper.status === 'Ready' && (
        <button onClick={() => retry(paper)}>Rebuild index</button>
      )}
    </details>
  )
}
