# Paperwise — Research Paper Intelligence Copilot

PDF library, search, comparison aur literature review aik hi Vercel frontend mein chaltay hain. Separate backend ki zaroorat nahi.

**[RAG flowchart, code map aur Roman Urdu guide](docs/architecture.md)**

For semantic RAG, choose Settings → Select both AI models → Save. Keep Hybrid enabled. See File & index details → Inspect chunks and review the Trace under an answer. New workspaces initially use a small offline index and extractive quotes so the first visit does not automatically download AI weights.

## Run locally

Use Node 22.12+ and npm. From the folder that contains package.json run

```sh
npm ci --ignore-scripts
npm run dev
```

Open the localhost URL printed by Vite. For the production version run `npm run build` followed by `npm run preview`. Open the HTTP URL, since opening index.html directly from disk blocks workers and modules. Run `npm test` to check retrieval and citation invariants. The lockfile includes native dependencies of the model toolkit. The browser build uses WebAssembly and skips native postinstall scripts.

## Vercel

1. Extract the source ZIP and push the files to a GitHub repository. Keep package.json, package-lock.json and vercel.json at the project root.
2. In Vercel, choose Add New → Project, select that repository, use the Vite preset, and choose Node 22.x. If imported inside a larger repository, set Root Directory to the folder with package.json.
3. The supplied configuration installs with `npm ci --ignore-scripts --no-fund`, runs `npm run build` and publishes `dist`. Leave environment variables empty. Choose Deploy.
4. Alternatively, run `npx vercel` from the extracted source directory for a preview. Use `npx vercel --prod` when ready. The separate static ZIP contains the compiled site. Extract it before serving, and put index.html at the web root.
5. Verify the production URL by uploading a two-page text PDF, checking a citation and reloading the page. Preview URLs, localhost and your final domain each have their own browser storage. A deployment rollback restores web assets only.

## Try it

- The first workspace opens with eight **illustrative sample entries** based on research titles. The short notes and simulated page references support demos. They are not the original papers. Start with a new workspace from the workspace switcher to use only your files.
- Create a collection using +, choose Upload papers, then select a text PDF. Defaults are 25 MB and 500 pages. Inspect the title to see metadata, page text, structured fields and the index version. Retry or delete a failed item from its actions. Image-only scans need OCR before upload.
- Ask in the language and vocabulary of the paper. Use Ask Copilot to restrict scope to one paper or collection. Follow a citation to the highlighted source. History keeps scope, timing, user ratings and citation flags.
- Select two papers and choose Compare. Literature review includes an evidence matrix, themes by collection, a draft with page references, and Markdown export. Unknown fields are left empty. Extraction uses English cues. Conflict detection is a heuristic and can overflag unrelated measurements.
- Evaluations lets an admin change retrieval modes, compare runs and inspect failures. Operations shows queued files, failures, ingestion timing, feedback and the last 300 events. Settings configures chunking, limits and optional models.
- The workspace menu offers local accounts and Admin, Editor and Reader views. Use them for UI demonstrations only. Anyone with this browser profile can select any role.

## What runs where

| Area              | Implementation in this edition                                                                                                                                                                                                                                                                                                                                                                                                          |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UI                | React, Vite, TypeScript, bundled fonts and icons. Static HTTPS hosting.                                                                                                                                                                                                                                                                                                                                                                 |
| Import            | File signature, MIME, extension and size checks. SHA-256 duplicate detection per workspace. Serial Web Worker jobs with a two-minute timeout, visible retry and resume after a reload. PDF.js page extraction.                                                                                                                                                                                                                          |
| State             | IndexedDB stores workspace records, versioned indexes and originals under random IDs. Browser data stays tied to that browser profile and site origin.                                                                                                                                                                                                                                                                                  |
| Retrieval         | Page chunks with overlap. Normalized 384-dimensional hashed word features, keyword matching and reciprocal rank fusion with constant 60. Bounded overlap reranking and evidence thresholds. One rewrite, followed by citations or abstention.                                                                                                                                                                                           |
| Generation        | Default replies are selected verbatim excerpts. References are checked against the scoped page and chunk. Question planning, grading and tracing use TypeScript functions. Extracted fields use Zod and page links.                                                                                                                                                                                                                     |
| Optional models   | Enable MiniLM and FLAN-T5 small in Settings. First use needs internet for model downloads from Hugging Face and uses the bundled ONNX runtime. Browser inference invokes no tools. No model keys. MiniLM document vectors are encoded in batches and persisted per workspace and document. Unchanged papers reuse stored vectors. Failed model loads fall back to built-in search. Generated text is a draft and may misstate evidence. |
| Storage lifecycle | Deleting a paper removes its local original, metadata, passages and related chats. History can be deleted separately. Keep original PDFs outside the app and export drafts before changing selections or leaving review. Clear site data to reset the entire demo. Use one active tab per site to avoid conflicting edits.                                                                                                              |
| Operations        | Timings, queue and usage are browser measurements. Retrieval time includes planning, local model loading where enabled and MiniLM indexing of uncached papers. No centralized monitoring or server logs.                                                                                                                                                                                                                                |

## Evaluation and limitations

In the UI choose Evaluations → Run evaluation. Version 1 uses 22 fixed checks in src/data/samples.ts. There are 19 retrieval queries including one comparison, two unknowns and an empty-scope test. Recall@K averages the fraction of expected paper/page pairs present. MRR uses the first correct rank. Citation validity checks quote existence, and abstention measures empty responses for the three negative cases. The empty-scope test exercises retrieval only. It is not an authentication test. The comparison and conflict checks use illustrative material. Sample source validity does not measure factual correctness or human-rated faithfulness.

Run the sample evaluation to inspect recall, MRR, citation validity and abstention on this build. The fixed fixtures use the hash baseline. Browser tests and unit tests also check persistent vectors, migration, isolation, evidence selection and re-indexing.

## Engineering boundary

This package implements the frontend-first option. Browser profiles offer no secure identity boundary, remote sync or shared team access. Browser storage can be cleared, evicted or inspected by a local user. Use trusted text PDFs and one profile per device account for private work. Uploaded documents are data. Source excerpts render as text. Large PDFs can exceed available storage or memory. Keep originals for recovery, re-upload them and use File & index details → Rebuild index after chunking changes.

The specification's FastAPI routes, real multi-user authentication, server-enforced tenant isolation, centralized rate limits, durable workers, database migrations, server backups, Chroma, Redis, Ollama, LangGraph and Ragas would require additional infrastructure. No server services are included. The same library could later use a hosted API for shared access. Evaluate the authorization, backup, retention and model policies before such a migration.

![Desktop library](preview.png)
