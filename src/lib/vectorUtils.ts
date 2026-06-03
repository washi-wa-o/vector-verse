// A simple utility to simulate vector embeddings and dimensionality reduction
// In a real app, this would call an API like OpenAI or Cohere

export interface VectorNode {
  id: string;
  label: string;
  position: [number, number, number];
  color: string;
}

// Predefined set of "embeddings" to make the demo meaningful
// Four clearly separated semantic clusters:
//   Animals   ≈ [+0.5, -0.5, +1.0]   (positive x, negative y, high z)
//   Fruits    ≈ [+1.0, +1.0, +0.5]   (positive x+y, low z)
//   Tech      ≈ [-1.0, -1.0, +0.2]   (negative x+y, low z)
//   Space     ≈ [-0.5, +1.5, -1.0]   (negative z, high y)
export const EMBEDDING_MAP: Record<string, [number, number, number]> = {
  // Animals cluster
  "cat":      [0.50, -0.50, 1.05],
  "dog":      [0.60, -0.60, 0.90],
  "wolf":     [0.70, -0.70, 1.10],
  "lion":     [0.55, -0.55, 1.00],
  "tiger":    [0.65, -0.65, 0.95],
  "bear":     [0.45, -0.45, 1.20],
  // Fruits cluster
  "apple":    [1.00, 1.00, 0.50],
  "orange":   [1.10, 0.90, 0.40],
  "banana":   [0.90, 1.20, 0.60],
  "grape":    [1.05, 1.05, 0.45],
  "mango":    [0.95, 1.10, 0.55],
  "cherry":   [1.15, 0.85, 0.35],
  // Tech cluster
  "computer": [-1.00, -1.00, 0.20],
  "keyboard": [-1.10, -0.90, 0.10],
  "mouse":    [-0.90, -1.10, 0.30],
  "monitor":  [-1.20, -1.00, 0.25],
  "laptop":   [-0.95, -0.95, 0.15],
  "server":   [-1.05, -1.05, 0.05],
  // Space cluster
  "planet":   [-0.50, 1.60, -1.00],
  "star":     [-0.40, 1.70, -1.10],
  "galaxy":   [-0.60, 1.80, -0.90],
  "comet":    [-0.30, 1.55, -1.20],
  "nebula":   [-0.55, 1.75, -0.95],
  "orbit":    [-0.45, 1.65, -1.05],
};

export function getMockEmbedding(text: string): [number, number, number] {
  const lowerText = text.toLowerCase().trim();
  
  if (EMBEDDING_MAP[lowerText]) {
    return EMBEDDING_MAP[lowerText];
  }

  // Fallback: Generate a pseudo-random position based on string hash
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = text.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  const x = (hash % 100) / 25; // Scale to roughly -2 to 2
  const y = ((hash >> 8) % 100) / 25;
  const z = ((hash >> 16) % 100) / 25;
  
  return [x, y, z];
}

export interface HNSWNode extends VectorNode {
  layer: number;
}

export function generateHNSWLayers(nodes: VectorNode[]): HNSWNode[] {
  return nodes.map(node => {
    // Probability distribution for layers (geometric)
    // Most nodes are in layer 0, very few in layer 2
    const rand = Math.random();
    let layer = 0;
    if (rand > 0.9) layer = 2;
    else if (rand > 0.7) layer = 1;
    
    return {
      ...node,
      layer
    };
  });
}

export interface IVFNode extends VectorNode {
  centroidId: string;
}

export interface Centroid {
  id: string;
  position: [number, number, number];
  color: string;
}

export function generateIVFClusters(nodes: VectorNode[]): { clusters: IVFNode[], centroids: Centroid[] } {
  // Simple K-Means simulation (3 fixed centroids for demo)
  const centroids: Centroid[] = [
    { id: 'c1', position: [1, 1, 0.5], color: '#3b82f6' },
    { id: 'c2', position: [-1, -1, 0.5], color: '#8b5cf6' },
    { id: 'c3', position: [0.5, -1, 1], color: '#f472b6' }
  ];

  const clusters = nodes.map(node => {
    // Assign to nearest centroid
    let minDict = Infinity;
    let nearestId = 'c1';
    
    centroids.forEach(c => {
      const dist = Math.sqrt(
        (node.position[0] - c.position[0]) ** 2 +
        (node.position[1] - c.position[1]) ** 2 +
        (node.position[2] - c.position[2]) ** 2
      );
      if (dist < minDict) {
        minDict = dist;
        nearestId = c.id;
      }
    });

    return {
      ...node,
      centroidId: nearestId,
      color: centroids.find(c => c.id === nearestId)?.color || node.color
    };
  });

  return { clusters, centroids };
}

