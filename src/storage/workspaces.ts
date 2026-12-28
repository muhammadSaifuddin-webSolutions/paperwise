import { database, replaceIndex, withoutVectors } from './database'
import { discard } from './vectorStore'
import { groups, samples } from '../data/samples'
import type { Paper, Hit, Mode } from '../rag/types'

export type Reply = {
  id: string
  q: string
  scope: string
  hits: Hit[]
  answer: string
  trace: string[]
  rating?: string
  comment?: string
  ms: number
  gen: number
  model: string
}
export type Thread = { id: string; scope: string; owner: string; replies: Reply[] }
export type Run = {
  time: number
  mode: string
  k: number
  recall: number
  mrr: number
  valid: number
  abstain: number
  failed: string[]
  latency: number
}
export type Workspace = {
  id: string
  name: string
  members: { name: string; role: string }[]
  groups: string[]
  papers: Paper[]
  threads: Thread[]
  logs: { time: number; id: string; event: string; actor: string }[]
  runs: Run[]
  config: {
    mb: number
    max: number
    size: number
    overlap: number
    k: number
    mode: Mode
    rerank: boolean
    semantic: boolean
    generate: boolean
  }
}
export function create(name: string, owner: string, demo = false): Workspace {
  return {
    id: crypto.randomUUID(),
    name,
    members: [{ name: owner, role: 'Admin' }],
    groups: demo ? [...groups] : [],
    papers: demo ? samples() : [],
    threads: [],
    logs: [],
    runs: [],
    config: {
      mb: 25,
      max: 500,
      size: 900,
      overlap: 120,
      k: 5,
      mode: 'Hybrid',
      rerank: true,
      semantic: false,
      generate: false,
    },
  }
}

export type Change = { id: string; file?: File } | { paper: Paper; semantic?: number[][] }
export async function initial() {
  const db = await database()
  const tx = db.transaction(['spaces', 'vectors'], 'readwrite')
  const store = tx.objectStore('spaces')
  const list: Workspace[] = await store.getAll()
  if (!list.length) list.push(create('Personal workspace', 'Alex Morgan', true))
  for (const space of list) {
    if (space.papers.some((p) => p.chunks.some((c) => c.vector))) {
      for (const p of space.papers) {
        if (p.status === 'Ready' && p.chunks.length)
          await replaceIndex(tx.objectStore('vectors'), space.id, p)
      }
      await store.put(withoutVectors(space))
    }
  }
  await tx.done
  return list.map(withoutVectors)
}
export async function save(w: Workspace, write?: Change) {
  const db = await database()
  const tx = db.transaction(['spaces', 'pdf', 'vectors'], 'readwrite')
  try {
    const vectorStore = tx.objectStore('vectors')
    if (write && 'paper' in write) {
      await replaceIndex(vectorStore, w.id, write.paper, write.semantic)
    } else if (write) {
      await discard(vectorStore, w.id, write.id)
      if (write.file) await tx.objectStore('pdf').put(write.file, write.id)
      else await tx.objectStore('pdf').delete(write.id)
    }
    await tx.objectStore('spaces').put(withoutVectors(w))
    await tx.done
  } catch (error) {
    try {
      tx.abort()
    } catch {
      /* IndexedDB may already have aborted. */
    }
    await tx.done.catch(() => {})
    throw error
  }
}
export async function original(id: string): Promise<File> {
  return (await database()).get('pdf', id)
}
