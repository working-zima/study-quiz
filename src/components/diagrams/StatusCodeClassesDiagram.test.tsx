import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { StatusCodeClassesDiagram, statusCodeClassesScenarios } from './StatusCodeClassesDiagram'

const topicId = 'http-messages'
const anchorConceptId = `${topicId}.status-codes`
const labels: Record<string, string> = {
  'version': 'HTTP/1.1',
  'code': '404',
  'reason': 'Not Found',
  'class-1xx': '1xx 정보',
  'class-2xx': '2xx 성공',
  'class-3xx': '3xx 리다이렉션',
  'class-4xx': '4xx 클라이언트 오류',
  'class-5xx': '5xx 서버 오류',
}
const noteLabels: Record<string, string> = {
  'version-name': '버전',
  'code-name': '상태 코드',
  'reason-name': '이유 문구',
  'first-digit': '첫 자리가 4',
  'example-2xx': '예: 200',
  'example-3xx': '예: 301',
  'example-4xx': '예: 404',
  'example-5xx': '예: 500',
}
const nodeIds = Object.keys(labels)
const cellIds = ['version', 'code', 'reason']
const classIds = ['class-1xx', 'class-2xx', 'class-3xx', 'class-4xx', 'class-5xx']
// 예 곁말은 늘 보이고 자기 범주 상자를 따라 흐려진다. 1xx는 본문이 코드 하나하나를 쓰지 않아 예가 없다.
const exampleOwner: Record<string, string> = { 'example-2xx': 'class-2xx', 'example-3xx': 'class-3xx', 'example-4xx': 'class-4xx', 'example-5xx': 'class-5xx' }
const exampleIds = Object.keys(exampleOwner)
// 칸 이름 곁말은 자기 칸 바로 아래에 놓인다.
const cellNoteOwner: Record<string, string> = { 'version-name': 'version', 'code-name': 'code', 'reason-name': 'reason' }

const tallPaths: Record<string, string> = {
  'to-client-error': 'M136 48 V64 H160 V216 H144',
}
const widePaths: Record<string, string> = {
  'to-client-error': 'M100 56 V152 H240',
}
const ends: Record<string, [string, string]> = {
  'to-client-error': ['code', 'class-4xx'],
}

