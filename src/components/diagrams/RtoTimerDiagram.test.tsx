import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { RtoTimerDiagram, rtoTimerScenarios } from './RtoTimerDiagram'

const topicId = 'tcp-retransmission'
const anchorConceptId = `${topicId}.retransmission-timeout`
const labels: Record<string, string> = {
  'rtt': '잰 RTT 400 ms',
  'srtt': 'SRTT 400 ms',
  'rttvar': 'RTTVAR 200 ms',
  'formula': 'RTO = 400 + 4 × 200',
  'result': 'RTO 1200 ms',
  'timer-expired': '타이머 끝남',
  'resend': '다시 보냄',
  'rto-double': 'RTO 2.4 s',
}
const groupLabels: Record<string, string> = { values: '기억해 두는 두 값' }
// 「기억해 두는 두 값」 박스에는 SRTT와 RTTVAR만 들고, 나머지 노드는 박스 밖에 있다.
const members: Record<string, string[]> = { values: ['srtt', 'rttvar'] }
const noteLabels: Record<string, string> = {
  'srtt-note': '잰 RTT 그대로',
  'rttvar-note': '잰 RTT의 절반',
  'floor-note': '1초보다 커서 올리지 않음',
  'double-note': '1200 × 2 = 2400 ms',
}
// 곁말마다 그 곁말이 설명하는 노드 — 곁말은 그 노드와 같은 줄이나 바로 아래에 놓인다.
const noteOwner: Record<string, string> = {
  'srtt-note': 'srtt',
  'rttvar-note': 'rttvar',
  'floor-note': 'result',
  'double-note': 'rto-double',
}
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const noteIds = Object.keys(noteLabels)
// 늘 보이는 화살표는 잰 RTT에서 두 값을 거쳐 RTO까지, 이어서 타이머가 끝난 뒤 두 배로 늘린 RTO까지의 차례다.
// 두 값 박스로 들고 나는 화살표는 박스의 변에 닿는다.
const linkEnds: Record<string, [string, string]> = {
  'rtt-values': ['rtt', 'values'],
  'values-formula': ['values', 'formula'],
  'formula-result': ['formula', 'result'],
  'result-expired': ['result', 'timer-expired'],
  'expired-resend': ['timer-expired', 'resend'],
  'resend-double': ['resend', 'rto-double'],
}
const tallPaths: Record<string, string> = {
  'rtt-values': 'M76 40 V56',
  'values-formula': 'M76 160 V176',
  'formula-result': 'M76 208 V232',
  'result-expired': 'M76 264 V288',
  'expired-resend': 'M76 320 V340',
  'resend-double': 'M76 372 V392',
}
const widePaths: Record<string, string> = {
  'rtt-values': 'M76 40 V56',
  'values-formula': 'M76 112 V128',
  'formula-result': 'M76 160 V176',
  'result-expired': 'M128 192 H152',
  'expired-resend': 'M240 192 H264',
  'resend-double': 'M336 192 H360',
}

