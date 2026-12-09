import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { CongestionAvoidanceDiagram, congestionAvoidanceScenarios } from './CongestionAvoidanceDiagram'

const topicId = 'tcp-flow-congestion'
const anchorConceptId = `${topicId}.congestion-avoidance`
const labels: Record<string, string> = {
  'c8': '혼잡 윈도우 8',
  'c9': '혼잡 윈도우 9',
  'c10': '혼잡 윈도우 10',
  'timeout': '타임아웃',
  'ssthresh-5': 'ssthresh 5',
  'cwnd-1': '혼잡 윈도우 1',
  'c2': '혼잡 윈도우 2',
  'c4': '혼잡 윈도우 4',
  'c5': '혼잡 윈도우 5',
  'ca': '혼잡 회피로 넘어감',
}
const noteLabels: Record<string, string> = {
  'grow-note': 'RTT마다 1씩 늘어남',
  'flight-note': 'FlightSize 10의 절반',
  'double-note': 'RTT마다 두 배',
  'equal-note': 'ssthresh 5와 같아짐',
}
// 곁말마다 그 곁말이 설명하는 노드 — 곁말은 그 노드와 같은 줄의 옆이나 바로 아래에 놓인다. 배치마다 놓인 곳이 다르다.
const tallNoteOwner: Record<string, string> = {
  'grow-note': 'c9',
  'flight-note': 'ssthresh-5',
  'double-note': 'c4',
  'equal-note': 'c5',
}
const wideNoteOwner: Record<string, string> = {
  'grow-note': 'c9',
  'flight-note': 'ssthresh-5',
  'double-note': 'c2',
  'equal-note': 'c5',
}
const nodeIds = Object.keys(labels)
const noteIds = Object.keys(noteLabels)

const tallPaths: Record<string, string> = {
  'c8-c9': 'M72 40 V64',
  'c9-c10': 'M72 96 V120',
  'c10-timeout': 'M72 152 V176',
  'timeout-ssthresh': 'M72 208 V232',
  'timeout-cwnd1': 'M120 192 H160',
  'cwnd1-c2': 'M208 208 V232',
  'c2-c4': 'M208 264 V288',
  'c4-c5': 'M208 320 V344',
  'c5-ca': 'M208 376 V400',
}
const widePaths: Record<string, string> = {
  'c8-c9': 'M104 24 H128',
  'c9-c10': 'M224 24 H248',
  'c10-timeout': 'M344 24 H368',
  'timeout-ssthresh': 'M384 40 V104 H344',
  'timeout-cwnd1': 'M416 40 V144 H52 V168',
  'cwnd1-c2': 'M100 184 H120',
  'c2-c4': 'M212 184 H232',
  'c4-c5': 'M324 184 H344',
  'c5-ca': 'M388 200 V248',
}
// 경로마다 출발과 도착. 노드의 변이다.
const ends: Record<string, [string, string]> = {
  'c8-c9': ['c8', 'c9'],
  'c9-c10': ['c9', 'c10'],
  'c10-timeout': ['c10', 'timeout'],
  'timeout-ssthresh': ['timeout', 'ssthresh-5'],
  'timeout-cwnd1': ['timeout', 'cwnd-1'],
  'cwnd1-c2': ['cwnd-1', 'c2'],
  'c2-c4': ['c2', 'c4'],
  'c4-c5': ['c4', 'c5'],
  'c5-ca': ['c5', 'ca'],
}

