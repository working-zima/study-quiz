import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { ReceiveWindowCalcDiagram, receiveWindowCalcScenarios } from './ReceiveWindowCalcDiagram'

const topicId = 'tcp-flow-congestion'
const anchorConceptId = `${topicId}.receive-window`
const labels: Record<string, string> = {
  'freed': '읽어 가 비운 4000',
  'remain': '남은 데이터 6000',
  'empty': '처음부터 빈 6000',
  'app': '응용 프로그램',
  'formula': '16000 − 6000',
  'result': '수신 윈도우 10000',
  'notify': '윈도우 칸에 적어 알림',
}
const groupLabels: Record<string, string> = { buffer: '수신 버퍼 16000바이트' }
const noteLabels: Record<string, string> = { 'formula-note': '버퍼 크기 − 남은 양', 'sum-note': '4000 + 6000과 같음' }
// 곁말은 자기 시나리오에서만 보인다.
const noteScenarios: Record<string, string[]> = { 'formula-note': ['window'], 'sum-note': ['window'] }
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const cellIds = ['freed', 'remain', 'empty']

const tallPaths: Record<string, string> = {
  'read': 'M140 44 H176',
  'to-formula': 'M80 136 V156',
  'to-result': 'M80 188 V208',
  'to-notify': 'M80 240 V260',
}
const widePaths: Record<string, string> = {
  'read': 'M140 44 H176',
  'to-formula': 'M156 92 H176',
  'to-result': 'M280 92 H304',
  'to-notify': 'M364 108 V132',
}
// 경로마다 출발과 도착. 노드의 변이 먼저이고, 아니면 박스(그룹)의 변이다.
const ends: Record<string, [string, string]> = {
  'read': ['freed', 'app'],
  'to-formula': ['buffer', 'formula'],
  'to-result': ['formula', 'result'],
  'to-notify': ['result', 'notify'],
}

