import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-cache'].diagrams['cache-validation']

// 왼쪽에 브라우저 기둥, 오른쪽에 서버 기둥을 세운다. 브라우저 기둥 위쪽에서 오래된 응답이 조건부 요청 GET /css/site.css로 이어지고,
// 그 요청이 서버 기둥까지 간다. 서버의 답은 두 자리로 나눈다 — 위는 본문 없는 304가 「저장한 파일을 씀」으로 돌아오는 것,
// 아래는 서버 기둥 안에 붙여 쌓은 200 OK와 새 본문이 「새 파일로 바꿈」으로 돌아오는 것이다. 노드는 모두 회색이다.
const nodes = [
  { id: 'stale', x: 28, y: 32, width: 88 },
  { id: 'request', x: 10, y: 80, width: 124 },
  { id: 'nm-response', x: 158, y: 140, width: 116 },
  { id: 'nm-use', x: 18, y: 160, width: 108 },
  { id: 'm-response', x: 166, y: 212, width: 100 },
  { id: 'm-body', x: 166, y: 244, width: 100 },
  { id: 'm-replace', x: 22, y: 236, width: 100 },
]

const groups = [
  { id: 'browser', x: 4, y: 8, width: 136, height: 276, labelX: 8, labelY: 21 },
  { id: 'server', x: 156, y: 8, width: 120, height: 276, labelX: 160, labelY: 21 },
]

const paths: Record<string, string> = {
  'ask': 'M72 64 V80',
  'request': 'M134 96 H156',
  'nm-response': 'M158 156 H148 V176 H126',
  'm-response': 'M166 228 H148 V252 H122',
}

type Note = { id: string, x: number, y: number }

// 「검증자를 실음」은 두 장면이 함께 보내는 조건부 요청의 곁말이라 늘 보이고 요청 노드 바로 아래에 둔다.
// 「본문 없음」은 304 장면에서만 보이고 서버 기둥 안 304 바로 아래에 가운데 맞춰 놓는다.
const fixedNotes = ['validator']
const scenarioNotes: Record<string, string[]> = {
  'not-modified': ['no-body'],
  modified: [],
}

const notes: Note[] = [
  { id: 'validator', x: 72, y: 126 },
  { id: 'no-body', x: 216, y: 186 },
]

// 가로형은 브라우저 기둥을 넓혀 오래된 응답과 조건부 요청을 한 줄에 나란히 두고, 두 결과를 그 아래에 차례로 둔다.
const wideNodes = [
  { id: 'stale', x: 16, y: 32, width: 88 },
  { id: 'request', x: 120, y: 32, width: 124 },
  { id: 'nm-response', x: 298, y: 88, width: 116 },
  { id: 'nm-use', x: 136, y: 104, width: 108 },
  { id: 'm-response', x: 306, y: 152, width: 100 },
  { id: 'm-body', x: 306, y: 184, width: 100 },
  { id: 'm-replace', x: 144, y: 176, width: 100 },
]

const wideGroups = [
  { id: 'browser', x: 8, y: 8, width: 248, height: 216, labelX: 12, labelY: 21 },
  { id: 'server', x: 280, y: 8, width: 152, height: 216, labelX: 284, labelY: 21 },
]

const widePaths: Record<string, string> = {
  'ask': 'M104 48 H120',
  'request': 'M244 48 H280',
  'nm-response': 'M298 104 H268 V120 H244',
  'm-response': 'M306 168 H268 V192 H244',
}

const wideNotes: Note[] = [
  { id: 'validator', x: 182, y: 78 },
  { id: 'no-body', x: 356, y: 134 },
]

// 바뀌지 않음: 오래된 응답 → 조건부 요청 → 304 → 저장한 파일을 씀. 바뀜: 오래된 응답 → 조건부 요청 → 200 OK와 새 본문 → 새 파일로 바꿈.
export const cacheValidationScenarios: DiagramScenario[] = [
  { id: 'not-modified', nodes: ['stale', 'request', 'nm-response', 'nm-use'], paths: ['ask', 'request', 'nm-response'] },
  { id: 'modified', nodes: ['stale', 'request', 'm-response', 'm-body', 'm-replace'], paths: ['ask', 'request', 'm-response'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function CacheValidationDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-cache-validation-arrow`
  const opacityOf = (id: string) => (active && !active.nodes.includes(id) ? 0.25 : 1)
  const wide = useWideDiagram()
  const layoutNodes = wide ? wideNodes : nodes
  const layoutGroups = wide ? wideGroups : groups
  const layoutPaths = wide ? widePaths : paths
  const layoutNotes = (wide ? wideNotes : notes)
    .filter((note) => fixedNotes.includes(note.id) || (active && scenarioNotes[active.id].includes(note.id)))

  return (
    <DiagramFrame
      label={text.label}
      question={text.question}
      idleCaption={text.idleCaption}
      legend={text.legend}
      scenarios={cacheValidationScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 232' : '0 0 280 292'}>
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
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} textAnchor="middle" className="fill-muted" fontSize="9">
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
