import type { IDBPObjectStore, IDBPDatabase } from 'idb'
import type { Paper } from '../rag/types'
import { vec } from '../rag/embeddings'

export const HASH = 'hash384-v1'
export const MINILM = 'Xenova/all-MiniLM-L6-v2:q8:mean:v1'
export type Encoder = typeof HASH | typeof MINILM
export type Store = IDBPObjectStore<unknown, string[], 'vectors', 'readwrite'>

type VectorRecord = {
  workspace: string
  doc: string
  encoder: Encoder
  revision: string
  chunks: { id: string; page: number; embedding: Float32Array }[]
}

export function revision(p: Paper) {
  return [p.hash, p.parser, p.index, p.chunks.length].join('|')
}

export function normalize(vector: number[]) {
  if (vector.length !== 384 || !vector.every(Number.isFinite))
    throw Error('Invalid 384-dimensional embedding')
  const norm = Math.hypot(...vector) || 1
  return Float32Array.from(vector, (v) => v / norm)
}

// One atomic row per (workspace, paper, encoder), containing the ordered vectors.
// IndexedDB supplies the scoped lookup. Cosine scoring is exact in the retrieval layer.
export function record(
  workspace: string,
  p: Paper,
  encoder: Encoder,
  values?: number[][],
): VectorRecord {
  if (!p.chunks.length || (values && values.length !== p.chunks.length))
    throw Error('Incomplete paper index')
  if (encoder === MINILM && !values) throw Error('Missing semantic embeddings')
  return {
    workspace,
    doc: p.id,
    encoder,
    revision: revision(p),
    chunks: p.chunks.map((c, i) => ({
      id: c.id,
      page: c.page,
      embedding: normalize(values?.[i] ?? (c.vector ? Array.from(c.vector) : vec(c.text))),
    })),
  }
}

export function discard(store: Store, workspace: string, doc: string) {
  return Promise.all([HASH, MINILM].map((version) => store.delete([workspace, doc, version])))
}
export async function lookup(db: IDBPDatabase, workspace: string, docs: Paper[], encoder: Encoder) {
  const tx = db.transaction('vectors', 'readonly')
  const rows: (VectorRecord | undefined)[] = await Promise.all(
    docs.map((p) => tx.store.get([workspace, p.id, encoder])),
  )
  await tx.done
  return docs.map((p, i) => {
    const row = rows[i]
    if (!row || row.revision !== revision(p) || row.chunks.length !== p.chunks.length) return undefined
    if (
      row.chunks.some(
        (c, j) => c.id !== p.chunks[j].id || c.page !== p.chunks[j].page || c.embedding.length !== 384,
      )
    )
      return undefined
    return { ...p, chunks: p.chunks.map((c, j) => ({ ...c, vector: row.chunks[j].embedding })) }
  })
}

export async function persistSemantic(
  db: IDBPDatabase,
  workspace: string,
  p: Paper,
  values: number[][],
) {
  const row = record(workspace, p, MINILM, values)
  const tx = db.transaction(['spaces', 'vectors'], 'readwrite')
  const live = await tx.objectStore('spaces').get(workspace)
  const paper: Paper | undefined = live?.papers.find((d: Paper) => d.id === p.id)
  if (!paper || paper.status !== 'Ready' || revision(paper) !== row.revision) {
    await tx.done
    throw Error('Paper changed while encoding')
  }
  await tx.objectStore('vectors').put(row)
  await tx.done
}
