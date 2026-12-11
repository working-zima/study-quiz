import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['tcp-retransmission'].diagrams['fast-retransmit']

// 세로형은 왼쪽에 보내는 쪽 호스트 A의 박스를, 오른쪽에 받는 쪽 호스트 B의 박스를 세운다. 두 박스 사이에는 사라진 21001 세그먼트부터
// 뒤의 세 세그먼트와 B가 보내는 중복 ACK를 일어나는 차례대로 한 줄에 하나씩 위에서 아래로 놓는다. 그 아래에 셋째 중복 ACK에서 곧바로
// 다시 보내는 경우의 두 노드를, 맨 아래에 타이머가 끝난 뒤 다시 보내는 경우의 노드를 따로 둔다. 타이머 끝남은 A 박스 안에 놓인다.
// 다시 보낸 21001 세그먼트와 그 확인 응답은 경우마다 다른 노드다. 노드는 모두 회색이다.
const nodes = [
  { id: 'seg-21001', x: 100, y: 32, width: 104 },
  { id: 'seg-22001', x: 100, y: 76, width: 104 },
  { id: 'dup-1', x: 100, y: 120, width: 104 },
  { id: 'seg-23001', x: 100, y: 164, width: 104 },
  { id: 'dup-2', x: 100, y: 208, width: 104 },
  { id: 'seg-24001', x: 100, y: 252, width: 104 },
  { id: 'dup-3', x: 100, y: 296, width: 104 },
  { id: 'fast-resend', x: 100, y: 340, width: 104 },
  { id: 'ack-25001', x: 100, y: 384, width: 104 },
  { id: 'timer-expired', x: 8, y: 428, width: 76 },
  { id: 'timer-resend', x: 100, y: 472, width: 104 },
  { id: 'ack-25001-late', x: 100, y: 516, width: 104 },
]

const groups = [
  { id: 'sender', x: 4, y: 8, width: 84, height: 548, labelX: 8, labelY: 20 },
  { id: 'receiver', x: 216, y: 8, width: 60, height: 548, labelX: 220, labelY: 20 },
]

// 처음 보낸 21001 세그먼트는 받는 쪽에 닿는 경로가 없다 — 오는 길에 사라졌다.
const paths: Record<string, string> = {
  'seg21001-out': 'M88 48 H100',
  'seg22001-out': 'M88 92 H100',
  'seg22001-in': 'M204 92 H216',
  'dup1-out': 'M216 136 H204',
  'dup1-in': 'M100 136 H88',
  'seg23001-out': 'M88 180 H100',
  'seg23001-in': 'M204 180 H216',
  'dup2-out': 'M216 224 H204',
  'dup2-in': 'M100 224 H88',
  'seg24001-out': 'M88 268 H100',
  'seg24001-in': 'M204 268 H216',
  'dup3-out': 'M216 312 H204',
  'dup3-in': 'M100 312 H88',
  'fast-out': 'M88 356 H100',
  'fast-in': 'M204 356 H216',
  'ack25001-out': 'M216 400 H204',
  'ack25001-in': 'M100 400 H88',
  'timer-out': 'M88 488 H100',
  'timer-in': 'M204 488 H216',
  'late-ack-out': 'M216 532 H204',
  'late-ack-in': 'M100 532 H88',
}

// 곁말은 자기 시나리오에서만 보인다. B 박스 안의 곁말은 그 세그먼트가 B에서 어떻게 되었는지를 그 세그먼트와 같은 줄에 적는다.
// A 박스 안의 첫째·둘째·셋째는 그 중복 ACK와 같은 줄에, 「기다림」은 셋째 중복 ACK와 타이머 끝남 사이의 빈자리에 놓인다.
const notes = [
  { id: 'lost', x: 246, y: 52, scenarios: ['fast', 'timer'] },
  { id: 'hold-22001', x: 246, y: 96, scenarios: ['fast', 'timer'] },
  { id: 'hold-23001', x: 246, y: 184, scenarios: ['fast', 'timer'] },
  { id: 'hold-24001', x: 246, y: 272, scenarios: ['fast', 'timer'] },
  { id: 'first', x: 46, y: 140, scenarios: ['fast'] },
  { id: 'second', x: 46, y: 228, scenarios: ['fast'] },
  { id: 'third', x: 46, y: 316, scenarios: ['fast'] },
  { id: 'fill-fast', x: 246, y: 360, scenarios: ['fast'] },
  { id: 'wait', x: 46, y: 404, scenarios: ['timer'] },
  { id: 'fill-timer', x: 246, y: 492, scenarios: ['timer'] },
]

