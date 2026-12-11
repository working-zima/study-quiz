import { useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-messages'].diagrams['http-message-parts']

// 세로형은 위에 요청 메시지 박스, 아래에 응답 메시지 박스를 두고, 박스 안에 메시지의 줄을 위에서부터 차례대로 쌓는다.
// 상자 하나가 한 줄이고, 시작줄만 세 칸으로 나눠 틈 없이 잇는다. 빈 줄은 「글자 없음」 상자다. 노드는 모두 회색이고 경로는 없다.
const nodes = [
  { id: 'req-method', x: 56, y: 28, width: 40 },
  { id: 'req-target', x: 96, y: 28, width: 88 },
  { id: 'req-version', x: 184, y: 28, width: 72 },
  { id: 'req-host', x: 56, y: 82, width: 152 },
  { id: 'req-empty', x: 56, y: 122, width: 72 },
  { id: 'res-version', x: 56, y: 190, width: 72 },
  { id: 'res-code', x: 128, y: 190, width: 56 },
  { id: 'res-reason', x: 184, y: 190, width: 56 },
  { id: 'res-type', x: 56, y: 244, width: 160 },
  { id: 'res-empty', x: 56, y: 284, width: 72 },
  { id: 'res-body', x: 56, y: 324, width: 104 },
]

const groups = [
  { id: 'request', x: 4, y: 8, width: 272, height: 154, labelX: 8, labelY: 21 },
  { id: 'response', x: 4, y: 170, width: 272, height: 194, labelX: 8, labelY: 183 },
]

type Note = { id: string, x: number, y: number }

// 줄 이름 곁말은 늘 보이고, 줄의 첫 상자 왼쪽에 오른쪽 끝을 맞춰 놓으며 그 상자를 따라 흐려진다.
const lineNoteOwner: Record<string, string> = {
  'request-line': 'req-method',
  'request-header': 'req-host',
  'request-empty': 'req-empty',
  'status-line': 'res-version',
  'response-header': 'res-type',
  'response-empty': 'res-empty',
  'response-body': 'res-body',
}

const lineNotes: Note[] = [
  { id: 'request-line', x: 50, y: 48 },
  { id: 'request-header', x: 50, y: 102 },
  { id: 'request-empty', x: 50, y: 142 },
  { id: 'status-line', x: 50, y: 210 },
  { id: 'response-header', x: 50, y: 264 },
  { id: 'response-empty', x: 50, y: 304 },
  { id: 'response-body', x: 50, y: 344 },
]

// 칸 이름 곁말은 자기 시나리오를 골랐을 때만, 시작줄 칸 바로 아래 빈자리 가운데에 보인다.
const cellNoteScenario: Record<string, string> = {
  'method-name': 'request',
  'target-name': 'request',
  'request-version-name': 'request',
  'response-version-name': 'response',
  'code-name': 'response',
  'reason-name': 'response',
}

const cellNotes: Note[] = [
  { id: 'method-name', x: 76, y: 74 },
  { id: 'target-name', x: 140, y: 74 },
  { id: 'request-version-name', x: 220, y: 74 },
  { id: 'response-version-name', x: 92, y: 236 },
  { id: 'code-name', x: 156, y: 236 },
  { id: 'reason-name', x: 212, y: 236 },
]

// 가로형도 같은 꼴이다. 요청줄 칸과 그 아래 곁말이 한 박스 폭을 거의 다 쓰므로 두 박스를 나란히 두지 못하고,
// 세로형 그대로 가운데로 옮긴다(x를 80씩 민다).
const wideNodes = [
  { id: 'req-method', x: 136, y: 28, width: 40 },
  { id: 'req-target', x: 176, y: 28, width: 88 },
  { id: 'req-version', x: 264, y: 28, width: 72 },
  { id: 'req-host', x: 136, y: 82, width: 152 },
  { id: 'req-empty', x: 136, y: 122, width: 72 },
  { id: 'res-version', x: 136, y: 190, width: 72 },
  { id: 'res-code', x: 208, y: 190, width: 56 },
  { id: 'res-reason', x: 264, y: 190, width: 56 },
  { id: 'res-type', x: 136, y: 244, width: 160 },
  { id: 'res-empty', x: 136, y: 284, width: 72 },
  { id: 'res-body', x: 136, y: 324, width: 104 },
]

const wideGroups = [
  { id: 'request', x: 84, y: 8, width: 272, height: 154, labelX: 88, labelY: 21 },
  { id: 'response', x: 84, y: 170, width: 272, height: 194, labelX: 88, labelY: 183 },
]

const wideLineNotes: Note[] = [
  { id: 'request-line', x: 130, y: 48 },
  { id: 'request-header', x: 130, y: 102 },
  { id: 'request-empty', x: 130, y: 142 },
  { id: 'status-line', x: 130, y: 210 },
  { id: 'response-header', x: 130, y: 264 },
  { id: 'response-empty', x: 130, y: 304 },
  { id: 'response-body', x: 130, y: 344 },
]

const wideCellNotes: Note[] = [
  { id: 'method-name', x: 156, y: 74 },
  { id: 'target-name', x: 220, y: 74 },
  { id: 'request-version-name', x: 300, y: 74 },
  { id: 'response-version-name', x: 172, y: 236 },
  { id: 'code-name', x: 236, y: 236 },
  { id: 'reason-name', x: 292, y: 236 },
]

// 요청 메시지: 요청줄의 세 칸(메서드·요청 대상·버전)과 Host 헤더, 빈 줄. 응답 메시지: 상태줄의 세 칸(버전·상태 코드·이유 문구)과 헤더, 빈 줄, 본문.
// 칸 그림이라 화살표가 없다.
export const httpMessagePartsScenarios: DiagramScenario[] = [
  { id: 'request', nodes: ['req-method', 'req-target', 'req-version', 'req-host', 'req-empty'], paths: [] },
  { id: 'response', nodes: ['res-version', 'res-code', 'res-reason', 'res-type', 'res-empty', 'res-body'], paths: [] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function HttpMessagePartsDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const opacityOf = (id: string) => (active && !active.nodes.includes(id) ? 0.25 : 1)
  const wide = useWideDiagram()
  const layoutNodes = wide ? wideNodes : nodes
  const layoutGroups = wide ? wideGroups : groups
  const layoutLineNotes = wide ? wideLineNotes : lineNotes
  const layoutCellNotes = wide ? wideCellNotes : cellNotes

  return (
    <DiagramFrame
      label={text.label}
      question={text.question}
      idleCaption={text.idleCaption}
      legend={text.legend}
      scenarios={httpMessagePartsScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 372' : '0 0 280 372'}>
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

          {layoutLineNotes.map((note) => (
            <text key={note.id} data-line-note={note.id} x={note.x} y={note.y} textAnchor="end" className="fill-muted" fontSize="9" opacity={opacityOf(lineNoteOwner[note.id])}>
              {text.notes![note.id]}
            </text>
          ))}

          {active && layoutCellNotes.filter((note) => cellNoteScenario[note.id] === active.id).map((note) => (
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} textAnchor="middle" className="fill-muted" fontSize="9">
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
