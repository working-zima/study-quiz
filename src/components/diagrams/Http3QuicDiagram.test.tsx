import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { Http3QuicDiagram, http3QuicScenarios } from './Http3QuicDiagram'

const topicId = 'http-basics'
const anchorConceptId = `${topicId}.http3`
const labels: Record<string, string> = {
  'h2-l-http': 'HTTP/2',
  'h2-l-tcp': 'TCP',
  'h2-a': '그림 a 스트림',
  'h2-b': '그림 b 스트림',
  'h2-wait': 'TCP 재전송 기다림',
  'h3-l-http': 'HTTP/3',
  'h3-l-quic': 'QUIC',
  'h3-l-udp': 'UDP',
  'h3-a': '그림 a 스트림',
  'h3-b': '그림 b 스트림',
  'h3-wait': '재전송 기다림',
  'h3-done': '먼저 끝남',
}
const groupLabels: Record<string, string> = { 'over-tcp': 'HTTP/2 연결', 'over-quic': 'HTTP/3 연결' }
const noteLabels: Record<string, string> = {
  'h2-note': '두 스트림 모두 기다린다',
  'h2-lost': '사라짐',
  'h3-note': '그림 a의 스트림만 기다린다',
  'h3-lost': '사라짐',
}
const noteScenarios: Record<string, string[]> = { 'h2-note': ['over-tcp'], 'h2-lost': ['over-tcp'], 'h3-note': ['over-quic'], 'h3-lost': ['over-quic'] }
// 곁말은 모두 자기 시나리오의 연결 박스 안에 놓인다.
const noteGroups: Record<string, string[]> = { 'h2-note': ['over-tcp'], 'h2-lost': ['over-tcp'], 'h3-note': ['over-quic'], 'h3-lost': ['over-quic'] }
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const members: Record<string, string[]> = {
  'over-tcp': nodeIds.filter((id) => id.startsWith('h2-')),
  'over-quic': nodeIds.filter((id) => id.startsWith('h3-')),
}
// 박스마다 왼쪽 칸에 위 층부터 차례로 쌓은 층 칸.
const layers: Record<string, string[]> = {
  'over-tcp': ['h2-l-http', 'h2-l-tcp'],
  'over-quic': ['h3-l-http', 'h3-l-quic', 'h3-l-udp'],
}
const streams: Record<string, string[]> = { 'over-tcp': ['h2-a', 'h2-b'], 'over-quic': ['h3-a', 'h3-b'] }

const tallPaths: Record<string, string> = {
  'h2-a-lost': 'M122 60 V84',
  'h2-b-wait': 'M222 60 V108',
  'h3-a-lost': 'M122 220 V244',
  'h3-b-done': 'M222 220 V268',
}
const widePaths: Record<string, string> = {
  'h2-a-lost': 'M182 60 V84',
  'h2-b-wait': 'M346 60 V108',
  'h3-a-lost': 'M182 220 V244',
  'h3-b-done': 'M346 220 V268',
}
// 화살표마다 출발 노드와 향하는 노드. 끊긴 화살표(사라진 패킷)는 향하는 노드에 닿지 않고 그 위에서 끝난다.
const ends: Record<string, [string, string]> = {
  'h2-a-lost': ['h2-a', 'h2-wait'],
  'h2-b-wait': ['h2-b', 'h2-wait'],
  'h3-a-lost': ['h3-a', 'h3-wait'],
  'h3-b-done': ['h3-b', 'h3-done'],
}
const lostPaths = ['h2-a-lost', 'h3-a-lost']
const lostNote: Record<string, string> = { 'h2-a-lost': 'h2-lost', 'h3-a-lost': 'h3-lost' }

