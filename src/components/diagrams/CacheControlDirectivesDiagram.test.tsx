import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { CacheControlDirectivesDiagram, cacheControlDirectivesScenarios } from './CacheControlDirectivesDiagram'

const topicId = 'http-cache'
const anchorConceptId = `${topicId}.cache-control`
// 두 응답 상자에 Cache-Control 줄을 이름 칸과 지시어 칸으로 나눠 담고, 상자 아래에 그 지시어가 걸리는 캐시를 놓는다.
const labels: Record<string, string> = {
  'a-name': 'Cache-Control:',
  'a-value': 'max-age=600',
  'a-cache': '브라우저 캐시',
  'b-name': 'Cache-Control:',
  'b-value': 'private',
  'b-shared': '공유 캐시',
  'b-browser': '브라우저 캐시',
}
const groupLabels: Record<string, string> = {
  'max-age-response': '/css/site.css의 응답',
  'private-response': '/my/orders의 응답',
}
const noteLabels: Record<string, string> = {
  'max-age-note': '600초 동안 서버에 묻지 않고 다시 쓴다',
  'shared-note': '저장하지 않음',
  'browser-note': '저장함',
}
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
// 칸 줄의 칸은 그 응답 상자 안에 있고, 캐시 노드는 응답 상자 밖 아래에 있다.
const cellGroup: Record<string, string> = {
  'a-name': 'max-age-response',
  'a-value': 'max-age-response',
  'b-name': 'private-response',
  'b-value': 'private-response',
}
const cacheOf: Record<string, string> = {
  'a-cache': 'max-age-response',
  'b-shared': 'private-response',
  'b-browser': 'private-response',
}
// 곁말은 그 캐시 노드 바로 아래에 놓인다.
const noteOwner: Record<string, string> = {
  'max-age-note': 'a-cache',
  'shared-note': 'b-shared',
  'browser-note': 'b-browser',
}

const tallPaths: Record<string, string> = {
  'max-age': 'M172 60 V96',
  'private-shared': 'M144 220 V240 H68 V256',
  'private-browser': 'M176 220 V240 H212 V256',
}
const widePaths: Record<string, string> = {
  'max-age': 'M164 60 V96',
  'private-shared': 'M352 60 V80 H280 V96',
  'private-browser': 'M384 60 V96',
}
// 화살표는 지시어 칸의 아래 변에서 시작해 그 지시어가 걸리는 캐시의 위 변에서 끝난다.
const ends: Record<string, [string, string]> = {
  'max-age': ['a-value', 'a-cache'],
  'private-shared': ['b-value', 'b-shared'],
  'private-browser': ['b-value', 'b-browser'],
}

