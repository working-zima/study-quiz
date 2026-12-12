import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { FreshStaleDiagram, freshStaleScenarios } from './FreshStaleDiagram'

const topicId = 'http-cache'
const anchorConceptId = `${topicId}.freshness`
// 왼쪽 브라우저 기둥 맨 위에 저장한 /css/site.css가 있고, 그 아래에 받은 지 300초 뒤와 900초 뒤의 차례를 위에서 아래로 쌓는다.
const labels: Record<string, string> = {
  saved: '/css/site.css 저장',
  'fresh-need': '300초 뒤 다시 필요',
  'fresh-state': '신선한 응답',
  'fresh-use': '저장한 것을 바로 씀',
  'stale-need': '900초 뒤 다시 필요',
  'stale-state': '오래된 응답',
  'stale-request': 'GET /css/site.css',
  'stale-response': '304 Not Modified',
  'stale-use': '확인을 받고 다시 씀',
}
const groupLabels: Record<string, string> = {
  browser: '브라우저',
  server: '서버 www.example.com',
}
const noteLabels: Record<string, string> = {
  'max-age': 'max-age=600',
  'no-server': '서버까지 가지 않음',
  check: '아직 그대로인지 확인',
}
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const nodeGroup: Record<string, string> = {
  saved: 'browser',
  'fresh-need': 'browser',
  'fresh-state': 'browser',
  'fresh-use': 'browser',
  'stale-need': 'browser',
  'stale-state': 'browser',
  'stale-request': 'browser',
  'stale-response': 'server',
  'stale-use': 'browser',
}
const noteGroup: Record<string, string> = {
  'max-age': 'browser',
  'no-server': 'server',
  check: 'server',
}

const tallPaths: Record<string, string> = {
  'fresh-check': 'M72 120 V136',
  'fresh-reuse': 'M72 168 V184',
  'stale-check': 'M72 272 V288',
  'stale-ask': 'M72 320 V336',
  'stale-request': 'M134 352 H156',
  'stale-response': 'M158 384 H148 V416 H134',
}
const widePaths: Record<string, string> = {
  'fresh-check': 'M140 104 H156',
  'fresh-reuse': 'M218 120 V136',
  'stale-check': 'M140 208 H156',
  'stale-ask': 'M218 224 V240',
  'stale-request': 'M280 256 H312',
  'stale-response': 'M314 288 H296 V320 H280',
}
// 브라우저 기둥 안의 화살표는 앞 노드에서 다음 노드로 이어지고, 확인 요청만 서버 기둥의 변까지 간다. 304는 「확인을 받고 다시 씀」으로 돌아온다.
const ends: Record<string, [string, string]> = {
  'fresh-check': ['fresh-need', 'fresh-state'],
  'fresh-reuse': ['fresh-state', 'fresh-use'],
  'stale-check': ['stale-need', 'stale-state'],
  'stale-ask': ['stale-state', 'stale-request'],
  'stale-request': ['stale-request', 'server'],
  'stale-response': ['stale-response', 'stale-use'],
}