const question = '패킷 하나를 잃으면 다른 응답도 멈출까?'
const figureName = '브라우저가 서버 www.example.com과 맺은 연결 하나로 그림 a와 그림 b를 받는 중에 그림 a의 데이터를 담은 패킷 하나가 사라질 때, HTTP/2와 HTTP/3에서 어느 스트림이 재전송을 기다리는지 견주는 도식'
const svgName = '위 HTTP/2 연결 박스에는 HTTP/2와 TCP를 쌓은 칸 옆에 그림 a 스트림과 그림 b 스트림이 있고, 두 스트림 아래에 TCP 재전송 기다림이 있다. 아래 HTTP/3 연결 박스에는 HTTP/3, QUIC, UDP를 쌓은 칸 옆에 그림 a 스트림과 그림 b 스트림이 있고, 그림 a 스트림 아래에 재전송 기다림이, 그림 b 스트림 아래에 먼저 끝남이 있는 그림'
const idleCaption = '브라우저가 서버 www.example.com과 맺은 연결 하나로 그림 a와 그림 b를 함께 받는 중에, 그림 a의 데이터만 담고 있던 패킷 하나가 오는 길에 사라진다. 버튼을 고르면 HTTP/2와 HTTP/3에서 어느 스트림이 그 데이터의 재전송을 기다리는지 볼 수 있다.'
const legend = '박스 하나가 브라우저와 서버 사이의 연결 하나다. 왼쪽 칸은 그 연결의 층으로, 위 층이 아래 층 위에서 동작한다. 오른쪽 위 노드는 그림 하나를 나르는 스트림이고, 화살표는 그 그림의 데이터가 브라우저 쪽에서 어떻게 되는지를 잇는다. 아래 노드에 닿지 않고 끊긴 화살표는 오는 길에 사라진 패킷이다.'
const expectedScenarios = [
  {
    id: 'over-tcp', label: 'HTTP/2',
    nodes: members['over-tcp'],
    paths: ['h2-a-lost', 'h2-b-wait'],
    caption: 'HTTP/2는 TCP 연결 하나 위에서 스트림 여럿을 주고받는다. 그림 a의 데이터를 담은 패킷이 사라지면, TCP는 그 데이터를 다시 받을 때까지 뒤에 닿은 그림 b의 데이터도 브라우저에 넘기지 않는다. 잃은 것은 그림 a의 데이터인데 두 스트림이 모두 재전송을 기다린다.',
  },
  {
    id: 'over-quic', label: 'HTTP/3',
    nodes: members['over-quic'],
    paths: ['h3-a-lost', 'h3-b-done'],
    caption: 'HTTP/3은 UDP 위의 QUIC에서 스트림 여럿을 주고받는다. 그림 a의 데이터를 담은 패킷이 사라지면, QUIC은 그 데이터를 그림 a의 스트림으로 다시 보내고 그림 b의 데이터는 기다리지 않고 브라우저에 넘긴다. 그래서 그림 b는 그림 a보다 먼저 받기를 끝낼 수 있다.',
  },
]

const svg = () => screen.getByRole('img', { name: svgName })
const select = async (label: string) => { await act(async () => { await userEvent.click(screen.getByRole('button', { name: label })) }) }

function readBox(rect: Element, id = ''): SvgBox {
  return {
    id,
    x: Number(rect.getAttribute('x')), y: Number(rect.getAttribute('y')),
    width: Number(rect.getAttribute('width')), height: Number(rect.getAttribute('height')),
  }
}

const nodeBox = (id: string) => readBox(svg().querySelector(`[data-node="${id}"] rect`)!, id)
const groupBox = (id: string) => readBox(svg().querySelector(`[data-group="${id}"]`)!, id)
const label = (id: string) => svg().querySelector(`[data-node="${id}"] text`)!.textContent!
const note = (id: string) => svg().querySelector(`[data-note="${id}"]`)
const isBright = (id: string) => svg().querySelector(`[data-node="${id}"]`)!.getAttribute('opacity') === '1'
const shownPaths = () => Array.from(svg().querySelectorAll('[data-path]'), (path) => path.getAttribute('data-path')!)
const shownNotes = () => Array.from(svg().querySelectorAll('[data-note]'), (item) => item.getAttribute('data-note')!)

function overlaps(a: SvgBox, b: SvgBox) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
}

function contains(outer: SvgBox, inner: SvgBox) {
  return inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height
}

// 글자 크기 9인 글자가 차지하는 상자. 반각 글자가 화면에서 더 넓게 그려지는 것을 생각해 폭을 1.15배로 잡는다.
function textBox(text: Element, id: string): SvgBox {
  const x = Number(text.getAttribute('x'))
  const y = Number(text.getAttribute('y'))
  const width = estimateTextWidth(text.textContent!, 9) * 1.15
  const anchor = text.getAttribute('text-anchor')
  const left = anchor === 'end' ? x - width : anchor === 'middle' ? x - width / 2 : x
  return { id, x: left, y: y - 9, width, height: 9 }
}

type Segment = { x1: number, y1: number, x2: number, y2: number }