const question = '받는 쪽은 더 받을 수 있는 양을 어떻게 셀까?'
const figureName = '호스트 B의 수신 버퍼가 응용 프로그램이 읽어 가 비운 자리, 아직 남은 데이터, 처음부터 빈자리로 나뉘는 것과, 버퍼 크기에서 남은 데이터를 빼 수신 윈도우를 셈하는 차례를 보이는 도식'
const svgName = '수신 버퍼 박스 안에 읽어 가 비운 4000, 남은 데이터 6000, 처음부터 빈 6000 세 칸을 위에서 아래로 잇고, 박스 곁에 응용 프로그램과 16000 − 6000, 수신 윈도우 10000, 윈도우 칸에 적어 알림을 차례로 놓은 그림'
const idleCaption = '호스트 B의 수신 버퍼는 16000바이트이고, B는 데이터 10000바이트를 받아 둔 뒤 응용 프로그램이 그 가운데 4000바이트를 읽어 갔다. 버튼을 고르면 버퍼 안이 어떻게 나뉘는지와 B가 알릴 수신 윈도우를 셈하는 차례를 볼 수 있다.'
const legend = '왼쪽 박스는 호스트 B의 수신 버퍼이고, 세 칸은 위에서부터 응용 프로그램이 읽어 가 비운 자리, 받아 두었지만 아직 읽어 가지 않은 데이터, 처음부터 비어 있던 자리다. 칸의 높이는 바이트 수에 맞춘 것이 아니다. 화살표는 데이터가 가거나 셈이 이어지는 방향이다.'
const expectedScenarios = [
  {
    id: 'buffer', label: '버퍼 안',
    nodes: ['freed', 'remain', 'empty', 'app'],
    paths: ['read'],
    caption: 'B의 응용 프로그램이 받아 둔 10000바이트 가운데 4000바이트를 읽어 가 그 자리가 다시 비었다. 버퍼에는 아직 읽어 가지 않은 데이터 6000바이트가 남아 있고, 처음부터 비어 있던 자리 6000바이트가 있다.',
  },
  {
    id: 'window', label: '알릴 값',
    nodes: ['remain', 'formula', 'result', 'notify'],
    paths: ['to-formula', 'to-result', 'to-notify'],
    caption: '버퍼 크기 16000바이트에서 아직 남은 데이터 6000바이트를 빼면 B가 더 받을 수 있는 양 10000바이트가 된다. B는 이 값을 다음 확인 응답의 윈도우 칸에 적어 A에게 알린다.',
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
// 라벨에 적힌 바이트 수를 읽는다. 「16000 − 6000」처럼 수가 둘이면 둘 다 읽는다.
const numbersIn = (text: string) => Array.from(text.matchAll(/\d+/gu), ([value]) => Number(value))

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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 172] : [0, 0, 280, 300]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<ReceiveWindowCalcDiagram />)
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
    const { container } = render(<ReceiveWindowCalcDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(svg().querySelectorAll('[data-link]')).toHaveLength(0)
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<ReceiveWindowCalcDiagram />)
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
    render(<ReceiveWindowCalcDiagram />)
    const boxes = Array.from(svg().querySelectorAll('rect'), (rect) => readBox(rect))
    expect(boxes).toHaveLength(nodeIds.length + groupIds.length)
    expect(boxesOutsideViewBox(boxes, viewBox)).toEqual([])
    const buffer = groupBox('buffer')
    for (const id of nodeIds) {
      expect(label(id)).toBe(labels[id])
      expect(svg().querySelector(`[data-node="${id}"] text`)).toHaveAttribute('font-size', '10')
      expect(nodeBox(id).height).toBe(32)
      expect(svg().querySelector(`[data-node="${id}"] rect`)).toHaveClass('stroke-disabled')
      expect(estimateTextWidth(label(id), 10) * 1.15 + 12, id).toBeLessThanOrEqual(nodeBox(id).width)
      for (const other of nodeIds.filter((item) => item !== id)) expect(overlaps(nodeBox(id), nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
    }
    // 버퍼의 세 칸은 수신 버퍼 박스 안에, 응용 프로그램과 셈의 차례는 박스 밖에 둔다.
    for (const id of cellIds) expect(contains(buffer, nodeBox(id)), id).toBe(true)
    for (const id of nodeIds.filter((item) => !cellIds.includes(item))) expect(overlaps(buffer, nodeBox(id)), id).toBe(false)
    // 세 칸은 빈틈없이 위에서 아래로 잇는다.
    for (let i = 1; i < cellIds.length; i += 1) {
      expect(nodeBox(cellIds[i]).y, cellIds[i]).toBe(nodeBox(cellIds[i - 1]).y + 32)
      expect(nodeBox(cellIds[i]).x, cellIds[i]).toBe(nodeBox(cellIds[0]).x)
      expect(nodeBox(cellIds[i]).width, cellIds[i]).toBe(nodeBox(cellIds[0]).width)
    }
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
      for (let i = 0; i < texts.length; i += 1) {
        for (const other of texts.slice(i + 1)) expect(overlaps(texts[i], other), `${texts[i].id} ↔ ${other.id}`).toBe(false)
      }
      // 곁말은 박스 밖에 두고, 박스 변에서 위아래로 4 이상 떨어진다.
      for (const box of noteTexts) {
        expect(overlaps(box, buffer), box.id).toBe(false)
        for (const edge of [buffer.y, buffer.y + buffer.height]) {
          const crossesX = box.x < buffer.x + buffer.width && box.x + box.width > buffer.x
          if (crossesX) expect(box.y > edge + 4 || box.y + box.height < edge - 4, box.id).toBe(true)
        }
      }
    }
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  it('화살표 양 끝은 노드나 박스의 변에 닿고 어떤 선분도 노드 안이나 그룹 라벨을 지나거나 다른 화살표와 만나지 않는다', async () => {
    render(<ReceiveWindowCalcDiagram />)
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

  // 요점: 수신 윈도우는 버퍼 크기에서 아직 남은 데이터를 뺀 값이다. 라벨에 적힌 수를 읽어, 세 칸의 합이 버퍼 크기이고,
  // 결과가 「버퍼 − 남은 양」이며 읽어 가 비운 자리와 처음부터 빈자리를 합친 것과 같은지 본다.
  it('알릴 값의 수신 윈도우는 버퍼 크기에서 남은 데이터를 뺀 값이고, 비운 자리와 빈자리를 합친 것과 같다', async () => {
    render(<ReceiveWindowCalcDiagram />)
    const [bufferSize] = numbersIn(svg().querySelector('[data-group-label="buffer"]')!.textContent!)
    const [freed] = numbersIn(label('freed'))
    const [remain] = numbersIn(label('remain'))
    const [empty] = numbersIn(label('empty'))
    const [windowSize] = numbersIn(label('result'))
    expect(freed + remain + empty).toBe(bufferSize)
    expect(numbersIn(label('formula'))).toEqual([bufferSize, remain])
    expect(windowSize).toBe(bufferSize - remain)
    expect(windowSize).toBe(freed + empty)

    await select('버퍼 안')
    expect(isBright('result')).toBe(false)
    expect(isBright('freed')).toBe(true)
    expect(endAt(lineEnds(paths.read).start)).toBe('freed')
    expect(endAt(lineEnds(paths.read).end)).toBe('app')

    await select('알릴 값')
    for (const id of ['remain', 'formula', 'result', 'notify']) expect(isBright(id), id).toBe(true)
    for (const id of ['freed', 'empty', 'app']) expect(isBright(id), id).toBe(false)
    // 셈은 수신 버퍼 박스에서 시작해 결과를 거쳐 알림으로 이어진다.
    const hops = shownPaths().map((id) => [endAt(lineEnds(paths[id]).start), endAt(lineEnds(paths[id]).end)])
    expect(hops).toEqual([['buffer', 'formula'], ['formula', 'result'], ['result', 'notify']])

    const concept = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!
    const body = concept.paragraphs.join('\n')
    expect(body).toContain('그러면 버퍼에 남은 데이터는 10000 − 4000 = 6000바이트이고')
    expect(body).toContain('16000 − 6000 = 10000바이트가 된다')
    expect(body).toContain('처음부터 비어 있던 `6000`바이트와 응용 프로그램이 읽어 가 비운 `4000`바이트를 합친 것이다')
    expect(body).toContain('B는 다음에 보내는 확인 응답의 윈도우 칸에 `10000`을 적어 A에게 알린다')
  })
}

describe('ReceiveWindowCalcDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<ReceiveWindowCalcDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 300')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('알릴 값')
      const tallShown = shownPaths()
      const tallNotes = shownNotes()
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 172')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '알릴 값' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(shownNotes()).toEqual(tallNotes)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><ReceiveWindowCalcDiagram /><ReceiveWindowCalcDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '알릴 값' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<ReceiveWindowCalcDiagram />)
    const text = visualsByTopicId[topicId].diagrams['receive-window-calc']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(receiveWindowCalcScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = receiveWindowCalcScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 수신 윈도우 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
