import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['tcp-flow-congestion'].diagrams['sliding-window']

// 세그먼트 1~9의 칸을 빈틈없이 이은 줄을 두 번 그린다. 위 줄은 처음 모습, 아래 줄은 1·2의 확인 응답이 온 뒤의 모습이고,
// 두 줄 사이에 그 확인 응답을 둔다. 윈도우는 칸 줄을 감싸는 박스이고, 처음 윈도우(1~3)와 옮겨 간 윈도우(3~5)는 서로 다른 줄에
// 다른 박스로 그려 겹치지 않는다. 박스의 왼쪽·오른쪽 변은 칸의 경계와 맞추고, 위아래로 칸보다 조금 넓혀 라벨을 위에 둔다.
// 노드는 모두 회색이다.
const nodes = [
  { id: 'first-1', x: 14, y: 28, width: 28 },
  { id: 'first-2', x: 42, y: 28, width: 28 },
  { id: 'first-3', x: 70, y: 28, width: 28 },
  { id: 'first-4', x: 98, y: 28, width: 28 },
  { id: 'first-5', x: 126, y: 28, width: 28 },
  { id: 'first-6', x: 154, y: 28, width: 28 },
  { id: 'first-7', x: 182, y: 28, width: 28 },
  { id: 'first-8', x: 210, y: 28, width: 28 },
  { id: 'first-9', x: 238, y: 28, width: 28 },
  { id: 'ack-1-2', x: 88, y: 88, width: 104 },
  { id: 'after-1', x: 14, y: 154, width: 28 },
  { id: 'after-2', x: 42, y: 154, width: 28 },
  { id: 'after-3', x: 70, y: 154, width: 28 },
  { id: 'after-4', x: 98, y: 154, width: 28 },
  { id: 'after-5', x: 126, y: 154, width: 28 },
  { id: 'after-6', x: 154, y: 154, width: 28 },
  { id: 'after-7', x: 182, y: 154, width: 28 },
  { id: 'after-8', x: 210, y: 154, width: 28 },
  { id: 'after-9', x: 238, y: 154, width: 28 },
]

const groups = [
  { id: 'first-window', x: 14, y: 10, width: 84, height: 54, labelX: 18, labelY: 21 },
  { id: 'after-window', x: 70, y: 136, width: 84, height: 54, labelX: 74, labelY: 147 },
]

// 확인 응답에서 옮겨 간 윈도우로 가는 화살표는 「확인 뒤」에서만 보인다.
const paths: Record<string, string> = {
  'slide': 'M150 120 V136',
}

type Note = { id: string, x: number, y: number }

// 곁말은 자기 시나리오에서만 보이고, 자기 줄 바로 아래에서 같은 차례의 칸들 가운데에 놓인다.
const noteScenarios: Record<string, string> = {
  'first-sent': 'start',
  'first-outside': 'start',
  'after-acked': 'slide',
  'after-new': 'slide',
  'after-outside': 'slide',
}

const notes: Note[] = [
  { id: 'first-sent', x: 56, y: 80 },
  { id: 'first-outside', x: 182, y: 80 },
  { id: 'after-acked', x: 42, y: 206 },
  { id: 'after-new', x: 126, y: 206 },
  { id: 'after-outside', x: 210, y: 206 },
]

