import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['uri-web-server'].diagrams['was-dynamic']

// 왼쪽에 브라우저 기둥, 오른쪽에 WAS 기둥을 세우고, 280 폭에는 기둥 셋이 들지 않아 데이터베이스 묶음을 WAS 기둥 아래에 둔다.
// 브라우저 기둥에는 보낸 요청과 두 사람이 받은 응답을, WAS 기둥에는 프로그램 실행·주문 찾기·만든 문서를 위에서 아래로 둔다.
// 주문 찾기에서 나온 화살표는 만든 문서를 피해 오른쪽 가장자리로 내려가 데이터베이스의 주문 목록에 닿고, 주문 목록에서 위로 만든 문서로 돌아온다.
// 노드는 모두 회색이다.
const nodes = [
  { id: 'request', x: 10, y: 32, width: 112 },
  { id: 'run', x: 164, y: 32, width: 96 },
  { id: 'find', x: 164, y: 80, width: 96 },
  { id: 'orders', x: 164, y: 192, width: 96 },
  { id: 'doc', x: 164, y: 128, width: 96 },
  { id: 'resp-a', x: 10, y: 128, width: 112 },
  { id: 'resp-b', x: 10, y: 176, width: 112 },
]

const groups = [
  { id: 'browser', x: 4, y: 8, width: 124, height: 224, labelX: 8, labelY: 21 },
  { id: 'was', x: 136, y: 8, width: 140, height: 160, labelX: 140, labelY: 21 },
  { id: 'db', x: 136, y: 176, width: 140, height: 56, labelX: 140, labelY: 189 },
]

const paths: Record<string, string> = {
  'request-run': 'M122 48 H164',
  'run-find': 'M212 64 V80',
  'find-orders': 'M260 96 H268 V208 H260',
  'orders-doc': 'M212 192 V160',
  'doc-resp': 'M164 144 H122',
}

// 곁말은 자기 시나리오에서만 보이고, 브라우저 기둥 안의 B의 주문 목록 아래 빈자리에 놓인다.
const notes = [
  { id: 'same-address', x: 66, y: 224, textAnchor: 'middle' as const, scenarios: ['differ'] },
]

// 가로형은 기둥 셋을 나란히 세운다 — 브라우저, WAS, 데이터베이스. 주문 찾기에서 오른쪽의 주문 목록으로 가고, 그 아래로 돌아 만든 문서로 온다.
const wideNodes = [
  { id: 'request', x: 20, y: 32, width: 112 },
  { id: 'run', x: 172, y: 32, width: 108 },
  { id: 'find', x: 172, y: 80, width: 108 },
  { id: 'orders', x: 324, y: 80, width: 92 },
  { id: 'doc', x: 172, y: 128, width: 108 },
  { id: 'resp-a', x: 20, y: 128, width: 112 },
  { id: 'resp-b', x: 20, y: 176, width: 112 },
]

const wideGroups = [
  { id: 'browser', x: 8, y: 8, width: 136, height: 224, labelX: 12, labelY: 21 },
  { id: 'was', x: 160, y: 8, width: 132, height: 224, labelX: 164, labelY: 21 },
  { id: 'db', x: 308, y: 8, width: 124, height: 224, labelX: 312, labelY: 21 },
]

const widePaths: Record<string, string> = {
  'request-run': 'M132 48 H172',
  'run-find': 'M226 64 V80',
  'find-orders': 'M280 96 H324',
  'orders-doc': 'M370 112 V144 H280',
  'doc-resp': 'M172 144 H132',
}

// 곁말의 자리와 정렬만 배치마다 다르다. 보이는 시나리오는 세로형에서 id로 가져온다.
const wideNotes = [
  { id: 'same-address', x: 76, y: 224, textAnchor: 'middle' as const },
]

// 만드는 차례: A의 요청에서 프로그램 실행·주문 찾기·데이터베이스의 주문 목록·만든 문서를 거쳐 A의 응답까지 화살표로 잇는다.
// 사람마다 다르다: 같은 요청 하나와, 두 사람이 받은 서로 다른 응답 둘이 선명하다.
export const wasDynamicScenarios: DiagramScenario[] = [
  {
    id: 'make',
    nodes: ['request', 'run', 'find', 'orders', 'doc', 'resp-a'],
    paths: ['request-run', 'run-find', 'find-orders', 'orders-doc', 'doc-resp'],
  },
  { id: 'differ', nodes: ['request', 'resp-a', 'resp-b'], paths: [] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function WasDynamicDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-was-dynamic-arrow`
  const opacityOf = (id: string) => (active && !active.nodes.includes(id) ? 0.25 : 1)
  const wide = useWideDiagram()
  const layoutNodes = wide ? wideNodes : nodes
  const layoutGroups = wide ? wideGroups : groups
  const layoutPaths = wide ? widePaths : paths
  const layoutNotes = wide ? wideNotes.map((note) => ({ ...notes.find(({ id }) => id === note.id)!, ...note })) : notes
  const shownNotes = active ? layoutNotes.filter((note) => note.scenarios.includes(active.id)) : []

  return (
    <DiagramFrame
      label={text.label}
      question={text.question}
      idleCaption={text.idleCaption}
      legend={text.legend}
      scenarios={wasDynamicScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 240' : '0 0 280 240'}>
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

          {shownNotes.map((note) => (
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} textAnchor={note.textAnchor} className="fill-muted" fontSize="9">
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
