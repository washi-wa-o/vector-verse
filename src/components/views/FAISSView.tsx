import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Cpu, ArrowRight, Zap, MemoryStick, CheckCircle2, XCircle } from 'lucide-react';

const INDEXES = [
  {
    id: 'flatl2',
    name: 'IndexFlatL2',
    tag: 'Exact',
    color: 'blue',
    complexity: 'O(N)',
    recall: '100%',
    memory: 'High',
    speed: 'Slow',
    desc: 'Brute-force L2 distance. Computes exact distances to every vector. No training required. Gold standard for accuracy benchmarks.',
    code: `index = faiss.IndexFlatL2(dim)\nindex.add(xb)\nD, I = index.search(xq, k)`,
    pros: ['100% recall', 'No training', 'Exact distances'],
    cons: ['O(N) per query', 'No compression', 'Unusable at scale'],
  },
  {
    id: 'ivfflat',
    name: 'IndexIVFFlat',
    tag: 'ANN',
    color: 'amber',
    complexity: 'O(√N)',
    recall: '~95%',
    memory: 'Medium',
    speed: 'Fast',
    desc: 'Partitions vectors into Voronoi cells via K-Means. At query time, searches only nprobe nearest cells. The workhorse of production FAISS.',
    code: `quantizer = faiss.IndexFlatL2(dim)\nindex = faiss.IndexIVFFlat(quantizer, dim, nlist)\nindex.train(xb)\nindex.nprobe = 10\nindex.add(xb)`,
    pros: ['Sub-linear search', 'Tunable nprobe', 'No compression artifacts'],
    cons: ['Requires training', 'Cluster boundary misses', 'High RAM'],
  },
  {
    id: 'ivfpq',
    name: 'IndexIVFPQ',
    tag: 'ANN+PQ',
    color: 'emerald',
    complexity: 'O(√N)',
    recall: '~90%',
    memory: 'Very Low',
    speed: 'Fastest',
    desc: 'IVF + Product Quantization. Vectors are compressed into M sub-vector codes. Enables billion-scale search on a single machine.',
    code: `index = faiss.IndexIVFPQ(\n  quantizer, dim,\n  nlist, M, nbits\n)\nindex.train(xb)\nindex.add(xb)`,
    pros: ['Tiny memory footprint', 'GPU-compatible', 'Billion-scale'],
    cons: ['Lossy compression', 'Two-phase training', 'Lower recall'],
  },
  {
    id: 'hnsw',
    name: 'IndexHNSW',
    tag: 'Graph',
    color: 'purple',
    complexity: 'O(log N)',
    recall: '~99%',
    memory: 'Medium-High',
    speed: 'Very Fast',
    desc: 'Hierarchical Navigable Small World graph. Navigates a multi-layer proximity graph to find neighbors. Best for latency-sensitive apps.',
    code: `M = 32  # connections per node\nindex = faiss.IndexHNSWFlat(dim, M)\nindex.hnsw.efConstruction = 200\nindex.add(xb)`,
    pros: ['Log-scale search', 'No training', 'High recall'],
    cons: ['High RAM (graph edges)', 'Slow index build', 'No GPU support'],
  },
];

const colorMap: Record<string, string> = {
  blue: 'border-blue-500/30 bg-blue-500/10 text-blue-400',
  amber: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
  emerald: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
  purple: 'border-purple-500/30 bg-purple-500/10 text-purple-400',
};

