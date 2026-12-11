import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['tcp-flow-congestion'].diagrams['congestion-avoidance']

// 세로형은 왼쪽 줄(x 72)에 타임아웃 전의 차례 — 혼잡 윈도우 8, 9, 10, 타임아웃, 그 아래 낮춘 ssthresh 5 — 를 두고,
// 오른쪽 줄(x 208)에 타임아웃 뒤의 혼잡 윈도우 1, 2, 4, 5와 혼잡 회피로 넘어감을 둔다. 혼잡 윈도우 1은 타임아웃과 같은 줄이다.
// 값이 바뀌는 차례는 값 노드의 줄로만 보이고 그래프·축은 그리지 않는다. 노드는 모두 회색이다.
const nodes = [
  { id: 'c8', x: 24, y: 8, width: 96 },
  { id: 'c9', x: 24, y: 64, width: 96 },
  { id: 'c10', x: 24, y: 120, width: 96 },
  { id: 'timeout', x: 24, y: 176, width: 96 },
  { id: 'ssthresh-5', x: 24, y: 232, width: 96 },
  { id: 'cwnd-1', x: 160, y: 176, width: 96 },
  { id: 'c2', x: 160, y: 232, width: 96 },
  { id: 'c4', x: 160, y: 288, width: 96 },
  { id: 'c5', x: 160, y: 344, width: 96 },
  { id: 'ca', x: 148, y: 400, width: 120 },
]

const paths: Record<string, string> = {
  'c8-c9': 'M72 40 V64',
  'c9-c10': 'M72 96 V120',
  'c10-timeout': 'M72 152 V176',
  'timeout-ssthresh': 'M72 208 V232',
  'timeout-cwnd1': 'M120 192 H160',
  'cwnd1-c2': 'M208 208 V232',
  'c2-c4': 'M208 264 V288',
  'c4-c5': 'M208 320 V344',
  'c5-ca': 'M208 376 V400',
}

type Note = { id: string, x: number, y: number, anchor: 'start' | 'end' }

// 곁말은 자기 시나리오를 골랐을 때만 보인다.
const noteScenarios: Record<string, string> = {
  'grow-note': 'grow',
  'flight-note': 'timeout',
  'double-note': 'timeout',
  'equal-note': 'timeout',
}

const notes: Note[] = [
  { id: 'grow-note', x: 132, y: 84, anchor: 'start' },
  { id: 'flight-note', x: 24, y: 280, anchor: 'start' },
  { id: 'double-note', x: 148, y: 308, anchor: 'end' },
  { id: 'equal-note', x: 148, y: 364, anchor: 'end' },
]

// 가로형은 혼잡 윈도우 8, 9, 10과 타임아웃을 위 줄에 왼쪽에서 오른쪽으로 잇고, 낮춘 ssthresh 5를 그 아래 가운데에 둔다.
// 타임아웃 뒤의 혼잡 윈도우 1, 2, 4, 5는 아래 줄에 왼쪽에서 오른쪽으로 잇고, 혼잡 회피로 넘어감을 혼잡 윈도우 5 아래에 둔다.
const wideNodes = [
  { id: 'c8', x: 8, y: 8, width: 96 },
  { id: 'c9', x: 128, y: 8, width: 96 },
  { id: 'c10', x: 248, y: 8, width: 96 },
  { id: 'timeout', x: 368, y: 8, width: 64 },
  { id: 'ssthresh-5', x: 248, y: 88, width: 96 },
  { id: 'cwnd-1', x: 8, y: 168, width: 92 },
  { id: 'c2', x: 120, y: 168, width: 92 },
  { id: 'c4', x: 232, y: 168, width: 92 },
  { id: 'c5', x: 344, y: 168, width: 92 },
  { id: 'ca', x: 312, y: 248, width: 120 },
]

// 타임아웃에서 혼잡 윈도우 1로 가는 선은 ssthresh 5 아래를 지나 왼쪽 끝으로 돌아간다.
const widePaths: Record<string, string> = {
  'c8-c9': 'M104 24 H128',
  'c9-c10': 'M224 24 H248',
  'c10-timeout': 'M344 24 H368',
  'timeout-ssthresh': 'M384 40 V104 H344',
  'timeout-cwnd1': 'M416 40 V144 H52 V168',
  'cwnd1-c2': 'M100 184 H120',
  'c2-c4': 'M212 184 H232',
  'c4-c5': 'M324 184 H344',
  'c5-ca': 'M388 200 V248',
}

const wideNotes: Note[] = [
  { id: 'grow-note', x: 128, y: 56, anchor: 'start' },
  { id: 'flight-note', x: 248, y: 136, anchor: 'start' },
  { id: 'double-note', x: 120, y: 216, anchor: 'start' },
  { id: 'equal-note', x: 380, y: 216, anchor: 'end' },
]

// 하나씩 늘리기: 혼잡 윈도우 8, 9, 10이 선명하다.
// 타임아웃 뒤: 혼잡 윈도우 10에서 타임아웃을 거쳐 ssthresh 5와 혼잡 윈도우 1로 나뉘고, 1, 2, 4, 5를 거쳐 혼잡 회피로 넘어감까지가 선명하다.
export const congestionAvoidanceScenarios: DiagramScenario[] = [
  { id: 'grow', nodes: ['c8', 'c9', 'c10'], paths: ['c8-c9', 'c9-c10'] },
  {
    id: 'timeout',
    nodes: ['c10', 'timeout', 'ssthresh-5', 'cwnd-1', 'c2', 'c4', 'c5', 'ca'],
    paths: ['c10-timeout', 'timeout-ssthresh', 'timeout-cwnd1', 'cwnd1-c2', 'c2-c4', 'c4-c5', 'c5-ca'],
  },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function CongestionAvoidanceDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-congestion-avoidance-arrow`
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
      scenarios={congestionAvoidanceScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 288' : '0 0 280 440'}>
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

          {active && layoutNotes.filter((note) => noteScenarios[note.id] === active.id).map((note) => (
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} textAnchor={note.anchor} className="fill-muted" fontSize="9">
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
