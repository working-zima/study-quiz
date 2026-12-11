import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-basics'].diagrams['persistent-connection']

// 위 박스(요청마다 연결)와 아래 박스(지속 연결)에 같은 자원 셋 /docs/guide·/images/a.png·/images/b.png를 같은 가운데 열에 둔다.
// 위 박스는 한 줄이 연결 하나라 줄마다 연결 맺기 → 자원 → 연결 닫기를 잇고, 아래 박스는 연결 맺기 하나에서 자원 셋을 위에서 아래로 이어
// 마지막에 연결 닫기 하나로 끝난다. 280 폭에는 브라우저·서버 기둥까지 둘 자리가 없어, 자원 노드 하나가 그 자원의 요청과 응답 한 쌍을 맡는다.
// 노드는 모두 회색이다.
const nodes = [
  { id: 'pr-connect-1', x: 10, y: 28, width: 66 },
  { id: 'pr-doc', x: 90, y: 28, width: 100 },
  { id: 'pr-close-1', x: 204, y: 28, width: 66 },
  { id: 'pr-connect-2', x: 10, y: 76, width: 66 },
  { id: 'pr-img-a', x: 90, y: 76, width: 100 },
  { id: 'pr-close-2', x: 204, y: 76, width: 66 },
  { id: 'pr-connect-3', x: 10, y: 124, width: 66 },
  { id: 'pr-img-b', x: 90, y: 124, width: 100 },
  { id: 'pr-close-3', x: 204, y: 124, width: 66 },
  { id: 'pc-connect', x: 10, y: 200, width: 66 },
  { id: 'pc-doc', x: 90, y: 200, width: 100 },
  { id: 'pc-img-a', x: 90, y: 248, width: 100 },
  { id: 'pc-img-b', x: 90, y: 296, width: 100 },
  { id: 'pc-close', x: 204, y: 296, width: 66 },
]

const groups = [
  { id: 'per-request', x: 4, y: 4, width: 272, height: 160, labelX: 10, labelY: 17 },
  { id: 'persistent', x: 4, y: 176, width: 272, height: 160, labelX: 10, labelY: 189 },
]

// 화살표는 일이 일어나는 차례다. 위 박스는 줄 안에서만 잇고, 아래 박스는 같은 연결로 자원 셋을 차례로 잇는다.
const paths: Record<string, string> = {
  'pr-open-1': 'M76 44 H90',
  'pr-done-1': 'M190 44 H204',
  'pr-open-2': 'M76 92 H90',
  'pr-done-2': 'M190 92 H204',
  'pr-open-3': 'M76 140 H90',
  'pr-done-3': 'M190 140 H204',
  'pc-open': 'M76 216 H90',
  'pc-doc-a': 'M140 232 V248',
  'pc-a-b': 'M140 280 V296',
  'pc-done': 'M190 312 H204',
}

// 곁말은 자기 시나리오에서만 보이고, 그 박스의 머리줄 오른쪽 끝에 놓인다.
const notes = [
  { id: 'pr-count', x: 268, y: 17, scenarios: ['per-request'] },
  { id: 'pc-count', x: 268, y: 189, scenarios: ['persistent'] },
]

// 가로형도 같은 꼴로 폭만 넓힌다. 노드가 넓어지고 화살표가 길어진다.
const wideNodes = [
  { id: 'pr-connect-1', x: 24, y: 28, width: 96 },
  { id: 'pr-doc', x: 160, y: 28, width: 120 },
  { id: 'pr-close-1', x: 320, y: 28, width: 96 },
  { id: 'pr-connect-2', x: 24, y: 76, width: 96 },
  { id: 'pr-img-a', x: 160, y: 76, width: 120 },
  { id: 'pr-close-2', x: 320, y: 76, width: 96 },
  { id: 'pr-connect-3', x: 24, y: 124, width: 96 },
  { id: 'pr-img-b', x: 160, y: 124, width: 120 },
  { id: 'pr-close-3', x: 320, y: 124, width: 96 },
  { id: 'pc-connect', x: 24, y: 200, width: 96 },
  { id: 'pc-doc', x: 160, y: 200, width: 120 },
  { id: 'pc-img-a', x: 160, y: 248, width: 120 },
  { id: 'pc-img-b', x: 160, y: 296, width: 120 },
  { id: 'pc-close', x: 320, y: 296, width: 96 },
]

const wideGroups = [
  { id: 'per-request', x: 8, y: 4, width: 424, height: 160, labelX: 16, labelY: 17 },
  { id: 'persistent', x: 8, y: 176, width: 424, height: 160, labelX: 16, labelY: 189 },
]

const widePaths: Record<string, string> = {
  'pr-open-1': 'M120 44 H160',
  'pr-done-1': 'M280 44 H320',
  'pr-open-2': 'M120 92 H160',
  'pr-done-2': 'M280 92 H320',
  'pr-open-3': 'M120 140 H160',
  'pr-done-3': 'M280 140 H320',
  'pc-open': 'M120 216 H160',
  'pc-doc-a': 'M220 232 V248',
  'pc-a-b': 'M220 280 V296',
  'pc-done': 'M280 312 H320',
}

// 곁말의 자리만 배치마다 다르다. 보이는 시나리오는 세로형에서 id로 가져온다.
const wideNotes = [
  { id: 'pr-count', x: 416, y: 17 },
  { id: 'pc-count', x: 416, y: 189 },
]

// 요청마다 연결: 줄 셋 모두가 선명하다 — 연결 맺기와 닫기가 세 번씩. 지속 연결: 연결 맺기 하나에서 자원 셋을 이어 받고 닫기 하나로 끝난다.
export const persistentConnectionScenarios: DiagramScenario[] = [
  {
    id: 'per-request',
    nodes: ['pr-connect-1', 'pr-doc', 'pr-close-1', 'pr-connect-2', 'pr-img-a', 'pr-close-2', 'pr-connect-3', 'pr-img-b', 'pr-close-3'],
    paths: ['pr-open-1', 'pr-done-1', 'pr-open-2', 'pr-done-2', 'pr-open-3', 'pr-done-3'],
  },
  {
    id: 'persistent',
    nodes: ['pc-connect', 'pc-doc', 'pc-img-a', 'pc-img-b', 'pc-close'],
    paths: ['pc-open', 'pc-doc-a', 'pc-a-b', 'pc-done'],
  },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function PersistentConnectionDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-persistent-connection-arrow`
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
      scenarios={persistentConnectionScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 344' : '0 0 280 344'}>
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
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} textAnchor="end" className="fill-muted" fontSize="9">
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
