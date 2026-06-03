# Vector Verse

**An interactive companion app for the [Vector Databases Explained](#) blog series.**

> Type a concept. Watch it land in semantic space. Switch algorithms. Feel the trade-offs.

[![Deploy Status](https://img.shields.io/badge/Deployed-Vercel-black?logo=vercel)](https://vector-verse-coral.vercel.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## What Is This?

Vector Verse is a browser-based, 3D interactive playground that makes vector database concepts tangible — no Python environment, no API keys, no setup required.

It was built as a hands-on companion to a 6-part blog series covering everything from what embeddings are to building a production RAG pipeline.

---

## Labs

| Lab | What You Learn | Blog Post |
|---|---|---|
| **Embedding Space** | How words become points in geometric space | Post 1: What Is a Vector DB? |
| **HNSW Explorer** | How hierarchical graph layers speed up search | Post 3: HNSW Deep Dive |
| **IVF Sandbox** | How cluster partitioning scales to millions of vectors | Post 2: Brute Force vs. ANN |
| **Showcase** | Architecture deep-dives for FAISS, Chroma, Milvus, pgvector | Posts 4 & 5 |

---

## Try It Live

👉 **[vector-verse-coral.vercel.app](https://vector-verse-coral.vercel.app)**

---

## Run Locally

```bash
git clone https://github.com/yourusername/vector-verse
cd vector-verse
npm install
npm run dev
# Open http://localhost:5173
```

Requirements: Node 18+

---

## How to Use

1. **Embedding Space** — Type any word and press `+`. Watch it appear in semantic space. Similar concepts (apple, orange) cluster together; dissimilar ones (computer, banana) are far apart.

2. **HNSW Explorer** — Switch to the HNSW tab. Rotate the 3D view to see the hierarchical layers. Blue (Layer 2) = sparse highway connections. White (Layer 0) = dense local neighborhood.

3. **IVF Sandbox** — Switch to IVF. The space is now partitioned into clusters (centroids). Search only checks the nearest clusters — not every vector.

4. **Showcase** — Explore the architecture of FAISS (Product Quantization pipeline), Chroma (RAG lifecycle), Milvus (disaggregated ingestion), and pgvector (SQL anatomy).

---

## The Blog Series

| # | Title | Status |
|---|---|---|
| 1 | What Even Is a Vector Database? | 🔜 Coming soon |
| 2 | Brute Force vs. ANN: The Speed Problem | 🔜 Coming soon |
| 3 | HNSW: The Algorithm That Powers Most Vector DBs | 🔜 Coming soon |
| 4 | FAISS vs. Chroma vs. Milvus: Choosing the Right Tool | 🔜 Coming soon |
| 5 | pgvector: When Your Postgres Is Already Enough | 🔜 Coming soon |
| 6 | Building a Real RAG Pipeline From Scratch | 🔜 Coming soon |

---

## Tech Stack

- **React + TypeScript** (Vite)
- **Three.js** via React Three Fiber + Drei (3D rendering)
- **Framer Motion** (animations)
- **Tailwind CSS** (styling)

---

## Contributing

Found a bug or want to add a new visualization? PRs welcome. Open an issue first to discuss large changes.

---

## License

MIT — free to use, fork, and build on.
