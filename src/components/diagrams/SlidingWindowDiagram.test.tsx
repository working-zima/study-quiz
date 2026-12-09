import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { SlidingWindowDiagram, slidingWindowScenarios } from './SlidingWindowDiagram'

const topicId = 'tcp-flow-congestion'
const anchorConceptId = `${topicId}.sliding-window`
const numbers = ['1', '2', '3', '4', '5', '6', '7', '8', '9']
const firstRow = numbers.map((number) => `first-${number}`)
const afterRow = numbers.map((number) => `after-${number}`)
const labels: Record<string, string> = {
  ...Object.fromEntries(firstRow.map((id, index) => [id, numbers[index]])),
  'ack-1-2': '1·2의 확인 응답',
  ...Object.fromEntries(afterRow.map((id, index) => [id, numbers[index]])),
}
const groupLabels: Record<string, string> = { 'first-window': '처음 윈도우', 'after-window': '옮겨 간 윈도우' }
const noteLabels: Record<string, string> = {
  'first-sent': '이어 보냄',
  'first-outside': '윈도우 밖',
  'after-acked': '확인받음',
  'after-new': '새로 보냄',
  'after-outside': '윈도우 밖',
}
// 곁말은 자기 시나리오에서만 보이고, 자기 줄 바로 아래에서 같은 차례의 칸들 가운데에 놓인다.
const noteScenario: Record<string, string> = {
  'first-sent': 'start', 'first-outside': 'start', 'after-acked': 'slide', 'after-new': 'slide', 'after-outside': 'slide',
}
const noteCells: Record<string, string[]> = {
  'first-sent': ['first-1', 'first-2', 'first-3'],
  'first-outside': ['first-4', 'first-5', 'first-6', 'first-7', 'first-8', 'first-9'],
  'after-acked': ['after-1', 'after-2'],
  'after-new': ['after-4', 'after-5'],
  'after-outside': ['after-6', 'after-7', 'after-8', 'after-9'],
}
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)

const tallPaths: Record<string, string> = { 'slide': 'M150 120 V136' }
const widePaths: Record<string, string> = { 'slide': 'M236 120 V136' }
// 확인 응답이 오면 윈도우가 옮겨 간다 — 화살표는 확인 응답에서 옮겨 간 윈도우의 박스 변으로 간다.
const ends: Record<string, [string, string]> = { 'slide': ['ack-1-2', 'after-window'] }

