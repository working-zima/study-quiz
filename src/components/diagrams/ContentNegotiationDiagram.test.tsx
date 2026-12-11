import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { ContentNegotiationDiagram, contentNegotiationScenarios } from './ContentNegotiationDiagram'

const topicId = 'http-headers'
const anchorConceptId = `${topicId}.content-negotiation`
// 위쪽 두 상자는 두 브라우저가 보낸 요청, 가운데는 서버와 /docs/guide의 표현 둘, 아래쪽 두 상자는 받은 응답이다.
// 왼쪽 열은 한국어를 원하는 브라우저의 차례, 오른쪽 열은 영어를 원하는 브라우저의 차례다.
const labels: Record<string, string> = {
  'ko-req-line': 'GET /docs/guide',
  'ko-req-name': 'Accept-Language:',
  'ko-req-value': 'ko-KR',
  'en-req-line': 'GET /docs/guide',
  'en-req-name': 'Accept-Language:',
  'en-req-value': 'en',
  'doc-ko': '한국어 문서',
  'doc-en': '영어 문서',
  'ko-res-line': 'HTTP/1.1 200 OK',
  'ko-res-name': 'Content-Language:',
  'ko-res-value': 'ko-KR',
  'en-res-line': 'HTTP/1.1 200 OK',
  'en-res-name': 'Content-Language:',
  'en-res-value': 'en',
}
const groupLabels: Record<string, string> = {
  'request-ko': '한국어를 원하는 브라우저',
  'request-en': '영어를 원하는 브라우저',
  server: '서버 www.example.com',
  docs: '/docs/guide의 표현',
  'response-ko': '받은 응답',
  'response-en': '받은 응답',
}
const noteLabels: Record<string, string> = {
  'ko-pick': '서버가 고름',
  'en-pick': '서버가 고름',
}
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const noteIds = Object.keys(noteLabels)
// 노드마다 놓이는 그룹 박스. 표현 둘은 서버 상자 안의 표현 상자에 든다.
const nodeGroup: Record<string, string> = {
  'ko-req-line': 'request-ko', 'ko-req-name': 'request-ko', 'ko-req-value': 'request-ko',
  'en-req-line': 'request-en', 'en-req-name': 'request-en', 'en-req-value': 'request-en',
  'doc-ko': 'docs', 'doc-en': 'docs',
  'ko-res-line': 'response-ko', 'ko-res-name': 'response-ko', 'ko-res-value': 'response-ko',
  'en-res-line': 'response-en', 'en-res-name': 'response-en', 'en-res-value': 'response-en',
}

const tallPaths: Record<string, string> = {
  'ko-request': 'M128 124 V192',
  'ko-response': 'M128 224 V292',
  'en-request': 'M256 124 V192',
  'en-response': 'M256 224 V292',
}
const widePaths: Record<string, string> = {
  'ko-request': 'M164 92 V160',
  'ko-response': 'M164 192 V260',
  'en-request': 'M380 92 V160',
  'en-response': 'M380 192 V260',
}
// 요청 화살표는 헤더 값 칸에서 서버가 고른 표현으로, 응답 화살표는 그 표현에서 받은 응답의 시작줄로 간다.
const ends: Record<string, [string, string]> = {
  'ko-request': ['ko-req-value', 'doc-ko'],
  'ko-response': ['doc-ko', 'ko-res-line'],
  'en-request': ['en-req-value', 'doc-en'],
  'en-response': ['doc-en', 'en-res-line'],
}

