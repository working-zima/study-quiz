import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { UserAgentRefererDiagram, userAgentRefererScenarios } from './UserAgentRefererDiagram'

const topicId = 'http-headers'
const anchorConceptId = `${topicId}.user-agent-referer`
const labels: Record<string, string> = {
  page: 'https://www.example.com/docs/',
  click: '링크를 누름',
  'req-line': 'GET /docs/guide',
  'ua-name': 'User-Agent:',
  'ua-1': 'Mozilla/5.0',
  'ua-2': '(Windows NT 6.1;',
  'ua-3': 'Win64; x64; rv:47.0)',
  'ua-4': 'Gecko/20100101',
  'ua-5': 'Firefox/47.0',
  'ref-name': 'Referer:',
  'ref-value': 'https://www.example.com/docs/',
  'srv-ua': 'Windows에서 도는 Firefox가 보냄',
  'srv-ref': '/docs/ 페이지의 링크를 눌러 옴',
}
const groupLabels: Record<string, string> = { browser: '브라우저', server: '서버 www.example.com' }
const noteLabels: Record<string, string> = { 'page-note': '보여 주던 페이지', 'request-note': '보낸 요청' }
// 곁말은 늘 보이고, 자기 상자를 따라 흐려진다.
const noteOwner: Record<string, string> = { 'page-note': 'page', 'request-note': 'req-line' }
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const noteIds = Object.keys(noteLabels)
// 보여 주던 페이지, 링크를 누른 일, 보낸 요청의 줄은 브라우저 박스 안에, 서버가 알아낸 것은 서버 박스 안에 있다.
const members: Record<string, string[]> = {
  browser: ['page', 'click', 'req-line', 'ua-name', 'ua-1', 'ua-2', 'ua-3', 'ua-4', 'ua-5', 'ref-name', 'ref-value'],
  server: ['srv-ua', 'srv-ref'],
}
const uaValueIds = ['ua-1', 'ua-2', 'ua-3', 'ua-4', 'ua-5']
const userAgentValue = 'Mozilla/5.0 (Windows NT 6.1; Win64; x64; rv:47.0) Gecko/20100101 Firefox/47.0'

const tallPaths: Record<string, string> = { request: 'M44 364 V392' }
const widePaths: Record<string, string> = { request: 'M44 268 V296' }
// 화살표는 요청 줄의 맨 아래 상자에서 서버 박스의 변까지 간다.
const ends: Record<string, [string, string]> = { request: ['ref-name', 'server'] }

