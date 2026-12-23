import { useState } from 'react'
import { visualsByTopicId } from '../../data/azure'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame, type DiagramScenario } from './DiagramFrame'

const text = visualsByTopicId['azure-network-protection'].diagrams['nsg-association']

// 서브넷을 가상 네트워크 안에 두고, 바깥의 NSG에서 연결 대상까지 점선을 긋는다.
const groups = [
  { id: 'vnet', x: 8, y: 60, width: 264, height: 204 },
  { id: 'subnet-web', x: 20, y: 88, width: 240, height: 78 },
  { id: 'subnet-db', x: 20, y: 178, width: 240, height: 74 },
]
const nodes = [
  { id: 'nsg-a', x: 104, y: 8, width: 72 },
  { id: 'vm-1', x: 57, y: 108, width: 64 },
  { id: 'vm-2', x: 159, y: 108, width: 64 },
  { id: 'vm-3', x: 32, y: 200, width: 64 },
  { id: 'nic-3', x: 115, y: 200, width: 124 },
  { id: 'nsg-b', x: 146, y: 276, width: 62 },
]
// 통신 방향이 아니라 연결 관계다. 화살표 없이 모든 시나리오에서 유지한다.
const paths: Record<string, string> = {
  'link-nsg-a': 'M140 40 V88',
  'link-nic': 'M96 216 H115',
  'link-nsg-b': 'M177 232 V276',
}
const notes = [
  { id: 'subnet-note', x: 140, y: 154 },
  { id: 'nic-note', x: 86, y: 246 },
]

// 가로형에서는 두 서브넷을 나란히 두고 각 NSG를 가상 네트워크 위에 놓는다.
const wideGroups = [
  { id: 'vnet', x: 8, y: 60, width: 424, height: 132 },
  { id: 'subnet-web', x: 20, y: 88, width: 172, height: 92 },
  { id: 'subnet-db', x: 204, y: 88, width: 216, height: 92 },
]
const wideNodes = [
  { id: 'nsg-a', x: 72, y: 8, width: 68 },
  { id: 'vm-1', x: 32, y: 112, width: 68 },
  { id: 'vm-2', x: 112, y: 112, width: 68 },
  { id: 'vm-3', x: 216, y: 112, width: 56 },
  { id: 'nic-3', x: 284, y: 112, width: 124 },
  { id: 'nsg-b', x: 316, y: 8, width: 60 },
]
const widePaths: Record<string, string> = {
  'link-nsg-a': 'M106 40 V88',
  'link-nic': 'M272 128 H284',
  'link-nsg-b': 'M346 112 V40',
}
const wideNotes = [
  { id: 'subnet-note', x: 106, y: 166 },
  { id: 'nic-note', x: 270, y: 166 },
]
const scenarioNote: Record<string, string> = { subnet: 'subnet-note', nic: 'nic-note' }

export const nsgAssociationScenarios: DiagramScenario[] = [
  { id: 'subnet', nodes: ['nsg-a', 'vm-1', 'vm-2'], paths: [] },
  { id: 'nic', nodes: ['nsg-b', 'nic-3', 'vm-3'], paths: [] },
].map((scenario) => {
  const wording = text.scenarios.find(({ id }) => id === scenario.id)!
  return { ...scenario, label: wording.label, caption: wording.caption }
})

export function NsgAssociationDiagram() {
  const [active, setActive] = useState<DiagramScenario | null>(null)
  const wide = useWideDiagram()
  const layoutGroups = wide ? wideGroups : groups
  const layoutNodes = wide ? wideNodes : nodes
  const layoutPaths = wide ? widePaths : paths
  const layoutNotes = wide ? wideNotes : notes
  const shownNotes = layoutNotes.filter((note) => active !== null && scenarioNote[active.id] === note.id)

  return (
    <DiagramFrame label={text.label} question={text.question} idleCaption={text.idleCaption} legend={text.legend} scenarios={nsgAssociationScenarios} active={active} onSelect={setActive}>
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 200' : '0 0 280 316'}>
          <g className="fill-none stroke-disabled" strokeWidth="1">
            {layoutGroups.map((group) => <rect key={group.id} data-group={group.id} x={group.x} y={group.y} width={group.width} height={group.height} rx="4" />)}
          </g>
          {layoutGroups.map((group) => (
            <text key={group.id} data-group-label={group.id} x={group.x + 10} y={group.y + 14} className="fill-muted" fontSize="9">{text.groups![group.id]}</text>
          ))}
          <g className="fill-none stroke-disabled" strokeWidth="1.5">
            {Object.entries(layoutPaths).map(([id, d]) => (
              <path key={id} data-link={id} d={d} strokeDasharray={id === 'link-nic' ? undefined : '4 3'} />
            ))}
          </g>
          {layoutNodes.map((node) => (
            <g key={node.id} data-node={node.id} opacity={active && !active.nodes.includes(node.id) ? 0.25 : 1}>
              <rect className="fill-panel stroke-disabled" x={node.x} y={node.y} width={node.width} height="32" rx="4" strokeWidth="1.5" />
              <text className="fill-title" x={node.x + node.width / 2} y={node.y + 16} dominantBaseline="central" textAnchor="middle" fontSize="10">{text.nodes[node.id]}</text>
            </g>
          ))}
          {shownNotes.map((note) => (
            <text key={note.id} data-note={note.id} x={note.x} y={note.y} textAnchor="middle" className="fill-muted" fontSize="9">{text.notes![note.id]}</text>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
