import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Database, Zap, CheckCircle2, XCircle, ArrowRight, Code2, GitMerge, Table2 } from 'lucide-react';

// ─── Interactive SQL anatomy ─────────────────────────────────────────────────
const SQL_STEPS = [
  {
    id: 'extension',
    label: '1 · Enable extension',
    color: 'emerald',
    sql: `-- One line in any Postgres database
CREATE EXTENSION IF NOT EXISTS vector;`,
    explain: 'pgvector ships as a standard Postgres extension. On managed services (Supabase, Neon, AWS Aurora) it\'s already installed — just enable it. No separate process, no new infra.',
  },
  {
    id: 'table',
    label: '2 · Add a vector column',
    color: 'blue',
    sql: `CREATE TABLE documents (
  id        BIGSERIAL PRIMARY KEY,
  content   TEXT,
  metadata  JSONB,                    -- filter by author, date, etc.
  embedding VECTOR(1536)              -- OpenAI text-embedding-3-small
);`,
    explain: 'The VECTOR(n) type stores a float32 array of n dimensions directly in a Postgres column. It sits beside your regular relational columns — no sync, no ETL, no dual-write.',
  },
  {
    id: 'index',
    label: '3 · Build an ANN index',
    color: 'purple',
    sql: `-- HNSW: best for low-latency queries (recommended)
CREATE INDEX ON documents
  USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);

-- IVFFlat: lower memory, acceptable for batch workloads
-- CREATE INDEX ON documents
--   USING ivfflat (embedding vector_cosine_ops)
--   WITH (lists = 100);`,
    explain: 'pgvector supports both HNSW and IVFFlat — the same algorithms as FAISS and Milvus. HNSW is preferred for interactive queries (log-scale search). IVFFlat uses less RAM for batch workloads. Both support L2, cosine, and inner-product operators.',
  },
  {
    id: 'insert',
    label: '4 · Upsert documents',
    color: 'amber',
    sql: `INSERT INTO documents (content, metadata, embedding)
VALUES (
  'HNSW builds a multi-layer proximity graph...',
  '{"source": "blog", "year": 2024}'::jsonb,
  '[0.021, -0.043, 0.118, ...]'::vector  -- from embedding model
)
ON CONFLICT (id) DO UPDATE
  SET embedding = EXCLUDED.embedding;`,
    explain: 'Standard Postgres INSERT. The embedding is cast from a JSON array to the vector type. You can batch-insert thousands of rows in a single statement — no special SDK, no API calls to a separate service.',
  },
  {
    id: 'query',
    label: '5 · Semantic search + filter',
    color: 'rose',
    sql: `SELECT id, content, metadata,
       embedding <=> '[0.021, -0.043, ...]'::vector AS distance
FROM documents
WHERE metadata->>'source' = 'blog'        -- relational filter first
  AND (embedding <=> query_vec) < 0.3     -- cosine distance threshold
ORDER BY embedding <=> query_vec           -- ANN ranking
LIMIT 10;`,
    explain: 'The <=> operator is cosine distance (also: <-> L2, <#> inner product). Postgres applies the WHERE clause before the ANN scan, so metadata filters are "free". This hybrid query is impossible in a standalone vector DB without a join.',
  },
  {
    id: 'quantization',
    label: '6 · Halve memory with halfvec',
    color: 'cyan',
    sql: `-- halfvec stores float16 instead of float32 — half the RAM
ALTER TABLE documents
  ADD COLUMN embedding_half HALFVEC(1536);

-- Binary quantization: extreme compression, ~4% recall loss
ALTER TABLE documents
  ADD COLUMN embedding_bin BIT(1536);

UPDATE documents
  SET embedding_half = embedding::halfvec(1536),
      embedding_bin  = binary_quantize(embedding)::bit(1536);`,
    explain: 'New in pgvector 0.7+: halfvec and binary vector types. halfvec halves storage (1536-D → 3KB instead of 6KB). Binary quantization shrinks it to 192 bytes — a 32× reduction. Great for trillion-token corpora where RAM is the bottleneck.',
  },
];

