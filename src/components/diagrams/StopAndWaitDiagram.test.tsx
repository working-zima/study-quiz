import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { StopAndWaitDiagram, stopAndWaitScenarios } from './StopAndWaitDiagram'

const topicId = 'tcp-retransmission'
const anchorConceptId = `${topicId}.stop-and-wait-arq`
const labels: Record<string, string> = {
  'seg-0': '세그먼트 0',
  'ack-1': 'ACK: 다음은 1',
  'seg-1': '세그먼트 1',
  'timer-expired': '타이머 끝남',
  'seg-1-again': '세그먼트 1',
  'ack-2': 'ACK: 다음은 2',
}
const groupLabels: Record<string, string> = { sender: '호스트 A', receiver: '호스트 B' }
const noteLabels: Record<string, string> = { wait: '보내지 않고 기다림', lost: '사라짐' }
const noteScenario: Record<string, string> = { wait: 'normal', lost: 'loss' }
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
// 보내는 쪽 박스 안에는 A의 타이머가 끝나는 것을, 두 박스 사이에는 오가는 세그먼트와 확인 응답을 둔다.
const timerNodes = ['timer-expired']
const laneNodes = ['seg-0', 'ack-1', 'seg-1', 'seg-1-again', 'ack-2']
// 일어나는 차례 — 위에서 아래로 이 차례대로 놓인다.
const chronology = ['seg-0', 'ack-1', 'seg-1', 'timer-expired', 'seg-1-again', 'ack-2']

const tallPaths: Record<string, string> = {
  'seg0-out': 'M112 48 H124',
  'seg0-in': 'M216 48 H228',
  'ack1-out': 'M228 92 H216',
  'ack1-in': 'M124 92 H112',
  'seg1-out': 'M112 136 H124',
  'again-out': 'M112 224 H124',
  'again-in': 'M216 224 H228',
  'ack2-out': 'M228 268 H216',
  'ack2-in': 'M124 268 H112',
}
const widePaths: Record<string, string> = {
  'seg0-out': 'M176 48 H208',
  'seg0-in': 'M320 48 H352',
  'ack1-out': 'M352 92 H320',
  'ack1-in': 'M208 92 H176',
  'seg1-out': 'M176 136 H208',
  'again-out': 'M176 224 H208',
  'again-in': 'M320 224 H352',
  'ack2-out': 'M352 268 H320',
  'ack2-in': 'M208 268 H176',
}
// 경로마다 출발과 도착. 보내는 쪽·받는 쪽은 박스(그룹)의 변이고, 나머지는 노드의 변이다.
// 세그먼트 1은 받는 쪽에 닿는 경로가 없다 — 오는 길에 사라졌다.
const ends: Record<string, [string, string]> = {
  'seg0-out': ['sender', 'seg-0'],
  'seg0-in': ['seg-0', 'receiver'],
  'ack1-out': ['receiver', 'ack-1'],
  'ack1-in': ['ack-1', 'sender'],
  'seg1-out': ['sender', 'seg-1'],
  'again-out': ['sender', 'seg-1-again'],
  'again-in': ['seg-1-again', 'receiver'],
  'ack2-out': ['receiver', 'ack-2'],
  'ack2-in': ['ack-2', 'sender'],
}

