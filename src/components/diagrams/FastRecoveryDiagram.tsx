import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['tcp-flow-congestion'].diagrams['fast-recovery']

// 세로형은 가운데 줄기(x 80–200)에 혼잡 윈도우 20, 셋째 중복 ACK, ssthresh 10을 위에서 아래로 두고,
// ssthresh 10의 왼쪽 변에서 빠른 회복 갈래(왼쪽 줄 x 8–128 — 혼잡 윈도우 13, 새 ACK 뒤: 10, 혼잡 회피: 11)로,
// 오른쪽 변에서 빠른 회복이 없는 갈래(오른쪽 줄 x 152–272 — 혼잡 윈도우 1, 느린 시작)로 나뉜다.
// 값이 바뀌는 차례는 값 노드의 줄로만 보이고 그래프·축은 그리지 않는다. 노드는 모두 회색이다.
const nodes = [
  { id: 'c20', x: 80, y: 8, width: 120 },
  { id: 'dup3', x: 80, y: 64, width: 120 },
  { id: 'ssthresh', x: 80, y: 120, width: 120 },
  { id: 'c13', x: 8, y: 200, width: 120 },
  { id: 'new-ack', x: 8, y: 272, width: 120 },
  { id: 'ca11', x: 8, y: 328, width: 120 },
  { id: 'c1', x: 152, y: 200, width: 120 },
  { id: 'slow', x: 152, y: 272, width: 120 },
]

// 혼잡 윈도우 13에서 새 ACK 뒤: 10으로 가는 선은 노드의 왼쪽 가장자리(x 16)로 내려, 그 오른쪽 빈자리에 곁말을 둔다.
const paths: Record<string, string> = {
  'c20-dup3': 'M140 40 V64',
  'dup3-ssthresh': 'M140 96 V120',
  'ssthresh-c13': 'M80 136 H68 V200',
  'ssthresh-c1': 'M200 136 H212 V200',
  'c13-newack': 'M16 232 V272',
  'newack-ca11': 'M68 304 V328',
  'c1-slow': 'M212 232 V272',
}

type Note = { id: string, x: number, y: number, anchor: 'start' | 'middle' | 'end' }

// 곁말은 자기 시나리오를 골랐을 때만 보인다. FlightSize의 절반은 두 갈래가 함께 지나는 줄기라 두 시나리오에 다 보인다.
const noteScenarios: Record<string, string[]> = {
  'half-note': ['with', 'without'],
  'reno-note': ['with'],
  'tahoe-note': ['without'],
  'dup-note': ['with'],
  'double-note': ['without'],
}

const notes: Note[] = [
  { id: 'half-note', x: 140, y: 168, anchor: 'middle' },
  { id: 'reno-note', x: 60, y: 192, anchor: 'end' },
  { id: 'tahoe-note', x: 220, y: 192, anchor: 'start' },
  { id: 'dup-note', x: 24, y: 250, anchor: 'start' },
  { id: 'double-note', x: 212, y: 320, anchor: 'middle' },
]

// 가로형은 혼잡 윈도우 20, 셋째 중복 ACK, ssthresh 10을 위 줄에 왼쪽에서 오른쪽으로 잇고,
// 빠른 회복 갈래를 가운데 줄, 빠른 회복이 없는 갈래를 아래 줄에 왼쪽에서 오른쪽으로 둔다.
// ssthresh 10에서 두 갈래의 첫 노드로 가는 선은 위 줄 아래와 가운데 줄 아래의 빈 통로를 지나 왼쪽 끝으로 돌아간다.
const wideNodes = [
  { id: 'c20', x: 8, y: 8, width: 112 },
  { id: 'dup3', x: 164, y: 8, width: 112 },
  { id: 'ssthresh', x: 320, y: 8, width: 112 },
  { id: 'c13', x: 8, y: 104, width: 112 },
  { id: 'new-ack', x: 164, y: 104, width: 112 },
  { id: 'ca11', x: 320, y: 104, width: 112 },
  { id: 'c1', x: 8, y: 200, width: 112 },
  { id: 'slow', x: 164, y: 200, width: 112 },
]