const question = '서버는 요청을 보고 무엇을 알 수 있을까?'
const figureName = '브라우저가 링크를 눌러 보낸 요청의 User-Agent 줄과 Referer 줄에서, 서버가 요청을 보낸 프로그램과 링크가 있던 페이지를 알아내는 차례를 보이는 도식'
const svgName = '브라우저 박스 안에 https://www.example.com/docs/, 링크를 누름, GET /docs/guide와 User-Agent: 줄, Referer: 줄을, 서버 www.example.com 박스 안에 Windows에서 도는 Firefox가 보냄과 /docs/ 페이지의 링크를 눌러 옴을 위에서 아래로 놓은 그림'
const idleCaption = '브라우저가 https://www.example.com/docs/를 보여 주던 중 사용자가 링크를 눌러, 서버 www.example.com에 GET /docs/guide를 요청하는 장면이다. 요청에는 User-Agent 줄과 Referer 줄이 실린다. 버튼을 고르면 서버가 두 줄에서 저마다 무엇을 알아내는지 볼 수 있다.'
const legend = '위에서 아래로 일어나는 차례다. 브라우저 박스 안의 상자는 보여 주던 페이지, 링크를 누른 일, 보낸 요청의 줄이고, 화살표는 요청이 서버로 가는 것을 가리킨다. 헤더 줄은 이름과 값으로 나눴고, 긴 값은 여러 상자에 이어 적었다.'
const expectedScenarios = [
  {
    id: 'user-agent', label: 'User-Agent',
    nodes: ['req-line', 'ua-name', 'ua-1', 'ua-2', 'ua-3', 'ua-4', 'ua-5', 'srv-ua'],
    paths: ['request'],
    caption: '브라우저는 GET /docs/guide 요청의 User-Agent 줄에 자기 이름과 판, 도는 운영 체제 같은 정보를 적어 보낸다. 서버 www.example.com은 이 줄을 읽어 요청을 보낸 프로그램이 Windows에서 도는 Firefox라는 것을 안다.',
  },
  {
    id: 'referer', label: 'Referer',
    nodes: ['page', 'click', 'req-line', 'ref-name', 'ref-value', 'srv-ref'],
    paths: ['request'],
    caption: '브라우저가 https://www.example.com/docs/를 보여 주던 중 사용자가 그 페이지의 링크를 누르면, GET /docs/guide 요청의 Referer 줄에 그 페이지의 주소가 실린다. 서버는 이 줄을 읽어 사용자가 /docs/ 페이지의 링크를 눌러 왔다는 것을 안다.',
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
const note = (id: string) => svg().querySelector(`[data-note="${id}"]`)!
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

// 화살표 끝은 노드의 변이나, 요청을 받는 서버 박스의 변에 닿는다.
const endAt = (point: { x: number, y: number }) => nodeIds.find((id) => onEdge(point.x, point.y, nodeBox(id)))
  ?? groupIds.find((id) => onEdge(point.x, point.y, groupBox(id)))
const groupLabelBox = (id: string) => textBox(svg().querySelector(`[data-group-label="${id}"]`)!, `${id}-label`)
const groupOf = (nodeId: string) => groupIds.find((group) => members[group].includes(nodeId))!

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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 364] : [0, 0, 280, 500]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<UserAgentRefererDiagram />)
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(svg()).toHaveAttribute('viewBox', viewBox.join(' '))
    expect(svg().parentElement).toHaveAttribute('class', wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0')
    const title = screen.getByText(question)
    expect(title.tagName).toBe('P')
    expect(title).toHaveClass('text-sm', 'text-title')
    expect(title.compareDocumentPosition(screen.getByRole('button', { name: '전체' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('처음에는 노드와 곁말이 모두 선명하고 화살표 없이 선택 안내가 나온다', () => {
    const { container } = render(<UserAgentRefererDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual(noteIds)
    for (const id of noteIds) {
      expect(note(id).textContent).toBe(noteLabels[id])
      expect(note(id)).toHaveAttribute('opacity', '1')
    }
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표만 선명하고 곁말은 자기 상자를 따르며 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<UserAgentRefererDiagram />)
    await select(scenario.label)
    for (const id of nodeIds) expect(svg().querySelector(`[data-node="${id}"]`), id).toHaveAttribute('opacity', scenario.nodes.includes(id) ? '1' : '0.25')
    expect(shownNotes()).toEqual(noteIds)
    for (const id of noteIds) expect(note(id), id).toHaveAttribute('opacity', scenario.nodes.includes(noteOwner[id]) ? '1' : '0.25')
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

  it(`모든 rect가 ${viewBox[2]}×${viewBox[3]} 안에 있고 라벨·곁말·그룹 라벨이 자리에 들어간다`, () => {
    render(<UserAgentRefererDiagram />)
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
      for (const other of nodeIds.filter((item) => item !== id)) expect(overlaps(nodeBox(id), nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
    }
    expect(overlaps(groupBox('browser'), groupBox('server'))).toBe(false)
    const groupTexts = groupIds.map((id) => {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      for (const node of nodeIds) expect(overlaps(box, nodeBox(node)), `${id} 라벨 ↔ ${node}`).toBe(false)
      return box
    })
    const noteTexts = noteIds.map((id) => {
      const element = note(id)
      expect(element).toHaveAttribute('font-size', '9')
      expect(element).toHaveClass('fill-muted')
      const box = textBox(element, id)
      const owner = nodeBox(noteOwner[id])
      // 곁말은 자기 상자 바로 위, 같은 박스 안에 그 상자의 가로 범위 안으로 놓인다.
      expect(contains(groupBox(groupOf(noteOwner[id])), box), id).toBe(true)
      expect(box.x, id).toBeGreaterThanOrEqual(owner.x)
      expect(box.x + box.width, id).toBeLessThanOrEqual(owner.x + owner.width)
      expect(owner.y - (box.y + box.height), id).toBeGreaterThanOrEqual(4)
      expect(owner.y - (box.y + box.height), id).toBeLessThanOrEqual(12)
      // 같은 세로줄에 겹치는 노드와는 위아래로 4 이상 떨어진다.
      for (const node of nodeIds) {
        const other = nodeBox(node)
        const sideBySide = box.x + box.width <= other.x || other.x + other.width <= box.x
        if (!sideBySide) expect(box.y >= other.y + other.height + 4 || box.y + box.height + 4 <= other.y, `${id} ↔ ${node}`).toBe(true)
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
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  it('화살표는 요청 줄의 상자 변에서 서버 박스의 변까지 가고, 어떤 선분도 노드 안이나 그룹 라벨을 지나지 않는다', () => {
    render(<UserAgentRefererDiagram />)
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

  // 요점: 두 시나리오 모두 요청이 브라우저 박스에서 서버 박스로 간다. Referer를 고르면 Referer 줄의 값이 보여 주던 페이지의 주소와 같고,
  // User-Agent를 고르면 보여 주던 페이지는 흐리다. User-Agent 값 상자를 위에서 아래, 왼쪽에서 오른쪽으로 읽어 공백으로 이으면 본문의 값과 같다.
  it('Referer 줄의 값은 보여 주던 페이지의 주소이고, User-Agent 줄의 값 상자를 이으면 본문의 Firefox 값이 된다', async () => {
    render(<UserAgentRefererDiagram />)
    // 차례: 보여 주던 페이지 → 링크를 누름 → 요청줄 → User-Agent 줄 → Referer 줄, 그 아래 서버 박스.
    const order = ['page', 'click', 'req-line', 'ua-name', 'ref-name'].map(nodeBox)
    for (let i = 1; i < order.length; i += 1) expect(order[i].y, order[i].id).toBeGreaterThanOrEqual(order[i - 1].y + order[i - 1].height)
    expect(groupBox('server').y).toBeGreaterThanOrEqual(groupBox('browser').y + groupBox('browser').height)
    // 헤더 줄은 쌍점으로 끝나는 이름 상자 바로 오른쪽에 값이 이어진다.
    expect(label('ua-name')).toBe('User-Agent:')
    expect(label('ref-name')).toBe('Referer:')
    expect(nodeBox('ua-1').x).toBe(nodeBox('ua-name').x + nodeBox('ua-name').width)
    expect(nodeBox('ua-1').y).toBe(nodeBox('ua-name').y)
    expect(nodeBox('ref-value').x).toBe(nodeBox('ref-name').x + nodeBox('ref-name').width)
    expect(nodeBox('ref-value').y).toBe(nodeBox('ref-name').y)
    const reading = [...uaValueIds].sort((a, b) => nodeBox(a).y - nodeBox(b).y || nodeBox(a).x - nodeBox(b).x)
    expect(reading).toEqual(uaValueIds)
    expect(reading.map(label).join(' ')).toBe(userAgentValue)
    for (const id of uaValueIds) expect(nodeBox(id).x, id).toBeGreaterThanOrEqual(nodeBox('ua-1').x)
    for (const id of uaValueIds.slice(1)) expect(nodeBox(id).y, id).toBeLessThan(nodeBox('ref-name').y)

    await select('Referer')
    expect(label('ref-value')).toBe(label('page'))
    expect(isBright('page')).toBe(true)
    expect(isBright('ref-value')).toBe(true)
    expect(isBright('srv-ref')).toBe(true)
    expect(isBright('srv-ua')).toBe(false)
    for (const id of ['ua-name', ...uaValueIds]) expect(isBright(id), id).toBe(false)
    expect(shownPaths()).toEqual(['request'])

    await select('User-Agent')
    expect(isBright('page')).toBe(false)
    expect(isBright('click')).toBe(false)
    expect(isBright('srv-ua')).toBe(true)
    expect(isBright('srv-ref')).toBe(false)
    for (const id of ['ua-name', ...uaValueIds]) expect(isBright(id), id).toBe(true)
    expect(shownPaths()).toEqual(['request'])
    const { start, end } = lineEnds(svg().querySelector('[data-path="request"]')!.getAttribute('d')!)
    expect(contains(groupBox('browser'), { id: 'start', x: start.x, y: start.y, width: 0, height: 0 })).toBe(true)
    expect(onEdge(end.x, end.y, groupBox('server'))).toBe(true)

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      `\`User-Agent: ${userAgentValue}\``,
      '예를 들어 브라우저가 `https://www.example.com/docs/`의 페이지를 보여 주고 있다고 하자',
      '첫째, 사용자가 이 페이지에 있는 링크를 눌러 같은 서버의 `/docs/guide`로 간다',
      '`Referer: https://www.example.com/docs/` 줄을 실어 서버 `www.example.com`에 보낸다',
      '요청을 보낸 프로그램이 Windows에서 도는 Firefox라는 것을 알고',
      '이 사용자가 `/docs/` 페이지의 링크를 눌러 왔다는 것을 안다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('UserAgentRefererDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹·곁말 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<UserAgentRefererDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 500')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      const tallNotes = shownNotes()
      await select('Referer')
      const tallShown = shownPaths()
      const tallBright = nodeIds.filter(isBright)
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 364')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(shownNotes()).toEqual(tallNotes)
      expect(screen.getByRole('button', { name: 'Referer' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))

      await select('User-Agent')
      change(false)
      expect(screen.getByRole('button', { name: 'User-Agent' })).toHaveAttribute('aria-pressed', 'true')
      expect(nodeIds.filter(isBright)).toEqual(expectedScenarios[0].nodes)
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><UserAgentRefererDiagram /><UserAgentRefererDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: 'Referer' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<UserAgentRefererDiagram />)
    const text = visualsByTopicId[topicId].diagrams['user-agent-referer']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(userAgentRefererScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = userAgentRefererScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 User-Agent와 Referer 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
