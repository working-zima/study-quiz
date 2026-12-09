import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['tcp-flow-congestion'].diagrams['xon-xoff']

// 세로형은 왼쪽에 보내는 쪽 컴퓨터의 기둥을, 오른쪽에 받는 쪽 터미널의 기둥을 세운다. 두 기둥 사이에는 컴퓨터가 보내는 글자,
// 터미널이 보내는 멈춤 문자(XOFF)와 시작 문자(XON), 컴퓨터가 이어 보낸 글자를 일어나는 차례대로 한 줄에 하나씩 위에서 아래로 놓는다.
// 노드 사이의 빈 줄에는 누가 어떤 상태인지 적는 곁말을 둔다. 노드는 모두 회색이다.
const nodes = [
  { id: 'data-1', x: 74, y: 32, width: 132 },
  { id: 'xoff', x: 74, y: 96, width: 132 },
  { id: 'xon', x: 74, y: 184, width: 132 },
  { id: 'data-2', x: 74, y: 236, width: 132 },
]

const groups = [
  { id: 'sender', x: 8, y: 8, width: 52, height: 276, labelX: 12, labelY: 20 },
  { id: 'receiver', x: 220, y: 8, width: 52, height: 276, labelX: 224, labelY: 20 },
]

// 노드마다 보내는 쪽 기둥에서 나가는 경로와 받는 쪽 기둥에 닿는 경로가 하나씩 있다. XOFF와 XON은 터미널에서 컴퓨터로 간다.
const paths: Record<string, string> = {
  'data1-out': 'M60 48 H74',
  'data1-in': 'M206 48 H220',
  'xoff-out': 'M220 112 H206',
  'xoff-in': 'M74 112 H60',
  'xon-out': 'M220 200 H206',
  'xon-in': 'M74 200 H60',
  'data2-out': 'M60 252 H74',
  'data2-in': 'M206 252 H220',
}

// 곁말은 자기 시나리오에서만 보인다. 터미널이 더 받을 수 없게 된 것은 XOFF 위에, 컴퓨터가 멈춘 것은 XOFF 아래에,
// 터미널이 다시 받을 수 있게 된 것은 XON 위에 적는다.
const notes = [
  { id: 'full', x: 140, y: 84, scenarios: ['stop'] },
  { id: 'stopped', x: 140, y: 148, scenarios: ['stop'] },
  { id: 'ready', x: 140, y: 172, scenarios: ['resume'] },
]

// 가로형도 같은 꼴로 두 기둥 사이를 넓힌다.
const wideNodes = [
  { id: 'data-1', x: 152, y: 32, width: 136 },
  { id: 'xoff', x: 152, y: 96, width: 136 },
  { id: 'xon', x: 152, y: 184, width: 136 },
  { id: 'data-2', x: 152, y: 236, width: 136 },
]

const wideGroups = [
  { id: 'sender', x: 8, y: 8, width: 88, height: 276, labelX: 16, labelY: 20 },
  { id: 'receiver', x: 344, y: 8, width: 88, height: 276, labelX: 352, labelY: 20 },
]

const widePaths: Record<string, string> = {
  'data1-out': 'M96 48 H152',
  'data1-in': 'M288 48 H344',
  'xoff-out': 'M344 112 H288',
  'xoff-in': 'M152 112 H96',
  'xon-out': 'M344 200 H288',
  'xon-in': 'M152 200 H96',
  'data2-out': 'M96 252 H152',
  'data2-in': 'M288 252 H344',
}

// 곁말의 자리만 배치마다 다르다. 보이는 시나리오는 세로형에서 id로 가져온다.
const wideNotes = [
  { id: 'full', x: 220, y: 84 },
  { id: 'stopped', x: 220, y: 148 },
  { id: 'ready', x: 220, y: 172 },
]

// 멈추게 하기: 컴퓨터가 글자를 보내다가, 터미널이 멈춤 문자 XOFF를 보내 컴퓨터의 출력을 멈춘다.
// 다시 잇기: 터미널이 시작 문자 XON을 보내고, 컴퓨터가 멈췄던 출력을 이어 보낸다.
export const xonXoffScenarios: DiagramScenario[] = [
  { id: 'stop', nodes: ['data-1', 'xoff'], paths: ['data1-out', 'data1-in', 'xoff-out', 'xoff-in'] },
  { id: 'resume', nodes: ['xon', 'data-2'], paths: ['xon-out', 'xon-in', 'data2-out', 'data2-in'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function XonXoffDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-xon-xoff-arrow`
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
      scenarios={xonXoffScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 292' : '0 0 280 292'}>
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
