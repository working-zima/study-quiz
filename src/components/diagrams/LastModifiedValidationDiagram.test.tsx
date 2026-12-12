import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { LastModifiedValidationDiagram, lastModifiedValidationScenarios } from './LastModifiedValidationDiagram'

const topicId = 'http-cache'
const anchorConceptId = `${topicId}.last-modified`
// 위에서부터 서버가 보낸 처음 응답, 브라우저가 캐시에 저장한 일, 브라우저가 보낸 조건부 요청, 두 결과 응답을 차례로 쌓는다.
const labels: Record<string, string> = {
  'first-status': '200 OK',
  'first-lm-name': 'Last-Modified:',
  'first-lm-value': 'Tue, 01 Dec 2026 09:00:00 GMT',
  saved: '브라우저가 캐시에 저장',
  'req-line': 'GET /css/site.css',
  'ims-name': 'If-Modified-Since:',
  'ims-value': 'Tue, 01 Dec 2026 09:00:00 GMT',
  'nm-response': '304 Not Modified',
  'm-status': '200 OK',
  'm-lm-name': 'Last-Modified:',
  'm-lm-value': 'Sat, 12 Dec 2026 09:00:00 GMT',
  'm-body': '새 본문',
}
const groupLabels: Record<string, string> = {
  'first-response': '서버가 보낸 처음 응답',
  'check-request': '브라우저가 보낸 조건부 요청',
  'unchanged-response': '파일이 그대로일 때의 응답',
  'changed-response': '파일이 고쳐졌을 때의 응답',
}
const noteLabels: Record<string, string> = {
  'same-value': '받은 값을 그대로 실음',
  'no-body': '본문 없음',
  'new-value': '새 Last-Modified 값',
}
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
// 「브라우저가 캐시에 저장」은 메시지가 아니라 브라우저가 하는 일이라 어느 박스에도 들지 않고 두 박스 사이에 선다.
const nodeGroup: Record<string, string | null> = {
  'first-status': 'first-response',
  'first-lm-name': 'first-response',
  'first-lm-value': 'first-response',
  saved: null,
  'req-line': 'check-request',
  'ims-name': 'check-request',
  'ims-value': 'check-request',
  'nm-response': 'unchanged-response',
  'm-status': 'changed-response',
  'm-lm-name': 'changed-response',
  'm-lm-value': 'changed-response',
  'm-body': 'changed-response',
}
const noteGroup: Record<string, string> = {
  'same-value': 'check-request',
  'no-body': 'unchanged-response',
  'new-value': 'changed-response',
}
// 헤더 줄마다 쌍점으로 끝나는 이름 칸과 그 값 칸.
const headerLines: [string, string][] = [
  ['first-lm-name', 'first-lm-value'],
  ['ims-name', 'ims-value'],
  ['m-lm-name', 'm-lm-value'],
]

const tallPaths: Record<string, string> = {
  'store': 'M140 136 V160',
  'ask': 'M180 192 V216',
  'answer-unchanged': 'M160 344 V368',
  'answer-changed': 'M236 344 V456',
}
const widePaths: Record<string, string> = {
  'store': 'M220 104 V128',
  'ask': 'M220 160 V184',
  'answer-unchanged': 'M180 280 V304',
  'answer-changed': 'M384 280 V392',
}
// 처음 응답에서 「브라우저가 캐시에 저장」으로, 거기서 조건부 요청으로, 조건부 요청에서 두 결과 응답으로 간다.
const ends: Record<string, [string, string]> = {
  'store': ['first-response', 'saved'],
  'ask': ['saved', 'check-request'],
  'answer-unchanged': ['check-request', 'unchanged-response'],
  'answer-changed': ['check-request', 'changed-response'],
}

