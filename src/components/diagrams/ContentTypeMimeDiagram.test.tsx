import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { ContentTypeMimeDiagram, contentTypeMimeScenarios } from './ContentTypeMimeDiagram'

const topicId = 'http-headers'
const anchorConceptId = `${topicId}.content-type`
// 두 응답의 Content-Type 줄 — 이름 칸 뒤에 값을 빗금과 쌍반점에서 나눈 칸을 잇는다. 응답 박스 아래는 브라우저가 하는 일이다.
const labels: Record<string, string> = {
  'a-name': 'Content-Type:',
  'a-type': 'text',
  'a-slash': '/',
  'a-sub': 'html',
  'a-semi': ';',
  'a-param': 'charset=utf-8',
  'r-html': 'HTML 문서로 그린다',
  'b-name': 'Content-Type:',
  'b-type': 'application',
  'b-slash': '/',
  'b-sub': 'json',
  'r-json': 'JSON 데이터로 받는다',
}
const groupLabels: Record<string, string> = {
  'html-response': '/docs/guide의 응답',
  'json-response': '/api/notes의 응답',
}
const noteLabels: Record<string, string> = {
  'a-type-note': '종류',
  'a-sub-note': '세부 종류',
  'a-param-note': '매개변수',
  'b-type-note': '종류',
  'b-sub-note': '세부 종류',
}
// 곁말은 늘 보이고, 바로 아래 칸을 따라 흐려진다.
const noteOwner: Record<string, string> = {
  'a-type-note': 'a-type',
  'a-sub-note': 'a-sub',
  'a-param-note': 'a-param',
  'b-type-note': 'b-type',
  'b-sub-note': 'b-sub',
}
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const noteIds = Object.keys(noteLabels)
// 값 칸은 빈틈없이 이어진다.
const valueRows = [['a-type', 'a-slash', 'a-sub', 'a-semi', 'a-param'], ['b-type', 'b-slash', 'b-sub']]
// 응답 박스마다 담는 상자 — 결과 상자는 박스 밖(아래)에 있다.
const members: Record<string, string[]> = {
  'html-response': ['a-name', ...valueRows[0]],
  'json-response': ['b-name', ...valueRows[1]],
}

const tallPaths: Record<string, string> = {
  html: 'M116 112 V136',
  json: 'M160 288 V312',
}
const widePaths: Record<string, string> = {
  html: 'M196 72 V104',
  json: 'M240 200 V232',
}
// 화살표는 세부 종류 칸의 아래 변에서 결과 상자의 위 변까지 간다.
const ends: Record<string, [string, string]> = {
  html: ['a-sub', 'r-html'],
  json: ['b-sub', 'r-json'],
}

