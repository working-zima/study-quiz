import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-cookie'].diagrams['session-id']

// Set-Cookie 줄(칸 넷, 폭 244)이 280 폭의 기둥 하나에 들지 않으므로, 브라우저와 서버를 좌우 기둥으로 세우지 않고
// 메시지마다 상자 하나를 위에서 아래로 쌓는다 — 브라우저가 보낸 로그인 요청, 서버가 세션을 만듦, 서버가 보낸 응답,
// 브라우저가 쿠키를 저장, 브라우저가 보낸 다음 요청, 세션 ID로 찾음, 서버의 세션 저장소, 사용자 A로 알아봄.
// 세션 저장소 안에는 세션 ID 칸과 그 세션에 저장한 상태 칸을 한 줄로 붙인다. 「서버가 세션을 만듦」에서 세션 저장소로 가는
// 화살표는 메시지 상자들 오른쪽의 통로를 지난다. 노드는 모두 회색이다.
const nodes = [
  { id: 'login-line', x: 12, y: 28, width: 84 },
  { id: 'create', x: 12, y: 88, width: 120 },
  { id: 'set-name', x: 12, y: 160, width: 84 },
  { id: 'set-pair', x: 96, y: 160, width: 76 },
  { id: 'set-semi', x: 172, y: 160, width: 20 },
  { id: 'set-attr', x: 192, y: 160, width: 64 },
  { id: 'saved', x: 12, y: 220, width: 140 },
  { id: 'next-line', x: 12, y: 292, width: 104 },
  { id: 'cookie-name', x: 12, y: 324, width: 60 },
  { id: 'cookie-pair', x: 72, y: 324, width: 76 },
  { id: 'find', x: 12, y: 384, width: 100 },
  { id: 'store-id', x: 12, y: 460, width: 64 },
  { id: 'store-state', x: 76, y: 460, width: 128 },
  { id: 'recognize', x: 12, y: 520, width: 116 },
]

const groups = [
  { id: 'login-request', x: 4, y: 8, width: 256, height: 60, labelX: 8, labelY: 21 },
  { id: 'login-response', x: 4, y: 140, width: 256, height: 60, labelX: 8, labelY: 153 },
  { id: 'next-request', x: 4, y: 272, width: 256, height: 92, labelX: 8, labelY: 285 },
  { id: 'store', x: 4, y: 436, width: 256, height: 64, labelX: 8, labelY: 449 },
]

// 세션 저장소로 들어가고 나오는 화살표는 상자 이름을 피해 그 오른쪽에서 상태 칸에 닿는다.
const paths: Record<string, string> = {
  'login-send': 'M72 68 V88',
  'create-store': 'M132 104 H268 V476 H204',
  'answer': 'M72 120 V140',
  'save': 'M72 200 V220',
  'next-send': 'M62 364 V384',
  'lookup': 'M108 416 V460',
  'found': 'M108 492 V520',
}

type Note = { id: string, x: number, y: number }

// 곁말은 자기 시나리오에서만 보인다. 「쿠키에는 세션 ID만」은 「브라우저가 쿠키를 저장」 오른쪽에,
// 「상태는 서버에만」은 「세션 ID로 찾음」 오른쪽에 놓는다. 둘 다 메시지 상자 밖의 빈자리다.
const scenarioNotes: Record<string, string[]> = {
  login: ['id-only'],
  next: ['state-server'],
}

const notes: Note[] = [
  { id: 'id-only', x: 208, y: 240 },
  { id: 'state-server', x: 176, y: 404 },
]

// 가로형은 메시지 상자 옆에 서버가 한 일을 나란히 두고, 세션 저장소를 「세션 ID로 찾음」 아래에 둔다.
// 「서버가 세션을 만듦」에서 세션 저장소로 가는 화살표는 오른쪽 통로를 지난다.
const wideNodes = [
  { id: 'login-line', x: 16, y: 28, width: 84 },
  { id: 'create', x: 184, y: 28, width: 120 },
  { id: 'set-name', x: 16, y: 108, width: 84 },
  { id: 'set-pair', x: 100, y: 108, width: 76 },
  { id: 'set-semi', x: 176, y: 108, width: 20 },
  { id: 'set-attr', x: 196, y: 108, width: 64 },
  { id: 'saved', x: 16, y: 168, width: 140 },
  { id: 'next-line', x: 16, y: 240, width: 104 },
  { id: 'cookie-name', x: 16, y: 272, width: 60 },
  { id: 'cookie-pair', x: 76, y: 272, width: 76 },
  { id: 'find', x: 184, y: 240, width: 100 },
  { id: 'store-id', x: 184, y: 316, width: 64 },
  { id: 'store-state', x: 248, y: 316, width: 128 },
  { id: 'recognize', x: 248, y: 376, width: 116 },
]

const wideGroups = [
  { id: 'login-request', x: 8, y: 8, width: 152, height: 60, labelX: 12, labelY: 21 },
  { id: 'login-response', x: 8, y: 88, width: 272, height: 60, labelX: 12, labelY: 101 },
  { id: 'next-request', x: 8, y: 220, width: 152, height: 92, labelX: 12, labelY: 233 },
  { id: 'store', x: 176, y: 292, width: 208, height: 64, labelX: 180, labelY: 305 },
]

const widePaths: Record<string, string> = {
  'login-send': 'M160 44 H184',
  'create-store': 'M304 44 H392 V332 H376',
  'answer': 'M244 60 V88',
  'save': 'M72 148 V168',
  'next-send': 'M160 256 H184',
  'lookup': 'M280 272 V316',
  'found': 'M280 348 V376',
}

const wideNotes: Note[] = [
  { id: 'id-only', x: 220, y: 188 },
  { id: 'state-server', x: 335, y: 260 },
]

// 로그인: 로그인 요청 → 세션을 만들어 세션 저장소에 저장 → 응답의 Set-Cookie로 세션 ID만 맡김 → 브라우저가 쿠키를 저장.
// 다음 요청: Cookie 줄에 실린 세션 ID → 세션 저장소에서 세션을 찾음 → 사용자 A로 알아봄.
export const sessionIdScenarios: DiagramScenario[] = [
  {
    id: 'login',
    nodes: ['login-line', 'create', 'set-name', 'set-pair', 'set-semi', 'set-attr', 'saved', 'store-id', 'store-state'],
    paths: ['login-send', 'create-store', 'answer', 'save'],
  },
  {
    id: 'next',
    nodes: ['next-line', 'cookie-name', 'cookie-pair', 'find', 'store-id', 'store-state', 'recognize'],
    paths: ['next-send', 'lookup', 'found'],
  },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function SessionIdDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-session-id-arrow`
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
      scenarios={sessionIdScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 416' : '0 0 280 560'}>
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
