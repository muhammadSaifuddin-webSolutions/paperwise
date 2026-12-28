# Paperwise ka RAG flow

## 1. PDF ko aik baar index karna

```mermaid
flowchart TD
  A[PDF upload] --> B[File checks and SHA-256]
  B --> C[PDF.js worker extracts page text]
  C --> D[Chunks by page with overlap]
  D --> E[Hash384 offline index]
  D --> F{Semantic mode enabled?}
  F -->|Yes| G[MiniLM 384-dimensional embeddings]
  G --> H[(IndexedDB vectors)]
  E --> H
  D --> I[(IndexedDB spaces: pages and chunks)]
  B --> J[(IndexedDB pdf: original)]
  I --> K[Ready after successful transaction]
  H --> K
```

PDF se har page ka text nikalta hai. Default size 900 characters aur overlap 120 characters hai. Misal ke taur par agar page mein 1,500 characters hain, to pehla chunk 0–899 aur doosra 780–1499 hoga. Har chunk ka page aur start offset saath rehta hai. Chunk ko encoder 384 numbers ki list mein badalta hai. Aik hi size ke bawajood Hash384 aur MiniLM ke vectors alag stores ke records mein rehte hain. In dono ke darmiyan similarity calculate karna ghalat hoga.

## 2. Sawal ka jawab

```mermaid
flowchart TD
  Q[Question] --> S[Limit scope to ready papers]
  S --> L[Keyword lookup]
  S --> V[Embed query using index encoder]
  DB[(IndexedDB vectors)] --> R[Exact cosine ranking]
  V --> R
  L --> M[Hybrid rank fusion]
  R --> M
  M --> T[Optional reranking and Top K]
  T --> C{Page and excerpt verified?}
  C -->|No usable hits| A[Abstain]
  C -->|Yes| D{Generation enabled?}
  D -->|Yes| G[FLAN-T5 reads question and excerpts]
  G --> B[Check reference numbers and figures]
  B --> O[Draft with linked evidence]
  D -->|No or model unavailable| E[Verified excerpts with page links]
  B -->|Draft rejected| E
```

Agar semantic search upload ke baad on ki ho to pehli query missing document vectors banati hai. Agli query mein stored vectors reuse hotay hain. MiniLM band ho to built-in Hash384 index kaam karta hai. Keyword mode mein question embedding skip hoti hai. Vector mode mein sirf similarity list se ranking shuru hoti hai. Hybrid dono lists ko reciprocal rank fusion se jorta hai. Retrieval dobara try karne ke liye sirf aik lexical rewrite hai. Agar evidence kam ho to app jawab rok deta hai.

## 3. Khud dekhne ka tareeqa

1. Settings mein **Select both AI models** dabayen aur **Save** karein. Evaluations mein Hybrid select rakhein. Pehli martaba internet aur model download chahiye.
2. Aik text PDF upload karein. Library mein us ka title khol kar **File & index details → Inspect chunks** dekhein. MiniLM ka naam, dimensions aur chunk count check karein.
3. **Ask Copilot** mein aik specific sawal karein. Citation se highlighted text dekhein. **Trace** mein actual model aur naye embeddings ka count milta hai.
4. Reload ke baad usi paper se doosra sawal karein. Agar index valid hai to naye document embeddings ka count zero hoga. Query ka apna vector phir bhi banta hai.
5. Chrome DevTools → Application → IndexedDB → paperwise → vectors. Har key mein workspace, paper aur encoder version hota hai. Har record mein chunk IDs, pages aur Float32Array values hain.

## 4. Code map

| Folder                 | Zimmedari                                                                    |
| ---------------------- | ---------------------------------------------------------------------------- |
| src/main.tsx           | React ko start karna aur saved workspaces load karna                         |
| src/app                | Workspace state, permissions aur navigation                                  |
| src/components         | Reusable citation, forms, header, sidebar aur flowchart                      |
| src/features/library   | Upload queue, metadata, retry aur index inspector                            |
| src/features/chat      | Composer, replies, feedback, model status aur chat history                   |
| src/features/review    | Paper comparison, evidence matrix aur review draft                           |
| src/features/admin     | Evaluation fixtures, runs aur operational metrics                            |
| src/features/workspace | Profiles aur model settings                                                  |
| src/workers            | PDF parser, MiniLM aur FLAN-T5 inference                                     |
| src/rag                | Chunking, embeddings, indexing, retrieval, extraction, prompt aur validation |
| src/storage            | IndexedDB upgrade, workspace persistence aur vector records                  |
| src/services           | PDF validation aur queued worker requests                                    |
| tests                  | Retrieval, citation, migration, caching, isolation aur deletion checks       |

## 5. Technical limits

IndexedDB records are keyed by workspace, paper and encoder revision. Search scans scoped vectors in memory. This is exact local search with linear cost, without an ANN service. Clearing site data removes the library and index. Profiles simulate roles. A shared production service would need server-side authentication and authorization. The retrieval workflow runs as bounded TypeScript functions. Comparison and the literature outline use cue-based extraction independently of the question-answer pipeline. Generated answers can be wrong. Reference checks verify page text and reject invalid reference numbers and unsupported numeric strings. Human review is required for meaning and interpretation.

## 6. Browser test

Chrome mein do safhon ka test PDF upload kiya. Dono safhon ke liye MiniLM aur Hash384 ka index save hua. Reload ke baad query mein MiniLM ne sirf sawal encode kiya. FLAN-T5 ka output 17 tha. Safha 2 ke excerpt mein 17 percent tha. Ye is test PDF ki banayi hui value hai. Test mein original quantized weights local fixture files se load hue. Deployment par pehli dafa models Hugging Face se download hotay hain.

![Index and chunk count](index-details.png)

![Question, AI draft, cited page and cache trace](rag-cache.png)
