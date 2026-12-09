import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['tcp-retransmission'].diagrams['stop-and-wait']

// 세로형은 왼쪽에 보내는 쪽 호스트 A의 박스를, 오른쪽에 받는 쪽 호스트 B의 박스를 세운다. 두 박스 사이에는 오가는 세그먼트와
// 확인 응답을 일어나는 차례대로 한 줄에 하나씩 위에서 아래로 놓고, A 박스 안에는 A의 타이머가 끝나는 것을 그 차례의 줄에 둔다.
// 방향은 노드 양옆의 짧은 화살표가 보인다. 처음 보낸 세그먼트 1과 다시 보낸 세그먼트 1은 서로 다른 노드다. 노드는 모두 회색이다.
const nodes = [
  { id: 'seg-0', x: 124, y: 32, width: 92 },
  { id: 'ack-1', x: 124, y: 76, width: 92 },
  { id: 'seg-1', x: 124, y: 120, width: 92 },
  { id: 'timer-expired', x: 8, y: 164, width: 100 },
  { id: 'seg-1-again', x: 124, y: 208, width: 92 },
  { id: 'ack-2', x: 124, y: 252, width: 92 },
]

const groups = [
  { id: 'sender', x: 4, y: 8, width: 108, height: 284, labelX: 8, labelY: 20 },
  { id: 'receiver', x: 228, y: 8, width: 48, height: 284, labelX: 232, labelY: 20 },
]

// 세그먼트 1은 받는 쪽에 닿는 경로가 없다 — 오는 길에 사라졌다.
const paths: Record<string, string> = {
  'seg0-out': 'M112 48 H124',
  'seg0-in': 'M216 48 H228',
  'ack1-out': 'M228 92 H216',
  'ack1-in': 'M124 92 H112',
  'seg1-out': 'M112 136 H124',
  'again-out': 'M112 224 H124',
  'again-in': 'M216 224 H228',
  'ack2-out': 'M228 268 H216',
  'ack2-in': 'M124 268 H112',
}

// 곁말은 자기 시나리오에서만 보인다. 「보내지 않고 기다림」은 A 박스 안, 세그먼트 0과 그 확인 응답 사이에 놓이고,
// 「사라짐」은 B 박스 안에서 사라진 세그먼트 1과 같은 줄에 놓인다.
const notes = [
  { id: 'wait', x: 58, y: 74, scenarios: ['normal'] },
  { id: 'lost', x: 252, y: 140, scenarios: ['loss'] },
]

// 가로형도 같은 꼴로 두 박스 사이를 넓힌다.
const wideNodes = [
  { id: 'seg-0', x: 208, y: 32, width: 112 },
  { id: 'ack-1', x: 208, y: 76, width: 112 },
  { id: 'seg-1', x: 208, y: 120, width: 112 },
  { id: 'timer-expired', x: 24, y: 164, width: 136 },
  { id: 'seg-1-again', x: 208, y: 208, width: 112 },
  { id: 'ack-2', x: 208, y: 252, width: 112 },
]

const wideGroups = [
  { id: 'sender', x: 8, y: 8, width: 168, height: 284, labelX: 12, labelY: 20 },
  { id: 'receiver', x: 352, y: 8, width: 80, height: 284, labelX: 356, labelY: 20 },
]

const widePaths: Record<string, string> = {
  'seg0-out': 'M176 48 H208',
  'seg0-in': 'M320 48 H352',
  'ack1-out': 'M352 92 H320',
  'ack1-in': 'M208 92 H176',
  'seg1-out': 'M176 136 H208',
  'again-out': 'M176 224 H208',
  'again-in': 'M320 224 H352',
  'ack2-out': 'M352 268 H320',
  'ack2-in': 'M208 268 H176',
}

// 곁말의 자리만 배치마다 다르다. 보이는 시나리오는 세로형에서 id로 가져온다.
const wideNotes = [
  { id: 'wait', x: 92, y: 74 },
  { id: 'lost', x: 392, y: 140 },
]

// 하나씩 주고받기: A가 세그먼트 0을 보내고 기다린다. B의 「ACK: 다음은 1」이 A에 닿아야 다음 것을 보낸다.
// 사라졌을 때: 세그먼트 1이 B에 닿지 않아(곁말 「사라짐」) A의 타이머가 끝나고, A가 같은 세그먼트 1을 다시 보내 그 확인 응답을 받는다.
export const stopAndWaitScenarios: DiagramScenario[] = [
  { id: 'normal', nodes: ['seg-0', 'ack-1'], paths: ['seg0-out', 'seg0-in', 'ack1-out', 'ack1-in'] },
  { id: 'loss', nodes: ['seg-1', 'timer-expired', 'seg-1-again', 'ack-2'], paths: ['seg1-out', 'again-out', 'again-in', 'ack2-out', 'ack2-in'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function StopAndWaitDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-stop-and-wait-arrow`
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
      scenarios={stopAndWaitScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 300' : '0 0 280 300'}>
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
