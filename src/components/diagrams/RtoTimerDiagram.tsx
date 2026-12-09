import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['tcp-retransmission'].diagrams['rto-timer']

// 세로형은 왼쪽 세로줄(x 76)을 따라 위에서 아래로 잇는다 — 잰 RTT, 그 RTT로 정한 두 값(SRTT·RTTVAR)을 담은 박스, RTO 셈, RTO,
// 이어서 타이머가 끝난 뒤의 차례(타이머 끝남 → 다시 보냄 → 두 배로 늘린 RTO). 곁말은 자기 노드 오른쪽의 빈자리에 둔다. 노드는 모두 회색이다.
const nodes = [
  { id: 'rtt', x: 24, y: 8, width: 120 },
  { id: 'srtt', x: 40, y: 76, width: 104 },
  { id: 'rttvar', x: 40, y: 116, width: 104 },
  { id: 'formula', x: 24, y: 176, width: 200 },
  { id: 'result', x: 24, y: 232, width: 104 },
  { id: 'timer-expired', x: 24, y: 288, width: 104 },
  { id: 'resend', x: 24, y: 340, width: 104 },
  { id: 'rto-double', x: 24, y: 392, width: 104 },
]

const groups = [
  { id: 'values', x: 24, y: 56, width: 232, height: 104, labelX: 160, labelY: 69 },
]

// 두 값 박스로 들고 나는 화살표는 박스의 변에 닿는다.
const paths: Record<string, string> = {
  'rtt-values': 'M76 40 V56',
  'values-formula': 'M76 160 V176',
  'formula-result': 'M76 208 V232',
  'result-expired': 'M76 264 V288',
  'expired-resend': 'M76 320 V340',
  'resend-double': 'M76 372 V392',
}

const linkIds = ['rtt-values', 'values-formula', 'formula-result', 'result-expired', 'expired-resend', 'resend-double']

type Note = { id: string, x: number, y: number, anchor: 'start' | 'end' }

// 곁말은 자기 시나리오를 골랐을 때만 보인다.
const noteScenarios: Record<string, string> = {
  'srtt-note': 'compute',
  'rttvar-note': 'compute',
  'floor-note': 'compute',
  'double-note': 'backoff',
}

const notes: Note[] = [
  { id: 'srtt-note', x: 156, y: 96, anchor: 'start' },
  { id: 'rttvar-note', x: 156, y: 136, anchor: 'start' },
  { id: 'floor-note', x: 140, y: 252, anchor: 'start' },
  { id: 'double-note', x: 140, y: 412, anchor: 'start' },
]

// 가로형은 두 값 박스 안의 SRTT와 RTTVAR를 나란히 두고, 타이머가 끝난 뒤의 차례를 RTO 오른쪽으로 한 줄에 잇는다.
// 두 곁말(1초 하한, 두 배의 셈)은 그 줄 아래의 빈자리에 둔다.
const wideNodes = [
  { id: 'rtt', x: 24, y: 8, width: 120 },
  { id: 'srtt', x: 40, y: 72, width: 104 },
  { id: 'rttvar', x: 240, y: 72, width: 104 },
  { id: 'formula', x: 24, y: 128, width: 200 },
  { id: 'result', x: 24, y: 176, width: 104 },
  { id: 'timer-expired', x: 152, y: 176, width: 88 },
  { id: 'resend', x: 264, y: 176, width: 72 },
  { id: 'rto-double', x: 360, y: 176, width: 72 },
]

const wideGroups = [
  { id: 'values', x: 24, y: 56, width: 408, height: 56, labelX: 336, labelY: 67 },
]

const widePaths: Record<string, string> = {
  'rtt-values': 'M76 40 V56',
  'values-formula': 'M76 112 V128',
  'formula-result': 'M76 160 V176',
  'result-expired': 'M128 192 H152',
  'expired-resend': 'M240 192 H264',
  'resend-double': 'M336 192 H360',
}

const wideNotes: Note[] = [
  { id: 'srtt-note', x: 156, y: 92, anchor: 'start' },
  { id: 'rttvar-note', x: 356, y: 92, anchor: 'start' },
  { id: 'floor-note', x: 24, y: 224, anchor: 'start' },
  { id: 'double-note', x: 432, y: 224, anchor: 'end' },
]

// RTO 셈하기: 잰 RTT에서 SRTT·RTTVAR를 거쳐 RTO 1200 ms까지가 선명하다.
// 끝날 때마다 두 배: RTO 1200 ms에서 타이머 끝남·다시 보냄을 거쳐 두 배로 늘린 RTO까지가 선명하다.
export const rtoTimerScenarios: DiagramScenario[] = [
  { id: 'compute', nodes: ['rtt', 'srtt', 'rttvar', 'formula', 'result'], paths: [] },
  { id: 'backoff', nodes: ['result', 'timer-expired', 'resend', 'rto-double'], paths: [] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function RtoTimerDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-rto-timer-arrow`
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
      scenarios={rtoTimerScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 232' : '0 0 280 432'}>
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

          {linkIds.map((id) => (
            <path
              key={id}
              data-link={id}
              d={layoutPaths[id]}
              className="fill-none stroke-muted"
              strokeWidth="1.5"
              markerEnd={`url(#${arrowId})`}
            />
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

          {active && layoutNotes.filter((note) => noteScenarios[note.id] === active.id).map((note) => (
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} textAnchor={note.anchor} className="fill-muted" fontSize="9">
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
