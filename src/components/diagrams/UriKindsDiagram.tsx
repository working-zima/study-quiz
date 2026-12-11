import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['uri-web-server'].diagrams['uri-kinds']

// 세로형은 URI 박스 안에 글자 그대로 적은 URI 둘을 위아래로 둔다 — 긴 https URI가 한 줄을 다 쓰고, mailto URI는 그 아래 왼쪽에 놓인다.
// 박스 아래에는 그 URI가 가리키는 대상 둘을 둔다. 메일 주소는 mailto URI 바로 아래에, 웹 문서는 오른쪽에 둔다. 노드는 모두 회색이다.
const nodes = [
  { id: 'uri-web', x: 16, y: 28, width: 248 },
  { id: 'uri-mail', x: 16, y: 72, width: 168 },
  { id: 'web-doc', x: 152, y: 152, width: 112 },
  { id: 'mail-address', x: 16, y: 152, width: 112 },
]

const groups = [
  { id: 'uri', x: 8, y: 8, width: 264, height: 104, labelX: 12, labelY: 20 },
]

// https URI의 화살표는 mailto URI의 오른쪽을 지나 웹 문서로 내려가고, mailto URI의 화살표는 곧장 메일 주소로 내려간다.
const paths: Record<string, string> = {
  'web': 'M224 60 V152',
  'mail': 'M72 104 V152',
}

// 스킴 곁말은 URI 박스 아래 변과 대상 노드 사이의 빈자리에, 자기 화살표 바로 옆에 놓인다.
const notes = [
  { id: 'scheme-https', x: 216, y: 140, textAnchor: 'end' as const, scenarios: ['web'] },
  { id: 'scheme-mailto', x: 80, y: 140, textAnchor: 'start' as const, scenarios: ['mail'] },
]

// 가로형은 URI 둘을 박스 안에 나란히 두고, 저마다 가리키는 대상을 그 바로 아래에 둔다.
const wideNodes = [
  { id: 'uri-web', x: 16, y: 28, width: 240 },
  { id: 'uri-mail', x: 264, y: 28, width: 160 },
  { id: 'web-doc', x: 80, y: 104, width: 112 },
  { id: 'mail-address', x: 288, y: 104, width: 112 },
]

const wideGroups = [
  { id: 'uri', x: 8, y: 8, width: 424, height: 64, labelX: 12, labelY: 20 },
]

const widePaths: Record<string, string> = {
  'web': 'M136 60 V104',
  'mail': 'M344 60 V104',
}

// 곁말의 자리만 배치마다 다르다. 보이는 시나리오는 세로형에서 id로 가져온다.
const wideNotes = [
  { id: 'scheme-https', x: 144, y: 88, textAnchor: 'start' as const },
  { id: 'scheme-mailto', x: 352, y: 88, textAnchor: 'start' as const },
]

// 웹 문서: https URI가 서버에 있는 웹 문서를 가리킨다. 메일 주소: 웹 주소가 아닌 mailto URI도 메일 주소를 가리키는 URI다.
export const uriKindsScenarios: DiagramScenario[] = [
  { id: 'web', nodes: ['uri-web', 'web-doc'], paths: ['web'] },
  { id: 'mail', nodes: ['uri-mail', 'mail-address'], paths: ['mail'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function UriKindsDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-uri-kinds-arrow`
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
      scenarios={uriKindsScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 144' : '0 0 280 192'}>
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
