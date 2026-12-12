import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { PrivateSharedCacheDiagram, privateSharedCacheScenarios } from './PrivateSharedCacheDiagram'

const topicId = 'http-cache'
const anchorConceptId = `${topicId}.private-shared-cache`
// 위에서 아래로 두 사용자의 브라우저(저마다 개인 캐시), 프록시(공유 캐시), 서버(그림과 주문 내역)를 층으로 쌓는다.
const labels: Record<string, string> = {
  'a-cache': '개인 캐시',
  'b-cache': '개인 캐시',
  'shared-cache': '공유 캐시',
  'server-logo': '/images/logo.png',
  'server-orders': '/my/orders',
}
const groupLabels: Record<string, string> = {
  'browser-a': '사용자 A의 브라우저',
  'browser-b': '사용자 B의 브라우저',
  proxy: '프록시',
  server: '서버',
}
const noteLabels: Record<string, string> = {
  'shared-store': '공유 캐시에 저장',
  'proxy-answer': '프록시가 답함',
  'no-shared': '공유 캐시에 두지 않음',
  'private-store': '개인 캐시에 저장',
}
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const nodeGroup: Record<string, string> = {
  'a-cache': 'browser-a',
  'b-cache': 'browser-b',
  'shared-cache': 'proxy',
  'server-logo': 'server',
  'server-orders': 'server',
}

const tallPaths: Record<string, string> = {
  'a-logo': 'M48 92 V136',
  'proxy-logo': 'M48 196 V268',
  'b-logo': 'M210 92 V156',
  'a-orders': 'M96 92 V136',
  'proxy-orders': 'M96 196 V228 H210 V268',
}
const widePaths: Record<string, string> = {
  'a-logo': 'M80 92 V136',
  'proxy-logo': 'M80 196 V268',
  'b-logo': 'M330 92 V156',
  'a-orders': 'M140 92 V136',
  'proxy-orders': 'M140 196 V228 H330 V268',
}
// 사용자 A의 요청은 브라우저 상자에서 프록시 상자로, 프록시가 넘기는 요청은 프록시 상자에서 서버의 자원으로 간다.
// 사용자 B의 그림 요청은 프록시 안의 공유 캐시에서 끝난다.
const ends: Record<string, [string, string]> = {
  'a-logo': ['browser-a', 'proxy'],
  'proxy-logo': ['proxy', 'server-logo'],
  'b-logo': ['browser-b', 'shared-cache'],
  'a-orders': ['browser-a', 'proxy'],
  'proxy-orders': ['proxy', 'server-orders'],
}