// 직교 경로를 선분 목록으로 편다. M/H/V만 나온다.
function segments(d: string) {
  const result: Segment[] = []
  let x = 0
  let y = 0
  for (const [, command, first, second] of d.matchAll(/([MHV])(-?\d+)(?: (-?\d+))?/gu)) {
    if (command === 'M') { x = Number(first); y = Number(second); continue }
    const next = command === 'H' ? { x: Number(first), y } : { x, y: Number(first) }
    result.push({ x1: x, y1: y, x2: next.x, y2: next.y })
    x = next.x
    y = next.y
  }
  return result
}

// 선분이 상자 안쪽을 지나는가. 변에 닿기만 하는 것은 세지 않는다.
function crossesInside(segment: Segment, box: SvgBox) {
  const left = Math.min(segment.x1, segment.x2)
  const right = Math.max(segment.x1, segment.x2)
  const top = Math.min(segment.y1, segment.y2)
  const bottom = Math.max(segment.y1, segment.y2)
  if (top === bottom) return top > box.y && top < box.y + box.height && Math.min(right, box.x + box.width) > Math.max(left, box.x)
  return left > box.x && left < box.x + box.width && Math.min(bottom, box.y + box.height) > Math.max(top, box.y)
}

// 선분이 상자에 닿는가. 변에 닿는 것도 센다.
function touches(segment: Segment, box: SvgBox) {
  const left = Math.min(segment.x1, segment.x2)
  const right = Math.max(segment.x1, segment.x2)
  const top = Math.min(segment.y1, segment.y2)
  const bottom = Math.max(segment.y1, segment.y2)
  return left <= box.x + box.width && right >= box.x && top <= box.y + box.height && bottom >= box.y
}

// 두 선분이 같은 직선 위에 있고 길이가 있는 구간을 함께 쓰는가.
function collinearOverlap(a: Segment, b: Segment) {
  const shared = (a1: number, a2: number, b1: number, b2: number) => Math.min(Math.max(a1, a2), Math.max(b1, b2)) - Math.max(Math.min(a1, a2), Math.min(b1, b2)) > 0
  if (a.x1 === a.x2 && b.x1 === b.x2 && a.x1 === b.x1) return shared(a.y1, a.y2, b.y1, b.y2)
  if (a.y1 === a.y2 && b.y1 === b.y2 && a.y1 === b.y1) return shared(a.x1, a.x2, b.x1, b.x2)
  return false
}

function onEdge(x: number, y: number, box: SvgBox) {
  const insideX = x >= box.x && x <= box.x + box.width
  const insideY = y >= box.y && y <= box.y + box.height
  return ((x === box.x || x === box.x + box.width) && insideY) || ((y === box.y || y === box.y + box.height) && insideX)
}

function lineEnds(d: string) {
  const list = segments(d)
  return { start: { x: list[0].x1, y: list[0].y1 }, end: { x: list[list.length - 1].x2, y: list[list.length - 1].y2 } }
}

const endAt = (point: { x: number, y: number }) => nodeIds.find((id) => onEdge(point.x, point.y, nodeBox(id)))
// 끊긴 화살표가 향하는 노드: 끝점 바로 아래에서 가장 가까운 노드.
const below = (point: { x: number, y: number }) => nodeIds
  .filter((id) => nodeBox(id).x <= point.x && point.x <= nodeBox(id).x + nodeBox(id).width && nodeBox(id).y > point.y)
  .sort((a, b) => nodeBox(a).y - nodeBox(b).y)[0]
const headsTo = (d: string) => { const { end } = lineEnds(d); return endAt(end) ?? below(end) }
const groupLabelBox = (id: string) => textBox(svg().querySelector(`[data-group-label="${id}"]`)!, `${id}-label`)

function mockMatchMedia(matches: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>()
  const mediaQuery = {
    matches,
    media: WIDE_DIAGRAM_QUERY,
    addEventListener: vi.fn((type: string, listener: (event: MediaQueryListEvent) => void) => {
      if (type === 'change') listeners.add(listener)
    }),
    removeEventListener: vi.fn((type: string, listener: (event: MediaQueryListEvent) => void) => {
      if (type === 'change') listeners.delete(listener)
    }),
  }
  vi.stubGlobal('matchMedia', vi.fn(() => mediaQuery))
  return (nextMatches: boolean) => {
    mediaQuery.matches = nextMatches
    act(() => listeners.forEach((listener) => listener(Object.assign(new Event('change'), { matches: nextMatches, media: mediaQuery.media }) as MediaQueryListEvent)))
  }
}

