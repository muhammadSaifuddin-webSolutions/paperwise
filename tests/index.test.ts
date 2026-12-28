import 'fake-indexeddb/auto'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openDB } from 'idb'
import { create, initial, save } from '../src/storage/workspaces'
import { database } from '../src/storage/database'
import { HASH, MINILM, lookup, normalize, persistSemantic } from '../src/storage/vectorStore'
import { semanticScope } from '../src/rag/indexing'
import { samples } from '../src/data/samples'
import { search } from '../src/rag/retrieval'
import { checkDraft } from '../src/rag/generation'
import { cosine } from '../src/rag/retrieval'

const vector = (n: number) => Array.from({ length: 384 }, (_, i) => Number(i === n))

test('version 1 libraries migrate and keep their original papers', async () => {
  const legacy = await openDB('paperwise', 1, {
    upgrade(db) {
      db.createObjectStore('spaces', { keyPath: 'id' })
      db.createObjectStore('pdf')
    },
  })
  const space = create('Demo', 'Owner', true)
  await legacy.put('spaces', space)
  legacy.close()
  const [w] = await initial()
  const db = await database()
  assert.equal(w.id, space.id)
  assert.equal(w.papers[0].chunks[0].vector, undefined)
  assert.equal(await db.count('vectors'), space.papers.length)
  assert.equal((await lookup(db, w.id, w.papers, HASH))[0]?.chunks[0].vector?.length, 384)
  await initial()
  assert.equal(await db.count('vectors'), space.papers.length)
})

test('persist MiniLM once, reuse after reload, invalidate on rebuild, discard on delete', async () => {
  const db = await database()
  const w = create('Scoped', 'Owner')
  const paper = samples()[0]
  w.papers = [paper]
  await save(w, { paper })
  let count = 0
  const encode = async (s: string[]) => {
    count += s.length
    return s.map((_, i) => vector(i))
  }
  const build = () => semanticScope(db, w.id, w.papers, encode, () => {})
  assert.equal((await build()).indexed, paper.chunks.length)
  const restored = (await initial()).find((s) => s.id === w.id)!
  assert.equal((await semanticScope(db, w.id, restored.papers, encode, () => {})).indexed, 0)
  assert.equal(count, paper.chunks.length)
  assert.equal((await lookup(db, 'other', w.papers, MINILM))[0], undefined)
  assert.equal((await lookup(db, w.id, w.papers, MINILM))[0]?.chunks[0].vector?.[0], 1)
  const stale = { ...paper }
  paper.index = 'revision 2'
  await save(w, { paper })
  assert.equal((await lookup(db, w.id, w.papers, MINILM))[0], undefined)
  await assert.rejects(
    persistSemantic(
      db,
      w.id,
      stale,
      stale.chunks.map(() => vector(1)),
    ),
  )
  await build()
  w.papers = []
  await save(w, { id: paper.id })
  for (const model of [HASH, MINILM])
    assert.equal(await db.get('vectors', [w.id, paper.id, model]), undefined)
  await assert.rejects(
    persistSemantic(
      db,
      w.id,
      paper,
      paper.chunks.map(() => vector(1)),
    ),
  )
})

test('cosine scores and schema checks reject malformed input', () => {
  assert.equal(cosine(normalize(vector(5)), vector(5)), 1)
  assert.equal(cosine(normalize(vector(5)), vector(9)), 0)
  assert.throws(() => normalize([1, 2]))
  assert.throws(() => normalize(Array(384).fill(NaN)))
})
test('AI drafts with invented references and figures are discarded', () => {
  const hits = search(samples(), 'TriviaQA').hits
  assert.ok(hits.length)
  assert.equal(checkDraft('An invented claim [89]', hits), '')
  assert.equal(checkDraft('Accuracy was 9324 percent.', hits), '')
  assert.ok(checkDraft('TriviaQA [1]', hits))
})
test('a paraphrase can match through an embedding with no shared terms', () => {
  const base = samples()[0]
  const pages = ['Trout growth increased by seventeen percent.']
  const paper = { ...base, pages, chunks: [{ page: 1, text: pages[0], id: '1:0', vector: vector(1) }] }
  const query = 'fish development'
  assert.deepEqual(search([paper], query, 5, 'Keyword').hits, [])
  assert.equal(search([paper], query, 5, 'Vector', vector(1)).hits[0].text, pages[0])
  assert.equal(search([paper], query, 5, 'Vector', vector(0)).hits.length, 0)
})
