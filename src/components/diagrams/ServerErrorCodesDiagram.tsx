import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-messages'].diagrams['server-error-codes']

// 왼쪽에 브라우저 기둥, 오른쪽에 서버 기둥을 세우고, 장면 둘을 위에서 아래로 놓는다 — 주문을 처리하던 서버가 예상하지 못한 오류를 만나 500,
// 점검 중인 서버가 503과 Retry-After: 120으로 답했다가 120초 뒤 다시 보낸 같은 요청에는 점검이 끝나 200.
// 요청은 브라우저 기둥 안에, 요청을 받았을 때 서버의 상태와 그 아래 응답은 서버 기둥 안에 둔다. Retry-After 상자는 503 상자 바로 아래에 붙여
// 그 응답에 함께 든 헤더 줄로 보이게 한다. 노드는 모두 회색이다.
const nodes = [
  { id: 'req-order', x: 10, y: 32, width: 108 },
  { id: 'unexpected', x: 146, y: 32, width: 124 },
  { id: 'res-500', x: 146, y: 88, width: 124 },
  { id: 'req-guide', x: 10, y: 136, width: 108 },
  { id: 'maintenance', x: 146, y: 136, width: 124 },
  { id: 'res-503', x: 146, y: 192, width: 124 },
  { id: 'retry-after', x: 146, y: 224, width: 124 },
  { id: 'req-again', x: 10, y: 280, width: 108 },
  { id: 'maintenance-done', x: 146, y: 280, width: 124 },
  { id: 'res-200', x: 146, y: 336, width: 124 },
]

const groups = [
  { id: 'browser', x: 4, y: 8, width: 116, height: 368, labelX: 8, labelY: 21 },
  { id: 'server', x: 140, y: 8, width: 136, height: 368, labelX: 144, labelY: 21 },
]

// 요청은 브라우저의 요청 상자에서 서버의 상태로 가고, 그것에서 아래의 응답 상자로, 응답은 왼쪽 브라우저 기둥의 변까지 간다.
const paths: Record<string, string> = {
  'order-request': 'M118 48 H146',
  'order-check': 'M208 64 V88',
  'order-response': 'M146 104 H120',
  'guide-request': 'M118 152 H146',
  'guide-check': 'M208 168 V192',
  'guide-response': 'M146 208 H120',
  'again-request': 'M118 296 H146',
  'again-check': 'M208 312 V336',
  'again-response': 'M146 352 H120',
}

type Note = { id: string, x: number, y: number }

// 곁말은 모두 늘 보이고 자기 상자를 따라 흐려진다. 응답 화살표와 같은 높이의 곁말은 그 응답이 알리는 것이고,
// 다시 보낸 요청 바로 위의 곁말은 언제 다시 보냈는지다. 모두 브라우저 기둥 안 노드 사이의 빈자리에 가운데 맞춰 놓는다.
const noteOwner: Record<string, string> = {
  'internal-meaning': 'res-500',
  'unavailable-meaning': 'res-503',
  'retry-wait': 'req-again',
  'retry-meaning': 'res-200',
}

const notes: Note[] = [
  { id: 'internal-meaning', x: 62, y: 107 },
  { id: 'unavailable-meaning', x: 62, y: 211 },
  { id: 'retry-wait', x: 62, y: 268 },
  { id: 'retry-meaning', x: 62, y: 355 },
]

// 가로형도 같은 꼴로 폭만 넓힌다. 기둥과 노드가 넓어지고 화살표가 길어진다.
const wideNodes = [
  { id: 'req-order', x: 24, y: 32, width: 164 },
  { id: 'unexpected', x: 268, y: 32, width: 132 },
  { id: 'res-500', x: 268, y: 88, width: 132 },
  { id: 'req-guide', x: 24, y: 136, width: 164 },
  { id: 'maintenance', x: 268, y: 136, width: 132 },
  { id: 'res-503', x: 268, y: 192, width: 132 },
  { id: 'retry-after', x: 268, y: 224, width: 132 },
  { id: 'req-again', x: 24, y: 280, width: 164 },
  { id: 'maintenance-done', x: 268, y: 280, width: 132 },
  { id: 'res-200', x: 268, y: 336, width: 132 },
]

const wideGroups = [
  { id: 'browser', x: 8, y: 8, width: 196, height: 368, labelX: 12, labelY: 21 },
  { id: 'server', x: 236, y: 8, width: 196, height: 368, labelX: 240, labelY: 21 },
]

const widePaths: Record<string, string> = {
  'order-request': 'M188 48 H268',
  'order-check': 'M334 64 V88',
  'order-response': 'M268 104 H204',
  'guide-request': 'M188 152 H268',
  'guide-check': 'M334 168 V192',
  'guide-response': 'M268 208 H204',
  'again-request': 'M188 296 H268',
  'again-check': 'M334 312 V336',
  'again-response': 'M268 352 H204',
}

const wideNotes: Note[] = [
  { id: 'internal-meaning', x: 106, y: 107 },
  { id: 'unavailable-meaning', x: 106, y: 211 },
  { id: 'retry-wait', x: 106, y: 268 },
  { id: 'retry-meaning', x: 106, y: 355 },
]

// 500: 주문 요청 → 예상하지 못한 오류 → 500. 503: 문서 요청 → 점검 중 → 503과 Retry-After: 120, 120초 뒤 같은 요청 → 점검 끝남 → 200.
export const serverErrorCodesScenarios: DiagramScenario[] = [
  { id: 'internal', nodes: ['req-order', 'unexpected', 'res-500'], paths: ['order-request', 'order-check', 'order-response'] },
  {
    id: 'unavailable',
    nodes: ['req-guide', 'maintenance', 'res-503', 'retry-after', 'req-again', 'maintenance-done', 'res-200'],
    paths: ['guide-request', 'guide-check', 'guide-response', 'again-request', 'again-check', 'again-response'],
  },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function ServerErrorCodesDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-server-error-codes-arrow`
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
      scenarios={serverErrorCodesScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 384' : '0 0 280 384'}>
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
