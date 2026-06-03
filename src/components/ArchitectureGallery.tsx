import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FAISSView } from './views/FAISSView';
import { ChromaView } from './views/ChromaView';
import { MilvusView } from './views/MilvusView';
import { PgvectorView } from './views/PgvectorView';

const TABS = [
  { id: 'faiss',    label: 'FAISS',    desc: 'C++ Library · Research & Embedded',       active: 'bg-blue-500/10 border-blue-500/30 ring-blue-500/20 text-blue-400 text-white/80' },
  { id: 'chroma',   label: 'Chroma',   desc: 'Embedded DB · RAG & Prototyping',           active: 'bg-emerald-500/10 border-emerald-500/30 ring-emerald-500/20 text-emerald-400 text-white/80' },
  { id: 'milvus',   label: 'Milvus',   desc: 'Distributed DB · Production Scale',         active: 'bg-purple-500/10 border-purple-500/30 ring-purple-500/20 text-purple-400 text-white/80' },
  { id: 'pgvector', label: 'pgvector', desc: 'Postgres Extension · SQL + Vectors',         active: 'bg-blue-400/10 border-blue-400/30 ring-blue-400/20 text-blue-300 text-white/80' },
];

export const ArchitectureGallery = () => {
  const [activeTab, setActiveTab] = useState<'faiss' | 'chroma' | 'milvus' | 'pgvector'>('faiss');

  const tab = TABS.find(t => t.id === activeTab)!;
  const [bg, border, ring, accent] = tab.active.split(' ');

  return (
    <div className="h-full flex flex-col gap-6 max-w-7xl mx-auto py-2 overflow-y-auto">
      {/* Tab Selector */}
      <div className="flex gap-3 sticky top-0 z-20 pb-4 bg-[#050505]/80 backdrop-blur-md border-b border-white/5">
        {TABS.map(t => {
          const isActive = activeTab === t.id;
          const [tabBg, tabBorder, tabRing, tabAccent] = t.active.split(' ');
          return (
            <button key={t.id} onClick={() => setActiveTab(t.id as any)}
              className={`flex-1 text-left p-5 rounded-2xl border transition-all duration-200 ${isActive ? `${tabBg} ${tabBorder} ring-1 ${tabRing}` : 'border-white/5 hover:border-white/10 hover:bg-white/5'}`}>
              <div className={`text-sm font-bold mb-1 ${isActive ? tabAccent : 'text-white/40'}`}>{t.label}</div>
              <div className="text-[10px] text-white/30 font-medium">{t.desc}</div>
            </button>
          );
        })}
      </div>

      {/* View */}
      <AnimatePresence mode="wait">
        <motion.div key={activeTab}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.3 }}
          className="flex-1 pb-8">
          {activeTab === 'faiss'    && <FAISSView />}
          {activeTab === 'chroma'   && <ChromaView />}
          {activeTab === 'milvus'   && <MilvusView />}
          {activeTab === 'pgvector' && <PgvectorView />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
