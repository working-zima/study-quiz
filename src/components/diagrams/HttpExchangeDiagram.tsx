import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-basics'].diagrams['http-exchange']

// 왼쪽에 브라우저(클라이언트) 기둥, 오른쪽에 서버 기둥을 세운다. 280 폭에는 두 기둥의 이름이 길어 기둥 사이에 노드를 둘 자리가 없으므로,
// 메시지 하나를 노드 하나로 그 메시지를 보내는 쪽 기둥 안에 두고 위에서 아래로 차례대로 엇갈려 놓는다 — 요청은 브라우저 기둥에, 응답은 서버 기둥에.
// 화살표는 노드에서 메시지를 받는 쪽 기둥의 변까지 짧게 간다. 노드는 모두 회색이다.
const nodes = [
  { id: 'req-doc', x: 8, y: 32, width: 124 },
  { id: 'res-doc', x: 164, y: 64, width: 100 },
  { id: 'req-img', x: 8, y: 128, width: 124 },
  { id: 'res-img', x: 164, y: 160, width: 100 },
]

const groups = [
  { id: 'browser', x: 4, y: 8, width: 132, height: 224, labelX: 8, labelY: 21 },
  { id: 'server', x: 152, y: 8, width: 124, height: 224, labelX: 156, labelY: 21 },
]

// 브라우저가 보내는 요청은 오른쪽(서버 기둥)으로, 서버가 보내는 응답은 왼쪽(브라우저 기둥)으로 간다.
const paths: Record<string, string> = {
  'doc-request': 'M132 48 H152',
  'doc-response': 'M164 80 H136',
  'image-request': 'M132 144 H152',
  'image-response': 'M164 176 H136',
}

// 곁말은 자기 시나리오에서만 보이고, 서버 기둥 안의 응답 노드 바로 아래 빈자리에 놓인다.
const notes = [
  { id: 'type-html', x: 214, y: 113, scenarios: ['doc'] },
  { id: 'type-png', x: 214, y: 209, scenarios: ['image'] },
]

// 가로형도 같은 꼴로 폭만 넓힌다. 기둥과 노드가 넓어지고 화살표가 길어진다.
const wideNodes = [
  { id: 'req-doc', x: 24, y: 32, width: 168 },
  { id: 'res-doc', x: 272, y: 64, width: 120 },
  { id: 'req-img', x: 24, y: 128, width: 168 },
  { id: 'res-img', x: 272, y: 160, width: 120 },
]

const wideGroups = [
  { id: 'browser', x: 8, y: 8, width: 200, height: 224, labelX: 12, labelY: 21 },
  { id: 'server', x: 232, y: 8, width: 200, height: 224, labelX: 236, labelY: 21 },
]

const widePaths: Record<string, string> = {
  'doc-request': 'M192 48 H232',
  'doc-response': 'M272 80 H208',
  'image-request': 'M192 144 H232',
  'image-response': 'M272 176 H208',
}

// 곁말의 자리만 배치마다 다르다. 보이는 시나리오는 세로형에서 id로 가져온다.
const wideNotes = [
  { id: 'type-html', x: 332, y: 113 },
  { id: 'type-png', x: 332, y: 209 },
]

// 문서를 받는다: /docs/guide 요청과 HTML 문서 응답. 그림을 받는다: /images/a.png 요청과 그림 응답. 응답마다 내용의 종류(미디어 타입)가 곁말로 붙는다.
export const httpExchangeScenarios: DiagramScenario[] = [
  { id: 'doc', nodes: ['req-doc', 'res-doc'], paths: ['doc-request', 'doc-response'] },
  { id: 'image', nodes: ['req-img', 'res-img'], paths: ['image-request', 'image-response'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function HttpExchangeDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-http-exchange-arrow`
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
      scenarios={httpExchangeScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 240' : '0 0 280 240'}>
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
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} textAnchor="middle" className="fill-muted" fontSize="9">
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
