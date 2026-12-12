import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { ServerDateHeadersDiagram, serverDateHeadersScenarios } from './ServerDateHeadersDiagram'

const topicId = 'http-headers'
const anchorConceptId = `${topicId}.server-date`
// 응답 메시지 박스 안에 시작줄과 헤더 줄 둘을 쌓고, 헤더 줄은 쌍점 앞의 이름과 뒤의 값 두 칸으로 나눈다.
// 박스 아래의 두 상자는 헤더 줄이 저마다 알리는 것이다.
const labels: Record<string, string> = {
  'res-line': 'HTTP/1.1 200 OK',
  'date-name': 'Date:',
  'date-value': 'Sat, 12 Dec 2026 09:00:00 GMT',
  'server-name': 'Server:',
  'server-value': 'Apache',
  'date-meaning': '응답을 만든 시각',
  'server-meaning': '응답을 만든 서버 소프트웨어',
}
const groupLabels: Record<string, string> = { response: '응답 메시지' }
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const members: Record<string, string[]> = { response: ['res-line', 'date-name', 'date-value', 'server-name', 'server-value'] }
const meaningIds = ['date-meaning', 'server-meaning']

const tallPaths: Record<string, string> = {
  date: 'M230 108 V184',
  server: 'M104 152 V232',
}
const widePaths: Record<string, string> = {
  date: 'M240 108 V184',
  server: 'M112 152 V184',
}
// 화살표는 헤더 줄의 값 칸 아래 변에서 그 줄이 알리는 것의 위 변까지 간다.
const ends: Record<string, [string, string]> = {
  date: ['date-value', 'date-meaning'],
  server: ['server-value', 'server-meaning'],
}

