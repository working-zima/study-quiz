import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['tcp-retransmission'].diagrams['duplicate-ack']

// 세로형은 왼쪽에 보내는 쪽 호스트 A의 기둥을, 오른쪽에 받는 쪽 호스트 B의 기둥을 세운다. 두 기둥 사이에는 순서 번호 20001부터의
// 세그먼트와 B가 보내는 확인 응답을 일어나는 차례대로 한 줄에 하나씩 위에서 아래로 놓는다. 21001 세그먼트가 늦게 닿는 경우에만 쓰는
// 두 노드(늦게 닿은 21001 세그먼트, 빈자리를 채운 뒤의 확인 응답)는 세 번째 중복 ACK 아래에 따로 둔다. 노드는 모두 회색이다.
// 세 번째 중복 ACK 바로 아래에는 A가 받은 확인 응답을 세는 곁말을 적을 빈자리를 둔다.
const nodes = [
  { id: 'seg-20001', x: 74, y: 32, width: 132 },
  { id: 'ack-first', x: 74, y: 76, width: 132 },
  { id: 'seg-21001', x: 74, y: 120, width: 132 },
  { id: 'seg-22001', x: 74, y: 164, width: 132 },
  { id: 'dup-1', x: 74, y: 208, width: 132 },
  { id: 'seg-23001', x: 74, y: 252, width: 132 },
  { id: 'dup-2', x: 74, y: 296, width: 132 },
  { id: 'seg-24001', x: 74, y: 340, width: 132 },
  { id: 'dup-3', x: 74, y: 384, width: 132 },
  { id: 'late-21001', x: 74, y: 440, width: 132 },
  { id: 'ack-23001', x: 74, y: 484, width: 132 },
]

const groups = [
  { id: 'sender', x: 8, y: 8, width: 52, height: 516, labelX: 12, labelY: 20 },
  { id: 'receiver', x: 220, y: 8, width: 52, height: 516, labelX: 224, labelY: 20 },
]

// 처음 보낸 21001 세그먼트는 그 줄에서 받는 쪽에 닿는 경로가 없다 — 사라졌거나, 늦어져 아래 줄에서야 닿는다.
// 늦게 닿은 21001 세그먼트는 보내는 쪽에서 새로 나가지 않으므로 받는 쪽으로 가는 경로만 있다.
const paths: Record<string, string> = {
  'seg20001-out': 'M60 48 H74',
  'seg20001-in': 'M206 48 H220',
  'ack-first-out': 'M220 92 H206',
  'ack-first-in': 'M74 92 H60',
  'seg21001-out': 'M60 136 H74',
  'seg22001-out': 'M60 180 H74',
  'seg22001-in': 'M206 180 H220',
  'dup1-out': 'M220 224 H206',
  'dup1-in': 'M74 224 H60',
  'seg23001-out': 'M60 268 H74',
  'seg23001-in': 'M206 268 H220',
  'dup2-out': 'M220 312 H206',
  'dup2-in': 'M74 312 H60',
  'seg24001-out': 'M60 356 H74',
  'seg24001-in': 'M206 356 H220',
  'dup3-out': 'M220 400 H206',
  'dup3-in': 'M74 400 H60',
  'late-in': 'M206 456 H220',
  'ack23001-out': 'M220 500 H206',
  'ack23001-in': 'M74 500 H60',
}

// 곁말은 자기 시나리오에서만 보인다. B 기둥 안의 곁말은 그 세그먼트가 B에서 어떻게 되었는지를 그 세그먼트와 같은 줄에 적는다.
// 두 기둥 사이의 곁말은 세 번째 중복 ACK 바로 아래에 놓인다.
const notes = [
  { id: 'lost', x: 246, y: 140, scenarios: ['loss'] },
  { id: 'hold-22001', x: 246, y: 184, scenarios: ['loss', 'reorder'] },
  { id: 'hold-23001', x: 246, y: 272, scenarios: ['loss'] },
  { id: 'hold-24001', x: 246, y: 360, scenarios: ['loss'] },
  { id: 'count', x: 140, y: 429, scenarios: ['loss'] },
  { id: 'late', x: 246, y: 460, scenarios: ['reorder'] },
]

