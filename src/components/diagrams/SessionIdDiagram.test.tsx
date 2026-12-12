import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { SessionIdDiagram, sessionIdScenarios } from './SessionIdDiagram'

const topicId = 'http-cookie'
const anchorConceptId = `${topicId}.session`
// 메시지마다 상자 하나를 쌓는다 — 로그인 요청, 서버가 세션을 만듦, 응답, 브라우저가 쿠키를 저장, 다음 요청, 세션 ID로 찾음,
// 서버의 세션 저장소, 사용자 A로 알아봄. 헤더 줄은 헤더 이름·쿠키의 이름=값·쌍반점·속성을 칸으로 나눈다.
const labels: Record<string, string> = {
  'login-line': 'POST /login',
  create: '서버가 세션을 만듦',
  'set-name': 'Set-Cookie:',
  'set-pair': 'sid=a1b2c3',
  'set-semi': ';',
  'set-attr': 'HttpOnly',
  saved: '브라우저가 쿠키를 저장',
  'next-line': 'GET /my/orders',
  'cookie-name': 'Cookie:',
  'cookie-pair': 'sid=a1b2c3',
  find: '세션 ID로 찾음',
  'store-id': 'a1b2c3',
  'store-state': '사용자 A — 로그인함',
  recognize: '사용자 A로 알아봄',
}
const groupLabels: Record<string, string> = {
  'login-request': '브라우저가 보낸 로그인 요청',
  'login-response': '서버가 보낸 응답',
  'next-request': '브라우저가 보낸 다음 요청',
  store: '서버의 세션 저장소',
}
const noteLabels: Record<string, string> = {
  'id-only': '쿠키에는 세션 ID만',
  'state-server': '상태는 서버에만',
}
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
// 상자 밖에 홀로 선 노드는 null이다.
const nodeGroup: Record<string, string | null> = {
  'login-line': 'login-request',
  create: null,
  'set-name': 'login-response',
  'set-pair': 'login-response',
  'set-semi': 'login-response',
  'set-attr': 'login-response',
  saved: null,
  'next-line': 'next-request',
  'cookie-name': 'next-request',
  'cookie-pair': 'next-request',
  find: null,
  'store-id': 'store',
  'store-state': 'store',
  recognize: null,
}
// 브라우저가 보냈거나 가진 것 — 이 노드들에는 사용자의 상태가 없어야 한다.
const browserNodes = ['login-line', 'saved', 'next-line', 'cookie-name', 'cookie-pair']

const tallPaths: Record<string, string> = {
  'login-send': 'M72 68 V88',
  'create-store': 'M132 104 H268 V476 H204',
  answer: 'M72 120 V140',
  save: 'M72 200 V220',
  'next-send': 'M62 364 V384',
  lookup: 'M108 416 V460',
  found: 'M108 492 V520',
}
const widePaths: Record<string, string> = {
  'login-send': 'M160 44 H184',
  'create-store': 'M304 44 H392 V332 H376',
  answer: 'M244 60 V88',
  save: 'M72 148 V168',
  'next-send': 'M160 256 H184',
  lookup: 'M280 272 V316',
  found: 'M280 348 V376',
}
// 시작과 끝. 노드의 변을 먼저 보고, 노드에 닿지 않으면 메시지 상자(그룹 박스)의 변을 본다.
const ends: Record<string, [string, string]> = {
  'login-send': ['login-request', 'create'],
  'create-store': ['create', 'store-state'],
  answer: ['create', 'login-response'],
  save: ['login-response', 'saved'],
  'next-send': ['next-request', 'find'],
  lookup: ['find', 'store-state'],
  found: ['store-state', 'recognize'],
}

