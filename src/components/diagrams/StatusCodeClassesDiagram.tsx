import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-messages'].diagrams['status-code-classes']

// 세로형은 맨 위에 상태줄 HTTP/1.1 404 Not Found를 세 칸으로 틈 없이 잇고, 그 아래 왼쪽에 범주 상자 다섯을 1xx부터 5xx까지 위에서 아래로 쌓는다.
// 상태 코드 칸에서 나온 화살표는 범주 상자들의 오른쪽 통로(x 160)로 내려가 4xx 상자의 오른쪽 변에 닿는다.
// 범주를 색으로 가르지 않는다 — 노드는 모두 회색이다.
const nodes = [
  { id: 'version', x: 52, y: 16, width: 64 },
  { id: 'code', x: 116, y: 16, width: 40 },
  { id: 'reason', x: 156, y: 16, width: 72 },
  { id: 'class-1xx', x: 16, y: 80, width: 128 },
  { id: 'class-2xx', x: 16, y: 120, width: 128 },
  { id: 'class-3xx', x: 16, y: 160, width: 128 },
  { id: 'class-4xx', x: 16, y: 200, width: 128 },
  { id: 'class-5xx', x: 16, y: 240, width: 128 },
]

const paths: Record<string, string> = {
  'to-client-error': 'M136 48 V64 H160 V216 H144',
}

type Note = { id: string, x: number, y: number }

// 예 곁말은 늘 보이고 자기 범주 상자를 따라 흐려진다. 1xx는 본문이 코드 하나하나를 쓰지 않아 예가 없다.
const exampleOwner: Record<string, string> = {
  'example-2xx': 'class-2xx',
  'example-3xx': 'class-3xx',
  'example-4xx': 'class-4xx',
  'example-5xx': 'class-5xx',
}

const examples: Note[] = [
  { id: 'example-2xx', x: 172, y: 139 },
  { id: 'example-3xx', x: 172, y: 179 },
  { id: 'example-4xx', x: 172, y: 219 },
  { id: 'example-5xx', x: 172, y: 259 },
]

// 시나리오 곁말 — 「상태줄의 세 칸」에서는 칸 이름을 칸 바로 아래 가운데에, 「첫 자리로 가르기」에서는 화살표 곁에 「첫 자리가 4」를 둔다.
const scenarioNotes: Record<string, string[]> = {
  line: ['version-name', 'code-name', 'reason-name'],
  classes: ['first-digit'],
}
const centered = new Set(['version-name', 'code-name', 'reason-name'])

const notes: Note[] = [
  { id: 'version-name', x: 84, y: 62 },
  { id: 'code-name', x: 136, y: 62 },
  { id: 'reason-name', x: 192, y: 62 },
  { id: 'first-digit', x: 166, y: 76 },
]

// 가로형은 왼쪽 위에 상태줄 세 칸을, 오른쪽에 범주 상자 다섯을 위에서 아래로 쌓는다.
// 상태 코드 칸에서 나온 화살표는 아래로 내려가 4xx 상자의 높이에서 오른쪽으로 꺾여 그 왼쪽 변에 닿는다.
const wideNodes = [
  { id: 'version', x: 16, y: 24, width: 64 },
  { id: 'code', x: 80, y: 24, width: 40 },
  { id: 'reason', x: 120, y: 24, width: 72 },
  { id: 'class-1xx', x: 240, y: 16, width: 128 },
  { id: 'class-2xx', x: 240, y: 56, width: 128 },
  { id: 'class-3xx', x: 240, y: 96, width: 128 },
  { id: 'class-4xx', x: 240, y: 136, width: 128 },
  { id: 'class-5xx', x: 240, y: 176, width: 128 },
]

const widePaths: Record<string, string> = {
  'to-client-error': 'M100 56 V152 H240',
}

const wideExamples: Note[] = [
  { id: 'example-2xx', x: 376, y: 75 },
  { id: 'example-3xx', x: 376, y: 115 },
  { id: 'example-4xx', x: 376, y: 155 },
  { id: 'example-5xx', x: 376, y: 195 },
]

const wideNotes: Note[] = [
  { id: 'version-name', x: 48, y: 70 },
  { id: 'code-name', x: 100, y: 70 },
  { id: 'reason-name', x: 156, y: 70 },
  { id: 'first-digit', x: 108, y: 104 },
]

// 「상태줄의 세 칸」은 칸 셋만, 「첫 자리로 가르기」는 상태 코드 칸과 범주 다섯, 그리고 상태 코드에서 4xx로 가는 화살표다.
export const statusCodeClassesScenarios: DiagramScenario[] = [
  { id: 'line', nodes: ['version', 'code', 'reason'], paths: [] },
  { id: 'classes', nodes: ['code', 'class-1xx', 'class-2xx', 'class-3xx', 'class-4xx', 'class-5xx'], paths: ['to-client-error'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function StatusCodeClassesDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-status-code-classes-arrow`
  const opacityOf = (id: string) => (active && !active.nodes.includes(id) ? 0.25 : 1)
  const wide = useWideDiagram()
  const layoutNodes = wide ? wideNodes : nodes
  const layoutPaths = wide ? widePaths : paths
  const layoutExamples = wide ? wideExamples : examples
  const layoutNotes = (wide ? wideNotes : notes).filter((note) => active && scenarioNotes[active.id].includes(note.id))

  return (
    <DiagramFrame
      label={text.label}
      question={text.question}
      idleCaption={text.idleCaption}
      legend={text.legend}
      scenarios={statusCodeClassesScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 216' : '0 0 280 288'}>
          <defs>
            <marker id={arrowId} markerUnits="userSpaceOnUse" markerWidth="6" markerHeight="6" refX="6" refY="3" orient="auto" viewBox="0 0 6 6">
              <path className="fill-title" d="M0 0 L6 3 L0 6 Z" />
            </marker>
          </defs>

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

          {layoutExamples.map((note) => (
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} className="fill-muted" fontSize="9" opacity={opacityOf(exampleOwner[note.id])}>
              {text.notes![note.id]}
            </text>
          ))}

          {layoutNotes.map((note) => (
            <text
              key={note.id}
              data-note={note.id}
              x={note.x}
              y={note.y}
              textAnchor={centered.has(note.id) ? 'middle' : undefined}
              className="fill-muted"
              fontSize="9"
            >
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
