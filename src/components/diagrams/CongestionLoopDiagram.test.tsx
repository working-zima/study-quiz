import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { CongestionLoopDiagram, congestionLoopScenarios } from './CongestionLoopDiagram'

const topicId = 'tcp-flow-congestion'
const anchorConceptId = `${topicId}.congestion-control`
const labels: Record<string, string> = {
  'host-a': '호스트 A',
  'host-c': '호스트 C',
  'router': '라우터',
  'host-b': '호스트 B',
  'reduce': '보내는 양을 줄임',
  'fit': '라우터가 처리할 만큼',
  'drop': '패킷이 버려짐',
  'resend': '다시 보냄',
  'more': '더 몰림',
}
const groupLabels: Record<string, string> = {
  'senders': '보내는 쪽',
  'with-control': '혼잡 제어가 있으면',
  'no-control': '혼잡 제어가 없으면',
}
// 어느 노드가 어느 박스 안에 드는가. 라우터와 호스트 B는 어느 박스에도 들지 않는다.
const members: Record<string, string[]> = {
  'senders': ['host-a', 'host-c'],
  'with-control': ['reduce', 'fit'],
  'no-control': ['drop', 'resend', 'more'],
}
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const loopIds = members['no-control']

const tallPaths: Record<string, string> = {
  'a-router': 'M74 40 H96 V54 H116',
  'c-router': 'M74 84 H96 V70 H116',
  'router-b': 'M180 62 H208',
  'router-drop': 'M148 78 V164 H172',
  'drop-resend': 'M216 180 V204',
  'resend-more': 'M216 236 V260',
  'more-drop': 'M260 276 H268 V164 H260',
  'senders-reduce': 'M28 108 V148',
  'reduce-fit': 'M68 180 V204',
}
const widePaths: Record<string, string> = {
  'a-router': 'M78 40 H128 V54 H176',
  'c-router': 'M78 84 H128 V70 H176',
  'router-b': 'M240 62 H328',
  'router-drop': 'M236 78 V148',
  'drop-resend': 'M320 164 H344',
  'resend-more': 'M380 180 V204',
  'more-drop': 'M344 220 H276 V180',
  'senders-reduce': 'M40 108 V148',
  'reduce-fit': 'M80 180 V204',
}
// 경로마다 출발과 도착. 노드의 변이 먼저이고, 아니면 박스(그룹)의 변이다.
const ends: Record<string, [string, string]> = {
  'a-router': ['host-a', 'router'],
  'c-router': ['host-c', 'router'],
  'router-b': ['router', 'host-b'],
  'router-drop': ['router', 'drop'],
  'drop-resend': ['drop', 'resend'],
  'resend-more': ['resend', 'more'],
  'more-drop': ['more', 'drop'],
  'senders-reduce': ['senders', 'reduce'],
  'reduce-fit': ['reduce', 'fit'],
}

