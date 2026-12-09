import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { XonXoffDiagram, xonXoffScenarios } from './XonXoffDiagram'

const topicId = 'tcp-flow-congestion'
const anchorConceptId = `${topicId}.xon-xoff`
const labels: Record<string, string> = {
  'data-1': '글자',
  'xoff': 'XOFF(멈춤 문자)',
  'xon': 'XON(시작 문자)',
  'data-2': '이어 보낸 글자',
}
const groupLabels: Record<string, string> = { sender: '컴퓨터', receiver: '터미널' }
const noteLabels: Record<string, string> = {
  full: '터미널이 더 받을 수 없음',
  stopped: '컴퓨터가 출력을 멈춤',
  ready: '터미널이 다시 받을 수 있음',
}
// 곁말은 자기 시나리오에서만 보인다.
const noteScenarios: Record<string, string[]> = { full: ['stop'], stopped: ['stop'], ready: ['resume'] }
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const characterIds = ['xoff', 'xon']

const tallPaths: Record<string, string> = {
  'data1-out': 'M60 48 H74',
  'data1-in': 'M206 48 H220',
  'xoff-out': 'M220 112 H206',
  'xoff-in': 'M74 112 H60',
  'xon-out': 'M220 200 H206',
  'xon-in': 'M74 200 H60',
  'data2-out': 'M60 252 H74',
  'data2-in': 'M206 252 H220',
}
const widePaths: Record<string, string> = {
  'data1-out': 'M96 48 H152',
  'data1-in': 'M288 48 H344',
  'xoff-out': 'M344 112 H288',
  'xoff-in': 'M152 112 H96',
  'xon-out': 'M344 200 H288',
  'xon-in': 'M152 200 H96',
  'data2-out': 'M96 252 H152',
  'data2-in': 'M288 252 H344',
}
// 경로마다 출발과 도착. 노드의 변이 먼저이고, 아니면 기둥(그룹)의 변이다.
const ends: Record<string, [string, string]> = {
  'data1-out': ['sender', 'data-1'],
  'data1-in': ['data-1', 'receiver'],
  'xoff-out': ['receiver', 'xoff'],
  'xoff-in': ['xoff', 'sender'],
  'xon-out': ['receiver', 'xon'],
  'xon-in': ['xon', 'sender'],
  'data2-out': ['sender', 'data-2'],
  'data2-in': ['data-2', 'receiver'],
}