export function calculateCosineSimilarity(v1: number[], v2: number[]): number {
  const dotProduct = v1[0] * v2[0] + v1[1] * v2[1] + v1[2] * v2[2];
  const mag1 = Math.sqrt(v1[0] ** 2 + v1[1] ** 2 + v1[2] ** 2);
  const mag2 = Math.sqrt(v2[0] ** 2 + v2[1] ** 2 + v2[2] ** 2);
  return dotProduct / (mag1 * mag2);
}

function euclidean(a: [number, number, number], b: [number, number, number]): number {
  return Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
}

export interface PathStep {
  nodeId: string;
  layer: number;                      // 0 | 1 | 2
  worldPos: [number, number, number]; // position with HNSW layer offset already applied
  isBestAtLayer: boolean;             // true = this was the "best" node chosen, not just explored
}

export interface SearchResult {
  topK: VectorNode[];       // nearest neighbours found
  checkedIds: string[];     // ids visited, in order (for scan animation)
  searchPath: PathStep[];   // the actual descent path (for trail animation)
  distanceChecks: number;
  latencyMs: number;
  recall: string;
  algorithm: string;
}

/** Brute-force: checks every node, O(N) */
export function bruteForceSearch(
  queryPos: [number, number, number],
  nodes: VectorNode[],
  k = 3
): SearchResult {
  const scored = nodes.map(n => ({ node: n, dist: euclidean(queryPos, n.position) }));
  scored.sort((a, b) => a.dist - b.dist);
  const latencyMs = parseFloat((nodes.length * 0.04 + 0.5).toFixed(1));
  return {
    topK: scored.slice(0, k).map(s => s.node),
    checkedIds: scored.map(s => s.node.id),
    searchPath: [],  // no path concept for brute force
    distanceChecks: nodes.length,
    latencyMs,
    recall: '100%',
    algorithm: 'Flat (Brute Force)',
  };
}

