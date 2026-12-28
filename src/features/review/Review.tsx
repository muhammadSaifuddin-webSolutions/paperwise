import { Columns2, NotebookPen, Plus, X, Download } from 'lucide-react'
import { keys, fields, extract, disagreement } from '../../rag/extraction'
import { pages, download } from '../../app/format'
import { Citation } from '../../components/Citation'
import { useWorkspace } from '../../app/context'

export function Review({ review = false }: { review?: boolean }) {
  const { screen, open, view, switchView, draft, setDraft, theme, setTheme, subset, go, toggle } =
    useWorkspace()
  const rows = subset.map((p) => ({ p, values: extract(p) }))
  const conflict = disagreement(rows.flatMap((r) => (r.values.results ? [r.values.results] : [])))
  const outline = [
    '# ' + theme,
    'Draft for human review · Check each citation and study context.',
    '## Research questions',
    'question',
    '## Study designs',
    'method',
    'data',
    '## Findings',
    'results',
    conflict
      ? 'Potential conflicting findings. Verify comparable measures and populations.'
      : 'Check whether the reported measures are comparable.',
    '## Gaps and next steps',
    'limits',
    'future',
    '## Sources',
    ...subset.map(
      (p, i) =>
        '[' + (i + 1) + '] ' + p.title + ' (' + p.year + ')' + (p.sample ? ' — illustrative notes' : ''),
    ),
  ]
    .map((s) =>
      keys.some((k) => k === s)
        ? rows
            .map(({ values }, i) => {
              const h = values[s as keyof typeof fields]
              return h ? '- ' + h.text + ' [' + (i + 1) + ', p. ' + h.page + ']' : ''
            })
            .filter(Boolean)
            .join('\n') || 'No evidence found.'
        : s,
    )
    .join('\n\n')
  return (
    <>
      <div className="heading">
        <div>
          <h1>{pages[screen]}</h1>
          <p>
            {review
              ? 'Group evidence by theme and edit a cited draft.'
              : 'Inspect methods and results side by side.'}
          </p>
        </div>
        <button className="primary" onClick={() => open('select')}>
          <Plus />
          Select papers ({subset.length})
        </button>
      </div>
      {!subset.length ? (
        <div className="panel empty">
          <Columns2 />
          <h2>Choose papers to get started</h2>
          <button onClick={() => open('select')}>Browse library</button>
        </div>
      ) : (
        <>
          <div className="flex">
            {subset.map((p) => (
              <button key={p.id} onClick={() => toggle(p.id)}>
                {p.title.slice(0, 24)}… <X />
              </button>
            ))}
          </div>
          {review && (
            <div className="toolbar">
              {['Evidence matrix', 'Themes', 'Draft outline'].map((s) => (
                <button key={s} className={view === s ? 'tint' : ''} onClick={() => switchView(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}
          {conflict && (
            <p className="notice">
              Potential conflict · Findings differ in direction. Verify the measures and tasks.
            </p>
          )}
          {review && view === 'Draft outline' ? (
            <section className="panel">
              <div className="flex">
                <input
                  aria-label="Theme"
                  value={theme}
                  onChange={(e) => {
                    setTheme(e.target.value)
                    setDraft('')
                  }}
                />
                <button onClick={() => setDraft(outline)}>Regenerate</button>
                <button onClick={() => download(draft || outline, 'review.md')}>
                  <Download />
                  Export Markdown
                </button>
              </div>
              <p>Editable draft for human review · Export before leaving this view.</p>
              <textarea rows={22} value={draft || outline} onChange={(e) => setDraft(e.target.value)} />
            </section>
          ) : review && view === 'Themes' ? (
            Array.from(new Set(subset.map((p) => p.collection))).map((g) => (
              <section key={g} className="panel">
                <h2>{g || 'Unfiled'}</h2>
                {rows
                  .filter((r) => r.p.collection === g)
                  .map(({ p, values }) => (
                    <blockquote key={p.id}>
                      <b>{p.title}</b>
                      <p>{values.results?.text || 'Unknown'}</p>
                      {values.results && <Citation hit={values.results} />}
                    </blockquote>
                  ))}
              </section>
            ))
          ) : (
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Research field</th>
                    {subset.map((p) => (
                      <th key={p.id}>
                        {p.title}
                        {p.sample && <small>Sample notes</small>}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {keys.map((f) => (
                    <tr key={f}>
                      <th>{fields[f]}</th>
                      {rows.map(({ p, values }) => (
                        <td key={p.id}>
                          {values[f] ? (
                            <>
                              {values[f].text}
                              <div>
                                <Citation hit={values[f]} />
                              </div>
                            </>
                          ) : (
                            <small>Not found</small>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {!review && (
            <button className="primary" onClick={() => go(3)}>
              <NotebookPen />
              Create literature review
            </button>
          )}
        </>
      )}
    </>
  )
}
