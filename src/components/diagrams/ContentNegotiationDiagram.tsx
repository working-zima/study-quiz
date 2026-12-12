import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-headers'].diagrams['content-negotiation']

// 헤더 줄(Accept-Language: ko-KR 같은 것)이 길어 280 폭에서 브라우저와 서버를 좌우 기둥으로 세우지 못한다. 그래서 위에서 아래로 요청 → 서버 → 응답 차례로 쌓고,
// 왼쪽 열에 한국어를 원하는 브라우저의 차례를, 오른쪽 열에 영어를 원하는 브라우저의 차례를 둔다. 가운데 서버 상자 안의 표현 상자에 한국어 문서와 영어 문서가 함께 있다.
// 헤더 줄은 쌍점으로 끝나는 이름 칸과 값 칸으로 나누고, 세로형은 값 칸을 이름 칸 아래 줄의 오른쪽 끝에 맞춰 잇는다.
// 화살표는 요청의 값 칸에서 서버가 고른 문서로, 그 문서에서 받은 응답의 시작줄로 곧게 내려간다. 노드는 모두 회색이다.
const nodes = [
  { id: 'ko-req-line', x: 12, y: 28, width: 120 },
  { id: 'ko-req-name', x: 12, y: 60, width: 120 },
  { id: 'ko-req-value', x: 84, y: 92, width: 48 },
  { id: 'en-req-line', x: 152, y: 28, width: 120 },
  { id: 'en-req-name', x: 152, y: 60, width: 120 },
  { id: 'en-req-value', x: 224, y: 92, width: 48 },
  { id: 'doc-ko', x: 100, y: 192, width: 80 },
  { id: 'doc-en', x: 196, y: 192, width: 68 },
  { id: 'ko-res-line', x: 12, y: 292, width: 120 },
  { id: 'ko-res-name', x: 12, y: 324, width: 120 },
  { id: 'ko-res-value', x: 84, y: 356, width: 48 },
  { id: 'en-res-line', x: 152, y: 292, width: 120 },
  { id: 'en-res-name', x: 152, y: 324, width: 120 },
  { id: 'en-res-value', x: 224, y: 356, width: 48 },
]

const groups = [
  { id: 'request-ko', x: 4, y: 8, width: 132, height: 124, labelX: 8, labelY: 21 },
  { id: 'request-en', x: 144, y: 8, width: 132, height: 124, labelX: 148, labelY: 21 },
  { id: 'server', x: 4, y: 152, width: 272, height: 104, labelX: 8, labelY: 165 },
  { id: 'docs', x: 12, y: 172, width: 256, height: 60, labelX: 16, labelY: 185 },
  { id: 'response-ko', x: 4, y: 272, width: 132, height: 124, labelX: 8, labelY: 285 },
  { id: 'response-en', x: 144, y: 272, width: 132, height: 124, labelX: 148, labelY: 285 },
]

const paths: Record<string, string> = {
  'ko-request': 'M128 124 V192',
  'ko-response': 'M128 224 V292',
  'en-request': 'M256 124 V192',
  'en-response': 'M256 224 V292',
}

type Note = { id: string, x: number, y: number }

// 「서버가 고름」은 자기 시나리오에서만 보이고, 서버 상자 안 표현 상자 아래의 빈자리에서 그 시나리오의 화살표 바로 왼쪽에 오른쪽 끝을 맞춘다.
const scenarioNotes: Record<string, string[]> = {
  ko: ['ko-pick'],
  en: ['en-pick'],
}

const notes: Note[] = [
  { id: 'ko-pick', x: 124, y: 246 },
  { id: 'en-pick', x: 252, y: 246 },
]

// 가로형은 같은 꼴로 폭을 넓혀 헤더 줄의 이름 칸과 값 칸을 한 줄에 잇고, 시작줄 상자는 그 줄과 같은 폭으로 둔다.
const wideNodes = [
  { id: 'ko-req-line', x: 20, y: 28, width: 168 },
  { id: 'ko-req-name', x: 20, y: 60, width: 120 },
  { id: 'ko-req-value', x: 140, y: 60, width: 48 },
  { id: 'en-req-line', x: 236, y: 28, width: 168 },
  { id: 'en-req-name', x: 236, y: 60, width: 120 },
  { id: 'en-req-value', x: 356, y: 60, width: 48 },
  { id: 'doc-ko', x: 124, y: 160, width: 80 },
  { id: 'doc-en', x: 344, y: 160, width: 68 },
  { id: 'ko-res-line', x: 20, y: 260, width: 168 },
  { id: 'ko-res-name', x: 20, y: 292, width: 120 },
  { id: 'ko-res-value', x: 140, y: 292, width: 48 },
  { id: 'en-res-line', x: 236, y: 260, width: 168 },
  { id: 'en-res-name', x: 236, y: 292, width: 120 },
  { id: 'en-res-value', x: 356, y: 292, width: 48 },
]

const wideGroups = [
  { id: 'request-ko', x: 8, y: 8, width: 208, height: 92, labelX: 12, labelY: 21 },
  { id: 'request-en', x: 224, y: 8, width: 208, height: 92, labelX: 228, labelY: 21 },
  { id: 'server', x: 8, y: 120, width: 424, height: 104, labelX: 12, labelY: 133 },
  { id: 'docs', x: 20, y: 140, width: 400, height: 60, labelX: 24, labelY: 153 },
  { id: 'response-ko', x: 8, y: 240, width: 208, height: 92, labelX: 12, labelY: 253 },
  { id: 'response-en', x: 224, y: 240, width: 208, height: 92, labelX: 228, labelY: 253 },
]

const widePaths: Record<string, string> = {
  'ko-request': 'M164 92 V160',
  'ko-response': 'M164 192 V260',
  'en-request': 'M380 92 V160',
  'en-response': 'M380 192 V260',
}

const wideNotes: Note[] = [
  { id: 'ko-pick', x: 160, y: 214 },
  { id: 'en-pick', x: 376, y: 214 },
]

// 한국어를 원함: 왼쪽 열의 요청·한국어 문서·응답과 그 두 화살표. 영어를 원함: 오른쪽 열의 요청·영어 문서·응답과 그 두 화살표.
export const contentNegotiationScenarios: DiagramScenario[] = [
  {
    id: 'ko',
    nodes: ['ko-req-line', 'ko-req-name', 'ko-req-value', 'doc-ko', 'ko-res-line', 'ko-res-name', 'ko-res-value'],
    paths: ['ko-request', 'ko-response'],
  },
  {
    id: 'en',
    nodes: ['en-req-line', 'en-req-name', 'en-req-value', 'doc-en', 'en-res-line', 'en-res-name', 'en-res-value'],
    paths: ['en-request', 'en-response'],
  },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function ContentNegotiationDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-content-negotiation-arrow`
  const opacityOf = (id: string) => (active && !active.nodes.includes(id) ? 0.25 : 1)
  const wide = useWideDiagram()
  const layoutNodes = wide ? wideNodes : nodes
  const layoutGroups = wide ? wideGroups : groups
  const layoutPaths = wide ? widePaths : paths
  const layoutNotes = (wide ? wideNotes : notes).filter((note) => active && scenarioNotes[active.id].includes(note.id))

  return (
    <DiagramFrame
      label={text.label}
      question={text.question}
      idleCaption={text.idleCaption}
      legend={text.legend}
      scenarios={contentNegotiationScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 340' : '0 0 280 404'}>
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
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} textAnchor="end" className="fill-muted" fontSize="9">
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
