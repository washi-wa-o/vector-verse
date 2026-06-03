import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RotateCcw, ChevronRight, Trophy, Zap, Database, Package, Server } from 'lucide-react';

// ─── Questions ────────────────────────────────────────────────────────────────
const QUESTIONS = [
  {
    id: 'scale',
    question: 'How many vectors will you store?',
    sub: 'Think about your dataset today, not 5 years from now.',
    options: [
      { label: '< 1 million',  sub: 'Small dataset or prototype', value: 'xs' },
      { label: '1M – 50M',     sub: 'Mid-size production app',    value: 'md' },
      { label: '50M – 1B',     sub: 'Large-scale system',         value: 'lg' },
      { label: '1B+',          sub: 'Hyperscale / enterprise',    value: 'xl' },
    ],
  },
  {
    id: 'infra',
    question: 'What does your current stack look like?',
    sub: 'The best DB is often the one your team already knows.',
    options: [
      { label: 'Already on Postgres',       sub: 'RDS, Supabase, Neon, self-hosted',    value: 'postgres' },
      { label: 'Python-first, no pref',     sub: 'Starting fresh, minimal ops burden',  value: 'python'   },
      { label: 'Kubernetes / cloud-native', sub: 'Platform team, Helm charts, etc.',    value: 'k8s'      },
      { label: "Haven't decided yet",       sub: "Still evaluating options",            value: 'tbd'      },
    ],
  },
  {
    id: 'query',
    question: 'What kind of queries do you need?',
    sub: 'This is often the deciding factor.',
    options: [
      { label: 'Pure semantic search',        sub: 'Nearest-neighbour only',                 value: 'ann'    },
      { label: 'Semantic + SQL filters',      sub: 'WHERE author="X" AND similarity > 0.9',  value: 'hybrid' },
      { label: 'Real-time streaming ingestion',sub: 'High-throughput writes + live queries', value: 'stream' },
      { label: 'Batch / offline',             sub: 'Nightly index rebuild, analytics',       value: 'batch'  },
    ],
  },
  {
    id: 'persistence',
    question: 'What are your durability requirements?',
    sub: 'How bad would it be to lose your index?',
    options: [
      { label: 'Prototyping — in-memory fine', sub: 'Can rebuild from source data',          value: 'memory' },
      { label: 'Durable storage needed',       sub: 'Survive restarts, cloud-persisted',     value: 'durable'},
      { label: 'ACID transactions required',   sub: 'Financial, medical, or legal context',  value: 'acid'   },
    ],
  },
  {
    id: 'ops',
    question: 'How much infrastructure can you operate?',
    sub: 'Be honest — ops burden kills more projects than scale does.',
    options: [
      { label: 'Zero — managed only',    sub: 'No separate processes to babysit',      value: 'zero'      },
      { label: 'Can run one container',  sub: "Docker Compose, one sidecar, that's it", value: 'container' },
      { label: 'Full platform team',     sub: 'We have SREs and runbooks',             value: 'platform'  },
    ],
  },
];

// ─── Scoring matrix ───────────────────────────────────────────────────────────
// [chroma, pgvector, faiss, milvus] per answer value
const SCORES: Record<string, [number, number, number, number]> = {
  // Scale
  xs:       [10, 8, 6, 2],
  md:       [5, 10, 5, 5],
  lg:       [0, 2, 7, 10],
  xl:       [0, 0, 4, 10],
  // Infra
  postgres: [2, 10, 2, 2],
  python:   [10, 5, 5, 3],
  k8s:      [1, 3, 4, 10],
  tbd:      [8, 7, 5, 4],
  // Query
  ann:      [8, 6, 7, 7],
  hybrid:   [2, 10, 1, 5],
  stream:   [1, 3, 1, 10],
  batch:    [5, 5, 10, 5],
  // Persistence
  memory:   [10, 2, 9, 2],
  durable:  [5, 8, 4, 8],
  acid:     [0, 10, 0, 2],
  // Ops
  zero:     [10, 9, 4, 1],
  container:[6, 6, 6, 7],
  platform: [2, 3, 7, 10],
};

