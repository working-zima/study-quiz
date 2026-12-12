import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-headers'].diagrams['accept-headers']

// 세로형은 위에 요청 상자, 아래에 응답 상자를 둔다. 헤더 줄은 쌍점으로 끝나는 이름 칸과 값 칸으로 나눠 틈 없이 잇고,
// Content-Type 줄의 값은 280 폭에 한 칸으로 들지 않아 text/html; 칸 바로 아래에 charset=utf-8 칸을 이어 둔다.
// 화살표는 요청 줄의 값 칸 오른쪽에서 나가 오른쪽 빈자리로 돌아 내려가, 응답 줄의 값 칸 오른쪽으로 들어간다.
// 세 화살표가 서로 만나지 않도록 응답 줄을 요청 줄과 거꾸로 쌓아 짝이 바깥에서부터 서로 감싸게 했다(이름이 다른 헤더 줄은 차례에 뜻이 없다).
// 노드는 모두 회색이다.
const nodes = [
  { id: 'acc-name', x: 12, y: 28, width: 60 },
  { id: 'acc-value', x: 72, y: 28, width: 72 },
  { id: 'enc-name', x: 12, y: 60, width: 116 },
  { id: 'enc-value', x: 128, y: 60, width: 64 },
  { id: 'lang-name', x: 12, y: 92, width: 116 },
  { id: 'lang-value', x: 128, y: 92, width: 48 },
  { id: 'clang-name', x: 12, y: 172, width: 120 },
  { id: 'clang-value', x: 132, y: 172, width: 48 },
  { id: 'cenc-name', x: 12, y: 204, width: 120 },
  { id: 'cenc-value', x: 132, y: 204, width: 40 },
  { id: 'type-name', x: 12, y: 236, width: 96 },
  { id: 'type-value', x: 108, y: 236, width: 76 },
  { id: 'type-param', x: 108, y: 268, width: 96 },
]

const groups = [
  { id: 'request', x: 4, y: 8, width: 272, height: 124, labelX: 8, labelY: 21 },
  { id: 'response', x: 4, y: 152, width: 272, height: 156, labelX: 8, labelY: 165 },
]

const paths: Record<string, string> = {
  'type': 'M144 44 H260 V252 H184',
  'encoding': 'M192 76 H236 V220 H172',
  'language': 'M176 108 H212 V188 H180',
}

// 가로형은 왼쪽에 요청 상자, 오른쪽에 응답 상자를 두고 짝을 같은 높이에 놓아 화살표가 곧게 간다.
// Content-Type 줄의 이어지는 칸이 그 줄 아래를 차지하므로 그 짝을 두 상자의 맨 아래 줄에 둔다.
const wideNodes = [
  { id: 'acc-name', x: 16, y: 92, width: 60 },
  { id: 'acc-value', x: 76, y: 92, width: 72 },
  { id: 'enc-name', x: 16, y: 60, width: 116 },
  { id: 'enc-value', x: 132, y: 60, width: 64 },
  { id: 'lang-name', x: 16, y: 28, width: 116 },
  { id: 'lang-value', x: 132, y: 28, width: 48 },
  { id: 'clang-name', x: 236, y: 28, width: 120 },
  { id: 'clang-value', x: 356, y: 28, width: 48 },
  { id: 'cenc-name', x: 236, y: 60, width: 120 },
  { id: 'cenc-value', x: 356, y: 60, width: 40 },
  { id: 'type-name', x: 236, y: 92, width: 96 },
  { id: 'type-value', x: 332, y: 92, width: 76 },
  { id: 'type-param', x: 332, y: 124, width: 96 },
]

const wideGroups = [
  { id: 'request', x: 8, y: 8, width: 196, height: 124, labelX: 12, labelY: 21 },
  { id: 'response', x: 228, y: 8, width: 204, height: 156, labelX: 232, labelY: 21 },
]

const widePaths: Record<string, string> = {
  'type': 'M148 108 H236',
  'encoding': 'M196 76 H236',
  'language': 'M180 44 H236',
}

// 형식·압축·언어: 그 요청 줄과 짝인 응답 줄의 칸들, 둘을 잇는 화살표 하나.
export const acceptHeadersScenarios: DiagramScenario[] = [
  { id: 'type', nodes: ['acc-name', 'acc-value', 'type-name', 'type-value', 'type-param'], paths: ['type'] },
  { id: 'encoding', nodes: ['enc-name', 'enc-value', 'cenc-name', 'cenc-value'], paths: ['encoding'] },
  { id: 'language', nodes: ['lang-name', 'lang-value', 'clang-name', 'clang-value'], paths: ['language'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function AcceptHeadersDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-accept-headers-arrow`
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
      scenarios={acceptHeadersScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 172' : '0 0 280 316'}>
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
