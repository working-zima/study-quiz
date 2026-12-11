import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-cache'].diagrams['fresh-stale']

// 왼쪽에 브라우저 기둥, 오른쪽에 서버 기둥을 세운다. 브라우저 기둥 맨 위에 max-age=600과 함께 저장한 /css/site.css가 있다.
// 그 아래 위쪽은 받은 지 300초 뒤의 차례다 — 다시 필요 → 신선한 응답 → 저장한 것을 바로 씀이 브라우저 기둥 안에서만 이어진다.
// 아래쪽은 받은 지 900초 뒤의 차례다 — 다시 필요 → 오래된 응답 → 확인 요청이 서버 기둥까지 가고, 서버의 304가 두 기둥 사이를 지나
// 「확인을 받고 다시 씀」으로 돌아온다. 시간은 축이 아니라 차례대로 놓은 노드로 보인다. 노드는 모두 회색이다.
const nodes = [
  { id: 'saved', x: 10, y: 32, width: 124 },
  { id: 'fresh-need', x: 10, y: 88, width: 124 },
  { id: 'fresh-state', x: 10, y: 136, width: 124 },
  { id: 'fresh-use', x: 10, y: 184, width: 124 },
  { id: 'stale-need', x: 10, y: 240, width: 124 },
  { id: 'stale-state', x: 10, y: 288, width: 124 },
  { id: 'stale-request', x: 10, y: 336, width: 124 },
  { id: 'stale-response', x: 158, y: 368, width: 116 },
  { id: 'stale-use', x: 10, y: 400, width: 124 },
]

const groups = [
  { id: 'browser', x: 4, y: 8, width: 136, height: 432, labelX: 8, labelY: 21 },
  { id: 'server', x: 156, y: 8, width: 120, height: 432, labelX: 160, labelY: 21 },
]

const paths: Record<string, string> = {
  'fresh-check': 'M72 120 V136',
  'fresh-reuse': 'M72 168 V184',
  'stale-check': 'M72 272 V288',
  'stale-ask': 'M72 320 V336',
  'stale-request': 'M134 352 H156',
  'stale-response': 'M158 384 H148 V416 H134',
}

type Note = { id: string, x: number, y: number }

// max-age=600은 저장한 응답의 전제라 늘 보이고 저장 노드 바로 아래에 놓는다. 「서버까지 가지 않음」은 300초 장면의 맞은편 서버 기둥 안에,
// 「아직 그대로인지 확인」은 서버 기둥 안 304 바로 위에 가운데 맞춰 놓는다.
const fixedNotes = ['max-age']
const scenarioNotes: Record<string, string[]> = {
  fresh: ['no-server'],
  stale: ['check'],
}

const notes: Note[] = [
  { id: 'max-age', x: 72, y: 78 },
  { id: 'no-server', x: 216, y: 204 },
  { id: 'check', x: 216, y: 360 },
]

// 가로형은 브라우저 기둥을 넓혀 「다시 필요」와 신선한·오래된 응답을 한 줄에 나란히 두고, 그다음 노드를 응답 노드 아래에 둔다.
const wideNodes = [
  { id: 'saved', x: 16, y: 32, width: 124 },
  { id: 'fresh-need', x: 16, y: 88, width: 124 },
  { id: 'fresh-state', x: 156, y: 88, width: 124 },
  { id: 'fresh-use', x: 156, y: 136, width: 124 },
  { id: 'stale-need', x: 16, y: 192, width: 124 },
  { id: 'stale-state', x: 156, y: 192, width: 124 },
  { id: 'stale-request', x: 156, y: 240, width: 124 },
  { id: 'stale-response', x: 314, y: 272, width: 116 },
  { id: 'stale-use', x: 156, y: 304, width: 124 },
]

const wideGroups = [
  { id: 'browser', x: 8, y: 8, width: 280, height: 336, labelX: 12, labelY: 21 },
  { id: 'server', x: 312, y: 8, width: 120, height: 336, labelX: 316, labelY: 21 },
]

const widePaths: Record<string, string> = {
  'fresh-check': 'M140 104 H156',
  'fresh-reuse': 'M218 120 V136',
  'stale-check': 'M140 208 H156',
  'stale-ask': 'M218 224 V240',
  'stale-request': 'M280 256 H312',
  'stale-response': 'M314 288 H296 V320 H280',
}

const wideNotes: Note[] = [
  { id: 'max-age', x: 214, y: 52 },
  { id: 'no-server', x: 372, y: 116 },
  { id: 'check', x: 372, y: 264 },
]

// 300초 뒤: 다시 필요 → 신선한 응답 → 저장한 것을 바로 씀. 900초 뒤: 다시 필요 → 오래된 응답 → 확인 요청 → 304 → 확인을 받고 다시 씀.
export const freshStaleScenarios: DiagramScenario[] = [
  { id: 'fresh', nodes: ['saved', 'fresh-need', 'fresh-state', 'fresh-use'], paths: ['fresh-check', 'fresh-reuse'] },
  {
    id: 'stale',
    nodes: ['saved', 'stale-need', 'stale-state', 'stale-request', 'stale-response', 'stale-use'],
    paths: ['stale-check', 'stale-ask', 'stale-request', 'stale-response'],
  },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function FreshStaleDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-fresh-stale-arrow`
  const opacityOf = (id: string) => (active && !active.nodes.includes(id) ? 0.25 : 1)
  const wide = useWideDiagram()
  const layoutNodes = wide ? wideNodes : nodes
  const layoutGroups = wide ? wideGroups : groups
  const layoutPaths = wide ? widePaths : paths
  const layoutNotes = (wide ? wideNotes : notes)
    .filter((note) => fixedNotes.includes(note.id) || (active && scenarioNotes[active.id].includes(note.id)))

  return (
    <DiagramFrame
      label={text.label}
      question={text.question}
      idleCaption={text.idleCaption}
      legend={text.legend}
      scenarios={freshStaleScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 352' : '0 0 280 448'}>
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