const TOOLS = [
  {
    id: 'chroma',
    name: 'Chroma',
    tagline: 'Embedded DB · RAG & Prototyping',
    color: 'emerald',
    icon: <Package size={22} />,
    code: `import chromadb

client = chromadb.Client()
col = client.create_collection("docs")

# Add your documents
col.add(
    documents=["HNSW builds a graph...", "IVF partitions space..."],
    ids=["1", "2"]
)

# Semantic search
results = col.query(query_texts=["vector database"], n_results=3)
print(results["documents"])`,
  },
  {
    id: 'pgvector',
    name: 'pgvector',
    tagline: 'Postgres Extension · SQL + Vectors',
    color: 'blue',
    icon: <Database size={22} />,
    code: `-- Enable in your existing Postgres database
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE docs (
  id        BIGSERIAL PRIMARY KEY,
  content   TEXT,
  embedding VECTOR(1536)
);

CREATE INDEX ON docs USING hnsw (embedding vector_cosine_ops);

-- Semantic search with SQL filters
SELECT content
FROM docs
WHERE metadata->>'author' = 'rohit'
ORDER BY embedding <=> $1   -- cosine distance operator
LIMIT 5;`,
  },
  {
    id: 'faiss',
    name: 'FAISS',
    tagline: 'C++ Library · Research & Batch',
    color: 'amber',
    icon: <Zap size={22} />,
    code: `import faiss
import numpy as np

d = 1536  # embedding dimension

# Build an HNSW index (fast ANN)
index = faiss.IndexHNSWFlat(d, 32)   # M=32 neighbours
# index = faiss.IndexFlatL2(d)        # brute-force

# Add embeddings (numpy float32 array)
embeddings = np.random.rand(10_000, d).astype('float32')
index.add(embeddings)

# Search
query = np.random.rand(1, d).astype('float32')
distances, indices = index.search(query, k=5)
print(indices)  # row IDs of nearest neighbours`,
  },
  {
    id: 'milvus',
    name: 'Milvus',
    tagline: 'Distributed DB · Production Scale',
    color: 'purple',
    icon: <Server size={22} />,
    code: `from pymilvus import MilvusClient
import numpy as np

# Milvus Lite (local file) or connect to cluster
client = MilvusClient("milvus_demo.db")

client.create_collection(
    collection_name="docs",
    dimension=1536,
    metric_type="COSINE",
)

# Insert vectors
data = [{"id": i, "vector": np.random.rand(1536).tolist(),
         "content": f"doc {i}"} for i in range(1000)]
client.insert(collection_name="docs", data=data)

# Search
results = client.search(
    collection_name="docs",
    data=[np.random.rand(1536).tolist()],
    limit=5,
    output_fields=["content"],
)`,
  },
];

const COLOR = {
  emerald: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', text: 'text-emerald-400', bar: 'bg-emerald-500', badge: 'bg-emerald-500/20 text-emerald-300' },
  blue:    { bg: 'bg-blue-500/10',    border: 'border-blue-500/30',    text: 'text-blue-400',    bar: 'bg-blue-500',    badge: 'bg-blue-500/20 text-blue-300' },
  amber:   { bg: 'bg-amber-500/10',   border: 'border-amber-500/30',   text: 'text-amber-400',   bar: 'bg-amber-500',   badge: 'bg-amber-500/20 text-amber-300' },
  purple:  { bg: 'bg-purple-500/10',  border: 'border-purple-500/30',  text: 'text-purple-400',  bar: 'bg-purple-500',  badge: 'bg-purple-500/20 text-purple-300' },
} as const;

