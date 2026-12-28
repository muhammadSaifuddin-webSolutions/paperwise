import type { Paper, Mode } from './types'
import { type Field, cues, keys, schema } from './extraction'
import { vec, words } from './embeddings'
// Both encoders produce normalized vectors. A dot product gives cosine similarity.
export function cosine(passage: Paper['chunks'][number]['vector'], query: number[]) {
  if (!passage) return 0
  if (passage.length !== query.length) throw Error('Embedding space mismatch')
  let score = 0
  for (let i = 0; i < query.length; i++) score += passage[i] * query[i]
  return score
}
export function search(
  docs: Paper[],
  q: string,
  k = 5,
  mode: Mode = 'Hybrid',
  embedding?: number[],
  rerank = true,
) {
  const compare = /compar|contrast|differ|versus| vs |review/i.test(q)
  const field: Field | undefined = /method|approach|technique/i.test(q)
    ? 'method'
    : /limitation|weakness|drawback/i.test(q)
      ? 'limits'
      : /dataset|corpus/i.test(q)
        ? 'data'
        : keys.find((f) => cues[f].test(q)) ||
          (/finding|result|summar|conclu|review|compare/i.test(q) ? 'results' : undefined)
  let terms = words(q).filter(
    (t) =>
      ![
        'identify',
        'limitatio',
        'limitat',
        'method',
        'methodolo',
        'approach',
        'approache',
        'dataset',
        'weakness',
        'technique',
        'metric',
        'baseline',
        'future',
        'work',
        'data',
        'result',
        'performan',
        'review',
        'conclusio',
      ].includes(t),
  )
  const all = docs.filter((p) => p.status === 'Ready')
  const named = all.filter((p) =>
    terms.some(
      (t) =>
        words(p.title).includes(t) &&
        ![
          'model',
          'learn',
          'language',
          'network',
          'deep',
          'retrieval',
          'generation',
          'attention',
          'transform',
        ].includes(t),
    ),
  )
  const scope = named.length && !compare ? named : all
  if (named.length) terms = terms.filter((t) => !named.some((p) => words(p.title).includes(t)))
  const vector = embedding || vec(q)
  const trace = [compare ? 'Compare' : field ? 'Extract' : 'Question', 'Plan', mode]
  let attempt = 0
  function retrieve(tokens: string[]) {
    const candidates = scope.flatMap((p) =>
      p.chunks.map((c) => {
        const text = words(c.text)
        const count = tokens.filter((t) => text.includes(t)).length
        const cue = field && cues[field].test(c.text) ? 1 : 0
        const similarity = mode === 'Keyword' ? 0 : cosine(c.vector, vector)
        const lexicalMatch = count >= Math.ceil(tokens.length * 0.65)
        const relevant =
          mode === 'Vector' && embedding
            ? similarity > 0.38
            : lexicalMatch || Boolean(embedding && similarity > 0.46)
        const good = tokens.length ? relevant : field ? cue : named.length || compare
        return { hit: { ...c, doc: p.id }, lex: count + cue * 0.6, similarity, good }
      }),
    )
    const top = (key: 'lex' | 'similarity') =>
      candidates
        .filter((c) => c.good)
        .sort((a, b) => b[key] - a[key])
        .slice(0, 60)
    const ranks = new Map<(typeof candidates)[number], number>()
    for (const list of mode === 'Hybrid'
      ? [top('lex'), top('similarity')]
      : [top(mode === 'Keyword' ? 'lex' : 'similarity')]) {
      list.forEach((row, i) => ranks.set(row, (ranks.get(row) || 0) + 1 / (60 + i + 1)))
    }
    const ranked = [...ranks.keys()].sort((a, b) => ranks.get(b)! - ranks.get(a)!)
    if (rerank) {
      const score = (x: (typeof ranked)[number]) =>
        mode === 'Vector' ? x.similarity : mode === 'Keyword' ? x.lex : x.lex + Math.max(0, x.similarity)
      ranked.sort((a, b) => score(b) - score(a))
    }
    if (compare) {
      const first = new Set(new Map([...ranked].reverse().map((row) => [row.hit.doc, row])).values())
      ranked.sort((a, b) => Number(first.has(b)) - Number(first.has(a)))
    }
    trace.push('Retrieve ' + candidates.length + ' chunks', ...(rerank ? ['Rerank'] : []), 'Grade')
    return ranked.slice(0, k).map((x) => {
      const sentences = x.hit.text.split(/(?<=[.!?])\s+|\n+/)
      const score = (s: string) =>
        tokens.filter((t) => words(s).includes(t)).length + (field && cues[field].test(s) ? 1.5 : 0)
      const text =
        embedding && x.similarity > 0.46 && !x.lex
          ? x.hit.text
          : sentences.filter((s) => s.trim()).sort((a, b) => score(b) - score(a))[0]
      return schema.parse({ doc: x.hit.doc, page: x.hit.page, id: x.hit.id, text })
    })
  }
  let hits = retrieve(terms)
  if (!hits.length) {
    trace.push('Rewrite')
    attempt++
    const alt: Record<string, string> = {
      corpu: 'dataset',
      shortcom: 'limit',
      weakness: 'limit',
      score: 'accuracy',
      technique: 'method',
      outcome: 'result',
      approach: 'method',
    }
    hits = retrieve(terms.map((t) => alt[t] || t))
  }
  const valid = hits.filter((h) =>
    scope.some(
      (p) =>
        p.id === h.doc &&
        p.pages[h.page - 1]?.includes(h.text) &&
        p.chunks.some((c) => c.id === h.id && c.page === h.page && c.text.includes(h.text)),
    ),
  )
  trace.push(valid.length ? 'Select excerpts' : 'Abstain', 'Validate', 'Record')
  return { hits: valid, trace, attempt }
}
