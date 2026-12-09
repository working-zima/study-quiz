import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['tcp-flow-congestion'].diagrams['slow-start-growth']

// 세로형은 왼쪽 줄(x 84)에 RTT마다의 값을 위에서 아래로 — 처음 2, RTT 1 뒤 4, RTT 2 뒤 8, 혼잡 회피로 넘어감 — 두고,
// 오른쪽 줄에 첫 RTT를 확인 응답 하나씩 풀어 본 값(ACK 1: 3, ACK 2: 4)을 둔다. ACK 2: 4는 RTT 1 뒤: 4와 같은 줄이다.
// 그래프·축은 그리지 않는다. 노드는 모두 회색이다.
const nodes = [
  { id: 'start', x: 24, y: 8, width: 120 },
  { id: 'ack1', x: 180, y: 56, width: 80 },
  { id: 'ack2', x: 180, y: 112, width: 80 },
  { id: 'rtt1', x: 24, y: 112, width: 120 },
  { id: 'rtt2', x: 24, y: 176, width: 120 },
  { id: 'to-ca', x: 24, y: 248, width: 120 },
]

const paths: Record<string, string> = {
  'start-ack1': 'M144 24 H220 V56',
  'ack1-ack2': 'M220 88 V112',
  'ack2-rtt1': 'M180 128 H144',
  'start-rtt1': 'M84 40 V112',
  'rtt1-rtt2': 'M84 144 V176',
  'rtt2-ca': 'M84 208 V248',
}

type Note = { id: string, x: number, y: number, anchor: 'start' | 'end' }

// 곁말은 자기 시나리오를 골랐을 때만 보인다.
const noteScenarios: Record<string, string> = {
  'ack-note': 'per-ack',
  'double-note': 'per-rtt',
  'threshold-note': 'per-rtt',
}

const notes: Note[] = [
  { id: 'ack-note', x: 172, y: 160, anchor: 'start' },
  { id: 'double-note', x: 96, y: 164, anchor: 'start' },
  { id: 'threshold-note', x: 96, y: 228, anchor: 'start' },
]

// 가로형은 RTT마다의 값을 위 줄에 왼쪽에서 오른쪽으로 잇고, 혼잡 회피로 넘어감을 RTT 2 뒤 아래에 둔다.
// 확인 응답 하나씩 풀어 본 값은 아래 줄에 두고, ACK 2: 4에서 위의 RTT 1 뒤: 4로 올라간다.
const wideNodes = [
  { id: 'start', x: 16, y: 8, width: 72 },
  { id: 'ack1', x: 96, y: 88, width: 80 },
  { id: 'ack2', x: 208, y: 88, width: 80 },
  { id: 'rtt1', x: 168, y: 8, width: 96 },
  { id: 'rtt2', x: 328, y: 8, width: 96 },
  { id: 'to-ca', x: 316, y: 88, width: 120 },
]

const widePaths: Record<string, string> = {
  'start-ack1': 'M52 40 V104 H96',
  'ack1-ack2': 'M176 104 H208',
  'ack2-rtt1': 'M248 88 V40',
  'start-rtt1': 'M88 24 H168',
  'rtt1-rtt2': 'M264 24 H328',
  'rtt2-ca': 'M376 40 V88',
}

const wideNotes: Note[] = [
  { id: 'ack-note', x: 96, y: 136, anchor: 'start' },
  { id: 'double-note', x: 168, y: 56, anchor: 'start' },
  { id: 'threshold-note', x: 368, y: 60, anchor: 'end' },
]

// ACK 하나마다: 처음 2에서 확인 응답 하나마다 1씩 늘어 RTT 1 뒤 4에 닿는 차례가 선명하다.
// RTT마다: 처음 2, RTT 1 뒤 4, RTT 2 뒤 8과 혼잡 회피로 넘어감이 선명하다.
export const slowStartGrowthScenarios: DiagramScenario[] = [
  { id: 'per-ack', nodes: ['start', 'ack1', 'ack2', 'rtt1'], paths: ['start-ack1', 'ack1-ack2', 'ack2-rtt1'] },
  { id: 'per-rtt', nodes: ['start', 'rtt1', 'rtt2', 'to-ca'], paths: ['start-rtt1', 'rtt1-rtt2', 'rtt2-ca'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function SlowStartGrowthDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-slow-start-growth-arrow`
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
      scenarios={slowStartGrowthScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 144' : '0 0 280 288'}>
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
