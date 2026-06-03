import React, { useState, useEffect, useRef, useCallback } from 'react';
import { EmbeddingSpace } from './components/EmbeddingSpace';
import { ArchitectureGallery } from './components/ArchitectureGallery';
import { WhichDBView } from './components/views/WhichDBView';
import { getMockEmbedding, VectorNode, EMBEDDING_MAP, bruteForceSearch, hnswSearch, ivfSearch, SearchResult } from './lib/vectorUtils';
import {
  Plus, Search, Info, Github, Cpu, Activity, Zap,
  LayoutTemplate, Target, RotateCcw, Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const CLUSTER_COLORS: Record<string, string> = {
  animals: '#f472b6',   // pink
  fruits:  '#fb923c',   // orange
  tech:    '#60a5fa',   // blue
  space:   '#a78bfa',   // purple
};

const WORD_CLUSTERS: Record<string, string> = {
  cat: 'animals', dog: 'animals', wolf: 'animals',
  lion: 'animals', tiger: 'animals', bear: 'animals',
  apple: 'fruits', orange: 'fruits', banana: 'fruits',
  grape: 'fruits', mango: 'fruits', cherry: 'fruits',
  computer: 'tech', keyboard: 'tech', mouse: 'tech',
  monitor: 'tech', laptop: 'tech', server: 'tech',
  planet: 'space', star: 'space', galaxy: 'space',
  comet: 'space', nebula: 'space', orbit: 'space',
};

const INITIAL_WORDS = Object.keys(WORD_CLUSTERS);
type LabMode = 'embeddings' | 'hnsw' | 'indexing' | 'gallery' | 'matchmaker';
type InputMode = 'add' | 'search';

function App() {
  const [activeLab, setActiveLab] = useState<LabMode>('embeddings');
  const [nodes, setNodes] = useState<VectorNode[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [inputMode, setInputMode] = useState<InputMode>('add');
  const [highlightId, setHighlightId] = useState<string | null>(null);

  // Search state
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [resultIds, setResultIds] = useState<string[]>([]);
  const [searchResult, setSearchResult] = useState<SearchResult | null>(null);
  const [animatedChecks, setAnimatedChecks] = useState(0);
  const [isSearching, setIsSearching] = useState(false);
  const animRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setNodes(INITIAL_WORDS.map(word => ({
      id: Math.random().toString(36).substr(2, 9),
      label: word,
      position: getMockEmbedding(word),
      color: CLUSTER_COLORS[WORD_CLUSTERS[word]] ?? '#10b981',
    })));
  }, []);

  const clearSearch = useCallback(() => {
    if (animRef.current) clearInterval(animRef.current);
    setCheckedIds([]);
    setResultIds([]);
    setSearchResult(null);
    setAnimatedChecks(0);
    setIsSearching(false);
  }, []);

  const handleAddNode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    clearSearch();
    const label = inputValue.trim().toLowerCase();
    const newNode: VectorNode = {
      id: Math.random().toString(36).substr(2, 9),
      label,
      position: getMockEmbedding(label),
      color: CLUSTER_COLORS[WORD_CLUSTERS[label]] ?? '#10b981',
    };
    setNodes(prev => [...prev, newNode]);
    setHighlightId(newNode.id);
    setInputValue('');
    setTimeout(() => setHighlightId(null), 3000);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || nodes.length === 0) return;
    clearSearch();
    setIsSearching(true);

    const queryPos = getMockEmbedding(inputValue.trim());
    let result: SearchResult;
    if (activeLab === 'embeddings') result = bruteForceSearch(queryPos, nodes, 3);
    else if (activeLab === 'hnsw') result = hnswSearch(queryPos, nodes, 3);
    else result = ivfSearch(queryPos, nodes, 3);

    setSearchResult(result);

    // Animate distance checks one-by-one
    let i = 0;
    const interval = 800 / Math.max(result.checkedIds.length, 1);
    animRef.current = setInterval(() => {
      i++;
      setCheckedIds(result.checkedIds.slice(0, i));
      setAnimatedChecks(i);
      if (i >= result.checkedIds.length) {
        clearInterval(animRef.current!);
        setResultIds(result.topK.map(n => n.id));
        setIsSearching(false);
      }
    }, Math.max(interval, 40));
  };

  const handleSubmit = (e: React.FormEvent) => {
    if (inputMode === 'add') handleAddNode(e);
    else handleSearch(e);
  };

  const labLabel: Record<LabMode, string> = {
    embeddings:  'Lab 01: The Embedding Space',
    hnsw:        'Lab 02: HNSW Graph Layers',
    indexing:    'Lab 03: IVF Indexing',
    gallery:     'Architecture Showcase',
    matchmaker:  'Which Vector DB?',
  };

  const labDescription: Partial<Record<LabMode, string>> = {
    embeddings: 'Words become points in 3D space. Semantic similarity = physical proximity. Add concepts and watch them self-organise.',
    hnsw: 'HNSW builds a multi-layer graph. Blue Layer 2 = sparse highway connections. White Layer 0 = dense local neighbourhood. Search enters at the top and descends.',
    indexing: 'IVF partitions the space into clusters. At query time only the nearest clusters are searched — skipping the rest entirely.',
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden font-sans selection:bg-primary/30">
      {/* Header */}
      <header className="flex items-center justify-between px-8 py-4 border-b border-white/10 glass-panel z-10 mx-4 mt-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
            <Cpu className="text-white" size={22} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">Vector Verse</h1>
            <p className="text-xs text-white/40">{labLabel[activeLab]}</p>
          </div>
        </div>

        <nav className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10">
          {(['embeddings', 'hnsw', 'indexing'] as LabMode[]).map(lab => (
            <button key={lab} onClick={() => { setActiveLab(lab); clearSearch(); }}
              className={`px-4 py-2 rounded-lg text-[10px] uppercase tracking-wider font-bold transition-all ${activeLab === lab ? 'bg-primary text-white shadow-lg' : 'text-white/40 hover:text-white hover:bg-white/5'}`}>
              {lab === 'embeddings' ? 'Embeddings' : lab === 'hnsw' ? 'HNSW' : 'IVF'}
            </button>
          ))}
          <div className="w-px h-4 bg-white/10 mx-1" />
          <button onClick={() => setActiveLab('gallery')}
            className={`px-4 py-2 rounded-lg text-[10px] uppercase tracking-wider font-bold transition-all flex items-center gap-2 ${activeLab === 'gallery' ? 'bg-secondary text-white shadow-lg' : 'text-white/40 hover:text-white hover:bg-white/5'}`}>
            <LayoutTemplate size={13} /> Showcase
          </button>
          <button onClick={() => { setActiveLab('matchmaker'); clearSearch(); }}
            className={`px-4 py-2 rounded-lg text-[10px] uppercase tracking-wider font-bold transition-all flex items-center gap-2 ${activeLab === 'matchmaker' ? 'bg-amber-500 text-black shadow-lg' : 'text-white/40 hover:text-white hover:bg-white/5'}`}>
            <Sparkles size={13} /> Which DB?
          </button>
        </nav>

        <a href="https://github.com" target="_blank" rel="noreferrer"
          className="p-2 hover:bg-white/5 rounded-full transition-colors border border-white/10">
          <Github size={20} />
        </a>
      </header>

      {/* Main */}
      <main className="flex-1 relative overflow-hidden">
        <AnimatePresence mode="wait">
          {activeLab !== 'gallery' && activeLab !== 'matchmaker' ? (
            <motion.div key="space" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full h-full">
              <EmbeddingSpace nodes={nodes} highlightId={highlightId} mode={activeLab as any}
                checkedIds={checkedIds} resultIds={resultIds}
                searchPath={activeLab === 'hnsw' ? (searchResult?.searchPath ?? []) : []} />
            </motion.div>
          ) : activeLab === 'matchmaker' ? (
            <motion.div key="matchmaker" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
              className="w-full h-full overflow-y-auto p-8 flex justify-center">
              <WhichDBView />
            </motion.div>
          ) : (
            <motion.div key="gallery" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="w-full h-full p-8">
              <ArchitectureGallery />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Floating UI — only for canvas labs */}
        {activeLab !== 'gallery' && activeLab !== 'matchmaker' && (
          <>
            {/* HNSW layer legend — only shown after a search */}
            {activeLab === 'hnsw' && searchResult && (
              <div className="absolute top-8 right-8 pointer-events-none">
                <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }}
                  className="glass-panel p-4 space-y-2">
                  <div className="text-[9px] font-bold text-white/30 uppercase tracking-widest mb-3">HNSW Descent Trail</div>
                  {[
                    { color: '#3b82f6', label: 'Layer 2', sub: 'Entry · Highway connections' },
                    { color: '#8b5cf6', label: 'Layer 1', sub: 'Mid-range links' },
                    { color: '#ffffff', label: 'Layer 0', sub: 'Dense neighbourhood' },
                  ].map(item => (
                    <div key={item.label} className="flex items-center gap-2.5">
                      <div className="w-3 h-0.5 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                      <div>
                        <span className="text-[10px] font-bold" style={{ color: item.color }}>{item.label}</span>
                        <span className="text-[9px] text-white/30 ml-1.5">{item.sub}</span>
                      </div>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-white/5 text-[9px] text-white/25">
                    Bright edge = algorithm's chosen path<br />
                    Faint edge = explored but not taken
                  </div>
                </motion.div>
              </div>
            )}
            {/* Left panel: info + input */}
            <div className="absolute top-8 left-8 w-80 flex flex-col gap-3 pointer-events-none">
              <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                className="glass-panel p-5 pointer-events-auto">
                <h3 className="text-xs font-bold mb-2 flex items-center gap-2 text-white/60 uppercase tracking-widest">
                  <Info size={12} className="text-primary" /> About this lab
                </h3>
                <p className="text-xs text-white/60 leading-relaxed">{labDescription[activeLab]}</p>
              </motion.div>

              <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 }}
                className="glass-panel p-4 pointer-events-auto space-y-3">

                {/* Mode toggle */}
                <div className="flex rounded-lg overflow-hidden border border-white/10 text-[10px] font-bold uppercase tracking-wider">
                  <button onClick={() => setInputMode('add')}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 transition-all ${inputMode === 'add' ? 'bg-primary text-white' : 'text-white/30 hover:text-white/60'}`}>
                    <Plus size={11} /> Add
                  </button>
                  <button onClick={() => setInputMode('search')}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 transition-all ${inputMode === 'search' ? 'bg-amber-500 text-black' : 'text-white/30 hover:text-white/60'}`}>
                    <Target size={11} /> Search
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="flex gap-2">
                  <div className="relative flex-1">
                    {inputMode === 'add'
                      ? <Plus className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" size={14} />
                      : <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-amber-400/60" size={14} />
                    }
                    <input type="text" value={inputValue} onChange={e => setInputValue(e.target.value)}
                      placeholder={inputMode === 'add' ? 'Add a concept…' : 'Query the space…'}
                      className={`w-full bg-white/5 border rounded-lg py-2 pl-9 pr-3 text-sm focus:outline-none transition-colors ${inputMode === 'search' ? 'border-amber-500/30 focus:border-amber-500/60' : 'border-white/10 focus:border-primary/50'}`} />
                  </div>
                  <button type="submit" disabled={isSearching}
                    className={`p-2 rounded-lg transition-all active:scale-95 disabled:opacity-50 ${inputMode === 'add' ? 'bg-primary hover:bg-primary/80 text-white' : 'bg-amber-500 hover:bg-amber-400 text-black'}`}>
                    {inputMode === 'add' ? <Plus size={18} /> : <Search size={18} />}
                  </button>
                </form>

                {inputMode === 'search' && (
                  <p className="text-[10px] text-amber-400/60 italic">
                    Try "lion" — see which nodes get checked vs returned
                  </p>
                )}
              </motion.div>

              {/* Search results panel */}
              <AnimatePresence>
                {searchResult && (
                  <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="glass-panel p-4 pointer-events-auto space-y-3 border border-amber-500/20">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400">Search Results</span>
                      <button onClick={clearSearch} className="text-white/30 hover:text-white/60 transition-colors">
                        <RotateCcw size={12} />
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {searchResult.topK.map((n, i) => (
                        <div key={n.id} className="flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 rounded-lg px-3 py-2">
                          <span className="text-[10px] font-mono text-amber-400/60">#{i + 1}</span>
                          <span className="text-xs font-bold flex-1">{n.label}</span>
                          <div className="w-2 h-2 rounded-full bg-amber-400" />
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Right panel: stats */}
            <div className="absolute bottom-8 right-8 w-72 pointer-events-none">
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                className="glass-panel p-4 pointer-events-auto space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-white/40 uppercase tracking-wider">Search Engine</span>
                  <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${isSearching ? 'bg-amber-500/20 text-amber-400 animate-pulse' : 'bg-accent/20 text-accent'}`}>
                    {isSearching ? 'Scanning…' : activeLab === 'embeddings' ? 'Brute Force' : activeLab === 'hnsw' ? 'HNSW' : 'IVF'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white/5 p-3 rounded-xl border border-white/5">
                    <div className="text-[9px] text-white/30 mb-1 flex items-center gap-1 uppercase"><Activity size={9} /> Latency</div>
                    <div className="text-lg font-mono font-bold">
                      {searchResult ? `${searchResult.latencyMs}ms` : '—'}
                    </div>
                  </div>
                  <div className="bg-white/5 p-3 rounded-xl border border-white/5">
                    <div className="text-[9px] text-white/30 mb-1 flex items-center gap-1 uppercase"><Zap size={9} /> Dist. Checks</div>
                    <motion.div className="text-lg font-mono font-bold text-primary"
                      key={animatedChecks}
                      animate={{ scale: [1.15, 1] }}
                      transition={{ duration: 0.1 }}>
                      {animatedChecks > 0 ? animatedChecks : nodes.length > 0 ? nodes.length : '—'}
                    </motion.div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-white/40 uppercase tracking-wider">Recall</span>
                    <span className="font-mono font-bold">{searchResult?.recall ?? (activeLab === 'embeddings' ? '100%' : activeLab === 'hnsw' ? '98.5%' : '94%')}</span>
                  </div>
                  <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                    <motion.div className="h-full bg-accent rounded-full"
                      animate={{ width: searchResult?.recall ?? (activeLab === 'embeddings' ? '100%' : activeLab === 'hnsw' ? '98.5%' : '94%') }} />
                  </div>
                </div>

                <div className="pt-2 border-t border-white/5 text-[9px] text-white/25 font-mono">
                  {nodes.length} vectors indexed · {activeLab === 'embeddings' ? 'O(N)' : activeLab === 'hnsw' ? 'O(log N)' : 'O(N/nlist)'} complexity
                </div>
              </motion.div>
            </div>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="px-8 py-3 bg-surface/50 border-t border-white/5 flex items-center justify-between text-[9px] text-white/25 uppercase tracking-[0.15em] font-bold">
        <div className="flex gap-8">
          <span className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-primary" /> Cosine Distance</span>
          <span className="flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-secondary" /> 1536-D Embeddings</span>
        </div>
        <div className="flex gap-6 items-center">
          <a href="https://vector-verse-coral.vercel.app" className="text-primary/40 hover:text-primary/70 transition-colors normal-case tracking-normal">vector-verse-coral.vercel.app</a>
          <div className="w-px h-3 bg-white/10" />
          <span>© 2026</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
