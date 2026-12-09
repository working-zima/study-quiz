import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { ReceiveBufferOverflowDiagram, receiveBufferOverflowScenarios } from './ReceiveBufferOverflowDiagram'

const topicId = 'tcp-flow-congestion'
const anchorConceptId = `${topicId}.flow-control`
const labels: Record<string, string> = {
  'send-buffer': '송신 버퍼',
  'send-limited': '받을 수 있는 만큼만 보냄',
  'buf-1': '데이터',
  'buf-2': '데이터',
  'buf-3': '데이터',
  'buf-free': '빈자리',
  'app': '응용 프로그램',
  'dropped': '넘친 데이터는 버림',
}
const groupLabels: Record<string, string> = { sender: '호스트 A', receiver: '호스트 B', buffer: '수신 버퍼' }
const noteLabels: Record<string, string> = { 'read-slow': '천천히 읽어 감', 'notify-note': '빈자리를 알림' }
// 곁말은 자기 시나리오에서만 보인다. 「천천히 읽어 감」은 두 장면의 전제라 둘 다에서 보인다.
const noteScenarios: Record<string, string[]> = { 'read-slow': ['overflow', 'controlled'], 'notify-note': ['controlled'] }
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const cellIds = ['buf-1', 'buf-2', 'buf-3', 'buf-free']
const linkIds = ['read']

const tallPaths: Record<string, string> = {
  'read': 'M66 204 V228',
  'send-all': 'M80 64 V148',
  'overflow': 'M198 204 V228',
  'notify': 'M256 128 V64',
  'send-limited': 'M140 64 V148',
}
const widePaths: Record<string, string> = {
  'read': 'M70 204 V228',
  'send-all': 'M88 64 V148',
  'overflow': 'M240 184 H280',
  'notify': 'M260 128 V64',
  'send-limited': 'M200 64 V148',
}
// 경로마다 출발과 도착. 노드의 변이 먼저이고, 아니면 박스(그룹)의 변이다.
const ends: Record<string, [string, string]> = {
  'read': ['buffer', 'app'],
  'send-all': ['send-buffer', 'buffer'],
  'overflow': ['buffer', 'dropped'],
  'notify': ['receiver', 'send-limited'],
  'send-limited': ['send-limited', 'buffer'],
}

