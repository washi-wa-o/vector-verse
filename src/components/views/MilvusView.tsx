import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Network, Share2, Search, Save, Settings, Database, Gauge, Cloud, CheckCircle2, Code2, ArrowDown } from 'lucide-react';

const LAYERS = [
  {
    id: 'access',
    label: 'Access Layer',
    nodes: [{ name: 'SDKs', sub: 'Python / Go / Java / Node' }, { name: 'REST API', sub: 'gRPC + HTTP/2' }],
    color: 'blue',
  },
  {
    id: 'coord',
    label: 'Coordinator Layer',
    nodes: [{ name: 'Root Coord', sub: 'DDL + schema management' }, { name: 'Query Coord', sub: 'Query routing + load balance' }, { name: 'Data Coord', sub: 'Segment allocation + flush' }],
    color: 'purple',
  },
  {
    id: 'worker',
    label: 'Worker Layer',
    nodes: [{ name: 'Query Nodes', sub: 'Stateless ANN search workers' }, { name: 'Data Nodes', sub: 'WAL flush + segment build' }, { name: 'Index Nodes', sub: 'Async offline index build' }],
    color: 'amber',
  },
  {
    id: 'storage',
    label: 'Storage Layer',
    nodes: [{ name: 'etcd', sub: 'Metadata + service discovery' }, { name: 'Pulsar / Kafka', sub: 'Streaming WAL + message bus' }, { name: 'S3 / MinIO', sub: 'Persistent segment + index files' }],
    color: 'emerald',
  },
];

const colorMap: Record<string, string> = {
  blue: 'border-blue-500/30 bg-blue-500/10 text-blue-400',
  purple: 'border-purple-500/30 bg-purple-500/10 text-purple-400',
  amber: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
  emerald: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400',
};

