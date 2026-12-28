import { openDB } from 'idb'
import type { Workspace } from './workspaces'
import type { Paper } from '../rag/types'
import { record, discard, HASH, MINILM, type Store } from './vectorStore'

function connect() {
  return openDB('paperwise', 2, {
    upgrade(db, version) {
      if (version < 1) {
        db.createObjectStore('spaces', { keyPath: 'id' })
        db.createObjectStore('pdf')
      }
      if (version < 2) db.createObjectStore('vectors', { keyPath: ['workspace', 'doc', 'encoder'] })
    },
    blocking(_current, _next, event) {
      ;(event.target as IDBDatabase).close()
    },
  })
}
let connection: ReturnType<typeof connect> | undefined
export function database() {
  return (connection ??= connect())
}

export function withoutVectors(w: Workspace): Workspace {
  return {
    ...w,
    papers: w.papers.map((p) => ({
      ...p,
      chunks: p.chunks.map(({ id, text, page }) => ({ id, text, page })),
    })),
  }
}
export async function replaceIndex(
  store: Store,
  workspace: string,
  paper: Paper,
  semantic?: number[][],
) {
  if (!paper.chunks.length) {
    await discard(store, workspace, paper.id)
    return
  }
  const basic = record(workspace, paper, HASH)
  const ai = semantic ? record(workspace, paper, MINILM, semantic) : undefined
  await discard(store, workspace, paper.id)
  await store.put(basic)
  if (ai) await store.put(ai)
}
