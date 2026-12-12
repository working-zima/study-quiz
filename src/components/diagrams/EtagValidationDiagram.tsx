import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-cache'].diagrams['etag-validation']

// 왼쪽에 브라우저 기둥, 오른쪽에 서버 기둥을 세운다. 위에서부터 서버가 보낸 처음 응답(200 OK와 ETag: "v1"을 붙여 쌓음)이
// 브라우저의 「캐시에 저장」으로 가고, 브라우저가 받은 값을 그대로 실은 확인 요청(GET /css/site.css와 If-None-Match: "v1")이 서버 기둥으로 간다.
// 서버 기둥 아래쪽에는 장면 박스 둘을 둔다 — 서버가 그때 가진 「지금 ETag」를 맨 위에 두고, 그 아래에 그 장면의 응답을 붙여 쌓는다.
// 응답은 브라우저 기둥의 결과(저장한 파일을 씀, 새 파일로 바꿈)로 간다. 노드는 모두 회색이다.
const nodes = [
  { id: 'first-status', x: 158, y: 32, width: 116 },
  { id: 'first-etag', x: 158, y: 64, width: 116 },
  { id: 'saved', x: 32, y: 32, width: 80 },
  { id: 'req-line', x: 5, y: 104, width: 134 },
  { id: 'inm', x: 5, y: 136, width: 134 },
  { id: 'now-v1', x: 158, y: 184, width: 116 },
  { id: 'nm-status', x: 158, y: 228, width: 116 },
  { id: 'nm-etag', x: 158, y: 260, width: 116 },
  { id: 'nm-use', x: 18, y: 228, width: 108 },
  { id: 'now-v2', x: 158, y: 346, width: 116 },
  { id: 'm-status', x: 158, y: 390, width: 116 },
  { id: 'm-etag', x: 158, y: 422, width: 116 },
  { id: 'm-body', x: 158, y: 454, width: 116 },
  { id: 'm-replace', x: 22, y: 390, width: 100 },
]

const groups = [
  { id: 'browser', x: 2, y: 8, width: 142, height: 494, labelX: 6, labelY: 21 },
  { id: 'server', x: 154, y: 8, width: 124, height: 494, labelX: 158, labelY: 21 },
  { id: 'same-box', x: 156, y: 164, width: 120, height: 150, labelX: 160, labelY: 177 },
  { id: 'changed-box', x: 156, y: 326, width: 120, height: 168, labelX: 160, labelY: 339 },
]

// 처음 응답 → 저장 → 확인 요청 → 서버 기둥, 그리고 두 장면의 응답 → 브라우저의 결과. 응답은 왼쪽으로, 요청은 오른쪽으로 간다.
const paths: Record<string, string> = {
  'store': 'M158 48 H112',
  'ask': 'M72 64 V104',
  'request': 'M139 152 H154',
  'answer-unchanged': 'M158 244 H126',
  'answer-changed': 'M158 406 H122',
}

type Note = { id: string, x: number, y: number }

// 「받은 값을 그대로 실음」(확인 요청 바로 아래)과 「가진 태그와 견준다」(요청이 닿는 서버 기둥 안, 장면 박스 위)는 두 장면이 함께 거치는 일이라 늘 보인다.
// 「본문 없음」은 태그가 같은 장면에서만 304 응답 바로 아래에 보인다.
const fixedNotes = ['same-value', 'compare']
const scenarioNotes: Record<string, string[]> = {
  same: ['no-body'],
  changed: [],
}

const notes: Note[] = [
  { id: 'same-value', x: 72, y: 182 },
  { id: 'compare', x: 216, y: 156 },
  { id: 'no-body', x: 216, y: 306 },
]

// 가로형도 같은 꼴로 폭만 넓힌다. 기둥이 넓어지고 화살표가 길어진다.
const wideNodes = [
  { id: 'first-status', x: 276, y: 32, width: 116 },
  { id: 'first-etag', x: 276, y: 64, width: 116 },
  { id: 'saved', x: 66, y: 32, width: 80 },
  { id: 'req-line', x: 39, y: 104, width: 134 },
  { id: 'inm', x: 39, y: 136, width: 134 },
  { id: 'now-v1', x: 276, y: 184, width: 116 },
  { id: 'nm-status', x: 276, y: 228, width: 116 },
  { id: 'nm-etag', x: 276, y: 260, width: 116 },
  { id: 'nm-use', x: 52, y: 228, width: 108 },
  { id: 'now-v2', x: 276, y: 346, width: 116 },
  { id: 'm-status', x: 276, y: 390, width: 116 },
  { id: 'm-etag', x: 276, y: 422, width: 116 },
  { id: 'm-body', x: 276, y: 454, width: 116 },
  { id: 'm-replace', x: 56, y: 390, width: 100 },
]

const wideGroups = [
  { id: 'browser', x: 8, y: 8, width: 196, height: 494, labelX: 12, labelY: 21 },
  { id: 'server', x: 236, y: 8, width: 196, height: 494, labelX: 240, labelY: 21 },
  { id: 'same-box', x: 248, y: 164, width: 172, height: 150, labelX: 252, labelY: 177 },
  { id: 'changed-box', x: 248, y: 326, width: 172, height: 168, labelX: 252, labelY: 339 },
]

const widePaths: Record<string, string> = {
  'store': 'M276 48 H146',
  'ask': 'M106 64 V104',
  'request': 'M173 152 H236',
  'answer-unchanged': 'M276 244 H160',
  'answer-changed': 'M276 406 H156',
}

const wideNotes: Note[] = [
  { id: 'same-value', x: 106, y: 182 },
  { id: 'compare', x: 334, y: 156 },
  { id: 'no-body', x: 334, y: 306 },
]

const shared = ['first-status', 'first-etag', 'saved', 'req-line', 'inm']

// 태그가 같음: 서버의 지금 ETag "v1" → 304와 ETag: "v1" → 저장한 파일을 씀. 태그가 다름: 지금 ETag "v2" → 200 OK와 ETag: "v2", 새 본문 → 새 파일로 바꿈.
export const etagValidationScenarios: DiagramScenario[] = [
  { id: 'same', nodes: [...shared, 'now-v1', 'nm-status', 'nm-etag', 'nm-use'], paths: ['store', 'ask', 'request', 'answer-unchanged'] },
  { id: 'changed', nodes: [...shared, 'now-v2', 'm-status', 'm-etag', 'm-body', 'm-replace'], paths: ['store', 'ask', 'request', 'answer-changed'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function EtagValidationDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-etag-validation-arrow`
  const opacityOf = (id: string) => (active && !active.nodes.includes(id) ? 0.25 : 1)
  const wide = useWideDiagram()
  const layoutNodes = wide ? wideNodes : nodes
  const layoutGroups = wide ? wideGroups : groups
  const layoutPaths = wide ? widePaths : paths
  const layoutNotes = (wide ? wideNotes : notes)
    .filter((note) => fixedNotes.includes(note.id) || (active && scenarioNotes[active.id].includes(note.id)))

  return (
    <DiagramFrame
      label={text.label}
      question={text.question}
      idleCaption={text.idleCaption}
      legend={text.legend}
      scenarios={etagValidationScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 510' : '0 0 280 510'}>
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