const question = '응답의 Date와 Server 줄은 무엇을 알려 줄까?'
const figureName = '서버가 돌려준 응답의 Date 줄과 Server 줄이 저마다 응답을 만든 시각과 응답을 만든 서버 소프트웨어를 알리는 것을 보이는 도식'
const svgName = '응답 메시지 박스 안에 HTTP/1.1 200 OK, Date:와 Sat, 12 Dec 2026 09:00:00 GMT, Server:와 Apache를 위에서 아래로 쌓고, 박스 아래에 응답을 만든 시각과 응답을 만든 서버 소프트웨어를 놓은 그림'
const idleCaption = '서버 www.example.com이 브라우저에 돌려준 응답 메시지의 시작줄과 헤더 줄 둘을 위에서부터 쌓고, 헤더 줄은 쌍점 앞의 이름과 뒤의 값으로 나눠 그렸다. 버튼을 고르면 Date 줄과 Server 줄이 저마다 무엇을 알리는지 볼 수 있다.'
const legend = '상자 하나가 메시지의 한 줄이고, 헤더 줄은 이름과 값 두 칸으로 나눴다. 응답 메시지 박스 아래의 상자는 헤더 줄이 알리는 것이고, 화살표는 어느 줄이 그것을 알리는지 가리킨다.'
const expectedScenarios = [
  {
    id: 'date', label: 'Date',
    nodes: ['date-name', 'date-value', 'date-meaning'],
    paths: ['date'],
    caption: 'Date 줄은 서버가 이 응답 메시지를 만든 날짜와 시각을 알린다. 값 Sat, 12 Dec 2026 09:00:00 GMT는 2026년 12월 12일 토요일 9시 0분 0초이고, 끝의 GMT는 서버가 있는 나라의 시각이 아니라 세계가 함께 쓰는 기준 시각으로 적었다는 표시다.',
  },
  {
    id: 'server', label: 'Server',
    nodes: ['server-name', 'server-value', 'server-meaning'],
    paths: ['server'],
    caption: 'Server 줄은 요청을 받아 이 응답을 만든 서버 소프트웨어를 알린다. 값 Apache처럼 이름만 적은 짧은 꼴이 좋다. 판까지 자세히 적을수록 공격자가 그 판에 알려진 보안 구멍을 찾아 쓰기가 조금 쉬워질 수 있기 때문이다.',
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 228] : [0, 0, 280, 276]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<ServerDateHeadersDiagram />)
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
    const { container } = render(<ServerDateHeadersDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(svg().querySelectorAll('[data-note]')).toHaveLength(0)
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표만 선명하고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<ServerDateHeadersDiagram />)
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
    for (const id of groupIds) expect(svg().querySelector(`[data-group="${id}"]`)!.closest('[opacity]'), id).toBeNull()
    expect(container.querySelector('figcaption')!.textContent).toBe(scenario.caption)
    expect(container.querySelector('figcaption')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('button', { name: scenario.label })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'false')
  })

  it(`모든 rect가 ${viewBox[2]}×${viewBox[3]} 안에 있고 라벨과 그룹 라벨이 자리에 들어간다`, () => {
    render(<ServerDateHeadersDiagram />)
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
    for (const id of groupIds) {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      expect(box.x + box.width, id).toBeLessThanOrEqual(viewBox[2])
      for (const node of nodeIds) expect(overlaps(box, nodeBox(node)), `${id} 라벨 ↔ ${node}`).toBe(false)
    }
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  it('화살표는 값 칸의 변에서 뜻 상자의 변까지 가고, 어떤 선분도 노드 안이나 그룹 라벨을 지나지 않는다', () => {
    render(<ServerDateHeadersDiagram />)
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

  // 요점: Date를 고르면 Date 줄에서 나가는 화살표 하나만 보이고 Server 줄이 흐리다. Server를 고르면 그 반대다.
  // Date 값 칸은 GMT로 끝나고, 두 헤더 줄의 이름 칸과 값 칸을 공백으로 이으면 본문의 예시 줄과 같다. 뜻 상자는 응답 메시지 박스 밖, 그 아래에 있다.
  it('Date 줄과 Server 줄은 저마다 자기 뜻으로 가는 화살표 하나를 갖고, Date 값은 GMT로 끝난다', async () => {
    render(<ServerDateHeadersDiagram />)
    expect(label('date-value').endsWith('GMT')).toBe(true)
    expect(`${label('date-name')} ${label('date-value')}`).toBe('Date: Sat, 12 Dec 2026 09:00:00 GMT')
    expect(`${label('server-name')} ${label('server-value')}`).toBe('Server: Apache')
    // 헤더 줄은 쌍점으로 끝나는 이름 칸 바로 오른쪽에 값 칸이 이어지고, 시작줄 아래에 Date 줄, 그 아래에 Server 줄이 온다.
    for (const [name, value] of [['date-name', 'date-value'], ['server-name', 'server-value']]) {
      expect(label(name).endsWith(':'), name).toBe(true)
      expect(nodeBox(value).x, value).toBe(nodeBox(name).x + nodeBox(name).width)
      expect(nodeBox(value).y, value).toBe(nodeBox(name).y)
      expect(nodeBox(name).x, name).toBe(nodeBox('res-line').x)
    }
    expect(nodeBox('date-name').y).toBeGreaterThan(nodeBox('res-line').y + 32)
    expect(nodeBox('server-name').y).toBeGreaterThan(nodeBox('date-name').y + 32)
    const response = groupBox('response')
    for (const id of meaningIds) expect(nodeBox(id).y, id).toBeGreaterThan(response.y + response.height)

    await select('Date')
    expect(shownPaths()).toEqual(['date'])
    expect(endAt(lineEnds(svg().querySelector('[data-path="date"]')!.getAttribute('d')!).start)).toBe('date-value')
    for (const id of ['server-name', 'server-value', 'server-meaning']) expect(isBright(id), id).toBe(false)
    for (const id of ['date-name', 'date-value', 'date-meaning']) expect(isBright(id), id).toBe(true)

    await select('Server')
    expect(shownPaths()).toEqual(['server'])
    expect(endAt(lineEnds(svg().querySelector('[data-path="server"]')!.getAttribute('d')!).start)).toBe('server-value')
    for (const id of ['date-name', 'date-value', 'date-meaning']) expect(isBright(id), id).toBe(false)
    for (const id of ['server-name', 'server-value', 'server-meaning']) expect(isBright(id), id).toBe(true)

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      '응답의 첫째 줄 `HTTP/1.1 200 OK`는 시작줄로',
      '둘째 줄 `Date: Sat, 12 Dec 2026 09:00:00 GMT`는',
      '이 응답을 만든 날짜와 시각을 알린다',
      '셋째 줄 `Server: Apache`는',
      '이 응답을 만든 서버 소프트웨어를 알린다',
      '세계가 함께 쓰는 기준 시각이라는 표시다',
      '그 판에 알려진 보안 구멍을 찾아 쓰기가 조금 쉬워질 수 있기 때문이다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('ServerDateHeadersDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<ServerDateHeadersDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 276')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('Server')
      const tallShown = shownPaths()
      const tallBright = nodeIds.filter(isBright)
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 228')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: 'Server' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))

      await select('Date')
      change(false)
      expect(screen.getByRole('button', { name: 'Date' })).toHaveAttribute('aria-pressed', 'true')
      expect(nodeIds.filter(isBright)).toEqual(expectedScenarios[0].nodes)
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><ServerDateHeadersDiagram /><ServerDateHeadersDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: 'Date' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<ServerDateHeadersDiagram />)
    const text = visualsByTopicId[topicId].diagrams['server-date-headers']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(serverDateHeadersScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
    expect(text.nodes).toEqual(labels)
    expect(text.groups).toEqual(groupLabels)
    expect(text.notes).toBeUndefined()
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
      const scenario = serverDateHeadersScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 Server와 Date 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
