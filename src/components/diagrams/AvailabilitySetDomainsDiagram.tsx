import { visualsByTopicId } from '../../data/azure'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame } from './DiagramFrame'

const text = visualsByTopicId['azure-compute'].diagrams['availability-domains']

// 가장 바깥 상자는 가용성 집합이다. 그 안의 세로 칸(실선)은 장애 도메인, 가로 띠(점선)는 업데이트 도메인이고,
// VM은 자기 칸과 자기 띠가 만나는 자리에 한 번씩만 있다. 노드는 모두 회색이고 정적 도식이라 시나리오가 없다.
const columns = ['fd-a', 'fd-b', 'fd-c']
const rows = [
  { id: 'ud-x', y: 48 },
  { id: 'ud-y', y: 108 },
]
const vms = [
  { id: 'vm-1', column: 0, row: 0 },
  { id: 'vm-2', column: 1, row: 1 },
  { id: 'vm-3', column: 2, row: 0 },
  { id: 'vm-4', column: 0, row: 1 },
]

// 두 배치는 같은 격자이고 가로 치수만 다르다. 띠의 이름은 첫 칸 왼쪽에 둔다.
const narrow = { viewWidth: 280, bandX: 5, bandWidth: 271, labelX: 28.5, columnX: 52, columnWidth: 72, columnStep: 75, vmWidth: 54 }
const wideLayout = { viewWidth: 440, bandX: 8, bandWidth: 424, labelX: 36, columnX: 66, columnWidth: 118, columnStep: 122, vmWidth: 80 }

function noop() {}

export function AvailabilitySetDomainsDiagram() {
  const wide = useWideDiagram()
  const layout = wide ? wideLayout : narrow
  const columnX = (index: number) => layout.columnX + index * layout.columnStep
  const columnCenter = (index: number) => columnX(index) + layout.columnWidth / 2

  return (
    <DiagramFrame label={text.label} question={text.question} idleCaption={text.idleCaption} legend={text.legend} active={null} onSelect={noop}>
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={`0 0 ${layout.viewWidth} 192`}>
          {/* notebook.css가 이 묶음을 점선으로 물려주므로 실선은 상자마다 직접 정한다. 바탕을 칠한 띠를 먼저 그려 칸의 선이 가리지 않는다. */}
          <g className="fill-none stroke-disabled" strokeWidth="1">
            {rows.map((row) => (
              <rect key={row.id} className="fill-panel" data-group={row.id} x={layout.bandX} y={row.y} width={layout.bandWidth} height="52" rx="4" strokeDasharray="4 3" strokeWidth="1.5" />
            ))}
            <rect data-group="availability-set" x="2" y="2" width={layout.viewWidth - 4} height="188" rx="4" strokeDasharray="none" strokeWidth="1.5" />
            {columns.map((id, index) => (
              <rect key={id} data-group={id} x={columnX(index)} y="24" width={layout.columnWidth} height="160" rx="4" strokeDasharray="none" />
            ))}
          </g>

          <g className="fill-muted" fontSize="9">
            <text data-group-label="availability-set" x="10" y="16">{text.groups!['availability-set']}</text>
            {columns.map((id, index) => (
              <text key={id} data-group-label={id} x={columnCenter(index)} y="38" textAnchor="middle">{text.groups![id]}</text>
            ))}
            {columns.map((id, index) => (
              <text key={id} data-note={`${id}-power`} x={columnCenter(index)} y="176" textAnchor="middle">{text.notes![`${id}-power`]}</text>
            ))}
            {/* 「업데이트 도메인 X」는 칸 왼쪽의 좁은 자리에 두 줄로 쓴다. */}
            {rows.map((row) => {
              const [first, ...rest] = text.groups![row.id].split(' ')
              return [first, rest.join(' ')].map((line, index) => (
                <text key={`${row.id}-${index}`} data-group-label={row.id} x={layout.labelX} y={row.y + 22 + index * 15} textAnchor="middle">{line}</text>
              ))
            })}
          </g>

          {vms.map((vm) => {
            const y = rows[vm.row].y + 10
            return (
              <g key={vm.id} data-node={vm.id}>
                <rect className="fill-panel stroke-disabled" x={columnCenter(vm.column) - layout.vmWidth / 2} y={y} width={layout.vmWidth} height="32" rx="4" strokeWidth="1.5" />
                <text className="fill-title" x={columnCenter(vm.column)} y={y + 16} dominantBaseline="central" textAnchor="middle" fontSize="10">
                  {text.nodes[vm.id]}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </DiagramFrame>
  )
}