const question = '브라우저는 받은 본문이 무엇인지 어떻게 알까?'
const figureName = '서버가 /docs/guide와 /api/notes 요청에 돌려준 두 응답의 Content-Type 줄을 종류·세부 종류·매개변수 칸으로 나누고, 브라우저가 그 값에 따라 본문을 다르게 다루는 것을 보이는 도식'
const svgName = '/docs/guide의 응답 박스 안에 Content-Type:과 text, /, html, ;, charset=utf-8을, 박스 아래에 HTML 문서로 그린다를, /api/notes의 응답 박스 안에 Content-Type:과 application, /, json을, 박스 아래에 JSON 데이터로 받는다를 놓은 그림'
const idleCaption = '서버 www.example.com이 /docs/guide와 /api/notes 요청에 돌려준 두 응답의 Content-Type 줄을, 값을 빗금(/)과 쌍반점(;)에서 칸으로 나눠 그렸다. 두 경로 모두 끝에 확장자가 없다. 버튼을 고르면 브라우저가 이 줄을 보고 본문을 어떻게 다루는지 볼 수 있다.'
const legend = '상자 하나가 헤더 줄의 한 칸이다. 이름 칸 Content-Type: 뒤에 값을 빗금과 쌍반점에서 나눈 칸을 잇고, 곁말로 종류·세부 종류·매개변수를 짚었다. 응답 박스 아래의 상자는 그 응답을 받은 브라우저가 이 줄의 값을 보고 하는 일이고, 화살표가 그 상자를 가리킨다.'
const expectedScenarios = [
  {
    id: 'html', label: 'HTML 문서',
    nodes: ['a-name', 'a-type', 'a-slash', 'a-sub', 'a-semi', 'a-param', 'r-html'],
    paths: ['html'],
    caption: '/docs/guide의 응답에 실린 Content-Type: text/html; charset=utf-8에서 종류는 text, 세부 종류는 html이고, 쌍반점 뒤의 charset=utf-8은 매개변수다. 브라우저는 이 줄을 보고 본문의 글자를 UTF-8 방식으로 읽고, 본문을 HTML 문서로 그린다.',
  },
  {
    id: 'json', label: 'JSON 데이터',
    nodes: ['b-name', 'b-type', 'b-slash', 'b-sub', 'r-json'],
    paths: ['json'],
    caption: '/api/notes의 응답에 실린 Content-Type: application/json은 종류가 application, 세부 종류가 json이고 매개변수는 없다. 브라우저는 이 줄을 보고 본문이 HTML 문서가 아니라 JSON 데이터라는 것을 알고, JSON 데이터로 받는다.',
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
const note = (id: string) => svg().querySelector(`[data-note="${id}"]`)!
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 272] : [0, 0, 280, 352]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<ContentTypeMimeDiagram />)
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
    const { container } = render(<ContentTypeMimeDiagram />)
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

  it.each(expectedScenarios)('$label: 지정한 노드·화살표만 선명하고 곁말은 자기 칸을 따르며 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<ContentTypeMimeDiagram />)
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
    render(<ContentTypeMimeDiagram />)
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
    // 헤더 줄의 칸은 자기 응답 박스 안에 있고, 브라우저가 하는 일은 어느 응답 박스에도 들지 않는다.
    for (const [group, ids] of Object.entries(members)) {
      for (const id of ids) expect(contains(groupBox(group), nodeBox(id)), `${group} ⊃ ${id}`).toBe(true)
    }
    for (const result of ['r-html', 'r-json']) {
      for (const group of groupIds) expect(overlaps(groupBox(group), nodeBox(result)), `${group} ↔ ${result}`).toBe(false)
    }
    const groupTexts = groupIds.map((id) => {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      return box
    })
    const noteTexts = noteIds.map((id) => {
      const element = note(id)
      expect(element).toHaveAttribute('font-size', '9')
      expect(element).toHaveClass('fill-muted')
      const box = textBox(element, id)
      // 곁말은 자기 칸 바로 위에 가운데를 맞춰 놓인다.
      const owner = nodeBox(noteOwner[id])
      expect(Number(element.getAttribute('x')), id).toBe(owner.x + owner.width / 2)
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

  it('화살표는 세부 종류 칸의 변에서 결과 상자의 변까지 가고, 어떤 선분도 노드 안이나 그룹 라벨을 지나지 않는다', () => {
    render(<ContentTypeMimeDiagram />)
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

  // 요점: 값 칸은 빈틈없이 이어지고, 칸을 이으면 본문의 예시 값과 같다. 종류·세부 종류·매개변수 곁말이 그 칸 위에 있다.
  // 두 시나리오의 선명한 결과 상자는 서로 다르고 다른 자리에 있으며, 그 시나리오의 응답만 선명하다.
  it('값 칸이 빈틈없이 이어져 본문의 값이 되고, 두 시나리오가 서로 다른 자리의 결과 상자를 밝힌다', async () => {
    render(<ContentTypeMimeDiagram />)
    for (const row of valueRows) {
      for (let i = 1; i < row.length; i += 1) {
        expect(nodeBox(row[i]).x, row[i]).toBe(nodeBox(row[i - 1]).x + nodeBox(row[i - 1]).width)
        expect(nodeBox(row[i]).y, row[i]).toBe(nodeBox(row[i - 1]).y)
      }
    }
    expect(`${label('a-type')}${label('a-slash')}${label('a-sub')}${label('a-semi')} ${label('a-param')}`).toBe('text/html; charset=utf-8')
    expect(`${label('b-type')}${label('b-slash')}${label('b-sub')}`).toBe('application/json')
    // 이름 칸은 값 칸보다 앞(위나 왼쪽)에 있고, 이름 칸과 값 칸을 이으면 본문의 헤더 줄이다.
    for (const [name, first] of [['a-name', 'a-type'], ['b-name', 'b-type']]) {
      const before = nodeBox(name).y + nodeBox(name).height <= nodeBox(first).y || nodeBox(name).x + nodeBox(name).width === nodeBox(first).x
      expect(before, name).toBe(true)
      expect(label(name)).toBe('Content-Type:')
    }
    expect(noteOwner['a-type-note']).toBe('a-type')
    expect(noteLabels['a-sub-note']).toBe('세부 종류')
    expect(noteLabels['a-param-note']).toBe('매개변수')

    const brightResults: string[] = []
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      const results = ['r-html', 'r-json'].filter(isBright)
      expect(results, scenario.id).toHaveLength(1)
      brightResults.push(results[0])
      const ownGroup = scenario.id === 'html' ? 'html-response' : 'json-response'
      const otherGroup = scenario.id === 'html' ? 'json-response' : 'html-response'
      for (const id of members[ownGroup]) expect(isBright(id), id).toBe(true)
      for (const id of members[otherGroup]) expect(isBright(id), id).toBe(false)
    }
    expect(brightResults).toEqual(['r-html', 'r-json'])
    expect(overlaps(nodeBox('r-html'), nodeBox('r-json'))).toBe(false)

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      '첫째, 브라우저가 `/docs/guide`를 요청하면 응답에 `Content-Type: text/html; charset=utf-8`이 실린다',
      '빗금 앞의 `text`가 종류, 빗금 뒤의 `html`이 세부 종류이고, 쌍반점 뒤의 `charset=utf-8`이 매개변수다',
      '본문을 HTML 문서로 그린다',
      '둘째, 브라우저가 `/api/notes`를 요청하면 응답에 `Content-Type: application/json`이 실린다',
      '종류가 `application`, 세부 종류가 `json`이고 매개변수는 없다',
      'JSON 데이터로 받는다',
      '두 경로 모두 끝에 확장자가 없지만',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('ContentTypeMimeDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹·곁말 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<ContentTypeMimeDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 352')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      const tallNotes = shownNotes()
      await select('JSON 데이터')
      const tallShown = shownPaths()
      const tallBright = nodeIds.filter(isBright)
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 272')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(shownNotes()).toEqual(tallNotes)
      expect(screen.getByRole('button', { name: 'JSON 데이터' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))

      await select('HTML 문서')
      change(false)
      expect(screen.getByRole('button', { name: 'HTML 문서' })).toHaveAttribute('aria-pressed', 'true')
      expect(nodeIds.filter(isBright)).toEqual(expectedScenarios[0].nodes)
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><ContentTypeMimeDiagram /><ContentTypeMimeDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: 'HTML 문서' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<ContentTypeMimeDiagram />)
    const text = visualsByTopicId[topicId].diagrams['content-type-mime']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(contentTypeMimeScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = contentTypeMimeScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 Content-Type 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
