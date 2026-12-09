import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['tcp-retransmission'].diagrams['go-back-n']

// 세로형은 왼쪽에 보내는 쪽 호스트 A의 박스를, 오른쪽에 받는 쪽 호스트 B의 박스를 세운다. 두 박스 사이에는 처음 보낸 세그먼트 0~3,
// B의 누적 확인 응답, 다시 보낸 세그먼트 2·3을 일어나는 차례대로 한 줄에 하나씩 위에서 아래로 놓고, A 박스 안에는 세그먼트 2의 타이머가
// 끝나는 것을 그 차례의 줄에 둔다. 처음 보낸 세그먼트와 다시 보낸 세그먼트는 서로 다른 노드다. 노드는 모두 회색이다.
const nodes = [
  { id: 'seg-0', x: 124, y: 32, width: 92 },
  { id: 'seg-1', x: 124, y: 76, width: 92 },
  { id: 'seg-2', x: 124, y: 120, width: 92 },
  { id: 'seg-3', x: 124, y: 164, width: 92 },
  { id: 'ack-2', x: 124, y: 208, width: 92 },
  { id: 'timer-expired', x: 8, y: 252, width: 100 },
  { id: 'seg-2-again', x: 124, y: 296, width: 92 },
  { id: 'seg-3-again', x: 124, y: 340, width: 92 },
]

const groups = [
  { id: 'sender', x: 4, y: 8, width: 108, height: 368, labelX: 8, labelY: 20 },
  { id: 'receiver', x: 228, y: 8, width: 48, height: 368, labelX: 232, labelY: 20 },
]

// 처음 보낸 세그먼트 2는 받는 쪽에 닿는 경로가 없다 — 오는 길에 사라졌다.
const paths: Record<string, string> = {
  'seg0-out': 'M112 48 H124',
  'seg0-in': 'M216 48 H228',
  'seg1-out': 'M112 92 H124',
  'seg1-in': 'M216 92 H228',
  'seg2-out': 'M112 136 H124',
  'seg3-out': 'M112 180 H124',
  'seg3-in': 'M216 180 H228',
  'ack-out': 'M228 224 H216',
  'ack-in': 'M124 224 H112',
  'again2-out': 'M112 312 H124',
  'again2-in': 'M216 312 H228',
  'again3-out': 'M112 356 H124',
  'again3-in': 'M216 356 H228',
}

// 곁말은 자기 시나리오에서만 보이고, B 박스 안에서 B가 그 세그먼트를 어떻게 했는지를 그 세그먼트와 같은 줄에 적는다.
const notes = [
  { id: 'accept-0', x: 252, y: 52, scenarios: ['discard'] },
  { id: 'accept-1', x: 252, y: 96, scenarios: ['discard'] },
  { id: 'lost', x: 252, y: 140, scenarios: ['discard'] },
  { id: 'drop', x: 252, y: 184, scenarios: ['discard'] },
  { id: 'accept-again-2', x: 252, y: 316, scenarios: ['resend'] },
  { id: 'accept-again-3', x: 252, y: 360, scenarios: ['resend'] },
]

// 가로형도 같은 꼴로 두 박스 사이를 넓힌다.
const wideNodes = [
  { id: 'seg-0', x: 208, y: 32, width: 112 },
  { id: 'seg-1', x: 208, y: 76, width: 112 },
  { id: 'seg-2', x: 208, y: 120, width: 112 },
  { id: 'seg-3', x: 208, y: 164, width: 112 },
  { id: 'ack-2', x: 208, y: 208, width: 112 },
  { id: 'timer-expired', x: 24, y: 252, width: 136 },
  { id: 'seg-2-again', x: 208, y: 296, width: 112 },
  { id: 'seg-3-again', x: 208, y: 340, width: 112 },
]

const wideGroups = [
  { id: 'sender', x: 8, y: 8, width: 168, height: 368, labelX: 12, labelY: 20 },
  { id: 'receiver', x: 352, y: 8, width: 80, height: 368, labelX: 356, labelY: 20 },
]

const widePaths: Record<string, string> = {
  'seg0-out': 'M176 48 H208',
  'seg0-in': 'M320 48 H352',
  'seg1-out': 'M176 92 H208',
  'seg1-in': 'M320 92 H352',
  'seg2-out': 'M176 136 H208',
  'seg3-out': 'M176 180 H208',
  'seg3-in': 'M320 180 H352',
  'ack-out': 'M352 224 H320',
  'ack-in': 'M208 224 H176',
  'again2-out': 'M176 312 H208',
  'again2-in': 'M320 312 H352',
  'again3-out': 'M176 356 H208',
  'again3-in': 'M320 356 H352',
}

// 곁말의 자리만 배치마다 다르다. 보이는 시나리오는 세로형에서 id로 가져온다.
const wideNotes = [
  { id: 'accept-0', x: 392, y: 52 },
  { id: 'accept-1', x: 392, y: 96 },
  { id: 'lost', x: 392, y: 140 },
  { id: 'drop', x: 392, y: 184 },
  { id: 'accept-again-2', x: 392, y: 316 },
  { id: 'accept-again-3', x: 392, y: 360 },
]

// 받는 쪽이 버린다: B는 세그먼트 0·1을 받아들이고, 2는 닿지 않으며(곁말 「사라짐」), 오류 없이 닿은 3은 차례가 아니라 버린 뒤(곁말 「버림」)
// 「ACK: 다음은 2」를 보낸다. 빠진 것부터 다시: 세그먼트 2의 타이머가 끝나 A가 2와 3을 차례대로 다시 보내고, B가 둘을 받아들인다.
export const goBackNScenarios: DiagramScenario[] = [
  {
    id: 'discard',
    nodes: ['seg-0', 'seg-1', 'seg-2', 'seg-3', 'ack-2'],
    paths: ['seg0-out', 'seg0-in', 'seg1-out', 'seg1-in', 'seg2-out', 'seg3-out', 'seg3-in', 'ack-out', 'ack-in'],
  },
  { id: 'resend', nodes: ['timer-expired', 'seg-2-again', 'seg-3-again'], paths: ['again2-out', 'again2-in', 'again3-out', 'again3-in'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function GoBackNDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-go-back-n-arrow`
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
      scenarios={goBackNScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 384' : '0 0 280 384'}>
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
