import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { SetCookieHeaderDiagram, setCookieHeaderScenarios } from './SetCookieHeaderDiagram'

const topicId = 'http-cookie'
const anchorConceptId = `${topicId}.set-cookie-header`
// 메시지마다 상자 하나를 위에서 아래로 쌓는다. 헤더 줄은 헤더 이름, 쿠키의 이름=값, 쌍반점, 속성을 칸으로 나눈다.
const labels: Record<string, string> = {
  'first-line': 'GET /',
  'set-status': '200 OK',
  'set-name': 'Set-Cookie:',
  'set-pair': 'theme=dark',
  'set-semi': ';',
  'set-attr': 'Path=/',
  'saved': '브라우저가 쿠키를 저장',
  'next-line': 'GET /docs/guide',
  'cookie-name': 'Cookie:',
  'cookie-pair': 'theme=dark',
  'two-status': '200 OK',
  'two-set1-name': 'Set-Cookie:',
  'two-set1-pair': 'theme=dark',
  'two-set1-semi': ';',
  'two-set1-attr': 'Path=/',
  'two-set2-name': 'Set-Cookie:',
  'two-set2-pair': 'lang=ko',
  'two-set2-semi': ';',
  'two-set2-attr': 'Path=/',
  'two-line': 'GET /docs/guide',
  'two-cookie-name': 'Cookie:',
  'two-cookie-pair1': 'theme=dark',
  'two-cookie-semi': ';',
  'two-cookie-pair2': 'lang=ko',
}
const groupLabels: Record<string, string> = {
  'first-request': '브라우저가 보낸 처음 요청',
  'set-response': '서버가 보낸 응답',
  'next-request': '브라우저가 보낸 다음 요청',
  'two-response': '서버가 쿠키를 둘 맡기는 응답',
  'two-request': '그 뒤에 브라우저가 보낸 요청',
}
const noteLabels: Record<string, string> = {
  'pair-note': '이름=값',
  'attr-note': '속성',
  'no-attr': '속성 없음',
  'two-each': '줄마다 쿠키 하나',
  'two-one-line': '한 줄에 이어 적음',
}
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
// 「브라우저가 쿠키를 저장」은 메시지가 아니라 두 메시지 사이의 일이라 어느 상자에도 들지 않는다.
const nodeGroup: Record<string, string | null> = {
  'first-line': 'first-request',
  'set-status': 'set-response',
  'set-name': 'set-response',
  'set-pair': 'set-response',
  'set-semi': 'set-response',
  'set-attr': 'set-response',
  'saved': null,
  'next-line': 'next-request',
  'cookie-name': 'next-request',
  'cookie-pair': 'next-request',
  'two-status': 'two-response',
  'two-set1-name': 'two-response',
  'two-set1-pair': 'two-response',
  'two-set1-semi': 'two-response',
  'two-set1-attr': 'two-response',
  'two-set2-name': 'two-response',
  'two-set2-pair': 'two-response',
  'two-set2-semi': 'two-response',
  'two-set2-attr': 'two-response',
  'two-line': 'two-request',
  'two-cookie-name': 'two-request',
  'two-cookie-pair1': 'two-request',
  'two-cookie-semi': 'two-request',
  'two-cookie-pair2': 'two-request',
}
const noteGroup: Record<string, string> = {
  'pair-note': 'set-response',
  'attr-note': 'set-response',
  'no-attr': 'next-request',
  'two-each': 'two-response',
  'two-one-line': 'two-request',
}
// 헤더 줄 하나를 이루는 칸들. 왼쪽부터 차례로 빈틈없이 잇는다.
const headerLines: [string, string[]][] = [
  ['Set-Cookie: theme=dark; Path=/', ['set-name', 'set-pair', 'set-semi', 'set-attr']],
  ['Cookie: theme=dark', ['cookie-name', 'cookie-pair']],
  ['Set-Cookie: theme=dark; Path=/', ['two-set1-name', 'two-set1-pair', 'two-set1-semi', 'two-set1-attr']],
  ['Set-Cookie: lang=ko; Path=/', ['two-set2-name', 'two-set2-pair', 'two-set2-semi', 'two-set2-attr']],
  ['Cookie: theme=dark; lang=ko', ['two-cookie-name', 'two-cookie-pair1', 'two-cookie-semi', 'two-cookie-pair2']],
]
const cellsOf = (line: string) => headerLines.filter(([text]) => text === line).flatMap(([, cells]) => cells)

