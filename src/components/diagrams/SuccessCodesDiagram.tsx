import { useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-messages'].diagrams['success-codes']

// 세로형은 왼쪽의 「2xx 성공」 박스 안에 코드 상자 넷을 위에서 아래로 200 → 201 → 202 → 204 차례로 쌓고,
// 줄마다 박스 밖 오른쪽에 서버가 그 코드로 응답하는 조건 상자를 같은 높이로 둔다. 코드와 조건은 줄로 짝지어지므로 선을 긋지 않는다.
// 코드를 색으로 가르지 않는다 — 노드는 모두 회색이고 경로는 없다.
const nodes = [
  { id: 'code-200', x: 10, y: 28, width: 104 },
  { id: 'code-201', x: 10, y: 68, width: 104 },
  { id: 'code-202', x: 10, y: 108, width: 104 },
  { id: 'code-204', x: 10, y: 148, width: 104 },
  { id: 'when-200', x: 128, y: 28, width: 148 },
  { id: 'when-201', x: 128, y: 68, width: 148 },
  { id: 'when-202', x: 128, y: 108, width: 148 },
  { id: 'when-204', x: 128, y: 148, width: 148 },
]

const groups = [
  { id: 'success', x: 4, y: 8, width: 116, height: 180, labelX: 8, labelY: 21 },
]

type Note = { id: string, x: number, y: number }

// 곁말은 자기 시나리오에서만 보이고, 그림 아래의 빈자리에 무엇으로 갈리는지 적는다.
const scenarioNotes: Record<string, string[]> = {
  body: ['by-body'],
  done: ['by-done'],
}

const notes: Note[] = [
  { id: 'by-body', x: 10, y: 210 },
  { id: 'by-done', x: 10, y: 210 },
]

// 가로형도 같은 꼴로 폭만 넓히고 가운데로 옮긴다.
const wideNodes = [
  { id: 'code-200', x: 48, y: 28, width: 120 },
  { id: 'code-201', x: 48, y: 68, width: 120 },
  { id: 'code-202', x: 48, y: 108, width: 120 },
  { id: 'code-204', x: 48, y: 148, width: 120 },
  { id: 'when-200', x: 208, y: 28, width: 200 },
  { id: 'when-201', x: 208, y: 68, width: 200 },
  { id: 'when-202', x: 208, y: 108, width: 200 },
  { id: 'when-204', x: 208, y: 148, width: 200 },
]

const wideGroups = [
  { id: 'success', x: 32, y: 8, width: 152, height: 180, labelX: 36, labelY: 21 },
]

const wideNotes: Note[] = [
  { id: 'by-body', x: 48, y: 210 },
  { id: 'by-done', x: 48, y: 210 },
]

// 본문이 있나: 본문이 있는가로 갈리는 200과 204. 끝났나: 처리가 끝났는가로 갈리는 201과 202. 코드마다 그 조건이 함께 선명하다.
export const successCodesScenarios: DiagramScenario[] = [
  { id: 'body', nodes: ['code-200', 'code-204', 'when-200', 'when-204'], paths: [] },
  { id: 'done', nodes: ['code-201', 'code-202', 'when-201', 'when-202'], paths: [] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function SuccessCodesDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const opacityOf = (id: string) => (active && !active.nodes.includes(id) ? 0.25 : 1)
  const wide = useWideDiagram()
  const layoutNodes = wide ? wideNodes : nodes
  const layoutGroups = wide ? wideGroups : groups
  const layoutNotes = (wide ? wideNotes : notes).filter((note) => active && scenarioNotes[active.id].includes(note.id))

  return (
    <DiagramFrame
      label={text.label}
      question={text.question}
      idleCaption={text.idleCaption}
      legend={text.legend}
      scenarios={successCodesScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 220' : '0 0 280 220'}>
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

          {layoutNodes.map((node) => (
            <g key={node.id} data-node={node.id} opacity={opacityOf(node.id)}>
              <rect className="fill-panel stroke-disabled" x={node.x} y={node.y} width={node.width} height="32" rx="4" strokeWidth="1.5" />
              <text className="fill-title" x={node.x + node.width / 2} y={node.y + 16} dominantBaseline="central" textAnchor="middle" fontSize="10">
                {text.nodes[node.id]}
              </text>
            </g>
          ))}

          {layoutNotes.map((note) => (
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} className="fill-muted" fontSize="9">
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
