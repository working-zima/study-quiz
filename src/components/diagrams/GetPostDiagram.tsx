import { useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-messages'].diagrams['get-post']

// 세로형은 위에 GET 요청 박스, 아래에 POST 요청 박스를 두고, 박스 안에 요청 메시지의 줄을 위에서부터 차례대로 쌓는다.
// 상자 하나가 한 줄이고, 첫 줄인 요청줄만 칸으로 나눠 틈 없이 잇는다. GET의 요청 대상은 경로·?·쿼리 세 칸이다.
// 빈 줄은 「빈 줄」 상자다. 노드는 모두 회색이고 경로는 없다.
const nodes = [
  { id: 'get-method', x: 14, y: 28, width: 36 },
  { id: 'get-path', x: 50, y: 28, width: 60 },
  { id: 'get-mark', x: 110, y: 28, width: 20 },
  { id: 'get-query', x: 130, y: 28, width: 72 },
  { id: 'get-version', x: 202, y: 28, width: 64 },
  { id: 'get-host', x: 14, y: 82, width: 152 },
  { id: 'get-empty', x: 14, y: 122, width: 48 },
  { id: 'post-method', x: 14, y: 192, width: 48 },
  { id: 'post-target', x: 62, y: 192, width: 64 },
  { id: 'post-version', x: 126, y: 192, width: 64 },
  { id: 'post-host', x: 14, y: 232, width: 152 },
  { id: 'post-empty', x: 14, y: 272, width: 48 },
  { id: 'post-body', x: 14, y: 312, width: 72 },
]

const groups = [
  { id: 'get', x: 4, y: 8, width: 272, height: 156, labelX: 8, labelY: 21 },
  { id: 'post', x: 4, y: 172, width: 272, height: 182, labelX: 8, labelY: 185 },
]

type Note = { id: string, x: number, y: number, anchor: 'start' | 'middle' }

// 「본문 없음」은 늘 보이고 GET의 빈 줄 상자 오른쪽에 놓여 그 상자를 따라 흐려진다.
// 쿼리를 짚는 곁말은 GET을 골랐을 때 쿼리 칸 바로 아래에, 본문을 짚는 곁말은 POST를 골랐을 때 본문 상자 오른쪽에 보인다.
const noteOwner: Record<string, string> = { 'query-note': 'get-query', 'no-body': 'get-empty', 'body-note': 'post-body' }
const noteScenario: Record<string, string | null> = { 'query-note': 'get', 'no-body': null, 'body-note': 'post' }

const notes: Note[] = [
  { id: 'no-body', x: 72, y: 142, anchor: 'start' },
  { id: 'query-note', x: 166, y: 74, anchor: 'middle' },
  { id: 'body-note', x: 96, y: 332, anchor: 'start' },
]

// 가로형도 같은 꼴이다. 요청줄 칸이 한 박스 폭을 거의 다 쓰므로 두 박스를 나란히 두지 못하고, 세로형 그대로 가운데로 옮긴다(x를 80씩 민다).
const wideNodes = [
  { id: 'get-method', x: 94, y: 28, width: 36 },
  { id: 'get-path', x: 130, y: 28, width: 60 },
  { id: 'get-mark', x: 190, y: 28, width: 20 },
  { id: 'get-query', x: 210, y: 28, width: 72 },
  { id: 'get-version', x: 282, y: 28, width: 64 },
  { id: 'get-host', x: 94, y: 82, width: 152 },
  { id: 'get-empty', x: 94, y: 122, width: 48 },
  { id: 'post-method', x: 94, y: 192, width: 48 },
  { id: 'post-target', x: 142, y: 192, width: 64 },
  { id: 'post-version', x: 206, y: 192, width: 64 },
  { id: 'post-host', x: 94, y: 232, width: 152 },
  { id: 'post-empty', x: 94, y: 272, width: 48 },
  { id: 'post-body', x: 94, y: 312, width: 72 },
]

const wideGroups = [
  { id: 'get', x: 84, y: 8, width: 272, height: 156, labelX: 88, labelY: 21 },
  { id: 'post', x: 84, y: 172, width: 272, height: 182, labelX: 88, labelY: 185 },
]

const wideNotes: Note[] = [
  { id: 'no-body', x: 152, y: 142, anchor: 'start' },
  { id: 'query-note', x: 246, y: 74, anchor: 'middle' },
  { id: 'body-note', x: 176, y: 332, anchor: 'start' },
]

// GET: 요청줄의 쿼리에 조건을 싣고 본문 없이 빈 줄에서 끝난다. POST: 쿼리 없는 요청줄과 빈 줄 다음의 본문에 데이터를 싣는다.
// 칸 그림이라 화살표가 없다.
export const getPostScenarios: DiagramScenario[] = [
  { id: 'get', nodes: ['get-method', 'get-path', 'get-mark', 'get-query', 'get-version', 'get-host', 'get-empty'], paths: [] },
  { id: 'post', nodes: ['post-method', 'post-target', 'post-version', 'post-host', 'post-empty', 'post-body'], paths: [] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function GetPostDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const opacityOf = (id: string) => (active && !active.nodes.includes(id) ? 0.25 : 1)
  const wide = useWideDiagram()
  const layoutNodes = wide ? wideNodes : nodes
  const layoutGroups = wide ? wideGroups : groups
  const layoutNotes = (wide ? wideNotes : notes).filter((note) => noteScenario[note.id] === null || noteScenario[note.id] === active?.id)

  return (
    <DiagramFrame
      label={text.label}
      question={text.question}
      idleCaption={text.idleCaption}
      legend={text.legend}
      scenarios={getPostScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 362' : '0 0 280 362'}>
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
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} textAnchor={note.anchor} className="fill-muted" fontSize="9" opacity={opacityOf(noteOwner[note.id])}>
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
