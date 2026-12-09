import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { DuplicateAckDiagram, duplicateAckScenarios } from './DuplicateAckDiagram'

const topicId = 'tcp-retransmission'
const anchorConceptId = `${topicId}.duplicate-ack`
const labels: Record<string, string> = {
  'seg-20001': '순서 번호 20001',
  'ack-first': 'ACK 21001',
  'seg-21001': '순서 번호 21001',
  'seg-22001': '순서 번호 22001',
  'dup-1': 'ACK 21001',
  'seg-23001': '순서 번호 23001',
  'dup-2': 'ACK 21001',
  'seg-24001': '순서 번호 24001',
  'dup-3': 'ACK 21001',
  'late-21001': '순서 번호 21001',
  'ack-23001': 'ACK 23001',
}
const groupLabels: Record<string, string> = { sender: '호스트 A', receiver: '호스트 B' }
const noteLabels: Record<string, string> = {
  'lost': '사라짐',
  'hold-22001': '받아 둠',
  'hold-23001': '받아 둠',
  'hold-24001': '받아 둠',
  'count': 'A는 ACK 21001을 네 번 받음',
  'late': '늦게 닿음',
}
// 곁말마다 보이는 시나리오. 22001 세그먼트를 받아 두는 것은 두 시나리오에서 같다.
const noteScenarios: Record<string, string[]> = {
  'lost': ['loss'],
  'hold-22001': ['loss', 'reorder'],
  'hold-23001': ['loss'],
  'hold-24001': ['loss'],
  'count': ['loss'],
  'late': ['reorder'],
}
// 받는 쪽 기둥 안의 곁말은 그 세그먼트와 같은 줄에 놓인다.
const receiverNoteRow: Record<string, string> = {
  'lost': 'seg-21001',
  'hold-22001': 'seg-22001',
  'hold-23001': 'seg-23001',
  'hold-24001': 'seg-24001',
  'late': 'late-21001',
}
// 두 기둥 사이의 곁말은 세 번째 중복 ACK 바로 아래, 늦게 닿은 세그먼트 위의 빈자리에 놓인다.
const laneNoteBetween: Record<string, [string, string]> = { count: ['dup-3', 'late-21001'] }
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const ackIds = ['ack-first', 'dup-1', 'dup-2', 'dup-3', 'ack-23001']
// 일어나는 차례 — 위에서 아래로 이 차례대로 놓인다. 늦게 닿은 세그먼트와 그 뒤 확인 응답은 맨 아래에 따로 둔다.
const chronology = ['seg-20001', 'ack-first', 'seg-21001', 'seg-22001', 'dup-1', 'seg-23001', 'dup-2', 'seg-24001', 'dup-3', 'late-21001', 'ack-23001']

