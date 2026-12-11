import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-basics'].diagrams['http-versions']

// 판마다 박스 하나(HTTP/1.0·HTTP/1.1·HTTP/2)에 문서와 그림 a·그림 b를 받는 연결의 모습을 노드로 그린다.
// HTTP/1.0은 연결 셋이 저마다 자원 하나를, HTTP/1.1은 연결 하나가 자원 셋을 위에서 아래로 차례대로, HTTP/2는 연결 하나가 문서 뒤에 두 그림을
// 같은 높이에 나란히(함께) 잇는다. 맨 아래 뜻 노드는 어느 박스에도 들지 않는다. 280 폭에서는 박스를 위아래로, 가로형에서는 나란히 놓는다.
// 노드는 모두 회색이다.
const nodes = [
  { id: 'v10-conn-1', x: 12, y: 28, width: 64 },
  { id: 'v10-doc', x: 108, y: 28, width: 64 },
  { id: 'v10-conn-2', x: 12, y: 68, width: 64 },
  { id: 'v10-img-a', x: 108, y: 68, width: 64 },
  { id: 'v10-conn-3', x: 12, y: 108, width: 64 },
  { id: 'v10-img-b', x: 108, y: 108, width: 64 },
  { id: 'v11-conn', x: 12, y: 180, width: 64 },
  { id: 'v11-doc', x: 108, y: 180, width: 64 },
  { id: 'v11-img-a', x: 108, y: 228, width: 64 },
  { id: 'v11-img-b', x: 108, y: 276, width: 64 },
  { id: 'v2-conn', x: 12, y: 348, width: 64 },
  { id: 'v2-doc', x: 108, y: 348, width: 64 },
  { id: 'v2-img-a', x: 108, y: 396, width: 64 },
  { id: 'v2-img-b', x: 188, y: 396, width: 64 },
  { id: 'meaning', x: 56, y: 448, width: 168 },
]

const groups = [
  { id: 'v10', x: 4, y: 4, width: 272, height: 144, labelX: 10, labelY: 17 },
  { id: 'v11', x: 4, y: 156, width: 272, height: 160, labelX: 10, labelY: 169 },
  { id: 'v2', x: 4, y: 324, width: 272, height: 112, labelX: 10, labelY: 337 },
]

// 화살표는 연결에서 시작해 그 연결로 받는 차례를 잇는다.
const paths: Record<string, string> = {
  'v10-open-1': 'M76 44 H108',
  'v10-open-2': 'M76 84 H108',
  'v10-open-3': 'M76 124 H108',
  'v11-open': 'M76 196 H108',
  'v11-doc-a': 'M140 212 V228',
  'v11-a-b': 'M140 260 V276',
  'v2-open': 'M76 364 H108',
  'v2-doc-a': 'M140 380 V396',
  'v2-doc-b': 'M172 372 H220 V396',
}

type NoteAnchor = 'end' | 'middle'

// 판마다의 곁말은 그 박스의 머리줄 오른쪽 끝에, 「함께 따른다」는 뜻 노드 바로 아래에 놓인다.
const notes: { id: string, x: number, y: number, anchor: NoteAnchor, scenarios: string[] }[] = [
  { id: 'v10-note', x: 268, y: 17, anchor: 'end', scenarios: ['v10'] },
  { id: 'v11-note', x: 268, y: 169, anchor: 'end', scenarios: ['v11'] },
  { id: 'v2-note', x: 268, y: 337, anchor: 'end', scenarios: ['v2'] },
  { id: 'same-note', x: 140, y: 498, anchor: 'middle', scenarios: ['v11', 'v2'] },
]

