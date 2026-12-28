import { encodeChunks } from '../../rag/indexing'
import { embed } from '../../services/inference'
import { useEffect } from 'react'

import { type Paper } from '../../rag/types'
import { original } from '../../storage/workspaces'
import { parse, validate } from '../../services/pdf'
import { uid } from '../../app/format'

import type { WorkspaceBase } from '../../app/useWorkspace'
export function useIngestion({
  identity,
  wid,
  w,
  role,
  edit,
  docs,
  cfg,
  show,
  setGroup,
  open,
  selected,
  select,
  setFilter,
  setQ,
  setMenu,
  busy,
  target,
  setDraft,
  render,
  queue,
  say,
  commit,
}: WorkspaceBase) {
  useEffect(() => {
    if (role) docs.filter((p) => ['Pending', 'Processing'].includes(p.status)).forEach((p) => enqueue(p))
  }, [wid, identity])
  function enqueue(p: Paper) {
    queue.current = queue.current
      .then(async () => {
        if (!w.papers.includes(p)) return
        p.status = 'Processing'
        const start = performance.now()
        p.attempt++
        await commit('Processing ' + p.id)
        try {
          const file = await original(p.id)
          if (!file) throw Error('Original missing')
          const updates = await parse(file, cfg)
          if (!w.papers.includes(p)) return
          Object.assign(p, updates, { error: undefined, ms: performance.now() - start })
          let semantic: number[][] | undefined
          if (cfg.semantic) {
            try {
              semantic = await encodeChunks(p, embed)
            } catch {
              say('MiniLM unavailable. Saved a local index. Semantic indexing will retry on search.')
            }
          }
          if (!w.papers.includes(p)) return
          p.status = 'Ready'
          await commit('Indexed ' + p.id, { paper: p, semantic })
        } catch (e) {
          if (!w.papers.includes(p)) return
          p.status = 'Failed'
          p.ms = performance.now() - start
          p.error = (e as Error).message
          await commit('Failed ' + p.id)
        }
      })
      .catch(() => say('Queue stopped for this file. Check storage.'))
  }
  async function ingest(files: File[]) {
    if (!edit) return
    for (const file of files) {
      try {
        const hash = await validate(file, cfg.mb)
        if (w.papers.some((p) => p.hash === hash)) throw Error('Already in your library')
        const p: Paper = {
          id: uid(),
          hash,
          filename: file.name,
          uploader: identity,
          created: Date.now(),
          title: file.name,
          year: '—',
          author: 'Unknown author',
          status: 'Pending',
          ms: 0,
          attempt: 0,
          size: file.size,
          parser: '—',
          index: '—',
          pages: [],
          chunks: [],
          collection: target,
        }
        w.papers.unshift(p)
        try {
          await commit('Queued ' + p.id, { id: p.id, file })
        } catch (err) {
          w.papers = w.papers.filter((doc) => doc !== p)
          throw err
        }
        enqueue(p)
      } catch (e) {
        say(file.name + ' · ' + (e as Error).message)
      }
    }
    setFilter('')
    setQ('')
    setGroup(target)
    show(0)
    open('')
  }
  async function remove(p: Paper) {
    if (!edit || busy) return say('Wait for the answer before removing a source.')
    const oldStatus = p.status,
      oldPapers = w.papers,
      oldThreads = w.threads
    p.status = 'Deleting'
    open('')
    render((n) => n + 1)
    w.papers = w.papers.filter((d) => d.id !== p.id)
    w.threads = w.threads.filter(
      (t) => t.scope !== p.id && !t.replies.some((r) => r.hits.some((h) => h.doc === p.id)),
    )
    select(selected.filter((id) => id !== p.id))
    setDraft('')
    try {
      await commit('Removed ' + p.id, { id: p.id })
    } catch {
      p.status = oldStatus
      w.papers = oldPapers
      w.threads = oldThreads
      render((n) => n + 1)
      return
    }
    say('Paper and associated chats removed')
  }
  function retry(p: Paper) {
    if (busy) return say('Wait for the current query to finish.')
    if (!edit || p.status === 'Processing' || p.status === 'Pending') return
    p.status = 'Pending'
    p.error = ''
    p.chunks = []
    p.attempt = 0
    commit('Requeued ' + p.id, { paper: p })
      .then(() => enqueue(p))
      .catch(() => {
        p.status = 'Failed'
        p.error = 'Could not reset index.'
        render((n) => n + 1)
      })
    setMenu('')
    open('')
  }
  return { enqueue, ingest, remove, retry }
}