// ─── Contextual reasoning ─────────────────────────────────────────────────────
function buildReasons(answers: Record<string, string>, winner: string): string[] {
  const r: string[] = [];

  if (winner === 'pgvector') {
    if (answers.infra === 'postgres') r.push('You\'re already on Postgres — pgvector activates with CREATE EXTENSION, no new process, no migration, no new bill.');
    if (answers.query === 'hybrid')   r.push('Hybrid queries (semantic + SQL WHERE) are pgvector\'s superpower. No other tool does this natively without a join.');
    if (answers.persistence === 'acid') r.push('ACID transactions are non-negotiable for you. pgvector inherits all of Postgres\'s durability and isolation guarantees.');
    if (answers.ops === 'zero')       r.push('Zero extra infra: your existing Postgres managed service (Supabase, Neon, RDS) likely supports pgvector already.');
    if (answers.scale === 'md')       r.push('At 1M–50M vectors, pgvector with HNSW delivers ~4,000 QPS at <5ms p99 on a single 64GB machine.');
  }

  if (winner === 'chroma') {
    if (answers.scale === 'xs')       r.push('At < 1M vectors, Chroma\'s embedded SQLite backend is instant to set up and has no overhead.');
    if (answers.infra === 'python')   r.push('`pip install chromadb` and you\'re running. No Docker, no schema, no index to tune.');
    if (answers.persistence === 'memory') r.push('You can rebuild from source — Chroma\'s in-memory mode means zero persistence complexity during prototyping.');
    if (answers.ops === 'zero')       r.push('Chroma runs in-process alongside your Python app. Nothing to operate, monitor, or restart.');
    if (answers.query === 'ann')      r.push('For pure semantic search on small collections, Chroma\'s HNSW covers all your use cases out of the box.');
  }

  if (winner === 'milvus') {
    if (answers.scale === 'lg' || answers.scale === 'xl') r.push(`At your scale (${answers.scale === 'xl' ? '1B+' : '50M–1B'} vectors), Milvus is purpose-built. It shards across nodes and scales horizontally where pgvector hits its limits.`);
    if (answers.infra === 'k8s')      r.push('Your Kubernetes platform can operate Milvus as a Helm chart with proper HA, rolling upgrades, and auto-scaling.');
    if (answers.query === 'stream')   r.push('Milvus has first-class streaming ingestion support via its message queue layer — vectors are searchable in near real-time after insert.');
    if (answers.ops === 'platform')   r.push('With a platform team you can extract Milvus\'s full performance: GPU indexes, DiskANN for cold storage, custom segment policies.');
  }

  if (winner === 'faiss') {
    if (answers.query === 'batch')    r.push('FAISS is the gold standard for offline batch processing. Build your index, serialize it to disk, ship it as a file.');
    if (answers.scale === 'lg')      r.push('At 50M–1B vectors, FAISS with IVF-PQ compresses aggressively and fits in RAM where full float32 storage wouldn\'t.');
    if (answers.ops === 'platform')   r.push('You have the engineering muscle to tune FAISS index parameters (nlist, nprobe, PQ codes) for your specific recall/latency SLA.');
    if (answers.persistence === 'memory') r.push('FAISS treats the index as an artifact — serialize to disk with `faiss.write_index()` and reload instantly next run.');
  }

  // Always have at least 3 reasons
  while (r.length < 3) {
    const fallbacks: Record<string, string[]> = {
      pgvector: ['Standard SQL means any existing ORM, BI tool, or migration framework works immediately.', 'Supabase and Neon offer pgvector on their free tiers — zero cost to validate.'],
      chroma:   ['Chroma\'s collection API is the simplest in the ecosystem — add, query, done.', 'Switching to a production DB later is easy since Chroma forces a clean embedding abstraction.'],
      milvus:   ['Milvus supports HNSW, IVF, DiskANN, and SCANN — you can swap index types without re-ingesting data.', 'The Milvus Lite mode (`MilvusClient("file.db")`) works locally with the same API as the distributed cluster.'],
      faiss:    ['Facebook Research maintains FAISS with GPU support, making it the fastest option for pure throughput.', 'Index files are portable — build on a GPU machine, serve from CPU.'],
    };
    const pool = fallbacks[winner] ?? [];
    if (r.length < pool.length) r.push(pool[r.length]);
    else break;
  }

  return r.slice(0, 3);
}

