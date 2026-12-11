import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-messages'].diagrams['redirect-codes']

// 왼쪽에 브라우저 기둥, 오른쪽에 서버 기둥을 세운다. 메시지 하나를 노드 하나로 그 메시지를 보내는 쪽 기둥 안에 두고 위에서 아래로 엇갈려 놓는다 —
// 요청과 브라우저가 하는 일은 브라우저 기둥에, 응답은 서버 기둥에. 위쪽 넷은 301을 따라 다시 요청하는 차례이고, 아래쪽 셋은 저장해 둔 사본을 확인해 304를 받는 차례다.
// 화살표는 노드에서 메시지를 받는 쪽 기둥의 변까지 짧게 간다. 노드는 모두 회색이다.
const nodes = [
  { id: 'req-old', x: 10, y: 32, width: 124 },
  { id: 'res-301', x: 168, y: 64, width: 96 },
  { id: 'req-new', x: 10, y: 120, width: 124 },
  { id: 'res-200', x: 168, y: 152, width: 96 },
  { id: 'req-check', x: 10, y: 216, width: 124 },
  { id: 'res-304', x: 168, y: 248, width: 96 },
  { id: 'use-copy', x: 10, y: 296, width: 124 },
]

const groups = [
  { id: 'browser', x: 4, y: 8, width: 132, height: 332, labelX: 8, labelY: 21 },
  { id: 'server', x: 156, y: 8, width: 120, height: 332, labelX: 160, labelY: 21 },
]

// 브라우저가 보내는 요청은 오른쪽(서버 기둥)으로, 서버가 보내는 응답은 왼쪽(브라우저 기둥)으로 간다.
const paths: Record<string, string> = {
  'old-request': 'M134 48 H156',
  'moved-response': 'M168 80 H136',
  'new-request': 'M134 136 H156',
  'ok-response': 'M168 168 H136',
  'check-request': 'M134 232 H156',
  'not-modified-response': 'M168 264 H136',
}

type Note = { id: string, x: number, y: number }

// 늘 보이는 곁말은 자기 상자의 내용이라 그 상자를 따라 흐려진다 — 301 응답의 Location, 304 응답에 본문이 없다는 것, 셋째 요청이 사본을 확인하는 요청이라는 것.
// 「새 주소로 다시 요청」은 301 시나리오에서만 보인다. 곁말은 모두 자기 기둥 안 노드 사이의 빈자리에 가운데 맞춰 놓는다.
const noteOwner: Record<string, string> = {
  location: 'res-301',
  'no-body': 'res-304',
  check: 'req-check',
}

const scenarioNotes: Record<string, string[]> = {
  moved: ['retry'],
  'not-modified': [],
}

const notes: Note[] = [
  { id: 'location', x: 216, y: 110 },
  { id: 'no-body', x: 216, y: 294 },
  { id: 'check', x: 70, y: 204 },
  { id: 'retry', x: 70, y: 100 },
]

// 가로형도 같은 꼴로 폭만 넓힌다. 기둥과 노드가 넓어지고 화살표가 길어진다.
const wideNodes = [
  { id: 'req-old', x: 24, y: 32, width: 164 },
  { id: 'res-301', x: 268, y: 64, width: 132 },
  { id: 'req-new', x: 24, y: 120, width: 164 },
  { id: 'res-200', x: 268, y: 152, width: 132 },
  { id: 'req-check', x: 24, y: 216, width: 164 },
  { id: 'res-304', x: 268, y: 248, width: 132 },
  { id: 'use-copy', x: 24, y: 296, width: 164 },
]

const wideGroups = [
  { id: 'browser', x: 8, y: 8, width: 196, height: 332, labelX: 12, labelY: 21 },
  { id: 'server', x: 236, y: 8, width: 196, height: 332, labelX: 240, labelY: 21 },
]

const widePaths: Record<string, string> = {
  'old-request': 'M188 48 H236',
  'moved-response': 'M268 80 H204',
  'new-request': 'M188 136 H236',
  'ok-response': 'M268 168 H204',
  'check-request': 'M188 232 H236',
  'not-modified-response': 'M268 264 H204',
}

const wideNotes: Note[] = [
  { id: 'location', x: 334, y: 110 },
  { id: 'no-body', x: 334, y: 294 },
  { id: 'check', x: 106, y: 204 },
  { id: 'retry', x: 106, y: 100 },
]

// 301: 옛 경로 요청 → 301과 Location → 새 경로로 다시 요청 → 200. 304: 사본을 확인하는 요청 → 본문 없는 304 → 저장해 둔 사본을 씀.
export const redirectCodesScenarios: DiagramScenario[] = [
  { id: 'moved', nodes: ['req-old', 'res-301', 'req-new', 'res-200'], paths: ['old-request', 'moved-response', 'new-request', 'ok-response'] },
  { id: 'not-modified', nodes: ['req-check', 'res-304', 'use-copy'], paths: ['check-request', 'not-modified-response'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function RedirectCodesDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-redirect-codes-arrow`
  const opacityOf = (id: string) => (active && !active.nodes.includes(id) ? 0.25 : 1)
  const wide = useWideDiagram()
  const layoutNodes = wide ? wideNodes : nodes
  const layoutGroups = wide ? wideGroups : groups
  const layoutPaths = wide ? widePaths : paths
  const layoutNotes = wide ? wideNotes : notes
  const ownedNotes = layoutNotes.filter((note) => note.id in noteOwner)
  const shownScenarioNotes = layoutNotes.filter((note) => active && scenarioNotes[active.id].includes(note.id))

  return (
    <DiagramFrame
      label={text.label}
      question={text.question}
      idleCaption={text.idleCaption}
      legend={text.legend}
      scenarios={redirectCodesScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 348' : '0 0 280 348'}>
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

          {ownedNotes.map((note) => (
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

          {shownScenarioNotes.map((note) => (
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} textAnchor="middle" className="fill-muted" fontSize="9">
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
