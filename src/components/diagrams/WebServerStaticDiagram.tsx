import { useId } from 'react'
import { visualsByTopicId } from '../../data/network'
import { useWideDiagram } from '../../hooks/useWideDiagram'
import { DiagramFrame } from './DiagramFrame'

const text = visualsByTopicId['uri-web-server'].diagrams['web-server-static']

// 정지 그림이다. 왼쪽에 브라우저, 오른쪽에 웹 서버 기둥(그룹 박스)을 세우고, 웹 서버 기둥 안에 「저장해 둔 파일」 묶음을 둔다.
// 브라우저가 보낸 요청은 웹 서버의 「파일을 찾는다」로 가고, 웹 서버는 저장해 둔 파일 가운데서 logo.png를 찾는다.
// 찾은 파일에서 나온 화살표가 브라우저 기둥의 「그림 파일 그대로」로 가서, 저장해 둔 파일이 바뀌지 않고 그대로 응답이 된다는 것을 보인다.
// 본문이 이 차례 하나만 말하므로 시나리오를 두지 않는다. 노드는 모두 회색이다.
const nodes = [
  { id: 'request', x: 8, y: 32, width: 144 },
  { id: 'find', x: 172, y: 80, width: 96 },
  { id: 'file', x: 184, y: 136, width: 72 },
  { id: 'response', x: 8, y: 136, width: 144 },
]

// 「저장해 둔 파일」의 라벨은 묶음 아래쪽에 두어, 「파일을 찾는다」에서 내려오는 화살표가 라벨을 지나지 않게 한다.
const groups = [
  { id: 'browser', x: 4, y: 8, width: 152, height: 196, labelX: 8, labelY: 21 },
  { id: 'server', x: 164, y: 8, width: 112, height: 196, labelX: 168, labelY: 21 },
  { id: 'files', x: 170, y: 128, width: 100, height: 68, labelX: 174, labelY: 190 },
]

const paths: Record<string, string> = {
  'request-find': 'M152 48 H220 V80',
  'find-file': 'M220 112 V136',
  'file-response': 'M184 152 H152',
}

// 가로형은 요청·찾기·파일을 한 줄에 나란히 두고, 응답을 브라우저 기둥의 다음 줄에 둔다. 「저장해 둔 파일」의 라벨은 묶음 위쪽에 둔다.
const wideNodes = [
  { id: 'request', x: 24, y: 44, width: 144 },
  { id: 'find', x: 240, y: 44, width: 96 },
  { id: 'file', x: 350, y: 44, width: 72 },
  { id: 'response', x: 24, y: 104, width: 144 },
]

const wideGroups = [
  { id: 'browser', x: 8, y: 8, width: 176, height: 136, labelX: 12, labelY: 21 },
  { id: 'server', x: 232, y: 8, width: 200, height: 136, labelX: 236, labelY: 21 },
  { id: 'files', x: 344, y: 24, width: 84, height: 64, labelX: 348, labelY: 37 },
]

const widePaths: Record<string, string> = {
  'request-find': 'M168 60 H240',
  'find-file': 'M336 60 H350',
  'file-response': 'M386 76 V120 H168',
}

const noop = () => {}

export function WebServerStaticDiagram() {
  const arrowId = `${useId()}-web-server-static-arrow`
  const wide = useWideDiagram()
  const layoutNodes = wide ? wideNodes : nodes
  const layoutGroups = wide ? wideGroups : groups
  const layoutPaths = wide ? widePaths : paths

  return (
    <DiagramFrame label={text.label} question={text.question} idleCaption={text.idleCaption} legend={text.legend} active={null} onSelect={noop}>
      <div className={wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0'}>
        <svg aria-label={text.svgLabel} className="block h-auto w-full" role="img" viewBox={wide ? '0 0 440 152' : '0 0 280 212'}>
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

          {Object.entries(layoutPaths).map(([id, d]) => (
            <path
              key={id}
              data-path={id}
              d={d}
              className="fill-none stroke-title"
              strokeWidth="2"
              strokeLinejoin="round"
              markerEnd={`url(#${arrowId})`}
            />
          ))}

          {layoutNodes.map((node) => (
            <g key={node.id} data-node={node.id}>
              <rect className="fill-panel stroke-disabled" x={node.x} y={node.y} width={node.width} height="32" rx="4" strokeWidth="1.5" />
              <text className="fill-title" x={node.x + node.width / 2} y={node.y + 16} dominantBaseline="central" textAnchor="middle" fontSize="10">
                {text.nodes[node.id]}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </DiagramFrame>
  )
}
