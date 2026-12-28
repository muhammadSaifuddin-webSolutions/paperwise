import {
  LibraryBig,
  Columns2,
  NotebookPen,
  ChartNoAxesCombined,
  Activity,
  MessageSquareText,
} from 'lucide-react'

export const uid = () => crypto.randomUUID()
export const pages = [
  'Library',
  'Ask Copilot',
  'Compare papers',
  'Literature review',
  'Evaluations',
  'Operations',
]
export const icons = [
  LibraryBig,
  MessageSquareText,
  Columns2,
  NotebookPen,
  ChartNoAxesCombined,
  Activity,
]
export const timing = (x: number) => Math.round(x) + ' ms'
export const date = (n: number) =>
  new Date(n).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
export const readable = (n: number) => (n / 1048576).toFixed(2) + ' MB'
export function download(data: string | Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    typeof data === 'string' ? new Blob([data], { type: 'text/plain' }) : data,
  )
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}
