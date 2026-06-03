import React, { useRef, useMemo, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text, Float } from '@react-three/drei';
import * as THREE from 'three';
import {
  VectorNode, HNSWNode, PathStep,
  generateHNSWLayers, generateIVFClusters, Centroid
} from '../lib/vectorUtils';

interface EmbeddingSpaceProps {
  nodes: VectorNode[];
  highlightId?: string | null;
  mode: 'embeddings' | 'hnsw' | 'indexing';
  checkedIds?: string[];
  resultIds?: string[];
  searchPath?: PathStep[];
}

// ─── Scan ring (amber) — flashes on checked nodes ───────────────────────────
const ScanRing = ({ position }: { position: [number, number, number] }) => {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    ref.current.scale.setScalar(1 + Math.sin(t * 8) * 0.15);
    (ref.current.material as THREE.MeshStandardMaterial).opacity = 0.4 + Math.sin(t * 8) * 0.3;
  });
  return (
    <mesh ref={ref} position={position}>
      <ringGeometry args={[0.1, 0.13, 32]} />
      <meshStandardMaterial color="#f59e0b" transparent opacity={0.6} side={THREE.DoubleSide} />
    </mesh>
  );
};

// ─── Result halo (gold) — glows on top-K result nodes ───────────────────────
const ResultHalo = ({ position }: { position: [number, number, number] }) => {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.scale.setScalar(1 + Math.sin(clock.getElapsedTime() * 3) * 0.08);
  });
  return (
    <mesh ref={ref} position={position}>
      <sphereGeometry args={[0.13, 32, 32]} />
      <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={3}
        transparent opacity={0.25} toneMapped={false} />
    </mesh>
  );
};

// ─── HNSW Trail ──────────────────────────────────────────────────────────────
// Renders: glowing edges between path steps + a pulsing "traveler" orb
const LAYER_COLORS = ['#ffffff', '#8b5cf6', '#3b82f6']; // layer 0, 1, 2

const TravelerOrb = ({ position, color }: { position: [number, number, number]; color: string }) => {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = clock.getElapsedTime();
    ref.current.scale.setScalar(1 + Math.sin(t * 6) * 0.2);
    (ref.current.material as THREE.MeshStandardMaterial).emissiveIntensity = 3 + Math.sin(t * 6) * 1.5;
  });
  return (
    <mesh ref={ref} position={position}>
      <sphereGeometry args={[0.1, 24, 24]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={4} toneMapped={false} />
    </mesh>
  );
};

const TrailEdge = ({
  from, to, color, opacity = 0.7
}: {
  from: [number, number, number];
  to: [number, number, number];
  color: string;
  opacity?: number;
}) => {
  const ref = useRef<THREE.BufferGeometry>(null);
  useEffect(() => {
    if (ref.current) {
      ref.current.setFromPoints([
        new THREE.Vector3(...from),
        new THREE.Vector3(...to),
      ]);
    }
  }, [from, to]);

  return (
    <line>
      <bufferGeometry ref={ref} />
      <lineBasicMaterial color={color} transparent opacity={opacity} />
    </line>
  );
};

const HNSWTrail = ({ path, visibleCount }: { path: PathStep[]; visibleCount: number }) => {
  // Only render up to visibleCount steps
  const visible = path.slice(0, visibleCount);
  if (visible.length === 0) return null;

  // The "best" nodes form the actual descent chain
  const bestNodes = visible.filter(s => s.isBestAtLayer);

  return (
    <group>
      {/* Edges between consecutive "best" nodes — the descent route */}
      {bestNodes.slice(1).map((step, i) => {
        const prev = bestNodes[i];
        const color = LAYER_COLORS[step.layer] ?? '#ffffff';
        return (
          <TrailEdge
            key={`trail-${i}`}
            from={prev.worldPos}
            to={step.worldPos}
            color={color}
            opacity={0.85}
          />
        );
      })}

      {/* Faint edges from best node to explored-but-not-chosen nodes */}
      {visible
        .filter(s => !s.isBestAtLayer)
        .map((step, i) => {
          // Find the best node at the same or higher layer that explored this node
          const parent = [...bestNodes].reverse().find(b => b.layer >= step.layer);
          if (!parent) return null;
          return (
            <TrailEdge
              key={`explore-${i}`}
              from={parent.worldPos}
              to={step.worldPos}
              color={LAYER_COLORS[step.layer] ?? '#ffffff'}
              opacity={0.2}
            />
          );
        })}

      {/* Pulsing orb at the current frontier (last visible best node) */}
      {bestNodes.length > 0 && (
        <TravelerOrb
          position={bestNodes[bestNodes.length - 1].worldPos}
          color={LAYER_COLORS[bestNodes[bestNodes.length - 1].layer] ?? '#ffffff'}
        />
      )}

      {/* Small marker spheres on all visible path nodes */}
      {visible.map((step, i) => (
        <mesh key={`marker-${i}`} position={step.worldPos}>
          <sphereGeometry args={[step.isBestAtLayer ? 0.07 : 0.04, 16, 16]} />
          <meshStandardMaterial
            color={LAYER_COLORS[step.layer] ?? '#ffffff'}
            emissive={LAYER_COLORS[step.layer] ?? '#ffffff'}
            emissiveIntensity={step.isBestAtLayer ? 2.5 : 0.8}
            toneMapped={false}
            transparent
            opacity={step.isBestAtLayer ? 1 : 0.5}
          />
        </mesh>
      ))}
    </group>
  );
};

