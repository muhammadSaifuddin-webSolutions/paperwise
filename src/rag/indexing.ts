import type { Paper } from './types'
import { lookup, MINILM, persistSemantic } from '../storage/vectorStore'
import type { IDBPDatabase } from 'idb'

export type Encode = (texts: string[]) => Promise<number[][]>

export async function encodeChunks(paper: Paper, encode: Encode) {
  const result: number[][] = []
  for (let i = 0; i < paper.chunks.length; i += 32) {
    const texts = paper.chunks.slice(i, i + 32).map((c) => c.text)
    result.push(...(await encode(texts)))
  }
  return result
}

// Older papers and papers imported in offline mode are upgraded once on demand.
export async function semanticScope(
  db: IDBPDatabase,
  workspace: string,
  docs: Paper[],
  encode: Encode,
  progress: (s: string) => void,
) {
  const existing = await lookup(db, workspace, docs, MINILM)
  let indexed = 0
  for (const [i, paper] of docs.entries()) {
    if (existing[i]) continue
    progress('Indexing with MiniLM · paper ' + (i + 1) + ' of ' + docs.length + '…')
    const values = await encodeChunks(paper, encode)
    await persistSemantic(db, workspace, paper, values)
    indexed += values.length
  }
  const papers = indexed ? await lookup(db, workspace, docs, MINILM) : existing
  if (papers.some((p) => !p)) throw Error('Incomplete vector index')
  return { papers: papers as Paper[], indexed }
}