const question = 'Cache-Control 줄은 캐시에 무엇을 알릴까?'
const figureName = '서버가 응답에 실은 Cache-Control 줄의 지시어가 캐시에 무엇을 알리는지 보이는 도식. /css/site.css의 응답에 실린 max-age=600은 브라우저 캐시가 600초 동안 서버에 묻지 않고 다시 쓰게 하고, /my/orders의 응답에 실린 private은 공유 캐시는 저장하지 않고 브라우저 캐시만 저장하게 한다'
const svgName = '/css/site.css의 응답 상자에 헤더 줄 Cache-Control: max-age=600을 이름 칸과 지시어 칸으로 나눠 담고 그 아래에 브라우저 캐시를, /my/orders의 응답 상자에 헤더 줄 Cache-Control: private을 같은 꼴로 나눠 담고 그 아래에 공유 캐시와 브라우저 캐시를 놓은 그림'
const idleCaption = '「/css/site.css의 응답」 상자와 「/my/orders의 응답」 상자에는 서버가 실어 보낸 Cache-Control 줄이 하나씩 있다. 줄마다 쌍점 앞의 칸이 헤더 이름이고, 뒤의 칸이 지시어다. 버튼을 고르면 그 지시어가 어느 캐시에 무엇을 알리는지 볼 수 있다.'
const legend = '칸 줄은 헤더 줄 하나를 헤더 이름과 지시어로 나눈 것이다. 화살표는 지시어가 어느 캐시에 걸리는지를 가리킨다.'
const expectedScenarios = [
  {
    id: 'max-age', label: 'max-age',
    nodes: ['a-name', 'a-value', 'a-cache'],
    paths: ['max-age'],
    notes: ['max-age-note'],
    caption: '/css/site.css의 응답에 실린 Cache-Control: max-age=600에서 쌍점 뒤의 max-age=600이 지시어이고, 600은 초를 뜻한다. 서버에서 곧바로 이 응답을 받은 브라우저는 응답을 브라우저 캐시에 저장해 두고, 같은 파일이 다시 필요하면 600초 동안 서버에 묻지 않고 다시 쓴다.',
  },
  {
    id: 'private', label: 'private',
    nodes: ['b-name', 'b-value', 'b-shared', 'b-browser'],
    paths: ['private-shared', 'private-browser'],
    notes: ['shared-note', 'browser-note'],
    caption: '/my/orders의 응답에 실린 지시어는 값 없이 이름만 쓴 private 하나다. 이 응답이 회사의 프록시를 거쳐 오면 프록시는 공유 캐시에 저장하지 않고 넘겨주기만 하고, 사용자 한 사람의 브라우저는 이 응답을 자기 브라우저 캐시에 저장해 둔다.',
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 160] : [0, 0, 280, 316]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<CacheControlDirectivesDiagram />)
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
    const { container } = render(<CacheControlDirectivesDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<CacheControlDirectivesDiagram />)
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
    render(<CacheControlDirectivesDiagram />)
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
    // 칸은 자기 응답 상자 안에, 캐시는 자기 응답 상자보다 아래의 상자 밖에 있다. 두 응답 상자는 겹치지 않는다.
    for (const [id, group] of Object.entries(cellGroup)) expect(contains(groupBox(group), nodeBox(id)), id).toBe(true)
    for (const [id, group] of Object.entries(cacheOf)) {
      for (const other of groupIds) expect(overlaps(groupBox(other), nodeBox(id)), `${id} ↔ ${other}`).toBe(false)
      expect(nodeBox(id).y, id).toBeGreaterThan(groupBox(group).y + groupBox(group).height)
    }
    expect(overlaps(groupBox(groupIds[0]), groupBox(groupIds[1]))).toBe(false)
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
        noteTexts.push(textBox(element, id))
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

  it('화살표는 지시어 칸의 변에서 시작해 캐시 노드의 변에서 끝나며, 어떤 선분도 노드 안이나 그룹 라벨을 지나지 않는다', () => {
    render(<CacheControlDirectivesDiagram />)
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

  // 요점: 칸 줄은 헤더 이름 칸과 지시어 칸을 빈틈없이 이어 본문의 헤더 줄을 그대로 보인다.
  // max-age 장면에서 선명한 지시어 칸은 max-age=600이고 private 응답 쪽은 모두 흐리다.
  // private 장면에서 공유 캐시 아래의 「저장하지 않음」과 브라우저 캐시 아래의 「저장함」이 함께 보인다.
  it('칸 줄이 본문의 헤더 줄과 같고, max-age 장면은 private 쪽을 흐리며, private 장면은 두 캐시의 곁말을 함께 보인다', async () => {
    render(<CacheControlDirectivesDiagram />)
    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const [name, value] of [['a-name', 'a-value'], ['b-name', 'b-value']]) {
      expect(nodeBox(name).x + nodeBox(name).width).toBe(nodeBox(value).x)
      expect(nodeBox(name).y).toBe(nodeBox(value).y)
      expect(body).toContain(`\`${label(name)} ${label(value)}\``)
    }

    await select('max-age')
    const brightValues = ['a-value', 'b-value'].filter(isBright)
    expect(brightValues.map(label)).toEqual(['max-age=600'])
    for (const id of ['b-name', 'b-value', 'b-shared', 'b-browser']) expect(isBright(id), id).toBe(false)

    await select('private')
    expect(shownNotes()).toEqual(['shared-note', 'browser-note'])
    for (const [note, owner] of Object.entries(noteOwner).filter(([note]) => shownNotes().includes(note))) {
      const box = textBox(svg().querySelector(`[data-note="${note}"]`)!, note)
      const center = box.x + box.width / 2
      expect(center, note).toBeGreaterThan(nodeBox(owner).x)
      expect(center, note).toBeLessThan(nodeBox(owner).x + nodeBox(owner).width)
      expect(box.y, note).toBeGreaterThan(nodeBox(owner).y + nodeBox(owner).height)
    }
    expect(svg().querySelector('[data-note="shared-note"]')!.textContent).toBe('저장하지 않음')
    expect(svg().querySelector('[data-note="browser-note"]')!.textContent).toBe('저장함')
    expect(isBright('a-value')).toBe(false)

    for (const phrase of [
      '헤더 줄 `Cache-Control: max-age=600`을 실어 파일을 보낸다',
      '같은 파일이 다시 필요하면 600초 동안 서버에 묻지 않고 다시 쓴다',
      '서버는 응답에 헤더 줄 `Cache-Control: private`을 싣는다',
      '프록시는 이 응답을 공유 캐시에 저장하지 않고 넘겨주기만 하고',
      '사용자 A의 브라우저는 이 응답을 자기 브라우저 캐시에 저장해 둔다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('CacheControlDirectivesDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<CacheControlDirectivesDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 316')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('private')
      const tallShown = shownPaths()
      const tallNotes = shownNotes()
      const tallBright = nodeIds.filter(isBright)
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 160')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: 'private' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(shownNotes()).toEqual(tallNotes)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))

      await select('max-age')
      change(false)
      expect(screen.getByRole('button', { name: 'max-age' })).toHaveAttribute('aria-pressed', 'true')
      expect(nodeIds.filter(isBright)).toEqual(expectedScenarios[0].nodes)
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><CacheControlDirectivesDiagram /><CacheControlDirectivesDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: 'private' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<CacheControlDirectivesDiagram />)
    const text = visualsByTopicId[topicId].diagrams['cache-control-directives']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(cacheControlDirectivesScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = cacheControlDirectivesScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 Cache-Control 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
