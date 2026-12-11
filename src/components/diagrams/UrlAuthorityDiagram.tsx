import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['uri-web-server'].diagrams['url-authority']

// 세로형은 같은 호스트를 적은 https URL의 앞부분 둘을 칸으로 나눠 위아래로 둔다 — 위 줄은 쌍점 뒤에 포트 8443을 적었고, 아래 줄은 포트가 없다.
// 그 아래에 호스트가 가리키는 서버 박스를 두고, 박스 안에 요청을 기다리는 포트 둘을 둔다. 포트 443은 아래 줄의 스킴 칸 바로 아래에,
// 포트 8443은 위 줄의 포트 칸 바로 아래에 놓는다. 박스 라벨은 화살표가 들어오는 위쪽을 비우려고 박스 아래쪽에 둔다. 노드는 모두 회색이다.
const nodes = [
  { id: 'a-scheme', x: 16, y: 16, width: 44 },
  { id: 'a-sep', x: 60, y: 16, width: 32 },
  { id: 'a-host', x: 92, y: 16, width: 108 },
  { id: 'a-colon', x: 200, y: 16, width: 20 },
  { id: 'a-port', x: 220, y: 16, width: 40 },
  { id: 'b-scheme', x: 16, y: 64, width: 44 },
  { id: 'b-sep', x: 60, y: 64, width: 32 },
  { id: 'b-host', x: 92, y: 64, width: 108 },
  { id: 'port-443', x: 16, y: 140, width: 64 },
  { id: 'port-8443', x: 196, y: 140, width: 72 },
]

const groups = [
  { id: 'server', x: 8, y: 128, width: 264, height: 80, labelX: 12, labelY: 202 },
]

// 포트를 적으면 위 줄의 포트 칸에서 곧장 포트 8443으로 내려간다(아래 줄은 그 자리까지 이어지지 않는다).
// 포트를 적지 않으면 아래 줄의 스킴 칸에서 기본 포트 443으로 내려간다.
const paths: Record<string, string> = {
  'written': 'M240 48 V140',
  'default': 'M38 96 V140',
}

// 곁말은 아래 줄과 서버 박스 사이의 빈자리에, 자기 화살표 곁에 놓인다.
const notes = [
  { id: 'written', x: 232, y: 118, textAnchor: 'end' as const, scenarios: ['written'] },
  { id: 'default', x: 46, y: 118, textAnchor: 'start' as const, scenarios: ['default'] },
]

// 가로형은 URL 두 줄을 왼쪽에 두고 서버 박스를 오른쪽에 세운다. 포트 8443은 위 줄과 같은 높이에 두어 화살표를 곧게 잇고,
// 포트 443으로 가는 화살표는 아래 줄 밑을 지나 서버 박스 아래에서 올라간다.
const wideNodes = [
  { id: 'a-scheme', x: 16, y: 28, width: 44 },
  { id: 'a-sep', x: 60, y: 28, width: 32 },
  { id: 'a-host', x: 92, y: 28, width: 108 },
  { id: 'a-colon', x: 200, y: 28, width: 20 },
  { id: 'a-port', x: 220, y: 28, width: 40 },
  { id: 'b-scheme', x: 16, y: 84, width: 44 },
  { id: 'b-sep', x: 60, y: 84, width: 32 },
  { id: 'b-host', x: 92, y: 84, width: 108 },
  { id: 'port-443', x: 332, y: 84, width: 64 },
  { id: 'port-8443', x: 328, y: 28, width: 72 },
]

const wideGroups = [
  { id: 'server', x: 296, y: 8, width: 136, height: 120, labelX: 300, labelY: 20 },
]

const widePaths: Record<string, string> = {
  'written': 'M260 44 H328',
  'default': 'M38 116 V136 H364 V116',
}

// 곁말의 자리만 배치마다 다르다. 보이는 시나리오는 세로형에서 id로 가져온다.
const wideNotes = [
  { id: 'written', x: 206, y: 76, textAnchor: 'start' as const },
  { id: 'default', x: 48, y: 152, textAnchor: 'start' as const },
]

// 포트를 적으면: URL에 적은 포트 칸이 연결할 포트(8443)를 정한다. 스킴 칸에서는 화살표가 나가지 않는다.
// 포트를 적지 않으면: 스킴 https가 정한 기본 포트(443)로 같은 서버에 연결한다.
export const urlAuthorityScenarios: DiagramScenario[] = [
  { id: 'written', nodes: ['a-scheme', 'a-sep', 'a-host', 'a-colon', 'a-port', 'port-8443'], paths: ['written'] },
  { id: 'default', nodes: ['b-scheme', 'b-sep', 'b-host', 'port-443'], paths: ['default'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function UrlAuthorityDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-url-authority-arrow`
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
      scenarios={urlAuthorityScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 160' : '0 0 280 216'}>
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
