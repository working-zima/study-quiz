import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['tcp-retransmission'].diagrams['tcp-sack']

// 세로형은 왼쪽에 보내는 쪽 호스트 A의 기둥을, 오른쪽에 받는 쪽 호스트 B의 기둥을 세운다. 두 기둥 사이에는 처음 보낸 세그먼트 넷(순서 번호
// 20001·21001·22001·23001), 누적 확인 응답만 쓸 때의 확인 응답, SACK을 덧붙인 확인 응답, 다시 보낸 21001 세그먼트를 일어나는 차례대로
// 한 줄에 하나씩 위에서 아래로 놓는다. 시나리오마다 쓰는 확인 응답은 서로 다른 노드다. 노드는 모두 회색이다.
// 두 확인 응답 바로 아래에는 그 확인 응답으로 A가 알게 되는 것을 곁말로 적을 빈자리를 둔다.
const nodes = [
  { id: 'seg-20001', x: 74, y: 32, width: 132 },
  { id: 'seg-21001', x: 74, y: 76, width: 132 },
  { id: 'seg-22001', x: 74, y: 120, width: 132 },
  { id: 'seg-23001', x: 74, y: 164, width: 132 },
  { id: 'ack-cumulative', x: 74, y: 208, width: 132 },
  { id: 'ack-sack', x: 74, y: 264, width: 132 },
  { id: 'seg-21001-again', x: 74, y: 320, width: 132 },
]

const groups = [
  { id: 'sender', x: 8, y: 8, width: 52, height: 352, labelX: 12, labelY: 20 },
  { id: 'receiver', x: 220, y: 8, width: 52, height: 352, labelX: 224, labelY: 20 },
]

// 처음 보낸 21001 세그먼트는 받는 쪽에 닿는 경로가 없다 — 오는 길에 사라졌다.
const paths: Record<string, string> = {
  'seg20001-out': 'M60 48 H74',
  'seg20001-in': 'M206 48 H220',
  'seg21001-out': 'M60 92 H74',
  'seg22001-out': 'M60 136 H74',
  'seg22001-in': 'M206 136 H220',
  'seg23001-out': 'M60 180 H74',
  'seg23001-in': 'M206 180 H220',
  'cum-out': 'M220 224 H206',
  'cum-in': 'M74 224 H60',
  'sack-out': 'M220 280 H206',
  'sack-in': 'M74 280 H60',
  'again-out': 'M60 336 H74',
  'again-in': 'M206 336 H220',
}

// 곁말은 자기 시나리오에서만 보인다. B 기둥 안의 곁말은 B가 그 세그먼트를 어떻게 했는지를 그 세그먼트와 같은 줄에 적고, 두 시나리오에서 같다.
// 두 기둥 사이의 곁말은 자기가 덧붙는 확인 응답 바로 아래에 놓인다.
const notes = [
  { id: 'lost', x: 246, y: 96, scenarios: ['cumulative', 'sack'] },
  { id: 'hold-22001', x: 246, y: 140, scenarios: ['cumulative', 'sack'] },
  { id: 'hold-23001', x: 246, y: 184, scenarios: ['cumulative', 'sack'] },
  { id: 'unknown', x: 140, y: 253, scenarios: ['cumulative'] },
  { id: 'range', x: 140, y: 309, scenarios: ['sack'] },
]

// 가로형도 같은 꼴로 두 기둥 사이를 넓힌다.
const wideNodes = [
  { id: 'seg-20001', x: 152, y: 32, width: 136 },
  { id: 'seg-21001', x: 152, y: 76, width: 136 },
  { id: 'seg-22001', x: 152, y: 120, width: 136 },
  { id: 'seg-23001', x: 152, y: 164, width: 136 },
  { id: 'ack-cumulative', x: 152, y: 208, width: 136 },
  { id: 'ack-sack', x: 152, y: 264, width: 136 },
  { id: 'seg-21001-again', x: 152, y: 320, width: 136 },
]

const wideGroups = [
  { id: 'sender', x: 8, y: 8, width: 88, height: 352, labelX: 16, labelY: 20 },
  { id: 'receiver', x: 344, y: 8, width: 88, height: 352, labelX: 352, labelY: 20 },
]

