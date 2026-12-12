import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-headers'].diagrams['user-agent-referer']

// Firefox의 User-Agent 값(75자)이 280 폭의 한 상자에 들지 않으므로, 브라우저와 서버를 좌우 기둥으로 세우지 않고
// 위에 브라우저 박스, 아래에 서버 박스를 쌓는다. 브라우저 박스 안에는 위에서부터 보여 주던 페이지, 링크를 누른 일, 보낸 요청의 줄을 놓는다.
// 요청의 줄은 요청줄 → User-Agent 줄 → Referer 줄 차례로 틈 없이 붙이고, 헤더 줄은 쌍점으로 끝나는 이름 상자 오른쪽에 값을 잇는다.
// User-Agent 값은 공백에서 나눠 다섯 상자에 이어 적고, 이어지는 상자는 값이 시작한 세로줄에 맞춘다.
// 화살표 하나가 요청 줄의 맨 아래 상자에서 서버 박스로 가고, 서버가 두 줄에서 알아낸 것은 서버 박스 안의 상자다. 노드는 모두 회색이다.
const nodes = [
  { id: 'page', x: 12, y: 44, width: 200 },
  { id: 'click', x: 12, y: 88, width: 80 },
  { id: 'req-line', x: 12, y: 140, width: 112 },
  { id: 'ua-name', x: 12, y: 172, width: 84 },
  { id: 'ua-1', x: 96, y: 172, width: 84 },
  { id: 'ua-2', x: 96, y: 204, width: 116 },
  { id: 'ua-3', x: 96, y: 236, width: 140 },
  { id: 'ua-4', x: 96, y: 268, width: 104 },
  { id: 'ua-5', x: 96, y: 300, width: 88 },
  { id: 'ref-name', x: 12, y: 332, width: 64 },
  { id: 'ref-value', x: 76, y: 332, width: 196 },
  { id: 'srv-ua', x: 12, y: 412, width: 204 },
  { id: 'srv-ref', x: 12, y: 452, width: 192 },
]

const groups = [
  { id: 'browser', x: 4, y: 8, width: 272, height: 364, labelX: 8, labelY: 21 },
  { id: 'server', x: 4, y: 392, width: 272, height: 100, labelX: 8, labelY: 405 },
]

// 요청은 브라우저 박스에서 서버 박스로 내려간다.
const paths: Record<string, string> = {
  'request': 'M44 364 V392',
}

type Note = { id: string, x: number, y: number }

// 곁말은 늘 보이고, 바로 아래 상자를 따라 흐려진다.
const noteOwner: Record<string, string> = {
  'page-note': 'page',
  'request-note': 'req-line',
}

const notes: Note[] = [
  { id: 'page-note', x: 12, y: 38 },
  { id: 'request-note', x: 12, y: 134 },
]

// 가로형은 User-Agent 값 상자를 두 줄에 나눠 놓아 세로를 줄이고, 서버가 알아낸 두 상자를 나란히 둔다.
const wideNodes = [
  { id: 'page', x: 12, y: 44, width: 200 },
  { id: 'click', x: 12, y: 88, width: 80 },
  { id: 'req-line', x: 12, y: 140, width: 112 },
  { id: 'ua-name', x: 12, y: 172, width: 84 },
  { id: 'ua-1', x: 96, y: 172, width: 84 },
  { id: 'ua-2', x: 180, y: 172, width: 116 },
  { id: 'ua-3', x: 96, y: 204, width: 140 },
  { id: 'ua-4', x: 236, y: 204, width: 104 },
  { id: 'ua-5', x: 340, y: 204, width: 88 },
  { id: 'ref-name', x: 12, y: 236, width: 64 },
  { id: 'ref-value', x: 76, y: 236, width: 196 },
  { id: 'srv-ua', x: 12, y: 316, width: 204 },
  { id: 'srv-ref', x: 228, y: 316, width: 192 },
]

const wideGroups = [
  { id: 'browser', x: 8, y: 8, width: 424, height: 268, labelX: 12, labelY: 21 },
  { id: 'server', x: 8, y: 296, width: 424, height: 60, labelX: 12, labelY: 309 },
]

const widePaths: Record<string, string> = {
  'request': 'M44 268 V296',
}

const wideNotes: Note[] = [
  { id: 'page-note', x: 12, y: 38 },
  { id: 'request-note', x: 12, y: 134 },
]

// User-Agent: 요청줄과 User-Agent 줄, 서버가 알아낸 보낸 프로그램. Referer: 보여 주던 페이지와 링크를 누른 일, 요청줄과 Referer 줄, 서버가 알아낸 온 곳.
export const userAgentRefererScenarios: DiagramScenario[] = [
  { id: 'user-agent', nodes: ['req-line', 'ua-name', 'ua-1', 'ua-2', 'ua-3', 'ua-4', 'ua-5', 'srv-ua'], paths: ['request'] },
  { id: 'referer', nodes: ['page', 'click', 'req-line', 'ref-name', 'ref-value', 'srv-ref'], paths: ['request'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function UserAgentRefererDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-user-agent-referer-arrow`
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
      scenarios={userAgentRefererScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 364' : '0 0 280 500'}>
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
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} className="fill-muted" fontSize="9" opacity={opacityOf(noteOwner[note.id])}>
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
