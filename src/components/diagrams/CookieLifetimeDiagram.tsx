import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-cookie'].diagrams['cookie-lifetime']

// 쿠키 셋을 저마다 상자 하나에 두고 위에서 아래로 쌓는다 — 기한 속성이 없는 theme=dark, Max-Age를 적은 lang=ko, Expires를 적은 notice=off.
// 상자마다 쿠키의 이름=값·쌍반점·속성을 칸으로 나눠 빈틈없이 잇고, Expires 칸은 280 폭의 한 줄에 들지 않아 쌍반점 뒤에서 아랫줄로 넘긴다.
// 칸 아래에 그 쿠키가 지워지는 때를 놓고 화살표로 잇는다. 시간축은 그리지 않는다. 노드는 모두 회색이다.
const nodes = [
  { id: 's-pair', x: 12, y: 28, width: 80 },
  { id: 's-semi', x: 92, y: 28, width: 20 },
  { id: 's-attr', x: 112, y: 28, width: 56 },
  { id: 'r-session', x: 12, y: 80, width: 152 },
  { id: 'm-pair', x: 12, y: 156, width: 60 },
  { id: 'm-semi', x: 72, y: 156, width: 20 },
  { id: 'm-attr', x: 92, y: 156, width: 92 },
  { id: 'r-max-age', x: 12, y: 208, width: 112 },
  { id: 'e-pair', x: 12, y: 284, width: 80 },
  { id: 'e-semi', x: 92, y: 284, width: 20 },
  { id: 'e-attr', x: 20, y: 316, width: 248 },
  { id: 'r-expires', x: 12, y: 368, width: 112 },
]

const groups = [
  { id: 'session-cookie', x: 4, y: 8, width: 272, height: 112, labelX: 8, labelY: 21 },
  { id: 'max-age-cookie', x: 4, y: 136, width: 272, height: 112, labelX: 8, labelY: 149 },
  { id: 'expires-cookie', x: 4, y: 264, width: 272, height: 144, labelX: 8, labelY: 277 },
]

// 화살표는 쿠키의 칸 아래 변에서 그 쿠키가 지워지는 때로 내려간다.
const paths: Record<string, string> = {
  'session': 'M52 60 V80',
  'max-age': 'M52 188 V208',
  'expires': 'M52 348 V368',
}

type Note = { id: string, x: number, y: number }

// 곁말은 자기 시나리오에서만 보인다. 「기한이 아니라 경로」는 Path=/ 칸 오른쪽에, 「닫아도 그때까지 남음」은 지워지는 때 곁에 둔다.
const scenarioNotes: Record<string, string[]> = {
  'session': ['s-note'],
  'max-age': ['m-note'],
  'expires': ['e-note'],
}

const notes: Note[] = [
  { id: 's-note', x: 222, y: 48 },
  { id: 'm-note', x: 200, y: 228 },
  { id: 'e-note', x: 200, y: 388 },
]

// 가로형은 지워지는 때를 칸 줄 오른쪽에 두고 화살표를 오른쪽으로 보낸다. Expires 칸은 여기서도 쌍반점 뒤에서 아랫줄로 넘긴다.
const wideNodes = [
  { id: 's-pair', x: 16, y: 28, width: 80 },
  { id: 's-semi', x: 96, y: 28, width: 20 },
  { id: 's-attr', x: 116, y: 28, width: 56 },
  { id: 'r-session', x: 272, y: 28, width: 152 },
  { id: 'm-pair', x: 16, y: 104, width: 60 },
  { id: 'm-semi', x: 76, y: 104, width: 20 },
  { id: 'm-attr', x: 96, y: 104, width: 92 },
  { id: 'r-max-age', x: 272, y: 104, width: 112 },
  { id: 'e-pair', x: 16, y: 196, width: 80 },
  { id: 'e-semi', x: 96, y: 196, width: 20 },
  { id: 'e-attr', x: 28, y: 228, width: 248 },
  { id: 'r-expires', x: 312, y: 228, width: 112 },
]

const wideGroups = [
  { id: 'session-cookie', x: 8, y: 8, width: 424, height: 60, labelX: 12, labelY: 21 },
  { id: 'max-age-cookie', x: 8, y: 84, width: 424, height: 76, labelX: 12, labelY: 97 },
  { id: 'expires-cookie', x: 8, y: 176, width: 424, height: 104, labelX: 12, labelY: 189 },
]

const widePaths: Record<string, string> = {
  'session': 'M172 44 H272',
  'max-age': 'M188 120 H272',
  'expires': 'M276 244 H312',
}

const wideNotes: Note[] = [
  { id: 's-note', x: 222, y: 38 },
  { id: 'm-note', x: 328, y: 150 },
  { id: 'e-note', x: 368, y: 274 },
]

// 세션 쿠키: 기한 속성 없는 theme=dark → 브라우저를 닫으면 지워짐. Max-Age: lang=ko → 3600초 뒤. Expires: notice=off → 그 시각.
export const cookieLifetimeScenarios: DiagramScenario[] = [
  { id: 'session', nodes: ['s-pair', 's-semi', 's-attr', 'r-session'], paths: ['session'] },
  { id: 'max-age', nodes: ['m-pair', 'm-semi', 'm-attr', 'r-max-age'], paths: ['max-age'] },
  { id: 'expires', nodes: ['e-pair', 'e-semi', 'e-attr', 'r-expires'], paths: ['expires'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function CookieLifetimeDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-cookie-lifetime-arrow`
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
      scenarios={cookieLifetimeScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 288' : '0 0 280 416'}>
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