const widePaths: Record<string, string> = {
  'seg20001-out': 'M96 48 H152',
  'seg20001-in': 'M288 48 H344',
  'seg21001-out': 'M96 92 H152',
  'seg22001-out': 'M96 136 H152',
  'seg22001-in': 'M288 136 H344',
  'seg23001-out': 'M96 180 H152',
  'seg23001-in': 'M288 180 H344',
  'cum-out': 'M344 224 H288',
  'cum-in': 'M152 224 H96',
  'sack-out': 'M344 280 H288',
  'sack-in': 'M152 280 H96',
  'again-out': 'M96 336 H152',
  'again-in': 'M288 336 H344',
}

// 곁말의 자리만 배치마다 다르다. 보이는 시나리오는 세로형에서 id로 가져온다.
const wideNotes = [
  { id: 'lost', x: 388, y: 96 },
  { id: 'hold-22001', x: 388, y: 140 },
  { id: 'hold-23001', x: 388, y: 184 },
  { id: 'unknown', x: 220, y: 253 },
  { id: 'range', x: 220, y: 309 },
]

const segmentPaths = ['seg20001-out', 'seg20001-in', 'seg21001-out', 'seg22001-out', 'seg22001-in', 'seg23001-out', 'seg23001-in']

// 누적 확인 응답만: 21001 세그먼트가 사라지고, B는 22001·23001 세그먼트를 받아 두지만 확인 응답 번호는 21001에서 멈춘다.
// A는 뒤의 둘이 닿았는지 알 수 없다(곁말 「A는 무엇이 빠졌는지 모름」).
// SACK을 쓸 때: B가 확인 응답 번호 21001에 받은 구간 22001~24000을 덧붙여 알리고, A가 빠진 21001 세그먼트 하나만 다시 보낸다.
export const tcpSackScenarios: DiagramScenario[] = [
  { id: 'cumulative', nodes: ['seg-20001', 'seg-21001', 'seg-22001', 'seg-23001', 'ack-cumulative'], paths: [...segmentPaths, 'cum-out', 'cum-in'] },
  {
    id: 'sack',
    nodes: ['seg-20001', 'seg-21001', 'seg-22001', 'seg-23001', 'ack-sack', 'seg-21001-again'],
    paths: [...segmentPaths, 'sack-out', 'sack-in', 'again-out', 'again-in'],
  },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function TcpSackDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-tcp-sack-arrow`
  const opacityOf = (id: string) => (active && !active.nodes.includes(id) ? 0.25 : 1)
  const wide = useWideDiagram()
  const layoutNodes = wide ? wideNodes : nodes
  const layoutGroups = wide ? wideGroups : groups
  const layoutPaths = wide ? widePaths : paths
  const layoutNotes = wide ? wideNotes.map((note) => ({ ...notes.find(({ id }) => id === note.id)!, ...note })) : notes
  const shownNotes = active ? layoutNotes.filter((note) => note.scenarios.includes(active.id)) : []

  return (
    <DiagramFrame
      label={text.label}
      question={text.question}
      idleCaption={text.idleCaption}
      legend={text.legend}
      scenarios={tcpSackScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 368' : '0 0 280 368'}>
          <defs>
            <marker id={arrowId} markerUnits="userSpaceOnUse" markerWidth="6" markerHeight="6" refX="6" refY="3" orient="auto" viewBox="0 0 6 6">
              <path className="fill-title" d="M0 0 L6 3 L0 6 Z" />
            </marker>
          </defs>

          <g className="fill-none stroke-disabled" strokeWidth="1">
            {layoutGroups.map((group) => (
              <rect key={group.id} data-group={group.id} x={group.x} y={group.y} width={group.width} height={group.height} rx="4" />
            ))}
          </g>
          {layoutGroups.map((group) => (
            <text key={group.id} data-group-label={group.id} x={group.labelX} y={group.labelY} className="fill-muted" fontSize="9">
              {text.groups?.[group.id]}
            </text>
          ))}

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

          {shownNotes.map((note) => (
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} textAnchor="middle" className="fill-muted" fontSize="9">
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