const question = '받는 쪽은 어떻게 보내는 쪽을 잠시 멈출까?'
const figureName = '컴퓨터가 터미널로 글자를 보내는 중에, 터미널이 멈춤 문자 XOFF로 컴퓨터의 출력을 멈추게 하고 시작 문자 XON으로 다시 잇게 하는 차례를 보이는 도식'
const svgName = '왼쪽 컴퓨터 기둥과 오른쪽 터미널 기둥 사이에 글자, XOFF(멈춤 문자), XON(시작 문자), 이어 보낸 글자를 위에서 아래로 차례대로 놓은 그림'
const idleCaption = '컴퓨터가 터미널로 글자를 보내고, 컴퓨터에는 출력 쪽 XON/XOFF가 켜져 있다. 버튼을 고르면 터미널이 컴퓨터의 출력을 멈추게 하는 차례와 다시 잇게 하는 차례를 볼 수 있다.'
const legend = '왼쪽 기둥은 보내는 쪽 컴퓨터, 오른쪽 기둥은 받는 쪽 터미널이다. 두 기둥 사이의 노드는 위에서 아래로 일어나는 차례이고, 노드 양옆의 화살표는 그것이 가는 방향이다. XOFF와 XON은 글자가 오가는 바로 그 통로로 가는 글자다.'
const expectedScenarios = [
  {
    id: 'stop', label: '멈추게 하기',
    nodes: ['data-1', 'xoff'],
    paths: ['data1-out', 'data1-in', 'xoff-out', 'xoff-in'],
    caption: '컴퓨터가 터미널로 글자를 보내다가, 터미널이 잠시 더 받을 수 없게 되면 멈춤 문자 XOFF를 컴퓨터로 보낸다. 컴퓨터는 이 글자를 알아보고 터미널로 보내던 출력을 멈춘다.',
  },
  {
    id: 'resume', label: '다시 잇기',
    nodes: ['xon', 'data-2'],
    paths: ['xon-out', 'xon-in', 'data2-out', 'data2-in'],
    caption: '터미널이 다시 받을 수 있게 되면 시작 문자 XON을 컴퓨터로 보낸다. 이 글자를 받은 컴퓨터는 멈췄던 출력을 터미널로 이어 보낸다.',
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

// 경로 끝이 닿은 곳 — 노드의 변이 먼저고, 아니면 기둥의 변이다.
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 292] : [0, 0, 280, 292]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<XonXoffDiagram />)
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
    const { container } = render(<XonXoffDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 보이고 기둥은 흐려지지 않는다', async (scenario) => {
    const { container } = render(<XonXoffDiagram />)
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

  it(`모든 rect가 ${viewBox[2]}×${viewBox[3]} 안에 있고 라벨·곁말·기둥 라벨이 자리에 들어간다`, async () => {
    render(<XonXoffDiagram />)
    const boxes = Array.from(svg().querySelectorAll('rect'), (rect) => readBox(rect))
    expect(boxes).toHaveLength(nodeIds.length + groupIds.length)
    expect(boxesOutsideViewBox(boxes, viewBox)).toEqual([])
    const sender = groupBox('sender')
    const receiver = groupBox('receiver')
    // 왼쪽 기둥이 보내는 쪽, 오른쪽 기둥이 받는 쪽이고, 노드는 모두 두 기둥 사이에 있다.
    expect(sender.x + sender.width).toBeLessThan(receiver.x)
    for (const id of nodeIds) {
      expect(label(id)).toBe(labels[id])
      expect(svg().querySelector(`[data-node="${id}"] text`)).toHaveAttribute('font-size', '10')
      expect(nodeBox(id).height).toBe(32)
      expect(svg().querySelector(`[data-node="${id}"] rect`)).toHaveClass('stroke-disabled')
      expect(estimateTextWidth(label(id), 10) * 1.15 + 12, id).toBeLessThanOrEqual(nodeBox(id).width)
      expect(nodeBox(id).x, id).toBeGreaterThan(sender.x + sender.width)
      expect(nodeBox(id).x + nodeBox(id).width, id).toBeLessThan(receiver.x)
      for (const other of nodeIds.filter((item) => item !== id)) expect(overlaps(nodeBox(id), nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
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
      // 곁말은 두 기둥 사이의 빈자리에 두고, 노드에서 위아래로 4 이상 떨어진다.
      for (const box of noteTexts) {
        expect(box.x, box.id).toBeGreaterThan(sender.x + sender.width)
        expect(box.x + box.width, box.id).toBeLessThan(receiver.x)
        for (const id of nodeIds) {
          const node = nodeBox(id)
          expect(box.y > node.y + node.height + 4 || box.y + box.height < node.y - 4, `${box.id} ↔ ${id}`).toBe(true)
        }
      }
    }
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  it('화살표 양 끝은 노드나 기둥의 변에 닿고 어떤 선분도 노드 안이나 기둥 라벨을 지나거나 다른 화살표와 만나지 않는다', async () => {
    render(<XonXoffDiagram />)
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

  // 요점: 멈추게 할 때도 다시 잇게 할 때도 받는 쪽(터미널)에서 보내는 쪽(컴퓨터)으로 가는 것은 글자 하나뿐이다 —
  // 멈추게 하기에서는 XOFF, 다시 잇기에서는 XON이고, 두 시나리오의 선명한 문자 노드는 겹치지 않는다.
  it('터미널에서 컴퓨터로 가는 것은 시나리오마다 문자 하나(XOFF 또는 XON)이고 두 시나리오의 문자는 겹치지 않는다', async () => {
    render(<XonXoffDiagram />)
    const hops = () => shownPaths().map((id) => [endAt(lineEnds(paths[id]).start)!, endAt(lineEnds(paths[id]).end)!])
    // 한 노드로 들어오는 경로와 그 노드에서 나가는 경로를 이어, 어느 기둥에서 어느 기둥으로 가는 노드인지 가린다.
    const travelling = (from: string, to: string) => nodeIds.filter((id) => (
      hops().some(([start, end]) => start === from && end === id) && hops().some(([start, end]) => start === id && end === to)
    ))

    await select('멈추게 하기')
    expect(travelling('receiver', 'sender')).toEqual(['xoff'])
    expect(travelling('sender', 'receiver')).toEqual(['data-1'])
    const stopCharacters = characterIds.filter(isBright)
    expect(stopCharacters).toEqual(['xoff'])
    expect(label('xoff')).toContain('XOFF')
    expect(note('stopped')!.textContent).toBe('컴퓨터가 출력을 멈춤')
    // 터미널이 더 받을 수 없게 된 것은 XOFF보다 앞이고, 컴퓨터가 멈춘 것은 XOFF보다 뒤다.
    expect(Number(note('full')!.getAttribute('y'))).toBeLessThan(nodeBox('xoff').y)
    expect(Number(note('stopped')!.getAttribute('y')) - 9).toBeGreaterThan(nodeBox('xoff').y + 32)

    await select('다시 잇기')
    expect(travelling('receiver', 'sender')).toEqual(['xon'])
    expect(travelling('sender', 'receiver')).toEqual(['data-2'])
    const resumeCharacters = characterIds.filter(isBright)
    expect(resumeCharacters).toEqual(['xon'])
    expect(label('xon')).toContain('XON')
    expect(stopCharacters.filter((id) => resumeCharacters.includes(id))).toEqual([])
    expect(Number(note('ready')!.getAttribute('y'))).toBeLessThan(nodeBox('xon').y)

    // 차례는 위에서 아래로 — 글자, XOFF, XON, 이어 보낸 글자.
    const order = nodeIds.map((id) => nodeBox(id).y)
    expect([...order].sort((a, b) => a - b)).toEqual(order)

    const concept = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!
    const body = concept.paragraphs.join('\n')
    expect(body).toContain('두 글자는 알림을 위한 선을 따로 두지 않고, 데이터가 오가는 바로 그 통로로 보낸다')
    expect(body).toContain('그러다 터미널이 잠시 더 받을 수 없게 되면 멈춤 문자 XOFF, 곧 DC3을 컴퓨터로 보낸다')
    expect(body).toContain('터미널이 다시 받을 수 있게 되면 시작 문자 XON, 곧 DC1을 보내고, 컴퓨터는 멈췄던 출력을 터미널로 이어 보낸다')
  })
}

describe('XonXoffDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·기둥 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<XonXoffDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 292')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('멈추게 하기')
      const tallShown = shownPaths()
      const tallNotes = shownNotes()
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 292')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '멈추게 하기' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(shownNotes()).toEqual(tallNotes)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><XonXoffDiagram /><XonXoffDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '멈추게 하기' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<XonXoffDiagram />)
    const text = visualsByTopicId[topicId].diagrams['xon-xoff']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(xonXoffScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = xonXoffScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 XON/XOFF 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
