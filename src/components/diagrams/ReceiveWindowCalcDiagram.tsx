import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['tcp-flow-congestion'].diagrams['receive-window-calc']

// 세로형은 왼쪽 위에 호스트 B의 수신 버퍼 박스를 두고, 그 안에 세 칸(응용 프로그램이 읽어 가 비운 자리, 아직 남은 데이터,
// 처음부터 빈자리)을 빈틈없이 위에서 아래로 잇는다. 읽어 가 비운 칸 오른쪽(박스 밖)에 응용 프로그램을 두고,
// 박스 아래에 셈(버퍼 크기 − 남은 데이터) → 수신 윈도우 → 윈도우 칸에 적어 알림을 차례로 놓는다. 노드는 모두 회색이다.
const nodes = [
  { id: 'freed', x: 20, y: 28, width: 120 },
  { id: 'remain', x: 20, y: 60, width: 120 },
  { id: 'empty', x: 20, y: 92, width: 120 },
  { id: 'app', x: 176, y: 28, width: 92 },
  { id: 'formula', x: 20, y: 156, width: 120 },
  { id: 'result', x: 20, y: 208, width: 120 },
  { id: 'notify', x: 20, y: 260, width: 140 },
]

const groups = [
  { id: 'buffer', x: 8, y: 8, width: 148, height: 128, labelX: 16, labelY: 20 },
]

// 셈은 수신 버퍼 박스의 아래 변에서 시작한다 — 박스 전체(버퍼 크기)에서 남은 데이터를 빼는 것이라서다.
const paths: Record<string, string> = {
  'read': 'M140 44 H176',
  'to-formula': 'M80 136 V156',
  'to-result': 'M80 188 V208',
  'to-notify': 'M80 240 V260',
}

type Note = { id: string, x: number, y: number }

// 곁말은 자기 시나리오에서만 보인다. 셈의 뜻과, 결과가 비운 자리와 빈자리의 합과 같다는 것을 자기 노드 오른쪽에 적는다.
const noteScenarios: Record<string, string[]> = {
  'formula-note': ['window'],
  'sum-note': ['window'],
}

const notes: Note[] = [
  { id: 'formula-note', x: 160, y: 176 },
  { id: 'sum-note', x: 160, y: 228 },
]

// 가로형은 수신 버퍼 박스와 응용 프로그램을 그대로 두고, 셈의 차례를 박스 오른쪽으로 옮겨 높이를 줄인다.
// 셈과 수신 윈도우는 한 줄에 나란히, 알림은 수신 윈도우 아래에 둔다.
const wideNodes = [
  { id: 'freed', x: 20, y: 28, width: 120 },
  { id: 'remain', x: 20, y: 60, width: 120 },
  { id: 'empty', x: 20, y: 92, width: 120 },
  { id: 'app', x: 176, y: 28, width: 92 },
  { id: 'formula', x: 176, y: 76, width: 104 },
  { id: 'result', x: 304, y: 76, width: 120 },
  { id: 'notify', x: 288, y: 132, width: 140 },
]

const wideGroups = [
  { id: 'buffer', x: 8, y: 8, width: 148, height: 128, labelX: 16, labelY: 20 },
]

const widePaths: Record<string, string> = {
  'read': 'M140 44 H176',
  'to-formula': 'M156 92 H176',
  'to-result': 'M280 92 H304',
  'to-notify': 'M364 108 V132',
}

const wideNotes: Note[] = [
  { id: 'formula-note', x: 176, y: 126 },
  { id: 'sum-note', x: 304, y: 68 },
]

// 버퍼 안: 응용 프로그램이 4000바이트를 읽어 가 비운 자리, 남은 데이터 6000바이트, 처음부터 빈 6000바이트가 선명하다.
// 알릴 값: 남은 데이터와, 버퍼 크기에서 그것을 빼는 셈·수신 윈도우·알림이 선명하다.
export const receiveWindowCalcScenarios: DiagramScenario[] = [
  { id: 'buffer', nodes: ['freed', 'remain', 'empty', 'app'], paths: ['read'] },
  { id: 'window', nodes: ['remain', 'formula', 'result', 'notify'], paths: ['to-formula', 'to-result', 'to-notify'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function ReceiveWindowCalcDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-receive-window-calc-arrow`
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
      scenarios={receiveWindowCalcScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 172' : '0 0 280 300'}>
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
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} textAnchor="start" className="fill-muted" fontSize="9">
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
