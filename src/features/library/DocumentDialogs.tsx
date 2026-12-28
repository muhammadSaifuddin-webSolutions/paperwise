import { IndexDetails } from './IndexDetails'
import { Upload, Download } from 'lucide-react'
import { keys, fields, extract } from '../../rag/extraction'

import { original } from '../../storage/workspaces'
import { download } from '../../app/format'
import { Spark } from '../../components/Brand'
import { Citation } from '../../components/Citation'
import { useWorkspace } from '../../app/context'
import { form } from '../../components/forms'

export function DocumentDialogs() {
  const {
    w,
    edit,
    cfg,
    ready,
    group,
    setGroup,
    modal,
    open,
    setScope,
    selected,
    filter,
    setFilter,
    sort,
    order,
    page,
    goto,
    excerpt,
    cite,
    target,
    setTarget,
    upload,
    paper,
    subset,
    say,
    commit,
    go,
    toggle,
    ingest,
    remove,
    retry,
  } = useWorkspace()
  const options = (
    <>
      <option value="">Unfiled</option>
      {w.groups.map((g) => (
        <option key={g}>{g}</option>
      ))}
    </>
  )
  const p = paper
  const summary = p && modal === 'detail' ? extract(p) : {}
  return (
    <>
      {' '}
      {modal === 'upload' && edit && (
        <>
          <label>
            Collection
            <select value={target} onChange={(e) => setTarget(e.target.value)}>
              {options}
            </select>
          </label>
          <button
            className="drop"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              ingest(Array.from(e.dataTransfer.files))
            }}
            onClick={() => upload.current?.click()}
          >
            <Upload />
            <b>Drop PDFs here or browse files</b>
            <small>
              Up to {cfg.mb} MB and {cfg.max} pages each
            </small>
          </button>
          <input
            hidden
            type="file"
            multiple
            ref={upload}
            accept="application/pdf,.pdf"
            onChange={(e) => ingest(Array.from(e.target.files || []))}
          />
          <p>
            PDFs and indexes stay in this browser. Keep this tab open during processing. Scanned pages
            require OCR.
          </p>
        </>
      )}
      {modal === 'group' &&
        edit &&
        form(
          (data) => {
            const g = String(data.get('name')).trim()
            if (!g || w.groups.some((x) => x.toLowerCase() === g.toLowerCase()))
              return say('Enter a unique collection name')
            w.groups.push(g)
            commit('Created collection')
            go(0, g)
          },
          <label>
            Collection name
            <input
              name="name"
              required
              maxLength={48}
              autoFocus
              placeholder="e.g. Information retrieval"
            />
          </label>,
          'Create collection',
        )}
      {modal === 'filter' && (
        <div className="stack">
          <label>
            Collection
            <select value={group} onChange={(e) => setGroup(e.target.value)}>
              <option value="">All collections</option>
              {w.groups.map((g) => (
                <option key={g}>{g}</option>
              ))}
            </select>
          </label>
          <label>
            Status
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">All statuses</option>
              {['Ready', 'Failed', 'Pending', 'Processing'].map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <label>
            Sort by
            <select value={sort} onChange={(e) => order(e.target.value)}>
              {['Newest', 'Title', 'Year'].map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <div className="flex">
            <button
              onClick={() => {
                setGroup('')
                setFilter('')
                order('Newest')
              }}
            >
              Reset
            </button>
            <button className="primary" onClick={() => open('')}>
              Show results
            </button>
          </div>
        </div>
      )}
      {modal === 'detail' && p && (
        <>
          <h2>{p.title}</h2>
          <p>
            {p.author} · {p.year} · {p.pages.length} pages · {p.collection || 'Unfiled'}
          </p>
          {p.sample && (
            <p className="notice">
              Illustrative notes, written for this demo. Page references are simulated. Upload the
              original PDF to verify findings.
            </p>
          )}
          <div className="flex">
            {p.status === 'Ready' && (
              <>
                <button
                  onClick={() => {
                    go(1)
                    setScope(p.id)
                  }}
                >
                  <Spark />
                  Ask Copilot
                </button>
                <button
                  onClick={() => {
                    toggle(p.id)
                    open('')
                  }}
                >
                  {selected.includes(p.id) ? 'Deselect' : 'Select for comparison'}
                </button>
              </>
            )}
            {edit && <button onClick={() => open('edit')}>Edit</button>}
            {!p.sample && (
              <button
                onClick={async () => {
                  const file = await original(p.id)
                  download(file, file.name)
                }}
              >
                <Download />
                Original PDF
              </button>
            )}
            {edit && p.status === 'Failed' && <button onClick={() => retry(p)}>Retry</button>}
          </div>
          {p.error && <p className="danger">{p.error}</p>}
          <IndexDetails key={p.id} paper={p} />
          {p.status === 'Ready' && (
            <>
              <h3>Source text</h3>
              <div className="flex">
                <select
                  value={page}
                  onChange={(e) => {
                    goto(+e.target.value)
                    cite('')
                  }}
                >
                  {p.pages.map((s, i) => (
                    <option key={i} value={i + 1}>
                      Page {i + 1} · {s.slice(0, 50)}
                    </option>
                  ))}
                </select>
              </div>
              <div className="passage" key={page + excerpt}>
                {excerpt && p.pages[page - 1]?.includes(excerpt) ? (
                  <>
                    {p.pages[page - 1].slice(0, p.pages[page - 1].indexOf(excerpt))}
                    <mark
                      ref={(el) => {
                        if (el) el.scrollIntoView({ block: 'nearest' })
                      }}
                    >
                      {excerpt}
                    </mark>
                    {p.pages[page - 1].slice(p.pages[page - 1].indexOf(excerpt) + excerpt.length)}
                  </>
                ) : (
                  p.pages[page - 1] || 'No text on this page.'
                )}
              </div>
              <h3>Structured summary</h3>
              {keys.map((f) => {
                const hit = summary[f]
                return (
                  <div key={f} className="field">
                    <b>{fields[f]}</b>
                    <div>
                      {hit ? (
                        <>
                          {hit.text} <Citation hit={hit} />
                        </>
                      ) : (
                        <small>Not found</small>
                      )}
                    </div>
                  </div>
                )
              })}
            </>
          )}
        </>
      )}
      {modal === 'delete' && p && (
        <>
          <p>Permanently remove “{p.title}”, the original, index and related chats from this browser?</p>
          <button className="danger" onClick={() => remove(p)}>
            Delete paper
          </button>
        </>
      )}
      {modal === 'edit' &&
        p &&
        form(
          (data) => {
            Object.assign(p, Object.fromEntries(data))
            commit('Edited ' + p.id)
            open('')
          },
          <>
            <label>
              Title
              <input required name="title" defaultValue={p.title} />
            </label>
            <label>
              Authors
              <input required name="author" defaultValue={p.author} />
            </label>
            <label>
              Year
              <input name="year" defaultValue={p.year} maxLength={4} />
            </label>
            <label>
              Collection
              <select name="collection" defaultValue={p.collection}>
                {options}
              </select>
            </label>
          </>,
        )}
      {modal === 'select' && (
        <>
          <div className="stack">
            {ready.map((d) => (
              <label className="pick" key={d.id}>
                <input type="checkbox" checked={selected.includes(d.id)} onChange={() => toggle(d.id)} />
                {d.title}
              </label>
            ))}
          </div>
          <button className="primary" onClick={() => open('')}>
            Done ({subset.length})
          </button>
        </>
      )}
    </>
  )
}
