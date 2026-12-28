import { Settings, FlaskConical } from 'lucide-react'
import { samples, fixtures } from '../../data/samples'
import { date } from '../../app/format'

import { useWorkspace } from '../../app/context'
import { runEvaluation } from '../../features/admin/evaluate'

export function Evaluations() {
  const { w, cfg, open, commit } = useWorkspace()
  function evaluate() {
    w.runs.unshift(runEvaluation(cfg))
    commit('Evaluation v1')
  }
  return (
    <>
      <div className="heading">
        <h1>Evaluations</h1>
        <button className="primary" onClick={evaluate}>
          <FlaskConical />
          Run evaluation
        </button>
      </div>
      <div className="panel">
        <h2>Reference set v1 · {fixtures.length} cases</h2>
        <p>
          Fixed example notes, including unsupported queries and an empty access scope. Tests the
          built-in hash index. Human review is required for semantic support.
        </p>
        <div className="flex">
          {['Hybrid', 'Vector', 'Keyword'].map((m) => (
            <button
              key={m}
              className={cfg.mode === m ? 'tint' : ''}
              onClick={() => {
                cfg.mode = m as typeof cfg.mode
                commit('Changed retrieval')
              }}
            >
              {m}
            </button>
          ))}
          <button onClick={() => open('settings')}>
            <Settings />
            Top {cfg.k}
          </button>
        </div>
        <details>
          <summary>Questions and expected pages</summary>
          {fixtures.map(([a, b, c, d, f]) => (
            <p key={a}>
              {a} ·{' '}
              {b < 0
                ? 'Abstain'
                : samples()[b].title +
                  ' p. ' +
                  c +
                  (d !== undefined ? ' + ' + samples()[d].title + ' p. ' + f : '')}
            </p>
          ))}
        </details>
      </div>
      <h2>Run history</h2>
      {!w.runs.length && <p>Run a baseline to see results.</p>}
      {w.runs.map((r) => (
        <section className="panel" key={r.time}>
          <h3>
            {r.mode} · K = {r.k} · {date(r.time)}
          </h3>
          <div className="metrics">
            {['Recall@K', 'MRR', 'Citation validity', 'Abstention'].map((a, i) => (
              <div key={a}>
                {a}
                <h2>{([r.recall, r.mrr, r.valid, r.abstain][i] * 100).toFixed(1)}%</h2>
              </div>
            ))}
          </div>
          <p>
            P95 retrieval {r.latency.toFixed(2)} ms · Hash384 v1 · {r.failed.length} failed
          </p>
          {r.failed.map((s) => (
            <p key={s}>{s}</p>
          ))}
        </section>
      ))}
    </>
  )
}
