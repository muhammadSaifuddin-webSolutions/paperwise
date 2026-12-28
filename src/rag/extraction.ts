import type { Hit, Paper } from './types'
import { z } from 'zod'

export const fields = {
  problem: 'Problem',
  question: 'Research question',
  method: 'Methodology',
  data: 'Datasets',
  baseline: 'Baselines',
  metrics: 'Evaluation metrics',
  results: 'Key results',
  limits: 'Limitations',
  future: 'Future work',
}
export type Field = keyof typeof fields
export const keys = Object.keys(fields) as Field[]
export const cues: Record<Field, RegExp> = {
  problem: /problem|challenge|difficult|we address|suffer|bottleneck/i,
  question: /research question|we (ask|investigate|explore|study|examine)|whether|\?$/i,
  method: /method|propose|introduce|we (use|train|develop)|architecture|our approach|model consists/i,
  data: /data\s?set|corpus|corpora|trained on|samples|participants|benchmark|imagenet|cifar/i,
  baseline: /baseline|compared (with|to)|prior work|control group|outperform/i,
  metrics: /metric|accuracy|precision|recall|f1|bleu|perplexity|error rate|auc|measured/i,
  results:
    /results?|improv|achiev|we (find|found|show|demonstrate)|significant|outperform|increase|decrease|reduc/i,
  limits: /limitation|limited|drawback|however|fail|weakness|cannot|does not/i,
  future: /future|further work|we plan|remains open/i,
}
export const schema = z.object({
  doc: z.string(),
  page: z.number().int().positive(),
  text: z.string().min(1),
  id: z.string(),
})
export function extract(p: Paper) {
  const rows = p.pages
    .flatMap((page, i) =>
      page
        .split(/(?<=[.?!])\s+|\n+/)
        .map((text, j) => ({ text: text.trim(), page: i + 1, id: p.id + '-' + i + '-' + j, doc: p.id })),
    )
    .filter((x) => x.text.length > 14)
  const result: Partial<Record<Field, Hit>> = {}
  for (const key of keys) {
    const row = rows.find((x) => cues[key].test(x.text))
    if (row) result[key] = schema.parse(row)
  }
  return result
}

export function disagreement(hits: Hit[]) {
  const negative =
    /no (significant |measurable )?(increase|improvement|gain|effect)|did not improve|decreas|worsen|declin/i
  const positive = /improv|increas|gain|outperform/i
  return hits.some(
    (h) =>
      negative.test(h.text) &&
      hits.some((y) => y.doc !== h.doc && !negative.test(y.text) && positive.test(y.text)),
  )
}
