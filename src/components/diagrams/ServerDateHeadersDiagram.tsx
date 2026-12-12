import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-headers'].diagrams['server-date-headers']

// 응답 메시지 박스 안에 시작줄, Date 줄, Server 줄을 위에서부터 쌓고, 헤더 줄은 쌍점 앞의 이름 칸과 뒤의 값 칸으로 나눠 틈 없이 잇는다.
// Date 줄(이름과 값)이 박스 폭을 거의 다 쓰므로, 두 줄이 알리는 것은 박스 오른쪽이 아니라 아래에 둔다.
// Date 값 칸에서 내려가는 화살표는 짧은 Server 줄의 오른쪽을 지나고, Server 값 칸에서 내려가는 화살표는 Date 뜻 상자의 왼쪽을 지난다. 노드는 모두 회색이다.
const nodes = [
  { id: 'res-line', x: 12, y: 32, width: 112 },
  { id: 'date-name', x: 12, y: 76, width: 48 },
  { id: 'date-value', x: 60, y: 76, width: 200 },
  { id: 'server-name', x: 12, y: 120, width: 60 },
  { id: 'server-value', x: 72, y: 120, width: 64 },
  { id: 'date-meaning', x: 156, y: 184, width: 112 },
  { id: 'server-meaning', x: 12, y: 232, width: 172 },
]

const groups = [
  { id: 'response', x: 4, y: 8, width: 272, height: 156, labelX: 8, labelY: 21 },
]

const paths: Record<string, string> = {
  'date': 'M230 108 V184',
  'server': 'M104 152 V232',
}

// 가로형은 폭이 넉넉해 두 뜻 상자를 박스 아래 한 줄에 나란히 둔다. 그만큼 세로가 줄어든다.
const wideNodes = [
  { id: 'res-line', x: 20, y: 32, width: 112 },
  { id: 'date-name', x: 20, y: 76, width: 48 },
  { id: 'date-value', x: 68, y: 76, width: 200 },
  { id: 'server-name', x: 20, y: 120, width: 60 },
  { id: 'server-value', x: 80, y: 120, width: 64 },
  { id: 'date-meaning', x: 212, y: 184, width: 112 },
  { id: 'server-meaning', x: 20, y: 184, width: 172 },
]

const wideGroups = [
  { id: 'response', x: 8, y: 8, width: 424, height: 156, labelX: 12, labelY: 21 },
]

const widePaths: Record<string, string> = {
  'date': 'M240 108 V184',
  'server': 'M112 152 V184',
}

// Date: Date 줄과 그 줄이 알리는 응답을 만든 시각. Server: Server 줄과 그 줄이 알리는 응답을 만든 서버 소프트웨어.
// 시작줄은 두 시나리오 모두 흐리다.
export const serverDateHeadersScenarios: DiagramScenario[] = [
  { id: 'date', nodes: ['date-name', 'date-value', 'date-meaning'], paths: ['date'] },
  { id: 'server', nodes: ['server-name', 'server-value', 'server-meaning'], paths: ['server'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function ServerDateHeadersDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-server-date-headers-arrow`
  const opacityOf = (id: string) => (active && !active.nodes.includes(id) ? 0.25 : 1)
  const wide = useWideDiagram()
  const layoutNodes = wide ? wideNodes : nodes
  const layoutGroups = wide ? wideGroups : groups
  const layoutPaths = wide ? widePaths : paths

  return (
    <DiagramFrame
      label={text.label}
      question={text.question}
      idleCaption={text.idleCaption}
      legend={text.legend}
      scenarios={serverDateHeadersScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 228' : '0 0 280 276'}>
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
        </svg>
      </div>
    </DiagramFrame>
  )
}
