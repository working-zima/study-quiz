import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-cookie'].diagrams['set-cookie-header']

// Set-Cookie 줄(칸 넷, 폭 232)이 280 폭의 기둥 하나에 들지 않으므로, 브라우저와 서버를 좌우 기둥으로 세우지 않고
// 메시지마다 상자 하나를 위에서 아래로 쌓는다 — 브라우저가 보낸 처음 요청, 서버가 보낸 응답, 브라우저가 쿠키를 저장한 일,
// 브라우저가 보낸 다음 요청. 그 아래에 쿠키를 둘 맡기는 응답과 그 뒤의 요청을 따로 쌓는다. 누가 보낸 메시지인지는 상자 이름이 알린다.
// 상자 안에는 첫 줄과 헤더 줄을 틈 없이 쌓고, 헤더 줄은 헤더 이름·쿠키의 이름=값·쌍반점·속성을 칸으로 나눠 빈틈없이 잇는다. 노드는 모두 회색이다.
const nodes = [
  { id: 'first-line', x: 12, y: 28, width: 48 },
  { id: 'set-status', x: 12, y: 108, width: 64 },
  { id: 'set-name', x: 12, y: 140, width: 84 },
  { id: 'set-pair', x: 96, y: 140, width: 76 },
  { id: 'set-semi', x: 172, y: 140, width: 20 },
  { id: 'set-attr', x: 192, y: 140, width: 52 },
  { id: 'saved', x: 68, y: 200, width: 144 },
  { id: 'next-line', x: 12, y: 272, width: 112 },
  { id: 'cookie-name', x: 12, y: 304, width: 60 },
  { id: 'cookie-pair', x: 72, y: 304, width: 76 },
  { id: 'two-status', x: 12, y: 388, width: 64 },
  { id: 'two-set1-name', x: 12, y: 420, width: 84 },
  { id: 'two-set1-pair', x: 96, y: 420, width: 76 },
  { id: 'two-set1-semi', x: 172, y: 420, width: 20 },
  { id: 'two-set1-attr', x: 192, y: 420, width: 52 },
  { id: 'two-set2-name', x: 12, y: 452, width: 84 },
  { id: 'two-set2-pair', x: 96, y: 452, width: 60 },
  { id: 'two-set2-semi', x: 156, y: 452, width: 20 },
  { id: 'two-set2-attr', x: 176, y: 452, width: 52 },
  { id: 'two-line', x: 12, y: 532, width: 112 },
  { id: 'two-cookie-name', x: 12, y: 564, width: 60 },
  { id: 'two-cookie-pair1', x: 72, y: 564, width: 76 },
  { id: 'two-cookie-semi', x: 148, y: 564, width: 20 },
  { id: 'two-cookie-pair2', x: 168, y: 564, width: 60 },
]

const groups = [
  { id: 'first-request', x: 4, y: 8, width: 272, height: 60, labelX: 8, labelY: 21 },
  { id: 'set-response', x: 4, y: 88, width: 272, height: 92, labelX: 8, labelY: 101 },
  { id: 'next-request', x: 4, y: 252, width: 272, height: 92, labelX: 8, labelY: 265 },
  { id: 'two-response', x: 4, y: 368, width: 272, height: 124, labelX: 8, labelY: 381 },
  { id: 'two-request', x: 4, y: 512, width: 272, height: 92, labelX: 8, labelY: 525 },
]

// 처음 요청 → 응답 → 저장 → 다음 요청, 쿠키 둘을 맡기는 응답 → 그 뒤의 요청. 화살표는 상자 이름을 피해 오른쪽을 지난다.
const paths: Record<string, string> = {
  'first-answer': 'M140 68 V88',
  'store': 'M140 180 V200',
  'ask': 'M140 232 V252',
  'two-next': 'M140 492 V512',
}

type Note = { id: string, x: number, y: number }

// 곁말은 자기 시나리오에서만 보인다. 「이름=값」과 「속성」은 그 칸 바로 위 빈자리에 가운데 맞추고,
// 「속성 없음」은 Cookie 줄 오른쪽에, 「줄마다 쿠키 하나」는 200 OK 오른쪽에, 「한 줄에 이어 적음」은 요청 첫 줄 오른쪽에 둔다.
const scenarioNotes: Record<string, string[]> = {
  set: ['pair-note', 'attr-note'],
  return: ['no-attr'],
  two: ['two-each', 'two-one-line'],
}

const notes: Note[] = [
  { id: 'pair-note', x: 134, y: 136 },
  { id: 'attr-note', x: 218, y: 136 },
  { id: 'no-attr', x: 180, y: 324 },
  { id: 'two-each', x: 132, y: 408 },
  { id: 'two-one-line', x: 178, y: 552 },
]

