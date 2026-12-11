import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-cache'].diagrams['cache-control-directives']

// 세로형은 /css/site.css의 응답 상자와 /my/orders의 응답 상자를 위아래로 쌓는다. 상자마다 Cache-Control 줄을
// 헤더 이름 칸과 지시어 칸으로 나눠 빈틈없이 잇고, 상자 아래에 그 지시어가 걸리는 캐시를 둔다.
// max-age=600은 브라우저 캐시 하나로, private은 공유 캐시와 브라우저 캐시 둘로 화살표가 간다. 노드는 모두 회색이다.
const nodes = [
  { id: 'a-name', x: 24, y: 28, width: 104 },
  { id: 'a-value', x: 128, y: 28, width: 88 },
  { id: 'a-cache', x: 124, y: 96, width: 96 },
  { id: 'b-name', x: 24, y: 188, width: 104 },
  { id: 'b-value', x: 128, y: 188, width: 64 },
  { id: 'b-shared', x: 20, y: 256, width: 96 },
  { id: 'b-browser', x: 164, y: 256, width: 96 },
]

const groups = [
  { id: 'max-age-response', x: 4, y: 8, width: 272, height: 60, labelX: 8, labelY: 21 },
  { id: 'private-response', x: 4, y: 168, width: 272, height: 60, labelX: 8, labelY: 181 },
]

const paths: Record<string, string> = {
  'max-age': 'M172 60 V96',
  'private-shared': 'M144 220 V240 H68 V256',
  'private-browser': 'M176 220 V240 H212 V256',
}

type Note = { id: string, x: number, y: number }

// 곁말은 자기 시나리오에서만 보이고, 그 캐시 노드 바로 아래에 놓인다.
const scenarioNotes: Record<string, string[]> = {
  'max-age': ['max-age-note'],
  private: ['shared-note', 'browser-note'],
}

const notes: Note[] = [
  { id: 'max-age-note', x: 140, y: 144 },
  { id: 'shared-note', x: 68, y: 304 },
  { id: 'browser-note', x: 212, y: 304 },
]

// 가로형은 두 응답 상자를 왼쪽과 오른쪽에 나란히 두고, 저마다 그 아래에 캐시를 둔다.
const wideNodes = [
  { id: 'a-name', x: 16, y: 28, width: 104 },
  { id: 'a-value', x: 120, y: 28, width: 88 },
  { id: 'a-cache', x: 116, y: 96, width: 96 },
  { id: 'b-name', x: 232, y: 28, width: 104 },
  { id: 'b-value', x: 336, y: 28, width: 64 },
  { id: 'b-shared', x: 232, y: 96, width: 96 },
  { id: 'b-browser', x: 336, y: 96, width: 96 },
]

const wideGroups = [
  { id: 'max-age-response', x: 8, y: 8, width: 208, height: 60, labelX: 12, labelY: 21 },
  { id: 'private-response', x: 224, y: 8, width: 208, height: 60, labelX: 228, labelY: 21 },
]

const widePaths: Record<string, string> = {
  'max-age': 'M164 60 V96',
  'private-shared': 'M352 60 V80 H280 V96',
  'private-browser': 'M384 60 V96',
}

const wideNotes: Note[] = [
  { id: 'max-age-note', x: 112, y: 144 },
  { id: 'shared-note', x: 280, y: 144 },
  { id: 'browser-note', x: 384, y: 144 },
]

// max-age: 지시어 칸 max-age=600에서 브라우저 캐시로. private: 지시어 칸 private에서 공유 캐시와 브라우저 캐시로.
export const cacheControlDirectivesScenarios: DiagramScenario[] = [
  { id: 'max-age', nodes: ['a-name', 'a-value', 'a-cache'], paths: ['max-age'] },
  { id: 'private', nodes: ['b-name', 'b-value', 'b-shared', 'b-browser'], paths: ['private-shared', 'private-browser'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function CacheControlDirectivesDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-cache-control-directives-arrow`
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
      scenarios={cacheControlDirectivesScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 160' : '0 0 280 316'}>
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