// 가로형은 세 박스를 나란히 세운다. HTTP/2 박스의 그림 a는 연결 아래, 그림 b는 문서 아래에 같은 높이로 놓인다.
const wideNodes = [
  { id: 'v10-conn-1', x: 14, y: 28, width: 52 },
  { id: 'v10-doc', x: 82, y: 28, width: 52 },
  { id: 'v10-conn-2', x: 14, y: 68, width: 52 },
  { id: 'v10-img-a', x: 82, y: 68, width: 52 },
  { id: 'v10-conn-3', x: 14, y: 108, width: 52 },
  { id: 'v10-img-b', x: 82, y: 108, width: 52 },
  { id: 'v11-conn', x: 160, y: 28, width: 52 },
  { id: 'v11-doc', x: 228, y: 28, width: 52 },
  { id: 'v11-img-a', x: 228, y: 76, width: 52 },
  { id: 'v11-img-b', x: 228, y: 124, width: 52 },
  { id: 'v2-conn', x: 306, y: 28, width: 52 },
  { id: 'v2-doc', x: 374, y: 28, width: 52 },
  { id: 'v2-img-a', x: 306, y: 76, width: 52 },
  { id: 'v2-img-b', x: 374, y: 76, width: 52 },
  { id: 'meaning', x: 136, y: 196, width: 168 },
]

const wideGroups = [
  { id: 'v10', x: 4, y: 4, width: 140, height: 176, labelX: 10, labelY: 17 },
  { id: 'v11', x: 150, y: 4, width: 140, height: 176, labelX: 156, labelY: 17 },
  { id: 'v2', x: 296, y: 4, width: 140, height: 176, labelX: 302, labelY: 17 },
]

const widePaths: Record<string, string> = {
  'v10-open-1': 'M66 44 H82',
  'v10-open-2': 'M66 84 H82',
  'v10-open-3': 'M66 124 H82',
  'v11-open': 'M212 44 H228',
  'v11-doc-a': 'M254 60 V76',
  'v11-a-b': 'M254 108 V124',
  'v2-open': 'M358 44 H374',
  'v2-doc-a': 'M384 60 V68 H332 V76',
  'v2-doc-b': 'M408 60 V76',
}

// 곁말의 자리만 배치마다 다르다. 판마다의 곁말은 박스 아래쪽 가운데에 놓인다. 보이는 시나리오는 세로형에서 id로 가져온다.
const wideNotes: { id: string, x: number, y: number, anchor: NoteAnchor }[] = [
  { id: 'v10-note', x: 74, y: 172, anchor: 'middle' },
  { id: 'v11-note', x: 220, y: 172, anchor: 'middle' },
  { id: 'v2-note', x: 366, y: 172, anchor: 'middle' },
  { id: 'same-note', x: 220, y: 248, anchor: 'middle' },
]

// HTTP/1.0: 연결 셋이 저마다 자원 하나. HTTP/1.1: 연결 하나에서 문서 → 그림 a → 그림 b. HTTP/2: 연결 하나에서 문서 뒤에 두 그림을 함께.
// 지금 쓰이는 두 판(HTTP/1.1·HTTP/2)에서는 같은 뜻을 따른다는 뜻 노드도 선명하다.
export const httpVersionsScenarios: DiagramScenario[] = [
  {
    id: 'v10',
    nodes: ['v10-conn-1', 'v10-doc', 'v10-conn-2', 'v10-img-a', 'v10-conn-3', 'v10-img-b'],
    paths: ['v10-open-1', 'v10-open-2', 'v10-open-3'],
  },
  {
    id: 'v11',
    nodes: ['v11-conn', 'v11-doc', 'v11-img-a', 'v11-img-b', 'meaning'],
    paths: ['v11-open', 'v11-doc-a', 'v11-a-b'],
  },
  {
    id: 'v2',
    nodes: ['v2-conn', 'v2-doc', 'v2-img-a', 'v2-img-b', 'meaning'],
    paths: ['v2-open', 'v2-doc-a', 'v2-doc-b'],
  },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function HttpVersionsDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-http-versions-arrow`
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
      scenarios={httpVersionsScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 256' : '0 0 280 508'}>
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
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} textAnchor={note.anchor} className="fill-muted" fontSize="9">
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