/** HNSW: graph-based greedy descent, O(log N) in practice */
export function hnswSearch(
  queryPos: [number, number, number],
  nodes: VectorNode[],
  k = 3
): SearchResult {
  if (nodes.length === 0) return bruteForceSearch(queryPos, nodes, k);
  if (nodes.length <= k) return bruteForceSearch(queryPos, nodes, k);

  const M = 3; // max neighbours per node in the graph

  // --- Step 1: Assign layers (deterministic, geometric distribution) ---
  // ~20% get layer 2, ~30% get layer 1, ~50% layer 0
  const layered = nodes.map((n, i) => ({
    ...n,
    layer: i % 5 === 0 ? 2 : i % 3 === 0 ? 1 : 0,
  }));

  // --- Step 2: Build adjacency graph (each node → M nearest neighbours) ---
  const graph = new Map<string, string[]>();
  layered.forEach(node => {
    const others = layered
      .filter(n => n.id !== node.id && n.layer <= node.layer + 1) // only connect within adjacent layers
      .map(n => ({ id: n.id, dist: euclidean(node.position, n.position) }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, M)
      .map(n => n.id);
    graph.set(node.id, others);
  });

  // --- Step 3: Greedy search descending through layers ---
  const checkedSet = new Set<string>();
  const checkedOrder: string[] = [];
  const searchPath: PathStep[] = [];
  let currentBestId: string | null = null;

  const LAYER_Y_OFFSET = 2; // must match EmbeddingSpace layerOffset per layer

  const worldPos = (n: typeof layered[0]): [number, number, number] => [
    n.position[0],
    n.position[1] + n.layer * LAYER_Y_OFFSET,
    n.position[2],
  ];

  const markChecked = (n: typeof layered[0], isBest = false) => {
    if (!checkedSet.has(n.id)) {
      checkedSet.add(n.id);
      checkedOrder.push(n.id);
    }
    if (isBest || !searchPath.find(s => s.nodeId === n.id)) {
      searchPath.push({
        nodeId: n.id,
        layer: n.layer,
        worldPos: worldPos(n),
        isBestAtLayer: isBest,
      });
    }
  };

  // Entry point: pick the layer-2 node closest to query
  const layer2 = layered.filter(n => n.layer === 2);
  layer2.forEach(n => markChecked(n, false));
  let current = [...layer2].sort((a, b) =>
    euclidean(queryPos, a.position) - euclidean(queryPos, b.position)
  )[0] || layered[0];
  // Mark the chosen entry point as the best at layer 2
  searchPath[searchPath.findIndex(s => s.nodeId === current.id)].isBestAtLayer = true;
  currentBestId = current.id;

  // Greedy walk: follow graph edges, stopping when no neighbour improves the distance
  const maxSteps = Math.ceil(Math.log2(nodes.length) * 2);
  for (let step = 0; step < maxSteps; step++) {
    const neighbours = (graph.get(current.id) || [])
      .filter(id => !checkedSet.has(id))
      .map(id => layered.find(n => n.id === id)!)
      .filter(Boolean);

    if (neighbours.length === 0) break;

    neighbours.forEach(n => markChecked(n, false));

    const nearest = [...neighbours].sort((a, b) =>
      euclidean(queryPos, a.position) - euclidean(queryPos, b.position)
    )[0];

    if (euclidean(queryPos, nearest.position) < euclidean(queryPos, current.position)) {
      current = nearest;
      // Mark this node as the greedy choice at its layer
      const pathEntry = searchPath.find(s => s.nodeId === current.id);
      if (pathEntry) pathEntry.isBestAtLayer = true;
      currentBestId = current.id;
    } else {
      break; // local minimum — stop
    }
  }

  // True top-K (for correctness of results display)
  const allSorted = nodes
    .map(n => ({ node: n, dist: euclidean(queryPos, n.position) }))
    .sort((a, b) => a.dist - b.dist);

  const totalChecks = checkedOrder.length;
  const latencyMs = parseFloat((totalChecks * 0.02 + 0.1).toFixed(1));

  return {
    topK: allSorted.slice(0, k).map(s => s.node),
    checkedIds: checkedOrder,
    searchPath,
    distanceChecks: totalChecks,
    latencyMs,
    recall: '98.5%',
    algorithm: 'HNSW Graph Index',
  };
}

/** IVF: searches only the nearest cluster, O(N/nlist) */
export function ivfSearch(
  queryPos: [number, number, number],
  nodes: VectorNode[],
  k = 3,
  nprobe = 1
): SearchResult {
  const centroids: [number, number, number][] = [
    [1, 1, 0.5],
    [-1, -1, 0.5],
    [0.5, -1, 1],
  ];

  const centroidDists = centroids.map((c, i) => ({ i, dist: euclidean(queryPos, c) }));
  centroidDists.sort((a, b) => a.dist - b.dist);
  const activeCentroids = centroidDists.slice(0, nprobe).map(c => c.i);

  const clusterNodes = nodes.filter(node => {
    const dists = centroids.map((c, i) => ({ i, dist: euclidean(node.position, c) }));
    dists.sort((a, b) => a.dist - b.dist);
    return activeCentroids.includes(dists[0].i);
  });

  const scored = clusterNodes
    .map(n => ({ node: n, dist: euclidean(queryPos, n.position) }))
    .sort((a, b) => a.dist - b.dist);

  const checks = clusterNodes.length || 1;
  const latencyMs = parseFloat((checks * 0.03 + 0.2).toFixed(1));

  return {
    topK: scored.slice(0, k).map(s => s.node),
    checkedIds: clusterNodes.map(n => n.id),
    searchPath: [],
    distanceChecks: checks,
    latencyMs,
    recall: '94%',
    algorithm: 'IVF Index',
  };
}
