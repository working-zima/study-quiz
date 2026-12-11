import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-cache'].diagrams['private-shared-cache']

// 280 폭에 기둥 넷을 나란히 세우지 못하므로 층으로 쌓는다 — 위에 두 사용자의 브라우저를 나란히(저마다 개인 캐시), 가운데 프록시(공유 캐시),
// 아래에 서버(그림 /images/logo.png와 주문 내역 /my/orders). 화살표는 요청이 가는 방향만 그린다.
// 사용자 A의 요청은 브라우저 상자의 아래 변에서 프록시 상자의 위 변까지 가고, 프록시가 넘기는 요청은 프록시 상자의 아래 변에서 서버의 자원까지 간다.
// 사용자 B의 그림 요청은 프록시 안의 공유 캐시에서 끝난다 — 서버까지 이어지지 않는다. 노드는 모두 회색이다.
const nodes = [
  { id: 'a-cache', x: 22, y: 28, width: 96 },
  { id: 'b-cache', x: 162, y: 28, width: 96 },
  { id: 'shared-cache', x: 162, y: 156, width: 96 },
  { id: 'server-logo', x: 10, y: 268, width: 120 },
  { id: 'server-orders', x: 162, y: 268, width: 96 },
]

const groups = [
  { id: 'browser-a', x: 4, y: 8, width: 132, height: 84, labelX: 8, labelY: 21 },
  { id: 'browser-b', x: 144, y: 8, width: 132, height: 84, labelX: 148, labelY: 21 },
  { id: 'proxy', x: 4, y: 136, width: 272, height: 60, labelX: 8, labelY: 149 },
  { id: 'server', x: 4, y: 248, width: 272, height: 60, labelX: 8, labelY: 261 },
]

const paths: Record<string, string> = {
  'a-logo': 'M48 92 V136',
  'proxy-logo': 'M48 196 V268',
  'b-logo': 'M210 92 V156',
  'a-orders': 'M96 92 V136',
  'proxy-orders': 'M96 196 V228 H210 V268',
}

type Note = { id: string, x: number, y: number }

// 곁말은 자기 시나리오에서만 보인다. 공유 캐시의 두 곁말은 프록시 상자 안 공유 캐시의 왼쪽에 위아래로, 「프록시가 답함」은 브라우저 줄과 프록시 사이에서
// 사용자 B의 화살표 왼쪽에, 「개인 캐시에 저장」은 사용자 A의 브라우저 상자 안 개인 캐시 아래에 가운데 맞춰 놓는다.
const scenarioNotes: Record<string, string[]> = {
  shared: ['shared-store', 'proxy-answer'],
  private: ['no-shared', 'private-store'],
}

const notes: Note[] = [
  { id: 'shared-store', x: 100, y: 168 },
  { id: 'proxy-answer', x: 166, y: 118 },
  { id: 'no-shared', x: 100, y: 184 },
  { id: 'private-store', x: 70, y: 80 },
]

// 가로형은 같은 층을 넓게 편다. 두 브라우저 상자가 넓어지고, 화살표의 자리가 그만큼 옮겨 간다.
const wideNodes = [
  { id: 'a-cache', x: 62, y: 28, width: 96 },
  { id: 'b-cache', x: 282, y: 28, width: 96 },
  { id: 'shared-cache', x: 282, y: 156, width: 96 },
  { id: 'server-logo', x: 50, y: 268, width: 120 },
  { id: 'server-orders', x: 282, y: 268, width: 96 },
]

const wideGroups = [
  { id: 'browser-a', x: 8, y: 8, width: 204, height: 84, labelX: 12, labelY: 21 },
  { id: 'browser-b', x: 228, y: 8, width: 204, height: 84, labelX: 232, labelY: 21 },
  { id: 'proxy', x: 8, y: 136, width: 424, height: 60, labelX: 12, labelY: 149 },
  { id: 'server', x: 8, y: 248, width: 424, height: 60, labelX: 12, labelY: 261 },
]

const widePaths: Record<string, string> = {
  'a-logo': 'M80 92 V136',
  'proxy-logo': 'M80 196 V268',
  'b-logo': 'M330 92 V156',
  'a-orders': 'M140 92 V136',
  'proxy-orders': 'M140 196 V228 H330 V268',
}

const wideNotes: Note[] = [
  { id: 'shared-store', x: 200, y: 168 },
  { id: 'proxy-answer', x: 280, y: 118 },
  { id: 'no-shared', x: 200, y: 184 },
  { id: 'private-store', x: 110, y: 80 },
]

// 공유 캐시: 사용자 A의 그림 요청이 프록시를 거쳐 서버까지 가고, 사용자 B의 같은 요청은 공유 캐시에서 끝난다.
// 개인 캐시: 사용자 A의 주문 내역 요청이 프록시를 거쳐 서버까지 가고, 공유 캐시와 사용자 B의 브라우저는 흐리다.
export const privateSharedCacheScenarios: DiagramScenario[] = [
  { id: 'shared', nodes: ['a-cache', 'b-cache', 'shared-cache', 'server-logo'], paths: ['a-logo', 'proxy-logo', 'b-logo'] },
  { id: 'private', nodes: ['a-cache', 'server-orders'], paths: ['a-orders', 'proxy-orders'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function PrivateSharedCacheDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-private-shared-cache-arrow`
  const opacityOf = (id: string) => (active && !active.nodes.includes(id) ? 0.25 : 1)
  const wide = useWideDiagram()
  const layoutNodes = wide ? wideNodes : nodes
  const layoutGroups = wide ? wideGroups : groups
  const layoutPaths = wide ? widePaths : paths
  const layoutNotes = (wide ? wideNotes : notes).filter((note) => active && scenarioNotes[active.id].includes(note.id))

  return (
    <DiagramFrame
      label={text.label}
      question={text.question}
      idleCaption={text.idleCaption}
      legend={text.legend}
      scenarios={privateSharedCacheScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 316' : '0 0 280 316'}>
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

          {layoutNotes.map((note) => (
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} textAnchor="middle" className="fill-muted" fontSize="9">
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