const question = '서버는 로그인한 사용자를 어떻게 알아볼까?'
const figureName = '사용자 A가 POST /login으로 로그인하면 서버가 세션을 만들어 서버의 세션 저장소에 세션 ID a1b2c3과 상태 사용자 A — 로그인함을 저장하고, Set-Cookie: sid=a1b2c3; HttpOnly로 세션 ID만 쿠키로 맡기며, 다음 요청 GET /my/orders에 실려 온 Cookie: sid=a1b2c3으로 세션을 찾아 사용자 A로 알아보는 것을 보이는 도식'
const svgName = '브라우저가 보낸 로그인 요청 POST /login, 서버가 세션을 만듦, 서버가 보낸 응답 Set-Cookie: sid=a1b2c3; HttpOnly, 브라우저가 쿠키를 저장, 브라우저가 보낸 다음 요청 GET /my/orders와 Cookie: sid=a1b2c3, 세션 ID로 찾음, 서버의 세션 저장소 안의 a1b2c3과 사용자 A — 로그인함, 사용자 A로 알아봄을 차례로 놓은 그림'
const idleCaption = '사용자 A가 서버 www.example.com에 로그인할 때와, 로그인한 뒤 주문 목록을 열 때의 차례다. 사용자 A가 로그인했다는 상태는 서버의 세션 저장소에 있고, 브라우저에는 세션 ID를 담은 쿠키가 있다. 버튼을 고르면 각 차례를 볼 수 있다.'
const legend = '화살표는 일이 이어지는 차례다. 상자 이름은 그 메시지를 누가 보냈는지 알린다. 세션 저장소 안의 두 칸은 세션 ID와 그 세션에 저장한 상태다.'
const expectedScenarios = [
  {
    id: 'login', label: '로그인',
    nodes: ['login-line', 'create', 'set-name', 'set-pair', 'set-semi', 'set-attr', 'saved', 'store-id', 'store-state'],
    paths: ['login-send', 'create-store', 'answer', 'save'],
    notes: ['id-only'],
    caption: '사용자 A가 POST /login으로 로그인하면 서버는 세션을 만들어, 사용자 A가 로그인했다는 상태를 세션 ID a1b2c3과 함께 서버의 세션 저장소에 저장한다. 그리고 응답의 Set-Cookie: sid=a1b2c3; HttpOnly로 세션 ID만 쿠키로 맡기고, 브라우저는 이 쿠키를 저장한다.',
  },
  {
    id: 'next', label: '다음 요청',
    nodes: ['next-line', 'cookie-name', 'cookie-pair', 'find', 'store-id', 'store-state', 'recognize'],
    paths: ['next-send', 'lookup', 'found'],
    notes: ['state-server'],
    caption: '사용자 A가 주문 목록을 열면 브라우저는 GET /my/orders에 Cookie: sid=a1b2c3을 싣는다. 서버는 세션 ID a1b2c3으로 세션 저장소에서 세션을 찾아, 이 요청을 보낸 사람을 사용자 A로 알아본다. 사용자 A가 로그인했다는 상태는 서버에만 있다.',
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 416] : [0, 0, 280, 560]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<SessionIdDiagram />)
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
    const { container } = render(<SessionIdDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<SessionIdDiagram />)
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
    render(<SessionIdDiagram />)
    const boxes = Array.from(svg().querySelectorAll('rect'), (rect) => readBox(rect))
    expect(boxes).toHaveLength(nodeIds.length + groupIds.length)
    expect(boxesOutsideViewBox(boxes, viewBox)).toEqual([])
    for (const id of nodeIds) {
      expect(label(id)).toBe(labels[id])
      expect(svg().querySelector(`[data-node="${id}"] text`)).toHaveAttribute('font-size', '10')
      expect(nodeBox(id).height).toBe(32)
      expect(svg().querySelector(`[data-node="${id}"] rect`)).toHaveClass('stroke-disabled')
      expect(estimateTextWidth(label(id), 10) * 1.15 + 12, id).toBeLessThanOrEqual(nodeBox(id).width)
      const group = nodeGroup[id]
      if (group) expect(contains(groupBox(group), nodeBox(id)), id).toBe(true)
      else for (const other of groupIds) expect(overlaps(groupBox(other), nodeBox(id)), `${id} ↔ ${other}`).toBe(false)
      for (const other of nodeIds.filter((item) => item !== id)) expect(overlaps(nodeBox(id), nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
    }
    // 메시지 상자와 세션 저장소는 서로 겹치지 않는다.
    for (let i = 0; i < groupIds.length; i += 1) {
      for (const other of groupIds.slice(i + 1)) expect(overlaps(groupBox(groupIds[i]), groupBox(other)), `${groupIds[i]} ↔ ${other}`).toBe(false)
    }
    const groupTexts = groupIds.map((id) => {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      return box
    })
    // 곁말은 시나리오에서만 보이므로 시나리오를 차례로 골라 잰다. 곁말은 메시지 상자 밖 빈자리에 있다.
    const noteTexts: SvgBox[] = []
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      for (const id of scenario.notes) {
        const element = svg().querySelector(`[data-note="${id}"]`)!
        expect(element).toHaveAttribute('font-size', '9')
        expect(element).toHaveClass('fill-muted')
        const box = textBox(element, id)
        for (const group of groupIds) expect(overlaps(groupBox(group), box), `${id} ↔ ${group}`).toBe(false)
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

  it('화살표는 노드나 상자의 변에서 시작하고 끝나며, 어떤 선분도 노드 안이나 그룹 라벨을 지나지 않는다', () => {
    render(<SessionIdDiagram />)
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

  // 요점: 사용자의 상태는 서버의 세션 저장소에만 있고 브라우저에는 세션 ID가 든 쿠키만 간다.
  // 응답의 Set-Cookie 줄과 다음 요청의 Cookie 줄에 적힌 쿠키의 값이 세션 저장소 안의 세션 ID와 같고,
  // 다음 요청에서만 「세션 ID로 찾음」에서 세션 저장소로 가는 화살표가 보인다.
  it('쿠키의 값이 세션 저장소의 세션 ID와 같고, 다음 요청에서만 세션 ID로 세션 저장소를 찾는다', async () => {
    render(<SessionIdDiagram />)
    const valueOf = (pair: string) => pair.split('=')[1]
    expect(valueOf(label('set-pair'))).toBe(label('store-id'))
    expect(valueOf(label('cookie-pair'))).toBe(label('store-id'))
    expect(label('set-pair')).toBe(label('cookie-pair'))
    // 상태는 세션 저장소 안에만 있다 — 브라우저 쪽 노드에는 사용자 A의 상태가 없다.
    expect(contains(groupBox('store'), nodeBox('store-state'))).toBe(true)
    expect(label('store-state')).toContain('로그인함')
    for (const id of browserNodes) {
      expect(label(id), id).not.toContain('사용자 A')
      expect(label(id), id).not.toContain('로그인함')
    }
    // 세션 ID 칸과 상태 칸은 한 줄로 붙어 짝을 이룬다.
    expect(nodeBox('store-state').x).toBe(nodeBox('store-id').x + nodeBox('store-id').width)
    expect(nodeBox('store-state').y).toBe(nodeBox('store-id').y)

    const intoStore = (id: string) => {
      const { start, end } = lineEnds(paths[id])
      return endAt(start) === 'find' && nodeGroup[endAt(end)!] === 'store'
    }
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      // 세션 저장소는 두 장면 모두에서 흐려지지 않고, 그 안의 두 칸이 선명하다.
      expect(svg().querySelector('[data-group="store"]')!.closest('[opacity]')).toBeNull()
      expect(isBright('store-id'), scenario.id).toBe(true)
      expect(isBright('store-state'), scenario.id).toBe(true)
      expect(shownPaths().filter(intoStore), scenario.id).toEqual(scenario.id === 'next' ? ['lookup'] : [])
    }

    // 로그인에서는 서버가 만든 세션이 세션 저장소에 들어가고, 응답에는 Set-Cookie 줄이 실린다.
    await select('로그인')
    expect(endAt(lineEnds(paths['create-store']).end)).toBe('store-state')
    expect(isBright('cookie-pair')).toBe(false)
    // 다음 요청에서는 세션을 찾은 뒤 사용자 A로 알아본다.
    await select('다음 요청')
    expect(endAt(lineEnds(paths.found).end)).toBe('recognize')
    expect(isBright('set-pair')).toBe(false)

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      '첫 줄이 `POST /login HTTP/1.1`인 요청',
      '서버는 사용자 A의 세션을 만들어',
      '「사용자 A — 로그인함」을 세션 ID `a1b2c3`과 함께 서버의 세션 저장소에 저장한다',
      '응답에 헤더 줄 `Set-Cookie: sid=a1b2c3; HttpOnly`를 실어 세션 ID를 쿠키로 맡긴다',
      '브라우저는 이 쿠키를 저장해 둔다',
      '첫 줄이 `GET /my/orders HTTP/1.1`인 요청에 헤더 줄 `Cookie: sid=a1b2c3`을 싣는다',
      '세션 ID `a1b2c3`으로 세션 저장소에서 세션을 찾아',
      '사용자 A로 알아보고',
      '그 쿠키에는 상태 대신 세션 ID만 담긴다',
      '사용자 A가 로그인했다는 상태는 서버의 세션 저장소에만 있다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('SessionIdDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<SessionIdDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 560')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('다음 요청')
      const tallShown = shownPaths()
      const tallNotes = shownNotes()
      const tallBright = nodeIds.filter(isBright)
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 416')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '다음 요청' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(shownNotes()).toEqual(tallNotes)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))

      await select('로그인')
      change(false)
      expect(screen.getByRole('button', { name: '로그인' })).toHaveAttribute('aria-pressed', 'true')
      expect(nodeIds.filter(isBright)).toEqual(expectedScenarios[0].nodes)
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><SessionIdDiagram /><SessionIdDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '로그인' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<SessionIdDiagram />)
    const text = visualsByTopicId[topicId].diagrams['session-id']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(sessionIdScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = sessionIdScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 세션 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
