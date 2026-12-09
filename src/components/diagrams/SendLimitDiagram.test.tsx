import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { SendLimitDiagram, sendLimitScenarios } from './SendLimitDiagram'

const topicId = 'tcp-flow-congestion'
const anchorConceptId = `${topicId}.congestion-window`
const labels: Record<string, string> = {
  'rwnd': '수신 윈도우 10000',
  'cwnd-small': '혼잡 윈도우 6000',
  'cwnd-large': '혼잡 윈도우 12000',
  'min': '작은 쪽',
  'result-rwnd': '10000바이트까지',
  'result-small': '6000바이트까지',
}
const groupLabels: Record<string, string> = {
  receiver: '받는 쪽이 알려 온 값',
  sender: '보내는 쪽이 정한 값',
}
// 수신 윈도우는 받는 쪽 박스에, 혼잡 윈도우 둘은 보내는 쪽 박스에 든다. 작은 쪽과 결과는 어느 박스에도 들지 않는다.
const members: Record<string, string[]> = {
  receiver: ['rwnd'],
  sender: ['cwnd-small', 'cwnd-large'],
}
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const windowIds = ['rwnd', 'cwnd-small', 'cwnd-large']
const resultIds = ['result-rwnd', 'result-small']

const tallPaths: Record<string, string> = {
  'rwnd-min': 'M68 84 V164 H108',
  'small-min': 'M154 44 H140 V148',
  'large-min': 'M212 108 V164 H172',
  'min-rwnd-result': 'M124 180 V196 H64 V212',
  'min-small-result': 'M156 180 V196 H220 V212',
}
const widePaths: Record<string, string> = {
  'rwnd-min': 'M136 68 H188',
  'small-min': 'M306 44 H272 V60 H252',
  'large-min': 'M306 92 H272 V76 H252',
  'min-rwnd-result': 'M200 84 V124 H152 V148',
  'min-small-result': 'M240 84 V124 H284 V148',
}
// 경로마다 출발과 도착. 노드의 변이다.
const ends: Record<string, [string, string]> = {
  'rwnd-min': ['rwnd', 'min'],
  'small-min': ['cwnd-small', 'min'],
  'large-min': ['cwnd-large', 'min'],
  'min-rwnd-result': ['min', 'result-rwnd'],
  'min-small-result': ['min', 'result-small'],
}