const tallPaths: Record<string, string> = {
  'first-answer': 'M140 68 V88',
  'store': 'M140 180 V200',
  'ask': 'M140 232 V252',
  'two-next': 'M140 492 V512',
}
const widePaths: Record<string, string> = {
  'first-answer': 'M152 60 H176',
  'store': 'M300 100 V120',
  'ask': 'M300 152 V172',
  'two-next': 'M140 412 V436',
}
const ends: Record<string, [string, string]> = {
  'first-answer': ['first-request', 'set-response'],
  'store': ['set-response', 'saved'],
  'ask': ['saved', 'next-request'],
  'two-next': ['two-response', 'two-request'],
}

const question = '쿠키는 어느 헤더 줄에 실려 맡겨지고 돌아올까?'
const figureName = '서버 www.example.com이 응답의 Set-Cookie 줄로 쿠키 theme=dark를 속성 Path=/와 함께 맡기고, 브라우저가 그것을 저장했다가 다음 요청의 Cookie 줄에 이름과 값만 실어 돌려주며, 쿠키가 둘이면 Set-Cookie는 두 줄로 오고 Cookie는 한 줄에 둘을 이어 돌려주는 것을 보이는 도식'
const svgName = '위에서 아래로 브라우저가 보낸 처음 요청 GET /, 서버가 보낸 응답 200 OK와 Set-Cookie: theme=dark; Path=/ 줄, 브라우저가 쿠키를 저장한 일, 브라우저가 보낸 다음 요청 GET /docs/guide와 Cookie: theme=dark 줄을 놓고, 그 아래에 Set-Cookie 줄 둘을 실은 응답과 Cookie: theme=dark; lang=ko 줄을 실은 요청을 놓은 그림'
const idleCaption = '위에서 아래로 차례대로 읽는다. 서버 www.example.com이 응답의 헤더 줄로 쿠키 theme=dark를 맡기면, 브라우저는 그것을 저장해 두었다가 다음 요청의 헤더 줄에 실어 돌려준다. 맨 아래 두 상자는 쿠키를 둘 맡길 때다. 버튼을 고르면 단계마다 어느 줄에 무엇이 적히는지 볼 수 있다.'
const legend = '화살표는 일이 이어지는 차례다. 헤더 줄은 헤더 이름, 쿠키의 이름=값, 쌍반점, 속성을 칸으로 나눴다.'
const expectedScenarios = [
  {
    id: 'set', label: '맡기기',
    nodes: ['first-line', 'set-status', 'set-name', 'set-pair', 'set-semi', 'set-attr', 'saved'],
    paths: ['first-answer', 'store'],
    notes: ['pair-note', 'attr-note'],
    caption: '서버는 처음 요청 GET /에 200 OK로 답하면서 헤더 줄 Set-Cookie: theme=dark; Path=/를 싣는다. 쌍점 뒤의 theme=dark가 쿠키의 이름과 값이고, 쌍반점 뒤의 Path=/가 속성이다. 브라우저는 쿠키를 속성과 함께 저장한다.',
  },
  {
    id: 'return', label: '돌려주기',
    nodes: ['saved', 'next-line', 'cookie-name', 'cookie-pair'],
    paths: ['ask'],
    notes: ['no-attr'],
    caption: '브라우저는 같은 서버에 GET /docs/guide를 요청할 때 헤더 줄 Cookie: theme=dark를 싣는다. 이 줄에는 쿠키의 이름과 값만 있고, 맡을 때 함께 받은 속성 Path=/는 싣지 않는다.',
  },
  {
    id: 'two', label: '쿠키 둘',
    nodes: [
      'two-status', 'two-set1-name', 'two-set1-pair', 'two-set1-semi', 'two-set1-attr',
      'two-set2-name', 'two-set2-pair', 'two-set2-semi', 'two-set2-attr',
      'two-line', 'two-cookie-name', 'two-cookie-pair1', 'two-cookie-semi', 'two-cookie-pair2',
    ],
    paths: ['two-next'],
    notes: ['two-each', 'two-one-line'],
    caption: '쿠키를 둘 맡기는 응답에는 Set-Cookie 줄이 둘이고, 줄마다 쿠키 하나와 그 속성이 적힌다. 그 뒤의 요청에서 브라우저는 Cookie 줄 하나에 theme=dark와 lang=ko를 쌍반점과 공백으로 이어 싣는다.',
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

// 끝점은 노드의 변을 먼저 보고, 노드에 닿지 않으면 메시지 상자의 변을 본다.
const endAt = (point: { x: number, y: number }) => nodeIds.find((id) => onEdge(point.x, point.y, nodeBox(id)))
  ?? groupIds.find((id) => onEdge(point.x, point.y, groupBox(id)))
const groupLabelBox = (id: string) => textBox(svg().querySelector(`[data-group-label="${id}"]`)!, `${id}-label`)
// 노드가 든 메시지 상자의 이름.
const messageOf = (id: string) => groupIds.find((group) => contains(groupBox(group), nodeBox(id)))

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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 536] : [0, 0, 280, 612]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<SetCookieHeaderDiagram />)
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
    const { container } = render(<SetCookieHeaderDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<SetCookieHeaderDiagram />)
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
    render(<SetCookieHeaderDiagram />)
    const boxes = Array.from(svg().querySelectorAll('rect'), (rect) => readBox(rect))
    expect(boxes).toHaveLength(nodeIds.length + groupIds.length)
    expect(boxesOutsideViewBox(boxes, viewBox)).toEqual([])
    for (const id of nodeIds) {
      expect(label(id)).toBe(labels[id])
      expect(svg().querySelector(`[data-node="${id}"] text`)).toHaveAttribute('font-size', '10')
      expect(nodeBox(id).height).toBe(32)
      expect(svg().querySelector(`[data-node="${id}"] rect`)).toHaveClass('stroke-disabled')
      expect(estimateTextWidth(label(id), 10) * 1.15 + 12, id).toBeLessThanOrEqual(nodeBox(id).width)
      expect(messageOf(id) ?? null, id).toBe(nodeGroup[id])
      for (const other of nodeIds.filter((item) => item !== id)) expect(overlaps(nodeBox(id), nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
    }
    // 메시지 상자는 서로 겹치지 않고 위에서 아래로(가로형의 첫 줄은 왼쪽에서 오른쪽으로) 차례대로 놓인다.
    for (let i = 0; i < groupIds.length; i += 1) {
      for (const other of groupIds.slice(i + 1)) expect(overlaps(groupBox(groupIds[i]), groupBox(other)), `${groupIds[i]} ↔ ${other}`).toBe(false)
    }
    expect(groupBox('set-response').y + groupBox('set-response').height).toBeLessThanOrEqual(nodeBox('saved').y)
    expect(nodeBox('saved').y + 32).toBeLessThanOrEqual(groupBox('next-request').y)
    expect(groupBox('next-request').y + groupBox('next-request').height).toBeLessThan(groupBox('two-response').y)
    expect(groupBox('two-response').y + groupBox('two-response').height).toBeLessThanOrEqual(groupBox('two-request').y)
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
        const box = textBox(element, id)
        expect(contains(groupBox(noteGroup[id]), box), id).toBe(true)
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

  it('화살표는 노드나 메시지 상자의 변에서 시작하고 끝나며, 어떤 선분도 노드 안이나 그룹 라벨을 지나지 않는다', () => {
    render(<SetCookieHeaderDiagram />)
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

  it('헤더 줄의 칸은 같은 높이에서 빈틈없이 이어지고, 이어 읽으면 본문의 헤더 줄이 된다', () => {
    render(<SetCookieHeaderDiagram />)
    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const [line, cells] of headerLines) {
      for (let i = 1; i < cells.length; i += 1) {
        expect(nodeBox(cells[i]).y, cells[i]).toBe(nodeBox(cells[0]).y)
        expect(nodeBox(cells[i]).x, cells[i]).toBe(nodeBox(cells[i - 1]).x + nodeBox(cells[i - 1]).width)
      }
      // 헤더 이름 뒤와 쌍반점 뒤에는 공백 하나가 온다.
      const joined = cells.map(label).reduce((text, cell) => (text.endsWith(':') || text.endsWith(';') ? `${text} ${cell}` : `${text}${cell}`))
      expect(joined).toBe(line)
      expect(body, line).toContain(`\`${line}\``)
    }
  })

  // 요점: Set-Cookie 줄은 서버가 보낸 응답 상자에, Cookie 줄은 브라우저가 보낸 요청 상자에 들어 있다.
  // Cookie 줄에는 속성(Path)이 없고, 쿠키가 둘이면 Set-Cookie 줄은 둘, Cookie 줄은 하나다.
  it('Set-Cookie는 서버의 응답에, Cookie는 브라우저의 요청에 실리고, Cookie 줄에는 속성이 없다', async () => {
    render(<SetCookieHeaderDiagram />)
    const cookieCells = [...cellsOf('Cookie: theme=dark'), ...cellsOf('Cookie: theme=dark; lang=ko')]
    for (const id of cookieCells) expect(label(id), id).not.toMatch(/Path|Domain|Expires|Max-Age|Secure|HttpOnly/u)
    // 「속성」 곁말이 가리키는 칸에는 Path=/가, 「이름=값」 곁말이 가리키는 칸에는 theme=dark가 있다.
    await select('맡기기')
    const brightSetCookie = nodeIds.filter((id) => isBright(id) && label(id) === 'Set-Cookie:')
    expect(brightSetCookie).toEqual(['set-name'])
    expect(groupLabels[messageOf('set-name')!]).toMatch(/^서버가 /u)
    expect(groupLabels[messageOf('set-name')!]).toContain('응답')
    const noteCenter = (id: string) => Number(svg().querySelector(`[data-note="${id}"]`)!.getAttribute('x'))
    const center = (id: string) => nodeBox(id).x + nodeBox(id).width / 2
    expect(noteCenter('pair-note')).toBe(center('set-pair'))
    expect(noteCenter('attr-note')).toBe(center('set-attr'))
    expect(label('set-attr')).toBe('Path=/')

    await select('돌려주기')
    const brightCookie = nodeIds.filter((id) => isBright(id) && label(id) === 'Cookie:')
    expect(brightCookie).toEqual(['cookie-name'])
    expect(groupLabels[messageOf('cookie-name')!]).toMatch(/^브라우저가 /u)
    expect(groupLabels[messageOf('cookie-name')!]).toContain('요청')
    expect(label('cookie-pair')).toBe(label('set-pair'))
    expect(isBright('set-attr')).toBe(false)

    await select('쿠키 둘')
    expect(nodeIds.filter((id) => isBright(id) && label(id) === 'Set-Cookie:')).toHaveLength(2)
    expect(nodeIds.filter((id) => isBright(id) && label(id) === 'Cookie:')).toHaveLength(1)
    for (const id of nodeIds.filter((item) => isBright(item) && label(item) === 'Set-Cookie:')) expect(groupLabels[messageOf(id)!]).toMatch(/^서버가 /u)
    expect(groupLabels[messageOf('two-cookie-name')!]).toContain('브라우저가 보낸 요청')
    // 두 Set-Cookie 줄은 다른 줄(다른 높이)이고, Cookie 줄은 한 줄에 쿠키 둘을 싣는다.
    expect(nodeBox('two-set1-name').y).not.toBe(nodeBox('two-set2-name').y)
    expect(nodeBox('two-cookie-pair2').y).toBe(nodeBox('two-cookie-name').y)

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      '요청의 첫 줄은 `GET / HTTP/1.1`이고',
      '서버는 첫 줄이 `HTTP/1.1 200 OK`(요청을 잘 처리했다는 상태 코드 200)인 응답에 헤더 줄 `Set-Cookie: theme=dark; Path=/`를 싣는다',
      '셋째, 브라우저는 쿠키를 속성과 함께 쿠키 저장소에 저장한다',
      '요청에 헤더 줄 `Cookie: theme=dark`를 싣는다',
      '`Set-Cookie: theme=dark; Path=/`와 `Set-Cookie: lang=ko; Path=/` 두 줄을 싣는다',
      '`Cookie: theme=dark; lang=ko` 한 줄을 싣는다',
      '줄 하나에 쿠키 하나를 적는데',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('SetCookieHeaderDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<SetCookieHeaderDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 612')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('쿠키 둘')
      const tallShown = shownPaths()
      const tallNotes = shownNotes()
      const tallBright = nodeIds.filter(isBright)
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 536')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '쿠키 둘' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(shownNotes()).toEqual(tallNotes)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))

      await select('맡기기')
      change(false)
      expect(screen.getByRole('button', { name: '맡기기' })).toHaveAttribute('aria-pressed', 'true')
      expect(nodeIds.filter(isBright)).toEqual(expectedScenarios[0].nodes)
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><SetCookieHeaderDiagram /><SetCookieHeaderDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '맡기기' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<SetCookieHeaderDiagram />)
    const text = visualsByTopicId[topicId].diagrams['set-cookie-header']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(setCookieHeaderScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = setCookieHeaderScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 Set-Cookie와 Cookie 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
