import { useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-headers'].diagrams['header-field-lines']

// 세로형은 위에 요청 메시지 박스, 아래에 응답 메시지 박스를 두고, 박스 안에 메시지의 줄을 위에서부터 차례대로 쌓는다.
// 상자 하나가 한 줄이고, 헤더 줄만 쌍점 앞의 이름 칸과 뒤의 값 칸으로 나눠 틈 없이 잇는다. 빈 줄은 「글자 없음」 상자다.
// 응답의 헤더 줄(이름과 값)이 박스 폭을 거의 다 쓰므로, 줄 이름 곁말은 줄의 왼쪽이 아니라 바로 위에 둔다. 노드는 모두 회색이고 경로는 없다.
const nodes = [
  { id: 'req-line', x: 12, y: 44, width: 168 },
  { id: 'req-name', x: 12, y: 98, width: 48 },
  { id: 'req-value', x: 60, y: 98, width: 112 },
  { id: 'req-empty', x: 12, y: 166, width: 72 },
  { id: 'res-line', x: 12, y: 250, width: 112 },
  { id: 'res-name', x: 12, y: 304, width: 96 },
  { id: 'res-value', x: 108, y: 304, width: 164 },
  { id: 'res-empty', x: 12, y: 372, width: 72 },
  { id: 'res-body', x: 12, y: 426, width: 104 },
]

const groups = [
  { id: 'request', x: 4, y: 8, width: 272, height: 198, labelX: 8, labelY: 21 },
  { id: 'response', x: 4, y: 214, width: 272, height: 252, labelX: 8, labelY: 227 },
]

type Note = { id: string, x: number, y: number, anchor: 'start' | 'middle' | 'end' }

// 곁말은 모두 늘 보이고 자기 상자를 따라 흐려진다 — 줄 이름(시작줄·헤더·빈 줄·본문)은 그 줄의 첫 상자를, 칸 이름(이름·값)은 그 칸을 따른다.
const noteOwner: Record<string, string> = {
  'request-start': 'req-line',
  'request-header': 'req-name',
  'request-empty': 'req-empty',
  'response-start': 'res-line',
  'response-header': 'res-name',
  'response-empty': 'res-empty',
  'response-body': 'res-body',
  'request-name': 'req-name',
  'request-value': 'req-value',
  'response-name': 'res-name',
  'response-value': 'res-value',
}

// 줄 이름은 줄 바로 위에 왼쪽을 맞춰 두고, 칸 이름은 헤더 줄의 칸 바로 아래 가운데에 둔다.
const notes: Note[] = [
  { id: 'request-start', x: 12, y: 38, anchor: 'start' },
  { id: 'request-header', x: 12, y: 92, anchor: 'start' },
  { id: 'request-empty', x: 12, y: 160, anchor: 'start' },
  { id: 'response-start', x: 12, y: 244, anchor: 'start' },
  { id: 'response-header', x: 12, y: 298, anchor: 'start' },
  { id: 'response-empty', x: 12, y: 366, anchor: 'start' },
  { id: 'response-body', x: 12, y: 420, anchor: 'start' },
  { id: 'request-name', x: 36, y: 144, anchor: 'middle' },
  { id: 'request-value', x: 116, y: 144, anchor: 'middle' },
  { id: 'response-name', x: 60, y: 350, anchor: 'middle' },
  { id: 'response-value', x: 190, y: 350, anchor: 'middle' },
]

// 가로형은 폭이 넉넉해 줄 이름 곁말을 줄의 왼쪽, 같은 높이에 둔다(HttpMessagePartsDiagram과 같은 꼴). 그만큼 세로가 줄어든다.
const wideNodes = [
  { id: 'req-line', x: 108, y: 28, width: 168 },
  { id: 'req-name', x: 108, y: 76, width: 48 },
  { id: 'req-value', x: 156, y: 76, width: 112 },
  { id: 'req-empty', x: 108, y: 130, width: 72 },
  { id: 'res-line', x: 108, y: 198, width: 112 },
  { id: 'res-name', x: 108, y: 246, width: 96 },
  { id: 'res-value', x: 204, y: 246, width: 164 },
  { id: 'res-empty', x: 108, y: 300, width: 72 },
  { id: 'res-body', x: 108, y: 348, width: 104 },
]

const wideGroups = [
  { id: 'request', x: 48, y: 8, width: 344, height: 162, labelX: 52, labelY: 21 },
  { id: 'response', x: 48, y: 178, width: 344, height: 210, labelX: 52, labelY: 191 },
]

const wideNotes: Note[] = [
  { id: 'request-start', x: 100, y: 48, anchor: 'end' },
  { id: 'request-header', x: 100, y: 96, anchor: 'end' },
  { id: 'request-empty', x: 100, y: 150, anchor: 'end' },
  { id: 'response-start', x: 100, y: 218, anchor: 'end' },
  { id: 'response-header', x: 100, y: 266, anchor: 'end' },
  { id: 'response-empty', x: 100, y: 320, anchor: 'end' },
  { id: 'response-body', x: 100, y: 368, anchor: 'end' },
  { id: 'request-name', x: 132, y: 122, anchor: 'middle' },
  { id: 'request-value', x: 212, y: 122, anchor: 'middle' },
  { id: 'response-name', x: 156, y: 292, anchor: 'middle' },
  { id: 'response-value', x: 286, y: 292, anchor: 'middle' },
]

// 요청: 시작줄 GET /docs/guide HTTP/1.1, 헤더 줄 Host: www.example.com, 빈 줄. 응답: 시작줄 HTTP/1.1 200 OK, 헤더 줄 Content-Type: text/html; charset=utf-8, 빈 줄, 본문.
// 칸 그림이라 화살표가 없다.
export const headerFieldLinesScenarios: DiagramScenario[] = [
  { id: 'request', nodes: ['req-line', 'req-name', 'req-value', 'req-empty'], paths: [] },
  { id: 'response', nodes: ['res-line', 'res-name', 'res-value', 'res-empty', 'res-body'], paths: [] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function HeaderFieldLinesDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const opacityOf = (id: string) => (active && !active.nodes.includes(id) ? 0.25 : 1)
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
      scenarios={headerFieldLinesScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 396' : '0 0 280 474'}>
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
            <text
              key={note.id}
              data-note={note.id}
              x={note.x}
              y={note.y}
              textAnchor={note.anchor}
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
