import { useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-messages'].diagrams['put-patch']

// 세로형은 맨 위에 바꾸기 전 /users/7의 칸 셋을, 그 아래에 PUT 요청 본문과 PATCH 요청 본문을 나란히,
// 그 아래에 PUT 뒤와 PATCH 뒤의 /users/7을 위아래로 둔다. 칸 하나가 값 하나이고, 박스마다 칸을 틈 없이 잇는다.
// 노드는 모두 회색이고 경로는 없다.
const nodes = [
  { id: 'before-name', x: 16, y: 28, width: 48 },
  { id: 'before-email', x: 64, y: 28, width: 56 },
  { id: 'before-phone', x: 120, y: 28, width: 64 },
  { id: 'put-body-name', x: 16, y: 96, width: 48 },
  { id: 'put-body-email', x: 64, y: 96, width: 72 },
  { id: 'patch-body-email', x: 168, y: 96, width: 72 },
  { id: 'put-after-name', x: 16, y: 164, width: 48 },
  { id: 'put-after-email', x: 64, y: 164, width: 72 },
  { id: 'patch-after-name', x: 16, y: 250, width: 48 },
  { id: 'patch-after-email', x: 64, y: 250, width: 72 },
  { id: 'patch-after-phone', x: 136, y: 250, width: 64 },
]

const groups = [
  { id: 'before', x: 4, y: 8, width: 272, height: 60, labelX: 8, labelY: 21 },
  { id: 'put-body', x: 4, y: 76, width: 144, height: 60, labelX: 8, labelY: 89 },
  { id: 'patch-body', x: 156, y: 76, width: 120, height: 60, labelX: 160, labelY: 89 },
  { id: 'put-after', x: 4, y: 144, width: 272, height: 78, labelX: 8, labelY: 157 },
  { id: 'patch-after', x: 4, y: 230, width: 272, height: 78, labelX: 8, labelY: 243 },
]

type Note = { id: string, x: number, y: number }

// 곁말은 자기 시나리오를 골랐을 때만, 그 결과 박스의 칸 아래 빈자리에 보인다.
const noteScenario: Record<string, string> = { 'phone-gone': 'put', 'rest-kept': 'patch' }

const notes: Note[] = [
  { id: 'phone-gone', x: 16, y: 212 },
  { id: 'rest-kept', x: 16, y: 298 },
]

// 가로형은 맨 위 가운데에 바꾸기 전 /users/7을 두고, 그 아래 왼쪽 열에 PUT 요청 본문과 PUT 뒤를,
// 오른쪽 열에 PATCH 요청 본문과 PATCH 뒤를 위아래로 둔다.
const wideNodes = [
  { id: 'before-name', x: 136, y: 28, width: 48 },
  { id: 'before-email', x: 184, y: 28, width: 56 },
  { id: 'before-phone', x: 240, y: 28, width: 64 },
  { id: 'put-body-name', x: 44, y: 104, width: 48 },
  { id: 'put-body-email', x: 92, y: 104, width: 72 },
  { id: 'patch-body-email', x: 212, y: 104, width: 72 },
  { id: 'put-after-name', x: 44, y: 180, width: 48 },
  { id: 'put-after-email', x: 92, y: 180, width: 72 },
  { id: 'patch-after-name', x: 212, y: 180, width: 48 },
  { id: 'patch-after-email', x: 260, y: 180, width: 72 },
  { id: 'patch-after-phone', x: 332, y: 180, width: 64 },
]

const wideGroups = [
  { id: 'before', x: 124, y: 8, width: 192, height: 60, labelX: 128, labelY: 21 },
  { id: 'put-body', x: 32, y: 84, width: 152, height: 60, labelX: 36, labelY: 97 },
  { id: 'patch-body', x: 200, y: 84, width: 208, height: 60, labelX: 204, labelY: 97 },
  { id: 'put-after', x: 32, y: 160, width: 152, height: 78, labelX: 36, labelY: 173 },
  { id: 'patch-after', x: 200, y: 160, width: 208, height: 78, labelX: 204, labelY: 173 },
]

const wideNotes: Note[] = [
  { id: 'phone-gone', x: 44, y: 228 },
  { id: 'rest-kept', x: 212, y: 228 },
]

// PUT: 바꾸기 전 칸 셋, 본문의 이름·새 이메일, 그 뒤 남은 칸 둘. PATCH: 바꾸기 전 칸 셋, 본문의 새 이메일, 그 뒤 남은 칸 셋.
// 칸 그림이라 화살표가 없다.
export const putPatchScenarios: DiagramScenario[] = [
  {
    id: 'put',
    nodes: ['before-name', 'before-email', 'before-phone', 'put-body-name', 'put-body-email', 'put-after-name', 'put-after-email'],
    paths: [],
  },
  {
    id: 'patch',
    nodes: ['before-name', 'before-email', 'before-phone', 'patch-body-email', 'patch-after-name', 'patch-after-email', 'patch-after-phone'],
    paths: [],
  },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function PutPatchDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const opacityOf = (id: string) => (active && !active.nodes.includes(id) ? 0.25 : 1)
  const wide = useWideDiagram()
  const layoutNodes = wide ? wideNodes : nodes
  const layoutGroups = wide ? wideGroups : groups
  const layoutNotes = (wide ? wideNotes : notes).filter((note) => noteScenario[note.id] === active?.id)

  return (
    <DiagramFrame
      label={text.label}
      question={text.question}
      idleCaption={text.idleCaption}
      legend={text.legend}
      scenarios={putPatchScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 246' : '0 0 280 316'}>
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
