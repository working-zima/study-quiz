import { useId, useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-cache'].diagrams['last-modified-validation']

// 날짜 값(29자)이 들어가는 헤더 줄은 280 폭의 기둥 하나에 들지 않으므로, 브라우저와 서버를 좌우 기둥으로 세우지 않고
// 메시지마다 박스 하나를 위에서 아래로 쌓는다 — 서버가 보낸 처음 응답, 브라우저가 캐시에 저장한 일, 브라우저가 보낸 확인 요청,
// 파일이 그대로일 때의 응답, 파일이 고쳐졌을 때의 응답. 박스 안에는 첫 줄과 헤더 줄을 틈 없이 쌓고, 헤더 줄은 쌍점으로 끝나는 이름 칸
// 아래 줄에 값 칸을 들여 잇는다. 세 값 칸은 같은 세로줄에 서서 같은 값과 다른 값이 바로 보인다.
// 그대로일 때의 박스는 왼쪽에 좁게 두고, 고쳐졌을 때로 가는 화살표는 그 오른쪽을 지난다. 노드는 모두 회색이다.
const nodes = [
  { id: 'first-status', x: 12, y: 32, width: 64 },
  { id: 'first-lm-name', x: 12, y: 64, width: 104 },
  { id: 'first-lm-value', x: 64, y: 96, width: 200 },
  { id: 'saved', x: 68, y: 160, width: 144 },
  { id: 'req-line', x: 12, y: 240, width: 124 },
  { id: 'ims-name', x: 12, y: 272, width: 128 },
  { id: 'ims-value', x: 64, y: 304, width: 200 },
  { id: 'nm-response', x: 16, y: 392, width: 116 },
  { id: 'm-status', x: 12, y: 480, width: 64 },
  { id: 'm-lm-name', x: 12, y: 512, width: 104 },
  { id: 'm-lm-value', x: 64, y: 544, width: 200 },
  { id: 'm-body', x: 12, y: 576, width: 72 },
]

const groups = [
  { id: 'first-response', x: 4, y: 8, width: 272, height: 128, labelX: 8, labelY: 21 },
  { id: 'check-request', x: 4, y: 216, width: 272, height: 128, labelX: 8, labelY: 229 },
  { id: 'unchanged-response', x: 4, y: 368, width: 192, height: 64, labelX: 8, labelY: 381 },
  { id: 'changed-response', x: 4, y: 456, width: 272, height: 160, labelX: 8, labelY: 469 },
]

// 처음 응답 → 저장 → 확인 요청 → 두 결과 응답. 화살표는 박스나 노드의 변에서 시작하고 끝나며, 박스 이름을 피해 오른쪽을 지난다.
const paths: Record<string, string> = {
  'store': 'M140 136 V160',
  'ask': 'M180 192 V216',
  'answer-unchanged': 'M160 344 V368',
  'answer-changed': 'M236 344 V456',
}

type Note = { id: string, x: number, y: number }

// 「받은 값을 그대로 실음」은 두 장면이 함께 보내는 확인 요청의 곁말이라 늘 보이고, If-Modified-Since 값 칸 바로 위 빈자리에 둔다.
// 「본문 없음」은 304 장면에서만 304 오른쪽에, 「새 Last-Modified 값」은 200 장면에서만 새 값 칸 바로 위 빈자리에 둔다.
const fixedNotes = ['same-value']
const scenarioNotes: Record<string, string[]> = {
  unchanged: ['no-body'],
  changed: ['new-value'],
}

const notes: Note[] = [
  { id: 'same-value', x: 208, y: 292 },
  { id: 'no-body', x: 164, y: 412 },
  { id: 'new-value', x: 200, y: 532 },
]

// 가로형은 폭이 넉넉해 헤더 줄의 이름 칸과 값 칸을 한 줄에 잇는다. 이름 칸 폭을 128로 맞춰 세 값 칸이 같은 세로줄(x 148)에 선다.
const wideNodes = [
  { id: 'first-status', x: 20, y: 32, width: 64 },
  { id: 'first-lm-name', x: 20, y: 64, width: 128 },
  { id: 'first-lm-value', x: 148, y: 64, width: 200 },
  { id: 'saved', x: 148, y: 128, width: 144 },
  { id: 'req-line', x: 20, y: 208, width: 124 },
  { id: 'ims-name', x: 20, y: 240, width: 128 },
  { id: 'ims-value', x: 148, y: 240, width: 200 },
  { id: 'nm-response', x: 20, y: 328, width: 116 },
  { id: 'm-status', x: 20, y: 416, width: 64 },
  { id: 'm-lm-name', x: 20, y: 448, width: 128 },
  { id: 'm-lm-value', x: 148, y: 448, width: 200 },
  { id: 'm-body', x: 20, y: 480, width: 72 },
]

const wideGroups = [
  { id: 'first-response', x: 8, y: 8, width: 424, height: 96, labelX: 12, labelY: 21 },
  { id: 'check-request', x: 8, y: 184, width: 424, height: 96, labelX: 12, labelY: 197 },
  { id: 'unchanged-response', x: 8, y: 304, width: 200, height: 64, labelX: 12, labelY: 317 },
  { id: 'changed-response', x: 8, y: 392, width: 424, height: 128, labelX: 12, labelY: 405 },
]

const widePaths: Record<string, string> = {
  'store': 'M220 104 V128',
  'ask': 'M220 160 V184',
  'answer-unchanged': 'M180 280 V304',
  'answer-changed': 'M384 280 V392',
}

const wideNotes: Note[] = [
  { id: 'same-value', x: 248, y: 228 },
  { id: 'no-body', x: 172, y: 348 },
  { id: 'new-value', x: 248, y: 436 },
]

const shared = ['first-status', 'first-lm-name', 'first-lm-value', 'saved', 'req-line', 'ims-name', 'ims-value']

// 바뀌지 않음: 처음 응답 → 저장 → 받은 값을 그대로 실은 확인 요청 → 304. 바뀜: 같은 차례 → 200 OK와 새 Last-Modified 값, 새 본문.
export const lastModifiedValidationScenarios: DiagramScenario[] = [
  { id: 'unchanged', nodes: [...shared, 'nm-response'], paths: ['store', 'ask', 'answer-unchanged'] },
  { id: 'changed', nodes: [...shared, 'm-status', 'm-lm-name', 'm-lm-value', 'm-body'], paths: ['store', 'ask', 'answer-changed'] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function LastModifiedValidationDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const arrowId = `${useId()}-last-modified-validation-arrow`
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
      scenarios={lastModifiedValidationScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 528' : '0 0 280 624'}>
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
