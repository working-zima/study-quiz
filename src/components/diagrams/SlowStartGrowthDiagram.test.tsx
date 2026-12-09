import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { SlowStartGrowthDiagram, slowStartGrowthScenarios } from './SlowStartGrowthDiagram'

const topicId = 'tcp-flow-congestion'
const anchorConceptId = `${topicId}.slow-start`
const labels: Record<string, string> = {
  'start': '처음: 2',
  'ack1': 'ACK 1: 3',
  'ack2': 'ACK 2: 4',
  'rtt1': 'RTT 1 뒤: 4',
  'rtt2': 'RTT 2 뒤: 8',
  'to-ca': '혼잡 회피로 넘어감',
}
const noteLabels: Record<string, string> = {
  'ack-note': 'ACK마다 1씩 늘어남',
  'double-note': 'RTT마다 두 배',
  'threshold-note': 'ssthresh 8과 같아짐',
}
// 곁말마다 그 곁말이 설명하는 노드 — 곁말은 그 노드와 같은 줄의 옆이나 바로 아래에 놓인다.
const noteOwner: Record<string, string> = {
  'ack-note': 'ack2',
  'double-note': 'rtt1',
  'threshold-note': 'rtt2',
}
const nodeIds = Object.keys(labels)
const noteIds = Object.keys(noteLabels)

const tallPaths: Record<string, string> = {
  'start-ack1': 'M144 24 H220 V56',
  'ack1-ack2': 'M220 88 V112',
  'ack2-rtt1': 'M180 128 H144',
  'start-rtt1': 'M84 40 V112',
  'rtt1-rtt2': 'M84 144 V176',
  'rtt2-ca': 'M84 208 V248',
}
const widePaths: Record<string, string> = {
  'start-ack1': 'M52 40 V104 H96',
  'ack1-ack2': 'M176 104 H208',
  'ack2-rtt1': 'M248 88 V40',
  'start-rtt1': 'M88 24 H168',
  'rtt1-rtt2': 'M264 24 H328',
  'rtt2-ca': 'M376 40 V88',
}
// 경로마다 출발과 도착. 노드의 변이다.
const ends: Record<string, [string, string]> = {
  'start-ack1': ['start', 'ack1'],
  'ack1-ack2': ['ack1', 'ack2'],
  'ack2-rtt1': ['ack2', 'rtt1'],
  'start-rtt1': ['start', 'rtt1'],
  'rtt1-rtt2': ['rtt1', 'rtt2'],
  'rtt2-ca': ['rtt2', 'to-ca'],
}

