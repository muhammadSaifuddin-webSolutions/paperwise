import { useWorkspace } from '../../app/context'
import { form } from '../../components/forms'

export function SettingsDialog() {
  const { admin, cfg, modal, open, say, commit } = useWorkspace()
  return (
    <>
      {' '}
      {modal === 'settings' &&
        admin &&
        form(
          (data) => {
            const values = Object.fromEntries(data)
            if (+values.overlap >= +values.size) return say('Overlap must be smaller than chunk size.')
            for (const k of ['size', 'overlap', 'mb', 'max', 'k'] as const) cfg[k] = +values[k]
            for (const k of ['semantic', 'generate', 'rerank'] as const) cfg[k] = data.has(k)
            commit('Updated settings')
            open('')
          },
          <>
            <h3>Local retrieval</h3>
            <p>
              AI RAG uses MiniLM for document and question vectors, then FLAN-T5 to draft from retrieved
              passages.
            </p>
            <button
              type="button"
              onClick={(event) => {
                const inputs = event.currentTarget.form!.elements
                for (const name of ['semantic', 'generate']) {
                  const box = inputs.namedItem(name) as HTMLInputElement
                  box.checked = true
                }
                if (cfg.mode === 'Keyword') say('Switch to Hybrid in Evaluations to use vectors.')
              }}
            >
              Select both AI models
            </button>
            {(
              [
                ['k', 'Evidence limit', 1, 20],
                ['size', 'Chunk characters', 300, 2200],
                ['overlap', 'Overlap', 0, 500],
                ['max', 'Page limit', 1, 500],
                ['mb', 'PDF size (MB)', 1, 50],
              ] as const
            ).map(([key, label, min, max]) => (
              <label className="pick" key={key}>
                {label}
                <input type="number" required min={min} max={max} defaultValue={cfg[key]} name={key} />
              </label>
            ))}
            <small>Chunk changes apply to new uploads and rebuilt indexes.</small>
            {(
              [
                ['rerank', 'Rerank by query overlap'],
                ['semantic', 'Download MiniLM for semantic search'],
                ['generate', 'Download FLAN-T5 for AI answer drafts'],
              ] as const
            ).map(([key, label]) => (
              <label className="pick" key={key}>
                <input type="checkbox" name={key} defaultChecked={cfg[key]} />
                {label}
              </label>
            ))}
            <small>
              Optional models download from Hugging Face on first use. Inference runs in your browser.
              MiniLM vectors persist in this browser. If downloads fail, search uses the word index and
              shows excerpts.
            </small>
          </>,
        )}
    </>
  )
}
