import { visualsByTopicId } from '../../data/azure'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame } from './DiagramFrame'

const text = visualsByTopicId['azure-resource-hierarchy'].diagrams.overview

// 주제 첫머리에서 계층 전체를 한 장으로 보인다. 담는 관계라 박스 안에 박스를 넣는다 — 선으로 잇지 않는다.
// 바깥부터 테넌트 루트 그룹, 관리 그룹, 구독, 리소스 그룹. 박스마다 위에 라벨 한 줄을 두고 안쪽 박스를 그 아래에서 시작한다.
// 세로형은 리소스 셋이 한 줄에 들어가도록 박스 사이를 6씩만 띄운다.
const groups = [
  { id: 'root', x: 2, y: 4, width: 276, height: 146 },
  { id: 'mg', x: 8, y: 26, width: 264, height: 118 },
  { id: 'sub', x: 14, y: 48, width: 252, height: 90 },
  { id: 'rg', x: 20, y: 70, width: 240, height: 62 },
]

// 리소스는 「리소스」 개념 본문의 예 셋이다. 노드는 모두 회색이다.
const nodes = [
  { id: 'vm', x: 28, y: 92, width: 40 },
  { id: 'vnet', x: 74, y: 92, width: 88 },
  { id: 'db', x: 168, y: 92, width: 84 },
]

// 가로형은 같은 박스를 넓게 펴고, 리소스 셋을 같은 폭으로 고르게 놓는다.
const wideGroups = [
  { id: 'root', x: 8, y: 4, width: 424, height: 146 },
  { id: 'mg', x: 16, y: 26, width: 408, height: 118 },
  { id: 'sub', x: 24, y: 48, width: 392, height: 90 },
  { id: 'rg', x: 32, y: 70, width: 376, height: 62 },
]

const wideNodes = [
  { id: 'vm', x: 40, y: 92, width: 104 },
  { id: 'vnet', x: 168, y: 92, width: 104 },
  { id: 'db', x: 296, y: 92, width: 104 },
]

function noop() {}

export function ResourceHierarchyOverviewDiagram() {
  const wide = useWideDiagram()
  const layoutGroups = wide ? wideGroups : groups
  const layoutNodes = wide ? wideNodes : nodes

  return (
    <DiagramFrame label={text.label} question={text.question} idleCaption={text.idleCaption} legend={text.legend} active={null} onSelect={noop}>
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 154' : '0 0 280 154'}>
          <g className="fill-none stroke-disabled" strokeWidth="1">
            {layoutGroups.map((group) => (
              <rect key={group.id} data-group={group.id} x={group.x} y={group.y} width={group.width} height={group.height} rx="4" />
            ))}
          </g>
          {layoutGroups.map((group) => (
            <text key={group.id} data-group-label={group.id} x={group.x + 10} y={group.y + 14} className="fill-muted" fontSize="9">
              {text.groups?.[group.id]}
            </text>
          ))}

          {layoutNodes.map((node) => (
            <g key={node.id} data-node={node.id}>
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
