import { search } from '../../rag/retrieval'
import { samples, fixtures } from '../../data/samples'
import { type Workspace } from '../../storage/workspaces'

export function runEvaluation(cfg: Workspace['config']) {
  const dataset = samples()
  let recall = 0,
    mrr = 0,
    abstain = 0,
    queries = 0,
    total = 0,
    refs = 0,
    unanswered = 0
  const failed: string[] = [],
    latency: number[] = []
  for (const [question, doc, page, second, n] of fixtures) {
    const start = performance.now()
    const allowed = doc === -2 ? [] : dataset
    const { hits } = search(
      allowed,
      doc === -2 ? 'Transformer' : question,
      cfg.k,
      cfg.mode,
      undefined,
      cfg.rerank,
    )
    latency.push(performance.now() - start)
    if (doc < 0) {
      unanswered++
      if (!hits.length) abstain++
      else failed.push(question)
      continue
    }
    queries++
    const expected = [[doc, page], ...(second !== undefined ? [[second, n]] : [])]
    const ranks = expected.map(
      ([id, pg]) => hits.findIndex((h) => h.doc === 'demo' + id && h.page === pg) + 1,
    )
    recall += ranks.filter(Boolean).length / ranks.length
    if (ranks.includes(0)) failed.push(question)
    const first = Math.min(...ranks.filter(Boolean))
    mrr += 1 / first
    total += hits.length
    refs += hits.filter((h) =>
      dataset.some((p) => p.id === h.doc && p.pages[h.page - 1]?.includes(h.text)),
    ).length
  }
  latency.sort((a, b) => a - b)
  return {
    time: Date.now(),
    mode: cfg.mode + (cfg.rerank ? ' + rerank' : ''),
    k: cfg.k,
    recall: recall / queries,
    mrr: mrr / queries,
    valid: total ? refs / total : 0,
    abstain: abstain / unanswered,
    failed,
    latency: latency[Math.floor(0.95 * latency.length)],
  }
}
