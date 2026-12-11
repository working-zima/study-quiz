import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-basics'].diagrams['http3-quic']

// 위 박스는 HTTP/2의 연결 하나, 아래 박스는 HTTP/3의 연결 하나다. 박스마다 왼쪽에 그 연결의 층을 위 층부터 틈 없이 쌓고
// (HTTP/2·TCP, HTTP/3·QUIC·UDP), 오른쪽 위에 그림 a·그림 b의 스트림을, 그 아래에 그 그림의 데이터가 어떻게 되는지를 둔다.
// 그림 a의 데이터를 담은 패킷은 오는 길에 사라지므로 그림 a 스트림의 화살표는 아래 노드에 닿지 않고 끊긴다.
// HTTP/2는 두 스트림이 TCP 재전송 기다림 하나로 모이고, HTTP/3는 그림 a만 재전송을 기다리고 그림 b는 먼저 끝난다. 노드는 모두 회색이다.
const nodes = [
  { id: 'h2-l-http', x: 12, y: 28, width: 52 },
  { id: 'h2-l-tcp', x: 12, y: 60, width: 52 },
  { id: 'h2-a', x: 76, y: 28, width: 92 },
  { id: 'h2-b', x: 176, y: 28, width: 92 },
  { id: 'h2-wait', x: 76, y: 108, width: 192 },
  { id: 'h3-l-http', x: 12, y: 188, width: 52 },
  { id: 'h3-l-quic', x: 12, y: 220, width: 52 },
  { id: 'h3-l-udp', x: 12, y: 252, width: 52 },
  { id: 'h3-a', x: 76, y: 188, width: 92 },
  { id: 'h3-b', x: 176, y: 188, width: 92 },
  { id: 'h3-wait', x: 76, y: 268, width: 92 },
  { id: 'h3-done', x: 176, y: 268, width: 92 },
]

const groups = [
  { id: 'over-tcp', x: 4, y: 4, width: 272, height: 148, labelX: 10, labelY: 17 },
  { id: 'over-quic', x: 4, y: 164, width: 272, height: 148, labelX: 10, labelY: 177 },
]

// 화살표는 스트림 노드의 아래 변에서 나가 아래 노드로 간다. 사라진 패킷의 화살표는 아래 노드 위 24에서 끝난다.
const paths: Record<string, string> = {
  'h2-a-lost': 'M122 60 V84',
  'h2-b-wait': 'M222 60 V108',
  'h3-a-lost': 'M122 220 V244',
  'h3-b-done': 'M222 220 V268',
}

type NoteAnchor = 'start' | 'end'

// 박스마다의 곁말은 그 박스의 머리줄 오른쪽 끝에, 「사라짐」은 끊긴 화살표 끝의 오른쪽에 놓인다.
const notes: { id: string, x: number, y: number, anchor: NoteAnchor, scenarios: string[] }[] = [
  { id: 'h2-note', x: 268, y: 17, anchor: 'end', scenarios: ['over-tcp'] },
  { id: 'h2-lost', x: 128, y: 78, anchor: 'start', scenarios: ['over-tcp'] },
  { id: 'h3-note', x: 268, y: 177, anchor: 'end', scenarios: ['over-quic'] },
  { id: 'h3-lost', x: 128, y: 238, anchor: 'start', scenarios: ['over-quic'] },
]

// 가로형도 같은 꼴로 폭만 넓힌다. 층 칸과 두 스트림 열이 넓어진다.
const wideNodes = [
  { id: 'h2-l-http', x: 24, y: 28, width: 64 },
  { id: 'h2-l-tcp', x: 24, y: 60, width: 64 },
  { id: 'h2-a', x: 112, y: 28, width: 140 },
  { id: 'h2-b', x: 276, y: 28, width: 140 },
  { id: 'h2-wait', x: 112, y: 108, width: 304 },
  { id: 'h3-l-http', x: 24, y: 188, width: 64 },
  { id: 'h3-l-quic', x: 24, y: 220, width: 64 },
  { id: 'h3-l-udp', x: 24, y: 252, width: 64 },
  { id: 'h3-a', x: 112, y: 188, width: 140 },
  { id: 'h3-b', x: 276, y: 188, width: 140 },
  { id: 'h3-wait', x: 112, y: 268, width: 140 },
  { id: 'h3-done', x: 276, y: 268, width: 140 },
]

const wideGroups = [
  { id: 'over-tcp', x: 8, y: 4, width: 424, height: 148, labelX: 16, labelY: 17 },
  { id: 'over-quic', x: 8, y: 164, width: 424, height: 148, labelX: 16, labelY: 177 },
]

const widePaths: Record<string, string> = {
  'h2-a-lost': 'M182 60 V84',
  'h2-b-wait': 'M346 60 V108',
  'h3-a-lost': 'M182 220 V244',
  'h3-b-done': 'M346 220 V268',
}

// 곁말의 자리만 배치마다 다르다. 보이는 시나리오는 세로형에서 id로 가져온다.
const wideNotes: { id: string, x: number, y: number, anchor: NoteAnchor }[] = [
  { id: 'h2-note', x: 424, y: 17, anchor: 'end' },
  { id: 'h2-lost', x: 188, y: 78, anchor: 'start' },
  { id: 'h3-note', x: 424, y: 177, anchor: 'end' },
  { id: 'h3-lost', x: 188, y: 238, anchor: 'start' },
]

// HTTP/2: 그림 a의 패킷이 사라지고, 그림 b의 데이터도 TCP 재전송 기다림으로 간다.
// HTTP/3: 그림 a의 패킷이 사라져 그림 a만 재전송을 기다리고, 그림 b는 먼저 끝난다.
export const http3QuicScenarios: DiagramScenario[] = [
  {
    id: 'over-tcp',
    nodes: ['h2-l-http', 'h2-l-tcp', 'h2-a', 'h2-b', 'h2-wait'],
    paths: ['h2-a-lost', 'h2-b-wait'],
  },
  {
    id: 'over-quic',
    nodes: ['h3-l-http', 'h3-l-quic', 'h3-l-udp', 'h3-a', 'h3-b', 'h3-wait', 'h3-done'],
    paths: ['h3-a-lost', 'h3-b-done'],
  },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function Http3QuicDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-http3-quic-arrow`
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
      scenarios={http3QuicScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 316' : '0 0 280 316'}>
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
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} textAnchor={note.anchor} className="fill-muted" fontSize="9">
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
