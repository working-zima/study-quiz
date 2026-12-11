import { useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['uri-web-server'].diagrams['url-parts']

// 세로형은 예시 URL을 부분마다 칸으로 나눠 틈 없이 잇되, 280 폭에 한 줄로 들지 않아 세 줄로 나눈다.
// 첫 줄은 스킴부터 authority까지(어느 서버로), 둘째 줄은 경로와 쿼리, 셋째 줄은 프래그먼트다 — 줄은 부분의 경계에서만 바뀐다.
// 구분 글자(://·?·#)는 이름 없는 좁은 칸으로 따로 두고, 부분의 칸 바로 아래에 그 부분의 이름 상자를 둔다. 노드는 모두 회색이고 경로는 없다.
const nodes = [
  { id: 'scheme', x: 16, y: 16, width: 44 },
  { id: 'scheme-sep', x: 60, y: 16, width: 32 },
  { id: 'authority', x: 92, y: 16, width: 140 },
  { id: 'path', x: 16, y: 104, width: 82 },
  { id: 'query-sep', x: 98, y: 104, width: 20 },
  { id: 'query', x: 118, y: 104, width: 102 },
  { id: 'fragment-sep', x: 16, y: 192, width: 20 },
  { id: 'fragment', x: 36, y: 192, width: 58 },
  { id: 'scheme-name', x: 20, y: 56, width: 36 },
  { id: 'authority-name', x: 126, y: 56, width: 72 },
  { id: 'path-name', x: 39, y: 144, width: 36 },
  { id: 'query-name', x: 151, y: 144, width: 36 },
  { id: 'fragment-name', x: 29, y: 232, width: 72 },
]

// 가로형은 넓어진 폭으로 경로부터 프래그먼트까지를 한 줄에 두어 두 줄로 줄인다. 두 줄 모두 같은 자리에서 시작해 가운데에 놓인다.
const wideNodes = [
  { id: 'scheme', x: 79, y: 16, width: 44 },
  { id: 'scheme-sep', x: 123, y: 16, width: 32 },
  { id: 'authority', x: 155, y: 16, width: 140 },
  { id: 'path', x: 79, y: 104, width: 82 },
  { id: 'query-sep', x: 161, y: 104, width: 20 },
  { id: 'query', x: 181, y: 104, width: 102 },
  { id: 'fragment-sep', x: 283, y: 104, width: 20 },
  { id: 'fragment', x: 303, y: 104, width: 58 },
  { id: 'scheme-name', x: 83, y: 56, width: 36 },
  { id: 'authority-name', x: 189, y: 56, width: 72 },
  { id: 'path-name', x: 102, y: 144, width: 36 },
  { id: 'query-name', x: 214, y: 144, width: 36 },
  { id: 'fragment-name', x: 296, y: 144, width: 72 },
]

// 어느 서버로: 스킴과 authority(와 그 사이 구분 글자)가 어떤 규칙으로 어느 서버에 닿을지 정한다.
// 서버 안의 무엇을: 경로·쿼리·프래그먼트(와 ?·#)가 서버 안의 어느 자원과 그 안의 어느 부분인지 가리킨다. 칸 그림이라 화살표가 없다.
export const urlPartsScenarios: DiagramScenario[] = [
  { id: 'server', nodes: ['scheme', 'scheme-sep', 'authority', 'scheme-name', 'authority-name'], paths: [] },
  { id: 'resource', nodes: ['path', 'query-sep', 'query', 'fragment-sep', 'fragment', 'path-name', 'query-name', 'fragment-name'], paths: [] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function UrlPartsDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const opacityOf = (id: string) => (active && !active.nodes.includes(id) ? 0.25 : 1)
  const wide = useWideDiagram()
  const layoutNodes = wide ? wideNodes : nodes

  return (
    <DiagramFrame
      label={text.label}
      question={text.question}
      idleCaption={text.idleCaption}
      legend={text.legend}
      scenarios={urlPartsScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 184' : '0 0 280 272'}>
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
