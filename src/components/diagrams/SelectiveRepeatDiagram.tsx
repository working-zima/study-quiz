import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['tcp-retransmission'].diagrams['selective-repeat']

// 세로형은 왼쪽에 보내는 쪽 호스트 A의 박스를, 오른쪽에 받는 쪽 호스트 B의 박스를 세운다. 두 박스 사이에는 처음 보낸 세그먼트 0~3,
// B가 받은 세그먼트마다 보내는 개별 확인 응답(0·1·3), 다시 보낸 세그먼트 2를 일어나는 차례대로 한 줄에 하나씩 위에서 아래로 놓고,
// A 박스 안에는 세그먼트 2의 타이머가 끝나는 것을 그 차례의 줄에 둔다. 처음 보낸 세그먼트 2와 다시 보낸 세그먼트 2는 서로 다른 노드다.
// 노드는 모두 회색이다. B 박스는 곁말 「차례대로 넘김」이 들어가도록 Go-Back-N 도식보다 넓다.
const nodes = [
  { id: 'seg-0', x: 100, y: 32, width: 80 },
  { id: 'seg-1', x: 100, y: 76, width: 80 },
  { id: 'seg-2', x: 100, y: 120, width: 80 },
  { id: 'seg-3', x: 100, y: 164, width: 80 },
  { id: 'ack-0', x: 100, y: 208, width: 80 },
  { id: 'ack-1', x: 100, y: 252, width: 80 },
  { id: 'ack-3', x: 100, y: 296, width: 80 },
  { id: 'timer-expired', x: 8, y: 340, width: 76 },
  { id: 'seg-2-again', x: 100, y: 384, width: 80 },
]

const groups = [
  { id: 'sender', x: 4, y: 8, width: 84, height: 412, labelX: 8, labelY: 20 },
  { id: 'receiver', x: 192, y: 8, width: 84, height: 412, labelX: 196, labelY: 20 },
]

// 처음 보낸 세그먼트 2는 받는 쪽에 닿는 경로가 없다 — 오는 길에 사라졌다.
const paths: Record<string, string> = {
  'seg0-out': 'M88 48 H100',
  'seg0-in': 'M180 48 H192',
  'seg1-out': 'M88 92 H100',
  'seg1-in': 'M180 92 H192',
  'seg2-out': 'M88 136 H100',
  'seg3-out': 'M88 180 H100',
  'seg3-in': 'M180 180 H192',
  'ack0-out': 'M192 224 H180',
  'ack0-in': 'M100 224 H88',
  'ack1-out': 'M192 268 H180',
  'ack1-in': 'M100 268 H88',
  'ack3-out': 'M192 312 H180',
  'ack3-in': 'M100 312 H88',
  'again2-out': 'M88 400 H100',
  'again2-in': 'M180 400 H192',
}

// 곁말은 자기 시나리오에서만 보이고, B 박스 안에서 B가 그 세그먼트를 어떻게 했는지를 그 세그먼트와 같은 줄에 적는다.
const notes = [
  { id: 'accept-0', x: 234, y: 52, scenarios: ['buffer'] },
  { id: 'accept-1', x: 234, y: 96, scenarios: ['buffer'] },
  { id: 'lost', x: 234, y: 140, scenarios: ['buffer'] },
  { id: 'hold', x: 234, y: 184, scenarios: ['buffer'] },
  { id: 'pass', x: 234, y: 404, scenarios: ['resend'] },
]

// 가로형도 같은 꼴로 두 박스 사이를 넓힌다.
const wideNodes = [
  { id: 'seg-0', x: 208, y: 32, width: 112 },
  { id: 'seg-1', x: 208, y: 76, width: 112 },
  { id: 'seg-2', x: 208, y: 120, width: 112 },
  { id: 'seg-3', x: 208, y: 164, width: 112 },
  { id: 'ack-0', x: 208, y: 208, width: 112 },
  { id: 'ack-1', x: 208, y: 252, width: 112 },
  { id: 'ack-3', x: 208, y: 296, width: 112 },
  { id: 'timer-expired', x: 24, y: 340, width: 136 },
  { id: 'seg-2-again', x: 208, y: 384, width: 112 },
]

const wideGroups = [
  { id: 'sender', x: 8, y: 8, width: 168, height: 412, labelX: 12, labelY: 20 },
  { id: 'receiver', x: 352, y: 8, width: 80, height: 412, labelX: 356, labelY: 20 },
]

const widePaths: Record<string, string> = {
  'seg0-out': 'M176 48 H208',
  'seg0-in': 'M320 48 H352',
  'seg1-out': 'M176 92 H208',
  'seg1-in': 'M320 92 H352',
  'seg2-out': 'M176 136 H208',
  'seg3-out': 'M176 180 H208',
  'seg3-in': 'M320 180 H352',
  'ack0-out': 'M352 224 H320',
  'ack0-in': 'M208 224 H176',
  'ack1-out': 'M352 268 H320',
  'ack1-in': 'M208 268 H176',
  'ack3-out': 'M352 312 H320',
  'ack3-in': 'M208 312 H176',
  'again2-out': 'M176 400 H208',
  'again2-in': 'M320 400 H352',
}

// 곁말의 자리만 배치마다 다르다. 보이는 시나리오는 세로형에서 id로 가져온다.
const wideNotes = [
  { id: 'accept-0', x: 392, y: 52 },
  { id: 'accept-1', x: 392, y: 96 },
  { id: 'lost', x: 392, y: 140 },
  { id: 'hold', x: 392, y: 184 },
  { id: 'pass', x: 392, y: 404 },
]

// 받아 둔다: B는 세그먼트 0·1을 받아들이고, 2는 닿지 않으며(곁말 「사라짐」), 오류 없이 닿은 3은 버리지 않고 받아 둔다(곁말 「받아 둠」).
// B는 받은 세그먼트마다 「ACK: 0 받음」·「ACK: 1 받음」·「ACK: 3 받음」을 따로 보낸다.
// 빠진 것만 다시: 세그먼트 2의 타이머가 끝나 A가 세그먼트 2 하나만 다시 보내고, B가 받아 둔 3과 함께 2·3을 차례대로 넘긴다.
export const selectiveRepeatScenarios: DiagramScenario[] = [
  {
    id: 'buffer',
    nodes: ['seg-0', 'seg-1', 'seg-2', 'seg-3', 'ack-0', 'ack-1', 'ack-3'],
    paths: ['seg0-out', 'seg0-in', 'seg1-out', 'seg1-in', 'seg2-out', 'seg3-out', 'seg3-in', 'ack0-out', 'ack0-in', 'ack1-out', 'ack1-in', 'ack3-out', 'ack3-in'],
  },
  { id: 'resend', nodes: ['timer-expired', 'seg-2-again'], paths: ['again2-out', 'again2-in'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function SelectiveRepeatDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-selective-repeat-arrow`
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
      scenarios={selectiveRepeatScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 428' : '0 0 280 428'}>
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
