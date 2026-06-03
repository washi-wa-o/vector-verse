import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldCheck, Database, Zap, Save, ArrowRight, CheckCircle2, XCircle, Code2 } from 'lucide-react';

const RAG_STEPS = [
  { id: 'doc', label: 'Load Documents', color: 'bg-emerald-500', detail: 'Raw text/PDF ingested via loaders. Split into ~512 token chunks. Ideal chunk size balances context vs. noise.' },
  { id: 'embed', label: 'Generate Embeddings', color: 'bg-blue-500', detail: 'Each chunk is passed to an embedding model (e.g. text-embedding-3-small). Outputs a 1536-D float32 vector per chunk.' },
  { id: 'store', label: 'Store in Chroma', color: 'bg-purple-500', detail: 'Vectors + raw text + metadata written atomically. HNSW index built incrementally. SQLite updated for metadata.' },
  { id: 'query', label: 'Query Time', color: 'bg-amber-500', detail: 'User query → embed → ANN search → top-k chunks retrieved. Filtered by metadata if needed (e.g. author, date).' },
  { id: 'llm', label: 'LLM Generation', color: 'bg-rose-500', detail: 'Retrieved chunks injected into the LLM prompt as context. The LLM answers with grounded, up-to-date information.' },
];

const CollectionAnatomy = () => (
  <div className="space-y-3">
    <div className="text-xs font-bold text-white/40 uppercase tracking-widest">Collection Internal Layout</div>
    <div className="relative border border-white/10 rounded-2xl overflow-hidden">
      {[
        { label: 'HNSW Vector Index', sub: 'hnswlib · M=16 · efSearch=100', color: 'emerald', icon: <Zap size={12} /> },
        { label: 'Metadata Store', sub: 'SQLite / DuckDB · full WHERE support', color: 'blue', icon: <Database size={12} /> },
        { label: 'Document Store', sub: 'Raw text · Parquet · Local FS', color: 'purple', icon: <Save size={12} /> },
      ].map((layer, i) => (
        <motion.div key={i} whileHover={{ x: 4 }}
          className={`flex items-center gap-3 px-4 py-3 border-b border-white/5 last:border-0 bg-${layer.color}-500/5 hover:bg-${layer.color}-500/10 transition-colors cursor-default`}>
          <div className={`p-1.5 rounded-md bg-${layer.color}-500/20 text-${layer.color}-400`}>{layer.icon}</div>
          <div>
            <div className="text-xs font-bold text-white/80">{layer.label}</div>
            <div className="text-[10px] text-white/40 font-mono">{layer.sub}</div>
          </div>
          <div className={`ml-auto w-2 h-2 rounded-full bg-${layer.color}-500/60`} />
        </motion.div>
      ))}
    </div>
  </div>
);

export const ChromaView = () => {
  const [activeStep, setActiveStep] = useState(0);
  const step = RAG_STEPS[activeStep];

  return (
    <div className="space-y-8">
      <div className="flex items-start gap-4">
        <div className="p-3 bg-emerald-500/20 rounded-xl text-emerald-400 mt-1"><ShieldCheck size={28} /></div>
        <div>
          <h3 className="text-2xl font-bold">Chroma: The Developer's Vault</h3>
          <p className="text-xs text-white/40 uppercase tracking-widest mt-0.5">AI-Native Open-Source Embedded DB</p>
          <p className="text-sm text-white/60 leading-relaxed mt-3 max-w-2xl">
            Chroma is purpose-built for <strong className="text-white/90">Retrieval-Augmented Generation (RAG)</strong>.
            It embeds the entire pipeline — vectors, metadata, raw text — into a single portable client with zero infra.
            Two lines of Python and you have a production-ready semantic store.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* RAG Lifecycle stepper */}
        <div className="space-y-4">
          <div className="text-xs font-bold text-white/40 uppercase tracking-widest">Interactive RAG Lifecycle</div>

          <div className="flex flex-col gap-2">
            {RAG_STEPS.map((s, i) => (
              <button key={s.id} onClick={() => setActiveStep(i)}
                className={`text-left flex items-center gap-3 px-4 py-3 rounded-xl border transition-all ${activeStep === i ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-white/5 hover:border-white/10 hover:bg-white/5'}`}>
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 ${activeStep === i ? s.color + ' text-white' : 'bg-white/10 text-white/40'}`}>{i + 1}</div>
                <span className={`text-xs font-medium ${activeStep === i ? 'text-white' : 'text-white/50'}`}>{s.label}</span>
                {activeStep === i && <ArrowRight size={12} className="ml-auto text-emerald-400" />}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div key={step.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="bg-white/3 border border-white/8 rounded-2xl p-5">
              <p className="text-xs text-white/70 leading-relaxed">{step.detail}</p>
            </motion.div>
          </AnimatePresence>

          {/* Quick vs Comparison */}
          <div className="grid grid-cols-2 gap-3 pt-2">
            {[
              { label: 'vs. Pinecone', points: ['No managed infra fees', 'Fully offline-capable', 'Open source / self-host'], win: true },
              { label: 'vs. Milvus', points: ['Simpler setup (no K8s)', 'Lower query throughput', 'Not horizontally scalable'], win: false },
            ].map((col, i) => (
              <div key={i} className="bg-white/3 border border-white/5 rounded-xl p-4">
                <div className="text-[9px] font-bold text-white/30 uppercase mb-2">{col.label}</div>
                {col.points.map((p, j) => (
                  <div key={j} className="flex items-start gap-1.5 text-[10px] text-white/50 mb-1">
                    {col.win
                      ? <CheckCircle2 size={10} className="text-emerald-400 flex-shrink-0 mt-0.5" />
                      : <XCircle size={10} className="text-amber-400 flex-shrink-0 mt-0.5" />
                    }{p}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Right panel: anatomy + code */}
        <div className="space-y-4">
          <CollectionAnatomy />

          <div className="glass-panel p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-white/40 uppercase tracking-widest">
              <Code2 size={12} /> Full RAG Snippet
            </div>
            <div className="bg-[#0d0d0d] rounded-xl p-4 font-mono text-[10px] text-emerald-300 border border-white/5 overflow-x-auto whitespace-pre leading-relaxed">
{`import chromadb
from chromadb.utils import embedding_functions

client = chromadb.PersistentClient(path="./db")
ef = embedding_functions.OpenAIEmbeddingFunction(
    api_key="...", model_name="text-embedding-3-small"
)
col = client.get_or_create_collection(
    "blog_posts", embedding_function=ef
)

# Upsert documents
col.upsert(ids=["doc1","doc2"],
           documents=["HNSW paper", "IVF paper"],
           metadatas=[{"year":2016},{"year":2012}])

# Semantic query with metadata filter
results = col.query(
    query_texts=["graph-based ANN"],
    n_results=5,
    where={"year": {"$gte": 2015}}
)`}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Setup Time', val: '< 2 min' },
              { label: 'Max Scale', val: '~10M vecs' },
              { label: 'Index Type', val: 'HNSW' },
            ].map((m, i) => (
              <div key={i} className="bg-white/5 rounded-xl p-3 text-center border border-white/5">
                <div className="text-[8px] text-white/30 uppercase mb-1">{m.label}</div>
                <div className="text-xs font-bold font-mono text-emerald-400">{m.val}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
