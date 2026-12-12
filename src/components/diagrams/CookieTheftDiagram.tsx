import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-cookie'].diagrams['cookie-theft']

// 280 폭에는 기둥 셋이 나란히 들지 않으므로 왼쪽에 「사용자 A의 브라우저」와 「다른 사람」 상자를 위아래로 쌓고,
// 그 오른쪽에 「http 연결」을, 맨 아래에 「서버」 상자를 둔다. 사용자 A의 요청은 「http 연결」을 거쳐 서버에 가고,
// 다른 사람은 그 연결에서 엿본 값을 자기 요청의 쿠키 칸에 싣는다. 서버 상자에는 두 요청을 받은 결과를 나란히 둔다.
// 헤더 줄은 헤더 이름과 쿠키의 이름=값을 칸으로 나눈다. 노드는 모두 회색이다.
const nodes = [
  { id: 'owner-line', x: 12, y: 28, width: 104 },
  { id: 'owner-cookie-name', x: 12, y: 60, width: 60 },
  { id: 'owner-cookie-pair', x: 72, y: 60, width: 76 },
  { id: 'channel', x: 184, y: 60, width: 72 },
  { id: 'peek', x: 112, y: 136, width: 40 },
  { id: 'attacker-line', x: 12, y: 176, width: 104 },
  { id: 'attacker-cookie-name', x: 12, y: 208, width: 60 },
  { id: 'attacker-cookie-pair', x: 72, y: 208, width: 76 },
  { id: 'owner-served', x: 140, y: 292, width: 116 },
  { id: 'attacker-served', x: 12, y: 292, width: 116 },
]

const groups = [
  { id: 'owner', x: 4, y: 8, width: 156, height: 92, labelX: 8, labelY: 21 },
  { id: 'attacker', x: 4, y: 120, width: 156, height: 128, labelX: 8, labelY: 133 },
  { id: 'server', x: 4, y: 268, width: 272, height: 84, labelX: 8, labelY: 281 },
]

const paths: Record<string, string> = {
  'to-channel': 'M148 76 H184',
  'to-server': 'M220 92 V292',
  'peek': 'M200 92 V152 H152',
  'reuse': 'M132 168 V208',
  'attacker-send': 'M100 240 V292',
}

type Note = { id: string, x: number, y: number }

// 곁말은 자기 시나리오에서만 보인다. 「암호화하지 않음」은 「http 연결」 바로 위에,
// 「가려내지 못함」은 서버 상자 안, 빼앗은 사람의 요청을 받은 노드 아래 빈자리에 놓는다.
const scenarioNotes: Record<string, string[]> = {
  owner: ['plain'],
  attacker: ['cannot-tell'],
}

const notes: Note[] = [
  { id: 'plain', x: 220, y: 52 },
  { id: 'cannot-tell', x: 70, y: 344 },
]

// 가로형은 왼쪽에 두 사람의 상자를 위아래로, 가운데 위에 「http 연결」을, 오른쪽에 서버 상자를 세운다.
// 다른 사람의 「엿봄」은 「http 연결」 바로 아래에 두고, 빼앗은 사람의 요청은 두 상자 아래를 돌아 서버 상자에 들어간다.
const wideNodes = [
  { id: 'owner-line', x: 16, y: 28, width: 104 },
  { id: 'owner-cookie-name', x: 16, y: 60, width: 60 },
  { id: 'owner-cookie-pair', x: 76, y: 60, width: 76 },
  { id: 'channel', x: 184, y: 60, width: 72 },
  { id: 'peek', x: 200, y: 140, width: 40 },
  { id: 'attacker-line', x: 16, y: 140, width: 104 },
  { id: 'attacker-cookie-name', x: 16, y: 172, width: 60 },
  { id: 'attacker-cookie-pair', x: 76, y: 172, width: 76 },
  { id: 'owner-served', x: 300, y: 60, width: 116 },
  { id: 'attacker-served', x: 300, y: 172, width: 116 },
]

const wideGroups = [
  { id: 'owner', x: 8, y: 8, width: 152, height: 92, labelX: 12, labelY: 21 },
  { id: 'attacker', x: 8, y: 120, width: 256, height: 92, labelX: 12, labelY: 133 },
  { id: 'server', x: 288, y: 8, width: 144, height: 204, labelX: 292, labelY: 21 },
]

const widePaths: Record<string, string> = {
  'to-channel': 'M152 76 H184',
  'to-server': 'M256 76 H300',
  'peek': 'M220 92 V140',
  'reuse': 'M220 172 V188 H152',
  'attacker-send': 'M114 204 V228 H358 V204',
}

const wideNotes: Note[] = [
  { id: 'plain', x: 220, y: 52 },
  { id: 'cannot-tell', x: 358, y: 140 },
]

// 사용자 A의 요청: 쿠키를 실은 요청이 「http 연결」을 거쳐 서버에 가고, 서버는 사용자 A로 알아본다.
// 빼앗은 사람의 요청: 「http 연결」에서 엿본 값을 다른 사람이 자기 요청에 싣고, 서버는 그 요청도 사용자 A로 알아본다.
export const cookieTheftScenarios: DiagramScenario[] = [
  {
    id: 'owner',
    nodes: ['owner-line', 'owner-cookie-name', 'owner-cookie-pair', 'channel', 'owner-served'],
    paths: ['to-channel', 'to-server'],
  },
  {
    id: 'attacker',
    nodes: ['channel', 'peek', 'attacker-line', 'attacker-cookie-name', 'attacker-cookie-pair', 'attacker-served'],
    paths: ['peek', 'reuse', 'attacker-send'],
  },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function CookieTheftDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-cookie-theft-arrow`
  const opacityOf = (id: string) => (active && !active.nodes.includes(id) ? 0.25 : 1)
  const wide = useWideDiagram()
  const layoutNodes = wide ? wideNodes : nodes
  const layoutGroups = wide ? wideGroups : groups
  const layoutPaths = wide ? widePaths : paths
  const layoutNotes = (wide ? wideNotes : notes).filter((note) => active && scenarioNotes[active.id].includes(note.id))

  return (
    <DiagramFrame
      label={text.label}
      question={text.question}
      idleCaption={text.idleCaption}
      legend={text.legend}
      scenarios={cookieTheftScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 236' : '0 0 280 360'}>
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

          {layoutNotes.map((note) => (
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} textAnchor="middle" className="fill-muted" fontSize="9">
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
