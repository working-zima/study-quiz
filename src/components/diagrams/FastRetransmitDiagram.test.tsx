import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { FastRetransmitDiagram, fastRetransmitScenarios } from './FastRetransmitDiagram'

const topicId = 'tcp-retransmission'
const anchorConceptId = `${topicId}.fast-retransmit`
const labels: Record<string, string> = {
  'seg-21001': '순서 번호 21001',
  'seg-22001': '순서 번호 22001',
  'dup-1': 'ACK 21001',
  'seg-23001': '순서 번호 23001',
  'dup-2': 'ACK 21001',
  'seg-24001': '순서 번호 24001',
  'dup-3': 'ACK 21001',
  'fast-resend': '순서 번호 21001',
  'ack-25001': 'ACK 25001',
  'timer-expired': '타이머 끝남',
  'timer-resend': '순서 번호 21001',
  'ack-25001-late': 'ACK 25001',
}
const groupLabels: Record<string, string> = { sender: '호스트 A', receiver: '호스트 B' }
const noteLabels: Record<string, string> = {
  'lost': '사라짐',
  'hold-22001': '받아 둠',
  'hold-23001': '받아 둠',
  'hold-24001': '받아 둠',
  'first': '첫째',
  'second': '둘째',
  'third': '셋째',
  'fill-fast': '빈자리 채움',
  'wait': '기다림',
  'fill-timer': '빈자리 채움',
}
// 곁말마다 보이는 시나리오. 21001 세그먼트가 사라지고 뒤의 셋을 받아 두는 것은 두 시나리오에서 같다.
const noteScenarios: Record<string, string[]> = {
  'lost': ['fast', 'timer'],
  'hold-22001': ['fast', 'timer'],
  'hold-23001': ['fast', 'timer'],
  'hold-24001': ['fast', 'timer'],
  'first': ['fast'],
  'second': ['fast'],
  'third': ['fast'],
  'fill-fast': ['fast'],
  'wait': ['timer'],
  'fill-timer': ['timer'],
}
// 받는 쪽 박스 안의 곁말은 그 세그먼트와 같은 줄에 놓인다.
const receiverNoteRow: Record<string, string> = {
  'lost': 'seg-21001',
  'hold-22001': 'seg-22001',
  'hold-23001': 'seg-23001',
  'hold-24001': 'seg-24001',
  'fill-fast': 'fast-resend',
  'fill-timer': 'timer-resend',
}
// 보내는 쪽 박스 안의 첫째·둘째·셋째는 그 중복 ACK와 같은 줄에 놓인다.
const senderNoteRow: Record<string, string> = { first: 'dup-1', second: 'dup-2', third: 'dup-3' }
// 「기다림」은 보내는 쪽 박스 안, 셋째 중복 ACK와 타이머 끝남 사이의 빈자리에 놓인다.
const senderNoteBetween: Record<string, [string, string]> = { wait: ['dup-3', 'timer-expired'] }
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const laneIds = nodeIds.filter((id) => id !== 'timer-expired')
const dupIds = ['dup-1', 'dup-2', 'dup-3']
// 일어나는 차례 — 위에서 아래로 이 차례대로 놓인다. 타이머를 기다리는 경우의 셋은 맨 아래에 따로 둔다.
const chronology = ['seg-21001', 'seg-22001', 'dup-1', 'seg-23001', 'dup-2', 'seg-24001', 'dup-3', 'fast-resend', 'ack-25001', 'timer-expired', 'timer-resend', 'ack-25001-late']

