import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-headers'].diagrams['representation-headers']

// 세로형은 응답 메시지 박스 안에 시작줄, 표현 헤더 줄 셋, 빈 줄(글자 없음), 본문을 위에서부터 쌓는다.
// 헤더 줄은 쌍점 앞의 이름 칸과 뒤의 값 칸으로 나눠 틈 없이 잇고, 세 줄은 붙여 한 묶음으로 둔다. 줄 이름 곁말은 줄 바로 위에 둔다.
// 헤더 줄이 아래로 갈수록 짧아지므로, 값 칸에서 본문으로 내려가는 화살표는 아래 줄들과 빈 줄의 오른쪽을 지나 본문 상자 위 변의 서로 다른 자리에 닿는다.
// 노드는 모두 회색이다.
const nodes = [
  { id: 'res-line', x: 12, y: 44, width: 112 },
  { id: 'type-name', x: 12, y: 98, width: 96 },
  { id: 'type-value', x: 108, y: 98, width: 164 },
  { id: 'language-name', x: 12, y: 130, width: 120 },
  { id: 'language-value', x: 132, y: 130, width: 48 },
  { id: 'length-name', x: 12, y: 162, width: 108 },
  { id: 'length-value', x: 120, y: 162, width: 40 },
  { id: 'empty', x: 12, y: 216, width: 72 },
  { id: 'body', x: 12, y: 276, width: 260 },
]

const groups = [
  { id: 'response', x: 4, y: 8, width: 272, height: 312, labelX: 8, labelY: 21 },
]

const paths: Record<string, string> = {
  'type': 'M256 130 V276',
  'language': 'M172 162 V276',
  'length': 'M140 194 V276',
}

type Note = { id: string, x: number, y: number, anchor: 'start' | 'end' }

// 시작줄·빈 줄·본문 곁말은 자기 상자를 따라 흐려지고, 표현 헤더 곁말은 세 줄을 함께 가리키므로 흐려지지 않는다.
const noteOwner: Record<string, string | null> = {
  'start-note': 'res-line',
  'headers-note': null,
  'empty-note': 'empty',
  'body-note': 'body',
}

const notes: Note[] = [
  { id: 'start-note', x: 12, y: 38, anchor: 'start' },
  { id: 'headers-note', x: 12, y: 92, anchor: 'start' },
  { id: 'empty-note', x: 12, y: 210, anchor: 'start' },
  { id: 'body-note', x: 12, y: 270, anchor: 'start' },
]

// 가로형은 줄 이름 곁말을 줄의 왼쪽에 두고(표현 헤더 곁말은 세 줄 가운데 줄의 높이에), 그만큼 세로를 줄인다. 화살표는 세로형과 같은 꼴이다.
const wideNodes = [
  { id: 'res-line', x: 108, y: 28, width: 112 },
  { id: 'type-name', x: 108, y: 76, width: 96 },
  { id: 'type-value', x: 204, y: 76, width: 164 },
  { id: 'language-name', x: 108, y: 108, width: 120 },
  { id: 'language-value', x: 228, y: 108, width: 48 },
  { id: 'length-name', x: 108, y: 140, width: 108 },
  { id: 'length-value', x: 216, y: 140, width: 40 },
  { id: 'empty', x: 108, y: 188, width: 72 },
  { id: 'body', x: 108, y: 236, width: 260 },
]

const wideGroups = [
  { id: 'response', x: 44, y: 8, width: 352, height: 272, labelX: 48, labelY: 21 },
]

const widePaths: Record<string, string> = {
  'type': 'M352 108 V236',
  'language': 'M268 140 V236',
  'length': 'M236 172 V236',
}

const wideNotes: Note[] = [
  { id: 'start-note', x: 100, y: 48, anchor: 'end' },
  { id: 'headers-note', x: 100, y: 128, anchor: 'end' },
  { id: 'empty-note', x: 100, y: 208, anchor: 'end' },
  { id: 'body-note', x: 100, y: 256, anchor: 'end' },
]

// 종류·언어·크기: 그 헤더 줄과 본문, 그 줄에서 본문으로 가는 화살표. 크기는 「빈 줄 뒤로 그만큼 받으면 본문이 끝난다」를 보이려고 빈 줄도 밝힌다.
// 시작줄은 세 시나리오 모두 흐리다.
export const representationHeadersScenarios: DiagramScenario[] = [
  { id: 'type', nodes: ['type-name', 'type-value', 'body'], paths: ['type'] },
  { id: 'language', nodes: ['language-name', 'language-value', 'body'], paths: ['language'] },
  { id: 'length', nodes: ['length-name', 'length-value', 'empty', 'body'], paths: ['length'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function RepresentationHeadersDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-representation-headers-arrow`
  const opacityOf = (id: string | null) => (active && id !== null && !active.nodes.includes(id) ? 0.25 : 1)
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
      scenarios={representationHeadersScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 288' : '0 0 280 328'}>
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
              textAnchor={note.anchor}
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
