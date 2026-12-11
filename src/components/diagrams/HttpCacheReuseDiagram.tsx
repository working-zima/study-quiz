import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-cache'].diagrams['http-cache-reuse']

// 왼쪽에 브라우저 기둥, 오른쪽에 서버 기둥을 세운다. 브라우저 기둥 가운데의 캐시 상자에 저장한 응답이 들어 있다.
// 위쪽은 처음 요청하는 차례다 — 요청이 서버 기둥까지 가고, 서버의 응답이 두 기둥 사이를 지나 캐시 상자 안의 저장한 응답으로 들어간다.
// 아래쪽은 같은 파일이 다시 필요할 때의 차례다 — 다시 보낸 요청이 저장한 응답으로 올라가고, 저장한 응답이 두 기둥 사이로 돌아 그 요청에 답한다.
// 아래쪽 화살표는 서버 기둥에 닿지 않는다. 노드는 모두 회색이다.
const nodes = [
  { id: 'first-request', x: 10, y: 32, width: 124 },
  { id: 'first-response', x: 168, y: 64, width: 96 },
  { id: 'saved', x: 22, y: 120, width: 100 },
  { id: 'again-request', x: 10, y: 200, width: 124 },
]

const groups = [
  { id: 'browser', x: 4, y: 8, width: 136, height: 244, labelX: 8, labelY: 21 },
  { id: 'cache', x: 10, y: 100, width: 124, height: 60, labelX: 14, labelY: 113 },
  { id: 'server', x: 156, y: 8, width: 120, height: 244, labelX: 160, labelY: 21 },
]

const paths: Record<string, string> = {
  'first-request': 'M134 48 H156',
  'first-response': 'M168 80 H148 V128 H122',
  'again-ask': 'M72 200 V152',
  'again-answer': 'M122 140 H148 V216 H134',
}

type Note = { id: string, x: number, y: number }

// 곁말은 자기 시나리오에서만 보인다. 「캐시에 저장」은 처음 요청과 캐시 상자 사이, 「캐시가 답함」은 캐시 상자와 다시 보낸 요청 사이의
// 화살표 오른쪽, 「서버까지 가지 않음」은 서버 기둥 안 다시 보낸 요청의 맞은편에 가운데 맞춰 놓는다.
const scenarioNotes: Record<string, string[]> = {
  first: ['store'],
  again: ['answer', 'no-server'],
}

const notes: Note[] = [
  { id: 'store', x: 72, y: 86 },
  { id: 'answer', x: 104, y: 184 },
  { id: 'no-server', x: 216, y: 220 },
]

// 가로형도 같은 꼴로 폭만 넓힌다. 기둥과 노드가 넓어지고 두 기둥 사이의 통로가 넓어진다.
const wideNodes = [
  { id: 'first-request', x: 24, y: 32, width: 168 },
  { id: 'first-response', x: 268, y: 64, width: 132 },
  { id: 'saved', x: 58, y: 120, width: 100 },
  { id: 'again-request', x: 24, y: 200, width: 168 },
]

const wideGroups = [
  { id: 'browser', x: 8, y: 8, width: 200, height: 244, labelX: 12, labelY: 21 },
  { id: 'cache', x: 24, y: 100, width: 168, height: 60, labelX: 28, labelY: 113 },
  { id: 'server', x: 236, y: 8, width: 196, height: 244, labelX: 240, labelY: 21 },
]

const widePaths: Record<string, string> = {
  'first-request': 'M192 48 H236',
  'first-response': 'M268 80 H222 V128 H158',
  'again-ask': 'M108 200 V152',
  'again-answer': 'M158 140 H222 V216 H192',
}

const wideNotes: Note[] = [
  { id: 'store', x: 108, y: 86 },
  { id: 'answer', x: 150, y: 184 },
  { id: 'no-server', x: 334, y: 220 },
]

// 처음 요청: 요청 → 서버의 200 → 캐시 상자 안의 저장한 응답. 다시 필요할 때: 다시 보낸 요청 → 저장한 응답 → 그 요청에 답함.
export const httpCacheReuseScenarios: DiagramScenario[] = [
  { id: 'first', nodes: ['first-request', 'first-response', 'saved'], paths: ['first-request', 'first-response'] },
  { id: 'again', nodes: ['saved', 'again-request'], paths: ['again-ask', 'again-answer'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function HttpCacheReuseDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-http-cache-reuse-arrow`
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
      scenarios={httpCacheReuseScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 260' : '0 0 280 260'}>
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