const tallPaths: Record<string, string> = {
  'seg20001-out': 'M60 48 H74',
  'seg20001-in': 'M206 48 H220',
  'ack-first-out': 'M220 92 H206',
  'ack-first-in': 'M74 92 H60',
  'seg21001-out': 'M60 136 H74',
  'seg22001-out': 'M60 180 H74',
  'seg22001-in': 'M206 180 H220',
  'dup1-out': 'M220 224 H206',
  'dup1-in': 'M74 224 H60',
  'seg23001-out': 'M60 268 H74',
  'seg23001-in': 'M206 268 H220',
  'dup2-out': 'M220 312 H206',
  'dup2-in': 'M74 312 H60',
  'seg24001-out': 'M60 356 H74',
  'seg24001-in': 'M206 356 H220',
  'dup3-out': 'M220 400 H206',
  'dup3-in': 'M74 400 H60',
  'late-in': 'M206 456 H220',
  'ack23001-out': 'M220 500 H206',
  'ack23001-in': 'M74 500 H60',
}
const widePaths: Record<string, string> = {
  'seg20001-out': 'M96 48 H152',
  'seg20001-in': 'M288 48 H344',
  'ack-first-out': 'M344 92 H288',
  'ack-first-in': 'M152 92 H96',
  'seg21001-out': 'M96 136 H152',
  'seg22001-out': 'M96 180 H152',
  'seg22001-in': 'M288 180 H344',
  'dup1-out': 'M344 224 H288',
  'dup1-in': 'M152 224 H96',
  'seg23001-out': 'M96 268 H152',
  'seg23001-in': 'M288 268 H344',
  'dup2-out': 'M344 312 H288',
  'dup2-in': 'M152 312 H96',
  'seg24001-out': 'M96 356 H152',
  'seg24001-in': 'M288 356 H344',
  'dup3-out': 'M344 400 H288',
  'dup3-in': 'M152 400 H96',
  'late-in': 'M288 456 H344',
  'ack23001-out': 'M344 500 H288',
  'ack23001-in': 'M152 500 H96',
}
// 경로마다 출발과 도착. 보내는 쪽·받는 쪽은 기둥(그룹)의 변이고, 나머지는 노드의 변이다.
// 처음 보낸 21001 세그먼트는 그 줄에서 받는 쪽에 닿는 경로가 없다 — 사라졌거나, 늦어져 맨 아래 줄에서야 닿는다.
const ends: Record<string, [string, string]> = {
  'seg20001-out': ['sender', 'seg-20001'],
  'seg20001-in': ['seg-20001', 'receiver'],
  'ack-first-out': ['receiver', 'ack-first'],
  'ack-first-in': ['ack-first', 'sender'],
  'seg21001-out': ['sender', 'seg-21001'],
  'seg22001-out': ['sender', 'seg-22001'],
  'seg22001-in': ['seg-22001', 'receiver'],
  'dup1-out': ['receiver', 'dup-1'],
  'dup1-in': ['dup-1', 'sender'],
  'seg23001-out': ['sender', 'seg-23001'],
  'seg23001-in': ['seg-23001', 'receiver'],
  'dup2-out': ['receiver', 'dup-2'],
  'dup2-in': ['dup-2', 'sender'],
  'seg24001-out': ['sender', 'seg-24001'],
  'seg24001-in': ['seg-24001', 'receiver'],
  'dup3-out': ['receiver', 'dup-3'],
  'dup3-in': ['dup-3', 'sender'],
  'late-in': ['late-21001', 'receiver'],
  'ack23001-out': ['receiver', 'ack-23001'],
  'ack23001-in': ['ack-23001', 'sender'],
}