const question = '저장한 응답을 언제까지 그대로 쓸 수 있을까?'
const figureName = '스타일 파일 /css/site.css의 응답을 Cache-Control: max-age=600과 함께 서버에서 곧바로 받아 저장한 브라우저가, 받은 지 300초 뒤에는 신선한 응답이라 서버에 묻지 않고 바로 쓰고, 900초 뒤에는 오래된 응답이라 서버에 확인을 받은 뒤에 다시 쓰는 것을 보이는 도식'
const svgName = '왼쪽 브라우저 기둥에 맨 위의 /css/site.css 저장과 곁말 max-age=600, 그 아래 300초 뒤 다시 필요·신선한 응답·저장한 것을 바로 씀과 900초 뒤 다시 필요·오래된 응답·GET /css/site.css·확인을 받고 다시 씀을, 오른쪽 서버 www.example.com 기둥에 304 Not Modified를 놓은 그림'
const idleCaption = '왼쪽은 브라우저, 오른쪽은 서버 www.example.com이다. 브라우저는 서버에서 곧바로 받은 /css/site.css의 응답을 캐시에 저장해 두었다. 이 응답에는 Cache-Control: max-age=600과 함께, 파일이 바뀌었는지 나중에 확인할 때 쓸 값인 검증자가 실려 왔다. 버튼을 고르면 받은 지 300초 뒤와 900초 뒤에 같은 파일이 다시 필요할 때 무엇이 달라지는지 볼 수 있다.'
const legend = '화살표는 일이 이어지는 차례와 요청·응답이 가는 방향이다. 300초와 900초는 브라우저가 서버에서 곧바로 응답을 받은 뒤 지난 시간이다.'
// max-age=600 곁말은 저장한 응답의 전제라 늘 보인다. 나머지 곁말은 자기 시나리오에서만 보인다.
const fixedNotes = ['max-age']
const expectedScenarios = [
  {
    id: 'fresh', label: '300초 뒤',
    nodes: ['saved', 'fresh-need', 'fresh-state', 'fresh-use'],
    paths: ['fresh-check', 'fresh-reuse'],
    notes: ['max-age', 'no-server'],
    caption: '받은 지 300초가 지났을 때는 나이 300초가 유효 기간 600초보다 짧아 신선한 응답이다. 브라우저는 서버에 묻지 않고 저장해 둔 /css/site.css를 바로 쓰고, 요청은 서버까지 가지 않는다.',
  },
  {
    id: 'stale', label: '900초 뒤',
    nodes: ['saved', 'stale-need', 'stale-state', 'stale-request', 'stale-response', 'stale-use'],
    paths: ['stale-check', 'stale-ask', 'stale-request', 'stale-response'],
    notes: ['max-age', 'check'],
    caption: '받은 지 900초가 지나면 나이가 유효 기간 600초를 넘어 오래된 응답이 된다. 브라우저는 저장한 것을 버리지 않고, 처음 응답과 함께 저장해 둔 검증자를 실어 GET /css/site.css를 조건부 요청으로 서버에 보내 아직 그대로인지 묻는다. 파일이 바뀌지 않았으면 서버는 본문 없이 304 Not Modified로 답하고, 브라우저는 확인을 받은 뒤 저장해 둔 것을 다시 쓴다.',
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

// 끝점은 노드의 변을 먼저 보고, 노드에 닿지 않으면 기둥(그룹 박스)의 변을 본다.
const endAt = (point: { x: number, y: number }) => nodeIds.find((id) => onEdge(point.x, point.y, nodeBox(id)))
  ?? groupIds.find((id) => onEdge(point.x, point.y, groupBox(id)))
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 352] : [0, 0, 280, 448]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<FreshStaleDiagram />)
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(svg()).toHaveAttribute('viewBox', viewBox.join(' '))
    expect(svg().parentElement).toHaveAttribute('class', wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0')
    const title = screen.getByText(question)
    expect(title.tagName).toBe('P')
    expect(title).toHaveClass('text-sm', 'text-title')
    expect(title.compareDocumentPosition(screen.getByRole('button', { name: '전체' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('처음에는 노드가 모두 선명하고 화살표 없이 max-age 곁말과 선택 안내만 나온다', () => {
    const { container } = render(<FreshStaleDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual(fixedNotes)
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<FreshStaleDiagram />)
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
    render(<FreshStaleDiagram />)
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
    // 두 기둥은 겹치지 않고 브라우저가 왼쪽, 서버가 오른쪽이다.
    expect(overlaps(groupBox('browser'), groupBox('server'))).toBe(false)
    expect(groupBox('browser').x + groupBox('browser').width).toBeLessThan(groupBox('server').x)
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

  it('화살표는 노드나 기둥의 변에서 시작하고 끝나며, 어떤 선분도 노드 안이나 그룹 라벨을 지나지 않는다', () => {
    render(<FreshStaleDiagram />)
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

  // 요점: 300초 뒤에는 신선한 응답이라 어떤 화살표도 서버 기둥에 닿지 않고, 900초 뒤에는 오래된 응답이라 브라우저에서 서버 기둥으로
  // 가는 확인 요청이 보인다. 두 장면 모두 저장한 /css/site.css가 선명하다 — 오래된 응답도 지우지 않고 확인을 받아 다시 쓴다.
  it('300초 뒤에는 서버 기둥에 닿는 화살표가 없고, 900초 뒤에는 브라우저에서 서버로 가는 확인 요청이 있다', async () => {
    render(<FreshStaleDiagram />)
    const server = groupBox('server')
    const reachesServer = (id: string) => segments(paths[id]).some((segment) => touches(segment, server))

    await select('300초 뒤')
    expect(isBright('saved')).toBe(true)
    expect(shownPaths().filter(reachesServer)).toEqual([])
    for (const id of shownPaths()) {
      const { start, end } = lineEnds(paths[id])
      expect(nodeGroup[endAt(start)!], id).toBe('browser')
      expect(nodeGroup[endAt(end)!], id).toBe('browser')
    }
    expect(isBright('stale-response')).toBe(false)
    expect(shownNotes()).toContain('no-server')
    expect(contains(server, textBox(svg().querySelector('[data-note="no-server"]')!, 'no-server'))).toBe(true)

    await select('900초 뒤')
    expect(isBright('saved')).toBe(true)
    const toServer = shownPaths().filter((id) => {
      const { start, end } = lineEnds(paths[id])
      return nodeGroup[endAt(start)!] === 'browser' && endAt(end) === 'server'
    })
    expect(toServer).toEqual(['stale-request'])
    expect(label('stale-request')).toBe('GET /css/site.css')
    expect(isBright('stale-response')).toBe(true)
    expect(isBright('fresh-use')).toBe(false)
    expect(shownNotes()).not.toContain('no-server')
    // 오래된 응답 → 확인 요청 → 304 → 확인을 받고 다시 씀이 위에서 아래로 이어진다.
    expect(nodeBox('stale-state').y).toBeLessThan(nodeBox('stale-request').y)
    expect(nodeBox('stale-request').y).toBeLessThan(nodeBox('stale-response').y)
    expect(nodeBox('stale-response').y).toBeLessThan(nodeBox('stale-use').y)

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      '`Cache-Control: max-age=600`',
      '파일이 바뀌었는지 나중에 확인할 때 쓸 값인 검증자',
      '나이 300초가 유효 기간 600초보다 짧으므로 이 응답은 신선한 응답이고, 브라우저는 서버에 묻지 않고 저장한 것을 바로 쓴다',
      '요청은 서버까지 가지 않는다',
      '나이가 600초를 넘었으므로 이번에는 오래된 응답이다',
      '처음 응답과 함께 저장해 둔 검증자를 실어 같은 `GET /css/site.css HTTP/1.1` 요청을 조건부 요청으로 서버에 보내 파일이 아직 그대로인지 묻는다',
      '`HTTP/1.1 304 Not Modified`인 응답을 본문 없이 돌려준다',
      '브라우저는 확인을 받은 뒤 저장해 둔 것을 다시 쓰고',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('FreshStaleDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<FreshStaleDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 448')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('900초 뒤')
      const tallShown = shownPaths()
      const tallNotes = shownNotes()
      const tallBright = nodeIds.filter(isBright)
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 352')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '900초 뒤' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(shownNotes()).toEqual(tallNotes)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))

      await select('300초 뒤')
      change(false)
      expect(screen.getByRole('button', { name: '300초 뒤' })).toHaveAttribute('aria-pressed', 'true')
      expect(nodeIds.filter(isBright)).toEqual(expectedScenarios[0].nodes)
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><FreshStaleDiagram /><FreshStaleDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '900초 뒤' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<FreshStaleDiagram />)
    const text = visualsByTopicId[topicId].diagrams['fresh-stale']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(freshStaleScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = freshStaleScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 신선한 응답과 오래된 응답 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
