import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-headers'].diagrams['content-type-mime']

// 세로형은 /docs/guide의 응답 박스와 /api/notes의 응답 박스를 위아래로 쌓는다. 박스마다 Content-Type 줄을 칸으로 나눠 담는다.
// 이름 칸 Content-Type:과 값 칸들을 한 줄에 잇기에는 280 폭이 모자라므로, 이름 칸 아래 줄에 값 칸을 조금 들여 잇는다.
// 값은 빗금(/)과 쌍반점(;)에서 나눠 칸을 빈틈없이 잇고, 종류·세부 종류·매개변수 곁말을 그 칸 바로 위에 가운데를 맞춰 둔다.
// 응답 박스 바로 아래의 상자가 그 응답을 받은 브라우저가 하는 일이고, 화살표는 세부 종류 칸에서 그 상자로 내려간다. 노드는 모두 회색이다.
const nodes = [
  { id: 'a-name', x: 12, y: 28, width: 96 },
  { id: 'a-type', x: 36, y: 80, width: 40 },
  { id: 'a-slash', x: 76, y: 80, width: 20 },
  { id: 'a-sub', x: 96, y: 80, width: 40 },
  { id: 'a-semi', x: 136, y: 80, width: 20 },
  { id: 'a-param', x: 156, y: 80, width: 96 },
  { id: 'r-html', x: 56, y: 136, width: 120 },
  { id: 'b-name', x: 12, y: 204, width: 96 },
  { id: 'b-type', x: 36, y: 256, width: 84 },
  { id: 'b-slash', x: 120, y: 256, width: 20 },
  { id: 'b-sub', x: 140, y: 256, width: 40 },
  { id: 'r-json', x: 96, y: 312, width: 132 },
]

const groups = [
  { id: 'html-response', x: 4, y: 8, width: 272, height: 112, labelX: 8, labelY: 21 },
  { id: 'json-response', x: 4, y: 184, width: 272, height: 112, labelX: 8, labelY: 197 },
]

const paths: Record<string, string> = {
  'html': 'M116 112 V136',
  'json': 'M160 288 V312',
}

type Note = { id: string, x: number, y: number }

// 곁말은 늘 보이고, 바로 아래 칸을 따라 흐려진다.
const noteOwner: Record<string, string> = {
  'a-type-note': 'a-type',
  'a-sub-note': 'a-sub',
  'a-param-note': 'a-param',
  'b-type-note': 'b-type',
  'b-sub-note': 'b-sub',
}

const notes: Note[] = [
  { id: 'a-type-note', x: 56, y: 74 },
  { id: 'a-sub-note', x: 116, y: 74 },
  { id: 'a-param-note', x: 204, y: 74 },
  { id: 'b-type-note', x: 78, y: 250 },
  { id: 'b-sub-note', x: 160, y: 250 },
]

// 가로형은 이름 칸 바로 오른쪽에 값 칸을 이어 헤더 줄을 한 줄로 두고, 곁말은 칸 위에, 브라우저가 하는 일은 박스 아래에 둔다.
const wideNodes = [
  { id: 'a-name', x: 20, y: 40, width: 96 },
  { id: 'a-type', x: 116, y: 40, width: 40 },
  { id: 'a-slash', x: 156, y: 40, width: 20 },
  { id: 'a-sub', x: 176, y: 40, width: 40 },
  { id: 'a-semi', x: 216, y: 40, width: 20 },
  { id: 'a-param', x: 236, y: 40, width: 96 },
  { id: 'r-html', x: 136, y: 104, width: 120 },
  { id: 'b-name', x: 20, y: 168, width: 96 },
  { id: 'b-type', x: 116, y: 168, width: 84 },
  { id: 'b-slash', x: 200, y: 168, width: 20 },
  { id: 'b-sub', x: 220, y: 168, width: 40 },
  { id: 'r-json', x: 174, y: 232, width: 132 },
]

const wideGroups = [
  { id: 'html-response', x: 8, y: 8, width: 424, height: 80, labelX: 12, labelY: 21 },
  { id: 'json-response', x: 8, y: 136, width: 424, height: 80, labelX: 12, labelY: 149 },
]

const widePaths: Record<string, string> = {
  'html': 'M196 72 V104',
  'json': 'M240 200 V232',
}

const wideNotes: Note[] = [
  { id: 'a-type-note', x: 136, y: 34 },
  { id: 'a-sub-note', x: 196, y: 34 },
  { id: 'a-param-note', x: 284, y: 34 },
  { id: 'b-type-note', x: 158, y: 162 },
  { id: 'b-sub-note', x: 240, y: 162 },
]

// HTML 문서: /docs/guide 응답의 칸 전체와 HTML 문서로 그린다. JSON 데이터: /api/notes 응답의 칸 전체와 JSON 데이터로 받는다.
export const contentTypeMimeScenarios: DiagramScenario[] = [
  { id: 'html', nodes: ['a-name', 'a-type', 'a-slash', 'a-sub', 'a-semi', 'a-param', 'r-html'], paths: ['html'] },
  { id: 'json', nodes: ['b-name', 'b-type', 'b-slash', 'b-sub', 'r-json'], paths: ['json'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function ContentTypeMimeDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-content-type-mime-arrow`
  const opacityOf = (id: string) => (active && !active.nodes.includes(id) ? 0.25 : 1)
  const wide = useWideDiagram()
  const layoutNodes = wide ? wideNodes : nodes
  const layoutGroups = wide ? wideGroups : groups
  const layoutPaths = wide ? widePaths : paths
  const layoutNotes = wide ? wideNotes : notes

  return (
    <DiagramFrame
      label={text.label}
      question={text.question}
      idleCaption={text.idleCaption}
      legend={text.legend}
      scenarios={contentTypeMimeScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 272' : '0 0 280 352'}>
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

          {layoutNotes.map((note) => (
            <text
              key={note.id}
              data-note={note.id}
              x={note.x}
              y={note.y}
              textAnchor="middle"
              className="fill-muted"
              fontSize="9"
              opacity={opacityOf(noteOwner[note.id])}
            >
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