const question = '여럿이 한 라우터로 몰리면 무슨 일이 생길까?'
const figureName = '두 호스트가 같은 라우터를 지나 패킷을 보낼 때, 혼잡 제어가 없으면 버려진 패킷을 다시 보내 더 몰리는 고리가 생기고 혼잡 제어가 있으면 보내는 쪽이 보내는 양을 줄여 그 고리를 끊는 것을 견주는 도식'
const svgName = '보내는 쪽 박스 안의 호스트 A와 호스트 C가 라우터를 거쳐 호스트 B로 가는 길과, 그 아래 혼잡 제어가 있으면 박스의 보내는 양을 줄임과 라우터가 처리할 만큼, 혼잡 제어가 없으면 박스의 패킷이 버려짐과 다시 보냄과 더 몰림을 놓은 그림'
const idleCaption = '호스트 A와 호스트 C가 보낸 패킷이 같은 라우터를 지나 호스트 B로 간다. B는 받은 데이터를 바로 읽어 가 수신 버퍼가 넉넉하다. 버튼을 고르면 혼잡 제어가 없을 때와 있을 때 라우터 앞에서 무슨 일이 생기는지 볼 수 있다.'
const legend = '위 왼쪽 박스는 보내는 쪽인 호스트 A와 호스트 C다. 아래 두 박스는 혼잡 제어가 있을 때와 없을 때 이어지는 일이다. 화살표는 패킷이 가는 길이나 일이 이어지는 차례다.'
const expectedScenarios = [
  {
    id: 'loop', label: '그대로 두면',
    nodes: ['host-a', 'host-c', 'router', 'host-b', 'drop', 'resend', 'more'],
    paths: ['a-router', 'c-router', 'router-b', 'router-drop', 'drop-resend', 'resend-more', 'more-drop'],
    caption: 'A와 C가 함께 보내는 패킷이 라우터가 내보낼 수 있는 것보다 많아 버퍼가 차고 패킷이 버려진다. A와 C가 버려진 데이터를 다시 보내면 라우터에는 패킷이 더 몰리고, 또 버려지는 고리가 되풀이된다.',
  },
  {
    id: 'control', label: '혼잡 제어',
    nodes: ['host-a', 'host-c', 'router', 'host-b', 'reduce', 'fit'],
    paths: ['a-router', 'c-router', 'router-b', 'senders-reduce', 'reduce-fit'],
    caption: 'A와 C는 세그먼트를 잃은 것을 네트워크가 붐빈다는 신호로 보고 저마다 보내는 양을 줄인다. 둘이 함께 보내는 양이 라우터가 처리할 수 있는 만큼으로 내려가면 버려지는 패킷이 줄고, 다시 보내던 고리가 끊긴다.',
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

function onEdge(x: number, y: number, box: SvgBox) {
  const insideX = x >= box.x && x <= box.x + box.width
  const insideY = y >= box.y && y <= box.y + box.height
  return ((x === box.x || x === box.x + box.width) && insideY) || ((y === box.y || y === box.y + box.height) && insideX)
}

function lineEnds(d: string) {
  const list = segments(d)
  return { start: { x: list[0].x1, y: list[0].y1 }, end: { x: list[list.length - 1].x2, y: list[list.length - 1].y2 } }
}

// 경로 끝이 닿은 곳 — 노드의 변이 먼저고, 아니면 박스의 변이다.
const endAt = (point: { x: number, y: number }) => nodeIds.find((id) => onEdge(point.x, point.y, nodeBox(id)))
  ?? groupIds.find((id) => onEdge(point.x, point.y, groupBox(id)))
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 252] : [0, 0, 280, 308]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<CongestionLoopDiagram />)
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
    const { container } = render(<CongestionLoopDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<CongestionLoopDiagram />)
    await select(scenario.label)
    for (const id of nodeIds) expect(svg().querySelector(`[data-node="${id}"]`), id).toHaveAttribute('opacity', scenario.nodes.includes(id) ? '1' : '0.25')
    expect(shownNotes()).toEqual([])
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

  it(`모든 rect가 ${viewBox[2]}×${viewBox[3]} 안에 있고 라벨과 그룹 라벨이 자리에 들어간다`, () => {
    render(<CongestionLoopDiagram />)
    const boxes = Array.from(svg().querySelectorAll('rect'), (rect) => readBox(rect))
    expect(boxes).toHaveLength(nodeIds.length + groupIds.length)
    expect(boxesOutsideViewBox(boxes, viewBox)).toEqual([])
    for (const id of nodeIds) {
      expect(label(id)).toBe(labels[id])
      expect(svg().querySelector(`[data-node="${id}"] text`)).toHaveAttribute('font-size', '10')
      expect(nodeBox(id).height).toBe(32)
      expect(svg().querySelector(`[data-node="${id}"] rect`)).toHaveClass('stroke-disabled')
      expect(estimateTextWidth(label(id), 10) * 1.15 + 12, id).toBeLessThanOrEqual(nodeBox(id).width)
      for (const other of nodeIds.filter((item) => item !== id)) expect(overlaps(nodeBox(id), nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
    }
    // 박스마다 제 노드는 안에, 다른 노드는 밖에 둔다. 박스끼리는 겹치지 않는다.
    for (const group of groupIds) {
      for (const id of nodeIds) {
        if (members[group].includes(id)) expect(contains(groupBox(group), nodeBox(id)), `${group} ⊃ ${id}`).toBe(true)
        else expect(overlaps(groupBox(group), nodeBox(id)), `${group} ↔ ${id}`).toBe(false)
      }
      for (const other of groupIds.filter((item) => item !== group)) expect(overlaps(groupBox(group), groupBox(other)), `${group} ↔ ${other}`).toBe(false)
    }
    const groupTexts = groupIds.map((id) => {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      for (const node of nodeIds) expect(overlaps(box, nodeBox(node)), `${id} 라벨 ↔ ${node}`).toBe(false)
      for (const d of Object.values(paths)) {
        for (const segment of segments(d)) expect(touches(segment, box), `${id} 라벨 ↔ 선`).toBe(false)
      }
      return box
    })
    for (let i = 0; i < groupTexts.length; i += 1) {
      for (const other of groupTexts.slice(i + 1)) expect(overlaps(groupTexts[i], other), `${groupTexts[i].id} ↔ ${other.id}`).toBe(false)
    }
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  it('화살표 양 끝은 노드나 박스의 변에 닿고 어떤 선분도 노드 안이나 그룹 라벨을 지나거나 다른 화살표와 만나지 않는다', async () => {
    render(<CongestionLoopDiagram />)
    for (const [id, d] of Object.entries(paths)) {
      for (const segment of segments(d)) {
        for (const node of nodeIds) expect(crossesInside(segment, nodeBox(node)), `${id} ↔ ${node}`).toBe(false)
        for (const group of groupIds) expect(touches(segment, groupLabelBox(group)), `${id} ↔ ${group} 라벨`).toBe(false)
      }
      const { start, end } = lineEnds(d)
      expect(endAt(start), `${id} 시작`).toBe(ends[id][0])
      expect(endAt(end), `${id} 끝`).toBe(ends[id][1])
    }
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      const lines = shownPaths()
      for (let i = 0; i < lines.length; i += 1) {
        for (const other of lines.slice(i + 1)) {
          for (const a of segments(paths[lines[i]])) {
            for (const b of segments(paths[other])) {
              const box = { id: '', x: Math.min(b.x1, b.x2), y: Math.min(b.y1, b.y2), width: Math.abs(b.x2 - b.x1), height: Math.abs(b.y2 - b.y1) }
              expect(touches(a, box), `${lines[i]} ↔ ${other}`).toBe(false)
            }
          }
        }
      }
    }
  })

  // 요점: 혼잡 제어가 없으면 버려짐 → 다시 보냄 → 더 몰림 → 다시 버려짐으로 닫힌 고리가 생기고, 혼잡 제어가 있으면 그 고리가 보이지 않는다.
  // 보이는 화살표의 양 끝을 읽어 고리 노드 사이의 연결을 따라간다.
  it('그대로 두면 고리 노드 셋이 닫힌 고리로 이어지고, 혼잡 제어에서는 그 고리가 끊기고 보내는 쪽이 양을 줄인다', async () => {
    render(<CongestionLoopDiagram />)
    const hopsShown = () => shownPaths().map((id) => [endAt(lineEnds(paths[id]).start)!, endAt(lineEnds(paths[id]).end)!] as const)

    await select('그대로 두면')
    const loopHops = hopsShown().filter(([from, to]) => loopIds.includes(from) && loopIds.includes(to))
    const next = new Map(loopHops)
    expect(next.size).toBe(loopIds.length)
    // 버려짐에서 출발해 화살표를 셋 따라가면 다시 버려짐으로 돌아온다.
    const visited = ['drop']
    for (let step = 0; step < loopIds.length; step += 1) visited.push(next.get(visited[visited.length - 1])!)
    expect(visited).toEqual(['drop', 'resend', 'more', 'drop'])
    // 고리는 라우터에서 시작한다 — 라우터가 패킷을 버린다.
    expect(hopsShown()).toContainEqual(['router', 'drop'])
    for (const id of loopIds) expect(isBright(id), id).toBe(true)
    for (const id of members['with-control']) expect(isBright(id), id).toBe(false)

    await select('혼잡 제어')
    expect(hopsShown().filter(([from, to]) => loopIds.includes(from) || loopIds.includes(to))).toEqual([])
    for (const id of loopIds) expect(isBright(id), id).toBe(false)
    // 보내는 쪽 박스에서 보내는 양을 줄임으로, 거기서 라우터가 처리할 만큼으로 이어진다.
    expect(hopsShown().filter(([from]) => from === 'senders' || members['with-control'].includes(from))).toEqual([['senders', 'reduce'], ['reduce', 'fit']])

    const concept = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!
    const body = concept.paragraphs.join('\n')
    expect(body).toContain('라우터에는 패킷이 더 몰리고 또 버려진다')
    expect(body).toContain('저마다 보내는 양을 줄인다')
    expect(body).toContain('라우터가 처리할 수 있는 만큼으로 내려가면 버려지는 패킷이 줄고')
  })
}

describe('CongestionLoopDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<CongestionLoopDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 308')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('그대로 두면')
      const tallShown = shownPaths()
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 252')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '그대로 두면' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><CongestionLoopDiagram /><CongestionLoopDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '그대로 두면' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<CongestionLoopDiagram />)
    const text = visualsByTopicId[topicId].diagrams['congestion-loop']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(congestionLoopScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
    expect(text.nodes).toEqual(labels)
    expect(text.groups).toEqual(groupLabels)
    expect(text.notes).toBeUndefined()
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
      const scenario = congestionLoopScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 혼잡 제어 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
