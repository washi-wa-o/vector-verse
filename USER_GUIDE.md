# User Guide: Navigating Vector Verse

Welcome to **Vector Verse**, your interactive playground for vector database concepts. This guide will help you understand how to use the "Labs" to visualize and compare different search algorithms.

## 🌌 Lab 01: The Embedding Space
This lab focuses on the raw data. You are seeing how a **Vector Database** "thinks" about language.

### How to Play:
1.  **Add Concepts**: Use the search bar in the top-left to type a word (e.g., "Galaxy"). Press Enter or click the `+` button.
2.  **Observe Placement**: Watch the new node fly into the space. 
    *   If you type "Apple," it will land near other fruits.
    *   If you type "Wolf," it will land near other animals.
3.  **Navigate in 3D**:
    *   **Rotate**: Click and drag your mouse.
    *   **Zoom**: Use your scroll wheel.
    *   **Pan**: Right-click and drag.

---

## ⚡ Algorithm Comparison (Live Stats)
In the bottom-right corner, you'll see a **Search Engine** panel. This is where the "comparison" happens.

| Metric | Brute Force (Embeddings Lab) | HNSW / IVF Labs |
| :--- | :--- | :--- |
| **Latency** | Higher (~1.2ms) | Lower (~0.2ms) |
| **Distance Checks** | Equal to total nodes ($N$) | Logarithmic or fixed ($\approx \log N$) |
| **Recall** | 100% (Always exact) | ~98-99% (Approximate) |

### How to Compare:
1.  **Switch Labs**: Click the tabs in the top header (**HNSW Explorer** or **IVF Sandbox**).
2.  **Watch the Stats**: When you switch to HNSW or IVF, you'll notice the **Distance Checks** drop significantly.
3.  **The Trade-off**: Observe that while latency improves, the "Recall Rate" might drop slightly below 100%. This is the core trade-off of **Approximate Nearest Neighbor (ANN)** search.

---

## 🏗️ Deep Dive: DB Architectures
The **Showcase** tab provides a detailed technical breakdown of the industry leaders:

### 1. FAISS (The Silicon Speed Engine)
*   **Core Tech**: Optimized C++ algorithms (IVF, HNSW, PQ).
*   **Visual Focus**: **Product Quantization (PQ)**. Observe how high-dimensional vectors are compressed into compact byte-codes using "codebooks."
*   **Key Insight**: FAISS is the "engine" inside many other databases.

### 2. Chroma (The Developer's Vault)
*   **Core Tech**: SQLite (Metadata) + hnswlib (Vectors).
*   **Visual Focus**: **The RAG Lifecycle**. Watch how a user query flows through the database to retrieve relevant context for an LLM.
*   **Key Insight**: Chroma is designed for "AI-native" developer speed.

### 3. Milvus (The Cloud Titan)
*   **Core Tech**: Disaggregated Architecture (Separation of Storage/Compute).
*   **Visual Focus**: **The Ingestion Pipeline**. See how data flows through a Log Broker (Kafka/Pulsar) to distributed Query and Data nodes.
*   **Key Insight**: Milvus is the enterprise choice for billion-scale distributed search.

---

## 💡 Pro-Tip for your Blog
When writing about **FAISS** or **Milvus**, you can use this app to demonstrate why we don't use brute force for millions of vectors. 
- **Brute Force**: $O(N)$ — The panel will show distance checks increasing linearly.
- **HNSW**: $O(\log N)$ — The panel will show distance checks barely moving even as you add more nodes.
