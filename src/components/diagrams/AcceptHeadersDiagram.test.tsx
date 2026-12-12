import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { AcceptHeadersDiagram, acceptHeadersScenarios } from './AcceptHeadersDiagram'

const topicId = 'http-headers'
const anchorConceptId = `${topicId}.accept-headers`
// 요청 상자에는 Accept 계열 세 줄을, 응답 상자에는 표현 헤더 세 줄을 이름 칸과 값 칸으로 나눠 놓는다.
// Content-Type 줄의 값은 두 칸이고, 둘째 칸 charset=utf-8은 첫째 칸 바로 아래에서 이어진다.
const labels: Record<string, string> = {
  'acc-name': 'Accept:',
  'acc-value': 'text/html',
  'enc-name': 'Accept-Encoding:',
  'enc-value': 'gzip, br',
  'lang-name': 'Accept-Language:',
  'lang-value': 'ko-KR',
  'clang-name': 'Content-Language:',
  'clang-value': 'ko-KR',
  'cenc-name': 'Content-Encoding:',
  'cenc-value': 'gzip',
  'type-name': 'Content-Type:',
  'type-value': 'text/html;',
  'type-param': 'charset=utf-8',
}
const groupLabels: Record<string, string> = { request: '브라우저가 보낸 요청', response: '서버가 돌려준 응답' }
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
// 줄마다의 칸. 요청 줄과 응답 줄은 시나리오 id로 짝을 이룬다.
const requestLines: Record<string, string[]> = {
  type: ['acc-name', 'acc-value'],
  encoding: ['enc-name', 'enc-value'],
  language: ['lang-name', 'lang-value'],
}
const responseLines: Record<string, string[]> = {
  type: ['type-name', 'type-value', 'type-param'],
  encoding: ['cenc-name', 'cenc-value'],
  language: ['clang-name', 'clang-value'],
}

// 세로형은 요청 상자 위·응답 상자 아래이고, 화살표는 오른쪽으로 돌아 내려간다. 짝이 서로 감싸도록 응답 줄을 요청과 거꾸로 쌓았다.
const tallPaths: Record<string, string> = {
  type: 'M144 44 H260 V252 H184',
  encoding: 'M192 76 H236 V220 H172',
  language: 'M176 108 H212 V188 H180',
}
// 가로형은 요청 상자 왼쪽·응답 상자 오른쪽이고, 짝을 같은 높이에 두어 화살표가 곧게 간다.
const widePaths: Record<string, string> = {
  type: 'M148 108 H236',
  encoding: 'M196 76 H236',
  language: 'M180 44 H236',
}
const tallEnds: Record<string, [string, string]> = {
  type: ['acc-value', 'type-value'],
  encoding: ['enc-value', 'cenc-value'],
  language: ['lang-value', 'clang-value'],
}
const wideEnds: Record<string, [string, string]> = {
  type: ['acc-value', 'type-name'],
  encoding: ['enc-value', 'cenc-name'],
  language: ['lang-value', 'clang-name'],
}