const widePaths: Record<string, string> = {
  'c20-dup3': 'M120 24 H164',
  'dup3-ssthresh': 'M276 24 H320',
  'ssthresh-c13': 'M424 40 V72 H64 V104',
  'ssthresh-c1': 'M432 24 H436 V176 H64 V200',
  'c13-newack': 'M120 120 H164',
  'newack-ca11': 'M276 120 H320',
  'c1-slow': 'M120 216 H164',
}

const wideNotes: Note[] = [
  { id: 'half-note', x: 364, y: 60, anchor: 'middle' },
  { id: 'reno-note', x: 56, y: 96, anchor: 'end' },
  { id: 'tahoe-note', x: 56, y: 192, anchor: 'end' },
  { id: 'dup-note', x: 16, y: 150, anchor: 'start' },
  { id: 'double-note', x: 284, y: 220, anchor: 'start' },
]

// 빠른 회복: 혼잡 윈도우 20에서 셋째 중복 ACK와 ssthresh 10을 거쳐 혼잡 윈도우 13, 새 ACK 뒤: 10, 혼잡 회피: 11까지가 선명하다.
// 빠른 회복이 없으면: 같은 줄기를 거쳐 혼잡 윈도우 1과 느린 시작까지가 선명하다.
export const fastRecoveryScenarios: DiagramScenario[] = [
  {
    id: 'with',
    nodes: ['c20', 'dup3', 'ssthresh', 'c13', 'new-ack', 'ca11'],
    paths: ['c20-dup3', 'dup3-ssthresh', 'ssthresh-c13', 'c13-newack', 'newack-ca11'],
  },
  {
    id: 'without',
    nodes: ['c20', 'dup3', 'ssthresh', 'c1', 'slow'],
    paths: ['c20-dup3', 'dup3-ssthresh', 'ssthresh-c1', 'c1-slow'],
  },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function FastRecoveryDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-fast-recovery-arrow`
  const opacityOf = (id: string) => (active && !active.nodes.includes(id) ? 0.25 : 1)
  const wide = useWideDiagram()
  const layoutNodes = wide ? wideNodes : nodes
  const layoutPaths = wide ? widePaths : paths
  const layoutNotes = wide ? wideNotes : notes

  return (
    <DiagramFrame
      label={text.label}
      question={text.question}
      idleCaption={text.idleCaption}
      legend={text.legend}
      scenarios={fastRecoveryScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 240' : '0 0 280 368'}>
          <defs>
            <marker id={arrowId} markerUnits="userSpaceOnUse" markerWidth="6" markerHeight="6" refX="6" refY="3" orient="auto" viewBox="0 0 6 6">
              <path className="fill-title" d="M0 0 L6 3 L0 6 Z" />
            </marker>
          </defs>

          {active?.paths.map((id) => (
            <path
              key={id}
              data-path={id}
              d={layoutPaths[id]}
              className="fill-none stroke-title"
              strokeWidth="2"
              strokeLinejoin="round"
              markerEnd={`url(#${arrowId})`}
            />
          ))}

          {layoutNodes.map((node) => (
            <g key={node.id} data-node={node.id} opacity={opacityOf(node.id)}>
              <rect className="fill-panel stroke-disabled" x={node.x} y={node.y} width={node.width} height="32" rx="4" strokeWidth="1.5" />
              <text className="fill-title" x={node.x + node.width / 2} y={node.y + 16} dominantBaseline="central" textAnchor="middle" fontSize="10">
                {text.nodes[node.id]}
              </text>
            </g>
          ))}

          {active && layoutNotes.filter((note) => noteScenarios[note.id].includes(active.id)).map((note) => (
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} textAnchor={note.anchor} className="fill-muted" fontSize="9">
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