// ─── Individual node ─────────────────────────────────────────────────────────
const Node = ({
  node, isHighlighted, isChecked, isResult, mode, layerOffset = 0
}: {
  node: VectorNode;
  isHighlighted: boolean;
  isChecked: boolean;
  isResult: boolean;
  mode: string;
  layerOffset?: number;
}) => {
  const position: [number, number, number] = [
    node.position[0],
    mode === 'hnsw' ? node.position[1] + layerOffset : node.position[1],
    node.position[2],
  ];
  const color = isResult ? '#fbbf24' : node.color;
  const emissiveIntensity = isResult ? 3 : isHighlighted ? 2 : isChecked ? 1.2 : 0.5;
  const radius = isResult ? 0.1 : isHighlighted || isChecked ? 0.07 : 0.05;

  return (
    <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
      <group position={position}>
        {isChecked && !isResult && <ScanRing position={[0, 0, 0]} />}
        {isResult && <ResultHalo position={[0, 0, 0]} />}
        <mesh>
          <sphereGeometry args={[radius, 32, 32]} />
          <meshStandardMaterial
            color={color} emissive={color}
            emissiveIntensity={emissiveIntensity} toneMapped={false}
          />
        </mesh>
        <Text
          position={[0, 0.18, 0]} fontSize={isResult ? 0.1 : 0.08}
          color={isResult ? '#fbbf24' : 'white'}
          anchorX="center" anchorY="middle"
          fillOpacity={mode === 'embeddings' ? 1 : 0.6}
        >
          {node.label}
        </Text>
      </group>
    </Float>
  );
};

// ─── Supporting scene elements ────────────────────────────────────────────────
const CentroidNode = ({ centroid }: { centroid: Centroid }) => (
  <group position={centroid.position}>
    <mesh>
      <octahedronGeometry args={[0.15, 0]} />
      <meshStandardMaterial color={centroid.color} emissive={centroid.color} emissiveIntensity={2} />
    </mesh>
    <Text position={[0, 0.3, 0]} fontSize={0.12} color={centroid.color}>Centroid {centroid.id}</Text>
    <mesh>
      <sphereGeometry args={[2, 32, 32]} />
      <meshStandardMaterial color={centroid.color} transparent opacity={0.05} wireframe />
    </mesh>
  </group>
);

const HNSWConnections = ({ nodes }: { nodes: HNSWNode[] }) => (
  <group>
    {nodes.map((n1, i) =>
      nodes.slice(i + 1).map(n2 => {
        if (n1.layer !== n2.layer) return null;
        const dist = Math.sqrt((n1.position[0] - n2.position[0]) ** 2 + (n1.position[2] - n2.position[2]) ** 2);
        const maxDist = n1.layer === 2 ? 3 : n1.layer === 1 ? 1.5 : 0.8;
        if (dist < maxDist) {
          const p1 = new THREE.Vector3(n1.position[0], n1.position[1] + n1.layer * 2, n1.position[2]);
          const p2 = new THREE.Vector3(n2.position[0], n2.position[1] + n2.layer * 2, n2.position[2]);
          return (
            <line key={`${n1.id}-${n2.id}`}>
              <bufferGeometry attach="geometry" onUpdate={s => s.setFromPoints([p1, p2])} />
              <lineBasicMaterial attach="material"
                color={n1.layer === 2 ? '#3b82f6' : n1.layer === 1 ? '#8b5cf6' : '#333'}
                transparent opacity={n1.layer === 2 ? 0.6 : 0.25} />
            </line>
          );
        }
        return null;
      })
    )}
  </group>
);

