import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-messages'].diagrams['client-error-codes']

// 왼쪽에 브라우저 기둥, 오른쪽에 서버 기둥을 세우고, 장면 셋을 위에서 아래로 놓는다 — 인증 정보 없이 보낸 /admin 요청에 401,
// 인증 정보를 실어 보냈지만 관리자가 아닌 사람의 같은 /admin 요청에 403, 잘못 입력한 없는 경로 /adimn 요청에 404.
// 장면마다 요청은 브라우저 기둥 안에, 서버가 요청에서 알아낸 것과 그 아래 응답은 서버 기둥 안에 둔다. 노드는 모두 회색이다.
const nodes = [
  { id: 'req-guest', x: 10, y: 32, width: 124 },
  { id: 'no-credentials', x: 168, y: 32, width: 96 },
  { id: 'res-401', x: 168, y: 88, width: 96 },
  { id: 'req-user', x: 10, y: 136, width: 124 },
  { id: 'not-admin', x: 168, y: 136, width: 96 },
  { id: 'res-403', x: 168, y: 192, width: 96 },
  { id: 'req-typo', x: 10, y: 240, width: 124 },
  { id: 'no-path', x: 168, y: 240, width: 96 },
  { id: 'res-404', x: 168, y: 296, width: 96 },
]

const groups = [
  { id: 'browser', x: 4, y: 8, width: 132, height: 328, labelX: 8, labelY: 21 },
  { id: 'server', x: 156, y: 8, width: 120, height: 328, labelX: 160, labelY: 21 },
]

// 요청은 브라우저의 요청 상자에서 서버가 알아낸 것으로 가고, 그것에서 아래의 응답 상자로, 응답은 왼쪽 브라우저 기둥의 변까지 간다.
const paths: Record<string, string> = {
  'guest-request': 'M134 48 H168',
  'guest-check': 'M216 64 V88',
  'guest-response': 'M168 104 H136',
  'user-request': 'M134 152 H168',
  'user-check': 'M216 168 V192',
  'user-response': 'M168 208 H136',
  'typo-request': 'M134 256 H168',
  'typo-check': 'M216 272 V296',
  'typo-response': 'M168 312 H136',
}

type Note = { id: string, x: number, y: number }

// 곁말은 모두 늘 보이고 자기 상자를 따라 흐려진다. 요청 상자 바로 아래의 곁말은 그 요청을 어떻게 보냈는지,
// 응답 화살표와 같은 높이의 곁말은 그 상태 코드가 알리는 것이다. 모두 브라우저 기둥 안 노드 사이의 빈자리에 가운데 맞춰 놓는다.
const noteOwner: Record<string, string> = {
  'guest-sent': 'req-guest',
  'guest-meaning': 'res-401',
  'user-sent': 'req-user',
  'user-meaning': 'res-403',
  'typo-sent': 'req-typo',
  'typo-meaning': 'res-404',
}

const notes: Note[] = [
  { id: 'guest-sent', x: 70, y: 80 },
  { id: 'guest-meaning', x: 70, y: 107 },
  { id: 'user-sent', x: 70, y: 184 },
  { id: 'user-meaning', x: 70, y: 211 },
  { id: 'typo-sent', x: 70, y: 288 },
  { id: 'typo-meaning', x: 70, y: 315 },
]

// 가로형도 같은 꼴로 폭만 넓힌다. 기둥과 노드가 넓어지고 화살표가 길어진다.
const wideNodes = [
  { id: 'req-guest', x: 24, y: 32, width: 164 },
  { id: 'no-credentials', x: 268, y: 32, width: 132 },
  { id: 'res-401', x: 268, y: 88, width: 132 },
  { id: 'req-user', x: 24, y: 136, width: 164 },
  { id: 'not-admin', x: 268, y: 136, width: 132 },
  { id: 'res-403', x: 268, y: 192, width: 132 },
  { id: 'req-typo', x: 24, y: 240, width: 164 },
  { id: 'no-path', x: 268, y: 240, width: 132 },
  { id: 'res-404', x: 268, y: 296, width: 132 },
]

const wideGroups = [
  { id: 'browser', x: 8, y: 8, width: 196, height: 328, labelX: 12, labelY: 21 },
  { id: 'server', x: 236, y: 8, width: 196, height: 328, labelX: 240, labelY: 21 },
]

const widePaths: Record<string, string> = {
  'guest-request': 'M188 48 H268',
  'guest-check': 'M334 64 V88',
  'guest-response': 'M268 104 H204',
  'user-request': 'M188 152 H268',
  'user-check': 'M334 168 V192',
  'user-response': 'M268 208 H204',
  'typo-request': 'M188 256 H268',
  'typo-check': 'M334 272 V296',
  'typo-response': 'M268 312 H204',
}

const wideNotes: Note[] = [
  { id: 'guest-sent', x: 106, y: 80 },
  { id: 'guest-meaning', x: 106, y: 107 },
  { id: 'user-sent', x: 106, y: 184 },
  { id: 'user-meaning', x: 106, y: 211 },
  { id: 'typo-sent', x: 106, y: 288 },
  { id: 'typo-meaning', x: 106, y: 315 },
]

// 로그인 안 함: 인증 정보 없이 보낸 요청 → 인증 정보 없음 → 401. 권한 없음: 인증 정보를 실은 같은 요청 → 관리자가 아님 → 403.
// 없는 자원: 잘못 입력한 경로 → 없는 경로 → 404.
export const clientErrorCodesScenarios: DiagramScenario[] = [
  { id: 'unauthenticated', nodes: ['req-guest', 'no-credentials', 'res-401'], paths: ['guest-request', 'guest-check', 'guest-response'] },
  { id: 'forbidden', nodes: ['req-user', 'not-admin', 'res-403'], paths: ['user-request', 'user-check', 'user-response'] },
  { id: 'not-found', nodes: ['req-typo', 'no-path', 'res-404'], paths: ['typo-request', 'typo-check', 'typo-response'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function ClientErrorCodesDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-client-error-codes-arrow`
  const opacityOf = (id: string) => (active && !active.nodes.includes(id) ? 0.25 : 1)
  const wide = useWideDiagram()
  const layoutNodes = wide ? wideNodes : nodes
  const layoutGroups = wide ? wideGroups : groups
  const layoutPaths = wide ? widePaths : paths
  const layoutNotes = wide ? wideNotes : notes

  return (
    <DiagramFrame
      label={text.label}
      question={text.question}
      idleCaption={text.idleCaption}
      legend={text.legend}
      scenarios={clientErrorCodesScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 344' : '0 0 280 344'}>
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
            <text
              key={note.id}
              data-note={note.id}
              x={note.x}
              y={note.y}
              textAnchor="middle"
              className="fill-muted"
              fontSize="9"
              opacity={opacityOf(noteOwner[note.id])}
            >
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
