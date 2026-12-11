import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['uri-web-server'].diagrams['url-fragment']

// 왼쪽에 브라우저, 오른쪽에 서버 기둥(그룹 박스)을 세우고 일이 일어나는 차례대로 위에서 아래로 상자를 놓는다.
// 브라우저가 하는 일(주소 창의 URL, # 뒤를 떼어 둠, 문서 안의 자리로 옮김)은 브라우저 기둥 안에, 서버가 받은 요청과 돌려준 응답은 서버 기둥 안에 둔다.
// 280 폭에는 두 기둥 사이에 상자를 둘 자리가 없어서, 요청과 응답은 서버 기둥 안에 두고 기둥 사이를 짧은 화살표로 잇는다. 노드는 모두 회색이다.
const nodes = [
  { id: 'url', x: 9, y: 32, width: 134 },
  { id: 'strip', x: 9, y: 80, width: 134 },
  { id: 'request', x: 158, y: 80, width: 112 },
  { id: 'response', x: 158, y: 136, width: 112 },
  { id: 'move', x: 9, y: 136, width: 134 },
]

const groups = [
  { id: 'browser', x: 4, y: 8, width: 144, height: 176, labelX: 8, labelY: 21 },
  { id: 'server', x: 152, y: 8, width: 124, height: 176, labelX: 156, labelY: 21 },
]

// 서버로 가는 것: URL에서 # 뒤를 떼어 두고, 남은 경로로 서버에 요청한다.
// 브라우저가 하는 것: 서버의 응답이 브라우저로 돌아오고, 브라우저가 떼어 둔 프래그먼트로 문서 안의 자리를 찾는다.
const paths: Record<string, string> = {
  'url-strip': 'M76 64 V80',
  'strip-request': 'M143 96 H158',
  'response-move': 'M158 152 H143',
}

// 곁말은 자기 시나리오에서만 보이고, 자기 기둥 안의 두 줄 사이 빈자리에 놓인다.
const notes = [
  { id: 'no-fragment', x: 160, y: 126, textAnchor: 'start' as const, scenarios: ['request'] },
  { id: 'find-part', x: 12, y: 126, textAnchor: 'start' as const, scenarios: ['in-page'] },
]

// 가로형은 같은 꼴로 두 기둥을 넓히고, 기둥 사이를 비워 화살표를 길게 잇는다.
const wideNodes = [
  { id: 'url', x: 39, y: 32, width: 134 },
  { id: 'strip', x: 39, y: 80, width: 134 },
  { id: 'request', x: 278, y: 80, width: 112 },
  { id: 'response', x: 278, y: 136, width: 112 },
  { id: 'move', x: 39, y: 136, width: 134 },
]

const wideGroups = [
  { id: 'browser', x: 8, y: 8, width: 196, height: 176, labelX: 12, labelY: 21 },
  { id: 'server', x: 236, y: 8, width: 196, height: 176, labelX: 240, labelY: 21 },
]

const widePaths: Record<string, string> = {
  'url-strip': 'M106 64 V80',
  'strip-request': 'M173 96 H278',
  'response-move': 'M278 152 H173',
}

// 곁말의 자리와 정렬만 배치마다 다르다. 보이는 시나리오는 세로형에서 id로 가져온다.
const wideNotes = [
  { id: 'no-fragment', x: 334, y: 126, textAnchor: 'middle' as const },
  { id: 'find-part', x: 106, y: 126, textAnchor: 'middle' as const },
]

// 서버로 가는 것: URL·떼어 둠·서버가 받은 요청이 선명하다. 요청에는 # 뒤가 없다.
// 브라우저가 하는 것: 서버의 응답과 브라우저가 문서 안의 자리로 옮기는 일이 선명하다. 서버 기둥 쪽의 선명한 상자는 응답 하나다.
export const urlFragmentScenarios: DiagramScenario[] = [
  { id: 'request', nodes: ['url', 'strip', 'request'], paths: ['url-strip', 'strip-request'] },
  { id: 'in-page', nodes: ['response', 'move'], paths: ['response-move'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function UrlFragmentDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-url-fragment-arrow`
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
      scenarios={urlFragmentScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 192' : '0 0 280 192'}>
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
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} textAnchor={note.textAnchor} className="fill-muted" fontSize="9">
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