const question = 'ssthresh에 이른 뒤 혼잡 윈도우는 어떻게 커지고, 타임아웃이 나면 어디로 갈까?'
const figureName = '혼잡 회피에서 혼잡 윈도우가 RTT마다 하나씩 커지다가, 타임아웃이 나면 ssthresh를 낮추고 혼잡 윈도우 1에서 느린 시작을 다시 하는 차례를 보이는 도식'
const svgName = '혼잡 윈도우 8, 9, 10과 타임아웃, 그 뒤의 ssthresh 5와 혼잡 윈도우 1, 2, 4, 5, 혼잡 회피로 넘어감을 놓은 그림'
const idleCaption = '느린 시작으로 혼잡 윈도우가 ssthresh 8에 이른 뒤의 호스트 A다. 버튼을 고르면 혼잡 회피에서 혼잡 윈도우가 커지는 모습과, 타임아웃이 난 뒤 혼잡 윈도우와 ssthresh가 어떻게 바뀌는지 볼 수 있다.'
const legend = '노드의 수는 혼잡 윈도우나 ssthresh를 꽉 찬 세그먼트 개수로 센 값이고, 화살표는 앞의 것에서 뒤의 것으로 바뀌는 차례다. 곁말은 값이 늘어나는 폭이나 그 값을 어떻게 셈했는지를 적는다.'
const expectedScenarios = [
  {
    id: 'grow', label: '하나씩 늘리기',
    nodes: ['c8', 'c9', 'c10'],
    paths: ['c8-c9', 'c9-c10'],
    notes: ['grow-note'],
    caption: '혼잡 윈도우가 ssthresh 8에 이른 뒤에는 RTT 하나 동안 확인 응답을 여러 개 받아도 1씩 늘린다. 그래서 혼잡 윈도우는 RTT마다 8, 9, 10으로 하나씩 커진다.',
  },
  {
    id: 'timeout', label: '타임아웃 뒤',
    nodes: ['c10', 'timeout', 'ssthresh-5', 'cwnd-1', 'c2', 'c4', 'c5', 'ca'],
    paths: ['c10-timeout', 'timeout-ssthresh', 'timeout-cwnd1', 'cwnd1-c2', 'c2-c4', 'c4-c5', 'c5-ca'],
    notes: ['flight-note', 'double-note', 'equal-note'],
    caption: '혼잡 윈도우 10으로 보내던 중 타임아웃이 나면 A는 ssthresh를 FlightSize 10의 절반인 5로 낮추고 혼잡 윈도우를 1로 줄인다. 느린 시작으로 1, 2, 4로 커지다가 다음 RTT의 첫 확인 응답에 5가 되어 ssthresh와 같아지면 혼잡 회피로 넘어간다.',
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 288] : [0, 0, 280, 440]
  const paths = wide ? widePaths : tallPaths
  const noteOwner = wide ? wideNoteOwner : tallNoteOwner

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<CongestionAvoidanceDiagram />)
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
    const { container } = render(<CongestionAvoidanceDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    expect(svg().querySelectorAll('[data-group]')).toHaveLength(0)
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 고른 노드·경로·곁말만 보이고 캡션이 바뀐다', async (scenario) => {
    const { container } = render(<CongestionAvoidanceDiagram />)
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
    render(<CongestionAvoidanceDiagram />)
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
    render(<CongestionAvoidanceDiagram />)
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

  // 요점: 혼잡 회피에서는 고른 값이 8, 9, 10으로 RTT마다 하나씩 늘고, 타임아웃 뒤의 ssthresh는 타임아웃 직전 혼잡 윈도우의 절반이다.
  // 타임아웃 뒤 혼잡 윈도우는 1에서 두 배씩 커지다가 ssthresh와 같은 값에서 혼잡 회피로 넘어간다.
  it('혼잡 회피는 하나씩 늘고, 타임아웃 뒤 ssthresh는 절반이며 혼잡 윈도우는 1부터 ssthresh까지 다시 큰다', async () => {
    render(<CongestionAvoidanceDiagram />)
    const follow = (from: string, scenarioPaths: string[]) => {
      const order = [from]
      for (;;) {
        const next = scenarioPaths.map((id) => lineEnds(paths[id])).filter(({ start }) => endpoint(start) === order[order.length - 1])
        if (next.length === 0) return order
        // 타임아웃에서는 두 갈래로 나뉜다 — ssthresh로 가는 것이 아니라 혼잡 윈도우가 이어지는 쪽을 따라간다.
        const chosen = next.map(({ end }) => endpoint(end)!).find((id) => id !== 'ssthresh-5')!
        order.push(chosen)
      }
    }

    await select('하나씩 늘리기')
    const grow = follow('c8', expectedScenarios[0].paths)
    expect(grow).toEqual(['c8', 'c9', 'c10'])
    expect(sharpNodes()).toEqual(grow)
    const growValues = grow.map(value)
    expect(growValues).toEqual([8, 9, 10])
    for (let index = 1; index < growValues.length; index += 1) expect(growValues[index]).toBe(growValues[index - 1] + 1)

    await select('타임아웃 뒤')
    const after = follow('c10', expectedScenarios[1].paths)
    expect(after).toEqual(['c10', 'timeout', 'cwnd-1', 'c2', 'c4', 'c5', 'ca'])
    const fromTimeout = expectedScenarios[1].paths.map((id) => lineEnds(paths[id])).filter(({ start }) => endpoint(start) === 'timeout').map(({ end }) => endpoint(end))
    expect(fromTimeout.sort()).toEqual(['cwnd-1', 'ssthresh-5'])
    const ssthresh = value('ssthresh-5')
    expect(ssthresh).toBe(value('c10') / 2)
    expect(ssthresh).toBeGreaterThan(2)
    expect(note('flight-note').textContent).toBe(`FlightSize ${value('c10')}의 절반`)
    expect(value('cwnd-1')).toBe(1)
    expect(value('c2')).toBe(value('cwnd-1') * 2)
    expect(value('c4')).toBe(value('c2') * 2)
    expect(value('c5')).toBe(ssthresh)
    expect(value('c5')).toBeLessThan(value('c4') * 2)
    expect(note('equal-note').textContent).toBe(`ssthresh ${ssthresh}와 같아짐`)

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      '혼잡 윈도우는 그 RTT 동안 1 늘어 9가 된다',
      '혼잡 윈도우는 8 → 9 → 10으로 RTT마다 하나씩 는다',
      '혼잡 윈도우만큼 꽉 채워 보내고 있었으므로 FlightSize도 10이다',
      'A는 ssthresh를 10 ÷ 2 = 5로 낮춘다',
      '첫 확인 응답에 혼잡 윈도우가 5가 되어 ssthresh 5와 같아진다',
      '혼잡 윈도우는 1 → 2 → 4 → 5로 커진 뒤 혼잡 회피로 넘어가고',
    ]) {
      expect(body, phrase).toContain(phrase)
    }
  })
}

describe('CongestionAvoidanceDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드 id 집합과 경로 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<CongestionAvoidanceDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 440')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      await select('타임아웃 뒤')
      const tallShown = shownPaths()
      const tallNotes = shownNotes()
      const tallSharp = sharpNodes()
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 288')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(screen.getByRole('button', { name: '타임아웃 뒤' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(shownNotes()).toEqual(tallNotes)
      expect(sharpNodes()).toEqual(tallSharp)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(widePaths))).toEqual(new Set(Object.keys(tallPaths)))
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><CongestionAvoidanceDiagram /><CongestionAvoidanceDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '타임아웃 뒤' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<CongestionAvoidanceDiagram />)
    const text = visualsByTopicId[topicId].diagrams['congestion-avoidance']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(congestionAvoidanceScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = congestionAvoidanceScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 혼잡 회피 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