const question = '다시 보내기 전에 얼마나 기다릴까?'
const figureName = '처음 잰 RTT로 재전송 타이머의 길이 RTO를 셈하고, 타이머가 끝나면 세그먼트를 다시 보내며 RTO를 두 배로 늘리는 차례를 보이는 도식'
const svgName = '잰 RTT 400 ms에서 SRTT 400 ms와 RTTVAR 200 ms를 담은 기억해 두는 두 값 박스를 거쳐 RTO = 400 + 4 × 200, RTO 1200 ms로 잇고, 이어서 타이머 끝남, 다시 보냄, RTO 2.4 s로 이은 그림'
const idleCaption = '호스트 A가 처음 잰 RTT 400 ms로 재전송 타이머의 길이 RTO를 정하는 장면이다. 버튼을 고르면 RTO를 셈하는 차례와, 확인 응답 없이 타이머가 끝났을 때 A가 하는 일을 볼 수 있다.'
const legend = '노드는 값이나 호스트 A가 하는 일이고, 화살표는 앞의 것에서 뒤의 것으로 이어지는 차례다. 기억해 두는 두 값 박스는 A가 RTO를 셈하려고 기억해 두는 SRTT와 RTTVAR다. 곁말은 옆 노드의 값을 어떻게 얻었는지 적는다.'
const expectedScenarios = [
  {
    id: 'compute', label: 'RTO 셈하기',
    nodes: ['rtt', 'srtt', 'rttvar', 'formula', 'result'],
    paths: [] as string[],
    notes: ['srtt-note', 'rttvar-note', 'floor-note'],
    caption: '처음 잰 RTT가 400 ms이므로 SRTT는 그대로 400 ms, RTTVAR는 그 절반인 200 ms다. RTO는 SRTT에 RTTVAR의 4배를 더한 400 + 800 = 1200 ms이고, 1초보다 크므로 1초로 올리지 않는다.',
  },
  {
    id: 'backoff', label: '끝날 때마다 두 배',
    nodes: ['result', 'timer-expired', 'resend', 'rto-double'],
    paths: [] as string[],
    notes: ['double-note'],
    caption: '1200 ms가 지나도록 확인 응답이 오지 않아 타이머가 끝나면, A는 확인받지 못한 세그먼트 가운데 가장 앞의 것을 다시 보낸다. 그리고 RTO를 두 배인 2400 ms, 곧 2.4 s로 늘려 타이머를 다시 켠다.',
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
const groupLabel = (id: string) => svg().querySelector(`[data-group-label="${id}"]`)!.textContent!
const shownLinks = () => Array.from(svg().querySelectorAll('[data-link]'), (link) => link.getAttribute('data-link')!)
const shownPaths = () => Array.from(svg().querySelectorAll('[data-path]'), (path) => path.getAttribute('data-path')!)
const shownNotes = () => Array.from(svg().querySelectorAll('[data-note]'), (note) => note.getAttribute('data-note')!)
const note = (id: string) => svg().querySelector(`[data-note="${id}"]`)!
const opacity = (id: string) => svg().querySelector(`[data-node="${id}"]`)!.getAttribute('opacity')
const sharpNodes = () => nodeIds.filter((id) => opacity(id) === '1')

function overlaps(a: SvgBox, b: SvgBox) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
}

function contains(outer: SvgBox, inner: SvgBox) {
  return inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height
}

// 곁말·그룹 라벨(9)의 가로 범위. 반각 문자가 섞이므로 어림값의 1.15배로 잡는다.
function textBox(text: Element, id: string): SvgBox {
  const x = Number(text.getAttribute('x'))
  const y = Number(text.getAttribute('y'))
  const width = estimateTextWidth(text.textContent!, 9) * 1.15
  const anchor = text.getAttribute('text-anchor')
  const left = anchor === 'end' ? x - width : anchor === 'middle' ? x - width / 2 : x
  return { id, x: left, y: y - 9, width, height: 9 }
}

const groupLabelBox = (id: string) => textBox(svg().querySelector(`[data-group-label="${id}"]`)!, `${id}-label`)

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

// 화살표 끝이 닿은 곳 — 노드의 변이 먼저고, 아니면 두 값 박스의 변이다.
const endpoint = (point: { x: number, y: number }) => nodeIds.find((id) => onEdge(point, nodeBox(id)))
  ?? groupIds.find((id) => onEdge(point, groupBox(id)))

// 라벨에 적힌 시간 값을 밀리초로 읽는다 — 「400 ms」는 400, 「2.4 s」는 2400.
function milliseconds(text: string) {
  const match = text.match(/(\d+(?:\.\d+)?) (ms|s)$/u)!
  return Number(match[1]) * (match[2] === 's' ? 1000 : 1)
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 232] : [0, 0, 280, 432]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<RtoTimerDiagram />)
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(svg()).toHaveAttribute('viewBox', viewBox.join(' '))
    expect(svg().parentElement).toHaveAttribute('class', wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0')
    const title = screen.getByText(question)
    expect(title.tagName).toBe('P')
    expect(title).toHaveClass('text-sm', 'text-title')
    expect(title.compareDocumentPosition(screen.getByRole('button', { name: '전체' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('처음에는 노드가 모두 선명하고, 늘 보이는 차례 화살표만 있고 곁말 없이 선택 안내가 나온다', () => {
    const { container } = render(<RtoTimerDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(groupLabel(id)).toBe(groupLabels[id])
    expect(shownLinks()).toEqual(Object.keys(linkEnds))
    for (const link of svg().querySelectorAll('[data-link]')) {
      expect(link).toHaveAttribute('d', paths[link.getAttribute('data-link')!])
      expect(link).toHaveClass('stroke-muted')
      expect(link).toHaveAttribute('stroke-width', '1.5')
      expect(link).toHaveAttribute('marker-end', `url(#${svg().querySelector('marker')!.id})`)
    }
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 고른 노드와 곁말만 선명하고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<RtoTimerDiagram />)
    await select(scenario.label)
    for (const id of nodeIds) expect(svg().querySelector(`[data-node="${id}"]`), id).toHaveAttribute('opacity', scenario.nodes.includes(id) ? '1' : '0.25')
    expect(shownLinks()).toEqual(Object.keys(linkEnds))
    expect(shownPaths()).toEqual(scenario.paths)
    expect(shownNotes()).toEqual(scenario.notes)
    for (const id of scenario.notes) {
      expect(note(id).textContent).toBe(noteLabels[id])
      expect(note(id)).toHaveAttribute('font-size', '9')
      expect(note(id)).toHaveClass('fill-muted')
    }
    for (const id of groupIds) expect(svg().querySelector(`[data-group="${id}"]`)!.closest('[opacity]'), id).toBeNull()
    expect(container.querySelector('figcaption')!.textContent).toBe(scenario.caption)
    expect(container.querySelector('figcaption')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('button', { name: scenario.label })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'false')
  })

  it(`모든 rect가 ${viewBox[2]}×${viewBox[3]} 안에 있고 라벨·그룹 라벨·곁말이 자리에 들어간다`, async () => {
    render(<RtoTimerDiagram />)
    const boxes = Array.from(svg().querySelectorAll('rect'), (rect) => readBox(rect))
    expect(boxes).toHaveLength(nodeIds.length + groupIds.length)
    expect(boxesOutsideViewBox(boxes, viewBox)).toEqual([])
    for (const id of nodeIds) {
      expect(label(id)).toBe(labels[id])
      expect(svg().querySelector(`[data-node="${id}"] text`)).toHaveAttribute('font-size', '10')
      expect(nodeBox(id).height).toBe(32)
      expect(svg().querySelector(`[data-node="${id}"] rect`)).toHaveClass('stroke-disabled')
      expect(estimateTextWidth(label(id), 10) * 1.15 + 12, id).toBeLessThanOrEqual(nodeBox(id).width)
      for (const group of groupIds) {
        const inside = members[group].includes(id)
        expect(contains(groupBox(group), nodeBox(id)), `${id} ⊂ ${group}`).toBe(inside)
        if (!inside) expect(overlaps(groupBox(group), nodeBox(id)), `${id}는 ${group} 박스 밖`).toBe(false)
      }
      for (const other of nodeIds.filter((otherId) => otherId !== id)) expect(overlaps(nodeBox(id), nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
    }
    for (const id of groupIds) {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      for (const node of nodeIds) expect(overlaps(box, nodeBox(node)), `${id} 라벨 ↔ ${node}`).toBe(false)
    }
    // 곁말은 자기 노드 곁의 빈자리에 들어간다 — 노드와는 위아래 4 이상 띄우고, 그룹 박스에 걸치지 않고, 선에 닿지 않는다.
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
      // 곁말은 자기 노드와 같은 줄에서 오른쪽에 있거나, 자기 노드 바로 아래에 있다.
      const owner = nodeBox(noteOwner[box.id])
      const sameRow = box.y >= owner.y && box.y + box.height <= owner.y + owner.height && box.x >= owner.x + owner.width
      const justBelow = box.y >= owner.y + owner.height + 4 && box.y + box.height <= owner.y + owner.height + 20
      expect(sameRow || justBelow, `${box.id}는 ${noteOwner[box.id]} 곁`).toBe(true)
      for (const group of groupIds) {
        const groupArea = groupBox(group)
        expect(contains(groupArea, box) || !overlaps(groupArea, box), `${box.id}가 ${group} 테두리에 걸친다`).toBe(true)
        expect(overlaps(box, groupLabelBox(group)), `${box.id} ↔ ${group} 라벨`).toBe(false)
      }
      for (const d of Object.values(paths)) for (const segment of segments(d)) expect(touches(segment, box), `${box.id} ↔ 선`).toBe(false)
    }
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  it('화살표는 앞의 변에서 시작해 뒤의 변에서 끝나고, 노드 안이나 그룹 라벨을 지나지 않으며 서로 겹치지 않는다', () => {
    render(<RtoTimerDiagram />)
    expect(new Set(Object.keys(paths))).toEqual(new Set(Object.keys(linkEnds)))
    for (const [id, d] of Object.entries(paths)) {
      const { start, end } = lineEnds(d)
      expect(endpoint(start), `${id} 시작`).toBe(linkEnds[id][0])
      expect(endpoint(end), `${id} 끝`).toBe(linkEnds[id][1])
      for (const segment of segments(d)) {
        for (const node of nodeIds) expect(crossesInside(segment, nodeBox(node)), `${id} ↔ ${node}`).toBe(false)
        for (const group of groupIds) expect(touches(segment, groupLabelBox(group)), `${id} ↔ ${group} 라벨`).toBe(false)
      }
    }
    const ids = Object.keys(paths)
    for (const a of ids) for (const b of ids.filter((other) => other !== a)) {
      for (const sa of segments(paths[a])) for (const sb of segments(paths[b])) expect(collinearOverlap(sa, sb), `${a} ↔ ${b}`).toBe(false)
    }
  })

  // 요점: 라벨의 값이 본문의 셈과 맞는다 — SRTT는 잰 RTT 그대로, RTTVAR는 그 절반, RTO는 SRTT에 RTTVAR의 4배를 더한 값이고 1초보다 커서 올리지 않는다.
  // 타이머가 끝난 뒤의 RTO는 그 두 배다. 화살표를 따라가면 RTO 다음에 타이머 끝남 → 다시 보냄 → 두 배로 늘린 RTO가 온다.
  it('셈한 RTO가 SRTT + 4 × RTTVAR이고, 타이머가 끝나면 그 두 배가 된다', async () => {
    render(<RtoTimerDiagram />)
    const rtt = milliseconds(label('rtt'))
    const srtt = milliseconds(label('srtt'))
    const rttvar = milliseconds(label('rttvar'))
    const rto = milliseconds(label('result'))
    expect(srtt).toBe(rtt)
    expect(rttvar).toBe(rtt / 2)
    expect(label('formula')).toBe(`RTO = ${srtt} + 4 × ${rttvar}`)
    expect(rto).toBe(srtt + 4 * rttvar)
    expect(rto).toBeGreaterThan(1000)
    expect(milliseconds(label('rto-double'))).toBe(rto * 2)

    const order: string[] = ['result']
    for (let step = 0; step < 3; step += 1) {
      const from = order[order.length - 1]
      const next = Object.values(paths).map(lineEnds).find(({ start }) => endpoint(start) === from)
      order.push(endpoint(next!.end)!)
    }
    expect(order).toEqual(['result', 'timer-expired', 'resend', 'rto-double'])

    await select('RTO 셈하기')
    expect(sharpNodes()).toEqual(['rtt', 'srtt', 'rttvar', 'formula', 'result'])
    expect(note('floor-note').textContent).toBe('1초보다 커서 올리지 않음')
    await select('끝날 때마다 두 배')
    expect(sharpNodes()).toEqual(['result', 'timer-expired', 'resend', 'rto-double'])
    expect(note('double-note').textContent).toBe(`${rto} × 2 = ${rto * 2} ms`)

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      'SRTT는 잰 RTT 그대로 `400 ms`이고, RTTVAR는 그 절반인 400 ÷ 2 = 200, 곧 `200 ms`다',
      'RTO는 400 + 800 = 1200, 곧 `1200 ms`(`1.2 s`)다',
      '1초보다 크므로 1초로 올리지 않는다',
      '다음 타이머는 1200 × 2 = 2400, 곧 `2.4 s`로 켠다',
      '확인받지 못한 세그먼트 가운데 가장 앞의 것을 다시 보내고',
    ]) {
      expect(body, phrase).toContain(phrase)
    }
  })
}

describe('RtoTimerDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 선 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<RtoTimerDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 432')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('끝날 때마다 두 배')
      const tallNotes = shownNotes()
      const tallSharp = sharpNodes()
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 232')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '끝날 때마다 두 배' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownNotes()).toEqual(tallNotes)
      expect(sharpNodes()).toEqual(tallSharp)
      for (const link of svg().querySelectorAll('[data-link]')) expect(link).toHaveAttribute('d', widePaths[link.getAttribute('data-link')!])
      expect(new Set(Object.keys(widePaths))).toEqual(new Set(Object.keys(tallPaths)))
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', () => {
    render(<><RtoTimerDiagram /><RtoTimerDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      for (const path of figure.querySelectorAll('[data-link]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<RtoTimerDiagram />)
    const text = visualsByTopicId[topicId].diagrams['rto-timer']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(rtoTimerScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = rtoTimerScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 재전송 타임아웃 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
