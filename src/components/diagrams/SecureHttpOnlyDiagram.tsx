import { useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-cookie'].diagrams['secure-httponly']

// 위에는 브라우저가 HTTPS로 받은 응답의 Set-Cookie 줄을 헤더 이름·쿠키의 이름=값·쌍반점·속성 칸으로 나눠 빈틈없이 잇는다.
// 한 줄이 280 폭에 들지 않으므로 첫 쌍반점 뒤에서 아랫줄로 넘기고, 아랫줄은 조금 들여 쓴다.
// 가운데는 브라우저가 www.example.com에 보내는 요청 둘 — https 주소로 가는 요청에만 쿠키 sid=a1b2c3을 바로 옆에 붙이고,
// http 주소로 가는 요청 옆 그 자리에는 Secure 시나리오에서 「실리지 않음」을 둔다.
// 아래는 그 서버의 페이지에 든 스크립트 — 쿠키를 읽으려는 스크립트와, 스크립트가 보낸 요청(쿠키를 붙인다)이다. 화살표는 없고, 노드는 모두 회색이다.
const nodes = [
  { id: 'set-name', x: 12, y: 28, width: 84 },
  { id: 'set-pair', x: 96, y: 28, width: 76 },
  { id: 'set-semi1', x: 172, y: 28, width: 20 },
  { id: 'set-secure', x: 40, y: 60, width: 52 },
  { id: 'set-semi2', x: 92, y: 60, width: 20 },
  { id: 'set-httponly', x: 112, y: 60, width: 64 },
  { id: 'https-request', x: 12, y: 136, width: 160 },
  { id: 'https-cookie', x: 172, y: 136, width: 76 },
  { id: 'http-request', x: 12, y: 176, width: 160 },
  { id: 'script-read', x: 12, y: 252, width: 152 },
  { id: 'script-request', x: 12, y: 292, width: 132 },
  { id: 'script-cookie', x: 144, y: 292, width: 76 },
]

const groups = [
  { id: 'set', x: 4, y: 8, width: 272, height: 92, labelX: 8, labelY: 21 },
  { id: 'requests', x: 4, y: 116, width: 272, height: 100, labelX: 8, labelY: 129 },
  { id: 'page', x: 4, y: 232, width: 272, height: 100, labelX: 8, labelY: 245 },
]

type Note = { id: string, x: number, y: number }

// 곁말은 자기 시나리오에서만 보인다. 세로형은 딸린 노드 바로 오른쪽(쿠키 칸이 붙었을 자리)에, 가로형은 딸린 노드 바로 아래에 둔다.
const scenarioNotes: Record<string, string[]> = {
  secure: ['http-none'],
  httponly: ['script-hidden'],
}

const notes: Note[] = [
  { id: 'http-none', x: 210, y: 196 },
  { id: 'script-hidden', x: 216, y: 272 },
]

// 가로형은 Set-Cookie 줄을 한 줄에 잇고, https 요청과 그 쿠키 칸 오른쪽에 http 요청을, 쿠키를 읽으려는 스크립트 오른쪽에 스크립트가 보낸 요청과 그 쿠키 칸을 둔다.
const wideNodes = [
  { id: 'set-name', x: 16, y: 28, width: 84 },
  { id: 'set-pair', x: 100, y: 28, width: 76 },
  { id: 'set-semi1', x: 176, y: 28, width: 20 },
  { id: 'set-secure', x: 196, y: 28, width: 52 },
  { id: 'set-semi2', x: 248, y: 28, width: 20 },
  { id: 'set-httponly', x: 268, y: 28, width: 64 },
  { id: 'https-request', x: 16, y: 104, width: 160 },
  { id: 'https-cookie', x: 176, y: 104, width: 76 },
  { id: 'http-request', x: 268, y: 104, width: 160 },
  { id: 'script-read', x: 16, y: 196, width: 152 },
  { id: 'script-request', x: 184, y: 196, width: 132 },
  { id: 'script-cookie', x: 316, y: 196, width: 76 },
]

const wideGroups = [
  { id: 'set', x: 8, y: 8, width: 424, height: 60, labelX: 12, labelY: 21 },
  { id: 'requests', x: 8, y: 84, width: 424, height: 76, labelX: 12, labelY: 97 },
  { id: 'page', x: 8, y: 176, width: 424, height: 76, labelX: 12, labelY: 189 },
]

const wideNotes: Note[] = [
  { id: 'http-none', x: 348, y: 152 },
  { id: 'script-hidden', x: 92, y: 244 },
]

// Secure: Secure 칸과, 같은 서버로 가는 https 요청(쿠키가 붙는다)·http 요청(쿠키가 없다)을 밝힌다.
// HttpOnly: HttpOnly 칸과, 쿠키를 읽으려는 스크립트·스크립트가 보낸 요청(쿠키가 붙는다)을 밝힌다.
export const secureHttpOnlyScenarios: DiagramScenario[] = [
  { id: 'secure', nodes: ['set-name', 'set-pair', 'set-secure', 'https-request', 'https-cookie', 'http-request'], paths: [] },
  { id: 'httponly', nodes: ['set-name', 'set-pair', 'set-httponly', 'script-read', 'script-request', 'script-cookie'], paths: [] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function SecureHttpOnlyDiagram() {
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
      scenarios={secureHttpOnlyScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 260' : '0 0 280 340'}>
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
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} textAnchor="middle" className="fill-muted" fontSize="9">
              {text.notes![note.id]}
            </text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
