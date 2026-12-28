import { useWorkspace } from '../../app/context'

export function PipelineStatus() {
  const { cfg, admin, open } = useWorkspace()
  const encoder = cfg.mode === 'Keyword' ? 'Keyword' : cfg.semantic ? 'MiniLM' : 'Hash384'
  return (
    <div className="retrievalStatus">
      <span>
        {encoder} · {cfg.mode} · Top {cfg.k} · {cfg.generate ? 'FLAN-T5 enabled' : 'Excerpts'}
      </span>
      {admin && (
        <button className="link" onClick={() => open('settings')}>
          RAG settings
        </button>
      )}
    </div>
  )
}