const commonPaths = ['seg20001-out', 'seg20001-in', 'ack-first-out', 'ack-first-in', 'seg21001-out', 'seg22001-out', 'seg22001-in', 'dup1-out', 'dup1-in']
const question = '세그먼트 하나가 빠지면 확인 응답은 어떻게 될까?'
const figureName = 'TCP에서 세그먼트 하나가 사라졌을 때와 늦게 닿았을 때, 받는 쪽이 보내는 확인 응답 번호가 어떻게 되는지 견주는 도식'
const svgName = '호스트 A와 호스트 B 두 기둥 사이에 순서 번호 20001, ACK 21001, 순서 번호 21001, 순서 번호 22001, ACK 21001, 순서 번호 23001, ACK 21001, 순서 번호 24001, ACK 21001, 순서 번호 21001, ACK 23001을 위에서 아래로 놓은 그림'
const idleCaption = '호스트 A가 1,000바이트씩 실은 세그먼트를 순서 번호 20001부터 차례로 보내는 장면이다. 버튼을 고르면 21001 세그먼트가 사라졌을 때와 늦게 닿았을 때 B가 어떤 확인 응답을 보내는지 볼 수 있다.'
const legend = '왼쪽 기둥은 보내는 쪽 호스트 A, 오른쪽 기둥은 받는 쪽 호스트 B다. 가운데 노드는 오가는 세그먼트나 확인 응답이고, 위에서 아래로 일어나는 차례대로 놓였다. ACK 21001은 확인 응답 번호가 21001인 확인 응답이다. 화살표는 가는 방향이고, B에 닿지 않고 끊긴 화살표는 그 세그먼트가 그때 닿지 못했다는 뜻이다. B 기둥 안의 곁말은 같은 줄의 세그먼트가 B에서 어떻게 되었는지다.'
const expectedScenarios = [
  {
    id: 'loss', label: '사라졌을 때',
    nodes: ['seg-20001', 'ack-first', 'seg-21001', 'seg-22001', 'dup-1', 'seg-23001', 'dup-2', 'seg-24001', 'dup-3'],
    paths: [...commonPaths, 'seg23001-out', 'seg23001-in', 'dup2-out', 'dup2-in', 'seg24001-out', 'seg24001-in', 'dup3-out', 'dup3-in'],
    caption: '21001 세그먼트가 사라져 B는 뒤의 세 세그먼트를 받을 때마다 받아 두지만, 21001번부터가 비어 있어 확인 응답 번호는 계속 21001이다. A는 ACK 21001을 네 번 받고, 첫 번째 뒤의 셋이 중복 ACK다.',
  },
  {
    id: 'reorder', label: '늦게 닿았을 때',
    nodes: ['seg-20001', 'ack-first', 'seg-21001', 'seg-22001', 'dup-1', 'late-21001', 'ack-23001'],
    paths: [...commonPaths, 'late-in', 'ack23001-out', 'ack23001-in'],
    caption: '21001 세그먼트가 사라지지 않고 22001 세그먼트보다 늦게 닿았다. B는 22001 세그먼트를 받아 두고 중복 ACK 21001을 한 번 보낸 뒤, 21001 세그먼트로 빈자리가 채워지면 ACK 23001을 보낸다. 차례만 바뀌어도 중복 ACK가 생긴다.',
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
const ackNumber = (id: string) => Number(label(id).replace('ACK ', ''))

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

// 경로 끝이 닿은 곳 — 노드의 변이 먼저고, 아니면 두 기둥의 변이다.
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 532] : [0, 0, 280, 532]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<DuplicateAckDiagram />)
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
    const { container } = render(<DuplicateAckDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<DuplicateAckDiagram />)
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
    render(<DuplicateAckDiagram />)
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
      // 노드는 모두 두 기둥 사이에 놓인다.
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
    const lane = { id: 'lane', x: sender.x + sender.width, y: sender.y, width: receiver.x - sender.x - sender.width, height: sender.height }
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
        if (id in receiverNoteRow) {
          // 받는 쪽 기둥 안, 그 세그먼트와 같은 줄.
          expect(contains(receiver, box), id).toBe(true)
          const row = nodeBox(receiverNoteRow[id])
          expect(box.y, id).toBeGreaterThanOrEqual(row.y)
          expect(box.y + box.height, id).toBeLessThanOrEqual(row.y + row.height)
        } else {
          // 두 기둥 사이, 세 번째 중복 ACK 바로 아래의 빈자리 — 위아래로 4 이상 비운다.
          const [above, below] = laneNoteBetween[id]
          expect(contains(lane, box), id).toBe(true)
          expect(box.y, id).toBeGreaterThanOrEqual(nodeBox(above).y + 32 + 4)
          expect(box.y + box.height, id).toBeLessThanOrEqual(nodeBox(below).y - 4)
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

  it('화살표 양 끝은 노드나 기둥의 변에 닿고 어떤 선분도 노드 안이나 그룹 라벨을 지나거나 다른 화살표와 만나지 않는다', async () => {
    render(<DuplicateAckDiagram />)
    expect(new Set(Object.keys(paths))).toEqual(new Set(Object.keys(ends)))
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

  // 요점: 세그먼트가 사라지면 B가 보내는 확인 응답은 모두 빈자리의 번호 21001에 멈추고, A에 셋 넘게 닿는다.
  // 차례만 바뀌면 중복 ACK는 하나만 생기고, 늦은 세그먼트가 빈자리를 채운 뒤의 확인 응답 번호는 21001보다 크다.
  it('사라지면 확인 응답 번호가 21001에 멈추고, 늦게 닿으면 중복 ACK 하나 뒤에 번호가 커진다', async () => {
    render(<DuplicateAckDiagram />)
    const hops = () => shownPaths().map((id) => [endAt(lineEnds(paths[id]).start), endAt(lineEnds(paths[id]).end)])
    const byRow = (ids: string[]) => [...ids].sort((a, b) => nodeBox(a).y - nodeBox(b).y)

    await select('사라졌을 때')
    const lossAcks = byRow(ackIds.filter(isBright))
    expect(lossAcks.length).toBeGreaterThanOrEqual(3)
    expect(new Set(lossAcks.map(ackNumber))).toEqual(new Set([21001]))
    for (const id of lossAcks) expect(hops()).toContainEqual([id, 'sender'])
    expect(hops()).toContainEqual(['sender', 'seg-21001'])
    expect(hops()).not.toContainEqual(['seg-21001', 'receiver'])
    for (const id of ['seg-22001', 'seg-23001', 'seg-24001']) expect(hops()).toContainEqual([id, 'receiver'])
    for (const id of ['hold-22001', 'hold-23001', 'hold-24001']) expect(note(id)!.textContent).toBe('받아 둠')
    expect(note('lost')!.textContent).toBe('사라짐')
    expect(note('count')!.textContent).toBe(`A는 ACK 21001을 ${['한', '두', '세', '네'][lossAcks.length - 1]} 번 받음`)
    expect(isBright('late-21001')).toBe(false)

    await select('늦게 닿았을 때')
    const reorderAcks = byRow(ackIds.filter(isBright))
    expect(reorderAcks.filter((id) => ackNumber(id) === 21001)).toEqual(['ack-first', 'dup-1'])
    expect(ackNumber(reorderAcks[reorderAcks.length - 1])).toBeGreaterThan(21001)
    expect(hops()).toContainEqual(['sender', 'seg-21001'])
    expect(hops()).not.toContainEqual(['seg-21001', 'receiver'])
    expect(hops()).toContainEqual(['late-21001', 'receiver'])
    expect(label('late-21001')).toBe(label('seg-21001'))
    expect(nodeBox('late-21001').y).toBeGreaterThan(nodeBox('dup-1').y)
    expect(nodeBox('ack-23001').y).toBeGreaterThan(nodeBox('late-21001').y)
    expect(note('late')!.textContent).toBe('늦게 닿음')
    expect(note('lost')).toBeNull()

    const concept = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!
    const body = concept.paragraphs.join('\n')
    for (const phrase of [
      '순서 번호는 차례로 `20001`·`21001`·`22001`·`23001`·`24001`이고',
      '이 가운데 `21001` 세그먼트가 오는 길에 사라졌다',
      'A는 확인 응답 번호 `21001`을 모두 네 번 받는다',
      '뒤의 세 번이 같은 번호로 되풀이해 온 중복 ACK다',
      'B는 `22001` 세그먼트를 받을 때 중복 ACK `21001`을 한 번 보낸다',
      'B는 확인 응답 번호 `23001`을 보낸다',
    ]) {
      expect(body, phrase).toContain(phrase)
    }
  })
}

describe('DuplicateAckDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<DuplicateAckDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 532')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('늦게 닿았을 때')
      const tallShown = shownPaths()
      const tallNotes = shownNotes()
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 532')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '늦게 닿았을 때' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(shownNotes()).toEqual(tallNotes)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><DuplicateAckDiagram /><DuplicateAckDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '사라졌을 때' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<DuplicateAckDiagram />)
    const text = visualsByTopicId[topicId].diagrams['duplicate-ack']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(duplicateAckScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = duplicateAckScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 중복 ACK 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