const question = '저장해 둔 응답을 누가 다시 쓸 수 있을까?'
const figureName = '사용자 A와 사용자 B가 같은 프록시를 거쳐 서버 www.example.com에 요청할 때, 누구에게나 같은 그림 /images/logo.png는 프록시의 공유 캐시가 저장해 두었다가 사용자 B에게 내주고, 사용자 A의 주문 내역 /my/orders는 공유 캐시에 두지 않고 사용자 A의 개인 캐시에만 두는 것을 보이는 도식'
const svgName = '위쪽에 사용자 A의 브라우저와 사용자 B의 브라우저를 나란히 두고 저마다 개인 캐시를, 가운데 프록시 안에 공유 캐시를, 아래쪽 서버 안에 /images/logo.png와 /my/orders를 놓은 그림'
const idleCaption = '한 회사의 사용자 A와 사용자 B가 회사의 프록시를 거쳐 서버에 요청한다. 두 브라우저 안에는 저마다 그 사람만 쓰는 개인 캐시가 있고, 프록시 안에는 두 사람이 함께 쓰는 공유 캐시가 있다. 버튼을 고르면 그림과 주문 내역의 요청이 어디까지 가는지 볼 수 있다.'
const legend = '위에서 아래로 브라우저, 프록시, 서버 차례이고, 화살표는 요청이 가는 방향이다. 화살표가 프록시의 공유 캐시에서 끝나면 프록시가 서버에 다시 요청하지 않고 저장해 둔 응답으로 답한 것이다.'
const expectedScenarios = [
  {
    id: 'shared', label: '공유 캐시',
    nodes: ['a-cache', 'b-cache', 'shared-cache', 'server-logo'],
    paths: ['a-logo', 'proxy-logo', 'b-logo'],
    notes: ['shared-store', 'proxy-answer'],
    caption: '사용자 A가 누구에게나 같은 그림 /images/logo.png를 요청하면 요청은 프록시를 거쳐 서버까지 가고, 프록시는 돌아온 응답을 공유 캐시에 저장해 둔다. 사용자 B가 같은 그림을 요청하면 프록시는 서버에 다시 요청하지 않고 공유 캐시에 저장해 둔 응답으로 답한다.',
  },
  {
    id: 'private', label: '개인 캐시',
    nodes: ['a-cache', 'server-orders'],
    paths: ['a-orders', 'proxy-orders'],
    notes: ['no-shared', 'private-store'],
    caption: '사용자 A가 자기 주문 내역 /my/orders를 요청하면 서버는 응답에 private을 실어 보낸다. 프록시는 이 응답을 공유 캐시에 두지 않고 넘겨주기만 하고, 사용자 A의 브라우저가 자기 개인 캐시에 저장해 둔다.',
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

// 끝점은 노드의 변을 먼저 보고, 노드에 닿지 않으면 그룹 박스의 변을 본다.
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 316] : [0, 0, 280, 316]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<PrivateSharedCacheDiagram />)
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
    const { container } = render(<PrivateSharedCacheDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<PrivateSharedCacheDiagram />)
    await select(scenario.label)
    for (const id of nodeIds) expect(svg().querySelector(`[data-node="${id}"]`), id).toHaveAttribute('opacity', scenario.nodes.includes(id) ? '1' : '0.25')
    expect(shownPaths()).toEqual(scenario.paths)
    for (const path of svg().querySelectorAll('[data-path]')) {
      expect(path).toHaveAttribute('d', paths[path.getAttribute('data-path')!])
      expect(path).toHaveAttribute('stroke-width', '2')
      expect(path).toHaveClass('stroke-title')
      expect(path).toHaveAttribute('marker-end', `url(#${svg().querySelector('marker')!.id})`)
      expect(path.closest('[opacity]')).toBeNull()
    }
    expect(shownNotes()).toEqual(scenario.notes)
    for (const id of scenario.notes) expect(svg().querySelector(`[data-note="${id}"]`)!.textContent).toBe(noteLabels[id])
    for (const id of groupIds) expect(svg().querySelector(`[data-group="${id}"]`)!.closest('[opacity]'), id).toBeNull()
    expect(container.querySelector('figcaption')!.textContent).toBe(scenario.caption)
    expect(container.querySelector('figcaption')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('button', { name: scenario.label })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'false')
  })

  it(`모든 rect가 ${viewBox[2]}×${viewBox[3]} 안에 있고 라벨·곁말·그룹 라벨이 자리에 들어간다`, async () => {
    render(<PrivateSharedCacheDiagram />)
    const boxes = Array.from(svg().querySelectorAll('rect'), (rect) => readBox(rect))
    expect(boxes).toHaveLength(nodeIds.length + groupIds.length)
    expect(boxesOutsideViewBox(boxes, viewBox)).toEqual([])
    for (const id of nodeIds) {
      expect(label(id)).toBe(labels[id])
      expect(svg().querySelector(`[data-node="${id}"] text`)).toHaveAttribute('font-size', '10')
      expect(nodeBox(id).height).toBe(32)
      expect(svg().querySelector(`[data-node="${id}"] rect`)).toHaveClass('stroke-disabled')
      expect(estimateTextWidth(label(id), 10) * 1.15 + 12, id).toBeLessThanOrEqual(nodeBox(id).width)
      expect(contains(groupBox(nodeGroup[id]), nodeBox(id)), id).toBe(true)
      for (const other of nodeIds.filter((item) => item !== id)) expect(overlaps(nodeBox(id), nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
    }
    // 그룹 박스 넷은 서로 겹치지 않고, 두 브라우저는 나란히, 브라우저 → 프록시 → 서버는 위에서 아래로 놓인다.
    for (let i = 0; i < groupIds.length; i += 1) {
      for (const other of groupIds.slice(i + 1)) expect(overlaps(groupBox(groupIds[i]), groupBox(other)), `${groupIds[i]} ↔ ${other}`).toBe(false)
    }
    expect(groupBox('browser-a').y).toBe(groupBox('browser-b').y)
    expect(groupBox('browser-a').x + groupBox('browser-a').width).toBeLessThan(groupBox('browser-b').x)
    expect(groupBox('browser-a').y + groupBox('browser-a').height).toBeLessThan(groupBox('proxy').y)
    expect(groupBox('proxy').y + groupBox('proxy').height).toBeLessThan(groupBox('server').y)
    const groupTexts = groupIds.map((id) => {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      return box
    })
    // 곁말은 시나리오에서만 보이므로 시나리오를 차례로 골라 잰다.
    const noteTexts: SvgBox[] = []
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      for (const id of scenario.notes) {
        const element = svg().querySelector(`[data-note="${id}"]`)!
        expect(element).toHaveAttribute('font-size', '9')
        expect(element).toHaveClass('fill-muted')
        noteTexts.push(textBox(element, id))
      }
    }
    const texts = [...noteTexts, ...groupTexts]
    for (const box of texts) {
      expect(box.x, box.id).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width, box.id).toBeLessThanOrEqual(viewBox[2])
      expect(box.y, box.id).toBeGreaterThanOrEqual(0)
      expect(box.y + box.height, box.id).toBeLessThanOrEqual(viewBox[3])
      for (const id of nodeIds) {
        const other = nodeBox(id)
        expect(overlaps(box, other), `${box.id} ↔ ${id}`).toBe(false)
        // 같은 세로줄에 겹치는 노드와는 위아래로 4 이상 떨어진다.
        const sideBySide = box.x + box.width <= other.x || other.x + other.width <= box.x
        if (!sideBySide) expect(box.y >= other.y + other.height + 4 || box.y + box.height + 4 <= other.y, `${box.id} ↔ ${id}`).toBe(true)
      }
      for (const d of Object.values(paths)) {
        for (const segment of segments(d)) expect(touches(segment, box), `${box.id} ↔ 선`).toBe(false)
      }
    }
    for (let i = 0; i < texts.length; i += 1) {
      for (const other of texts.slice(i + 1)) expect(overlaps(texts[i], other), `${texts[i].id} ↔ ${other.id}`).toBe(false)
    }
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  it('화살표는 노드나 그룹 박스의 변에서 시작하고 끝나며, 어떤 선분도 노드 안이나 그룹 라벨을 지나지 않는다', () => {
    render(<PrivateSharedCacheDiagram />)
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
  })

  // 요점: 공유 캐시 장면에서 사용자 B의 요청은 프록시의 공유 캐시에서 끝나고 서버로 이어지지 않는다 — 서버까지 이어지는 요청은 사용자 A의 것 하나다.
  // 개인 캐시 장면에서는 사용자 B의 개인 캐시와 공유 캐시가 흐리고 「공유 캐시에 두지 않음」이 보이며, 서버까지 가는 요청은 주문 내역으로 간다.
  it('공유 캐시 장면에서 사용자 B의 요청은 프록시에서 끝나고, 개인 캐시 장면에서 공유 캐시는 흐리다', async () => {
    render(<PrivateSharedCacheDiagram />)
    const serverNodes = nodeIds.filter((id) => nodeGroup[id] === 'server')

    await select('공유 캐시')
    const bPath = shownPaths().find((id) => ends[id][0] === 'browser-b')!
    expect(bPath).toBe('b-logo')
    const bEnd = lineEnds(paths[bPath]).end
    expect(contains(groupBox('proxy'), nodeBox(ends[bPath][1]))).toBe(true)
    expect(onEdge(bEnd.x, bEnd.y, nodeBox('shared-cache'))).toBe(true)
    // 서버의 자원에 닿는 화살표는 프록시가 넘긴 요청 하나이고, 그것은 사용자 A의 요청이 프록시에 들어온 자리에서 이어진다.
    const toServer = shownPaths().filter((id) => serverNodes.includes(ends[id][1]))
    expect(toServer).toEqual(['proxy-logo'])
    expect(lineEnds(paths['proxy-logo']).start.x).toBe(lineEnds(paths['a-logo']).end.x)
    expect(lineEnds(paths['proxy-logo']).start.x).not.toBe(bEnd.x)
    expect(isBright('server-logo')).toBe(true)
    expect(isBright('server-orders')).toBe(false)

    await select('개인 캐시')
    expect(isBright('b-cache')).toBe(false)
    expect(isBright('shared-cache')).toBe(false)
    expect(isBright('a-cache')).toBe(true)
    expect(shownNotes()).toContain('no-shared')
    expect(svg().querySelector('[data-note="no-shared"]')!.textContent).toBe('공유 캐시에 두지 않음')
    expect(shownPaths().filter((id) => ends[id][0] === 'browser-b')).toEqual([])
    expect(shownPaths().filter((id) => serverNodes.includes(ends[id][1])).map((id) => ends[id][1])).toEqual(['server-orders'])
    // 「공유 캐시에 두지 않음」은 프록시 상자 안에, 「개인 캐시에 저장」은 사용자 A의 브라우저 상자 안에 놓인다.
    expect(contains(groupBox('proxy'), textBox(svg().querySelector('[data-note="no-shared"]')!, 'no-shared'))).toBe(true)
    expect(contains(groupBox('browser-a'), textBox(svg().querySelector('[data-note="private-store"]')!, 'private-store'))).toBe(true)

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      '사용자 A의 브라우저가 누구에게나 같은 그림 `/images/logo.png`를 요청하면, 요청은 프록시를 거쳐 서버까지 간다',
      '프록시는 이것을 공유 캐시에 저장해 두고 사용자 A에게 넘겨준다',
      '프록시는 서버에 다시 요청하지 않고 공유 캐시에 저장해 둔 응답으로 답한다',
      '서버는 사용자 A의 주문 내역을 담은 응답에 `private`을 실어 보낸다',
      '프록시는 이 응답을 공유 캐시에 두지 않고',
      '사용자 A의 브라우저는 이 응답을 자기 개인 캐시에 저장해 둔다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('PrivateSharedCacheDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<PrivateSharedCacheDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 316')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('개인 캐시')
      const tallShown = shownPaths()
      const tallNotes = shownNotes()
      const tallBright = nodeIds.filter(isBright)
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 316')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '개인 캐시' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(shownNotes()).toEqual(tallNotes)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))

      await select('공유 캐시')
      change(false)
      expect(screen.getByRole('button', { name: '공유 캐시' })).toHaveAttribute('aria-pressed', 'true')
      expect(nodeIds.filter(isBright)).toEqual(expectedScenarios[0].nodes)
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><PrivateSharedCacheDiagram /><PrivateSharedCacheDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '공유 캐시' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<PrivateSharedCacheDiagram />)
    const text = visualsByTopicId[topicId].diagrams['private-shared-cache']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(privateSharedCacheScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
    expect(text.nodes).toEqual(labels)
    expect(text.groups).toEqual(groupLabels)
    expect(text.notes).toEqual(noteLabels)
    expect(Object.keys(noteLabels)).toEqual(expectedScenarios.flatMap(({ notes }) => notes))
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
      const scenario = privateSharedCacheScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 개인 캐시와 공유 캐시 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
