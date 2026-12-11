import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { HttpMethodsDiagram, httpMethodsScenarios } from './HttpMethodsDiagram'

const topicId = 'http-messages'
const anchorConceptId = `${topicId}.http-methods`
const labels: Record<string, string> = {
  'get': 'GET',
  'head': 'HEAD',
  'delete': 'DELETE',
  'resource': '/notes/42',
  'result-get': '메모 내용을 돌려준다',
  'result-head': '본문 없이 헤더를 돌려준다',
  'result-delete': '메모를 지운다',
}
const nodeIds = Object.keys(labels)
const methodIds = ['get', 'head', 'delete']
const resultIds = ['result-get', 'result-head', 'result-delete']

const tallPaths: Record<string, string> = {
  'get-request': 'M56 48 V72 H100 V96',
  'head-request': 'M140 48 V96',
  'delete-request': 'M224 48 V72 H180 V96',
  'get-result': 'M140 128 V176',
  'head-result': 'M200 112 H252 V240 H220',
  'delete-result': 'M80 112 H28 V288 H60',
}
const widePaths: Record<string, string> = {
  'get-request': 'M80 40 H112 V88 H144',
  'head-request': 'M80 96 H144',
  'delete-request': 'M80 152 H104 V104 H144',
  'get-result': 'M248 88 H260 V40 H272',
  'head-result': 'M248 96 H272',
  'delete-result': 'M248 104 H260 V152 H272',
}
// 화살표마다 출발 노드와 도착 노드 — 메서드에서 요청 대상으로, 요청 대상에서 서버가 하는 일로 간다.
const ends: Record<string, [string, string]> = {
  'get-request': ['get', 'resource'],
  'head-request': ['head', 'resource'],
  'delete-request': ['delete', 'resource'],
  'get-result': ['resource', 'result-get'],
  'head-result': ['resource', 'result-head'],
  'delete-result': ['resource', 'result-delete'],
}

