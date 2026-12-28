import type { Paper } from './types'
import type { Workspace } from '../storage/workspaces'
import { database } from '../storage/database'
import { HASH, lookup } from '../storage/vectorStore'
import { generate, embed } from '../services/inference'
import { semanticScope } from './indexing'
import { search } from './retrieval'
import { evidencePrompt, checkDraft } from './generation'

type Progress = (message: string) => void
export async function answerQuestion(
  space: Workspace,
  scope: string,
  question: string,
  query: string,
  report: Progress,
  warn: Progress,
) {
  const cfg = { ...space.config }
  const allowed = space.papers.filter(
    (p) => p.status === 'Ready' && (!scope || p.id === scope || p.collection === scope),
  )
  if (!allowed.length) throw Error('No ready papers in this scope.')
  const start = performance.now()
  const db = await database()
  let papers: Paper[] = []
  let embedding: number[] | undefined
  const trace: string[] = ['Scope ' + allowed.length + ' papers']
  if (cfg.semantic && cfg.mode !== 'Keyword') {
    try {
      const index = await semanticScope(db, space.id, allowed, embed, report)
      papers = index.papers
      trace.push('MiniLM · ' + index.indexed + ' new chunk embeddings')
      report('Embedding the question…')
      ;[embedding] = await embed([query])
      trace.push('Embed query')
    } catch {
      trace.push('MiniLM unavailable')
      warn('MiniLM unavailable. Using the local word index.')
    }
  }
  if (!embedding && cfg.mode !== 'Keyword') {
    const cached = await lookup(db, space.id, allowed, HASH)
    if (cached.some((p) => !p)) throw Error('Missing vector records. Rebuild the affected index.')
    papers = cached as Paper[]
    trace.push('Hash384 index')
  }
  if (cfg.mode === 'Keyword') papers = allowed
  report('Ranking passages…')
  const result = search(papers, query, cfg.k, cfg.mode, embedding, cfg.rerank)
  const hits = result.hits.filter(
    (item, i, list) =>
      list.findIndex((h) => h.doc === item.doc && h.page === item.page && h.text === item.text) === i,
  )
  trace.push(...result.trace, 'Verified ' + hits.length + ' citations')
  const tick = performance.now()
  let answer = ''
  if (cfg.generate && hits.length) {
    report('Generating a draft from evidence…')
    try {
      const draft = await generate(evidencePrompt(question, hits))
      answer = checkDraft(draft, hits)
      if (!answer) warn('Draft failed validation. Showing source excerpts.')
    } catch {
      warn('Generation unavailable. Showing verified excerpts.')
    }
  }
  if (
    allowed.some(
      (p) =>
        !space.papers.includes(p) ||
        p.status !== 'Ready' ||
        (scope && p.id !== scope && p.collection !== scope),
    )
  )
    throw Error('Sources changed. Ask again.')
  trace.push(answer ? 'FLAN-T5 draft' : hits.length ? 'Extractive answer' : 'Insufficient evidence')
  const model =
    (cfg.mode === 'Keyword' ? 'Keyword' : embedding ? 'MiniLM' : 'Hash384') +
    ' · ' +
    cfg.mode +
    ' · ' +
    (answer ? 'FLAN-T5' : 'Extractive')
  return { hits, answer, trace, model, ms: tick - start, gen: performance.now() - tick }
}