const question = '받는 쪽이 천천히 읽으면 보내는 쪽은 어떻게 해야 할까?'
const figureName = '받는 쪽 응용 프로그램이 데이터를 천천히 읽어 갈 때, 보내는 양을 맞추지 않으면 수신 버퍼가 넘치고 흐름 제어로 맞추면 넘치지 않는 것을 견주는 도식'
const svgName = '위 호스트 A 박스 안에 송신 버퍼와 받을 수 있는 만큼만 보냄을, 아래 호스트 B 박스 안에 데이터 세 칸과 빈자리 한 칸으로 된 수신 버퍼와 그 아래 응용 프로그램, 넘친 데이터는 버림을 놓은 그림'
const idleCaption = '호스트 A가 호스트 B에게 데이터를 보내고, B의 응용 프로그램은 수신 버퍼에서 데이터를 천천히 읽어 간다. 버튼을 고르면 보내는 양을 맞추지 않을 때와 흐름 제어로 맞출 때를 견줘 볼 수 있다.'
const legend = '위 박스는 보내는 쪽 호스트 A, 아래 박스는 받는 쪽 호스트 B다. 수신 버퍼의 칸은 받아 두었지만 응용 프로그램이 아직 읽어 가지 않은 데이터와 빈자리다. 화살표는 데이터나 알림이 가는 방향이고, 수신 버퍼에서 응용 프로그램으로 가는 화살표는 응용 프로그램이 데이터를 읽어 가는 것이다.'
const expectedScenarios = [
  {
    id: 'overflow', label: '맞추지 않으면',
    nodes: ['send-buffer', 'buf-1', 'buf-2', 'buf-3', 'buf-free', 'app', 'dropped'],
    paths: ['send-all', 'overflow'],
    caption: 'B의 응용 프로그램이 읽어 가는 것보다 A가 빨리, 많이 보내면 수신 버퍼의 빈자리가 금방 다 찬다. 그 뒤에 온 데이터는 넣어 둘 자리가 없어 버려지고, A가 다시 보내야 한다.',
  },
  {
    id: 'controlled', label: '흐름 제어',
    nodes: ['send-buffer', 'send-limited', 'buf-1', 'buf-2', 'buf-3', 'buf-free', 'app'],
    paths: ['notify', 'send-limited'],
    caption: 'B가 수신 버퍼의 빈자리가 줄어든 만큼 더 받을 수 있는 양을 작게 알리고, A는 그 양을 넘겨 보내지 않는다. 그래서 B의 응용 프로그램이 천천히 읽어 가도 수신 버퍼가 넘치지 않는다.',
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
const shownLinks = () => Array.from(svg().querySelectorAll('[data-link]'), (path) => path.getAttribute('data-link')!)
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 276] : [0, 0, 280, 276]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<ReceiveBufferOverflowDiagram />)
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(svg()).toHaveAttribute('viewBox', viewBox.join(' '))
    expect(svg().parentElement).toHaveAttribute('class', wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0')
    const title = screen.getByText(question)
    expect(title.tagName).toBe('P')
    expect(title).toHaveClass('text-sm', 'text-title')
    expect(title.compareDocumentPosition(screen.getByRole('button', { name: '전체' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('처음에는 노드가 모두 선명하고 읽어 가는 화살표만 보이며 곁말 없이 선택 안내가 나온다', () => {
    const { container } = render(<ReceiveBufferOverflowDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownLinks()).toEqual(linkIds)
    for (const id of linkIds) {
      const link = svg().querySelector(`[data-link="${id}"]`)!
      expect(link).toHaveAttribute('d', paths[id])
      expect(link).toHaveClass('stroke-muted')
      expect(link).toHaveAttribute('marker-end', `url(#${svg().querySelector('marker')!.id})`)
    }
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<ReceiveBufferOverflowDiagram />)
    await select(scenario.label)
    for (const id of nodeIds) expect(svg().querySelector(`[data-node="${id}"]`), id).toHaveAttribute('opacity', scenario.nodes.includes(id) ? '1' : '0.25')
    expect(shownNotes()).toEqual(Object.keys(noteScenarios).filter((id) => noteScenarios[id].includes(scenario.id)))
    for (const id of shownNotes()) expect(note(id)!.textContent).toBe(noteLabels[id])
    expect(shownPaths()).toEqual(scenario.paths)
    expect(shownLinks()).toEqual(linkIds)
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
    render(<ReceiveBufferOverflowDiagram />)
    const boxes = Array.from(svg().querySelectorAll('rect'), (rect) => readBox(rect))
    expect(boxes).toHaveLength(nodeIds.length + groupIds.length)
    expect(boxesOutsideViewBox(boxes, viewBox)).toEqual([])
    const sender = groupBox('sender')
    const receiver = groupBox('receiver')
    const buffer = groupBox('buffer')
    expect(overlaps(sender, receiver)).toBe(false)
    expect(receiver.y).toBeGreaterThan(sender.y + sender.height)
    expect(contains(receiver, buffer)).toBe(true)
    for (const id of nodeIds) {
      expect(label(id)).toBe(labels[id])
      expect(svg().querySelector(`[data-node="${id}"] text`)).toHaveAttribute('font-size', '10')
      expect(nodeBox(id).height).toBe(32)
      expect(svg().querySelector(`[data-node="${id}"] rect`)).toHaveClass('stroke-disabled')
      expect(estimateTextWidth(label(id), 10) * 1.15 + 12, id).toBeLessThanOrEqual(nodeBox(id).width)
      for (const other of nodeIds.filter((item) => item !== id)) expect(overlaps(nodeBox(id), nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
    }
    // 보내는 쪽 노드는 호스트 A 박스에, 수신 버퍼의 칸은 수신 버퍼 박스에, 응용 프로그램과 버리는 것은 호스트 B 박스 안·수신 버퍼 밖에 둔다.
    for (const id of ['send-buffer', 'send-limited']) expect(contains(sender, nodeBox(id)), id).toBe(true)
    for (const id of cellIds) expect(contains(buffer, nodeBox(id)), id).toBe(true)
    for (const id of ['app', 'dropped']) {
      expect(contains(receiver, nodeBox(id)), id).toBe(true)
      expect(overlaps(buffer, nodeBox(id)), id).toBe(false)
    }
    // 수신 버퍼의 칸은 빈틈없이 한 줄로 잇는다.
    for (let i = 1; i < cellIds.length; i += 1) {
      expect(nodeBox(cellIds[i]).x, cellIds[i]).toBe(nodeBox(cellIds[i - 1]).x + nodeBox(cellIds[i - 1]).width)
      expect(nodeBox(cellIds[i]).y, cellIds[i]).toBe(nodeBox(cellIds[0]).y)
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
      // 곁말은 박스 변에서 위아래로 4 이상 떨어진다.
      for (const box of noteTexts) {
        for (const id of groupIds) {
          const group = groupBox(id)
          for (const edge of [group.y, group.y + group.height]) {
            const crossesX = box.x < group.x + group.width && box.x + box.width > group.x
            if (crossesX) expect(box.y > edge + 4 || box.y + box.height < edge - 4, `${box.id} ↔ ${id}`).toBe(true)
          }
        }
      }
    }
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  it('화살표 양 끝은 노드나 박스의 변에 닿고 어떤 선분도 노드 안이나 그룹 라벨을 지나거나 다른 화살표와 만나지 않는다', async () => {
    render(<ReceiveBufferOverflowDiagram />)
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
      const lines = [...shownLinks(), ...shownPaths()]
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

  // 요점: 보내는 양을 맞추지 않으면 수신 버퍼가 넘쳐 데이터를 버리고, 흐름 제어에서는 받는 쪽(호스트 B)이 보내는 쪽(호스트 A)에 알리고
  // 보내는 쪽은 받을 수 있는 만큼만 보낸다. B에서 A로 가는 경로는 흐름 제어에서만, 버리는 노드는 맞추지 않을 때만 선명하다.
  it('흐름 제어에서만 받는 쪽에서 보내는 쪽으로 가는 알림이 있고, 맞추지 않을 때만 넘친 데이터를 버린다', async () => {
    render(<ReceiveBufferOverflowDiagram />)
    const hops = () => shownPaths().map((id) => [endAt(lineEnds(paths[id]).start)!, endAt(lineEnds(paths[id]).end)!])
    const inReceiver = (id: string) => id === 'receiver' || id === 'buffer' || contains(groupBox('receiver'), nodeBox(id))
    const inSender = (id: string) => id === 'sender' || (nodeIds.includes(id) && contains(groupBox('sender'), nodeBox(id)))
    const backwards = () => hops().filter(([from, to]) => inReceiver(from) && inSender(to))

    await select('맞추지 않으면')
    expect(backwards()).toEqual([])
    expect(isBright('dropped')).toBe(true)
    expect(isBright('send-limited')).toBe(false)
    expect(hops()).toContainEqual(['send-buffer', 'buffer'])
    expect(hops()).toContainEqual(['buffer', 'dropped'])
    expect(shownNotes()).not.toContain('notify-note')

    await select('흐름 제어')
    expect(backwards()).toEqual([['receiver', 'send-limited']])
    expect(isBright('dropped')).toBe(false)
    expect(isBright('send-limited')).toBe(true)
    expect(hops()).toContainEqual(['send-limited', 'buffer'])
    expect(hops()).not.toContainEqual(['buffer', 'dropped'])
    expect(note('notify-note')!.textContent).toBe('빈자리를 알림')

    // 두 장면 모두 응용 프로그램이 수신 버퍼에서 천천히 읽어 간다.
    expect(svg().querySelector('[data-link="read"]')).not.toBeNull()
    expect(endAt(lineEnds(paths.read).end)).toBe('app')

    const concept = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!
    const body = concept.paragraphs.join('\n')
    expect(body).toContain('그 뒤에 온 데이터는 넣어 둘 자리가 없어 버려진다')
    expect(body).toContain('B의 응용 프로그램은 다른 일을 하느라 받은 데이터를 천천히 읽어 간다')
    expect(body).toContain('흐름 제어가 있으면 B는 빈자리가 줄어든 만큼 더 받을 수 있는 양을 작게 알리고, A는 그 양을 넘겨 보내지 않는다')
  })
}

describe('ReceiveBufferOverflowDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<ReceiveBufferOverflowDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 276')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('흐름 제어')
      const tallShown = shownPaths()
      const tallNotes = shownNotes()
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 276')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '흐름 제어' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(shownNotes()).toEqual(tallNotes)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><ReceiveBufferOverflowDiagram /><ReceiveBufferOverflowDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '흐름 제어' })) })
      for (const path of figure.querySelectorAll('[data-path], [data-link]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<ReceiveBufferOverflowDiagram />)
    const text = visualsByTopicId[topicId].diagrams['receive-buffer-overflow']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(receiveBufferOverflowScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = receiveBufferOverflowScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 흐름 제어 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