const question = '확인 응답이 오면 윈도우는 어떻게 움직일까?'
const figureName = '슬라이딩 윈도우에서 확인 응답이 오면 윈도우가 옮겨 가 새로 보낼 수 있는 세그먼트가 생기는 것을 보이는 도식'
const svgName = '세그먼트 1부터 9까지의 칸을 두 줄로 놓고, 위 줄은 1·2·3을 감싼 처음 윈도우, 아래 줄은 3·4·5를 감싼 옮겨 간 윈도우로 그리고, 두 줄 사이에 1·2의 확인 응답을 놓은 그림'
const idleCaption = '호스트 A가 호스트 B에게 세그먼트 1부터 9까지를 윈도우 크기 3으로 보내는 차례다. 버튼을 고르면 처음 윈도우와, 확인 응답이 온 뒤 옮겨 간 윈도우를 볼 수 있다.'
const legend = '칸 하나가 세그먼트 하나이고, 칸의 수는 세그먼트 번호다. 위 줄은 처음 모습, 아래 줄은 세그먼트 1과 2를 받았다는 확인 응답이 온 뒤의 모습이고, 박스가 윈도우다. 윈도우 왼쪽은 확인받은 세그먼트, 윈도우 안은 보냈지만 확인받지 못한 세그먼트와 새로 보낼 수 있는 세그먼트, 윈도우 오른쪽은 아직 보낼 수 없는 세그먼트다.'
const expectedScenarios = [
  {
    id: 'start', label: '처음 윈도우',
    nodes: firstRow,
    paths: [] as string[],
    caption: '윈도우 크기가 3이라 처음 윈도우는 세그먼트 1·2·3을 덮는다. A는 이 셋을 확인 응답을 기다리지 않고 이어 보내고, 윈도우 밖인 4부터는 보내지 않는다.',
  },
  {
    id: 'slide', label: '확인 뒤',
    nodes: ['ack-1-2', ...afterRow],
    paths: ['slide'],
    caption: '세그먼트 1과 2를 받았다는 확인 응답이 오자 윈도우가 3·4·5로 옮겨 간다. 3은 이미 보냈으므로 A는 4와 5를 새로 보내고, 6부터는 여전히 윈도우 밖이다.',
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
// 윈도우 박스가 가로로 덮는 칸 — 칸의 왼쪽·오른쪽 변이 박스 안에 든다.
const coveredCells = (windowId: string, row: string[]) => {
  const box = groupBox(windowId)
  return row.filter((id) => nodeBox(id).x >= box.x && nodeBox(id).x + nodeBox(id).width <= box.x + box.width)
}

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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 216] : [0, 0, 280, 216]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<SlidingWindowDiagram />)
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
    const { container } = render(<SlidingWindowDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<SlidingWindowDiagram />)
    await select(scenario.label)
    for (const id of nodeIds) expect(svg().querySelector(`[data-node="${id}"]`), id).toHaveAttribute('opacity', scenario.nodes.includes(id) ? '1' : '0.25')
    expect(shownNotes()).toEqual(Object.keys(noteScenario).filter((id) => noteScenario[id] === scenario.id))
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
    render(<SlidingWindowDiagram />)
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
    // 두 줄은 칸 아홉을 빈틈없이 한 줄로 잇고, 위 줄 → 확인 응답 → 아래 줄 차례로 위에서 아래로 놓인다.
    for (const row of [firstRow, afterRow]) {
      for (let i = 1; i < row.length; i += 1) {
        expect(nodeBox(row[i]).x, row[i]).toBe(nodeBox(row[i - 1]).x + nodeBox(row[i - 1]).width)
        expect(nodeBox(row[i]).y, row[i]).toBe(nodeBox(row[0]).y)
      }
    }
    for (let i = 0; i < numbers.length; i += 1) expect(nodeBox(afterRow[i]).x, afterRow[i]).toBe(nodeBox(firstRow[i]).x)
    expect(nodeBox('ack-1-2').y).toBeGreaterThan(nodeBox('first-1').y + 32)
    expect(nodeBox('after-1').y).toBeGreaterThan(nodeBox('ack-1-2').y + 32)
    // 윈도우 박스는 자기 줄의 칸을 위아래로 감싸고 다른 줄에 닿지 않는다.
    for (const [windowId, row, otherRow] of [['first-window', firstRow, afterRow], ['after-window', afterRow, firstRow]] as const) {
      const box = groupBox(windowId)
      for (const id of coveredCells(windowId, row)) expect(contains(box, nodeBox(id)), id).toBe(true)
      for (const id of [...otherRow, 'ack-1-2']) expect(overlaps(box, nodeBox(id)), `${windowId} ↔ ${id}`).toBe(false)
    }
    const groupTexts = groupIds.map((id) => {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      return box
    })
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      const noteTexts = shownNotes().map((id) => {
        const element = note(id)!
        expect(element).toHaveAttribute('font-size', '9')
        expect(element).toHaveClass('fill-muted')
        const box = textBox(element, id)
        // 곁말은 자기 칸들의 가운데 아래에 놓이고, 그 칸들의 가로 범위 안에 든다. 칸과 위아래로 4 이상 떨어진다.
        const cells = noteCells[id].map(nodeBox)
        const left = cells[0].x
        const right = cells[cells.length - 1].x + cells[cells.length - 1].width
        expect(box.x, id).toBeGreaterThanOrEqual(left)
        expect(box.x + box.width, id).toBeLessThanOrEqual(right)
        expect(box.y, id).toBeGreaterThanOrEqual(cells[0].y + 32 + 4)
        for (const groupId of groupIds) {
          const group = groupBox(groupId)
          const crossesX = box.x < group.x + group.width && box.x + box.width > group.x
          if (crossesX) for (const edge of [group.y, group.y + group.height]) expect(box.y > edge + 4 || box.y + box.height < edge - 4, `${id} ↔ ${groupId}`).toBe(true)
        }
        return box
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
      for (let i = 0; i < texts.length; i += 1) {
        for (const other of texts.slice(i + 1)) expect(overlaps(texts[i], other), `${texts[i].id} ↔ ${other.id}`).toBe(false)
      }
    }
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  it('화살표 양 끝은 노드나 박스의 변에 닿고 어떤 선분도 노드 안이나 그룹 라벨을 지나지 않는다', () => {
    render(<SlidingWindowDiagram />)
    for (const [id, d] of Object.entries(paths)) {
      for (const segment of segments(d)) {
        for (const node of nodeIds) expect(crossesInside(segment, nodeBox(node)), `${id} ↔ ${node}`).toBe(false)
        for (const group of groupIds) expect(touches(segment, groupLabelBox(group)), `${id} ↔ ${group} 라벨`).toBe(false)
      }
      const { start, end } = lineEnds(d)
      expect(endAt(start), `${id} 시작`).toBe(ends[id][0])
      expect(endAt(end), `${id} 끝`).toBe(ends[id][1])
    }
  })

  // 요점: 처음 윈도우는 세그먼트 1·2·3을 덮고, 1·2의 확인 응답이 오면 윈도우는 크기 3 그대로 3·4·5로 옮겨 간다.
  // 그래서 새로 보낼 수 있게 된 것은 윈도우에 새로 든 4·5이고, 6부터는 여전히 윈도우 밖이다.
  it('처음 윈도우는 1·2·3을, 확인 응답 뒤의 윈도우는 크기 그대로 3·4·5를 덮는다', async () => {
    render(<SlidingWindowDiagram />)
    const firstCovered = coveredCells('first-window', firstRow)
    const afterCovered = coveredCells('after-window', afterRow)
    expect(firstCovered.map(label)).toEqual(['1', '2', '3'])
    expect(afterCovered.map(label)).toEqual(['3', '4', '5'])
    expect(afterCovered).toHaveLength(firstCovered.length)

    await select('처음 윈도우')
    for (const id of firstCovered) expect(isBright(id), id).toBe(true)
    expect(isBright('ack-1-2')).toBe(false)
    for (const id of afterRow) expect(isBright(id), id).toBe(false)
    expect(noteCells['first-sent'].map(label)).toEqual(['1', '2', '3'])

    await select('확인 뒤')
    expect(isBright('ack-1-2')).toBe(true)
    for (const id of afterCovered) expect(isBright(id), id).toBe(true)
    for (const id of firstRow) expect(isBright(id), id).toBe(false)
    // 확인 응답에서 옮겨 간 윈도우로 가는 화살표가 있다.
    expect(shownPaths().map((id) => [endAt(lineEnds(paths[id]).start), endAt(lineEnds(paths[id]).end)])).toEqual([['ack-1-2', 'after-window']])
    // 윈도우 왼쪽 끝은 확인받은 1·2 다음으로 옮겨 가고, 새로 든 칸이 새로 보낼 것이다.
    expect(noteCells['after-acked'].map(label)).toEqual(['1', '2'])
    expect(noteCells['after-new'].map(label)).toEqual(afterCovered.map(label).filter((number) => !firstCovered.map(label).includes(number)))
    expect(noteCells['after-new'].map(label)).toEqual(['4', '5'])
    expect(note('after-new')!.textContent).toBe('새로 보냄')
    expect(noteCells['after-outside'].map(label)).toEqual(['6', '7', '8', '9'])

    const concept = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!
    const body = concept.paragraphs.join('\n')
    expect(body).toContain('윈도우 크기를 세그먼트 3개로 정했다고 하자')
    expect(body).toContain('처음 윈도우는 세그먼트 1·2·3을 덮는다')
    expect(body).toContain('윈도우 크기가 3 그대로이므로 오른쪽 끝도 5로 옮겨 가 윈도우는 3·4·5를 덮는다')
    expect(body).toContain('3은 이미 보냈으므로 A가 새로 보낼 수 있는 것은 4와 5이고, A는 둘을 이어 보낸다')
  })
}

describe('SlidingWindowDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<SlidingWindowDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 216')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('확인 뒤')
      const tallShown = shownPaths()
      const tallNotes = shownNotes()
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 216')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '확인 뒤' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(shownNotes()).toEqual(tallNotes)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><SlidingWindowDiagram /><SlidingWindowDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '확인 뒤' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<SlidingWindowDiagram />)
    const text = visualsByTopicId[topicId].diagrams['sliding-window']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(slidingWindowScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = slidingWindowScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 슬라이딩 윈도우 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
