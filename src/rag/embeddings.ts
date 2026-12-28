import { chunk } from './chunking'
const stop = new Set(
  'for from what with the and which how are did does this was were that about used use using there their they these paper papers study show tell findings main key compare between across explain give can you me has have any into results summarize summarise please may will could would when where why being each all some many most much according per find out based related list describe provide'.split(
    ' ',
  ),
)
export function words(s: string) {
  return Array.from(
    new Set(
      (s.toLowerCase().match(/[\p{L}\d]+/gu) || [])
        .filter((w) => w.length > 2 && !stop.has(w))
        .map((w) => w.replace(/(ing|es|s)$/, '').slice(0, 9)),
    ),
  )
}
export function vec(s: string) {
  const v = Array(384).fill(0)
  for (const w of words(s)) {
    let n = 0
    for (const c of w) n = (n * 31 + c.charCodeAt(0)) >>> 0
    v[n % 384]++
  }
  const norm = Math.hypot(...v) || 1
  return v.map((x) => x / norm)
}
export function indexPages(pages: string[], size = 900, overlap = 120) {
  return chunk(pages, size, overlap).map((x) => ({ ...x, vector: vec(x.text) }))
}
