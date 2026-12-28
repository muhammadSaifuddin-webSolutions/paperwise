import { useState } from 'react'
import { ArrowUp } from 'lucide-react'
import { useWorkspace } from '../../app/context'

export function Composer({ home = false }: { home?: boolean }) {
  const [prompt, ask] = useState('')
  const { group, scope, busy, submit } = useWorkspace()
  return (
    <form
      className="composer"
      onSubmit={(e) => {
        e.preventDefault()
        void submit(prompt, home, home ? group : scope).then((sent) => {
          if (sent) ask('')
        })
      }}
    >
      <input
        disabled={!!busy}
        maxLength={600}
        aria-label="Ask your papers"
        value={prompt}
        onChange={(e) => ask(e.target.value)}
        placeholder={home ? 'Ask a question across your papers…' : 'Ask a research question…'}
      />
      <button aria-label="Ask Copilot" disabled={!!busy}>
        <ArrowUp size={20} />
      </button>
    </form>
  )
}