const question = '느린 시작에서 혼잡 윈도우는 얼마나 빨리 커질까?'
const figureName = '느린 시작에서 혼잡 윈도우가 확인 응답 하나마다 1씩, RTT 하나마다 두 배로 커져 ssthresh에 이르는 차례를 보이는 도식'
const svgName = '처음: 2, ACK 1: 3, ACK 2: 4, RTT 1 뒤: 4, RTT 2 뒤: 8, 혼잡 회피로 넘어감을 놓은 그림'
const idleCaption = '호스트 A가 혼잡 윈도우 2에서 느린 시작을 하고, ssthresh는 8로 정해 둔 장면이다. 버튼을 고르면 혼잡 윈도우가 확인 응답 하나마다, 그리고 RTT 하나마다 어떻게 커지는지 볼 수 있다.'
const legend = '노드의 수는 그때의 혼잡 윈도우를 꽉 찬 세그먼트 개수로 센 값이고, 화살표는 앞의 값에서 뒤의 값으로 바뀌는 차례다. ACK 1: 3은 첫째 확인 응답을 받은 뒤 혼잡 윈도우가 3이 되었다는 뜻이다. 곁말은 값이 늘어나는 폭을 적는다.'
const expectedScenarios = [
  {
    id: 'per-ack', label: 'ACK 하나마다',
    nodes: ['start', 'ack1', 'ack2', 'rtt1'],
    paths: ['start-ack1', 'ack1-ack2', 'ack2-rtt1'],
    notes: ['ack-note'],
    caption: '혼잡 윈도우 2로 보낸 세그먼트 2개의 확인 응답이 하나 올 때마다 혼잡 윈도우가 1씩 늘어 3, 4가 된다. 두 확인 응답을 다 받으면 RTT 하나가 지난 것이므로, RTT 하나 만에 2에서 4로 두 배가 된다.',
  },
  {
    id: 'per-rtt', label: 'RTT마다',
    nodes: ['start', 'rtt1', 'rtt2', 'to-ca'],
    paths: ['start-rtt1', 'rtt1-rtt2', 'rtt2-ca'],
    notes: ['double-note', 'threshold-note'],
    caption: 'RTT 하나가 지날 때마다 혼잡 윈도우가 2에서 4로, 4에서 8로 두 배가 된다. 8이 ssthresh 8과 같아지면 A는 느린 시작을 그치고 혼잡 회피로 넘어간다.',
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
const label = (id: string) => svg().querySelector(`[data-node="${id}"] text`)!.textContent!
const shownPaths = () => Array.from(svg().querySelectorAll('[data-path]'), (path) => path.getAttribute('data-path')!)
const shownNotes = () => Array.from(svg().querySelectorAll('[data-note]'), (note) => note.getAttribute('data-note')!)
const note = (id: string) => svg().querySelector(`[data-note="${id}"]`)!
const opacity = (id: string) => svg().querySelector(`[data-node="${id}"]`)!.getAttribute('opacity')
const sharpNodes = () => nodeIds.filter((id) => opacity(id) === '1')
// 라벨 끝의 수 — 그때의 혼잡 윈도우를 꽉 찬 세그먼트 개수로 센 값이다.
const value = (id: string) => Number(label(id).match(/(\d+)$/u)![1])

function overlaps(a: SvgBox, b: SvgBox) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
}

// 곁말(9)의 가로 범위. 반각 문자가 섞이므로 어림값의 1.15배로 잡는다.
function textBox(text: Element, id: string): SvgBox {
  const x = Number(text.getAttribute('x'))
  const y = Number(text.getAttribute('y'))
  const width = estimateTextWidth(text.textContent!, 9) * 1.15
  const anchor = text.getAttribute('text-anchor')
  const left = anchor === 'end' ? x - width : anchor === 'middle' ? x - width / 2 : x
  return { id, x: left, y: y - 9, width, height: 9 }
}

type Segment = { x1: number, y1: number, x2: number, y2: number }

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

function crossesInside(segment: Segment, box: SvgBox) {
  const left = Math.min(segment.x1, segment.x2)
  const right = Math.max(segment.x1, segment.x2)
  const top = Math.min(segment.y1, segment.y2)
  const bottom = Math.max(segment.y1, segment.y2)
  if (top === bottom) return top > box.y && top < box.y + box.height && Math.min(right, box.x + box.width) > Math.max(left, box.x)
  return left > box.x && left < box.x + box.width && Math.min(bottom, box.y + box.height) > Math.max(top, box.y)
}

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

function lineEnds(d: string) {
  const list = segments(d)
  return { start: { x: list[0].x1, y: list[0].y1 }, end: { x: list[list.length - 1].x2, y: list[list.length - 1].y2 } }
}

// 점이 상자의 네 변 가운데 하나 위에 있는가.
function onEdge(point: { x: number, y: number }, box: SvgBox) {
  const withinX = point.x >= box.x && point.x <= box.x + box.width
  const withinY = point.y >= box.y && point.y <= box.y + box.height
  return ((point.x === box.x || point.x === box.x + box.width) && withinY) || ((point.y === box.y || point.y === box.y + box.height) && withinX)
}

const endpoint = (point: { x: number, y: number }) => nodeIds.find((id) => onEdge(point, nodeBox(id)))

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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 144] : [0, 0, 280, 288]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<SlowStartGrowthDiagram />)
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(svg()).toHaveAttribute('viewBox', viewBox.join(' '))
    expect(svg().parentElement).toHaveAttribute('class', wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0')
    const title = screen.getByText(question)
    expect(title.tagName).toBe('P')
    expect(title).toHaveClass('text-sm', 'text-title')
    expect(title.compareDocumentPosition(screen.getByRole('button', { name: '전체' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('처음에는 노드가 모두 선명하고 경로·곁말 없이 선택 안내가 나온다', () => {
    const { container } = render(<SlowStartGrowthDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    expect(svg().querySelectorAll('[data-group]')).toHaveLength(0)
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 고른 노드·경로·곁말만 보이고 캡션이 바뀐다', async (scenario) => {
    const { container } = render(<SlowStartGrowthDiagram />)
    await select(scenario.label)
    for (const id of nodeIds) expect(svg().querySelector(`[data-node="${id}"]`), id).toHaveAttribute('opacity', scenario.nodes.includes(id) ? '1' : '0.25')
    expect(shownPaths()).toEqual(scenario.paths)
    for (const path of svg().querySelectorAll('[data-path]')) {
      expect(path).toHaveAttribute('d', paths[path.getAttribute('data-path')!])
      expect(path).toHaveAttribute('marker-end', `url(#${svg().querySelector('marker')!.id})`)
    }
    expect(shownNotes()).toEqual(scenario.notes)
    for (const id of scenario.notes) {
      expect(note(id).textContent).toBe(noteLabels[id])
      expect(note(id)).toHaveAttribute('font-size', '9')
      expect(note(id)).toHaveClass('fill-muted')
    }
    expect(container.querySelector('figcaption')!.textContent).toBe(scenario.caption)
    expect(container.querySelector('figcaption')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('button', { name: scenario.label })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'false')
  })

  it(`모든 rect가 ${viewBox[2]}×${viewBox[3]} 안에 있고 라벨·곁말이 자리에 들어간다`, async () => {
    render(<SlowStartGrowthDiagram />)
    const boxes = Array.from(svg().querySelectorAll('rect'), (rect) => readBox(rect))
    expect(boxes).toHaveLength(nodeIds.length)
    expect(boxesOutsideViewBox(boxes, viewBox)).toEqual([])
    for (const id of nodeIds) {
      expect(label(id)).toBe(labels[id])
      expect(svg().querySelector(`[data-node="${id}"] text`)).toHaveAttribute('font-size', '10')
      expect(nodeBox(id).height).toBe(32)
      expect(svg().querySelector(`[data-node="${id}"] rect`)).toHaveClass('stroke-disabled')
      expect(estimateTextWidth(label(id), 10) * 1.15 + 12, id).toBeLessThanOrEqual(nodeBox(id).width)
      for (const other of nodeIds.filter((otherId) => otherId !== id)) expect(overlaps(nodeBox(id), nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
    }
    // 곁말은 자기 노드 곁의 빈자리에 들어간다 — 노드와는 위아래 4 이상 띄우고, 선에 닿지 않는다.
    const noteBoxes: SvgBox[] = []
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      for (const id of scenario.notes) noteBoxes.push(textBox(note(id), id))
    }
    expect([...noteBoxes.map(({ id }) => id)].sort()).toEqual([...noteIds].sort())
    expect(boxesOutsideViewBox(noteBoxes, viewBox)).toEqual([])
    for (const box of noteBoxes) {
      for (const node of nodeIds) {
        const nodeArea = nodeBox(node)
        expect(overlaps(box, { ...nodeArea, y: nodeArea.y - 4, height: nodeArea.height + 8 }), `${box.id} ↔ ${node}`).toBe(false)
      }
      // 곁말은 자기 노드와 같은 줄의 왼쪽이나 오른쪽에 있거나, 자기 노드 바로 아래에 있다.
      const owner = nodeBox(noteOwner[box.id])
      const sameRow = box.y >= owner.y && box.y + box.height <= owner.y + owner.height
        && (box.x >= owner.x + owner.width || box.x + box.width <= owner.x)
      const justBelow = box.y >= owner.y + owner.height + 4 && box.y + box.height <= owner.y + owner.height + 20
      expect(sameRow || justBelow, `${box.id}는 ${noteOwner[box.id]} 곁`).toBe(true)
      for (const d of Object.values(paths)) for (const segment of segments(d)) expect(touches(segment, box), `${box.id} ↔ 선`).toBe(false)
    }
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  it('경로는 앞 노드의 변에서 시작해 뒤 노드의 변에서 끝나고, 노드 안을 지나지 않으며 서로 겹치지 않는다', () => {
    render(<SlowStartGrowthDiagram />)
    expect(new Set(Object.keys(paths))).toEqual(new Set(Object.keys(ends)))
    for (const [id, d] of Object.entries(paths)) {
      const { start, end } = lineEnds(d)
      expect(endpoint(start), `${id} 시작`).toBe(ends[id][0])
      expect(endpoint(end), `${id} 끝`).toBe(ends[id][1])
      for (const segment of segments(d)) {
        for (const node of nodeIds) expect(crossesInside(segment, nodeBox(node)), `${id} ↔ ${node}`).toBe(false)
      }
    }
    const ids = Object.keys(paths)
    for (const a of ids) for (const b of ids.filter((other) => other !== a)) {
      for (const sa of segments(paths[a])) for (const sb of segments(paths[b])) expect(collinearOverlap(sa, sb), `${a} ↔ ${b}`).toBe(false)
    }
  })

  // 요점: RTT마다 고른 값 노드의 수가 2, 4, 8로 두 배씩 커지고, 확인 응답 하나마다 1씩 늘어 첫 RTT 끝의 값에 닿는다.
  it('RTT마다 두 배가 되고, 확인 응답 하나마다 1씩 늘어 RTT 1 뒤의 값과 같아진다', async () => {
    render(<SlowStartGrowthDiagram />)
    const follow = (from: string, scenarioPaths: string[]) => {
      const order = [from]
      for (;;) {
        const next = scenarioPaths.map((id) => lineEnds(paths[id])).find(({ start }) => endpoint(start) === order[order.length - 1])
        if (!next) return order
        order.push(endpoint(next.end)!)
      }
    }

    await select('RTT마다')
    const perRtt = follow('start', expectedScenarios[1].paths)
    expect(perRtt).toEqual(['start', 'rtt1', 'rtt2', 'to-ca'])
    const rttValues = perRtt.slice(0, 3).map(value)
    expect(rttValues).toEqual([2, 4, 8])
    for (let index = 1; index < rttValues.length; index += 1) expect(rttValues[index]).toBe(rttValues[index - 1] * 2)
    expect(sharpNodes()).toEqual(['start', 'rtt1', 'rtt2', 'to-ca'])
    expect(note('threshold-note').textContent).toBe(`ssthresh ${value('rtt2')}과 같아짐`)

    await select('ACK 하나마다')
    const perAck = follow('start', expectedScenarios[0].paths)
    expect(perAck).toEqual(['start', 'ack1', 'ack2', 'rtt1'])
    const ackValues = perAck.slice(0, 3).map(value)
    for (let index = 1; index < ackValues.length; index += 1) expect(ackValues[index]).toBe(ackValues[index - 1] + 1)
    expect(ackValues[ackValues.length - 1]).toBe(value('rtt1'))
    // 처음 값에 확인 응답 수(= 처음 혼잡 윈도우)만큼 더하면 두 배다.
    expect(ackValues.length - 1).toBe(value('start'))

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      'A의 혼잡 윈도우는 세그먼트 2개에서 시작한다',
      'ssthresh를 처음부터 8로 정해 두었다고 하자',
      '첫째 세그먼트의 확인 응답이 오면 혼잡 윈도우가 1 늘어 3이 되고, 둘째 세그먼트의 확인 응답이 오면 또 1 늘어 4가 된다',
      '혼잡 윈도우는 4 + 4 = 8이 된다',
      '이 예에서는 같아지면 혼잡 회피로 넘어간다고 두자',
    ]) {
      expect(body, phrase).toContain(phrase)
    }
  })
}

describe('SlowStartGrowthDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드 id 집합과 경로 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<SlowStartGrowthDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 288')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      await select('RTT마다')
      const tallShown = shownPaths()
      const tallNotes = shownNotes()
      const tallSharp = sharpNodes()
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 144')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(screen.getByRole('button', { name: 'RTT마다' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(shownNotes()).toEqual(tallNotes)
      expect(sharpNodes()).toEqual(tallSharp)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(widePaths))).toEqual(new Set(Object.keys(tallPaths)))
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><SlowStartGrowthDiagram /><SlowStartGrowthDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: 'RTT마다' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<SlowStartGrowthDiagram />)
    const text = visualsByTopicId[topicId].diagrams['slow-start-growth']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(slowStartGrowthScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
    expect(text.nodes).toEqual(labels)
    expect(text.notes).toEqual(noteLabels)
    expect(text.groups).toBeUndefined()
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
      const scenario = slowStartGrowthScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 느린 시작 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
    const concept = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!
    render(<ConceptList concepts={[concept]} headingLevel={headingLevel} />)
    const figure = screen.getByRole('figure', { name: figureName })
    expect(figure.closest('article')).toHaveAttribute('id', concept.id)
    expect(figure.closest('article')!.lastElementChild).toBe(figure)
    expect(figure.previousElementSibling?.textContent).toBe(concept.paragraphs.map(stripListMarker).join('').replace(/\*\*|`/gu, ''))
    expect(screen.getAllByRole('figure')).toEqual([figure])
    expect(within(figure).queryByRole('heading')).toBeNull()
  })
})
