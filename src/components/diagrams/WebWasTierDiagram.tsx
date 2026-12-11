import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['uri-web-server'].diagrams['web-was-tier']

// 왼쪽에 브라우저 기둥, 오른쪽에 웹 서버 기둥을 세우고, 280 폭에는 기둥 셋이 들지 않아 WAS 묶음을 웹 서버 기둥 아래에 둔다.
// 브라우저 기둥에는 보낸 요청 둘과 받은 응답 둘을, 웹 서버 기둥에는 파일을 찾는다·WAS에 넘긴다·문서를 돌려준다를 위에서 아래로 둔다.
// 그림 요청은 웹 서버 안에서 끝나고, 주문 요청은 「WAS에 넘긴다」에서 오른쪽 가장자리로 내려가 WAS의 「문서를 만든다」에 닿은 뒤 위로 「문서를 돌려준다」에 돌아온다.
// 노드는 모두 회색이다.
const nodes = [
  { id: 'img-req', x: 8, y: 32, width: 144 },
  { id: 'img-resp', x: 8, y: 80, width: 144 },
  { id: 'order-req', x: 8, y: 128, width: 144 },
  { id: 'order-resp', x: 8, y: 176, width: 144 },
  { id: 'serve-file', x: 168, y: 32, width: 100 },
  { id: 'forward', x: 168, y: 128, width: 100 },
  { id: 'relay', x: 168, y: 176, width: 100 },
  { id: 'make-doc', x: 168, y: 248, width: 100 },
]

const groups = [
  { id: 'browser', x: 4, y: 8, width: 152, height: 240, labelX: 8, labelY: 21 },
  { id: 'server', x: 164, y: 8, width: 112, height: 208, labelX: 168, labelY: 21 },
  { id: 'was', x: 164, y: 224, width: 112, height: 64, labelX: 168, labelY: 237 },
]

const paths: Record<string, string> = {
  'img-to-file': 'M152 48 H168',
  'file-to-img': 'M218 64 V96 H152',
  'order-to-forward': 'M152 144 H168',
  'forward-to-make': 'M268 144 H272 V264 H268',
  'make-to-relay': 'M218 248 V208',
  'relay-to-order': 'M168 192 H152',
}

// 곁말은 자기 시나리오에서만 보인다. 「WAS까지 가지 않음」은 웹 서버 기둥의 「파일을 찾는다」와 「WAS에 넘긴다」 사이 빈자리에,
// 「응답도 웹 서버를 거침」은 브라우저 기둥의 주문 목록 문서 아래 빈자리에 놓인다.
const notes = [
  { id: 'not-to-was', x: 218, y: 118, textAnchor: 'middle' as const, scenarios: ['static'] },
  { id: 'via-web-server', x: 80, y: 236, textAnchor: 'middle' as const, scenarios: ['dynamic'] },
]

// 가로형은 기둥 셋을 나란히 세운다 — 브라우저, 웹 서버, WAS. 「WAS에 넘긴다」에서 오른쪽의 「문서를 만든다」로 가고, 그 아래로 돌아 「문서를 돌려준다」로 온다.
const wideNodes = [
  { id: 'img-req', x: 14, y: 32, width: 144 },
  { id: 'img-resp', x: 14, y: 80, width: 144 },
  { id: 'order-req', x: 14, y: 128, width: 144 },
  { id: 'order-resp', x: 14, y: 176, width: 144 },
  { id: 'serve-file', x: 186, y: 32, width: 104 },
  { id: 'forward', x: 186, y: 128, width: 104 },
  { id: 'relay', x: 186, y: 176, width: 104 },
  { id: 'make-doc', x: 322, y: 128, width: 100 },
]

const wideGroups = [
  { id: 'browser', x: 8, y: 8, width: 156, height: 232, labelX: 12, labelY: 21 },
  { id: 'server', x: 176, y: 8, width: 124, height: 232, labelX: 180, labelY: 21 },
  { id: 'was', x: 312, y: 8, width: 120, height: 232, labelX: 316, labelY: 21 },
]

const widePaths: Record<string, string> = {
  'img-to-file': 'M158 48 H186',
  'file-to-img': 'M238 64 V96 H158',
  'order-to-forward': 'M158 144 H186',
  'forward-to-make': 'M290 144 H322',
  'make-to-relay': 'M372 160 V192 H290',
  'relay-to-order': 'M186 192 H158',
}

// 곁말의 자리와 정렬만 배치마다 다르다. 보이는 시나리오는 세로형에서 id로 가져온다.
const wideNotes = [
  { id: 'not-to-was', x: 238, y: 118, textAnchor: 'middle' as const },
  { id: 'via-web-server', x: 86, y: 228, textAnchor: 'middle' as const },
]

// 정적 자원 요청: 그림 요청이 웹 서버의 「파일을 찾는다」로 가고, 찾은 그림 파일이 브라우저로 돌아온다. WAS에 닿는 화살표는 없다.
// 동적 자원 요청: 주문 요청이 웹 서버에서 WAS로 넘어가고, WAS가 만든 문서가 웹 서버를 거쳐 브라우저로 돌아온다.
export const webWasTierScenarios: DiagramScenario[] = [
  {
    id: 'static',
    nodes: ['img-req', 'img-resp', 'serve-file'],
    paths: ['img-to-file', 'file-to-img'],
  },
  {
    id: 'dynamic',
    nodes: ['order-req', 'order-resp', 'forward', 'relay', 'make-doc'],
    paths: ['order-to-forward', 'forward-to-make', 'make-to-relay', 'relay-to-order'],
  },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function WebWasTierDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-web-was-tier-arrow`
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
      scenarios={webWasTierScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 248' : '0 0 280 296'}>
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
