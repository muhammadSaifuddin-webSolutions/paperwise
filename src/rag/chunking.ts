import type { Passage } from './types'
export function chunk(pages: string[], size = 900, overlap = 120) {
  if (!Number.isSafeInteger(size) || !Number.isSafeInteger(overlap) || size <= overlap || overlap < 0)
    throw Error('Invalid overlap')
  const chunks: Passage[] = []
  pages.forEach((page, i) => {
    for (let start = 0; start < page.length; start += size - overlap) {
      const text = page.slice(start, start + size).trim()
      if (text) chunks.push({ text, page: i + 1, id: i + 1 + ':' + start })
      if (start + size >= page.length) break
    }
  })
  return chunks
}
