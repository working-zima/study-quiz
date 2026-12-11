import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['uri-web-server'].diagrams['url-urn']

// 세로형은 맨 위에 URL을, 그 아래 오른쪽에 URN을 두어 같은 문서를 가리키는 두 식별자를 먼저 보인다.
// 아래에는 문서가 놓이는 서버 박스 둘을 나란히 둔다 — 왼쪽은 옛 서버 www.example.com, 오른쪽은 문서를 옮긴 다른 서버다.
// 옮기기 전 문서와 옮긴 뒤 문서는 저마다의 박스 안에 따로 둔다. 박스 라벨은 화살표가 들어오는 위쪽을 비우려고 박스 아래쪽에 둔다.
const nodes = [
  { id: 'url', x: 16, y: 16, width: 248 },
  { id: 'urn', x: 136, y: 64, width: 128 },
  { id: 'doc-before', x: 16, y: 132, width: 112 },
  { id: 'doc-after', x: 152, y: 132, width: 112 },
]

const groups = [
  { id: 'old-server', x: 8, y: 120, width: 128, height: 72, labelX: 12, labelY: 184 },
  { id: 'new-server', x: 144, y: 120, width: 128, height: 72, labelX: 148, labelY: 184 },
]

// 옮긴 뒤의 URL 화살표는 옛 서버 박스의 위 변에서 끝난다 — 그 서버를 찾아가지만 그곳에는 문서가 없어 어느 노드에도 닿지 않는다.
const paths: Record<string, string> = {
  'url-before': 'M88 48 V132',
  'urn-before': 'M136 80 H112 V132',
  'url-after': 'M88 48 V120',
  'urn-after': 'M200 96 V132',
}

// 「닿지 못함」은 끊긴 URL 화살표 바로 왼쪽, 식별자 줄과 서버 박스 사이에 놓인다.
const notes = [
  { id: 'unreachable', x: 80, y: 112, scenarios: ['after'] },
]

// 가로형은 두 식별자를 맨 위에 나란히 두고, 두 서버 박스를 그 아래에 나란히 둔다.
const wideNodes = [
  { id: 'url', x: 16, y: 16, width: 248 },
  { id: 'urn', x: 288, y: 16, width: 136 },
  { id: 'doc-before', x: 40, y: 96, width: 128 },
  { id: 'doc-after', x: 272, y: 96, width: 128 },
]

const wideGroups = [
  { id: 'old-server', x: 8, y: 88, width: 200, height: 72, labelX: 12, labelY: 152 },
  { id: 'new-server', x: 232, y: 88, width: 200, height: 72, labelX: 236, labelY: 152 },
]

// URN에서 옮기기 전 문서로 가는 화살표는 URL 아래를 지나지 않도록 두 박스 위의 빈자리로 돌아간다.
const widePaths: Record<string, string> = {
  'url-before': 'M88 48 V96',
  'urn-before': 'M300 48 V68 H152 V96',
  'url-after': 'M88 48 V88',
  'urn-after': 'M356 48 V96',
}

// 곁말의 자리만 배치마다 다르다. 보이는 시나리오는 세로형에서 id로 가져온다.
const wideNotes = [
  { id: 'unreachable', x: 80, y: 76 },
]

// 옮기기 전: URL은 옛 서버의 문서에 닿고 URN도 같은 문서를 가리킨다.
// 옮긴 뒤: URL은 옛 서버까지 가지만 문서가 없어 닿지 못하고(곁말 「닿지 못함」), URN은 다른 서버로 옮긴 같은 문서를 가리킨다.
export const urlUrnScenarios: DiagramScenario[] = [
  { id: 'before', nodes: ['url', 'urn', 'doc-before'], paths: ['url-before', 'urn-before'] },
  { id: 'after', nodes: ['url', 'urn', 'doc-after'], paths: ['url-after', 'urn-after'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function UrlUrnDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-url-urn-arrow`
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
      scenarios={urlUrnScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 168' : '0 0 280 200'}>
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
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} textAnchor="end" className="fill-muted" fontSize="9">
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