// 가로형도 같은 꼴로 두 기둥 사이를 넓힌다.
const wideNodes = [
  { id: 'seg-20001', x: 152, y: 32, width: 136 },
  { id: 'ack-first', x: 152, y: 76, width: 136 },
  { id: 'seg-21001', x: 152, y: 120, width: 136 },
  { id: 'seg-22001', x: 152, y: 164, width: 136 },
  { id: 'dup-1', x: 152, y: 208, width: 136 },
  { id: 'seg-23001', x: 152, y: 252, width: 136 },
  { id: 'dup-2', x: 152, y: 296, width: 136 },
  { id: 'seg-24001', x: 152, y: 340, width: 136 },
  { id: 'dup-3', x: 152, y: 384, width: 136 },
  { id: 'late-21001', x: 152, y: 440, width: 136 },
  { id: 'ack-23001', x: 152, y: 484, width: 136 },
]

const wideGroups = [
  { id: 'sender', x: 8, y: 8, width: 88, height: 516, labelX: 16, labelY: 20 },
  { id: 'receiver', x: 344, y: 8, width: 88, height: 516, labelX: 352, labelY: 20 },
]

const widePaths: Record<string, string> = {
  'seg20001-out': 'M96 48 H152',
  'seg20001-in': 'M288 48 H344',
  'ack-first-out': 'M344 92 H288',
  'ack-first-in': 'M152 92 H96',
  'seg21001-out': 'M96 136 H152',
  'seg22001-out': 'M96 180 H152',
  'seg22001-in': 'M288 180 H344',
  'dup1-out': 'M344 224 H288',
  'dup1-in': 'M152 224 H96',
  'seg23001-out': 'M96 268 H152',
  'seg23001-in': 'M288 268 H344',
  'dup2-out': 'M344 312 H288',
  'dup2-in': 'M152 312 H96',
  'seg24001-out': 'M96 356 H152',
  'seg24001-in': 'M288 356 H344',
  'dup3-out': 'M344 400 H288',
  'dup3-in': 'M152 400 H96',
  'late-in': 'M288 456 H344',
  'ack23001-out': 'M344 500 H288',
  'ack23001-in': 'M152 500 H96',
}

// 곁말의 자리만 배치마다 다르다. 보이는 시나리오는 세로형에서 id로 가져온다.
const wideNotes = [
  { id: 'lost', x: 388, y: 140 },
  { id: 'hold-22001', x: 388, y: 184 },
  { id: 'hold-23001', x: 388, y: 272 },
  { id: 'hold-24001', x: 388, y: 360 },
  { id: 'count', x: 220, y: 429 },
  { id: 'late', x: 388, y: 460 },
]

// 두 시나리오가 함께 쓰는 앞부분 — 20001 세그먼트와 그 정상 확인 응답, 21001 세그먼트를 보냄, 22001 세그먼트와 첫 중복 ACK.
const commonPaths = ['seg20001-out', 'seg20001-in', 'ack-first-out', 'ack-first-in', 'seg21001-out', 'seg22001-out', 'seg22001-in', 'dup1-out', 'dup1-in']

// 사라졌을 때: 21001 세그먼트가 사라지고, B는 뒤의 세 세그먼트를 받아 둘 때마다 확인 응답 번호 21001을 다시 보낸다(중복 ACK 셋).
// 늦게 닿았을 때: 21001 세그먼트가 22001 세그먼트 뒤에 닿아, 중복 ACK는 하나만 생기고 빈자리가 채워진 뒤 ACK 23001이 간다.
export const duplicateAckScenarios: DiagramScenario[] = [
  {
    id: 'loss',
    nodes: ['seg-20001', 'ack-first', 'seg-21001', 'seg-22001', 'dup-1', 'seg-23001', 'dup-2', 'seg-24001', 'dup-3'],
    paths: [...commonPaths, 'seg23001-out', 'seg23001-in', 'dup2-out', 'dup2-in', 'seg24001-out', 'seg24001-in', 'dup3-out', 'dup3-in'],
  },
  {
    id: 'reorder',
    nodes: ['seg-20001', 'ack-first', 'seg-21001', 'seg-22001', 'dup-1', 'late-21001', 'ack-23001'],
    paths: [...commonPaths, 'late-in', 'ack23001-out', 'ack23001-in'],
  },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function DuplicateAckDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-duplicate-ack-arrow`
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
      scenarios={duplicateAckScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 532' : '0 0 280 532'}>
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
