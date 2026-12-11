import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { UrlPathQueryDiagram, urlPathQueryScenarios } from './UrlPathQueryDiagram'

const topicId = 'uri-web-server'
const anchorConceptId = `${topicId}.url-path-query`
const labels: Record<string, string> = {
  'u-path': '/docs/guide',
  'u-query-sep': '?',
  'u-lang': 'lang=ko',
  'u-and': '&',
  'u-page': 'page=2',
  'root': '/',
  'docs': 'docs',
  'guide': 'guide',
}
const groupLabels: Record<string, string> = { server: '서버 www.example.com' }
const noteLabels: Record<string, string> = {
  'path-layers': '/로 나뉜 층',
  'query-pairs': '이름=값 짝을 &로 잇는 관례',
  'query-extra': '덧붙인 조건',
}
const noteScenario: Record<string, string> = { 'path-layers': 'path', 'query-pairs': 'query', 'query-extra': 'query' }
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
// 위 칸 줄은 URL의 경로와 쿼리를 구분 글자와 함께 나눈 것이고, 서버 박스 안의 셋은 경로를 /로 나눈 층이다.
const urlRow = ['u-path', 'u-query-sep', 'u-lang', 'u-and', 'u-page']
const layers = ['root', 'docs', 'guide']

const tallPaths: Record<string, string> = {
  'path-in': 'M65 64 V104',
  'root-docs': 'M65 136 V160',
  'docs-guide': 'M65 192 V216',
  'query-in': 'M194 64 V232 H93',
}
const widePaths: Record<string, string> = {
  'path-in': 'M145 64 V112',
  'root-docs': 'M165 128 H197',
  'docs-guide': 'M253 128 H285',
  'query-in': 'M274 64 V80 H313 V112',
}
// 화살표마다 출발 노드와 도착 노드 — 경로는 경로 칸에서 층을 하나씩 따라가고, 쿼리는 쿼리 한가운데의 & 칸에서 자원 guide로 간다.
const ends: Record<string, [string, string]> = {
  'path-in': ['u-path', 'root'],
  'root-docs': ['root', 'docs'],
  'docs-guide': ['docs', 'guide'],
  'query-in': ['u-and', 'guide'],
}

