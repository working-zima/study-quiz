import { useState } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['http-cookie'].diagrams['cookie-scope']

// 위에는 www.example.com이 보낸 Set-Cookie 줄을 헤더 이름·쿠키의 이름=값·쌍반점·속성 칸으로 나눠 빈틈없이 잇는다.
// 한 줄이 280 폭에 들지 않으므로 첫 쌍반점 뒤에서 아랫줄로 넘기고, 아랫줄은 조금 들여 쓴다.
// 아래에는 브라우저가 보내는 요청 셋을 서버 이름 칸과 경로 칸으로 나눠 위에서 아래로 쌓는다.
// 쿠키가 실리는 요청(shop.example.com의 /docs/guide)에만 경로 칸 뒤에 쿠키 lang=ko를 붙인다. 화살표는 없고, 노드는 모두 회색이다.
const nodes = [
  { id: 'set-name', x: 12, y: 28, width: 84 },
  { id: 'set-pair', x: 96, y: 28, width: 60 },
  { id: 'set-semi1', x: 156, y: 28, width: 20 },
  { id: 'set-domain', x: 40, y: 60, width: 128 },
  { id: 'set-semi2', x: 168, y: 60, width: 20 },
  { id: 'set-path', x: 188, y: 60, width: 80 },
  { id: 'shop-host', x: 12, y: 136, width: 116 },
  { id: 'shop-path', x: 128, y: 136, width: 84 },
  { id: 'shop-cookie', x: 212, y: 136, width: 60 },
  { id: 'org-host', x: 12, y: 190, width: 116 },
  { id: 'org-path', x: 128, y: 190, width: 84 },
  { id: 'blog-host', x: 12, y: 244, width: 116 },
  { id: 'blog-path', x: 128, y: 244, width: 84 },
]

const groups = [
  { id: 'set', x: 4, y: 8, width: 272, height: 92, labelX: 8, labelY: 21 },
  { id: 'requests', x: 4, y: 116, width: 272, height: 182, labelX: 8, labelY: 129 },
]

type Note = { id: string, x: number, y: number }

// 곁말은 자기 시나리오에서만 보인다. 세로형은 요청 줄 바로 아래 빈자리에, 가로형은 요청 줄 오른쪽에 둔다.
const scenarioNotes: Record<string, string[]> = {
  domain: ['shop-yes', 'org-no'],
  path: ['shop-yes', 'blog-no'],
}

const notes: Note[] = [
  { id: 'shop-yes', x: 214, y: 182 },
  { id: 'org-no', x: 214, y: 236 },
  { id: 'blog-no', x: 214, y: 290 },
]

// 가로형은 Set-Cookie 줄을 한 줄에 잇고, 요청 셋을 그 아래에 쌓는다.
const wideNodes = [
  { id: 'set-name', x: 16, y: 28, width: 84 },
  { id: 'set-pair', x: 100, y: 28, width: 60 },
  { id: 'set-semi1', x: 160, y: 28, width: 20 },
  { id: 'set-domain', x: 180, y: 28, width: 128 },
  { id: 'set-semi2', x: 308, y: 28, width: 20 },
  { id: 'set-path', x: 328, y: 28, width: 80 },
  { id: 'shop-host', x: 16, y: 104, width: 116 },
  { id: 'shop-path', x: 132, y: 104, width: 84 },
  { id: 'shop-cookie', x: 216, y: 104, width: 60 },
  { id: 'org-host', x: 16, y: 144, width: 116 },
  { id: 'org-path', x: 132, y: 144, width: 84 },
  { id: 'blog-host', x: 16, y: 184, width: 116 },
  { id: 'blog-path', x: 132, y: 184, width: 84 },
]

const wideGroups = [
  { id: 'set', x: 8, y: 8, width: 424, height: 60, labelX: 12, labelY: 21 },
  { id: 'requests', x: 8, y: 84, width: 424, height: 140, labelX: 12, labelY: 97 },
]

const wideNotes: Note[] = [
  { id: 'shop-yes', x: 354, y: 124 },
  { id: 'org-no', x: 354, y: 164 },
  { id: 'blog-no', x: 354, y: 204 },
]

// Domain: Domain 칸과, 서버 이름으로 갈리는 두 요청(shop.example.com·www.example.org)을 밝힌다.
// Path: Path 칸과, 경로로 갈리는 두 요청(shop.example.com의 /docs/guide·www.example.com의 /blog)을 밝힌다.
export const cookieScopeScenarios: DiagramScenario[] = [
  { id: 'domain', nodes: ['set-name', 'set-pair', 'set-domain', 'shop-host', 'shop-path', 'shop-cookie', 'org-host', 'org-path'], paths: [] },
  { id: 'path', nodes: ['set-name', 'set-pair', 'set-path', 'shop-host', 'shop-path', 'shop-cookie', 'blog-host', 'blog-path'], paths: [] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function CookieScopeDiagram() {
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
      scenarios={cookieScopeScenarios}
      active={active}
      onSelect={setActive}
    >
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 232' : '0 0 280 306'}>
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