// 가로형은 처음 요청과 응답을 한 줄에 나란히 두고, 저장한 일과 다음 요청을 응답 아래에 쌓는다.
// 쿠키를 둘 맡기는 응답과 그 뒤의 요청은 왼쪽 아래에 위아래로 쌓는다.
const wideNodes = [
  { id: 'first-line', x: 52, y: 44, width: 48 },
  { id: 'set-status', x: 188, y: 28, width: 64 },
  { id: 'set-name', x: 188, y: 60, width: 84 },
  { id: 'set-pair', x: 272, y: 60, width: 76 },
  { id: 'set-semi', x: 348, y: 60, width: 20 },
  { id: 'set-attr', x: 368, y: 60, width: 52 },
  { id: 'saved', x: 236, y: 120, width: 144 },
  { id: 'next-line', x: 188, y: 192, width: 112 },
  { id: 'cookie-name', x: 188, y: 224, width: 60 },
  { id: 'cookie-pair', x: 248, y: 224, width: 76 },
  { id: 'two-status', x: 20, y: 308, width: 64 },
  { id: 'two-set1-name', x: 20, y: 340, width: 84 },
  { id: 'two-set1-pair', x: 104, y: 340, width: 76 },
  { id: 'two-set1-semi', x: 180, y: 340, width: 20 },
  { id: 'two-set1-attr', x: 200, y: 340, width: 52 },
  { id: 'two-set2-name', x: 20, y: 372, width: 84 },
  { id: 'two-set2-pair', x: 104, y: 372, width: 60 },
  { id: 'two-set2-semi', x: 164, y: 372, width: 20 },
  { id: 'two-set2-attr', x: 184, y: 372, width: 52 },
  { id: 'two-line', x: 20, y: 456, width: 112 },
  { id: 'two-cookie-name', x: 20, y: 488, width: 60 },
  { id: 'two-cookie-pair1', x: 80, y: 488, width: 76 },
  { id: 'two-cookie-semi', x: 156, y: 488, width: 20 },
  { id: 'two-cookie-pair2', x: 176, y: 488, width: 60 },
]

const wideGroups = [
  { id: 'first-request', x: 8, y: 8, width: 144, height: 92, labelX: 12, labelY: 21 },
  { id: 'set-response', x: 176, y: 8, width: 256, height: 92, labelX: 180, labelY: 21 },
  { id: 'next-request', x: 176, y: 172, width: 256, height: 92, labelX: 180, labelY: 185 },
  { id: 'two-response', x: 8, y: 288, width: 256, height: 124, labelX: 12, labelY: 301 },
  { id: 'two-request', x: 8, y: 436, width: 256, height: 92, labelX: 12, labelY: 449 },
]

const widePaths: Record<string, string> = {
  'first-answer': 'M152 60 H176',
  'store': 'M300 100 V120',
  'ask': 'M300 152 V172',
  'two-next': 'M140 412 V436',
}

const wideNotes: Note[] = [
  { id: 'pair-note', x: 310, y: 56 },
  { id: 'attr-note', x: 394, y: 56 },
  { id: 'no-attr', x: 356, y: 244 },
  { id: 'two-each', x: 136, y: 328 },
  { id: 'two-one-line', x: 186, y: 476 },
]

// 맡기기: 처음 요청 → Set-Cookie 줄을 실은 응답 → 저장. 돌려주기: 저장 → Cookie 줄을 실은 다음 요청.
// 쿠키 둘: Set-Cookie 줄 둘을 실은 응답 → Cookie 줄 하나를 실은 요청.
export const setCookieHeaderScenarios: DiagramScenario[] = [
  { id: 'set', nodes: ['first-line', 'set-status', 'set-name', 'set-pair', 'set-semi', 'set-attr', 'saved'], paths: ['first-answer', 'store'] },
  { id: 'return', nodes: ['saved', 'next-line', 'cookie-name', 'cookie-pair'], paths: ['ask'] },
  {
    id: 'two',
    nodes: [
      'two-status', 'two-set1-name', 'two-set1-pair', 'two-set1-semi', 'two-set1-attr',
      'two-set2-name', 'two-set2-pair', 'two-set2-semi', 'two-set2-attr',
      'two-line', 'two-cookie-name', 'two-cookie-pair1', 'two-cookie-semi', 'two-cookie-pair2',
    ],
    paths: ['two-next'],
  },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function SetCookieHeaderDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-set-cookie-header-arrow`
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
      scenarios={setCookieHeaderScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 536' : '0 0 280 612'}>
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
