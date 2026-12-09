import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['tcp-retransmission'].diagrams['arq-loop']

// 세로형은 왼쪽에 보내는 쪽 호스트 A의 박스를 넓게, 오른쪽에 받는 쪽 호스트 B의 박스를 좁게 세운다. A 박스 안에는 A의 타이머가 어떻게 되는지를,
// 두 박스 사이에는 오가는 세그먼트와 확인 응답을 일어나는 차례대로 위에서 아래로 놓는다. 방향은 노드 양옆의 짧은 화살표가 보인다.
// 처음 보낸 세그먼트 0과 다시 보낸 세그먼트 0은 서로 다른 노드다. 노드는 모두 회색이다.
const nodes = [
  { id: 'timer-on', x: 8, y: 32, width: 100 },
  { id: 'seg-0', x: 124, y: 32, width: 92 },
  { id: 'timer-off', x: 8, y: 76, width: 100 },
  { id: 'ack', x: 124, y: 76, width: 92 },
  { id: 'timer-expired', x: 8, y: 120, width: 100 },
  { id: 'resend', x: 8, y: 164, width: 100 },
  { id: 'seg-again', x: 124, y: 164, width: 92 },
]

const groups = [
  { id: 'sender', x: 4, y: 8, width: 108, height: 192, labelX: 8, labelY: 20 },
  { id: 'receiver', x: 228, y: 8, width: 48, height: 192, labelX: 232, labelY: 20 },
]

const paths: Record<string, string> = {
  'seg-out': 'M112 48 H124',
  'seg-in': 'M216 48 H228',
  'ack-out': 'M228 92 H216',
  'ack-in': 'M124 92 H112',
  'again-out': 'M112 180 H124',
  'again-in': 'M216 180 H228',
}

// 곁말은 자기 시나리오에서만 보이고, B 박스 안에서 사라진 세그먼트와 같은 줄에 놓인다.
const notes = [
  { id: 'lost', x: 252, y: 52, scenarios: ['lost'] },
]

// 가로형도 같은 꼴로 두 박스 사이를 넓힌다.
const wideNodes = [
  { id: 'timer-on', x: 24, y: 32, width: 136 },
  { id: 'seg-0', x: 208, y: 32, width: 112 },
  { id: 'timer-off', x: 24, y: 76, width: 136 },
  { id: 'ack', x: 208, y: 76, width: 112 },
  { id: 'timer-expired', x: 24, y: 120, width: 136 },
  { id: 'resend', x: 24, y: 164, width: 136 },
  { id: 'seg-again', x: 208, y: 164, width: 112 },
]

const wideGroups = [
  { id: 'sender', x: 8, y: 8, width: 168, height: 192, labelX: 12, labelY: 20 },
  { id: 'receiver', x: 352, y: 8, width: 80, height: 192, labelX: 356, labelY: 20 },
]

const widePaths: Record<string, string> = {
  'seg-out': 'M176 48 H208',
  'seg-in': 'M320 48 H352',
  'ack-out': 'M352 92 H320',
  'ack-in': 'M208 92 H176',
  'again-out': 'M176 180 H208',
  'again-in': 'M320 180 H352',
}

// 곁말의 자리만 배치마다 다르다. 보이는 시나리오는 세로형에서 id로 가져온다.
const wideNotes = [
  { id: 'lost', x: 392, y: 52 },
]

// 확인 응답이 온다: 세그먼트 0이 B에 닿고, 확인 응답이 A에 닿아 A가 타이머를 끈다.
// 확인 응답이 오지 않는다: 세그먼트 0은 B에 닿지 않고(곁말 「사라짐」), A의 타이머가 끝나 세그먼트 0을 다시 보낸다.
export const arqLoopScenarios: DiagramScenario[] = [
  { id: 'ack', nodes: ['timer-on', 'seg-0', 'timer-off', 'ack'], paths: ['seg-out', 'seg-in', 'ack-out', 'ack-in'] },
  { id: 'lost', nodes: ['timer-on', 'seg-0', 'timer-expired', 'resend', 'seg-again'], paths: ['seg-out', 'again-out', 'again-in'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function ArqLoopDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-arq-loop-arrow`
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
      scenarios={arqLoopScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 208' : '0 0 280 208'}>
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
