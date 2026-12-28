import wasmUrl from '../../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.jsep.wasm?url'
import { pipeline, env } from '@huggingface/transformers'
env.allowLocalModels = false
env.backends.onnx.wasm!.wasmPaths = { wasm: new URL(wasmUrl, self.location.href).href }
env.backends.onnx.wasm!.numThreads = 1
type Features = import('@huggingface/transformers').FeatureExtractionPipeline
type Writer = import('@huggingface/transformers').Text2TextGenerationPipeline
type TaskModels = { 'feature-extraction': Features; 'text2text-generation': Writer }
// Limit the generic pipeline overload to the two browser models used here.
const loadModel = pipeline as unknown as <T extends keyof TaskModels>(
  task: T,
  id: string,
  opts: { dtype: 'q8' },
) => Promise<TaskModels[T]>
let encoder: Features | undefined, writer: Writer | undefined
self.onmessage = async ({ data: { texts, prompt } }) => {
  try {
    if (texts) {
      encoder ??= await loadModel('feature-extraction', 'Xenova/all-MiniLM-L6-v2', { dtype: 'q8' })
      const vectors: number[][] = []
      for (let i = 0; i < texts.length; i += 8) {
        const batch = await encoder(texts.slice(i, i + 8), { pooling: 'mean', normalize: true })
        vectors.push(...batch.tolist())
      }
      self.postMessage({ vectors })
    } else {
      writer ??= await loadModel('text2text-generation', 'Xenova/flan-t5-small', { dtype: 'q8' })
      const out = await writer(prompt, { max_new_tokens: 90, do_sample: false })
      self.postMessage({ answer: (out[0] as { generated_text: string }).generated_text })
    }
  } catch (error) {
    console.warn(String(error).slice(0, 160))
    self.postMessage({ error: 'Model unavailable. Check your connection and browser memory.' })
  }
}
