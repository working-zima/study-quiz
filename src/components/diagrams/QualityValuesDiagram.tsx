import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-headers'].diagrams['quality-values']

// 맨 위 상자에 브라우저가 보낸 Accept-Language 줄을 이름 칸 하나와 쉼표로 나눈 후보 칸 셋으로 나눠 둔다. 280 폭에 한 줄로 들지 않아 세로형은 후보 칸을 이름 칸 아래 줄에 들여 잇는다.
// 가운데 상자에는 후보마다 언어와 품질 값을 적은 순위 칸을 그 후보 칸 바로 아래 세로줄에 두되, 품질 값이 큰 것부터 위에서 아래로 계단처럼 놓는다.
// 아래쪽 두 상자는 가진 문서가 다른 두 서버이고, 화살표는 순위 칸에서 그 서버가 고른 문서로 곧게 내려간다. 노드는 모두 회색이다.
const nodes = [
  { id: 'header-name', x: 12, y: 28, width: 120 },
  { id: 'cand-ko-kr', x: 76, y: 60, width: 64 },
  { id: 'cand-ko', x: 140, y: 60, width: 64 },
  { id: 'cand-en', x: 204, y: 60, width: 64 },
  { id: 'rank-ko-kr', x: 76, y: 140, width: 64 },
  { id: 'rank-ko', x: 140, y: 180, width: 64 },
  { id: 'rank-en', x: 204, y: 220, width: 64 },
  { id: 'a-doc-ko', x: 48, y: 300, width: 80 },
  { id: 'a-doc-en', x: 12, y: 340, width: 68 },
  { id: 'b-doc-en', x: 200, y: 300, width: 68 },
]

const groups = [
  { id: 'request', x: 4, y: 8, width: 272, height: 96, labelX: 8, labelY: 21 },
  { id: 'ranks', x: 4, y: 120, width: 272, height: 144, labelX: 8, labelY: 133 },
  { id: 'server-a', x: 4, y: 280, width: 132, height: 104, labelX: 8, labelY: 293 },
  { id: 'server-b', x: 144, y: 280, width: 132, height: 104, labelX: 148, labelY: 293 },
]

const paths: Record<string, string> = {
  'a-pick': 'M116 172 V300',
  'b-pick': 'M264 252 V300',
}

type Note = { id: string, x: number, y: number }

// 「문서 없음」은 영어만 가진 서버를 고를 때만 보이고, 흐려진 두 순위 칸의 오른쪽 빈자리에 놓인다.
const scenarioNotes: Record<string, string[]> = {
  'has-all': [],
  'only-en': ['ko-kr-missing', 'ko-missing'],
}

const notes: Note[] = [
  { id: 'ko-kr-missing', x: 146, y: 161 },
  { id: 'ko-missing', x: 210, y: 201 },
]

// 가로형은 이름 칸과 후보 칸 셋을 한 줄에 잇고, 순위 칸을 같은 세로줄에 계단처럼 둔다. 두 서버 상자는 아래에 나란히 놓는다.
const wideNodes = [
  { id: 'header-name', x: 60, y: 28, width: 120 },
  { id: 'cand-ko-kr', x: 180, y: 28, width: 64 },
  { id: 'cand-ko', x: 244, y: 28, width: 64 },
  { id: 'cand-en', x: 308, y: 28, width: 64 },
  { id: 'rank-ko-kr', x: 180, y: 108, width: 64 },
  { id: 'rank-ko', x: 244, y: 148, width: 64 },
  { id: 'rank-en', x: 308, y: 188, width: 64 },
  { id: 'a-doc-ko', x: 148, y: 268, width: 80 },
  { id: 'a-doc-en', x: 20, y: 268, width: 68 },
  { id: 'b-doc-en', x: 304, y: 268, width: 68 },
]

const wideGroups = [
  { id: 'request', x: 8, y: 8, width: 424, height: 64, labelX: 12, labelY: 21 },
  { id: 'ranks', x: 8, y: 88, width: 424, height: 144, labelX: 12, labelY: 101 },
  { id: 'server-a', x: 8, y: 248, width: 224, height: 64, labelX: 12, labelY: 261 },
  { id: 'server-b', x: 240, y: 248, width: 192, height: 64, labelX: 244, labelY: 261 },
]

const widePaths: Record<string, string> = {
  'a-pick': 'M200 140 V268',
  'b-pick': 'M364 220 V268',
}

const wideNotes: Note[] = [
  { id: 'ko-kr-missing', x: 250, y: 129 },
  { id: 'ko-missing', x: 314, y: 169 },
]

// 다 가진 서버: 요청과 순위 칸 셋, 두 문서를 가진 서버의 문서 둘과 ko-KR 순위 칸에서 한국어 문서로 가는 화살표.
// 영어만 가진 서버: 요청과 en 순위 칸, 영어 문서만 가진 서버의 문서와 en 순위 칸에서 그 문서로 가는 화살표. ko-KR·ko 순위 칸은 흐리다.
export const qualityValuesScenarios: DiagramScenario[] = [
  {
    id: 'has-all',
    nodes: ['header-name', 'cand-ko-kr', 'cand-ko', 'cand-en', 'rank-ko-kr', 'rank-ko', 'rank-en', 'a-doc-ko', 'a-doc-en'],
    paths: ['a-pick'],
  },
  {
    id: 'only-en',
    nodes: ['header-name', 'cand-ko-kr', 'cand-ko', 'cand-en', 'rank-en', 'b-doc-en'],
    paths: ['b-pick'],
  },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function QualityValuesDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-quality-values-arrow`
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
      scenarios={qualityValuesScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 320' : '0 0 280 392'}>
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
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} className="fill-muted" fontSize="9">
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