const question = '마지막으로 바뀐 시각으로 어떻게 확인할까?'
const figureName = '서버가 처음 응답에 실어 보낸 Last-Modified 값을 브라우저가 저장했다가 조건부 요청의 If-Modified-Since에 그대로 실어 보내고, 파일이 그대로면 304 Not Modified를, 고쳐졌으면 200 OK와 새 본문, 새 Last-Modified를 받는 것을 보이는 도식'
const svgName = '위에서부터 서버가 보낸 처음 응답 박스(200 OK, Last-Modified:, Tue, 01 Dec 2026 09:00:00 GMT), 브라우저가 캐시에 저장, 브라우저가 보낸 조건부 요청 박스(GET /css/site.css, If-Modified-Since:, Tue, 01 Dec 2026 09:00:00 GMT와 곁말 받은 값을 그대로 실음), 파일이 그대로일 때의 응답 박스(304 Not Modified), 파일이 고쳐졌을 때의 응답 박스(200 OK, Last-Modified:, Sat, 12 Dec 2026 09:00:00 GMT, 새 본문)를 차례로 놓은 그림'
const idleCaption = '위에서 아래로 차례대로 읽는다. 서버 www.example.com이 /css/site.css의 처음 응답에 Last-Modified로 파일이 마지막으로 바뀐 시각을 알리면, 브라우저는 그 값을 저장해 두었다가 조건부 요청의 If-Modified-Since에 그대로 싣는다. 버튼을 고르면 파일이 그대로일 때와 고쳐졌을 때 서버가 무엇을 돌려주는지 볼 수 있다.'
const legend = '화살표는 일이 이어지는 차례다. 헤더 줄은 쌍점으로 끝나는 이름 칸과 값 칸으로 나눴고, 응답은 서버가, 조건부 요청은 브라우저가 보낸 것이다.'
// 「받은 값을 그대로 실음」은 두 장면이 함께 보내는 조건부 요청의 곁말이라 늘 보인다. 「본문 없음」은 304 장면, 「새 Last-Modified 값」은 200 장면에서만 보인다.
const fixedNotes = ['same-value']
const shared = ['first-status', 'first-lm-name', 'first-lm-value', 'saved', 'req-line', 'ims-name', 'ims-value']
const expectedScenarios = [
  {
    id: 'unchanged', label: '바뀌지 않음',
    nodes: [...shared, 'nm-response'],
    paths: ['store', 'ask', 'answer-unchanged'],
    notes: ['same-value', 'no-body'],
    caption: '파일이 그 뒤로 바뀌지 않았으면, 서버는 지금 파일이 마지막으로 바뀐 시각이 If-Modified-Since의 값 Tue, 01 Dec 2026 09:00:00 GMT와 같은 것을 보고 본문 없이 304 Not Modified로 답한다. 브라우저는 저장해 둔 파일을 쓴다.',
  },
  {
    id: 'changed', label: '바뀜',
    nodes: [...shared, 'm-status', 'm-lm-name', 'm-lm-value', 'm-body'],
    paths: ['store', 'ask', 'answer-changed'],
    notes: ['same-value', 'new-value'],
    caption: '그사이 파일이 고쳐졌으면, 서버는 200 OK인 응답에 새 파일을 본문으로 담고 새 Last-Modified 값 Sat, 12 Dec 2026 09:00:00 GMT를 실어 보낸다. 브라우저는 저장해 둔 옛 응답을 새 응답으로 바꾸고, 다음 검증 때는 이 새 값을 싣는다.',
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

// 끝점은 노드의 변을 먼저 보고, 노드에 닿지 않으면 박스(그룹)의 변을 본다.
const endAt = (point: { x: number, y: number }) => nodeIds.find((id) => onEdge(point.x, point.y, nodeBox(id)))
  ?? groupIds.find((id) => onEdge(point.x, point.y, groupBox(id)))
const groupLabelBox = (id: string) => textBox(svg().querySelector(`[data-group-label="${id}"]`)!, `${id}-label`)

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 528] : [0, 0, 280, 624]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<LastModifiedValidationDiagram />)
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(svg()).toHaveAttribute('viewBox', viewBox.join(' '))
    expect(svg().parentElement).toHaveAttribute('class', wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0')
    const title = screen.getByText(question)
    expect(title.tagName).toBe('P')
    expect(title).toHaveClass('text-sm', 'text-title')
    expect(title.compareDocumentPosition(screen.getByRole('button', { name: '전체' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('처음에는 노드가 모두 선명하고 화살표 없이 같은 값 곁말과 선택 안내만 나온다', () => {
    const { container } = render(<LastModifiedValidationDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual(fixedNotes)
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<LastModifiedValidationDiagram />)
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
    render(<LastModifiedValidationDiagram />)
    const boxes = Array.from(svg().querySelectorAll('rect'), (rect) => readBox(rect))
    expect(boxes).toHaveLength(nodeIds.length + groupIds.length)
    expect(boxesOutsideViewBox(boxes, viewBox)).toEqual([])
    for (const id of nodeIds) {
      expect(label(id)).toBe(labels[id])
      expect(svg().querySelector(`[data-node="${id}"] text`)).toHaveAttribute('font-size', '10')
      expect(nodeBox(id).height).toBe(32)
      expect(svg().querySelector(`[data-node="${id}"] rect`)).toHaveClass('stroke-disabled')
      expect(estimateTextWidth(label(id), 10) * 1.15 + 12, id).toBeLessThanOrEqual(nodeBox(id).width)
      const owner = nodeGroup[id]
      if (owner) expect(contains(groupBox(owner), nodeBox(id)), id).toBe(true)
      else for (const group of groupIds) expect(overlaps(groupBox(group), nodeBox(id)), `${id} ↔ ${group}`).toBe(false)
      for (const other of nodeIds.filter((item) => item !== id)) expect(overlaps(nodeBox(id), nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
    }
    // 박스 넷은 서로 겹치지 않고 처음 응답 → 조건부 요청 → 그대로일 때 → 고쳐졌을 때 차례로 아래로 내려간다.
    for (let i = 0; i < groupIds.length; i += 1) {
      for (const other of groupIds.slice(i + 1)) {
        expect(overlaps(groupBox(groupIds[i]), groupBox(other)), `${groupIds[i]} ↔ ${other}`).toBe(false)
        expect(groupBox(groupIds[i]).y + groupBox(groupIds[i]).height, `${groupIds[i]} → ${other}`).toBeLessThan(groupBox(other).y)
      }
    }
    // 「브라우저가 캐시에 저장」은 처음 응답 박스와 조건부 요청 박스 사이에 선다.
    expect(nodeBox('saved').y).toBeGreaterThan(groupBox('first-response').y + groupBox('first-response').height)
    expect(nodeBox('saved').y + nodeBox('saved').height).toBeLessThan(groupBox('check-request').y)
    const groupTexts = groupIds.map((id) => {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      return box
    })
    // 곁말은 시나리오마다 다르므로 시나리오를 차례로 골라 잰다. 늘 보이는 곁말은 한 번만 센다.
    const noteTexts: SvgBox[] = []
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      for (const id of scenario.notes) {
        const element = svg().querySelector(`[data-note="${id}"]`)!
        expect(element).toHaveAttribute('font-size', '9')
        expect(element).toHaveClass('fill-muted')
        const box = textBox(element, id)
        expect(contains(groupBox(noteGroup[id]), box), id).toBe(true)
        if (!noteTexts.some((item) => item.id === id)) noteTexts.push(box)
      }
    }
    expect(noteTexts.map(({ id }) => id).sort()).toEqual(Object.keys(noteLabels).sort())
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

  it('화살표는 노드나 박스의 변에서 시작하고 끝나며, 어떤 선분도 노드 안이나 그룹 라벨을 지나지 않는다', () => {
    render(<LastModifiedValidationDiagram />)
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

  // 요점: 조건부 요청의 If-Modified-Since 값은 처음 응답의 Last-Modified 값과 글자 하나 다르지 않다. 파일이 고쳐지면 새 Last-Modified 값은 처음 값과 다르다.
  // 304와 200은 서로 다른 박스, 다른 자리에 있고, 장면마다 한쪽만 선명하다.
  it('조건부 요청은 받은 Last-Modified 값을 그대로 싣고, 304와 200은 다른 자리에서 장면마다 한쪽만 선명하다', async () => {
    render(<LastModifiedValidationDiagram />)
    expect(label('ims-value')).toBe(label('first-lm-value'))
    expect(label('m-lm-value')).not.toBe(label('first-lm-value'))
    // 헤더 줄은 쌍점으로 끝나는 이름 칸 바로 뒤(같은 줄 오른쪽이나 바로 아랫줄)에 값 칸이 이어지고, 이어 읽으면 본문의 헤더 줄이다.
    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const [name, value] of headerLines) {
      expect(label(name).endsWith(':'), name).toBe(true)
      const sameRow = nodeBox(value).y === nodeBox(name).y && nodeBox(value).x === nodeBox(name).x + nodeBox(name).width
      const nextRow = nodeBox(value).y === nodeBox(name).y + nodeBox(name).height && nodeBox(value).x > nodeBox(name).x
      expect(sameRow || nextRow, `${name} → ${value}`).toBe(true)
      expect(body, name).toContain(`\`${label(name)} ${label(value)}\``)
      // 값의 요일이 달력과 맞다.
      const [, day, date, month, year] = label(value).match(/^(\w{3}), (\d{2}) (\w{3}) (\d{4}) \d{2}:\d{2}:\d{2} GMT$/u)!
      expect(weekdays[new Date(Date.UTC(Number(year), months.indexOf(month), Number(date))).getUTCDay()], value).toBe(day)
    }
    expect(nodeGroup['nm-response']).not.toBe(nodeGroup['m-status'])
    expect(overlaps(nodeBox('nm-response'), nodeBox('m-status'))).toBe(false)
    expect(nodeBox('nm-response').x === nodeBox('m-status').x && nodeBox('nm-response').y === nodeBox('m-status').y).toBe(false)

    await select('바뀌지 않음')
    expect(isBright('nm-response')).toBe(true)
    for (const id of nodeIds.filter((item) => nodeGroup[item] === 'changed-response')) expect(isBright(id), id).toBe(false)
    for (const id of ['first-lm-value', 'ims-value']) expect(isBright(id), id).toBe(true)
    expect(shownPaths().filter((id) => ends[id][1] === 'changed-response')).toEqual([])

    await select('바뀜')
    expect(isBright('nm-response')).toBe(false)
    for (const id of nodeIds.filter((item) => nodeGroup[item] === 'changed-response')) expect(isBright(id), id).toBe(true)
    expect(shownPaths().filter((id) => ends[id][1] === 'unchanged-response')).toEqual([])
    expect(shownNotes()).not.toContain('no-body')

    for (const phrase of [
      '저장해 둔 `Last-Modified`의 값을 고치지 않고 그대로 `If-Modified-Since`의 값으로 실어 조건부 요청을 보낸다',
      '`HTTP/1.1 304 Not Modified`인 응답을 본문 없이 돌려주고, 브라우저는 저장해 둔 파일을 쓴다',
      '`HTTP/1.1 200 OK`인 응답에 새 파일을 본문으로 담고 헤더 줄 `Last-Modified: Sat, 12 Dec 2026 09:00:00 GMT`를 실어 보낸다',
      '다음 검증 때는 `If-Modified-Since: Sat, 12 Dec 2026 09:00:00 GMT`를 싣는다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('LastModifiedValidationDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<LastModifiedValidationDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 624')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('바뀜')
      const tallShown = shownPaths()
      const tallNotes = shownNotes()
      const tallBright = nodeIds.filter(isBright)
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 528')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '바뀜' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(shownNotes()).toEqual(tallNotes)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))

      await select('바뀌지 않음')
      change(false)
      expect(screen.getByRole('button', { name: '바뀌지 않음' })).toHaveAttribute('aria-pressed', 'true')
      expect(nodeIds.filter(isBright)).toEqual(expectedScenarios[0].nodes)
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><LastModifiedValidationDiagram /><LastModifiedValidationDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '바뀜' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<LastModifiedValidationDiagram />)
    const text = visualsByTopicId[topicId].diagrams['last-modified-validation']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(lastModifiedValidationScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = lastModifiedValidationScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 Last-Modified와 If-Modified-Since 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
