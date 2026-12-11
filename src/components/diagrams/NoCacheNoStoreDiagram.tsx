import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-cache'].diagrams['no-cache-no-store']

// 왼쪽에 브라우저 기둥, 오른쪽에 서버 기둥을 세운다. 위쪽은 no-cache와 함께 받은 /docs/guide를 다시 열 때의 차례다 —
// 캐시에 저장한 것이 있지만 요청이 서버 기둥까지 가고, 서버의 304가 두 기둥 사이를 지나 「저장한 것을 씀」으로 돌아온다.
// 아래쪽은 no-store와 함께 받은 /my/orders를 다시 열 때의 차례다 — 캐시에 저장한 것이 없어 요청이 서버 기둥까지 가고,
// 서버 기둥 안에 붙여 쌓은 200 OK와 본문 전체가 한 응답으로 브라우저 기둥까지 돌아온다. 노드는 모두 회색이다.
const nodes = [
  { id: 'nc-cached', x: 26, y: 32, width: 84 },
  { id: 'nc-request', x: 10, y: 76, width: 112 },
  { id: 'nc-response', x: 154, y: 104, width: 116 },
  { id: 'nc-use', x: 16, y: 156, width: 100 },
  { id: 'ns-empty', x: 26, y: 212, width: 84 },
  { id: 'ns-request', x: 14, y: 256, width: 104 },
  { id: 'ns-response', x: 162, y: 288, width: 100 },
  { id: 'ns-body', x: 162, y: 320, width: 100 },
]

const groups = [
  { id: 'browser', x: 4, y: 8, width: 128, height: 356, labelX: 8, labelY: 21 },
  { id: 'server', x: 148, y: 8, width: 128, height: 356, labelX: 152, labelY: 21 },
]

const paths: Record<string, string> = {
  'nc-request': 'M122 92 H148',
  'nc-response': 'M154 120 H140 V172 H116',
  'ns-request': 'M118 272 H148',
  'ns-response': 'M162 304 H132',
}

type Note = { id: string, x: number, y: number }

// 곁말은 자기 시나리오에서만 보인다. 「아직 그대로인지 확인」은 서버 기둥 안 304 위에, 「본문 없음」은 304 아래에,
// 「저장하지 않음」은 브라우저 기둥 안 다시 보낸 요청 아래에 가운데 맞춰 놓는다.
const scenarioNotes: Record<string, string[]> = {
  'no-cache': ['nc-check', 'nc-nobody'],
  'no-store': ['ns-nostore'],
}

const notes: Note[] = [
  { id: 'nc-check', x: 212, y: 92 },
  { id: 'nc-nobody', x: 212, y: 152 },
  { id: 'ns-nostore', x: 68, y: 308 },
]

// 가로형은 브라우저 기둥을 넓혀 상태 노드와 요청 노드를 한 줄에 나란히 두고, 두 기둥 사이의 통로를 넓힌다.
const wideNodes = [
  { id: 'nc-cached', x: 16, y: 32, width: 84 },
  { id: 'nc-request', x: 112, y: 32, width: 112 },
  { id: 'nc-response', x: 286, y: 56, width: 116 },
  { id: 'nc-use', x: 124, y: 96, width: 100 },
  { id: 'ns-empty', x: 16, y: 152, width: 84 },
  { id: 'ns-request', x: 112, y: 152, width: 104 },
  { id: 'ns-response', x: 294, y: 176, width: 100 },
  { id: 'ns-body', x: 294, y: 208, width: 100 },
]

const wideGroups = [
  { id: 'browser', x: 8, y: 8, width: 224, height: 240, labelX: 12, labelY: 21 },
  { id: 'server', x: 256, y: 8, width: 176, height: 240, labelX: 260, labelY: 21 },
]

const widePaths: Record<string, string> = {
  'nc-request': 'M224 48 H256',
  'nc-response': 'M286 72 H244 V112 H224',
  'ns-request': 'M216 168 H256',
  'ns-response': 'M294 192 H232',
}

const wideNotes: Note[] = [
  { id: 'nc-check', x: 344, y: 44 },
  { id: 'nc-nobody', x: 344, y: 104 },
  { id: 'ns-nostore', x: 58, y: 200 },
]

// no-cache: 캐시에 있음 → 조건부 요청 → 304 → 저장한 것을 씀. no-store: 캐시에 없음 → 요청 → 200 OK와 본문 전체.
export const noCacheNoStoreScenarios: DiagramScenario[] = [
  { id: 'no-cache', nodes: ['nc-cached', 'nc-request', 'nc-response', 'nc-use'], paths: ['nc-request', 'nc-response'] },
  { id: 'no-store', nodes: ['ns-empty', 'ns-request', 'ns-response', 'ns-body'], paths: ['ns-request', 'ns-response'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function NoCacheNoStoreDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-no-cache-no-store-arrow`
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
      scenarios={noCacheNoStoreScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 256' : '0 0 280 372'}>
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
