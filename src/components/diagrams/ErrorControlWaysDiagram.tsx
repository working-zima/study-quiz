import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['tcp-retransmission'].diagrams['error-control-ways']

// 세로형은 왼쪽에 보내는 쪽 호스트 A, 오른쪽에 받는 쪽 호스트 B의 박스를 세운다. A 박스 안의 노드는 A가 보내는 것, B 박스 안의 노드는 B가 하는 일이다.
// 위쪽 두 줄은 받는 쪽이 여분 비트로 고치는 갈래(FEC), 아래쪽 두 줄은 받는 쪽이 버리고 보내는 쪽이 다시 보내는 갈래(재전송)다. 노드는 모두 회색이다.
const nodes = [
  { id: 'fec-data', x: 8, y: 32, width: 118 },
  { id: 'fec-fix', x: 142, y: 32, width: 130 },
  { id: 'fec-deliver', x: 142, y: 76, width: 130 },
  { id: 're-seg', x: 8, y: 136, width: 118 },
  { id: 're-drop', x: 142, y: 136, width: 130 },
  { id: 're-again', x: 8, y: 204, width: 118 },
  { id: 're-deliver', x: 142, y: 204, width: 130 },
]

const groups = [
  { id: 'sender', x: 4, y: 8, width: 126, height: 240, labelX: 8, labelY: 20 },
  { id: 'receiver', x: 138, y: 8, width: 138, height: 240, labelX: 142, labelY: 20 },
]

// A에서 B로 가는 화살표는 두 박스 사이를 건너고, 고친 데이터를 넘기는 화살표는 B 박스 안에서 아래로 간다.
const paths: Record<string, string> = {
  'fec-send': 'M126 48 H142',
  'fec-pass': 'M207 64 V76',
  're-send': 'M126 152 H142',
  're-again': 'M126 220 H142',
}

// 곁말은 자기 시나리오에서만 보이고, B 박스 안에서 버린 세그먼트와 다시 받은 세그먼트 사이 빈자리에 놓인다.
const notes = [
  { id: 'no-ack', x: 207, y: 190, scenarios: ['retransmit'] },
]

// 가로형도 같은 꼴로 두 박스를 넓힌다.
const wideNodes = [
  { id: 'fec-data', x: 24, y: 32, width: 164 },
  { id: 'fec-fix', x: 252, y: 32, width: 164 },
  { id: 'fec-deliver', x: 252, y: 76, width: 164 },
  { id: 're-seg', x: 24, y: 136, width: 164 },
  { id: 're-drop', x: 252, y: 136, width: 164 },
  { id: 're-again', x: 24, y: 204, width: 164 },
  { id: 're-deliver', x: 252, y: 204, width: 164 },
]

const wideGroups = [
  { id: 'sender', x: 8, y: 8, width: 196, height: 240, labelX: 12, labelY: 20 },
  { id: 'receiver', x: 236, y: 8, width: 196, height: 240, labelX: 240, labelY: 20 },
]

const widePaths: Record<string, string> = {
  'fec-send': 'M188 48 H252',
  'fec-pass': 'M334 64 V76',
  're-send': 'M188 152 H252',
  're-again': 'M188 220 H252',
}

// 곁말의 자리만 배치마다 다르다. 보이는 시나리오는 세로형에서 id로 가져온다.
const wideNotes = [
  { id: 'no-ack', x: 334, y: 190 },
]

// 받는 쪽이 고친다: A가 여분 비트를 덧붙여 한 번 보내고, B가 고쳐 응용 프로그램에 넘긴다.
// 다시 받는다: A가 보낸 세그먼트를 B가 체크섬 검사에서 버리고(확인 응답이 가지 않음), A가 다시 보낸 세그먼트를 B가 받아 넘긴다.
export const errorControlWaysScenarios: DiagramScenario[] = [
  { id: 'fec', nodes: ['fec-data', 'fec-fix', 'fec-deliver'], paths: ['fec-send', 'fec-pass'] },
  { id: 'retransmit', nodes: ['re-seg', 're-drop', 're-again', 're-deliver'], paths: ['re-send', 're-again'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function ErrorControlWaysDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-error-control-ways-arrow`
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
      scenarios={errorControlWaysScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 256' : '0 0 280 256'}>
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