const ArchDiagram = () => {
  const [activeLayer, setActiveLayer] = useState<string | null>(null);

  return (
    <div className="space-y-2">
      <div className="text-xs font-bold text-white/40 uppercase tracking-widest mb-3">Disaggregated Architecture</div>
      {LAYERS.map((layer, i) => (
        <div key={layer.id}>
          <button onClick={() => setActiveLayer(activeLayer === layer.id ? null : layer.id)}
            className={`w-full text-left px-4 py-2.5 rounded-xl border transition-all flex items-center justify-between ${activeLayer === layer.id ? colorMap[layer.color] + ' ring-1' : 'border-white/5 hover:border-white/10 hover:bg-white/5'}`}>
            <span className="text-xs font-bold">{layer.label}</span>
            <span className={`text-[9px] font-mono px-2 py-0.5 rounded uppercase ${colorMap[layer.color]}`}>
              {layer.nodes.length} {layer.nodes.length === 1 ? 'node' : 'nodes'}
            </span>
          </button>

          <AnimatePresence>
            {activeLayer === layer.id && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden">
                <div className="grid grid-cols-3 gap-2 mt-2 mb-1 px-1">
                  {layer.nodes.map((n, j) => (
                    <div key={j} className={`p-3 rounded-xl border ${colorMap[layer.color]} bg-opacity-5`}>
                      <div className="text-[10px] font-bold">{n.name}</div>
                      <div className="text-[9px] text-white/40 mt-0.5 leading-snug">{n.sub}</div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {i < LAYERS.length - 1 && (
            <div className="flex justify-center py-0.5">
              <ArrowDown size={12} className="text-white/15" />
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

const QueryAnimation = () => {
  return (
    <div className="glass-panel p-5 space-y-4">
      <div className="text-xs font-bold text-white/40 uppercase tracking-widest">Query Execution Flow</div>
      <div className="flex flex-col items-center gap-3">
        {[
          { icon: <Search size={14} />, label: 'SDK Query', sub: 'query_vectors = embed("What is HNSW?")', color: 'blue' },
          { icon: <Share2 size={14} />, label: 'Proxy + QueryCoord', sub: 'Route to N Query Nodes based on segment map', color: 'purple' },
          { icon: <Network size={14} />, label: 'Query Nodes (Parallel)', sub: 'Each shard searched independently via HNSW/IVF', color: 'amber' },
          { icon: <Gauge size={14} />, label: 'Reduce + Return', sub: 'Top-K merged, ranked, returned via gRPC', color: 'emerald' },
        ].map((step, i) => (
          <motion.div key={i}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.15 }}
            className="w-full flex items-center gap-3 bg-white/3 border border-white/5 rounded-xl px-4 py-3">
            <div className={`p-2 rounded-lg ${colorMap[step.color]} flex-shrink-0`}>{step.icon}</div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-white/80">{step.label}</div>
              <div className="text-[10px] text-white/40 font-mono truncate">{step.sub}</div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export const MilvusView = () => {
  return (
    <div className="space-y-8">
      <div className="flex items-start gap-4">
        <div className="p-3 bg-purple-500/20 rounded-xl text-purple-400 mt-1"><Network size={28} /></div>
        <div>
          <h3 className="text-2xl font-bold">Milvus: The Cloud-Native Titan</h3>
          <p className="text-xs text-white/40 uppercase tracking-widest mt-0.5">Enterprise Distributed DB · Kubernetes Native</p>
          <p className="text-sm text-white/60 leading-relaxed mt-3 max-w-2xl">
            Milvus separates <strong className="text-white/90">storage from compute</strong>. Query Nodes, Data Nodes,
            and Index Nodes scale independently — meaning you can handle traffic spikes by adding Query Nodes
            without touching your data layer. Built for 1B+ vector production workloads.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <ArchDiagram />

          {/* Code */}
          <div className="glass-panel p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-white/40 uppercase tracking-widest">
              <Code2 size={12} /> Collection + Hybrid Search
            </div>
            <div className="bg-[#0d0d0d] rounded-xl p-4 font-mono text-[10px] text-purple-300 border border-white/5 whitespace-pre leading-relaxed overflow-x-auto">
{`from pymilvus import MilvusClient, DataType

client = MilvusClient("http://localhost:19530")

schema = client.create_schema()
schema.add_field("id", DataType.INT64, is_primary=True)
schema.add_field("title", DataType.VARCHAR, max_length=512)
schema.add_field("embedding", DataType.FLOAT_VECTOR, dim=1536)

index_params = client.prepare_index_params()
index_params.add_index("embedding",
    index_type="HNSW", metric_type="COSINE",
    params={"M": 16, "efConstruction": 200})

client.create_collection("research_papers",
    schema=schema, index_params=index_params)

results = client.search("research_papers",
    data=[query_vec], anns_field="embedding",
    search_params={"ef": 64}, limit=10,
    filter='title like "HNSW%"',
    output_fields=["title"])`}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <QueryAnimation />

          {/* Benchmark panel */}
          <div className="glass-panel p-5 space-y-3">
            <div className="text-xs font-bold text-white/40 uppercase tracking-widest">Performance Benchmarks</div>
            <div className="space-y-3">
              {[
                { label: 'SIFT1B · HNSW · Recall@10', qps: '12,000 QPS', recall: '99.1%', latency: '8ms p99' },
                { label: 'GIST1M · IVF_PQ · 1 Node', qps: '45,000 QPS', recall: '94.3%', latency: '3ms p99' },
                { label: 'Deep100M · DiskANN · SSD', qps: '8,000 QPS', recall: '97.8%', latency: '12ms p99' },
              ].map((b, i) => (
                <div key={i} className="bg-white/3 border border-white/5 rounded-xl p-4">
                  <div className="text-[10px] font-bold text-white/60 mb-2">{b.label}</div>
                  <div className="grid grid-cols-3 gap-2">
                    {[{ l: 'QPS', v: b.qps, c: 'text-purple-400' }, { l: 'Recall', v: b.recall, c: 'text-emerald-400' }, { l: 'Latency', v: b.latency, c: 'text-amber-400' }].map((m, j) => (
                      <div key={j} className="text-center">
                        <div className="text-[8px] text-white/30 uppercase mb-0.5">{m.l}</div>
                        <div className={`text-[10px] font-bold font-mono ${m.c}`}>{m.v}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* When to use */}
          <div className="bg-purple-500/5 border border-purple-500/10 rounded-xl p-4">
            <div className="text-[9px] font-bold text-purple-400 uppercase tracking-widest mb-3">When to choose Milvus</div>
            {[
              'You need > 10M vectors',
              'Multi-tenant SaaS with isolated namespaces',
              'Mixed vector + scalar (hybrid) queries',
              'Need streaming ingestion (Kafka / Pulsar)',
              'Cloud-native horizontal scaling on K8s',
            ].map((point, i) => (
              <div key={i} className="flex items-start gap-2 text-[10px] text-white/50 mb-1.5">
                <CheckCircle2 size={10} className="text-purple-400 flex-shrink-0 mt-0.5" />{point}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