const tallPaths: Record<string, string> = {
  'seg21001-out': 'M88 48 H100',
  'seg22001-out': 'M88 92 H100',
  'seg22001-in': 'M204 92 H216',
  'dup1-out': 'M216 136 H204',
  'dup1-in': 'M100 136 H88',
  'seg23001-out': 'M88 180 H100',
  'seg23001-in': 'M204 180 H216',
  'dup2-out': 'M216 224 H204',
  'dup2-in': 'M100 224 H88',
  'seg24001-out': 'M88 268 H100',
  'seg24001-in': 'M204 268 H216',
  'dup3-out': 'M216 312 H204',
  'dup3-in': 'M100 312 H88',
  'fast-out': 'M88 356 H100',
  'fast-in': 'M204 356 H216',
  'ack25001-out': 'M216 400 H204',
  'ack25001-in': 'M100 400 H88',
  'timer-out': 'M88 488 H100',
  'timer-in': 'M204 488 H216',
  'late-ack-out': 'M216 532 H204',
  'late-ack-in': 'M100 532 H88',
}
const widePaths: Record<string, string> = {
  'seg21001-out': 'M176 48 H208',
  'seg22001-out': 'M176 92 H208',
  'seg22001-in': 'M320 92 H352',
  'dup1-out': 'M352 136 H320',
  'dup1-in': 'M208 136 H176',
  'seg23001-out': 'M176 180 H208',
  'seg23001-in': 'M320 180 H352',
  'dup2-out': 'M352 224 H320',
  'dup2-in': 'M208 224 H176',
  'seg24001-out': 'M176 268 H208',
  'seg24001-in': 'M320 268 H352',
  'dup3-out': 'M352 312 H320',
  'dup3-in': 'M208 312 H176',
  'fast-out': 'M176 356 H208',
  'fast-in': 'M320 356 H352',
  'ack25001-out': 'M352 400 H320',
  'ack25001-in': 'M208 400 H176',
  'timer-out': 'M176 488 H208',
  'timer-in': 'M320 488 H352',
  'late-ack-out': 'M352 532 H320',
  'late-ack-in': 'M208 532 H176',
}
// 경로마다 출발과 도착. 보내는 쪽·받는 쪽은 박스(그룹)의 변이고, 나머지는 노드의 변이다.
// 21001 세그먼트를 처음 보낸 줄에는 받는 쪽에 닿는 경로가 없다 — 오는 길에 사라졌다.
const ends: Record<string, [string, string]> = {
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
  'fast-out': ['sender', 'fast-resend'],
  'fast-in': ['fast-resend', 'receiver'],
  'ack25001-out': ['receiver', 'ack-25001'],
  'ack25001-in': ['ack-25001', 'sender'],
  'timer-out': ['sender', 'timer-resend'],
  'timer-in': ['timer-resend', 'receiver'],
  'late-ack-out': ['receiver', 'ack-25001-late'],
  'late-ack-in': ['ack-25001-late', 'sender'],
}