const question = '같은 주소에 메서드만 바꾸면 무엇이 달라질까?'
const figureName = '같은 요청 대상 /notes/42에 메서드 GET·HEAD·DELETE를 바꿔 보낼 때 서버가 하는 일이 달라지는 것을 보이는 도식'
const svgName = 'GET, HEAD, DELETE 상자가 /notes/42 상자로 이어지고, 그 너머에 메모 내용을 돌려준다, 본문 없이 헤더를 돌려준다, 메모를 지운다 상자를 둔 그림'
const idleCaption = '서버 www.example.com의 메모 /notes/42 하나에 브라우저가 메서드를 바꿔 가며 요청하는 그림이다. 버튼을 고르면 GET·HEAD·DELETE마다 서버가 그 메모에 무엇을 하는지 볼 수 있다.'
const legend = '메서드 상자에서 나온 화살표는 요청 대상 /notes/42로 가고, 거기서 나온 화살표는 서버가 그 요청을 받아 하는 일을 가리킨다.'
const expectedScenarios = [
  {
    id: 'get', label: 'GET',
    nodes: ['get', 'resource', 'result-get'],
    paths: ['get-request', 'get-result'],
    caption: '요청줄 GET /notes/42 HTTP/1.1로 요청하면, 서버는 42번 메모의 내용을 본문에 담아 돌려준다. GET은 요청 대상이 가리키는 자원의 지금 내용을 보내 달라는 메서드다.',
  },
  {
    id: 'head', label: 'HEAD',
    nodes: ['head', 'resource', 'result-head'],
    paths: ['head-request', 'head-result'],
    caption: '같은 요청 대상에 HEAD로 요청하면, 서버는 GET일 때와 같은 헤더를 돌려주고 메모 내용을 담은 본문은 보내지 않는다. 내용을 내려받지 않고 정보만 알아볼 때 쓴다.',
  },
  {
    id: 'delete', label: 'DELETE',
    nodes: ['delete', 'resource', 'result-delete'],
    paths: ['delete-request', 'delete-result'],
    caption: '같은 요청 대상에 DELETE로 요청하면, 서버는 42번 메모를 지우고 그 뒤로는 이 요청 대상으로 그 메모를 내주지 않는다. 요청 대상은 그대로이고 메서드만 바뀌었다.',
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
const label = (id: string) => svg().querySelector(`[data-node="${id}"] text`)!.textContent!
const isBright = (id: string) => svg().querySelector(`[data-node="${id}"]`)!.getAttribute('opacity') === '1'
const shownPaths = () => Array.from(svg().querySelectorAll('[data-path]'), (path) => path.getAttribute('data-path')!)

function overlaps(a: SvgBox, b: SvgBox) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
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

// 두 선분이 같은 직선 위에 있고 길이가 있는 구간을 함께 쓰는가.
function collinearOverlap(a: Segment, b: Segment) {
  const shared = (a1: number, a2: number, b1: number, b2: number) => Math.min(Math.max(a1, a2), Math.max(b1, b2)) - Math.max(Math.min(a1, a2), Math.min(b1, b2)) > 0
  if (a.x1 === a.x2 && b.x1 === b.x2 && a.x1 === b.x1) return shared(a.y1, a.y2, b.y1, b.y2)
  if (a.y1 === a.y2 && b.y1 === b.y2 && a.y1 === b.y1) return shared(a.x1, a.x2, b.x1, b.x2)
  return false
}

// 가로 선분과 세로 선분이 서로의 안쪽에서 엇갈리는가. 끝점에서 만나는 것은 세지 않는다.
function crosses(a: Segment, b: Segment) {
  const [h, v] = a.y1 === a.y2 && b.x1 === b.x2 ? [a, b] : b.y1 === b.y2 && a.x1 === a.x2 ? [b, a] : [null, null]
  if (!h || !v) return false
  return v.x1 > Math.min(h.x1, h.x2) && v.x1 < Math.max(h.x1, h.x2) && h.y1 > Math.min(v.y1, v.y2) && h.y1 < Math.max(v.y1, v.y2)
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

const endAt = (point: { x: number, y: number }) => nodeIds.find((id) => onEdge(point.x, point.y, nodeBox(id)))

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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 184] : [0, 0, 280, 320]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<HttpMethodsDiagram />)
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(svg()).toHaveAttribute('viewBox', viewBox.join(' '))
    expect(svg().parentElement).toHaveAttribute('class', wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0')
    const title = screen.getByText(question)
    expect(title.tagName).toBe('P')
    expect(title).toHaveClass('text-sm', 'text-title')
    expect(title.compareDocumentPosition(screen.getByRole('button', { name: '전체' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('처음에는 노드가 모두 선명하고 화살표 없이 선택 안내가 나온다', () => {
    const { container } = render(<HttpMethodsDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    expect(shownPaths()).toEqual([])
    expect(svg().querySelectorAll('[data-note]')).toHaveLength(0)
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드와 화살표만 보인다', async (scenario) => {
    const { container } = render(<HttpMethodsDiagram />)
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
    expect(container.querySelector('figcaption')!.textContent).toBe(scenario.caption)
    expect(container.querySelector('figcaption')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('button', { name: scenario.label })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'false')
  })

  it(`모든 rect가 ${viewBox[2]}×${viewBox[3]} 안에 있고 라벨이 자리에 들어가며 상자끼리 겹치지 않는다`, () => {
    render(<HttpMethodsDiagram />)
    const boxes = Array.from(svg().querySelectorAll('rect'), (rect) => readBox(rect))
    expect(boxes).toHaveLength(nodeIds.length)
    expect(boxesOutsideViewBox(boxes, viewBox)).toEqual([])
    for (const id of nodeIds) {
      expect(label(id)).toBe(labels[id])
      expect(svg().querySelector(`[data-node="${id}"] text`)).toHaveAttribute('font-size', '10')
      expect(nodeBox(id).height).toBe(32)
      expect(svg().querySelector(`[data-node="${id}"] rect`)).toHaveClass('stroke-disabled')
      expect(estimateTextWidth(label(id), 10) * 1.15 + 12, id).toBeLessThanOrEqual(nodeBox(id).width)
      for (const other of nodeIds.filter((item) => item !== id)) expect(overlaps(nodeBox(id), nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
    }
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  it('화살표는 출발 노드의 변에서 도착 노드의 변까지 가고, 어떤 선분도 노드 안을 지나지 않으며 서로 겹치거나 엇갈리지 않는다', () => {
    render(<HttpMethodsDiagram />)
    expect(new Set(Object.keys(paths))).toEqual(new Set(Object.keys(ends)))
    for (const [id, d] of Object.entries(paths)) {
      for (const segment of segments(d)) {
        for (const node of nodeIds) expect(crossesInside(segment, nodeBox(node)), `${id} ↔ ${node}`).toBe(false)
      }
      const { start, end } = lineEnds(d)
      expect(endAt(start), `${id} 시작`).toBe(ends[id][0])
      expect(endAt(end), `${id} 끝`).toBe(ends[id][1])
    }
    const ids = Object.keys(paths)
    for (const a of ids) for (const b of ids.filter((other) => other !== a)) {
      for (const sa of segments(paths[a])) for (const sb of segments(paths[b])) {
        expect(collinearOverlap(sa, sb), `${a} ↔ ${b}`).toBe(false)
        expect(crosses(sa, sb), `${a} ✕ ${b}`).toBe(false)
      }
    }
  })

  // 요점: 세 시나리오 모두 요청 대상 /notes/42가 선명하고, 그 밖에 선명한 것은 메서드 하나와 서버가 하는 일 하나뿐이다.
  // 메서드와 하는 일은 시나리오마다 서로 다르고, 화살표는 그 메서드에서 요청 대상으로, 요청 대상에서 그 일로 이어진다.
  it('요청 대상은 그대로이고, 메서드가 바뀌면 서버가 하는 일이 바뀐다', async () => {
    render(<HttpMethodsDiagram />)
    const brightMethods: string[] = []
    const brightResults: string[] = []
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      expect(isBright('resource'), scenario.id).toBe(true)
      const methods = methodIds.filter(isBright)
      const results = resultIds.filter(isBright)
      expect(methods, scenario.id).toHaveLength(1)
      expect(results, scenario.id).toHaveLength(1)
      expect(nodeIds.filter(isBright)).toEqual(nodeIds.filter((id) => [methods[0], 'resource', results[0]].includes(id)))
      const [toResource, toResult] = scenario.paths
      expect(endAt(lineEnds(paths[toResource]).start)).toBe(methods[0])
      expect(endAt(lineEnds(paths[toResource]).end)).toBe('resource')
      expect(endAt(lineEnds(paths[toResult]).start)).toBe('resource')
      expect(endAt(lineEnds(paths[toResult]).end)).toBe(results[0])
      brightMethods.push(methods[0])
      brightResults.push(results[0])
    }
    expect(new Set(brightMethods).size).toBe(3)
    expect(new Set(brightResults).size).toBe(3)

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      '첫째, 브라우저가 요청줄 `GET /notes/42 HTTP/1.1`로 요청하면, 서버는 42번 메모의 내용을 본문에 담아 돌려준다',
      '서버는 GET일 때와 같은 헤더를 돌려주고 메모 내용을 담은 본문은 보내지 않는다',
      '서버는 42번 메모를 지우고 그 뒤로는 이 요청 대상으로 그 메모를 내주지 않는다',
      '세 요청 모두 요청 대상은 `/notes/42`로 같고 메서드만 다르다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('HttpMethodsDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<HttpMethodsDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 320')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      await select('HEAD')
      const tallShown = shownPaths()
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 184')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(screen.getByRole('button', { name: 'HEAD' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))

      await select('DELETE')
      change(false)
      expect(screen.getByRole('button', { name: 'DELETE' })).toHaveAttribute('aria-pressed', 'true')
      expect(shownPaths()).toEqual(['delete-request', 'delete-result'])
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><HttpMethodsDiagram /><HttpMethodsDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: 'GET' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<HttpMethodsDiagram />)
    const text = visualsByTopicId[topicId].diagrams['http-methods']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(httpMethodsScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
    expect(text.nodes).toEqual(labels)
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
      const scenario = httpMethodsScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 HTTP 메서드 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
