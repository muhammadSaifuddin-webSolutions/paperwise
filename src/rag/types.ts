export type Passage = { page: number; text: string; id: string; vector?: number[] | Float32Array }
export type Paper = {
  id: string
  title: string
  author: string
  year: string
  collection: string
  pages: string[]
  status: 'Ready' | 'Failed' | 'Processing' | 'Pending' | 'Deleting'
  chunks: Passage[]
  hash: string
  file?: File
  created: number
  ms: number
  attempt: number
  error?: string
  parser: string
  index: string
  filename?: string
  uploader?: string
  sample?: boolean
  size?: number
}
export type Hit = Omit<Passage, 'vector'> & { doc: string }
export type Mode = 'Hybrid' | 'Vector' | 'Keyword'