const PQPipeline = () => (
  <div className="space-y-4">
    <div className="text-xs font-bold text-white/40 uppercase tracking-widest mb-4">Product Quantization: Compression Pipeline</div>
    <div className="flex flex-col gap-3">
      <div>
        <div className="flex justify-between text-[10px] text-white/40 font-mono mb-1.5">
          <span>RAW FLOAT32 VECTOR</span><span className="text-blue-400">6,144 bytes (1536 dims)</span>
        </div>
        <div className="flex gap-0.5 h-5">
          {Array.from({ length: 32 }).map((_, i) => (
            <motion.div key={i} className="flex-1 rounded-[2px] bg-blue-500"
              animate={{ opacity: [0.2, 0.6, 0.2] }}
              transition={{ duration: 2.5, delay: i * 0.04, repeat: Infinity }} />
          ))}
        </div>
      </div>

      <div className="flex justify-center">
        <motion.div animate={{ y: [0, 4, 0] }} transition={{ duration: 1.5, repeat: Infinity }}>
          <ArrowRight size={16} className="text-white/20 rotate-90" />
        </motion.div>
      </div>

      <div>
        <div className="text-[10px] text-white/40 font-mono mb-2">SPLIT INTO M=8 SUB-VECTORS</div>
        <div className="grid grid-cols-8 gap-1">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="bg-purple-500/10 border border-purple-500/20 rounded p-1.5 text-center">
              <div className="text-[8px] text-purple-400 font-bold">S{i + 1}</div>
              <div className="flex flex-col gap-0.5 mt-1">
                {[1, 0.7, 0.4].map((o, j) => (
                  <div key={j} className="h-0.5 bg-purple-500/50 rounded-full" style={{ opacity: o }} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-center">
        <motion.div animate={{ y: [0, 4, 0] }} transition={{ duration: 1.5, repeat: Infinity }}>
          <ArrowRight size={16} className="text-white/20 rotate-90" />
        </motion.div>
      </div>

      <div>
        <div className="flex justify-between text-[10px] text-white/40 font-mono mb-1.5">
          <span>QUANTIZED CODES</span><span className="text-emerald-400">8 bytes · 96× smaller</span>
        </div>
        <div className="grid grid-cols-8 gap-1">
          {[0xC2, 0xA1, 0x0F, 0x88, 0x3D, 0xE5, 0x71, 0xB4].map((code, i) => (
            <motion.div key={i}
              animate={{ backgroundColor: ['rgba(16,185,129,0.05)', 'rgba(16,185,129,0.25)', 'rgba(16,185,129,0.05)'] }}
              transition={{ duration: 2, delay: i * 0.15, repeat: Infinity }}
              className="border border-emerald-500/30 rounded p-1.5 text-center font-mono text-[9px] font-bold text-emerald-400">
              {code.toString(16).toUpperCase()}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  </div>
);

export const FAISSView = () => {
  const [active, setActive] = useState('ivfpq');
  const idx = INDEXES.find(i => i.id === active)!;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start gap-4">
        <div className="p-3 bg-blue-500/20 rounded-xl text-blue-400 mt-1"><Cpu size={28} /></div>
        <div>
          <h3 className="text-2xl font-bold">FAISS: The Silicon Speed Engine</h3>
          <p className="text-xs text-white/40 uppercase tracking-widest mt-0.5">Facebook AI Similarity Search · C++ Library</p>
          <p className="text-sm text-white/60 leading-relaxed mt-3 max-w-2xl">
            FAISS is not a database — it is the <strong className="text-white/90">low-level engine</strong> that powers Milvus, Weaviate, and many others.
            Written in C++ with full GPU support, it exposes a family of index types that trade recall against memory and speed.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Index Explorer */}
        <div className="space-y-4">
          <div className="text-xs font-bold text-white/40 uppercase tracking-widest">Index Type Explorer</div>
          <div className="grid grid-cols-2 gap-2">
            {INDEXES.map(idx => (
              <button key={idx.id} onClick={() => setActive(idx.id)}
                className={`text-left p-3 rounded-xl border transition-all ${active === idx.id ? colorMap[idx.color] + ' ring-1' : 'border-white/5 hover:border-white/15 hover:bg-white/5'}`}>
                <div className="flex justify-between items-start mb-1">
                  <span className="text-[10px] font-bold">{idx.name}</span>
                  <span className={`text-[8px] px-1.5 py-0.5 rounded font-bold uppercase ${colorMap[idx.color]}`}>{idx.tag}</span>
                </div>
                <div className="text-[9px] text-white/40">{idx.complexity} · Recall {idx.recall}</div>
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div key={active} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
              className="bg-white/3 border border-white/8 rounded-2xl p-5 space-y-4">
              <p className="text-xs text-white/60 leading-relaxed">{idx.desc}</p>

              <div className="bg-[#0d0d0d] rounded-lg p-3 font-mono text-[10px] text-emerald-300 border border-white/5 whitespace-pre">
                {idx.code}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="text-[9px] text-white/30 uppercase font-bold mb-2">Advantages</div>
                  {idx.pros.map((p, i) => (
                    <div key={i} className="flex items-center gap-1.5 text-[10px] text-white/60 mb-1">
                      <CheckCircle2 size={10} className="text-emerald-400 flex-shrink-0" />{p}
                    </div>
                  ))}
                </div>
                <div>
                  <div className="text-[9px] text-white/30 uppercase font-bold mb-2">Limitations</div>
                  {idx.cons.map((c, i) => (
                    <div key={i} className="flex items-center gap-1.5 text-[10px] text-white/60 mb-1">
                      <XCircle size={10} className="text-red-400 flex-shrink-0" />{c}
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/5">
                {[
                  { label: 'Speed', val: idx.speed },
                  { label: 'Memory', val: idx.memory },
                  { label: 'Recall', val: idx.recall },
                ].map((m, i) => (
                  <div key={i} className="bg-white/5 rounded-lg p-2 text-center">
                    <div className="text-[8px] text-white/30 uppercase mb-1">{m.label}</div>
                    <div className="text-[11px] font-bold font-mono text-white/80">{m.val}</div>
                  </div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* PQ Visualization */}
        <div className="glass-panel p-6">
          <PQPipeline />
          <div className="mt-6 pt-4 border-t border-white/5">
            <div className="text-xs font-bold text-white/40 uppercase tracking-widest mb-3">When to use FAISS</div>
            <div className="space-y-2">
              {[
                { icon: <Cpu size={12} />, text: 'Need raw library control, not a managed DB' },
                { icon: <Zap size={12} />, text: 'Prototyping or academic research on a single machine' },
                { icon: <MemoryStick size={12} />, text: 'Extreme memory constraints (use IVFPQ)' },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-2 text-[10px] text-white/50 bg-white/3 px-3 py-2 rounded-lg border border-white/5">
                  <span className="text-blue-400">{item.icon}</span>{item.text}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