const LayerPlanes = () => (
  <group position={[0, -0.5, 0]}>
    {[0, 2, 4].map((y, i) => (
      <mesh key={y} rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]}>
        <planeGeometry args={[10, 10]} />
        <meshStandardMaterial
          color={i === 2 ? '#3b82f6' : i === 1 ? '#8b5cf6' : '#ffffff'}
          transparent opacity={0.03} side={THREE.DoubleSide} />
      </mesh>
    ))}
  </group>
);

// ─── Main export ──────────────────────────────────────────────────────────────
export const EmbeddingSpace: React.FC<EmbeddingSpaceProps> = ({
  nodes, highlightId, mode,
  checkedIds = [], resultIds = [], searchPath = []
}) => {
  const hnswNodes = useMemo(() => generateHNSWLayers(nodes), [nodes, mode]);
  const ivfData = useMemo(() => generateIVFClusters(nodes), [nodes, mode]);

  // Animate the trail drawing itself step-by-step after checkedIds fills
  const [visiblePathCount, setVisiblePathCount] = useState(0);

  useEffect(() => {
    // Reset trail when search path changes
    setVisiblePathCount(0);
    if (searchPath.length === 0) return;

    // Draw one step every 120ms after a short initial delay
    let i = 0;
    const timer = setTimeout(() => {
      const interval = setInterval(() => {
        i++;
        setVisiblePathCount(i);
        if (i >= searchPath.length) clearInterval(interval);
      }, 120);
      return () => clearInterval(interval);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchPath]);

  const nodeProps = (node: VectorNode) => ({
    isHighlighted: node.id === highlightId,
    isChecked: checkedIds.includes(node.id),
    isResult: resultIds.includes(node.id),
  });

  return (
    <div className="w-full h-full">
      <Canvas camera={{ position: [8, 8, 8], fov: 45 }}>
        <color attach="background" args={['#050505']} />
        <ambientLight intensity={0.5} />
        <pointLight position={[10, 10, 10]} intensity={1} />

        {mode === 'embeddings' && (
          <>
            <gridHelper args={[10, 10, 0x222222, 0x111111]} position={[0, -2, 0]} />
            {nodes.map(node => <Node key={node.id} node={node} mode={mode} {...nodeProps(node)} />)}
          </>
        )}

        {mode === 'hnsw' && (
          <>
            <LayerPlanes />
            {hnswNodes.map(node => (
              <Node key={`${node.id}-${node.layer}`} node={node} mode={mode}
                layerOffset={node.layer * 2} {...nodeProps(node)} />
            ))}
            <HNSWConnections nodes={hnswNodes} />
            {/* The animated descent trail — only visible during/after HNSW search */}
            {searchPath.length > 0 && (
              <HNSWTrail path={searchPath} visibleCount={visiblePathCount} />
            )}
          </>
        )}

        {mode === 'indexing' && (
          <>
            <gridHelper args={[20, 20, 0x222222, 0x111111]} position={[0, -2, 0]} />
            {ivfData.centroids.map(c => <CentroidNode key={c.id} centroid={c} />)}
            {ivfData.clusters.map(node => <Node key={node.id} node={node} mode={mode} {...nodeProps(node)} />)}
            {ivfData.clusters.map(node => {
              const centroid = ivfData.centroids.find(c => c.id === node.centroidId);
              if (!centroid) return null;
              return (
                <line key={`link-${node.id}`}>
                  <bufferGeometry attach="geometry" onUpdate={s => s.setFromPoints([
                    new THREE.Vector3(...node.position),
                    new THREE.Vector3(...centroid.position)
                  ])} />
                  <lineBasicMaterial attach="material" color={centroid.color} transparent opacity={0.1} />
                </line>
              );
            })}
          </>
        )}

        <OrbitControls makeDefault />
      </Canvas>
    </div>
  );
};