// 가로형도 같은 꼴로 두 박스와 그 사이를 넓힌다.
const wideNodes = [
  { id: 'seg-21001', x: 208, y: 32, width: 112 },
  { id: 'seg-22001', x: 208, y: 76, width: 112 },
  { id: 'dup-1', x: 208, y: 120, width: 112 },
  { id: 'seg-23001', x: 208, y: 164, width: 112 },
  { id: 'dup-2', x: 208, y: 208, width: 112 },
  { id: 'seg-24001', x: 208, y: 252, width: 112 },
  { id: 'dup-3', x: 208, y: 296, width: 112 },
  { id: 'fast-resend', x: 208, y: 340, width: 112 },
  { id: 'ack-25001', x: 208, y: 384, width: 112 },
  { id: 'timer-expired', x: 24, y: 428, width: 136 },
  { id: 'timer-resend', x: 208, y: 472, width: 112 },
  { id: 'ack-25001-late', x: 208, y: 516, width: 112 },
]

const wideGroups = [
  { id: 'sender', x: 8, y: 8, width: 168, height: 548, labelX: 12, labelY: 20 },
  { id: 'receiver', x: 352, y: 8, width: 80, height: 548, labelX: 356, labelY: 20 },
]

const widePaths: Record<string, string> = {
  'seg21001-out': 'M176 48 H208',
  'seg22001-out': 'M176 92 H208',
  'seg22001-in': 'M320 92 H352',
  'dup1-out': 'M352 136 H320',
  'dup1-in': 'M208 136 H176',
  'seg23001-out': 'M176 180 H208',
  'seg23001-in': 'M320 180 H352',
  'dup2-out': 'M352 224 H320',
  'dup2-in': 'M208 224 H176',
  'seg24001-out': 'M176 268 H208',
  'seg24001-in': 'M320 268 H352',
  'dup3-out': 'M352 312 H320',
  'dup3-in': 'M208 312 H176',
  'fast-out': 'M176 356 H208',
  'fast-in': 'M320 356 H352',
  'ack25001-out': 'M352 400 H320',
  'ack25001-in': 'M208 400 H176',
  'timer-out': 'M176 488 H208',
  'timer-in': 'M320 488 H352',
  'late-ack-out': 'M352 532 H320',
  'late-ack-in': 'M208 532 H176',
}

// 곁말의 자리만 배치마다 다르다. 보이는 시나리오는 세로형에서 id로 가져온다.
const wideNotes = [
  { id: 'lost', x: 392, y: 52 },
  { id: 'hold-22001', x: 392, y: 96 },
  { id: 'hold-23001', x: 392, y: 184 },
  { id: 'hold-24001', x: 392, y: 272 },
  { id: 'first', x: 92, y: 140 },
  { id: 'second', x: 92, y: 228 },
  { id: 'third', x: 92, y: 316 },
  { id: 'fill-fast', x: 392, y: 360 },
  { id: 'wait', x: 92, y: 404 },
  { id: 'fill-timer', x: 392, y: 492 },
]

// 두 시나리오가 함께 쓰는 앞부분 — 21001 세그먼트가 사라지고, B가 뒤의 세 세그먼트를 받을 때마다 중복 ACK 21001을 보낸다.
const commonNodes = ['seg-21001', 'seg-22001', 'dup-1', 'seg-23001', 'dup-2', 'seg-24001', 'dup-3']
const commonPaths = ['seg21001-out', 'seg22001-out', 'seg22001-in', 'dup1-out', 'dup1-in', 'seg23001-out', 'seg23001-in', 'dup2-out', 'dup2-in', 'seg24001-out', 'seg24001-in', 'dup3-out', 'dup3-in']

// 중복 ACK 셋에서: 셋째 중복 ACK를 받자마자 A가 21001 세그먼트를 다시 보내고, B가 빈자리를 채워 ACK 25001을 보낸다.
// 타이머를 기다리면: A는 중복 ACK로는 다시 보내지 않고 기다리다가, 재전송 타이머가 끝난 뒤에야 21001 세그먼트를 다시 보낸다.
export const fastRetransmitScenarios: DiagramScenario[] = [
  {
    id: 'fast',
    nodes: [...commonNodes, 'fast-resend', 'ack-25001'],
    paths: [...commonPaths, 'fast-out', 'fast-in', 'ack25001-out', 'ack25001-in'],
  },
  {
    id: 'timer',
    nodes: [...commonNodes, 'timer-expired', 'timer-resend', 'ack-25001-late'],
    paths: [...commonPaths, 'timer-out', 'timer-in', 'late-ack-out', 'late-ack-in'],
  },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function FastRetransmitDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-fast-retransmit-arrow`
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
      scenarios={fastRetransmitScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 564' : '0 0 280 564'}>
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