const question = '다음 세그먼트는 언제 보내고, 같은 것은 언제 다시 보낼까?'
const figureName = 'Stop-and-Wait ARQ에서 보내는 쪽이 세그먼트 하나를 보내고 확인 응답을 기다렸다가 다음 것을 보내거나 같은 것을 다시 보내는 차례를 보이는 도식'
const svgName = '호스트 A와 호스트 B 두 박스 사이에 세그먼트 0, ACK: 다음은 1, 세그먼트 1, 세그먼트 1, ACK: 다음은 2를 위에서 아래로 놓고, 호스트 A 박스 안에 타이머 끝남을 놓은 그림'
const idleCaption = '호스트 A가 세그먼트 0과 1을 하나씩 보내는 차례다. 버튼을 고르면 확인 응답이 올 때까지 A가 기다리는 모습과, 세그먼트 1이 사라졌을 때 타이머가 끝나 같은 세그먼트를 다시 보내는 모습을 볼 수 있다.'
const legend = '왼쪽 박스는 보내는 쪽 호스트 A, 오른쪽 박스는 받는 쪽 호스트 B다. 가운데 노드는 오가는 세그먼트나 확인 응답이고, 위에서 아래로 일어나는 차례대로 놓였다. 화살표는 가는 방향이다. ACK: 다음은 1은 다음에 세그먼트 1을 기다린다는 확인 응답이다. 곁말 사라짐은 그 세그먼트가 B에 닿지 않았다는 뜻이다.'
const expectedScenarios = [
  {
    id: 'normal', label: '하나씩 주고받기',
    nodes: ['seg-0', 'ack-1'], paths: ['seg0-out', 'seg0-in', 'ack1-out', 'ack1-in'],
    caption: 'A는 세그먼트 0을 보낸 뒤 확인 응답이 올 때까지 다음 세그먼트를 보내지 않고 기다린다. B가 보낸 「ACK: 다음은 1」이 A에 닿아야 A는 세그먼트 1을 보낼 수 있고, 그동안 회선은 새 데이터를 싣지 못하고 논다.',
  },
  {
    id: 'loss', label: '사라졌을 때',
    nodes: ['seg-1', 'timer-expired', 'seg-1-again', 'ack-2'], paths: ['seg1-out', 'again-out', 'again-in', 'ack2-out', 'ack2-in'],
    caption: '세그먼트 1이 오는 길에 사라져 B는 확인 응답을 보내지 않는다. 확인 응답 없이 A의 타이머가 끝나면 A는 같은 세그먼트 1을 다시 보내고, B가 이것을 받아 「ACK: 다음은 2」를 보낸다.',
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

// 경로 끝이 닿은 곳 — 노드의 변이 먼저고, 아니면 두 박스의 변이다.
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 300] : [0, 0, 280, 300]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<StopAndWaitDiagram />)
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
    const { container } = render(<StopAndWaitDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<StopAndWaitDiagram />)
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
    render(<StopAndWaitDiagram />)
    const boxes = Array.from(svg().querySelectorAll('rect'), (rect) => readBox(rect))
    expect(boxes).toHaveLength(nodeIds.length + groupIds.length)
    expect(boxesOutsideViewBox(boxes, viewBox)).toEqual([])
    const sender = groupBox('sender')
    const receiver = groupBox('receiver')
    expect(overlaps(sender, receiver)).toBe(false)
    expect(sender.y).toBe(receiver.y)
    expect(sender.height).toBe(receiver.height)
    for (const id of nodeIds) {
      expect(label(id)).toBe(labels[id])
      expect(svg().querySelector(`[data-node="${id}"] text`)).toHaveAttribute('font-size', '10')
      expect(nodeBox(id).height).toBe(32)
      expect(svg().querySelector(`[data-node="${id}"] rect`)).toHaveClass('stroke-disabled')
      expect(estimateTextWidth(label(id), 10) * 1.15 + 12, id).toBeLessThanOrEqual(nodeBox(id).width)
      for (const other of nodeIds.filter((item) => item !== id)) expect(overlaps(nodeBox(id), nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
    }
    // 타이머 노드는 보내는 쪽 박스 안에, 오가는 노드는 두 박스 사이에 놓인다.
    for (const id of timerNodes) expect(contains(sender, nodeBox(id)), id).toBe(true)
    for (const id of laneNodes) {
      const box = nodeBox(id)
      expect(box.x, id).toBeGreaterThan(sender.x + sender.width)
      expect(box.x + box.width, id).toBeLessThan(receiver.x)
      expect(box.y, id).toBeGreaterThan(sender.y)
      expect(box.y + box.height, id).toBeLessThan(sender.y + sender.height)
    }
    // 일어나는 차례대로 한 줄에 하나씩, 위에서 아래로 놓인다.
    for (let i = 1; i < chronology.length; i += 1) {
      expect(nodeBox(chronology[i]).y, chronology[i]).toBeGreaterThan(nodeBox(chronology[i - 1]).y + 32)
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
      for (let i = 0; i < texts.length; i += 1) {
        for (const other of texts.slice(i + 1)) expect(overlaps(texts[i], other), `${texts[i].id} ↔ ${other.id}`).toBe(false)
      }
    }
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  it('곁말 「보내지 않고 기다림」은 보내는 쪽 박스 안, 세그먼트 0과 그 확인 응답 사이에 놓이고 「사라짐」은 받는 쪽 박스 안 세그먼트 1의 줄에 놓인다', async () => {
    render(<StopAndWaitDiagram />)
    await select('하나씩 주고받기')
    const wait = textBox(note('wait')!, 'wait')
    expect(contains(groupBox('sender'), wait)).toBe(true)
    expect(wait.y).toBeGreaterThanOrEqual(nodeBox('seg-0').y)
    expect(wait.y + wait.height).toBeLessThanOrEqual(nodeBox('ack-1').y + 32)
    await select('사라졌을 때')
    const lost = textBox(note('lost')!, 'lost')
    expect(contains(groupBox('receiver'), lost)).toBe(true)
    expect(lost.y).toBeGreaterThanOrEqual(nodeBox('seg-1').y)
    expect(lost.y + lost.height).toBeLessThanOrEqual(nodeBox('seg-1').y + 32)
  })

  it('화살표 양 끝은 노드나 박스의 변에 닿고 어떤 선분도 노드 안이나 그룹 라벨을 지나거나 다른 화살표와 만나지 않는다', async () => {
    render(<StopAndWaitDiagram />)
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

  // 요점: 보내는 쪽은 한 번에 하나만 보낸다. 어느 시나리오에서도 A가 보내는 세그먼트 둘이 같은 줄에 놓이지 않고,
  // 두 번 보내는 사이에는 반드시 확인 응답이 A에 닿거나 A의 타이머가 끝난다. 사라졌을 때는 타이머가 끝나 같은 세그먼트를 다시 보낸다.
  it('한 번에 하나만 보내고, 다음 것은 확인 응답이 온 뒤에, 같은 것은 타이머가 끝난 뒤에 보낸다', async () => {
    render(<StopAndWaitDiagram />)
    const hops = () => shownPaths().map((id) => [endAt(lineEnds(paths[id]).start), endAt(lineEnds(paths[id]).end)])
    expect(label('seg-1-again')).toBe(label('seg-1'))

    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      const sends = hops().filter(([from]) => from === 'sender').map(([, to]) => to!)
      const rows = sends.map((id) => nodeBox(id).y).sort((a, b) => a - b)
      expect(new Set(rows).size, scenario.id).toBe(rows.length)
      const arrived = hops().filter(([, to]) => to === 'sender').map(([from]) => nodeBox(from!).y)
      const timers = timerNodes.filter(isBright).map((id) => nodeBox(id).y)
      for (let i = 1; i < rows.length; i += 1) {
        const between = [...arrived, ...timers].filter((y) => y > rows[i - 1] && y < rows[i])
        expect(between.length, `${scenario.id}: ${rows[i - 1]} → ${rows[i]}`).toBeGreaterThan(0)
      }
    }

    await select('하나씩 주고받기')
    expect(hops()).toContainEqual(['seg-0', 'receiver'])
    expect(hops()).toContainEqual(['ack-1', 'sender'])
    expect(isBright('seg-1')).toBe(false)
    expect(isBright('timer-expired')).toBe(false)
    expect(shownNotes()).toEqual(['wait'])

    await select('사라졌을 때')
    expect(isBright('timer-expired')).toBe(true)
    // 세그먼트 1은 보냈지만 받는 쪽에 닿지 않고, 타이머가 끝난 뒤 다시 보낸 세그먼트 1은 닿아 그 확인 응답이 돌아온다.
    expect(hops()).toContainEqual(['sender', 'seg-1'])
    expect(hops()).not.toContainEqual(['seg-1', 'receiver'])
    expect(hops()).toContainEqual(['sender', 'seg-1-again'])
    expect(hops()).toContainEqual(['seg-1-again', 'receiver'])
    expect(hops()).toContainEqual(['ack-2', 'sender'])
    expect(nodeBox('timer-expired').y).toBeGreaterThan(nodeBox('seg-1').y)
    expect(nodeBox('seg-1-again').y).toBeGreaterThan(nodeBox('timer-expired').y)
    expect(shownNotes()).toEqual(['lost'])

    const concept = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!
    const body = concept.paragraphs.join('\n')
    expect(body).toContain('A는 세그먼트 0을 보내며 타이머를 켜고, 확인 응답이 올 때까지 다음 세그먼트를 보내지 않고 기다린다')
    expect(body).toContain('B는 세그먼트 0을 오류 없이 받고 「ACK: 다음은 1」을 보낸다')
    expect(body).toContain('세그먼트 1이 오는 길에 사라졌다')
    expect(body).toContain('A는 세그먼트 1을 다시 보내고, B가 이것을 받아 「ACK: 다음은 2」를 보내면')
    expect(body).toContain('그동안 회선은 새 데이터를 싣지 못하고 논다')
  })
}

describe('StopAndWaitDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<StopAndWaitDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 300')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('사라졌을 때')
      const tallShown = shownPaths()
      const tallNotes = shownNotes()
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 300')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '사라졌을 때' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(shownNotes()).toEqual(tallNotes)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><StopAndWaitDiagram /><StopAndWaitDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '사라졌을 때' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<StopAndWaitDiagram />)
    const text = visualsByTopicId[topicId].diagrams['stop-and-wait']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(stopAndWaitScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = stopAndWaitScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 Stop-and-Wait ARQ 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