function layoutTests(wide: boolean) {
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 316] : [0, 0, 280, 316]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<Http3QuicDiagram />)
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(svg()).toHaveAttribute('viewBox', viewBox.join(' '))
    expect(svg().parentElement).toHaveAttribute('class', wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0')
    const title = screen.getByText(question)
    expect(title.tagName).toBe('P')
    expect(title).toHaveClass('text-sm', 'text-title')
    expect(title.compareDocumentPosition(screen.getByRole('button', { name: '전체' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('처음에는 노드가 모두 선명하고 화살표와 곁말 없이 선택 안내가 나온다', () => {
    const { container } = render(<Http3QuicDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<Http3QuicDiagram />)
    await select(scenario.label)
    for (const id of nodeIds) expect(svg().querySelector(`[data-node="${id}"]`), id).toHaveAttribute('opacity', scenario.nodes.includes(id) ? '1' : '0.25')
    expect(shownNotes()).toEqual(Object.keys(noteScenarios).filter((id) => noteScenarios[id].includes(scenario.id)))
    for (const id of shownNotes()) expect(note(id)!.textContent).toBe(noteLabels[id])
    expect(shownPaths()).toEqual(scenario.paths)
    for (const path of svg().querySelectorAll('[data-path]')) {
      expect(path).toHaveAttribute('d', paths[path.getAttribute('data-path')!])
      expect(path).toHaveAttribute('stroke-width', '2')
      expect(path).toHaveClass('stroke-title')
      expect(path).toHaveAttribute('marker-end', `url(#${svg().querySelector('marker')!.id})`)
      expect(path.closest('[opacity]')).toBeNull()
    }
    for (const id of groupIds) expect(svg().querySelector(`[data-group="${id}"]`)!.closest('[opacity]'), id).toBeNull()
    expect(container.querySelector('figcaption')!.textContent).toBe(scenario.caption)
    expect(container.querySelector('figcaption')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('button', { name: scenario.label })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'false')
  })

  it(`모든 rect가 ${viewBox[2]}×${viewBox[3]} 안에 있고 라벨·곁말·그룹 라벨이 자리에 들어간다`, async () => {
    render(<Http3QuicDiagram />)
    const boxes = Array.from(svg().querySelectorAll('rect'), (rect) => readBox(rect))
    expect(boxes).toHaveLength(nodeIds.length + groupIds.length)
    expect(boxesOutsideViewBox(boxes, viewBox)).toEqual([])
    for (const id of nodeIds) {
      expect(label(id)).toBe(labels[id])
      expect(svg().querySelector(`[data-node="${id}"] text`)).toHaveAttribute('font-size', '10')
      expect(nodeBox(id).height).toBe(32)
      expect(svg().querySelector(`[data-node="${id}"] rect`)).toHaveClass('stroke-disabled')
      expect(estimateTextWidth(label(id), 10) * 1.15 + 12, id).toBeLessThanOrEqual(nodeBox(id).width)
      for (const group of groupIds) {
        const inside = members[group].includes(id)
        expect(contains(groupBox(group), nodeBox(id)), `${id} ⊂ ${group}`).toBe(inside)
        if (!inside) expect(overlaps(groupBox(group), nodeBox(id)), `${id}는 ${group} 박스 밖`).toBe(false)
      }
      for (const other of nodeIds.filter((item) => item !== id)) expect(overlaps(nodeBox(id), nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
    }
    for (const a of groupIds) for (const b of groupIds.filter((other) => other !== a)) expect(overlaps(groupBox(a), groupBox(b)), `${a} ↔ ${b}`).toBe(false)
    const groupTexts = groupIds.map((id) => {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      for (const node of nodeIds) expect(overlaps(box, nodeBox(node)), `${id} 라벨 ↔ ${node}`).toBe(false)
      return box
    })
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      const noteTexts = shownNotes().map((id) => {
        const element = note(id)!
        expect(element).toHaveAttribute('font-size', '9')
        expect(element).toHaveClass('fill-muted')
        return textBox(element, id)
      })
      const texts = [...noteTexts, ...groupTexts]
      for (const box of texts) {
        expect(box.x, box.id).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width, box.id).toBeLessThanOrEqual(viewBox[2])
        expect(box.y, box.id).toBeGreaterThanOrEqual(0)
        expect(box.y + box.height, box.id).toBeLessThanOrEqual(viewBox[3])
        for (const id of nodeIds) expect(overlaps(box, nodeBox(id)), `${box.id} ↔ ${id}`).toBe(false)
        for (const d of Object.values(paths)) {
          for (const segment of segments(d)) expect(touches(segment, box), `${box.id} ↔ 선`).toBe(false)
        }
      }
      // 곁말은 자기 연결 박스 안에 놓이고, 가까운 노드와 위아래로 4 이상 떨어진다.
      for (const box of noteTexts) {
        expect(groupIds.filter((id) => contains(groupBox(id), box)), box.id).toEqual(noteGroups[box.id])
        for (const id of nodeIds) {
          const node = nodeBox(id)
          const sideBySide = box.x + box.width <= node.x || node.x + node.width <= box.x
          if (!sideBySide) expect(box.y >= node.y + node.height + 4 || box.y + box.height + 4 <= node.y, `${box.id} ↔ ${id}`).toBe(true)
        }
      }
      for (let i = 0; i < texts.length; i += 1) {
        for (const other of texts.slice(i + 1)) expect(overlaps(texts[i], other), `${texts[i].id} ↔ ${other.id}`).toBe(false)
      }
    }
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  it('화살표는 스트림 노드의 변에서 나가 아래 노드의 변에 닿고, 끊긴 화살표만 아래 노드 위에서 끝나며, 어떤 선분도 노드 안이나 그룹 라벨을 지나지 않는다', () => {
    render(<Http3QuicDiagram />)
    expect(new Set(Object.keys(paths))).toEqual(new Set(Object.keys(ends)))
    for (const [id, d] of Object.entries(paths)) {
      for (const segment of segments(d)) {
        for (const node of nodeIds) expect(crossesInside(segment, nodeBox(node)), `${id} ↔ ${node}`).toBe(false)
        for (const group of groupIds) expect(touches(segment, groupLabelBox(group)), `${id} ↔ ${group} 라벨`).toBe(false)
      }
      const { start, end } = lineEnds(d)
      expect(endAt(start), `${id} 시작`).toBe(ends[id][0])
      if (lostPaths.includes(id)) {
        // 끊긴 화살표는 어느 노드의 변에도 닿지 않고, 향하는 노드 위 16 이상에서 끝난다.
        expect(endAt(end), `${id} 끝`).toBeUndefined()
        expect(below(end), `${id} 향하는 노드`).toBe(ends[id][1])
        expect(nodeBox(ends[id][1]).y - end.y, id).toBeGreaterThanOrEqual(16)
      } else {
        expect(endAt(end), `${id} 끝`).toBe(ends[id][1])
      }
    }
    const ids = Object.keys(paths)
    for (const a of ids) for (const b of ids.filter((other) => other !== a)) {
      for (const sa of segments(paths[a])) for (const sb of segments(paths[b])) expect(collinearOverlap(sa, sb), `${a} ↔ ${b}`).toBe(false)
    }
  })

  // 요점: HTTP/3에서 선명한 층 칸에는 TCP가 없고 QUIC·UDP가 있다. HTTP/2에서는 두 스트림이 모두 「기다림」 노드 하나로 이어지고,
  // HTTP/3에서는 「기다림」으로 이어지는 스트림이 하나(사라진 패킷의 그림 a)뿐이며 다른 스트림은 「먼저 끝남」으로 간다.
  // 사라진 패킷은 그림 a 스트림에서 나와 끊긴 화살표이고, 그 끝 바로 옆에 「사라짐」 곁말이 있다.
  it('HTTP/2에서는 두 스트림이 모두 재전송을 기다리고, HTTP/3에서는 TCP 없이 QUIC·UDP 위에서 사라진 패킷의 스트림만 기다린다', async () => {
    render(<Http3QuicDiagram />)
    const brightLayers = () => nodeIds.filter((id) => id.includes('-l-') && isBright(id)).map(label)
    const waitingStreams = () => shownPaths().filter((id) => label(headsTo(paths[id])!).includes('기다림')).map((id) => ends[id][0])

    for (const scenario of expectedScenarios) {
      // 층 칸은 위 층부터 틈 없이 쌓여 있다.
      const stack = layers[scenario.id]
      for (let i = 1; i < stack.length; i += 1) {
        expect(nodeBox(stack[i]).y, stack[i]).toBe(nodeBox(stack[i - 1]).y + 32)
        expect(nodeBox(stack[i]).x, stack[i]).toBe(nodeBox(stack[i - 1]).x)
      }
      // 층 칸은 스트림 노드의 왼쪽에 있다.
      for (const layer of stack) for (const stream of streams[scenario.id]) expect(nodeBox(layer).x + nodeBox(layer).width, `${layer} ↔ ${stream}`).toBeLessThan(nodeBox(stream).x)
    }

    await select('HTTP/2')
    expect(brightLayers()).toEqual(['HTTP/2', 'TCP'])
    expect(waitingStreams()).toEqual(['h2-a', 'h2-b'])
    expect(new Set(shownPaths().map((id) => headsTo(paths[id])))).toEqual(new Set(['h2-wait']))
    expect(label('h2-wait')).toContain('TCP')

    await select('HTTP/3')
    expect(brightLayers()).toEqual(['HTTP/3', 'QUIC', 'UDP'])
    expect(brightLayers()).not.toContain('TCP')
    expect(waitingStreams()).toEqual(['h3-a'])
    expect(headsTo(paths['h3-b-done'])).toBe('h3-done')
    expect(label('h3-done')).not.toContain('기다림')
    expect(nodeIds.filter(isBright).some((id) => label(id).includes('TCP'))).toBe(false)

    // 끊긴 화살표는 그림 a 스트림에서 나오고, 그 끝 오른쪽에 「사라짐」이 붙는다.
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      const lost = shownPaths().filter((id) => lostPaths.includes(id))
      expect(lost, scenario.id).toHaveLength(1)
      expect(label(ends[lost[0]][0])).toBe('그림 a 스트림')
      const { start, end } = lineEnds(paths[lost[0]])
      const box = textBox(note(lostNote[lost[0]])!, lostNote[lost[0]])
      expect(note(lostNote[lost[0]])!.textContent).toBe('사라짐')
      expect(box.x, scenario.id).toBeGreaterThan(end.x)
      expect(box.y, scenario.id).toBeGreaterThanOrEqual(start.y)
      expect(box.y + box.height, scenario.id).toBeLessThanOrEqual(end.y)
    }

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      'HTTP/3은 TCP를 쓰지 않고, QUIC이라는 전송 프로토콜이 맺은 연결 위에서 주고받는다',
      'QUIC은 UDP 위에서 동작한다',
      '받는 쪽의 TCP는 데이터를 보낸 차례대로만 넘기므로, 그림 b의 데이터도 브라우저에 넘기지 않고 붙잡아 둔다',
      '그동안 그림 a의 스트림만 재전송을 기다린다',
      '그래서 그림 b는 그림 a보다 먼저 받기를 끝낼 수 있다',
      '잃은 것은 그림 a의 데이터인데 그림 b도 재전송을 기다린다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('Http3QuicDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<Http3QuicDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 316')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('HTTP/3')
      const tallShown = shownPaths()
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 316')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: 'HTTP/3' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))

      await select('HTTP/2')
      change(false)
      expect(screen.getByRole('button', { name: 'HTTP/2' })).toHaveAttribute('aria-pressed', 'true')
      expect(shownNotes()).toEqual(['h2-note', 'h2-lost'])
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><Http3QuicDiagram /><Http3QuicDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: 'HTTP/3' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<Http3QuicDiagram />)
    const text = visualsByTopicId[topicId].diagrams['http3-quic']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(http3QuicScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
    expect(text.nodes).toEqual(labels)
    expect(text.groups).toEqual(groupLabels)
    expect(text.notes).toEqual(noteLabels)
    expect(text.question).toBe(question)
    expect(text.idleCaption).toBe(idleCaption)
    expect(text.legend).toBe(legend)
    expect(text.label).toBe(figureName)
    expect(text.svgLabel).toBe(svgName)
    expect(text.sources).toEqual([anchorConceptId])
    expect(screen.getByText(legend)).toBeInTheDocument()
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual(['전체', ...expectedScenarios.map((scenario) => scenario.label)])
    for (const expected of expectedScenarios) {
      const wording = text.scenarios.find(({ id }) => id === expected.id)!
      const scenario = http3QuicScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 HTTP/3 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
    const concept = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!
    render(<ConceptList concepts={[concept]} headingLevel={headingLevel} />)
    const figure = screen.getByRole('figure', { name: figureName })
    expect(figure.closest('article')).toHaveAttribute('id', concept.id)
    expect(figure.previousElementSibling?.textContent).toBe(concept.paragraphs.map(stripListMarker).join('').replace(/\*\*|`/gu, ''))
    expect(figure.closest('article')!.lastElementChild).toBe(figure)
    expect(screen.getAllByRole('figure')).toEqual([figure])
    expect(within(figure).queryByRole('heading')).toBeNull()
  })
})
