'use client'

import { useEffect, useRef, useState } from 'react'
import * as d3 from 'd3'
import { ConceptMapData } from '@/lib/types'

interface SimNode extends d3.SimulationNodeDatum {
  id: string; label: string; weight: number
}
interface SimEdge extends d3.SimulationLinkDatum<SimNode> {
  label?: string
}

interface Props {
  data: ConceptMapData | null
  onNodeClick: (label: string) => void
  updating: boolean
}

export function ConceptMap({ data, onNodeClick, updating }: Props) {
  const [nodes, setNodes] = useState<SimNode[]>([])
  const [edges, setEdges] = useState<SimEdge[]>([])
  const simRef = useRef<d3.Simulation<SimNode, SimEdge> | null>(null)

  useEffect(() => {
    simRef.current?.stop()
    if (!data || data.nodes.length === 0) return

    const simNodes: SimNode[] = data.nodes.map(n => ({ ...n, x: 150, y: 75 }))
    const simEdges: SimEdge[] = data.edges.map(e => ({ source: e.source, target: e.target, label: e.label }))

    simRef.current = d3.forceSimulation<SimNode, SimEdge>(simNodes)
      .force('link', d3.forceLink<SimNode, SimEdge>(simEdges).id(d => d.id).distance(70))
      .force('charge', d3.forceManyBody<SimNode>().strength(-100))
      .force('center', d3.forceCenter(150, 75))
      .force('collision', d3.forceCollide<SimNode>(30))
      .on('tick', () => { setNodes([...simNodes]); setEdges([...simEdges]) })

    return () => { simRef.current?.stop() }
  }, [data])

  return (
    <>
      <style>{`
        @keyframes throughline-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
      `}</style>
      <div style={{
        background: 'var(--surface)', borderBottom: '1px solid var(--border)',
        padding: '12px 14px', flexShrink: 0,
        opacity: updating ? 0.6 : 1, transition: 'opacity 0.4s',
      }}>
        <div style={{ fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{
            width: 5, height: 5, borderRadius: '50%', background: updating ? 'var(--accent)' : 'var(--border)', display: 'inline-block', transition: 'background 0.3s',
            animation: updating ? 'throughline-pulse 1.2s ease-in-out infinite' : 'none',
          }} />
          Concept Map
        </div>
      {nodes.length === 0 ? (
        <div style={{ height: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 12, fontStyle: 'italic' }}>
          Start writing to see your concept map
        </div>
      ) : (
        <svg width="100%" viewBox="0 0 300 150" style={{ overflow: 'visible', height: 130 }}>
          {edges.map((e, i) => {
            const s = e.source as SimNode; const t = e.target as SimNode
            if (s.x === undefined || t.x === undefined) return null
            const sourceId = typeof e.source === 'string' ? e.source : (e.source as { id: string }).id
            const targetId = typeof e.target === 'string' ? e.target : (e.target as { id: string }).id
            return <line key={`${sourceId}-${targetId}`} x1={s.x} y1={s.y} x2={t.x} y2={t.y} stroke="var(--accent)" strokeWidth="0.8" opacity="0.6" />
          })}
          {nodes.map(n => (
            <g key={n.id} transform={`translate(${n.x ?? 150},${n.y ?? 75})`} onClick={() => onNodeClick(n.label)} style={{ cursor: 'pointer' }}>
              <ellipse rx={n.weight > 0.7 ? 36 : 26} ry={n.weight > 0.7 ? 15 : 12}
                fill={n.weight > 0.7 ? 'var(--accent-light)' : 'var(--surface)'}
                stroke="var(--accent)" strokeWidth="1" />
              <text textAnchor="middle" dy="4" fontFamily="Georgia, serif"
                fontSize={n.weight > 0.7 ? 9.5 : 8.5} fill="var(--text-primary)">
                {n.label}
              </text>
            </g>
          ))}
        </svg>
      )}
      </div>
    </>
  )
}
