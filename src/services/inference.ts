let worker: Worker | undefined
let queue = Promise.resolve()
type Input = { texts: string[] } | { prompt: string }
type Result = { vectors: number[][] } | { answer: string }

function run(input: Input) {
  const instance = (worker ??= new Worker(new URL('../workers/model.worker.ts', import.meta.url), {
    type: 'module',
  }))
  return new Promise<Result>((resolve, reject) => {
    const stop = (reason: string) => {
      clearTimeout(timeout)
      instance.terminate()
      worker = undefined
      reject(Error(reason))
    }
    const timeout = setTimeout(() => stop('Model timed out'), 180000)
    instance.onerror = () => stop('Model worker failed')
    instance.onmessage = (e) => {
      clearTimeout(timeout)
      if (e.data.error) stop(e.data.error)
      else resolve(e.data)
    }
    instance.postMessage(input)
  })
}

// The shared model worker holds one encoder and one decoder. Serialize requests
// so uploads and chat cannot consume each other's responses.
function infer(input: Input) {
  const job = queue.then(() => run(input))
  queue = job.then(
    () => {},
    () => {},
  )
  return job
}
export async function embed(texts: string[]) {
  const output = await infer({ texts })
  if (!('vectors' in output) || output.vectors.length !== texts.length)
    throw Error('Incomplete embedding batch')
  return output.vectors
}
export async function generate(prompt: string) {
  const output = await infer({ prompt })
  if (!('answer' in output) || !output.answer.trim()) throw Error('No draft produced')
  return output.answer.trim()
}
