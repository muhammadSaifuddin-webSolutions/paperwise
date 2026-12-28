import { PipelineStatus } from './PipelineStatus'
import { Plus, ThumbsDown, ThumbsUp, Flag, History, RefreshCw } from 'lucide-react'
import { disagreement } from '../../rag/extraction'

import { timing } from '../../app/format'
import { Spark } from '../../components/Brand'
import { Citation } from '../../components/Citation'
import { Composer } from '../../features/chat/Composer'
import { useWorkspace } from '../../app/context'

export function Chat() {
  const {
    w,
    docs,
    ready,
    open,
    scope,
    setScope,
    setThreadId,
    choose,
    busy,
    conversation,
    active,
    commit,
    go,
    scopeLabel,
    submit,
  } = useWorkspace()
  return (
    <>
      <div className="heading">
        <h1>Ask Copilot</h1>
        <div className="flex">
          <button onClick={() => open('history')}>
            <History />
            History
          </button>
          <button onClick={() => go(1)}>
            <Plus />
            New chat
          </button>
        </div>
      </div>
      <div className="flex">
        Search in{' '}
        <select
          aria-label="Retrieval scope"
          value={scope}
          onChange={(e) => {
            setScope(e.target.value)
            setThreadId('')
          }}
          disabled={!!busy}
        >
          <option value="">All papers</option>
          <optgroup label="Collections">
            {w.groups.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </optgroup>
          <optgroup label="Papers">
            {ready.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </optgroup>
        </select>
      </div>
      <PipelineStatus />
      <div className="chat">
        {!active && !busy && (
          <div className="empty">
            <Spark />
            <h2>What would you like to explore?</h2>
            <p>Ask about a method, dataset, result, or limitation.</p>
            <div className="flex">
              {['What datasets were used?', 'Compare key results', 'What are the limitations?'].map(
                (s) => (
                  <button key={s} onClick={() => submit(s)}>
                    {s}
                  </button>
                ),
              )}
            </div>
          </div>
        )}
        {active?.replies.map((r) => (
          <article key={r.id}>
            <h3 className="bubble">{r.q}</h3>
            <h3>
              <Spark />{' '}
              {r.hits.length
                ? 'Evidence from ' + new Set(r.hits.map((h) => h.doc)).size + ' paper(s)'
                : 'Insufficient evidence'}
            </h3>
            {!r.hits.length && (
              <p>
                I couldn’t verify an answer in {scopeLabel(r.scope)}. Try a more specific term or choose
                another scope.
              </p>
            )}
            {r.answer && (
              <div className="notice">
                AI draft · Check against the excerpts below<p>{r.answer}</p>
              </div>
            )}
            {disagreement(r.hits) && (
              <p className="notice">
                Potential conflict in reported outcomes. Check datasets and metrics before drawing a
                conclusion.
              </p>
            )}
            {r.hits.map((h, i) => (
              <blockquote key={i}>
                {h.text}
                <div>
                  <Citation hit={h} position={i} />{' '}
                  {docs.find((p) => p.id === h.doc)?.sample && <small>Sample notes</small>}
                </div>
              </blockquote>
            ))}
            <div className="flex">
              {(['Helpful', 'Unhelpful', 'Flag citation'] as const).map((a, i) => {
                const Icon = [ThumbsUp, ThumbsDown, Flag][i]
                return (
                  <button
                    className={r.rating === a ? 'tint' : ''}
                    key={a}
                    title={a}
                    onClick={() => {
                      r.rating = a
                      commit(a + ' ' + r.id)
                      if (i === 2) {
                        choose(r.id)
                        open('feedback')
                      }
                    }}
                  >
                    <Icon />
                  </button>
                )
              })}
              <details>
                <summary>Trace · {timing(r.ms + r.gen)}</summary>
                {r.trace.join(' → ')}
                <p>
                  {r.model} · {r.id}
                </p>
              </details>
            </div>
          </article>
        ))}
        {busy && (
          <p className="flex">
            <RefreshCw className="spin" />
            {busy}
          </p>
        )}
        <div ref={conversation} />
      </div>
      <div className="dock">
        <Composer key={active?.id || scope} />
        <small>Answers use selected passages. Verify citations and sample notes before use.</small>
      </div>
    </>
  )
}