const question = '두 윈도우 가운데 무엇이 보내는 양을 정할까?'
const figureName = '보내는 쪽이 확인받지 않은 채 내보낼 수 있는 양이, 받는 쪽이 알려 온 수신 윈도우와 보내는 쪽이 정한 혼잡 윈도우 가운데 작은 쪽으로 정해지는 것을 보이는 도식'
const svgName = '왼쪽 받는 쪽이 알려 온 값 박스의 수신 윈도우 10000과 오른쪽 보내는 쪽이 정한 값 박스의 혼잡 윈도우 6000, 혼잡 윈도우 12000이 가운데 작은 쪽으로 모이고, 그 아래에 10000바이트까지와 6000바이트까지를 놓은 그림'
const idleCaption = '호스트 B가 알려 온 수신 윈도우는 10000바이트다. 호스트 A의 혼잡 윈도우가 6000바이트일 때와 12000바이트일 때, A가 확인받지 않은 채 내보낼 수 있는 양이 어떻게 정해지는지 버튼을 골라 볼 수 있다.'
const legend = '왼쪽 박스는 받는 쪽인 호스트 B가 윈도우 칸으로 알려 온 값이고, 오른쪽 박스는 보내는 쪽인 호스트 A가 스스로 정해 들고 있는 값이다. 값은 모두 바이트 수다. 화살표는 두 값을 견주어 작은 쪽을 고르는 차례다.'
const expectedScenarios = [
  {
    id: 'cwnd-smaller', label: '혼잡 윈도우가 작을 때',
    nodes: ['rwnd', 'cwnd-small', 'min', 'result-small'],
    paths: ['rwnd-min', 'small-min', 'min-small-result'],
    caption: '혼잡 윈도우 6000바이트가 수신 윈도우 10000바이트보다 작으므로 A는 6000바이트까지 보낸다. B는 더 받을 수 있지만, 네트워크 쪽 한도인 혼잡 윈도우가 보내는 양을 정한다.',
  },
  {
    id: 'rwnd-smaller', label: '수신 윈도우가 작을 때',
    nodes: ['rwnd', 'cwnd-large', 'min', 'result-rwnd'],
    paths: ['rwnd-min', 'large-min', 'min-rwnd-result'],
    caption: '혼잡 윈도우가 12000바이트로 커져도 수신 윈도우 10000바이트가 더 작으므로 A는 10000바이트까지 보낸다. 이번에는 받는 쪽 한도인 수신 윈도우가 보내는 양을 정한다.',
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
// 라벨에 적힌 바이트 수를 읽는다.
const numberIn = (text: string) => Number(text.match(/\d+/u)![0])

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

const endAt = (point: { x: number, y: number }) => nodeIds.find((id) => onEdge(point.x, point.y, nodeBox(id)))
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 188] : [0, 0, 280, 252]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<SendLimitDiagram />)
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
    const { container } = render(<SendLimitDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<SendLimitDiagram />)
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
    render(<SendLimitDiagram />)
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
    expect(overlaps(groupTexts[0], groupTexts[1])).toBe(false)
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  it('화살표 양 끝은 노드의 변에 닿고 어떤 선분도 노드 안이나 그룹 라벨을 지나거나 다른 화살표와 만나지 않는다', async () => {
    render(<SendLimitDiagram />)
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

  // 요점: 보내는 양은 수신 윈도우와 혼잡 윈도우 가운데 작은 쪽이다. 시나리오마다 선명한 두 윈도우의 라벨에서 수를 읽어,
  // 선명한 결과 노드의 수가 그 가운데 작은 값과 같은지 본다. 두 윈도우는 저마다 제 박스(받는 쪽·보내는 쪽)에서 온다.
  it('시나리오마다 결과는 선명한 두 윈도우 가운데 작은 값이고, 화살표는 두 윈도우에서 작은 쪽을 거쳐 그 결과로 간다', async () => {
    render(<SendLimitDiagram />)
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      const windows = windowIds.filter(isBright)
      expect(windows, scenario.id).toHaveLength(2)
      expect(windows.filter((id) => members.receiver.includes(id)), scenario.id).toEqual(['rwnd'])
      expect(windows.filter((id) => members.sender.includes(id)), scenario.id).toHaveLength(1)
      const results = resultIds.filter(isBright)
      expect(results, scenario.id).toHaveLength(1)
      const smaller = Math.min(...windows.map((id) => numberIn(label(id))))
      expect(numberIn(label(results[0])), scenario.id).toBe(smaller)
      expect(isBright('min'), scenario.id).toBe(true)
      const hops = shownPaths().map((id) => [endAt(lineEnds(paths[id]).start), endAt(lineEnds(paths[id]).end)])
      expect(hops.filter(([, to]) => to === 'min').map(([from]) => from).sort(), scenario.id).toEqual([...windows].sort())
      expect(hops.filter(([from]) => from === 'min'), scenario.id).toEqual([['min', results[0]]])
    }
    // 두 시나리오의 결과는 서로 다른 노드이고, 한 번은 혼잡 윈도우가, 한 번은 수신 윈도우가 결과를 정한다.
    await select('혼잡 윈도우가 작을 때')
    expect(numberIn(label('cwnd-small'))).toBeLessThan(numberIn(label('rwnd')))
    await select('수신 윈도우가 작을 때')
    expect(numberIn(label('rwnd'))).toBeLessThan(numberIn(label('cwnd-large')))

    const concept = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!
    const body = concept.paragraphs.join('\n')
    expect(body).toContain('6000이 10000보다 작으므로 A는 `6000`바이트까지 보낸다')
    expect(body).toContain('10000이 12000보다 작으므로 A는 `10000`바이트까지 보낸다')
    expect(body).toContain('수신 윈도우와 혼잡 윈도우 가운데 작은 쪽이다')
  })
}

describe('SendLimitDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<SendLimitDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 252')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('수신 윈도우가 작을 때')
      const tallShown = shownPaths()
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 188')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '수신 윈도우가 작을 때' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><SendLimitDiagram /><SendLimitDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '혼잡 윈도우가 작을 때' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<SendLimitDiagram />)
    const text = visualsByTopicId[topicId].diagrams['send-limit']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(sendLimitScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = sendLimitScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 혼잡 윈도우 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