const commonNodes = ['seg-21001', 'seg-22001', 'dup-1', 'seg-23001', 'dup-2', 'seg-24001', 'dup-3']
const commonPaths = ['seg21001-out', 'seg22001-out', 'seg22001-in', 'dup1-out', 'dup1-in', 'seg23001-out', 'seg23001-in', 'dup2-out', 'dup2-in', 'seg24001-out', 'seg24001-in', 'dup3-out', 'dup3-in']
const question = '타이머가 끝나기 전에 다시 보낼 수 있을까?'
const figureName = 'TCP에서 세그먼트 하나가 사라졌을 때, 보내는 쪽이 셋째 중복 ACK에서 곧바로 다시 보내는 경우와 재전송 타이머가 끝날 때까지 기다렸다가 다시 보내는 경우를 견주는 도식'
const svgName = '호스트 A와 호스트 B 두 박스 사이에 순서 번호 21001, 순서 번호 22001, ACK 21001, 순서 번호 23001, ACK 21001, 순서 번호 24001, ACK 21001, 순서 번호 21001, ACK 25001, 순서 번호 21001, ACK 25001을 위에서 아래로 놓고, 호스트 A 박스 안에 타이머 끝남을 둔 그림'
const idleCaption = '호스트 A가 20001 세그먼트의 확인 응답 ACK 21001을 받은 뒤의 장면이다. 21001 세그먼트는 오는 길에 사라지고, 뒤의 세 세그먼트는 B에 닿는다. 버튼을 고르면 A가 21001 세그먼트를 언제 다시 보내는지 볼 수 있다.'
const legend = '왼쪽 박스는 보내는 쪽 호스트 A, 오른쪽 박스는 받는 쪽 호스트 B다. 가운데 노드는 오가는 세그먼트나 확인 응답이고, 위에서 아래로 일어나는 차례대로 놓였다. ACK 21001은 확인 응답 번호가 21001인 확인 응답, 곧 21001번 바이트부터 보내 달라는 알림이다. B에 닿지 않고 끊긴 화살표는 그 세그먼트가 사라졌다는 뜻이다. A 박스의 첫째·둘째·셋째는 A가 받은 중복 ACK의 차례이고, A가 21001 세그먼트를 다시 보내는 자리는 시나리오마다 다르다.'
const expectedScenarios = [
  {
    id: 'fast', label: '중복 ACK 셋에서',
    nodes: [...commonNodes, 'fast-resend', 'ack-25001'],
    paths: [...commonPaths, 'fast-out', 'fast-in', 'ack25001-out', 'ack25001-in'],
    caption: 'A는 중복 ACK 21001을 첫째, 둘째, 셋째로 받는다. 셋째를 받는 순간 재전송 타이머가 끝나기를 기다리지 않고 21001 세그먼트를 다시 보낸다. B는 빈자리를 채워 25000번까지 빠짐없이 받았으므로 ACK 25001을 보낸다.',
  },
  {
    id: 'timer', label: '타이머를 기다리면',
    nodes: [...commonNodes, 'timer-expired', 'timer-resend', 'ack-25001-late'],
    paths: [...commonPaths, 'timer-out', 'timer-in', 'late-ack-out', 'late-ack-in'],
    caption: '빠른 재전송을 하지 않으면 A는 중복 ACK 21001을 셋 받아도 다시 보내지 않고, 재전송 타이머가 끝날 때까지 기다린다. 타이머가 끝나서야 21001 세그먼트를 다시 보내므로, 같은 ACK 25001을 그만큼 늦게 받는다.',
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 564] : [0, 0, 280, 564]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<FastRetransmitDiagram />)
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
    const { container } = render(<FastRetransmitDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<FastRetransmitDiagram />)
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
    render(<FastRetransmitDiagram />)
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
    // 오가는 세그먼트와 확인 응답은 두 박스 사이에, 타이머 끝남은 보내는 쪽 박스 안에 놓인다.
    for (const id of laneIds) {
      const box = nodeBox(id)
      expect(box.x, id).toBeGreaterThan(sender.x + sender.width)
      expect(box.x + box.width, id).toBeLessThan(receiver.x)
      expect(box.y, id).toBeGreaterThan(sender.y)
      expect(box.y + box.height, id).toBeLessThan(sender.y + sender.height)
    }
    expect(contains(sender, nodeBox('timer-expired'))).toBe(true)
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
        const box = textBox(element, id)
        if (id in receiverNoteRow || id in senderNoteRow) {
          // 받는 쪽 곁말은 B 박스 안, 첫째·둘째·셋째는 A 박스 안의 그 노드와 같은 줄.
          expect(contains(id in receiverNoteRow ? receiver : sender, box), id).toBe(true)
          const row = nodeBox(receiverNoteRow[id] ?? senderNoteRow[id])
          expect(box.y, id).toBeGreaterThanOrEqual(row.y)
          expect(box.y + box.height, id).toBeLessThanOrEqual(row.y + row.height)
        } else {
          // A 박스 안, 셋째 중복 ACK와 타이머 끝남 사이의 빈자리 — 위아래로 4 이상 비운다.
          const [above, below] = senderNoteBetween[id]
          expect(contains(sender, box), id).toBe(true)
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

  it('화살표 양 끝은 노드나 박스의 변에 닿고 어떤 선분도 노드 안이나 그룹 라벨을 지나거나 다른 화살표와 만나지 않는다', async () => {
    render(<FastRetransmitDiagram />)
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

  // 요점: 빠른 재전송은 같은 번호의 중복 ACK 셋을 받은 바로 다음에 잃은 세그먼트를 다시 보내고,
  // 그 자리는 재전송 타이머가 끝난 뒤에 다시 보내는 자리보다 위(먼저)다. 다시 보내는 것은 두 경우 모두 사라진 세그먼트다.
  it('셋째 중복 ACK 바로 다음에 다시 보내고, 그 자리가 타이머를 기다려 다시 보내는 자리보다 먼저다', async () => {
    render(<FastRetransmitDiagram />)
    const hops = () => shownPaths().map((id) => [endAt(lineEnds(paths[id]).start), endAt(lineEnds(paths[id]).end)])
    const byRow = (ids: string[]) => [...ids].sort((a, b) => nodeBox(a).y - nodeBox(b).y)
    const brightAcks = () => byRow(nodeIds.filter((id) => isBright(id) && label(id).startsWith('ACK ')))
    const lastBrightAck = () => { const acks = brightAcks(); return acks[acks.length - 1] }

    await select('중복 ACK 셋에서')
    const fastDups = brightAcks().filter((id) => label(id) === 'ACK 21001')
    expect(fastDups).toEqual(dupIds)
    expect(new Set(fastDups.map(label)).size).toBe(1)
    for (const id of fastDups) expect(hops()).toContainEqual([id, 'sender'])
    expect(['first', 'second', 'third'].map((id) => note(id)!.textContent)).toEqual(['첫째', '둘째', '셋째'])
    // 다시 보낸 세그먼트는 사라진 세그먼트와 같은 번호이고, 셋째 중복 ACK 바로 다음 줄에서 A가 보낸다.
    expect(label('fast-resend')).toBe(label('seg-21001'))
    const rows = byRow(nodeIds)
    expect(rows[rows.indexOf('dup-3') + 1]).toBe('fast-resend')
    expect(hops()).toContainEqual(['sender', 'fast-resend'])
    expect(hops()).toContainEqual(['fast-resend', 'receiver'])
    expect(hops()).not.toContainEqual(['seg-21001', 'receiver'])
    expect(isBright('timer-expired')).toBe(false)
    expect(lastBrightAck()).toBe('ack-25001')
    expect(label('ack-25001')).toBe('ACK 25001')

    await select('타이머를 기다리면')
    expect(isBright('fast-resend')).toBe(false)
    expect(isBright('timer-expired')).toBe(true)
    expect(label('timer-resend')).toBe(label('seg-21001'))
    expect(hops()).toContainEqual(['sender', 'timer-resend'])
    expect(hops()).toContainEqual(['timer-resend', 'receiver'])
    expect(nodeBox('timer-expired').y).toBeGreaterThan(nodeBox('dup-3').y)
    expect(nodeBox('timer-resend').y).toBeGreaterThan(nodeBox('timer-expired').y)
    expect(note('wait')!.textContent).toBe('기다림')
    expect(note('third')).toBeNull()
    expect(lastBrightAck()).toBe('ack-25001-late')
    expect(label(lastBrightAck())).toBe('ACK 25001')

    // 빠른 재전송이 다시 보내는 자리가 타이머를 기다려 다시 보내는 자리보다 위다.
    expect(nodeBox('fast-resend').y).toBeLessThan(nodeBox('timer-resend').y)
    expect(nodeBox('ack-25001').y).toBeLessThan(nodeBox('ack-25001-late').y)

    const concept = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!
    const body = concept.paragraphs.join('\n')
    for (const phrase of [
      '같은 번호의 중복 ACK를 세 개 받으면',
      '확인 응답 번호가 `21001`인 중복 ACK는 `21001`번 바이트부터 보내 달라는 뜻이다',
      '중복 ACK `21001`을 차례로 첫째, 둘째, 셋째로 받는다',
      '재전송 타이머가 아직 끝나지 않았어도 `21001` 세그먼트를 다시 보낸다',
      '24001 + 1000 − 1 = 25000',
      '25000 + 1 = 25001',
      'B는 확인 응답 번호 `25001`을 보내고',
      '재전송 타이머가 끝날 때까지 기다린다',
    ]) {
      expect(body, phrase).toContain(phrase)
    }
  })
}

describe('FastRetransmitDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<FastRetransmitDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 564')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('타이머를 기다리면')
      const tallShown = shownPaths()
      const tallNotes = shownNotes()
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 564')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '타이머를 기다리면' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(shownNotes()).toEqual(tallNotes)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><FastRetransmitDiagram /><FastRetransmitDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '중복 ACK 셋에서' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<FastRetransmitDiagram />)
    const text = visualsByTopicId[topicId].diagrams['fast-retransmit']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(fastRetransmitScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = fastRetransmitScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 빠른 재전송 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
