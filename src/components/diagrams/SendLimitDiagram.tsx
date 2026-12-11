import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['tcp-flow-congestion'].diagrams['send-limit']

// 세로형은 위 왼쪽 박스(받는 쪽이 알려 온 값)에 수신 윈도우를, 위 오른쪽 박스(보내는 쪽이 정한 값)에 혼잡 윈도우 둘을
// 위아래로 둔다. 혼잡 윈도우는 시나리오마다 다른 노드다. 가운데 작은 쪽으로 두 값이 모이고, 그 아래 결과도 시나리오마다
// 다른 노드다 — 수신 윈도우가 정한 결과는 왼쪽, 혼잡 윈도우가 정한 결과는 오른쪽에 둔다. 노드는 모두 회색이다.
const nodes = [
  { id: 'rwnd', x: 10, y: 52, width: 116 },
  { id: 'cwnd-small', x: 154, y: 28, width: 116 },
  { id: 'cwnd-large', x: 154, y: 76, width: 116 },
  { id: 'min', x: 108, y: 148, width: 64 },
  { id: 'result-rwnd', x: 12, y: 212, width: 104 },
  { id: 'result-small', x: 172, y: 212, width: 96 },
]

const groups = [
  { id: 'receiver', x: 4, y: 4, width: 128, height: 112, labelX: 12, labelY: 16 },
  { id: 'sender', x: 148, y: 4, width: 128, height: 112, labelX: 156, labelY: 16 },
]

// 혼잡 윈도우 6000은 두 박스 사이 통로로 내려가 작은 쪽의 위 변에, 혼잡 윈도우 12000은 아래로 내려가 오른쪽 변에 닿는다.
const paths: Record<string, string> = {
  'rwnd-min': 'M68 84 V164 H108',
  'small-min': 'M154 44 H140 V148',
  'large-min': 'M212 108 V164 H172',
  'min-rwnd-result': 'M124 180 V196 H64 V212',
  'min-small-result': 'M156 180 V196 H220 V212',
}

// 가로형은 두 박스를 양옆에 두고 작은 쪽을 그 사이 가운데에, 결과 둘을 작은 쪽 아래에 나란히 둔다.
const wideNodes = [
  { id: 'rwnd', x: 20, y: 52, width: 116 },
  { id: 'cwnd-small', x: 306, y: 28, width: 116 },
  { id: 'cwnd-large', x: 306, y: 76, width: 116 },
  { id: 'min', x: 188, y: 52, width: 64 },
  { id: 'result-rwnd', x: 100, y: 148, width: 104 },
  { id: 'result-small', x: 236, y: 148, width: 96 },
]

const wideGroups = [
  { id: 'receiver', x: 8, y: 4, width: 140, height: 112, labelX: 16, labelY: 16 },
  { id: 'sender', x: 292, y: 4, width: 140, height: 112, labelX: 300, labelY: 16 },
]

const widePaths: Record<string, string> = {
  'rwnd-min': 'M136 68 H188',
  'small-min': 'M306 44 H272 V60 H252',
  'large-min': 'M306 92 H272 V76 H252',
  'min-rwnd-result': 'M200 84 V124 H152 V148',
  'min-small-result': 'M240 84 V124 H284 V148',
}

// 혼잡 윈도우가 작을 때: 수신 윈도우 10000·혼잡 윈도우 6000·작은 쪽·6000바이트까지가 선명하다.
// 수신 윈도우가 작을 때: 수신 윈도우 10000·혼잡 윈도우 12000·작은 쪽·10000바이트까지가 선명하다.
export const sendLimitScenarios: DiagramScenario[] = [
  { id: 'cwnd-smaller', nodes: ['rwnd', 'cwnd-small', 'min', 'result-small'], paths: ['rwnd-min', 'small-min', 'min-small-result'] },
  { id: 'rwnd-smaller', nodes: ['rwnd', 'cwnd-large', 'min', 'result-rwnd'], paths: ['rwnd-min', 'large-min', 'min-rwnd-result'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function SendLimitDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-send-limit-arrow`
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
      scenarios={sendLimitScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 188' : '0 0 280 252'}>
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
