import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['uri-web-server'].diagrams['url-path-query']

// 세로형은 맨 위에 URL의 경로와 쿼리를 칸으로 나눠 틈 없이 잇고(구분 글자 ?·&는 이름 없는 좁은 칸), 그 아래 서버 박스 안에
// 경로를 /로 나눈 층 /·docs·guide를 위에서 아래로 쌓는다. 층은 경로 칸 바로 아래 같은 세로줄에 둔다. 박스 라벨은 화살표가 들어오는 위쪽을 비우려고
// 박스 아래쪽에 둔다. 노드는 모두 회색이다.
const nodes = [
  { id: 'u-path', x: 24, y: 32, width: 82 },
  { id: 'u-query-sep', x: 106, y: 32, width: 20 },
  { id: 'u-lang', x: 126, y: 32, width: 58 },
  { id: 'u-and', x: 184, y: 32, width: 20 },
  { id: 'u-page', x: 204, y: 32, width: 52 },
  { id: 'root', x: 45, y: 104, width: 40 },
  { id: 'docs', x: 37, y: 160, width: 56 },
  { id: 'guide', x: 37, y: 216, width: 56 },
]

const groups = [
  { id: 'server', x: 8, y: 88, width: 264, height: 188, labelX: 12, labelY: 268 },
]

// 경로: 경로 칸에서 맨 위 층 /로 내려가고, 층마다 한 칸씩 아래로 따라간다.
// 쿼리: 쿼리 한가운데의 & 칸에서 내려와 경로로 고른 자원 guide의 오른쪽 변에 닿는다.
const paths: Record<string, string> = {
  'path-in': 'M65 64 V104',
  'root-docs': 'M65 136 V160',
  'docs-guide': 'M65 192 V216',
  'query-in': 'M194 64 V232 H93',
}

// 곁말은 자기 시나리오에서만 보인다. 쿼리 짝의 관례는 쿼리 칸들 위에, 층과 조건은 층 오른쪽 빈자리에 둔다.
const notes = [
  { id: 'path-layers', x: 105, y: 180, textAnchor: 'start' as const, scenarios: ['path'] },
  { id: 'query-pairs', x: 190, y: 24, textAnchor: 'middle' as const, scenarios: ['query'] },
  { id: 'query-extra', x: 105, y: 224, textAnchor: 'start' as const, scenarios: ['query'] },
]

// 가로형은 넓어진 폭으로 층을 왼쪽에서 오른쪽으로 한 줄에 놓아 높이를 줄인다. URL 칸 줄은 가운데에 둔다.
const wideNodes = [
  { id: 'u-path', x: 104, y: 32, width: 82 },
  { id: 'u-query-sep', x: 186, y: 32, width: 20 },
  { id: 'u-lang', x: 206, y: 32, width: 58 },
  { id: 'u-and', x: 264, y: 32, width: 20 },
  { id: 'u-page', x: 284, y: 32, width: 52 },
  { id: 'root', x: 125, y: 112, width: 40 },
  { id: 'docs', x: 197, y: 112, width: 56 },
  { id: 'guide', x: 285, y: 112, width: 56 },
]

const wideGroups = [
  { id: 'server', x: 8, y: 88, width: 424, height: 100, labelX: 12, labelY: 180 },
]

const widePaths: Record<string, string> = {
  'path-in': 'M145 64 V112',
  'root-docs': 'M165 128 H197',
  'docs-guide': 'M253 128 H285',
  'query-in': 'M274 64 V80 H313 V112',
}

// 곁말의 자리만 배치마다 다르다. 보이는 시나리오는 세로형에서 id로 가져온다.
const wideNotes = [
  { id: 'path-layers', x: 225, y: 160, textAnchor: 'middle' as const },
  { id: 'query-pairs', x: 270, y: 24, textAnchor: 'middle' as const },
  { id: 'query-extra', x: 349, y: 132, textAnchor: 'start' as const },
]

// 경로: 경로 칸과 층 셋이 선명하고, 경로 칸에서 층을 차례로 따라 내려간다.
// 쿼리: ?와 쿼리 칸들, 그리고 경로로 고른 자원 guide가 선명하고, 쿼리에서 guide로 간다 — 그 자원에 조건을 덧붙인다.
export const urlPathQueryScenarios: DiagramScenario[] = [
  { id: 'path', nodes: ['u-path', 'root', 'docs', 'guide'], paths: ['path-in', 'root-docs', 'docs-guide'] },
  { id: 'query', nodes: ['u-query-sep', 'u-lang', 'u-and', 'u-page', 'guide'], paths: ['query-in'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function UrlPathQueryDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-url-path-query-arrow`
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
      scenarios={urlPathQueryScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 196' : '0 0 280 284'}>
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
