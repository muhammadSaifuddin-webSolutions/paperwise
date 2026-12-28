import type { Paper } from '../rag/types'
import type { Workspace } from '../storage/workspaces'
export function parse(file: File, config: Workspace['config']) {
  const worker = new Worker(new URL('../workers/pdf.worker.ts', import.meta.url), { type: 'module' })
  return new Promise<Partial<Paper>>((resolve, reject) => {
    const timer = setTimeout(() => reject(Error('Processing timeout')), 120000)
    worker.onerror = () => reject(Error('PDF worker failed'))
    worker.onmessage = (e) => {
      if (!e.data.error && !Array.isArray(e.data.pages)) return
      clearTimeout(timer)
      if (e.data.error) reject(Error(e.data.error))
      else resolve(e.data)
    }
    worker.postMessage({ file, limit: config.max, size: config.size, overlap: config.overlap })
  }).finally(() => worker.terminate())
}
export async function validate(file: File, mb: number) {
  if (
    !/\.pdf$/i.test(file.name) ||
    (file.type && file.type !== 'application/pdf') ||
    (await file.slice(0, 5).text()) !== '%PDF-'
  )
    throw Error('Select a valid PDF file.')
  if (file.size > mb * 1048576) throw Error('File exceeds ' + mb + ' MB.')
  const bytes = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  return Array.from(new Uint8Array(bytes), (x) => x.toString(16).padStart(2, '0')).join('')
}