const question = '요청의 Accept 줄은 응답의 어느 줄과 짝이 될까?'
const figureName = '브라우저가 요청에 실은 Accept·Accept-Encoding·Accept-Language 세 줄이 저마다 서버가 고른 결과를 알리는 응답의 Content-Type·Content-Encoding·Content-Language 줄과 짝을 이루는 것을 보이는 도식'
const svgName = '브라우저가 보낸 요청 상자 안에 Accept:와 text/html, Accept-Encoding:과 gzip, br, Accept-Language:와 ko-KR을, 서버가 돌려준 응답 상자 안에 Content-Type:과 text/html;, charset=utf-8, Content-Encoding:과 gzip, Content-Language:와 ko-KR을 놓은 그림'
const idleCaption = '브라우저가 www.example.com에 /docs/guide를 요청하며 실은 Accept 계열 헤더 세 줄과, 서버가 돌려준 응답의 표현 헤더 세 줄을 놓았다. 버튼을 고르면 요청의 줄 하나와, 그 줄을 보고 서버가 고른 결과를 알리는 응답의 줄 하나가 화살표로 이어진다.'
const legend = '상자 하나가 헤더 줄의 한 칸이고, 줄마다 이름 칸과 값 칸으로 나눴다. charset=utf-8 상자는 바로 위 Content-Type 줄의 값이 이어지는 부분이다. 이름이 서로 다른 헤더 줄은 적은 차례에 뜻이 없고, 화살표가 요청의 줄과 그 짝인 응답의 줄을 잇는다.'
const expectedScenarios = [
  {
    id: 'type', label: '형식',
    nodes: ['acc-name', 'acc-value', 'type-name', 'type-value', 'type-param'],
    paths: ['type'],
    caption: '요청의 Accept 줄은 받고 싶은 본문의 종류로 text/html을 적었다. 서버는 그 종류의 본문을 보내고, 보낸 본문의 종류를 응답의 Content-Type 줄에 text/html; charset=utf-8로 적는다.',
  },
  {
    id: 'encoding', label: '압축',
    nodes: ['enc-name', 'enc-value', 'cenc-name', 'cenc-value'],
    paths: ['encoding'],
    caption: '요청의 Accept-Encoding 줄은 브라우저가 풀 수 있는 압축 방식 gzip과 br을 알린다. 서버는 그 가운데 gzip을 골라 본문을 압축하고, 고른 방식을 응답의 Content-Encoding 줄에 적는다.',
  },
  {
    id: 'language', label: '언어',
    nodes: ['lang-name', 'lang-value', 'clang-name', 'clang-value'],
    paths: ['language'],
    caption: '요청의 Accept-Language 줄은 원하는 언어로 ko-KR을 적었다. 서버는 한국에서 쓰는 한국어의 독자를 위한 문서를 골라 보내고, 고른 본문의 언어를 응답의 Content-Language 줄에 ko-KR로 적는다.',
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
  return { id, x, y: y - 9, width, height: 9 }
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

// 두 선분이 한 점이라도 함께 갖는가.
function meets(a: Segment, b: Segment) {
  return Math.min(a.x1, a.x2) <= Math.max(b.x1, b.x2) && Math.max(a.x1, a.x2) >= Math.min(b.x1, b.x2)
    && Math.min(a.y1, a.y2) <= Math.max(b.y1, b.y2) && Math.max(a.y1, a.y2) >= Math.min(b.y1, b.y2)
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 172] : [0, 0, 280, 316]
  const paths = wide ? widePaths : tallPaths
  const ends = wide ? wideEnds : tallEnds

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<AcceptHeadersDiagram />)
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
    const { container } = render(<AcceptHeadersDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(svg().querySelectorAll('[data-note]')).toHaveLength(0)
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표만 선명하고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<AcceptHeadersDiagram />)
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
    render(<AcceptHeadersDiagram />)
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
    // 요청 줄의 칸은 요청 상자 안에, 응답 줄의 칸은 응답 상자 안에 있다.
    for (const id of Object.values(requestLines).flat()) expect(contains(groupBox('request'), nodeBox(id)), id).toBe(true)
    for (const id of Object.values(responseLines).flat()) expect(contains(groupBox('response'), nodeBox(id)), id).toBe(true)
    expect(overlaps(groupBox('request'), groupBox('response'))).toBe(false)
    const texts = groupIds.map((id) => {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      for (const node of nodeIds) expect(overlaps(box, nodeBox(node)), `${id} 라벨 ↔ ${node}`).toBe(false)
      for (const d of Object.values(paths)) {
        for (const segment of segments(d)) expect(touches(segment, box), `${id} 라벨 ↔ 선`).toBe(false)
      }
      return box
    })
    expect(overlaps(texts[0], texts[1])).toBe(false)
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  it('화살표는 요청 줄의 칸에서 응답 줄의 칸까지 가고, 노드 안이나 그룹 라벨이나 다른 화살표를 지나지 않는다', () => {
    render(<AcceptHeadersDiagram />)
    expect(new Set(Object.keys(paths))).toEqual(new Set(Object.keys(ends)))
    for (const [id, d] of Object.entries(paths)) {
      for (const segment of segments(d)) {
        for (const node of nodeIds) expect(crossesInside(segment, nodeBox(node)), `${id} ↔ ${node}`).toBe(false)
      }
      const { start, end } = lineEnds(d)
      expect(endAt(start), `${id} 시작`).toBe(ends[id][0])
      expect(endAt(end), `${id} 끝`).toBe(ends[id][1])
    }
    // 세 화살표는 서로 만나지 않는다.
    const ids = Object.keys(paths)
    for (let i = 0; i < ids.length; i += 1) {
      for (const other of ids.slice(i + 1)) {
        for (const a of segments(paths[ids[i]])) {
          for (const b of segments(paths[other])) expect(meets(a, b), `${ids[i]} ↔ ${other}`).toBe(false)
        }
      }
    }
  })

  // 요점: 시나리오마다 선명한 노드가 요청 줄 하나와 응답 줄 하나이고, 보이는 화살표가 그 둘을 잇는 것 하나다.
  // 압축에서는 응답의 값(gzip)이 요청에 적은 값(gzip, br) 가운데 하나다. 줄의 칸을 이으면 본문의 예시 줄과 같다.
  it('시나리오마다 요청 줄 하나와 그 짝인 응답 줄 하나만 선명하고, 화살표 하나가 둘을 잇는다', async () => {
    render(<AcceptHeadersDiagram />)
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      const bright = nodeIds.filter(isBright)
      const request = Object.entries(requestLines).filter(([, cells]) => cells.every(isBright))
      const response = Object.entries(responseLines).filter(([, cells]) => cells.every(isBright))
      expect(request.map(([id]) => id), scenario.id).toEqual([scenario.id])
      expect(response.map(([id]) => id), scenario.id).toEqual([scenario.id])
      expect(new Set(bright), scenario.id).toEqual(new Set([...requestLines[scenario.id], ...responseLines[scenario.id]]))
      expect(shownPaths(), scenario.id).toEqual([scenario.id])
      const { start, end } = lineEnds(svg().querySelector(`[data-path="${scenario.id}"]`)!.getAttribute('d')!)
      expect(requestLines[scenario.id], scenario.id).toContain(endAt(start))
      expect(responseLines[scenario.id], scenario.id).toContain(endAt(end))
    }
    expect(label('enc-value').split(', ')).toContain(label('cenc-value'))

    // 이름 칸과 값 칸은 틈 없이 같은 높이로 이어지고, charset=utf-8 칸은 text/html; 칸 바로 아래에서 이어진다.
    for (const [name, value] of [['acc-name', 'acc-value'], ['enc-name', 'enc-value'], ['lang-name', 'lang-value'],
      ['type-name', 'type-value'], ['cenc-name', 'cenc-value'], ['clang-name', 'clang-value']]) {
      expect(label(name).endsWith(':'), name).toBe(true)
      expect(nodeBox(value).x, value).toBe(nodeBox(name).x + nodeBox(name).width)
      expect(nodeBox(value).y, value).toBe(nodeBox(name).y)
    }
    expect(nodeBox('type-param').x).toBe(nodeBox('type-value').x)
    expect(nodeBox('type-param').y).toBe(nodeBox('type-value').y + nodeBox('type-value').height)

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    const lines = [
      `${label('acc-name')} ${label('acc-value')}`,
      `${label('enc-name')} ${label('enc-value')}`,
      `${label('lang-name')} ${label('lang-value')}`,
      `${label('type-name')} ${label('type-value')} ${label('type-param')}`,
      `${label('cenc-name')} ${label('cenc-value')}`,
      `${label('clang-name')} ${label('clang-value')}`,
    ]
    expect(lines).toEqual(['Accept: text/html', 'Accept-Encoding: gzip, br', 'Accept-Language: ko-KR',
      'Content-Type: text/html; charset=utf-8', 'Content-Encoding: gzip', 'Content-Language: ko-KR'])
    for (const line of lines) expect(body, line).toContain(`\`${line}\``)
    for (const phrase of [
      '요청의 `Accept: text/html`에는 응답의 `Content-Type: text/html; charset=utf-8`이 짝을 이뤄',
      '`Accept-Encoding: gzip, br`에는 `Content-Encoding: gzip`이 짝을 이뤄, 브라우저가 풀 수 있다고 한 두 방식 가운데 서버가 `gzip`을 골랐다는 것을 알린다',
      '`Accept-Language: ko-KR`에는 `Content-Language: ko-KR`이 짝을 이뤄, 본문이 한국에서 쓰는 한국어의 독자를 위한 것임을 알린다',
      '요청 쪽 줄은 브라우저가 바라는 것을 적고, 응답 쪽 줄은 서버가 고른 결과',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('AcceptHeadersDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<AcceptHeadersDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 316')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('압축')
      const tallShown = shownPaths()
      const tallBright = nodeIds.filter(isBright)
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 172')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '압축' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))

      await select('언어')
      change(false)
      expect(screen.getByRole('button', { name: '언어' })).toHaveAttribute('aria-pressed', 'true')
      expect(nodeIds.filter(isBright)).toEqual(expectedScenarios[2].nodes)
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><AcceptHeadersDiagram /><AcceptHeadersDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '형식' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<AcceptHeadersDiagram />)
    const text = visualsByTopicId[topicId].diagrams['accept-headers']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(acceptHeadersScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = acceptHeadersScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 Accept 계열 헤더 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