const question = '경로와 쿼리는 각각 무엇을 정할까?'
const figureName = 'URL의 경로와 쿼리를 칸으로 나눠 놓고, 경로가 서버 안에서 층을 따라 자원을 가리키는 모습과 쿼리가 그 자원에 조건을 덧붙이는 모습을 함께 보이는 도식'
const svgName = '/docs/guide, ?, lang=ko, &, page=2를 칸으로 잇고, 그 아래 서버 www.example.com 박스 안에 /, docs, guide를 층으로 놓은 그림'
const idleCaption = '위 칸들은 URL https://www.example.com:8443/docs/guide?lang=ko&page=2#install 가운데 경로와 쿼리이고, 아래 박스는 이 URL이 가리키는 서버다. 버튼을 고르면 경로와 쿼리가 서버 안의 자원을 저마다 어떻게 가리키는지 볼 수 있다.'
const legend = '위 칸 줄은 경로 /docs/guide와 쿼리 lang=ko&page=2를 구분 글자와 함께 나눈 것이다. 서버 박스 안의 /, docs, guide는 경로를 /로 나눈 층이고, 서버에 그런 폴더가 실제로 있다는 뜻은 아니다.'
const expectedScenarios = [
  {
    id: 'path', label: '경로',
    nodes: ['u-path', 'root', 'docs', 'guide'], paths: ['path-in', 'root-docs', 'docs-guide'],
    caption: '경로 /docs/guide는 /로 나눈 조각을 맨 위에서부터 차례로 따라가, docs 아래의 guide라는 자원 하나를 가리킨다. 이 층은 서버가 자원을 부르는 이름의 짜임이라, 서버에 docs라는 폴더가 실제로 있어야 하는 것은 아니다.',
  },
  {
    id: 'query', label: '쿼리',
    nodes: ['u-query-sep', 'u-lang', 'u-and', 'u-page', 'guide'], paths: ['query-in'],
    caption: '쿼리 lang=ko&page=2는 ? 뒤에 붙어, 경로로 고른 자원 guide에 어느 언어로 몇째 쪽을 보여 줄지 같은 조건을 덧붙인다. 이름=값 짝을 &로 잇는 꼴은 관례이고, 쿼리를 어떻게 읽을지는 서버가 정한다.',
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

const endAt = (point: { x: number, y: number }) => nodeIds.find((id) => onEdge(point.x, point.y, nodeBox(id)))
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 196] : [0, 0, 280, 284]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<UrlPathQueryDiagram />)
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
    const { container } = render(<UrlPathQueryDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<UrlPathQueryDiagram />)
    await select(scenario.label)
    for (const id of nodeIds) expect(svg().querySelector(`[data-node="${id}"]`), id).toHaveAttribute('opacity', scenario.nodes.includes(id) ? '1' : '0.25')
    expect(shownNotes()).toEqual(Object.keys(noteScenario).filter((id) => noteScenario[id] === scenario.id))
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
    render(<UrlPathQueryDiagram />)
    const boxes = Array.from(svg().querySelectorAll('rect'), (rect) => readBox(rect))
    expect(boxes).toHaveLength(nodeIds.length + groupIds.length)
    expect(boxesOutsideViewBox(boxes, viewBox)).toEqual([])
    for (const id of nodeIds) {
      expect(label(id)).toBe(labels[id])
      expect(svg().querySelector(`[data-node="${id}"] text`)).toHaveAttribute('font-size', '10')
      expect(nodeBox(id).height).toBe(32)
      expect(svg().querySelector(`[data-node="${id}"] rect`)).toHaveClass('stroke-disabled')
      expect(estimateTextWidth(label(id), 10) * 1.15 + 12, id).toBeLessThanOrEqual(nodeBox(id).width)
      for (const other of nodeIds.filter((item) => item !== id)) expect(overlaps(nodeBox(id), nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
    }
    // 층 셋은 서버 박스 안에, URL 칸 줄은 서버 박스 밖(위)에 놓인다.
    const server = groupBox('server')
    for (const id of layers) expect(contains(server, nodeBox(id)), id).toBe(true)
    for (const id of urlRow) {
      expect(overlaps(server, nodeBox(id)), id).toBe(false)
      expect(nodeBox(id).y + nodeBox(id).height, id).toBeLessThanOrEqual(server.y)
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
      // 곁말은 가까운 노드와 위아래로 4 이상 떨어진다.
      for (const box of noteTexts) {
        for (const id of nodeIds) {
          const node = nodeBox(id)
          const sideBySide = box.x + box.width <= node.x || node.x + node.width <= box.x
          if (!sideBySide) expect(box.y >= node.y + node.height + 4 || box.y + box.height + 4 <= node.y, `${box.id} ↔ ${id}`).toBe(true)
        }
      }
      for (let i = 0; i < texts.length; i += 1) {
        for (const other of texts.slice(i + 1)) expect(overlaps(texts[i], other), `${texts[i].id} ↔ ${other.id}`).toBe(false)
      }
    }
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  it('화살표 양 끝은 노드의 변에 닿고 어떤 선분도 노드 안이나 그룹 라벨을 지나지 않는다', () => {
    render(<UrlPathQueryDiagram />)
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

  // 요점: 경로는 /로 나눈 층을 차례로 따라 서버 안의 자원 하나를 가리키고, 쿼리는 그 자원에 이름=값 짝 둘을 덧붙인다.
  // 「경로」에서 선명한 층 셋은 /·docs·guide 차례로 놓이고(세로형은 위에서 아래로, 가로형은 왼쪽에서 오른쪽으로) 화살표가 그 차례대로 잇는다.
  // 「쿼리」에서 선명한 쿼리 칸(= 가 든 칸)은 둘이고 라벨이 본문의 lang=ko·page=2이며, 화살표는 쿼리에서 경로가 고른 자원 guide로 간다.
  it('경로는 층 /·docs·guide를 차례로 따라가고, 쿼리는 짝 둘을 경로가 고른 자원 guide에 덧붙인다', async () => {
    render(<UrlPathQueryDiagram />)
    // URL 칸 줄은 같은 높이에서 틈 없이 이어져 경로와 쿼리 /docs/guide?lang=ko&page=2가 된다.
    for (const [index, id] of urlRow.slice(1).entries()) {
      const previous = nodeBox(urlRow[index])
      expect(nodeBox(id).y, id).toBe(previous.y)
      expect(nodeBox(id).x, id).toBe(previous.x + previous.width)
    }
    expect(urlRow.map(label).join('')).toBe('/docs/guide?lang=ko&page=2')

    await select('경로')
    const brightLayers = layers.filter(isBright)
    expect(brightLayers.map(label)).toEqual(['/', 'docs', 'guide'])
    const positions = brightLayers.map((id) => (wide ? nodeBox(id).x : nodeBox(id).y))
    expect([...positions].sort((a, b) => a - b)).toEqual(positions)
    expect(new Set(positions).size).toBe(positions.length)
    const chain = shownPaths().map((id) => [endAt(lineEnds(paths[id]).start), endAt(lineEnds(paths[id]).end)])
    expect(chain).toEqual([['u-path', 'root'], ['root', 'docs'], ['docs', 'guide']])
    expect(urlRow.filter(isBright)).toEqual(['u-path'])

    await select('쿼리')
    const brightPairs = nodeIds.filter((id) => isBright(id) && label(id).includes('='))
    expect(brightPairs.map(label)).toEqual(['lang=ko', 'page=2'])
    expect(shownPaths()).toHaveLength(1)
    const line = lineEnds(paths[shownPaths()[0]])
    expect(urlRow).toContain(endAt(line.start))
    expect(endAt(line.end)).toBe('guide')
    expect(isBright('guide')).toBe(true)
    expect(isBright('u-path')).toBe(false)

    const concept = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!
    const body = concept.paragraphs.join('\n')
    expect(concept.parentId).toBe(`${topicId}.url-structure`)
    expect(body).toContain('`/docs/guide`가 경로이고 `lang=ko&page=2`가 쿼리다')
    expect(body).toContain('맨 위에서 `docs`로, 다시 그 아래의 `guide`로 내려가')
    expect(body).toContain('짝이 여럿이면 `&`로 잇는다')
    expect(body).toContain('관례일 뿐 URI 표준이 정한 것이 아니어서')
    expect(body).toContain('그 서버에 `docs`라는 폴더가 있다는 뜻은 아니다')
    // L16 — 쿼리를 ;로 나누는 꼴과 이름:값 꼴을 가르치지 않는다.
    expect(body).not.toMatch(/;|key:value|이름:값/u)
  })
}

describe('UrlPathQueryDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<UrlPathQueryDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 284')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('쿼리')
      const tallShown = shownPaths()
      const tallNotes = shownNotes()
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 196')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '쿼리' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(shownNotes()).toEqual(tallNotes)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><UrlPathQueryDiagram /><UrlPathQueryDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '경로' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<UrlPathQueryDiagram />)
    const text = visualsByTopicId[topicId].diagrams['url-path-query']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(urlPathQueryScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = urlPathQueryScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 경로와 쿼리 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
