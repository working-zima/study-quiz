import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-cookie'].diagrams['cookie-round-trip']

// 위에 브라우저 상자, 아래에 서버 상자를 쌓는다. 브라우저 상자 안 맨 위에는 쿠키 저장소가 있고, 그 안에 www.example.com이 맡긴 theme=dark가 있다.
// 그 아래 왼쪽은 www.example.com으로 보내는 요청, 오른쪽은 www.example.org로 보내는 같은 경로의 요청이다.
// 왼쪽 요청에는 쿠키 theme=dark를 바로 아래에 붙여 쌓아 한 요청에 실린 것으로 보이고, 오른쪽 요청 아래 그 자리에는 「실리지 않음」을 둔다.
// 화살표는 쿠키가 붙은 요청은 쿠키 상자에서, 쿠키가 없는 요청은 요청 상자에서 아래의 서버로 내려간다. 노드는 모두 회색이다.
const nodes = [
  { id: 'stored', x: 20, y: 46, width: 96 },
  { id: 'com-request', x: 12, y: 100, width: 112 },
  { id: 'com-cookie', x: 12, y: 132, width: 112 },
  { id: 'org-request', x: 152, y: 100, width: 112 },
  { id: 'com-server', x: 12, y: 216, width: 112 },
  { id: 'org-server', x: 152, y: 216, width: 112 },
]

const groups = [
  { id: 'browser', x: 4, y: 8, width: 272, height: 172, labelX: 8, labelY: 21 },
  { id: 'store', x: 12, y: 28, width: 256, height: 58, labelX: 16, labelY: 41 },
  { id: 'servers', x: 4, y: 196, width: 272, height: 64, labelX: 8, labelY: 209 },
]

const paths: Record<string, string> = {
  'com-send': 'M68 164 V216',
  'org-send': 'M164 132 V216',
}

type Note = { id: string, x: number, y: number }

// 「www.example.com이 맡김」은 쿠키 저장소 안 theme=dark 오른쪽에 늘 보인다. 「실리지 않음」은 다른 서버로 보낼 때만,
// 오른쪽 요청 아래 쿠키가 붙었을 자리에 보이고, 화살표는 그 왼쪽을 지난다.
const fixedNotes = ['stored-note']
const scenarioNotes: Record<string, string[]> = {
  'same-server': [],
  'other-server': ['org-none'],
}

const notes: Note[] = [
  { id: 'stored-note', x: 186, y: 66 },
  { id: 'org-none', x: 208, y: 152 },
]

// 가로형은 브라우저 상자를 왼쪽에, 서버 상자를 오른쪽에 두고 화살표를 오른쪽으로 보낸다.
// 쿠키는 왼쪽 요청의 오른쪽에 붙이고, 아래 줄의 요청에서 나가는 화살표는 「실리지 않음」 아래를 지난다.
const wideNodes = [
  { id: 'stored', x: 24, y: 46, width: 96 },
  { id: 'com-request', x: 16, y: 100, width: 112 },
  { id: 'com-cookie', x: 128, y: 100, width: 96 },
  { id: 'org-request', x: 16, y: 140, width: 112 },
  { id: 'com-server', x: 316, y: 104, width: 112 },
  { id: 'org-server', x: 316, y: 148, width: 112 },
]

const wideGroups = [
  { id: 'browser', x: 8, y: 8, width: 288, height: 176, labelX: 12, labelY: 21 },
  { id: 'store', x: 16, y: 28, width: 272, height: 58, labelX: 20, labelY: 41 },
  { id: 'servers', x: 308, y: 84, width: 124, height: 100, labelX: 312, labelY: 97 },
]

const widePaths: Record<string, string> = {
  'com-send': 'M224 116 H316',
  'org-send': 'M128 164 H316',
}

const wideNotes: Note[] = [
  { id: 'stored-note', x: 190, y: 66 },
  { id: 'org-none', x: 176, y: 154 },
]

// 맡긴 서버로: 저장한 쿠키가 www.example.com으로 가는 요청에 붙어 서버까지 간다. 다른 서버로: www.example.org로 가는 요청에는 붙지 않는다.
export const cookieRoundTripScenarios: DiagramScenario[] = [
  { id: 'same-server', nodes: ['stored', 'com-request', 'com-cookie', 'com-server'], paths: ['com-send'] },
  { id: 'other-server', nodes: ['stored', 'org-request', 'org-server'], paths: ['org-send'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function CookieRoundTripDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-cookie-round-trip-arrow`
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
      scenarios={cookieRoundTripScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 192' : '0 0 280 268'}>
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
