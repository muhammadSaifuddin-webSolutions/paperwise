import { FileText } from 'lucide-react'
import { type Hit } from '../rag/types'
import { useWorkspace } from '../app/context'

export function Citation({ hit: h, position: i }: { hit: Hit; position?: number }) {
  const { docs, inspect } = useWorkspace()
  const p = docs.find((p) => p.id === h.doc)
  if (!p) return null
  return (
    <button className="link" onClick={() => inspect(p, h.page, h.text)}>
      <FileText size={14} />
      {i !== undefined ? '[' + (i + 1) + '] ' + p.title.slice(0, 40) + ' · ' : ''}p. {h.page}
    </button>
  )
}
