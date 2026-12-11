import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-basics'].diagrams['http2-streams']

// 위 박스는 HTTP/1.1의 연결 하나, 아래 박스는 HTTP/2의 연결 하나다. 박스 안의 노드는 서버가 보낸 응답이나 프레임이 브라우저에 닿는 차례대로
// 위에서 아래로 놓고, 왼쪽 열에는 그림 a의 것을, 오른쪽 열에는 그림 b의 것을 둔다. 화살표는 그 차례를 잇는다.
// HTTP/1.1은 그림 a 응답이 다 온 뒤에 그림 b 응답이 오고, HTTP/2는 두 그림의 프레임이 두 열을 번갈아 오다가 그림 a의 프레임 3보다 먼저 그림 b가 끝난다.
// 280 폭에는 브라우저·서버 기둥까지 둘 자리가 없어, 박스가 연결을, 노드의 차례가 닿는 차례를 맡는다. 노드는 모두 회색이다.
const nodes = [
  { id: 'h1-a', x: 16, y: 28, width: 112 },
  { id: 'h1-b', x: 152, y: 76, width: 112 },
  { id: 'h1-done', x: 152, y: 124, width: 112 },
  { id: 'h2-a1', x: 16, y: 220, width: 112 },
  { id: 'h2-b1', x: 152, y: 268, width: 112 },
  { id: 'h2-a2', x: 16, y: 316, width: 112 },
  { id: 'h2-b2', x: 152, y: 364, width: 112 },
  { id: 'h2-done', x: 152, y: 412, width: 112 },
  { id: 'h2-a3', x: 16, y: 460, width: 112 },
]

const groups = [
  { id: 'http11', x: 4, y: 4, width: 272, height: 164, labelX: 10, labelY: 17 },
  { id: 'http2', x: 4, y: 180, width: 272, height: 320, labelX: 10, labelY: 193 },
]

// 화살표는 앞 노드의 옆 변에서 나가 다음 노드의 위 변으로 들어간다. 두 열을 번갈아 가므로 가로 선분은 늘 비어 있는 칸을 지난다.
const paths: Record<string, string> = {
  'h1-a-b': 'M128 44 H208 V76',
  'h1-b-done': 'M208 108 V124',
  'h2-a1-b1': 'M128 236 H208 V268',
  'h2-b1-a2': 'M152 284 H72 V316',
  'h2-a2-b2': 'M128 332 H208 V364',
  'h2-b2-done': 'M208 396 V412',
  'h2-done-a3': 'M152 428 H72 V460',
}

type NoteAnchor = 'end' | 'middle'

// 박스마다의 곁말은 그 박스의 머리줄 오른쪽 끝에, 스트림 이름은 HTTP/2 박스의 두 열 위에 놓인다.
const notes: { id: string, x: number, y: number, anchor: NoteAnchor, scenarios: string[] }[] = [
  { id: 'h1-note', x: 268, y: 17, anchor: 'end', scenarios: ['http11'] },
  { id: 'h2-note', x: 268, y: 193, anchor: 'end', scenarios: ['http2'] },
  { id: 'h2-col-a', x: 72, y: 210, anchor: 'middle', scenarios: ['http2'] },
  { id: 'h2-col-b', x: 208, y: 210, anchor: 'middle', scenarios: ['http2'] },
]

// 가로형도 같은 꼴로 폭만 넓힌다. 두 열이 넓어지고 가운데로 모인다.
const wideNodes = [
  { id: 'h1-a', x: 56, y: 28, width: 140 },
  { id: 'h1-b', x: 244, y: 76, width: 140 },
  { id: 'h1-done', x: 244, y: 124, width: 140 },
  { id: 'h2-a1', x: 56, y: 220, width: 140 },
  { id: 'h2-b1', x: 244, y: 268, width: 140 },
  { id: 'h2-a2', x: 56, y: 316, width: 140 },
  { id: 'h2-b2', x: 244, y: 364, width: 140 },
  { id: 'h2-done', x: 244, y: 412, width: 140 },
  { id: 'h2-a3', x: 56, y: 460, width: 140 },
]

const wideGroups = [
  { id: 'http11', x: 8, y: 4, width: 424, height: 164, labelX: 16, labelY: 17 },
  { id: 'http2', x: 8, y: 180, width: 424, height: 320, labelX: 16, labelY: 193 },
]

const widePaths: Record<string, string> = {
  'h1-a-b': 'M196 44 H314 V76',
  'h1-b-done': 'M314 108 V124',
  'h2-a1-b1': 'M196 236 H314 V268',
  'h2-b1-a2': 'M244 284 H126 V316',
  'h2-a2-b2': 'M196 332 H314 V364',
  'h2-b2-done': 'M314 396 V412',
  'h2-done-a3': 'M244 428 H126 V460',
}

// 곁말의 자리만 배치마다 다르다. 보이는 시나리오는 세로형에서 id로 가져온다.
const wideNotes: { id: string, x: number, y: number, anchor: NoteAnchor }[] = [
  { id: 'h1-note', x: 424, y: 17, anchor: 'end' },
  { id: 'h2-note', x: 424, y: 193, anchor: 'end' },
  { id: 'h2-col-a', x: 126, y: 210, anchor: 'middle' },
  { id: 'h2-col-b', x: 314, y: 210, anchor: 'middle' },
]

// HTTP/1.1: 그림 a 응답 → 그림 b 응답 → 그림 b 받기 끝. HTTP/2: 그림 a·b의 프레임이 번갈아 오고, 그림 a의 프레임 3보다 먼저 그림 b 받기가 끝난다.
export const http2StreamsScenarios: DiagramScenario[] = [
  {
    id: 'http11',
    nodes: ['h1-a', 'h1-b', 'h1-done'],
    paths: ['h1-a-b', 'h1-b-done'],
  },
  {
    id: 'http2',
    nodes: ['h2-a1', 'h2-b1', 'h2-a2', 'h2-b2', 'h2-done', 'h2-a3'],
    paths: ['h2-a1-b1', 'h2-b1-a2', 'h2-a2-b2', 'h2-b2-done', 'h2-done-a3'],
  },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function Http2StreamsDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-http2-streams-arrow`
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
      scenarios={http2StreamsScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 508' : '0 0 280 508'}>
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