const question = '같은 주소를 요청했는데 왜 다른 언어의 문서가 올까?'
const figureName = '같은 주소 /docs/guide를 한국어를 원하는 브라우저와 영어를 원하는 브라우저가 요청할 때, 서버가 요청의 Accept-Language 줄을 보고 두 표현 가운데 하나를 골라 Content-Language 줄과 함께 보내는 것을 보이는 도식'
const svgName = '위쪽 두 상자에 브라우저가 보낸 요청 GET /docs/guide와 Accept-Language:, ko-KR 또는 en을, 가운데 서버 www.example.com 상자 안의 /docs/guide의 표현 상자에 한국어 문서와 영어 문서를, 아래쪽 두 상자에 받은 응답 HTTP/1.1 200 OK와 Content-Language:, ko-KR 또는 en을 놓은 그림'
const idleCaption = '서버 www.example.com은 /docs/guide의 안내 문서를 한국어 문서와 영어 문서 두 표현으로 가지고 있다. 왼쪽은 한국어를 원하는 브라우저, 오른쪽은 영어를 원하는 브라우저가 같은 주소를 요청하고 응답을 받는 차례를 위에서 아래로 놓았다. 버튼을 고르면 서버가 어느 문서를 골라 보내는지 볼 수 있다.'
const legend = '위에서 아래로 요청, 서버, 응답 차례이고, 헤더 줄은 이름 칸과 값 칸으로 나눴다. 위쪽 화살표는 요청을 받은 서버가 그 문서를 고른 것을, 아래쪽 화살표는 고른 문서가 응답에 담겨 가는 것을 가리킨다.'
const expectedScenarios = [
  {
    id: 'ko', label: '한국어를 원함',
    nodes: ['ko-req-line', 'ko-req-name', 'ko-req-value', 'doc-ko', 'ko-res-line', 'ko-res-name', 'ko-res-value'],
    paths: ['ko-request', 'ko-response'],
    notes: ['ko-pick'],
    caption: '한국어를 원하는 브라우저가 GET /docs/guide 요청에 Accept-Language: ko-KR을 실어 보낸다. 서버는 이 줄을 보고 /docs/guide의 두 표현 가운데 한국어 문서를 골라 보내고, 고른 언어를 응답의 Content-Language: ko-KR에 적는다.',
  },
  {
    id: 'en', label: '영어를 원함',
    nodes: ['en-req-line', 'en-req-name', 'en-req-value', 'doc-en', 'en-res-line', 'en-res-name', 'en-res-value'],
    paths: ['en-request', 'en-response'],
    notes: ['en-pick'],
    caption: '영어를 원하는 브라우저는 같은 주소 /docs/guide를 요청하면서 Accept-Language: en을 싣는다. 서버는 이번에는 영어 문서를 골라 보내고, 응답의 Content-Language: en으로 고른 언어를 알린다.',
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 340] : [0, 0, 280, 404]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<ContentNegotiationDiagram />)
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
    const { container } = render(<ContentNegotiationDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<ContentNegotiationDiagram />)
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
    render(<ContentNegotiationDiagram />)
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
    // 표현 상자는 서버 상자 안에 있고, 나머지 그룹 박스는 서로 겹치지 않는다.
    expect(contains(groupBox('server'), groupBox('docs'))).toBe(true)
    const outer = groupIds.filter((id) => id !== 'docs')
    for (let i = 0; i < outer.length; i += 1) {
      for (const other of outer.slice(i + 1)) expect(overlaps(groupBox(outer[i]), groupBox(other)), `${outer[i]} ↔ ${other}`).toBe(false)
    }
    const groupTexts = groupIds.map((id) => {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      return box
    })
    // 곁말은 시나리오에서만 보이므로 시나리오를 차례로 골라 잰다. 곁말은 서버 상자 안, 표현 상자 아래의 빈자리에 놓인다.
    const noteTexts: SvgBox[] = []
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      for (const id of scenario.notes) {
        const element = svg().querySelector(`[data-note="${id}"]`)!
        expect(element).toHaveAttribute('font-size', '9')
        expect(element).toHaveClass('fill-muted')
        const box = textBox(element, id)
        expect(contains(groupBox('server'), box), id).toBe(true)
        expect(box.y, id).toBeGreaterThanOrEqual(groupBox('docs').y + groupBox('docs').height + 4)
        noteTexts.push(box)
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

  it('화살표는 노드의 변에서 노드의 변까지 가고, 어떤 선분도 노드 안이나 그룹 라벨을 지나지 않는다', () => {
    render(<ContentNegotiationDiagram />)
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

  // 요점: 두 시나리오 모두 같은 경로 /docs/guide를 요청하지만 서버가 고른 표현이 다르고,
  // 응답의 Content-Language 값이 그 요청의 Accept-Language 값과 같은 언어다. 위에서 아래로 요청 → 표현 → 응답 차례다.
  it('같은 /docs/guide 요청에 서버가 고른 표현이 시나리오마다 다르고, 응답의 언어가 요청한 언어와 같다', async () => {
    render(<ContentNegotiationDiagram />)
    const docs = ['doc-ko', 'doc-en']
    const brightDocs: string[] = []
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      const bright = nodeIds.filter(isBright)
      const requestLine = bright.find((id) => id.endsWith('-req-line'))!
      expect(label(requestLine), scenario.id).toContain('/docs/guide')
      const doc = bright.filter((id) => docs.includes(id))
      expect(doc, scenario.id).toHaveLength(1)
      brightDocs.push(doc[0])
      const asked = bright.find((id) => id.endsWith('-req-value'))!
      const answered = bright.find((id) => id.endsWith('-res-value'))!
      expect(label(bright.find((id) => id.endsWith('-req-name'))!)).toBe('Accept-Language:')
      expect(label(bright.find((id) => id.endsWith('-res-name'))!)).toBe('Content-Language:')
      expect(label(answered), scenario.id).toBe(label(asked))
      // 요청 상자는 표현 상자보다 위, 응답 상자는 표현 상자보다 아래에 있다.
      expect(nodeBox(asked).y + nodeBox(asked).height, scenario.id).toBeLessThan(nodeBox(doc[0]).y)
      expect(nodeBox(doc[0]).y + nodeBox(doc[0]).height, scenario.id).toBeLessThan(nodeBox(bright.find((id) => id.endsWith('-res-line'))!).y)
    }
    expect(new Set(brightDocs).size).toBe(2)
    expect(label('ko-req-line')).toBe(label('en-req-line'))
    // 헤더 줄은 이름 칸과 값 칸으로 나눴고, 둘을 공백으로 이으면 본문의 예시 줄과 같다.
    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const [name, value] of [['ko-req-name', 'ko-req-value'], ['en-req-name', 'en-req-value'], ['ko-res-name', 'ko-res-value'], ['en-res-name', 'en-res-value']]) {
      expect(body, name).toContain(`\`${label(name)} ${label(value)}\``)
    }
    for (const phrase of [
      '`/docs/guide`의 안내 문서를 한국어 문서와 영어 문서 두 표현으로 가지고 있다고 하자',
      '요청줄 `GET /docs/guide HTTP/1.1`로 요청하면서 `Accept-Language: ko-KR` 줄을 함께 싣는다',
      '서버는 이 줄을 보고 두 문서 가운데 한국어 문서를 고른다',
      '시작줄 `HTTP/1.1 200 OK` 아래에 `Content-Language: ko-KR`을 싣고',
      '서버는 이번에는 영어 문서를 골라 `Content-Language: en`과 함께 보낸다',
      '두 브라우저는 같은 주소 `/docs/guide`를 요청했지만 서로 다른 언어의 문서를 받는다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('ContentNegotiationDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<ContentNegotiationDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 404')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('영어를 원함')
      const tallShown = shownPaths()
      const tallNotes = shownNotes()
      const tallBright = nodeIds.filter(isBright)
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 340')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '영어를 원함' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(shownNotes()).toEqual(tallNotes)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))

      await select('한국어를 원함')
      change(false)
      expect(screen.getByRole('button', { name: '한국어를 원함' })).toHaveAttribute('aria-pressed', 'true')
      expect(nodeIds.filter(isBright)).toEqual(expectedScenarios[0].nodes)
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><ContentNegotiationDiagram /><ContentNegotiationDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '한국어를 원함' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<ContentNegotiationDiagram />)
    const text = visualsByTopicId[topicId].diagrams['content-negotiation']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(contentNegotiationScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
    expect(text.nodes).toEqual(labels)
    expect(text.groups).toEqual(groupLabels)
    expect(text.notes).toEqual(noteLabels)
    expect(noteIds).toEqual(expectedScenarios.flatMap(({ notes }) => notes))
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
      const scenario = contentNegotiationScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 콘텐츠 협상 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