// 가로형도 같은 꼴로 칸만 넓힌다.
const wideNodes = [
  { id: 'first-1', x: 22, y: 28, width: 44 },
  { id: 'first-2', x: 66, y: 28, width: 44 },
  { id: 'first-3', x: 110, y: 28, width: 44 },
  { id: 'first-4', x: 154, y: 28, width: 44 },
  { id: 'first-5', x: 198, y: 28, width: 44 },
  { id: 'first-6', x: 242, y: 28, width: 44 },
  { id: 'first-7', x: 286, y: 28, width: 44 },
  { id: 'first-8', x: 330, y: 28, width: 44 },
  { id: 'first-9', x: 374, y: 28, width: 44 },
  { id: 'ack-1-2', x: 148, y: 88, width: 104 },
  { id: 'after-1', x: 22, y: 154, width: 44 },
  { id: 'after-2', x: 66, y: 154, width: 44 },
  { id: 'after-3', x: 110, y: 154, width: 44 },
  { id: 'after-4', x: 154, y: 154, width: 44 },
  { id: 'after-5', x: 198, y: 154, width: 44 },
  { id: 'after-6', x: 242, y: 154, width: 44 },
  { id: 'after-7', x: 286, y: 154, width: 44 },
  { id: 'after-8', x: 330, y: 154, width: 44 },
  { id: 'after-9', x: 374, y: 154, width: 44 },
]

const wideGroups = [
  { id: 'first-window', x: 22, y: 10, width: 132, height: 54, labelX: 26, labelY: 21 },
  { id: 'after-window', x: 110, y: 136, width: 132, height: 54, labelX: 114, labelY: 147 },
]

const widePaths: Record<string, string> = {
  'slide': 'M236 120 V136',
}

const wideNotes: Note[] = [
  { id: 'first-sent', x: 88, y: 80 },
  { id: 'first-outside', x: 286, y: 80 },
  { id: 'after-acked', x: 66, y: 206 },
  { id: 'after-new', x: 198, y: 206 },
  { id: 'after-outside', x: 330, y: 206 },
]

const firstRow = ['first-1', 'first-2', 'first-3', 'first-4', 'first-5', 'first-6', 'first-7', 'first-8', 'first-9']
const afterRow = ['after-1', 'after-2', 'after-3', 'after-4', 'after-5', 'after-6', 'after-7', 'after-8', 'after-9']

// 처음 윈도우: 위 줄 — 윈도우 안의 1·2·3을 이어 보내고 4부터는 윈도우 밖이다.
// 확인 뒤: 1·2의 확인 응답과 아래 줄 — 윈도우가 3·4·5로 옮겨 가 4·5를 새로 보내고, 6부터는 여전히 윈도우 밖이다.
export const slidingWindowScenarios: DiagramScenario[] = [
  { id: 'start', nodes: firstRow, paths: [] },
  { id: 'slide', nodes: ['ack-1-2', ...afterRow], paths: ['slide'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function SlidingWindowDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-sliding-window-arrow`
  const opacityOf = (id: string) => (active && !active.nodes.includes(id) ? 0.25 : 1)
  const wide = useWideDiagram()
  const layoutNodes = wide ? wideNodes : nodes
  const layoutGroups = wide ? wideGroups : groups
  const layoutPaths = wide ? widePaths : paths
  const layoutNotes = wide ? wideNotes : notes
  const shownNotes = active ? layoutNotes.filter((note) => noteScenarios[note.id] === active.id) : []

  return (
    <DiagramFrame
      label={text.label}
      question={text.question}
      idleCaption={text.idleCaption}
      legend={text.legend}
      scenarios={slidingWindowScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 216' : '0 0 280 216'}>
          <defs>
            <marker id={arrowId} markerUnits="userSpaceOnUse" markerWidth="6" markerHeight="6" refX="6" refY="3" orient="auto" viewBox="0 0 6 6">
              <path className="fill-title" d="M0 0 L6 3 L0 6 Z" />
            </marker>
          </defs>

          {layoutNodes.map((node) => (
            <g key={node.id} data-node={node.id} opacity={opacityOf(node.id)}>
              <rect className="fill-panel stroke-disabled" x={node.x} y={node.y} width={node.width} height="32" rx="4" strokeWidth="1.5" />
              <text className="fill-title" x={node.x + node.width / 2} y={node.y + 16} dominantBaseline="central" textAnchor="middle" fontSize="10">
                {text.nodes[node.id]}
              </text>
            </g>
          ))}

          <g className="fill-none stroke-title" strokeWidth="1">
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