const question = '상태 코드의 첫 자리는 무엇을 알려 줄까?'
const figureName = '응답의 상태줄 HTTP/1.1 404 Not Found를 세 칸으로 나누고, 상태 코드의 첫 자리로 응답을 다섯 범주로 가르는 것을 보이는 도식'
const svgName = 'HTTP/1.1, 404, Not Found 칸을 이은 상태줄과, 1xx 정보, 2xx 성공, 3xx 리다이렉션, 4xx 클라이언트 오류, 5xx 서버 오류 상자를 위에서 아래로 쌓은 범주를 둔 그림'
const idleCaption = '브라우저가 받은 응답의 상태줄 HTTP/1.1 404 Not Found와, 상태 코드를 첫 자리로 가른 다섯 범주를 함께 둔 그림이다. 버튼을 고르면 상태줄의 세 칸이 무엇인지와, 이 상태 코드가 어느 범주에 드는지 볼 수 있다.'
const legend = '범주 상자 다섯은 상태 코드의 첫 자리로 가른 것이고, 상자 곁의 「예:」 뒤 번호는 그 범주에 드는 상태 코드다.'
const expectedScenarios = [
  {
    id: 'line', label: '상태줄의 세 칸',
    nodes: cellIds,
    paths: [] as string[],
    scenarioNotes: ['version-name', 'code-name', 'reason-name'],
    caption: '상태줄 HTTP/1.1 404 Not Found는 버전, 상태 코드, 이유 문구 세 칸이다. 프로그램은 둘째 칸의 상태 코드 404를 읽고, 셋째 칸의 이유 문구 Not Found는 사람이 읽으라고 붙인 말이라 바꾸거나 빼도 된다.',
  },
  {
    id: 'classes', label: '첫 자리로 가르기',
    nodes: ['code', ...classIds],
    paths: ['to-client-error'],
    scenarioNotes: ['first-digit'],
    caption: '상태 코드 404의 첫 자리는 4다. 첫 자리가 범주를 정하므로 이 응답은 4xx 클라이언트 오류 범주에 들고, 뒤의 두 자리는 범주를 가르는 데 쓰이지 않는다.',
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
const shownPaths = () => Array.from(svg().querySelectorAll('[data-path]'), (path) => path.getAttribute('data-path')!)
const note = (id: string) => svg().querySelector(`[data-note="${id}"]`)
const shownNotes = () => Array.from(svg().querySelectorAll('[data-note]'), (item) => item.getAttribute('data-note')!)

function overlaps(a: SvgBox, b: SvgBox) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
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

// 선분이 글자 상자에 닿는가(변에 닿는 것도 센다).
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 216] : [0, 0, 280, 288]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<StatusCodeClassesDiagram />)
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(svg()).toHaveAttribute('viewBox', viewBox.join(' '))
    expect(svg().parentElement).toHaveAttribute('class', wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0')
    const title = screen.getByText(question)
    expect(title.tagName).toBe('P')
    expect(title).toHaveClass('text-sm', 'text-title')
    expect(title.compareDocumentPosition(screen.getByRole('button', { name: '전체' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('처음에는 노드가 모두 선명하고 화살표 없이 예 곁말만 보이며 선택 안내가 나온다', () => {
    const { container } = render(<StatusCodeClassesDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual(exampleIds)
    for (const id of exampleIds) expect(note(id)).toHaveAttribute('opacity', '1')
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 보인다', async (scenario) => {
    const { container } = render(<StatusCodeClassesDiagram />)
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
    expect(shownNotes()).toEqual([...exampleIds, ...scenario.scenarioNotes])
    for (const id of shownNotes()) expect(note(id)!.textContent).toBe(noteLabels[id])
    for (const id of exampleIds) expect(note(id), id).toHaveAttribute('opacity', scenario.nodes.includes(exampleOwner[id]) ? '1' : '0.25')
    expect(container.querySelector('figcaption')!.textContent).toBe(scenario.caption)
    expect(container.querySelector('figcaption')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('button', { name: scenario.label })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'false')
  })

  it(`모든 rect가 ${viewBox[2]}×${viewBox[3]} 안에 있고 라벨과 곁말이 자리에 들어가며 상자끼리 겹치지 않는다`, async () => {
    render(<StatusCodeClassesDiagram />)
    const boxes = Array.from(svg().querySelectorAll('rect'), (rect) => readBox(rect))
    expect(boxes).toHaveLength(nodeIds.length)
    expect(boxesOutsideViewBox(boxes, viewBox)).toEqual([])
    for (const id of nodeIds) {
      expect(label(id)).toBe(labels[id])
      expect(svg().querySelector(`[data-node="${id}"] text`)).toHaveAttribute('font-size', '10')
      expect(nodeBox(id).height).toBe(32)
      expect(estimateTextWidth(label(id), 10) * 1.15 + 12, id).toBeLessThanOrEqual(nodeBox(id).width)
      for (const other of nodeIds.filter((item) => item !== id)) expect(overlaps(nodeBox(id), nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
    }
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      const texts = shownNotes().map((id) => {
        const element = note(id)!
        expect(element).toHaveAttribute('font-size', '9')
        expect(element).toHaveClass('fill-muted')
        return textBox(element, id)
      })
      for (const box of texts) {
        expect(box.x, box.id).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width, box.id).toBeLessThanOrEqual(viewBox[2])
        expect(box.y, box.id).toBeGreaterThanOrEqual(0)
        expect(box.y + box.height, box.id).toBeLessThanOrEqual(viewBox[3])
        // 곁말은 상자와 겹치지 않고, 위아래로 놓인 상자와는 4 이상 떨어진다.
        for (const id of nodeIds) {
          const nodeRect = nodeBox(id)
          expect(overlaps(box, nodeRect), `${box.id} ↔ ${id}`).toBe(false)
          const sideBySide = box.x >= nodeRect.x + nodeRect.width || box.x + box.width <= nodeRect.x
          if (!sideBySide) expect(box.y >= nodeRect.y + nodeRect.height + 4 || box.y + box.height + 4 <= nodeRect.y, `${box.id} ↔ ${id}`).toBe(true)
        }
        // 보이는 화살표는 곁말 글자를 지나지 않는다.
        for (const id of shownPaths()) for (const segment of segments(paths[id])) expect(touches(segment, box), `${id} ↔ ${box.id}`).toBe(false)
      }
      for (let i = 0; i < texts.length; i += 1) {
        for (const other of texts.slice(i + 1)) expect(overlaps(texts[i], other), `${texts[i].id} ↔ ${other.id}`).toBe(false)
      }
      // 칸 이름 곁말은 자기 칸 바로 아래 가운데에 놓인다. 예 곁말은 자기 범주 상자와 같은 높이에 있다.
      for (const id of scenario.scenarioNotes.filter((item) => cellNoteOwner[item])) {
        const cell = nodeBox(cellNoteOwner[id])
        expect(note(id)).toHaveAttribute('text-anchor', 'middle')
        expect(Number(note(id)!.getAttribute('x')), id).toBe(cell.x + cell.width / 2)
        expect(textBox(note(id)!, id).y, id).toBeGreaterThanOrEqual(cell.y + cell.height + 4)
      }
    }
    for (const id of exampleIds) {
      const owner = nodeBox(exampleOwner[id])
      const box = textBox(note(id)!, id)
      expect(box.y, id).toBeGreaterThan(owner.y)
      expect(box.y + box.height, id).toBeLessThan(owner.y + owner.height)
      expect(box.x, id).toBeGreaterThan(owner.x + owner.width)
    }
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  it('화살표는 상태 코드 칸의 변에서 4xx 범주 상자의 변까지 가고, 어떤 선분도 노드 안을 지나지 않는다', () => {
    render(<StatusCodeClassesDiagram />)
    expect(new Set(Object.keys(paths))).toEqual(new Set(Object.keys(ends)))
    for (const [id, d] of Object.entries(paths)) {
      for (const segment of segments(d)) {
        for (const node of nodeIds) expect(crossesInside(segment, nodeBox(node)), `${id} ↔ ${node}`).toBe(false)
      }
      const { start, end } = lineEnds(d)
      expect(endAt(start), `${id} 시작`).toBe(ends[id][0])
      expect(endAt(end), `${id} 끝`).toBe(ends[id][1])
    }
  })

  // 요점: 범주 상자는 다섯이고 위에서 아래로 1xx → 5xx 차례로 같은 세로줄에 놓인다. 「첫 자리로 가르기」에서 보이는 화살표는
  // 상태 코드 칸에서 4xx 상자로 이어진다. 범주를 색으로 가르지 않는다 — 노드 상자의 클래스가 모두 같다.
  it('범주 다섯이 1xx부터 5xx까지 위에서 아래로 놓이고, 상태 코드 404는 첫 자리로 4xx 상자에 이어지며 색으로 가르지 않는다', async () => {
    render(<StatusCodeClassesDiagram />)
    expect(classIds.map(label)).toEqual(['1xx 정보', '2xx 성공', '3xx 리다이렉션', '4xx 클라이언트 오류', '5xx 서버 오류'])
    for (let i = 1; i < classIds.length; i += 1) {
      expect(nodeBox(classIds[i]).x).toBe(nodeBox(classIds[0]).x)
      expect(nodeBox(classIds[i]).y, classIds[i]).toBeGreaterThan(nodeBox(classIds[i - 1]).y)
    }
    // 상태줄의 칸은 같은 높이에서 왼쪽부터 버전·상태 코드·이유 문구 차례로 틈 없이 잇는다.
    for (let i = 1; i < cellIds.length; i += 1) {
      expect(nodeBox(cellIds[i]).y).toBe(nodeBox(cellIds[0]).y)
      expect(nodeBox(cellIds[i]).x).toBe(nodeBox(cellIds[i - 1]).x + nodeBox(cellIds[i - 1]).width)
    }
    expect(cellIds.map(label).join(' ')).toBe('HTTP/1.1 404 Not Found')

    await select('첫 자리로 가르기')
    const [shown] = shownPaths()
    expect(shownPaths()).toHaveLength(1)
    expect(endAt(lineEnds(paths[shown]).start)).toBe('code')
    const target = endAt(lineEnds(paths[shown]).end)!
    expect(label(target).startsWith(label('code')[0])).toBe(true)
    expect(target).toBe('class-4xx')

    const classNames = new Set(nodeIds.map((id) => svg().querySelector(`[data-node="${id}"] rect`)!.getAttribute('class')))
    expect(classNames).toEqual(new Set(['fill-panel stroke-disabled']))
    const textClasses = new Set(nodeIds.map((id) => svg().querySelector(`[data-node="${id}"] text`)!.getAttribute('class')))
    expect(textClasses).toEqual(new Set(['fill-title']))

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      '상태줄이 `HTTP/1.1 404 Not Found`인 응답이 왔다고 하자',
      '맨 앞의 `HTTP/1.1`이 버전, 가운데 `404`가 상태 코드, 맨 끝의 `Not Found`가 이유 문구다',
      '브라우저는 상태 코드의 첫 자리 4를 보고 이 응답이 4xx 클라이언트 오류 범주라는 것을 안다',
      '200 OK가 여기에 든다',
      '301 Moved Permanently가 여기에 든다',
      '404 Not Found가 여기에 든다',
      '500 Internal Server Error가 여기에 든다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('StatusCodeClassesDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<StatusCodeClassesDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 288')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      await select('첫 자리로 가르기')
      const tallShown = shownPaths()
      const tallNotes = shownNotes()
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 216')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(screen.getByRole('button', { name: '첫 자리로 가르기' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(shownNotes()).toEqual(tallNotes)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))

      await select('상태줄의 세 칸')
      change(false)
      expect(screen.getByRole('button', { name: '상태줄의 세 칸' })).toHaveAttribute('aria-pressed', 'true')
      expect(shownPaths()).toEqual([])
      expect(shownNotes()).toEqual([...exampleIds, 'version-name', 'code-name', 'reason-name'])
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><StatusCodeClassesDiagram /><StatusCodeClassesDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '첫 자리로 가르기' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<StatusCodeClassesDiagram />)
    const text = visualsByTopicId[topicId].diagrams['status-code-classes']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(statusCodeClassesScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
    expect(text.nodes).toEqual(labels)
    expect(text.notes).toEqual(noteLabels)
    expect(text.groups).toBeUndefined()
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
      const scenario = statusCodeClassesScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 HTTP 상태 코드 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
