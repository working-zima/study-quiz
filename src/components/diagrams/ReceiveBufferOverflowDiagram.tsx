import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['tcp-flow-congestion'].diagrams['receive-buffer-overflow']

// 세로형은 위에 보내는 쪽 호스트 A의 박스를, 아래에 받는 쪽 호스트 B의 박스를 둔다. A 박스 안에는 송신 버퍼와, 흐름 제어에서 A가 하는 일
// (받을 수 있는 만큼만 보냄)을 나란히 둔다. B 박스 안에는 수신 버퍼 박스(데이터 세 칸과 빈자리 한 칸을 빈틈없이 이은 줄)를 두고,
// 그 아래에 응용 프로그램과, 맞추지 않을 때 넘친 데이터를 버리는 것을 둔다. 노드는 모두 회색이다.
const nodes = [
  { id: 'send-buffer', x: 16, y: 32, width: 80 },
  { id: 'send-limited', x: 116, y: 32, width: 156 },
  { id: 'buf-1', x: 20, y: 168, width: 52 },
  { id: 'buf-2', x: 72, y: 168, width: 52 },
  { id: 'buf-3', x: 124, y: 168, width: 52 },
  { id: 'buf-free', x: 176, y: 168, width: 52 },
  { id: 'app', x: 20, y: 228, width: 92 },
  { id: 'dropped', x: 136, y: 228, width: 124 },
]

const groups = [
  { id: 'sender', x: 4, y: 8, width: 272, height: 64, labelX: 12, labelY: 20 },
  { id: 'receiver', x: 4, y: 128, width: 272, height: 140, labelX: 12, labelY: 140 },
  { id: 'buffer', x: 12, y: 148, width: 224, height: 56, labelX: 20, labelY: 160 },
]

// 수신 버퍼에서 응용 프로그램으로 가는 화살표(읽어 감)는 늘 보인다. 나머지는 자기 시나리오에서만 보인다.
const paths: Record<string, string> = {
  'read': 'M66 204 V228',
  'send-all': 'M80 64 V148',
  'overflow': 'M198 204 V228',
  'notify': 'M256 128 V64',
  'send-limited': 'M140 64 V148',
}

const linkIds = ['read']

type Note = { id: string, x: number, y: number, anchor: 'start' | 'middle' | 'end' }

// 「천천히 읽어 감」은 두 장면의 전제라 둘 다에서 보이고, 「빈자리를 알림」은 흐름 제어에서 B가 A에게 보내는 알림 곁에 둔다.
const noteScenarios: Record<string, string[]> = {
  'read-slow': ['overflow', 'controlled'],
  'notify-note': ['controlled'],
}

const notes: Note[] = [
  { id: 'read-slow', x: 72, y: 220, anchor: 'start' },
  { id: 'notify-note', x: 250, y: 104, anchor: 'end' },
]

// 가로형도 A 박스를 위에, B 박스를 아래에 두고 폭을 넓힌다. 넘친 데이터를 버리는 것은 수신 버퍼 오른쪽에 둔다.
const wideNodes = [
  { id: 'send-buffer', x: 24, y: 32, width: 80 },
  { id: 'send-limited', x: 120, y: 32, width: 156 },
  { id: 'buf-1', x: 24, y: 168, width: 52 },
  { id: 'buf-2', x: 76, y: 168, width: 52 },
  { id: 'buf-3', x: 128, y: 168, width: 52 },
  { id: 'buf-free', x: 180, y: 168, width: 52 },
  { id: 'app', x: 24, y: 228, width: 92 },
  { id: 'dropped', x: 280, y: 168, width: 124 },
]

const wideGroups = [
  { id: 'sender', x: 8, y: 8, width: 424, height: 64, labelX: 16, labelY: 20 },
  { id: 'receiver', x: 8, y: 128, width: 424, height: 140, labelX: 16, labelY: 140 },
  { id: 'buffer', x: 16, y: 148, width: 224, height: 56, labelX: 24, labelY: 160 },
]

const widePaths: Record<string, string> = {
  'read': 'M70 204 V228',
  'send-all': 'M88 64 V148',
  'overflow': 'M240 184 H280',
  'notify': 'M260 128 V64',
  'send-limited': 'M200 64 V148',
}

const wideNotes: Note[] = [
  { id: 'read-slow', x: 76, y: 220, anchor: 'start' },
  { id: 'notify-note', x: 268, y: 104, anchor: 'start' },
]

const bufferIds = ['buf-1', 'buf-2', 'buf-3', 'buf-free']

// 맞추지 않으면: A가 B의 응용 프로그램이 읽어 가는 것보다 빨리 보내고, 빈자리가 다 찬 뒤에 온 데이터는 버려진다.
// 흐름 제어: B가 빈자리를 알리고(B에서 A로 가는 화살표), A는 받을 수 있는 만큼만 보낸다.
export const receiveBufferOverflowScenarios: DiagramScenario[] = [
  { id: 'overflow', nodes: ['send-buffer', ...bufferIds, 'app', 'dropped'], paths: ['send-all', 'overflow'] },
  { id: 'controlled', nodes: ['send-buffer', 'send-limited', ...bufferIds, 'app'], paths: ['notify', 'send-limited'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function ReceiveBufferOverflowDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-receive-buffer-overflow-arrow`
  const opacityOf = (id: string) => (active && !active.nodes.includes(id) ? 0.25 : 1)
  const wide = useWideDiagram()
  const layoutNodes = wide ? wideNodes : nodes
  const layoutGroups = wide ? wideGroups : groups
  const layoutPaths = wide ? widePaths : paths
  const layoutNotes = wide ? wideNotes : notes
  const shownNotes = active ? layoutNotes.filter((note) => noteScenarios[note.id].includes(active.id)) : []

  return (
    <DiagramFrame
      label={text.label}
      question={text.question}
      idleCaption={text.idleCaption}
      legend={text.legend}
      scenarios={receiveBufferOverflowScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 276' : '0 0 280 276'}>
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
              strokeLinejoin="round"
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

          {shownNotes.map((note) => (
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} textAnchor={note.anchor} className="fill-muted" fontSize="9">
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
