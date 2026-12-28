import { ArrowDown } from 'lucide-react'
import { useWorkspace } from '../app/context'

export function Flowchart() {
  const { cfg, ready } = useWorkspace()
  const semantic = cfg.semantic && cfg.mode !== 'Keyword'
  const steps = [
    ['Read PDF', 'PDF.js extracts text from each page in a background worker.'],
    [
      'Split into chunks',
      cfg.size +
        ' characters per chunk, with ' +
        cfg.overlap +
        ' characters of overlap. Chunks retain their page numbers.',
    ],
    [
      'Encode and store',
      (semantic ? 'MiniLM creates semantic embeddings. ' : 'Hash384 encodes word features. ') +
        ready.reduce((sum, d) => sum + d.chunks.length, 0) +
        ' ready passages in this workspace. Vectors are saved in IndexedDB.',
    ],
    [
      'Search',
      cfg.mode +
        ' retrieval within the selected scope. ' +
        (cfg.mode === 'Keyword'
          ? 'Match the words of the question.'
          : 'Encode the question and score stored vectors by cosine similarity.'),
    ],
    [
      'Check evidence',
      'Keep up to ' +
        cfg.k +
        ' relevant passages. Verify the paper, page, and exact excerpt. Abstain if nothing matches.',
    ],
    [
      'Answer',
      cfg.generate
        ? 'FLAN-T5 drafts an answer from the evidence. Check the attached quotes.'
        : 'Show verified quotes with clickable page references.',
    ],
  ]
  return (
    <section className="pipeline">
      <h3>How answers are built</h3>
      {steps.map(([title, body], i) => (
        <div key={title}>
          {i > 0 && <ArrowDown size={15} />}
          <div>
            <strong>{title}</strong>
            <small>{body}</small>
          </div>
        </div>
      ))}
      <p>
        For AI answers, open Settings, select both models and save. The Trace under each reply shows the
        actual path, including fallbacks.
      </p>
    </section>
  )
}
