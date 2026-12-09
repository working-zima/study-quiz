import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['tcp-flow-congestion'].diagrams['congestion-loop']

// 세로형은 맨 위 왼쪽 보내는 쪽 박스 안에 호스트 A와 호스트 C를 위아래로 두고, 가운데 라우터, 오른쪽 호스트 B로 잇는다.
// 그 아래 왼쪽 박스(혼잡 제어가 있으면)에는 보내는 양을 줄임 → 라우터가 처리할 만큼을, 오른쪽 박스(혼잡 제어가 없으면)에는
// 패킷이 버려짐 → 다시 보냄 → 더 몰림을 위에서 아래로 쌓고 오른쪽 통로로 다시 버려짐에 돌아오는 고리를 둔다. 노드는 모두 회색이다.
const nodes = [
  { id: 'host-a', x: 10, y: 24, width: 64 },
  { id: 'host-c', x: 10, y: 68, width: 64 },
  { id: 'router', x: 116, y: 46, width: 64 },
  { id: 'host-b', x: 208, y: 46, width: 64 },
  { id: 'reduce', x: 12, y: 148, width: 112 },
  { id: 'fit', x: 9, y: 204, width: 130 },
  { id: 'drop', x: 172, y: 148, width: 88 },
  { id: 'resend', x: 172, y: 204, width: 88 },
  { id: 'more', x: 172, y: 260, width: 88 },
]

const groups = [
  { id: 'senders', x: 4, y: 4, width: 76, height: 104, labelX: 12, labelY: 16 },
  { id: 'with-control', x: 4, y: 124, width: 140, height: 176, labelX: 40, labelY: 136 },
  { id: 'no-control', x: 152, y: 124, width: 124, height: 176, labelX: 160, labelY: 136 },
]

// 혼잡 제어는 보내는 쪽 박스의 아래 변에서 시작한다 — 호스트 A와 C가 저마다 보내는 양을 줄이는 것이라서다.
// 고리의 마지막 화살표(더 몰림 → 패킷이 버려짐)는 오른쪽 통로로 돌아 올라가 고리를 닫는다.
const paths: Record<string, string> = {
  'a-router': 'M74 40 H96 V54 H116',
  'c-router': 'M74 84 H96 V70 H116',
  'router-b': 'M180 62 H208',
  'router-drop': 'M148 78 V164 H172',
  'drop-resend': 'M216 180 V204',
  'resend-more': 'M216 236 V260',
  'more-drop': 'M260 276 H268 V164 H260',
  'senders-reduce': 'M28 108 V148',
  'reduce-fit': 'M68 180 V204',
}

// 가로형은 위 줄에 보내는 쪽 박스·라우터·호스트 B를 넓게 벌리고, 아래 두 박스를 나란히 둔다.
// 혼잡 제어가 없으면 박스에서는 패킷이 버려짐 → 다시 보냄을 한 줄에, 더 몰림을 다시 보냄 아래에 두고 왼쪽으로 돌아 고리를 닫는다.
const wideNodes = [
  { id: 'host-a', x: 14, y: 24, width: 64 },
  { id: 'host-c', x: 14, y: 68, width: 64 },
  { id: 'router', x: 176, y: 46, width: 64 },
  { id: 'host-b', x: 328, y: 46, width: 64 },
  { id: 'reduce', x: 24, y: 148, width: 112 },
  { id: 'fit', x: 24, y: 204, width: 130 },
  { id: 'drop', x: 232, y: 148, width: 88 },
  { id: 'resend', x: 344, y: 148, width: 72 },
  { id: 'more', x: 344, y: 204, width: 72 },
]

const wideGroups = [
  { id: 'senders', x: 8, y: 4, width: 76, height: 104, labelX: 16, labelY: 16 },
  { id: 'with-control', x: 8, y: 124, width: 192, height: 120, labelX: 56, labelY: 136 },
  { id: 'no-control', x: 216, y: 124, width: 216, height: 120, labelX: 252, labelY: 136 },
]

const widePaths: Record<string, string> = {
  'a-router': 'M78 40 H128 V54 H176',
  'c-router': 'M78 84 H128 V70 H176',
  'router-b': 'M240 62 H328',
  'router-drop': 'M236 78 V148',
  'drop-resend': 'M320 164 H344',
  'resend-more': 'M380 180 V204',
  'more-drop': 'M344 220 H276 V180',
  'senders-reduce': 'M40 108 V148',
  'reduce-fit': 'M80 180 V204',
}

// 그대로 두면: 호스트 넷과 라우터, 고리 셋이 선명하고 패킷이 가는 길과 닫힌 고리가 보인다.
// 혼잡 제어: 호스트 넷과 라우터, 보내는 양을 줄임·라우터가 처리할 만큼이 선명하고 고리는 보이지 않는다.
export const congestionLoopScenarios: DiagramScenario[] = [
  {
    id: 'loop',
    nodes: ['host-a', 'host-c', 'router', 'host-b', 'drop', 'resend', 'more'],
    paths: ['a-router', 'c-router', 'router-b', 'router-drop', 'drop-resend', 'resend-more', 'more-drop'],
  },
  {
    id: 'control',
    nodes: ['host-a', 'host-c', 'router', 'host-b', 'reduce', 'fit'],
    paths: ['a-router', 'c-router', 'router-b', 'senders-reduce', 'reduce-fit'],
  },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function CongestionLoopDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-congestion-loop-arrow`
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
      scenarios={congestionLoopScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 252' : '0 0 280 308'}>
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
