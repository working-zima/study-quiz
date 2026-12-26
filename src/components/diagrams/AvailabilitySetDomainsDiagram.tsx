import { visualsByTopicId } from '../../data/azure'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame } from './DiagramFrame'

const text = visualsByTopicId['azure-compute'].diagrams['availability-domains']

// VM 넷을 한 번씩만 그린다. 바깥 상자는 장애 도메인이고, A에는 서버 두 대의 VM 1·VM 4와 둘이 함께 쓰는 장비를 담는다.
// VM 카드 안의 이름표는 업데이트 도메인(함께 재시작할 수 있는 무리)이다 — X는 VM 1·VM 3, Y는 VM 2·VM 4.
// 세로형은 A를 위에, B·C를 아래에 나란히 두고, 가로형은 A를 왼쪽에, B·C를 오른쪽에 쌓는다.
// 선은 서버가 장비를 함께 쓴다는 뜻이다. 노드는 모두 회색이고 정적 도식이라 시나리오가 없다.
const CARD_HEIGHT = 52
const tagOf: Record<string, string> = { 'vm-1': 'tag-x', 'vm-3': 'tag-x', 'vm-2': 'tag-y', 'vm-4': 'tag-y' }

const groups = [
  { id: 'fd-a', x: 12, y: 4, width: 256, height: 156 },
  { id: 'fd-b', x: 12, y: 168, width: 124, height: 80 },
  { id: 'fd-c', x: 144, y: 168, width: 124, height: 80 },
]
const vmNodes = [
  { id: 'vm-1', x: 32, y: 48, width: 96 },
  { id: 'vm-4', x: 152, y: 48, width: 96 },
  { id: 'vm-2', x: 26, y: 188, width: 96 },
  { id: 'vm-3', x: 158, y: 188, width: 96 },
]
const equipmentNode = { x: 32, y: 116, width: 216 }
// 서버 이름은 장애 도메인 A의 VM 바로 위에 둔다.
const notes = [
  { id: 'server-1', x: 80, y: 40 },
  { id: 'server-2', x: 200, y: 40 },
]

const wideGroups = [
  { id: 'fd-a', x: 4, y: 4, width: 232, height: 168 },
  { id: 'fd-b', x: 244, y: 4, width: 192, height: 80 },
  { id: 'fd-c', x: 244, y: 92, width: 192, height: 80 },
]
const wideVmNodes = [
  { id: 'vm-1', x: 18, y: 48, width: 96 },
  { id: 'vm-4', x: 126, y: 48, width: 96 },
  { id: 'vm-2', x: 292, y: 28, width: 96 },
  { id: 'vm-3', x: 292, y: 116, width: 96 },
]
const wideEquipmentNode = { x: 18, y: 116, width: 204 }
const wideNotes = [
  { id: 'server-1', x: 66, y: 40 },
  { id: 'server-2', x: 174, y: 40 },
]

function noop() {}

export function AvailabilitySetDomainsDiagram() {
  const wide = useWideDiagram()
  const layoutGroups = wide ? wideGroups : groups
  const layoutVms = wide ? wideVmNodes : vmNodes
  const equipment = wide ? wideEquipmentNode : equipmentNode
  const layoutNotes = wide ? wideNotes : notes
  const links = layoutVms.filter(({ id }) => id === 'vm-1' || id === 'vm-4')

  return (
    <DiagramFrame label={text.label} question={text.question} idleCaption={text.idleCaption} legend={text.legend} active={null} onSelect={noop}>
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 176' : '0 0 280 256'}>
          <g className="fill-none stroke-disabled" strokeWidth="1">
            {layoutGroups.map((group) => (
              <rect key={group.id} data-group={group.id} x={group.x} y={group.y} width={group.width} height={group.height} rx="4" />
            ))}
          </g>
          {layoutGroups.map((group) => (
            <text key={group.id} data-group-label={group.id} x={group.x + 10} y={group.y + 14} className="fill-muted" fontSize="9">
              {text.groups?.[group.id]}
            </text>
          ))}

          <g className="stroke-disabled" strokeWidth="1.5">
            {links.map((node) => (
              <line key={node.id} data-link={node.id} x1={node.x + node.width / 2} y1={node.y + CARD_HEIGHT} x2={node.x + node.width / 2} y2={equipment.y} />
            ))}
          </g>

          {layoutVms.map((node) => (
            <g key={node.id} data-node={node.id}>
              <rect className="fill-panel stroke-disabled" x={node.x} y={node.y} width={node.width} height={CARD_HEIGHT} rx="4" strokeWidth="1.5" />
              <text className="fill-title" x={node.x + node.width / 2} y={node.y + 16} dominantBaseline="central" textAnchor="middle" fontSize="10">
                {text.nodes[node.id]}
              </text>
              <g data-tag={tagOf[node.id]}>
                <rect className="fill-none stroke-disabled" x={node.x + 8} y={node.y + 26} width={node.width - 16} height="18" rx="9" strokeDasharray="3 2" strokeWidth="1" />
                <text className="fill-muted" x={node.x + node.width / 2} y={node.y + 35} dominantBaseline="central" textAnchor="middle" fontSize="9">
                  {text.notes![tagOf[node.id]]}
                </text>
              </g>
            </g>
          ))}
          <g data-node="equipment">
            <rect className="fill-panel stroke-disabled" x={equipment.x} y={equipment.y} width={equipment.width} height="32" rx="4" strokeWidth="1.5" />
            <text className="fill-title" x={equipment.x + equipment.width / 2} y={equipment.y + 16} dominantBaseline="central" textAnchor="middle" fontSize="10">
              {text.nodes.equipment}
            </text>
          </g>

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
