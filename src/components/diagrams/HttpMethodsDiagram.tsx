import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-messages'].diagrams['http-methods']

// 세로형은 맨 위에 메서드 셋(GET·HEAD·DELETE)을 나란히 두고, 가운데에 요청 대상 /notes/42를, 아래에 서버가 하는 일 셋을 쌓는다.
// 메서드에서 요청 대상으로, 요청 대상에서 그 메서드를 받은 서버가 하는 일로 화살표가 간다. 아래 둘은 위의 일을 피해 양옆으로 돌아 들어간다.
// 노드는 모두 회색이다.
const nodes = [
  { id: 'get', x: 24, y: 16, width: 64 },
  { id: 'head', x: 108, y: 16, width: 64 },
  { id: 'delete', x: 192, y: 16, width: 64 },
  { id: 'resource', x: 80, y: 96, width: 120 },
  { id: 'result-get', x: 60, y: 176, width: 160 },
  { id: 'result-head', x: 60, y: 224, width: 160 },
  { id: 'result-delete', x: 60, y: 272, width: 160 },
]

const paths: Record<string, string> = {
  'get-request': 'M56 48 V72 H100 V96',
  'head-request': 'M140 48 V96',
  'delete-request': 'M224 48 V72 H180 V96',
  'get-result': 'M140 128 V176',
  'head-result': 'M200 112 H252 V240 H220',
  'delete-result': 'M80 112 H28 V288 H60',
}

// 가로형은 왼쪽에 메서드 셋을 세로로, 가운데에 요청 대상을, 오른쪽에 서버가 하는 일 셋을 세로로 둔다. 같은 줄의 메서드와 일이 짝이다.
const wideNodes = [
  { id: 'get', x: 16, y: 24, width: 64 },
  { id: 'head', x: 16, y: 80, width: 64 },
  { id: 'delete', x: 16, y: 136, width: 64 },
  { id: 'resource', x: 144, y: 80, width: 104 },
  { id: 'result-get', x: 272, y: 24, width: 160 },
  { id: 'result-head', x: 272, y: 80, width: 160 },
  { id: 'result-delete', x: 272, y: 136, width: 160 },
]

const widePaths: Record<string, string> = {
  'get-request': 'M80 40 H112 V88 H144',
  'head-request': 'M80 96 H144',
  'delete-request': 'M80 152 H104 V104 H144',
  'get-result': 'M248 88 H260 V40 H272',
  'head-result': 'M248 96 H272',
  'delete-result': 'M248 104 H260 V152 H272',
}

// 시나리오마다 메서드 하나와 요청 대상, 그 메서드를 받은 서버가 하는 일 하나가 선명하다. 요청 대상은 세 시나리오에서 같다.
export const httpMethodsScenarios: DiagramScenario[] = [
  { id: 'get', nodes: ['get', 'resource', 'result-get'], paths: ['get-request', 'get-result'] },
  { id: 'head', nodes: ['head', 'resource', 'result-head'], paths: ['head-request', 'head-result'] },
  { id: 'delete', nodes: ['delete', 'resource', 'result-delete'], paths: ['delete-request', 'delete-result'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function HttpMethodsDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-http-methods-arrow`
  const opacityOf = (id: string) => (active && !active.nodes.includes(id) ? 0.25 : 1)
  const wide = useWideDiagram()
  const layoutNodes = wide ? wideNodes : nodes
  const layoutPaths = wide ? widePaths : paths

  return (
    <DiagramFrame
      label={text.label}
      question={text.question}
      idleCaption={text.idleCaption}
      legend={text.legend}
      scenarios={httpMethodsScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 184' : '0 0 280 320'}>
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
        </svg>
      </div>
    </DiagramFrame>
  )
}
