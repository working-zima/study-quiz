import { useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-messages'].diagrams['safe-idempotent']

// 세로형은 위에서부터 「안전하고 멱등」·「안전하지 않지만 멱등」·「안전하지 않고 멱등도 아님」 박스를 쌓고,
// 박스마다 그 묶음의 메서드 상자를 한 줄에 놓은 뒤 그 아래 빈자리에 같은 요청을 거듭 보낸 결과 곁말을 둔다.
// 겹친 원을 그리지 않는다 — 메서드 하나는 상자 하나로, 한 박스에만 든다. 노드는 모두 회색이고 경로는 없다.
const nodes = [
  { id: 'get', x: 16, y: 28, width: 48 },
  { id: 'head', x: 72, y: 28, width: 48 },
  { id: 'options', x: 128, y: 28, width: 64 },
  { id: 'trace', x: 200, y: 28, width: 56 },
  { id: 'put', x: 16, y: 108, width: 48 },
  { id: 'delete', x: 72, y: 108, width: 56 },
  { id: 'post', x: 16, y: 188, width: 48 },
  { id: 'patch', x: 72, y: 188, width: 56 },
  { id: 'connect', x: 136, y: 188, width: 64 },
]

const groups = [
  { id: 'safe-box', x: 4, y: 8, width: 272, height: 72, labelX: 8, labelY: 21 },
  { id: 'idempotent-box', x: 4, y: 88, width: 272, height: 72, labelX: 8, labelY: 101 },
  { id: 'neither-box', x: 4, y: 168, width: 272, height: 72, labelX: 8, labelY: 181 },
]

type Note = { id: string, x: number, y: number }

// 곁말은 늘 보이고, 자기 박스 안의 메서드 상자가 하나라도 선명하면 선명하다.
const noteMembers: Record<string, string[]> = {
  'safe-note': ['get', 'head', 'options', 'trace'],
  'idempotent-note': ['put', 'delete'],
  'neither-note': ['post', 'patch', 'connect'],
}

const notes: Note[] = [
  { id: 'safe-note', x: 16, y: 74 },
  { id: 'idempotent-note', x: 16, y: 154 },
  { id: 'neither-note', x: 16, y: 234 },
]

// 가로형은 같은 세 박스를 위아래로 쌓되 높이를 줄이고, 곁말을 메서드 상자 줄의 오른쪽 빈자리에 둔다.
const wideNodes = [
  { id: 'get', x: 20, y: 28, width: 48 },
  { id: 'head', x: 76, y: 28, width: 48 },
  { id: 'options', x: 132, y: 28, width: 64 },
  { id: 'trace', x: 204, y: 28, width: 56 },
  { id: 'put', x: 20, y: 96, width: 48 },
  { id: 'delete', x: 76, y: 96, width: 56 },
  { id: 'post', x: 20, y: 164, width: 48 },
  { id: 'patch', x: 76, y: 164, width: 56 },
  { id: 'connect', x: 140, y: 164, width: 64 },
]

const wideGroups = [
  { id: 'safe-box', x: 8, y: 8, width: 424, height: 60, labelX: 12, labelY: 21 },
  { id: 'idempotent-box', x: 8, y: 76, width: 424, height: 60, labelX: 12, labelY: 89 },
  { id: 'neither-box', x: 8, y: 144, width: 424, height: 60, labelX: 12, labelY: 157 },
]

const wideNotes: Note[] = [
  { id: 'safe-note', x: 276, y: 48 },
  { id: 'idempotent-note', x: 148, y: 116 },
  { id: 'neither-note', x: 220, y: 184 },
]

// 안전한 메서드는 첫 박스의 넷, 멱등 메서드는 첫 박스와 둘째 박스의 여섯, 멱등이 아닌 메서드는 셋째 박스의 셋이다.
// 묶음 그림이라 화살표가 없다.
export const safeIdempotentScenarios: DiagramScenario[] = [
  { id: 'safe', nodes: ['get', 'head', 'options', 'trace'], paths: [] },
  { id: 'idempotent', nodes: ['get', 'head', 'options', 'trace', 'put', 'delete'], paths: [] },
  { id: 'neither', nodes: ['post', 'patch', 'connect'], paths: [] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function SafeIdempotentDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const opacityOf = (id: string) => (active && !active.nodes.includes(id) ? 0.25 : 1)
  const noteOpacityOf = (id: string) => (active && !noteMembers[id].some((member) => active.nodes.includes(member)) ? 0.25 : 1)
  const wide = useWideDiagram()
  const layoutNodes = wide ? wideNodes : nodes
  const layoutGroups = wide ? wideGroups : groups
  const layoutNotes = wide ? wideNotes : notes

  return (
    <DiagramFrame
      label={text.label}
      question={text.question}
      idleCaption={text.idleCaption}
      legend={text.legend}
      scenarios={safeIdempotentScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 212' : '0 0 280 248'}>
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

          {layoutNodes.map((node) => (
            <g key={node.id} data-node={node.id} opacity={opacityOf(node.id)}>
              <rect className="fill-panel stroke-disabled" x={node.x} y={node.y} width={node.width} height="32" rx="4" strokeWidth="1.5" />
              <text className="fill-title" x={node.x + node.width / 2} y={node.y + 16} dominantBaseline="central" textAnchor="middle" fontSize="10">
                {text.nodes[node.id]}
              </text>
            </g>
          ))}

          {layoutNotes.map((note) => (
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} className="fill-muted" fontSize="9" opacity={noteOpacityOf(note.id)}>
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
