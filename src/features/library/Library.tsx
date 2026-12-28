import {
  BookOpen,
  Search,
  SlidersHorizontal,
  LayoutGrid,
  List,
  Upload,
  ArrowDownUp,
  ArrowRight,
} from 'lucide-react'

import { Spark } from '../../components/Brand'
import { Composer } from '../../features/chat/Composer'
import { PaperCard } from '../../features/library/PaperCard'
import { useWorkspace } from '../../app/context'
import Landscape from '../../components/Landscape'

export function Library() {
  const {
    edit,
    docs,
    group,
    open,
    selected,
    select,
    filter,
    q,
    setQ,
    sort,
    order,
    grid,
    setGrid,
    setTarget,
    go,
    submit,
  } = useWorkspace()
  const rows = docs
    .filter(
      (p) =>
        (!group || p.collection === group) &&
        (!filter || p.status === filter) &&
        [p.author, p.year, p.title, p.collection, p.filename, ...p.pages]
          .join(' ')
          .toLowerCase()
          .includes(q.toLowerCase()),
    )
    .sort((a, b) =>
      sort === 'Title'
        ? a.title.localeCompare(b.title)
        : sort === 'Year'
          ? Number(b.year) - Number(a.year)
          : b.created - a.created,
    )
  const selectable = rows.filter((p) => p.status === 'Ready')
  const all = selectable.length > 0 && selectable.every((p) => selected.includes(p.id))
  return (
    <>
      <div className="heading">
        <div>
          <h1>{group || 'Paper library'}</h1>
          <p>Organize, explore, and ask questions across your research papers.</p>
        </div>
        {edit && (
          <button
            className="primary"
            onClick={() => {
              setTarget(group)
              open('upload')
            }}
          >
            <Upload />
            Upload papers
          </button>
        )}
      </div>
      <section className="hero">
        <Landscape />
        <div className="ask">
          <h2>
            <Spark />
            Ask your papers
          </h2>
          <Composer key={group} home />
          <div className="suggest">
            {['Summarize key findings', 'Compare methods', 'Identify limitations'].map((s) => (
              <button key={s} onClick={() => submit(s, true, group)}>
                {s}
                <ArrowRight />
              </button>
            ))}
          </div>
        </div>
      </section>
      <div className="toolbar">
        <h2>
          {selected.length ? selected.length + ' selected' : group ? 'Papers' : 'All papers'}
          {!selected.length && <span className="count">{rows.length}</span>}
        </h2>
        {selected.length > 0 && (
          <>
            <button onClick={() => go(2)}>Compare</button>
            <button onClick={() => select([])}>Clear</button>
          </>
        )}
        <label className="search">
          <Search />
          <input
            type="search"
            aria-label="Search papers"
            id="search"
            placeholder="Search papers…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <kbd>Ctrl K</kbd>
        </label>
        <button className={filter || sort !== 'Newest' ? 'tint' : ''} onClick={() => open('filter')}>
          <SlidersHorizontal />
          Filters
        </button>
        <div className="segment">
          <button title="List view" className={!grid ? 'on' : ''} onClick={() => setGrid(false)}>
            <List />
          </button>
          <button title="Grid view" className={grid ? 'on' : ''} onClick={() => setGrid(true)}>
            <LayoutGrid />
          </button>
        </div>
      </div>
      <section className={grid ? 'grid' : 'table'}>
        {!grid && (
          <div className="row header">
            <input
              type="checkbox"
              aria-label="Select visible"
              checked={all}
              onChange={() =>
                select(
                  all
                    ? selected.filter((id) => !rows.some((p) => p.id === id))
                    : [...new Set([...selected, ...selectable.map((p) => p.id)])],
                )
              }
            />
            <button className="plain" onClick={() => order(sort === 'Title' ? 'Newest' : 'Title')}>
              Paper title <ArrowDownUp size={13} />
            </button>
            <span>Collection</span>
            <span>Pages</span>
            <span>Status</span>
          </div>
        )}
        {rows.map((p) => (
          <PaperCard key={p.id} p={p} />
        ))}
        {!rows.length && (
          <div className="empty">
            <BookOpen />
            <h3>{docs.length ? 'No matching papers' : 'Your library is empty'}</h3>
            {docs.length
              ? 'Try a different collection or filter.'
              : 'Upload a PDF to start your research.'}
          </div>
        )}
      </section>
      <div className="foot">
        Showing {rows.length} of {docs.length} papers{' '}
        <span>
          {docs.some((d) => d.sample) ? 'Includes illustrative sample notes' : 'Stored on this device'}
        </span>
      </div>
    </>
  )
}