// ─── Component ────────────────────────────────────────────────────────────────
export const WhichDBView = () => {
  const [step, setStep]       = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [done, setDone]       = useState(false);

  const question = QUESTIONS[step];
  const progress = ((step) / QUESTIONS.length) * 100;

  // Score calculation
  const scores = TOOLS.map(t => {
    const idx = TOOLS.findIndex(x => x.id === t.id);
    const total = Object.values(answers).reduce((sum, val) => {
      return sum + (SCORES[val]?.[idx] ?? 0);
    }, 0);
    return { tool: t, score: total };
  }).sort((a, b) => b.score - a.score);

  const maxPossible = QUESTIONS.length * 10;
  const winner   = scores[0];
  const runnerUp = scores[1];
  const winnerC  = COLOR[winner?.tool.color as keyof typeof COLOR];
  const reasons  = done ? buildReasons(answers, winner.tool.id) : [];

  const handleAnswer = (value: string) => {
    const newAnswers = { ...answers, [question.id]: value };
    setAnswers(newAnswers);
    if (step < QUESTIONS.length - 1) {
      setStep(s => s + 1);
    } else {
      setDone(true);
    }
  };

  const reset = () => {
    setStep(0);
    setAnswers({});
    setDone(false);
  };

  return (
    <div className="w-full max-w-3xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-[10px] font-bold uppercase tracking-widest text-primary">
          <Trophy size={10} /> Interactive Decision Tool
        </div>
        <h2 className="text-3xl font-bold">Which Vector DB?</h2>
        <p className="text-sm text-white/40">
          5 questions. Personalised recommendation with reasoning.
        </p>
      </div>

      <AnimatePresence mode="wait">
        {!done ? (
          <motion.div key={`step-${step}`}
            initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }}
            className="space-y-6">

            {/* Progress */}
            <div className="space-y-2">
              <div className="flex justify-between text-[10px] text-white/30 font-mono">
                <span>Question {step + 1} of {QUESTIONS.length}</span>
                <span>{Math.round(progress)}% complete</span>
              </div>
              <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                <motion.div className="h-full bg-primary rounded-full"
                  animate={{ width: `${progress}%` }} transition={{ duration: 0.3 }} />
              </div>
            </div>

            {/* Question */}
            <div className="glass-panel p-8 space-y-6">
              <div>
                <h3 className="text-xl font-bold leading-snug">{question.question}</h3>
                <p className="text-xs text-white/40 mt-1">{question.sub}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {question.options.map((opt, i) => (
                  <motion.button key={opt.value}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                    onClick={() => handleAnswer(opt.value)}
                    className="group text-left p-4 rounded-xl border border-white/10 hover:border-primary/50 hover:bg-primary/5 transition-all active:scale-[0.98]">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-white/90 group-hover:text-white transition-colors">
                          {opt.label}
                        </div>
                        <div className="text-[11px] text-white/35 mt-0.5">{opt.sub}</div>
                      </div>
                      <ChevronRight size={14} className="text-white/20 group-hover:text-primary mt-0.5 flex-shrink-0 transition-colors" />
                    </div>
                  </motion.button>
                ))}
              </div>

              {step > 0 && (
                <button onClick={() => setStep(s => s - 1)}
                  className="text-[10px] text-white/25 hover:text-white/50 transition-colors flex items-center gap-1">
                  <RotateCcw size={9} /> Back
                </button>
              )}
            </div>

            {/* Breadcrumb of answered questions */}
            {Object.keys(answers).length > 0 && (
              <div className="flex flex-wrap gap-2">
                {QUESTIONS.slice(0, step).map(q => (
                  <div key={q.id} className="text-[9px] bg-white/5 border border-white/10 rounded-full px-3 py-1 text-white/30 font-mono">
                    {q.id}: <span className="text-white/50">{answers[q.id]}</span>
                  </div>
                ))}
              </div>
            )}
          </motion.div>

        ) : (
          <motion.div key="result"
            initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }} transition={{ duration: 0.35 }}
            className="space-y-5">

            {/* Winner card */}
            <div className={`rounded-2xl border ${winnerC.border} ${winnerC.bg} p-7 space-y-5`}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-xl ${winnerC.bg} ${winnerC.text} border ${winnerC.border}`}>
                    {winner.tool.icon}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <Trophy size={12} className="text-amber-400" />
                      <span className="text-[10px] font-bold uppercase tracking-widest text-white/40">Recommended</span>
                    </div>
                    <h3 className={`text-3xl font-bold ${winnerC.text}`}>{winner.tool.name}</h3>
                    <p className="text-xs text-white/40 mt-0.5">{winner.tool.tagline}</p>
                  </div>
                </div>

                {/* Confidence meter */}
                <div className="text-right flex-shrink-0">
                  <div className={`text-3xl font-mono font-bold ${winnerC.text}`}>
                    {Math.round((winner.score / maxPossible) * 100)}%
                  </div>
                  <div className="text-[9px] text-white/30 uppercase">confidence</div>
                </div>
              </div>

              {/* Score bars */}
              <div className="space-y-2">
                {scores.map(({ tool, score }) => {
                  const c = COLOR[tool.color as keyof typeof COLOR];
                  const pct = Math.round((score / maxPossible) * 100);
                  return (
                    <div key={tool.id} className="flex items-center gap-3">
                      <div className="w-20 text-[10px] font-bold text-right text-white/40">{tool.name}</div>
                      <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <motion.div className={`h-full ${c.bar} rounded-full`}
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ delay: 0.2, duration: 0.6 }} />
                      </div>
                      <div className={`w-8 text-[10px] font-mono ${tool.id === winner.tool.id ? c.text : 'text-white/25'}`}>{pct}%</div>
                    </div>
                  );
                })}
              </div>

              {/* Why */}
              <div className="space-y-2 pt-2 border-t border-white/10">
                <div className="text-[10px] font-bold text-white/30 uppercase tracking-widest">Why {winner.tool.name}?</div>
                {reasons.map((r, i) => (
                  <motion.div key={i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.4 + i * 0.1 }}
                    className="flex items-start gap-3 text-xs text-white/70 leading-relaxed">
                    <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 mt-1.5 ${winnerC.bar}`} />
                    {r}
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Runner-up note */}
            <div className="glass-panel px-5 py-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-white/30 uppercase tracking-widest">Runner-up: </span>
                <span className={`text-xs font-bold ${COLOR[runnerUp.tool.color as keyof typeof COLOR].text}`}>
                  {runnerUp.tool.name}
                </span>
                <span className="text-[10px] text-white/30 ml-2">
                  — revisit this if your{' '}
                  {scores[0].score - scores[1].score < 5 ? 'requirements shift slightly' : 'scale grows significantly'}.
                </span>
              </div>
              <span className="text-[10px] font-mono text-white/20">{Math.round((runnerUp.score / maxPossible) * 100)}%</span>
            </div>

            {/* Starter code */}
            <div className="space-y-3">
              <div className="text-[10px] font-bold text-white/30 uppercase tracking-widest">
                Get started in 2 minutes
              </div>
              <div className="rounded-2xl border border-white/10 overflow-hidden">
                <div className={`px-4 py-2.5 ${winnerC.bg} flex items-center gap-2`}>
                  <div className="flex gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-white/10" />
                    <div className="w-2 h-2 rounded-full bg-white/10" />
                    <div className="w-2 h-2 rounded-full bg-white/10" />
                  </div>
                  <span className={`text-[10px] font-bold ml-1 ${winnerC.text}`}>
                    {winner.tool.id === 'pgvector' ? 'PostgreSQL' : 'Python 3.10+'}
                  </span>
                </div>
                <pre className="bg-[#060606] px-5 py-5 text-[10px] font-mono text-emerald-300 leading-relaxed overflow-x-auto">
                  {winner.tool.code}
                </pre>
              </div>
            </div>

            {/* Reset */}
            <div className="text-center pt-2">
              <button onClick={reset}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-white/10 text-xs text-white/40 hover:text-white/70 hover:border-white/20 transition-all">
                <RotateCcw size={12} /> Try different answers
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