const colorMap: Record<string, { border: string; bg: string; text: string; dot: string }> = {
  emerald: { border: 'border-emerald-500/30', bg: 'bg-emerald-500/10', text: 'text-emerald-400', dot: 'bg-emerald-500' },
  blue:    { border: 'border-blue-500/30',    bg: 'bg-blue-500/10',    text: 'text-blue-400',    dot: 'bg-blue-500' },
  purple:  { border: 'border-purple-500/30',  bg: 'bg-purple-500/10',  text: 'text-purple-400',  dot: 'bg-purple-500' },
  amber:   { border: 'border-amber-500/30',   bg: 'bg-amber-500/10',   text: 'text-amber-400',   dot: 'bg-amber-500' },
  rose:    { border: 'border-rose-500/30',    bg: 'bg-rose-500/10',    text: 'text-rose-400',    dot: 'bg-rose-500' },
  cyan:    { border: 'border-cyan-500/30',    bg: 'bg-cyan-500/10',    text: 'text-cyan-400',    dot: 'bg-cyan-500' },
};

const SQLExplorer = () => {
  const [active, setActive] = useState('query');
  const step = SQL_STEPS.find(s => s.id === active)!;
  const c = colorMap[step.color];

  return (
    <div className="space-y-4">
      <div className="text-xs font-bold text-white/40 uppercase tracking-widest">
        SQL Anatomy — Click any step
      </div>

      {/* Step pills */}
      <div className="flex flex-col gap-1.5">
        {SQL_STEPS.map(s => {
          const sc = colorMap[s.color];
          return (
            <button key={s.id} onClick={() => setActive(s.id)}
              className={`text-left px-4 py-2.5 rounded-xl border transition-all flex items-center gap-3 ${
                active === s.id
                  ? `${sc.border} ${sc.bg} ring-1`
                  : 'border-white/5 hover:border-white/10 hover:bg-white/5'
              }`}>
              <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${active === s.id ? sc.dot : 'bg-white/20'}`} />
              <span className={`text-xs font-medium ${active === s.id ? sc.text : 'text-white/40'}`}>
                {s.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Detail pane */}
      <AnimatePresence mode="wait">
        <motion.div key={active}
          initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
          className={`rounded-2xl border ${c.border} overflow-hidden`}>
          <div className={`px-4 py-2.5 ${c.bg} flex items-center gap-2`}>
            <Code2 size={12} className={c.text} />
            <span className={`text-[10px] font-bold uppercase tracking-widest ${c.text}`}>PostgreSQL</span>
          </div>
          <pre className="bg-[#080808] px-5 py-4 text-[10px] font-mono text-emerald-300 leading-relaxed overflow-x-auto whitespace-pre">
            {step.sql}
          </pre>
          <div className="px-5 py-4 border-t border-white/5">
            <p className="text-[11px] text-white/60 leading-relaxed">{step.explain}</p>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

// ─── Comparison table ────────────────────────────────────────────────────────
const COMPARE_ROWS = [
  { metric: 'Setup',        pgvector: 'CREATE EXTENSION',   chroma: 'pip install chromadb', milvus: 'Helm chart / Docker Compose' },
  { metric: 'Max scale',    pgvector: '~50M vectors*',      chroma: '~10M vectors',         milvus: '1B+ vectors' },
  { metric: 'Persistence',  pgvector: 'ACID (WAL)',         chroma: 'SQLite / Parquet',     milvus: 'etcd + S3/MinIO' },
  { metric: 'Metadata filter', pgvector: 'Full SQL WHERE',  chroma: 'Basic key=value',      milvus: 'Expression DSL' },
  { metric: 'Hybrid query', pgvector: '✓ Native SQL JOIN',  chroma: '✗',                    milvus: '✓ Partition + expr' },
  { metric: 'GPU support',  pgvector: '✗',                  chroma: '✗',                    milvus: '✓ (CUDA)' },
  { metric: 'Index types',  pgvector: 'HNSW, IVFFlat',     chroma: 'HNSW only',            milvus: 'HNSW, IVF, DiskANN, SCANN' },
  { metric: 'Language',     pgvector: 'Any SQL client',     chroma: 'Python / JS / Go',     milvus: 'Python / Go / Java / JS' },
  { metric: 'Best for',     pgvector: 'Teams already on Postgres', chroma: 'RAG prototyping', milvus: 'Production at scale' },
];

const CompareTable = () => (
  <div className="space-y-3">
    <div className="text-xs font-bold text-white/40 uppercase tracking-widest">Side-by-side comparison</div>
    <div className="overflow-x-auto rounded-xl border border-white/10">
      <table className="w-full text-[10px]">
        <thead>
          <tr className="border-b border-white/10">
            <th className="text-left px-4 py-3 text-white/30 font-bold uppercase tracking-wider">Metric</th>
            <th className="text-left px-4 py-3 text-blue-400 font-bold uppercase tracking-wider">pgvector</th>
            <th className="text-left px-4 py-3 text-emerald-400 font-bold uppercase tracking-wider">Chroma</th>
            <th className="text-left px-4 py-3 text-purple-400 font-bold uppercase tracking-wider">Milvus</th>
          </tr>
        </thead>
        <tbody>
          {COMPARE_ROWS.map((row, i) => (
            <tr key={row.metric} className={`border-b border-white/5 last:border-0 ${i % 2 === 0 ? 'bg-white/[0.02]' : ''}`}>
              <td className="px-4 py-2.5 text-white/50 font-medium">{row.metric}</td>
              <td className="px-4 py-2.5 text-white/80 font-mono">{row.pgvector}</td>
              <td className="px-4 py-2.5 text-white/60 font-mono">{row.chroma}</td>
              <td className="px-4 py-2.5 text-white/60 font-mono">{row.milvus}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="px-4 py-2 border-t border-white/5 text-[9px] text-white/20">
        * pgvector at ~50M vectors with HNSW on a 64GB RAM machine. Beyond this, query latency grows noticeably.
      </div>
    </div>
  </div>
);

// ─── When to use decision guide ──────────────────────────────────────────────
const DECISION = [
  { icon: <CheckCircle2 size={11} />, color: 'text-emerald-400', text: 'Your team already runs PostgreSQL' },
  { icon: <CheckCircle2 size={11} />, color: 'text-emerald-400', text: 'You need vector + relational data in the same query (JOINs, aggregates)' },
  { icon: <CheckCircle2 size={11} />, color: 'text-emerald-400', text: 'ACID transactions matter (financial, medical)' },
  { icon: <CheckCircle2 size={11} />, color: 'text-emerald-400', text: 'Dataset is under ~50M vectors' },
  { icon: <CheckCircle2 size={11} />, color: 'text-emerald-400', text: 'You want zero extra infrastructure to maintain' },
  { icon: <XCircle size={11} />,      color: 'text-red-400',     text: 'You have > 100M vectors — use Milvus' },
  { icon: <XCircle size={11} />,      color: 'text-red-400',     text: 'You need GPU-accelerated search — use Milvus' },
  { icon: <XCircle size={11} />,      color: 'text-red-400',     text: 'Rapid RAG prototyping with no Postgres — use Chroma' },
];

// ─── Main export ─────────────────────────────────────────────────────────────
export const PgvectorView = () => {
  const [section, setSection] = useState<'sql' | 'compare' | 'when'>('sql');

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start gap-4">
        <div className="p-3 bg-blue-500/20 rounded-xl text-blue-400 mt-1">
          <Database size={28} />
        </div>
        <div>
          <h3 className="text-2xl font-bold">pgvector: When Postgres Is Enough</h3>
          <p className="text-xs text-white/40 uppercase tracking-widest mt-0.5">
            Postgres Extension · HNSW + IVFFlat · Full SQL
          </p>
          <p className="text-sm text-white/60 leading-relaxed mt-3 max-w-2xl">
            pgvector adds a <code className="text-blue-300 bg-white/5 px-1 rounded text-xs">VECTOR(n)</code> column
            type to any existing Postgres table. Your embeddings live beside your relational data —
            no sync, no dual-write, no new infra. For most teams starting with AI features,
            <strong className="text-white/90"> it's the boring, pragmatic default that actually ships</strong>.
          </p>
        </div>
      </div>

      {/* Section tabs */}
      <div className="flex gap-2 border-b border-white/5 pb-0">
        {[
          { id: 'sql', label: 'SQL Anatomy', icon: <Code2 size={12} /> },
          { id: 'compare', label: 'vs. Chroma & Milvus', icon: <Table2 size={12} /> },
          { id: 'when', label: 'When to use', icon: <GitMerge size={12} /> },
        ].map(tab => (
          <button key={tab.id} onClick={() => setSection(tab.id as any)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold border-b-2 transition-all -mb-px ${
              section === tab.id
                ? 'border-blue-500 text-blue-400'
                : 'border-transparent text-white/30 hover:text-white/60'
            }`}>
            {tab.icon}{tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <AnimatePresence mode="wait">
        <motion.div key={section}
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
          className="min-h-[400px]">

          {section === 'sql' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <SQLExplorer />

              {/* Right: managed services + quick stats */}
              <div className="space-y-5">
                <div className="space-y-3">
                  <div className="text-xs font-bold text-white/40 uppercase tracking-widest">
                    Managed options — zero ops
                  </div>
                  {[
                    { name: 'Supabase',  note: 'pgvector pre-installed, generous free tier, edge functions', color: 'emerald' },
                    { name: 'Neon',      note: 'Serverless Postgres, branch-per-PR, cold-start ~100ms',        color: 'blue' },
                    { name: 'AWS Aurora', note: 'pgvector in Aurora PostgreSQL 15.4+, RDS Proxy support',      color: 'amber' },
                    { name: 'Tembo',     note: 'pgvector-optimised Postgres, vector-search stack pre-built',  color: 'purple' },
                  ].map(svc => (
                    <div key={svc.name}
                      className="flex items-start gap-3 bg-white/3 border border-white/5 rounded-xl px-4 py-3">
                      <div className={`w-2 h-2 rounded-full mt-1 flex-shrink-0 bg-${svc.color}-500`} />
                      <div>
                        <div className="text-xs font-bold text-white/80">{svc.name}</div>
                        <div className="text-[10px] text-white/40 leading-snug mt-0.5">{svc.note}</div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="glass-panel p-5 space-y-4">
                  <div className="text-xs font-bold text-white/40 uppercase tracking-widest">
                    Performance at scale
                  </div>
                  {[
                    { label: 'HNSW · 1M vectors · cosine', qps: '~4,000 QPS', latency: '~5ms p99', recall: '98%' },
                    { label: 'HNSW · 10M vectors · cosine', qps: '~1,200 QPS', latency: '~18ms p99', recall: '97%' },
                    { label: 'IVFFlat · 1M vectors · L2',   qps: '~2,500 QPS', latency: '~8ms p99',  recall: '94%' },
                  ].map((b, i) => (
                    <div key={i} className="bg-white/3 border border-white/5 rounded-xl p-3">
                      <div className="text-[10px] font-bold text-white/50 mb-2">{b.label}</div>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { l: 'QPS', v: b.qps, c: 'text-blue-400' },
                          { l: 'p99', v: b.latency, c: 'text-amber-400' },
                          { l: 'Recall', v: b.recall, c: 'text-emerald-400' },
                        ].map(m => (
                          <div key={m.l} className="text-center">
                            <div className="text-[8px] text-white/25 uppercase mb-0.5">{m.l}</div>
                            <div className={`text-[10px] font-bold font-mono ${m.c}`}>{m.v}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                  <p className="text-[9px] text-white/20 italic">
                    Benchmarks on 16-core / 64GB machine. Scale varies by index params and hardware.
                  </p>
                </div>
              </div>
            </div>
          )}

          {section === 'compare' && <CompareTable />}

          {section === 'when' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="space-y-4">
                <div className="text-xs font-bold text-white/40 uppercase tracking-widest">
                  Use pgvector if…
                </div>
                <div className="space-y-2">
                  {DECISION.map((d, i) => (
                    <div key={i} className="flex items-start gap-3 bg-white/3 border border-white/5 rounded-xl px-4 py-3">
                      <span className={`${d.color} flex-shrink-0 mt-0.5`}>{d.icon}</span>
                      <span className="text-xs text-white/60 leading-snug">{d.text}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-5">
                <div className="glass-panel p-5 space-y-4">
                  <div className="text-xs font-bold text-white/40 uppercase tracking-widest">
                    The graduation path
                  </div>
                  <div className="flex flex-col gap-3">
                    {[
                      { stage: 'Prototype', tool: 'Chroma', scale: '< 1M', note: 'Zero setup, Python-first' },
                      { stage: 'Production v1', tool: 'pgvector', scale: '1M–50M', note: 'If you\'re already on Postgres' },
                      { stage: 'Scale-out', tool: 'Milvus', scale: '50M+', note: 'Distributed, GPU, streaming' },
                    ].map((row, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <div className="flex-shrink-0 w-24 text-[9px] text-white/30 uppercase font-bold">{row.stage}</div>
                        <ArrowRight size={10} className="text-white/20 flex-shrink-0" />
                        <div className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2">
                          <div className="flex justify-between items-center">
                            <span className="text-xs font-bold text-white/80">{row.tool}</span>
                            <span className="text-[9px] font-mono text-white/30">{row.scale}</span>
                          </div>
                          <div className="text-[9px] text-white/40 mt-0.5">{row.note}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-blue-500/5 border border-blue-500/10 rounded-xl p-5">
                  <div className="text-xs font-bold text-blue-400 mb-2">The key insight</div>
                  <p className="text-xs text-white/60 leading-relaxed">
                    Most AI features that fail in production fail because of <em>developer complexity</em>,
                    not vector search performance. pgvector lets you ship with one database, one backup strategy,
                    one ORM, and one mental model. You can always migrate to Milvus when you have 50M+ vectors
                    and a team to operate it. You almost certainly don't start there.
                  </p>
                </div>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
