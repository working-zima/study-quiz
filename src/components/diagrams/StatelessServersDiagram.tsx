import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-basics'].diagrams['stateless-servers']

// 왼쪽에 브라우저 묶음, 오른쪽에 같은 일을 하는 서버 두 대의 묶음(서버 1 위, 서버 2 아래)을 둔다. 메시지 하나를 노드 하나로 그 메시지를 보내는 쪽 묶음 안에 둔다 —
// 요청은 브라우저 묶음에, 응답은 그 요청을 받은 서버의 묶음에. 첫 요청은 서버 1로, 다음 요청은 서버 2로 가고, 응답은 그 서버에서 브라우저로 돌아온다.
// 화살표는 노드에서 메시지를 받는 쪽 묶음의 변까지 짧게 간다. 노드는 모두 회색이다.
const nodes = [
  { id: 'req-1', x: 8, y: 32, width: 124 },
  { id: 'res-1', x: 164, y: 56, width: 100 },
  { id: 'req-2', x: 8, y: 152, width: 124 },
  { id: 'res-2', x: 164, y: 176, width: 100 },
]

const groups = [
  { id: 'browser', x: 4, y: 8, width: 132, height: 232, labelX: 8, labelY: 21 },
  { id: 'server-1', x: 152, y: 8, width: 124, height: 112, labelX: 156, labelY: 21 },
  { id: 'server-2', x: 152, y: 128, width: 124, height: 112, labelX: 156, labelY: 141 },
]

// 요청은 오른쪽(그 요청을 받는 서버의 묶음)으로, 응답은 왼쪽(브라우저 묶음)으로 간다.
const paths: Record<string, string> = {
  'first-request': 'M132 48 H152',
  'first-response': 'M164 72 H136',
  'next-request': 'M132 168 H152',
  'next-response': 'M164 192 H136',
}

// 곁말은 자기 시나리오에서만 보인다. 요청의 곁말은 브라우저 묶음 안 요청 노드 아래에, 서버가 한 일의 곁말은 그 서버 묶음 안 응답 노드 아래에 놓인다.
const notes = [
  { id: 'req-1-info', x: 70, y: 81, scenarios: ['first'] },
  { id: 'server-1-forget', x: 214, y: 105, scenarios: ['first'] },
  { id: 'req-2-info', x: 70, y: 201, scenarios: ['next'] },
  { id: 'server-2-handle', x: 214, y: 225, scenarios: ['next'] },
]

// 가로형도 같은 꼴로 폭만 넓힌다. 묶음과 노드가 넓어지고 화살표가 길어진다.
const wideNodes = [
  { id: 'req-1', x: 24, y: 32, width: 168 },
  { id: 'res-1', x: 276, y: 56, width: 120 },
  { id: 'req-2', x: 24, y: 152, width: 168 },
  { id: 'res-2', x: 276, y: 176, width: 120 },
]

const wideGroups = [
  { id: 'browser', x: 8, y: 8, width: 200, height: 232, labelX: 12, labelY: 21 },
  { id: 'server-1', x: 240, y: 8, width: 192, height: 112, labelX: 244, labelY: 21 },
  { id: 'server-2', x: 240, y: 128, width: 192, height: 112, labelX: 244, labelY: 141 },
]

const widePaths: Record<string, string> = {
  'first-request': 'M192 48 H240',
  'first-response': 'M276 72 H208',
  'next-request': 'M192 168 H240',
  'next-response': 'M276 192 H208',
}

// 곁말의 자리만 배치마다 다르다. 보이는 시나리오는 세로형에서 id로 가져온다.
const wideNotes = [
  { id: 'req-1-info', x: 108, y: 81 },
  { id: 'server-1-forget', x: 336, y: 105 },
  { id: 'req-2-info', x: 108, y: 201 },
  { id: 'server-2-handle', x: 336, y: 225 },
]

// 첫 요청: /docs/guide를 서버 1이 받아 응답하고 아무것도 기억해 두지 않는다. 다음 요청: /images/a.png를 서버 2가 받아, 첫 요청을 몰라도 같게 처리한다.
// 두 시나리오의 요청 곁말은 같은 말(필요한 정보를 모두 담음)이다.
export const statelessServersScenarios: DiagramScenario[] = [
  { id: 'first', nodes: ['req-1', 'res-1'], paths: ['first-request', 'first-response'] },
  { id: 'next', nodes: ['req-2', 'res-2'], paths: ['next-request', 'next-response'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function StatelessServersDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-stateless-servers-arrow`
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
      scenarios={statelessServersScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 248' : '0 0 280 248'}>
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
