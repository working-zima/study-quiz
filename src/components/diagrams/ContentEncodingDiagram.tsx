import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-headers'].diagrams['content-encoding']

// Content-Type 줄(이름 96 + 값 164)이 280 폭을 거의 다 쓰므로, 서버와 브라우저를 좌우 기둥으로 세우지 않는다.
// 대신 장면마다 박스 하나를 두고(위는 gzip으로 압축해 보낼 때, 아래는 압축하지 않고 보낼 때), 박스 안에서
// 서버가 하는 일 → 응답 메시지의 헤더 줄 → 브라우저가 하는 일을 위에서 아래로 놓는다. 누구의 상자인지는 곁말이 알린다.
// 헤더 줄은 쌍점으로 끝나는 이름 칸 오른쪽에 값 칸을 잇고, gzip 장면은 Content-Encoding 줄 바로 아래에 Content-Type 줄을 붙인다.
// 압축하지 않는 장면의 응답에는 Content-Encoding 줄이 없다. 노드는 모두 회색이다.
const nodes = [
  { id: 's-doc', x: 12, y: 44, width: 80 },
  { id: 's-gzip', x: 108, y: 44, width: 96 },
  { id: 'enc-name', x: 12, y: 104, width: 120 },
  { id: 'enc-value', x: 132, y: 104, width: 40 },
  { id: 'g-type-name', x: 12, y: 136, width: 96 },
  { id: 'g-type-value', x: 108, y: 136, width: 164 },
  { id: 'b-gunzip', x: 12, y: 196, width: 80 },
  { id: 'b-doc', x: 108, y: 196, width: 80 },
  { id: 's-plain', x: 12, y: 288, width: 96 },
  { id: 'p-type-name', x: 12, y: 348, width: 96 },
  { id: 'p-type-value', x: 108, y: 348, width: 164 },
  { id: 'b-plain', x: 12, y: 408, width: 96 },
]

const groups = [
  { id: 'gzip', x: 4, y: 8, width: 272, height: 228, labelX: 8, labelY: 21 },
  { id: 'plain', x: 4, y: 252, width: 272, height: 196, labelX: 8, labelY: 265 },
]

// 압축한다 → 응답이 브라우저로 간다(서버에서 응답 줄로, 응답 줄에서 브라우저로) → 압축을 푼다.
const paths: Record<string, string> = {
  'compress': 'M92 60 H108',
  'gzip-send': 'M156 76 V104',
  'gzip-receive': 'M76 168 V196',
  'decompress': 'M92 212 H108',
  'plain-send': 'M88 320 V348',
  'plain-receive': 'M88 380 V408',
}

type Note = { id: string, x: number, y: number }

// 곁말은 늘 보이고, 바로 아래 상자를 따라 흐려진다.
const noteOwner: Record<string, string> = {
  'gzip-server': 's-doc',
  'gzip-response': 'enc-name',
  'gzip-browser': 'b-gunzip',
  'plain-server': 's-plain',
  'plain-response': 'p-type-name',
  'plain-browser': 'b-plain',
}

const notes: Note[] = [
  { id: 'gzip-server', x: 12, y: 38 },
  { id: 'gzip-response', x: 12, y: 98 },
  { id: 'gzip-browser', x: 12, y: 190 },
  { id: 'plain-server', x: 12, y: 282 },
  { id: 'plain-response', x: 12, y: 342 },
  { id: 'plain-browser', x: 12, y: 402 },
]

// 가로형은 브라우저의 상자를 응답 줄의 오른쪽에 두어 세로를 줄인다. 받는 화살표는 응답 줄의 오른쪽 끝 칸에서 브라우저로 간다.
const wideNodes = [
  { id: 's-doc', x: 20, y: 44, width: 80 },
  { id: 's-gzip', x: 116, y: 44, width: 96 },
  { id: 'enc-name', x: 20, y: 104, width: 120 },
  { id: 'enc-value', x: 140, y: 104, width: 40 },
  { id: 'g-type-name', x: 20, y: 136, width: 96 },
  { id: 'g-type-value', x: 116, y: 136, width: 164 },
  { id: 'b-gunzip', x: 312, y: 104, width: 80 },
  { id: 'b-doc', x: 312, y: 160, width: 80 },
  { id: 's-plain', x: 20, y: 252, width: 96 },
  { id: 'p-type-name', x: 20, y: 312, width: 96 },
  { id: 'p-type-value', x: 116, y: 312, width: 164 },
  { id: 'b-plain', x: 312, y: 312, width: 96 },
]

const wideGroups = [
  { id: 'gzip', x: 8, y: 8, width: 424, height: 192, labelX: 12, labelY: 21 },
  { id: 'plain', x: 8, y: 216, width: 424, height: 136, labelX: 12, labelY: 229 },
]

const widePaths: Record<string, string> = {
  'compress': 'M100 60 H116',
  'gzip-send': 'M160 76 V104',
  'gzip-receive': 'M180 120 H312',
  'decompress': 'M352 136 V160',
  'plain-send': 'M88 284 V312',
  'plain-receive': 'M280 328 H312',
}

const wideNotes: Note[] = [
  { id: 'gzip-server', x: 20, y: 38 },
  { id: 'gzip-response', x: 20, y: 98 },
  { id: 'gzip-browser', x: 312, y: 98 },
  { id: 'plain-server', x: 20, y: 246 },
  { id: 'plain-response', x: 20, y: 306 },
  { id: 'plain-browser', x: 312, y: 306 },
]

// gzip으로 압축: 위 장면의 상자와 화살표 전부. 압축하지 않음: 아래 장면의 상자와 화살표 전부.
export const contentEncodingScenarios: DiagramScenario[] = [
  {
    id: 'gzip',
    nodes: ['s-doc', 's-gzip', 'enc-name', 'enc-value', 'g-type-name', 'g-type-value', 'b-gunzip', 'b-doc'],
    paths: ['compress', 'gzip-send', 'gzip-receive', 'decompress'],
  },
  { id: 'plain', nodes: ['s-plain', 'p-type-name', 'p-type-value', 'b-plain'], paths: ['plain-send', 'plain-receive'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function ContentEncodingDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-content-encoding-arrow`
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
      scenarios={contentEncodingScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 360' : '0 0 280 456'}>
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
            <text
              key={note.id}
              data-note={note.id}
              x={note.x}
              y={note.y}
              className="fill-muted"
              fontSize="9"
              opacity={opacityOf(noteOwner[note.id])}
            >
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
