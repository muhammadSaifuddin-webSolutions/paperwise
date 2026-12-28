import { getDocument, version } from 'pdfjs-dist'
import { indexPages } from '../rag/embeddings'

self.onmessage = async ({ data: { file, limit, size, overlap } }) => {
  try {
    // PDF.js falls back to its in-process worker inside this dedicated worker.
    await import('pdfjs-dist/build/pdf.worker.min.mjs')
    const pdf = await getDocument({
      data: await file.arrayBuffer(),
      isEvalSupported: false,
      useSystemFonts: true,
    }).promise
    if (pdf.numPages > limit) throw Error('Page limit exceeded (' + limit + ')')
    const info = (await pdf.getMetadata()).info as Record<string, string>
    const pages: string[] = []
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n)
      const { items } = await page.getTextContent()
      pages.push(
        items
          .map((t) => ('str' in t ? t.str + (t.hasEOL ? '\n' : ' ') : ''))
          .join('')
          .replace(/[ \t]+/g, ' ')
          .trim(),
      )
      page.cleanup()
    }
    if (pages.join('').replace(/\s/g, '').length < 20)
      throw Error('Too little text. Run OCR on scanned pages first.')
    const chunks = indexPages(pages, size, overlap)
    if (!chunks.length) throw Error('Empty index')
    self.postMessage({
      pages,
      chunks,
      title: info.Title || pages[0].split('\n')[0]?.slice(0, 180),
      author: info.Author || 'Unknown author',
      year:
        info.CreationDate?.match(/(19|20)\d{2}/)?.[0] || pages[0].match(/\b(19|20)\d{2}\b/)?.[0] || '—',
      parser: 'PDF.js ' + version,
      index: 'hash384-v1 · ' + size + '/' + overlap,
    })
    await pdf.destroy()
  } catch (e) {
    const msg = String(e)
    self.postMessage({
      error: /Page limit|Too little/.test(msg)
        ? msg.slice(7)
        : /password/i.test(msg)
          ? 'Password required. Upload an unlocked PDF.'
          : 'Could not parse this PDF. Check the file and retry.',
    })
  }
}
