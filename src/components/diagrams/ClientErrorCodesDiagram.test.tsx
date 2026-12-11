import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { ClientErrorCodesDiagram, clientErrorCodesScenarios } from './ClientErrorCodesDiagram'

const topicId = 'http-messages'
const anchorConceptId = `${topicId}.client-error-4xx`
const labels: Record<string, string> = {
  'req-guest': 'GET /admin',
  'no-credentials': '인증 정보 없음',
  'res-401': '401',
  'req-user': 'GET /admin',
  'not-admin': '관리자가 아님',
  'res-403': '403',
  'req-typo': 'GET /adimn',
  'no-path': '없는 경로',
  'res-404': '404',
}
const groupLabels: Record<string, string> = { browser: '브라우저', server: '서버 www.example.com' }
const noteLabels: Record<string, string> = {
  'guest-sent': '인증 정보 없이 보냄',
  'guest-meaning': '누구인지 확인되지 않음',
  'user-sent': '인증 정보를 실어 보냄',
  'user-meaning': '들어주기를 거부',
  'typo-sent': '주소를 잘못 입력함',
  'typo-meaning': '찾지 못함',
}
// 곁말은 모두 늘 보이고 자기 상자를 따라 흐려진다 — 요청 아래의 곁말은 그 요청을 어떻게 보냈는지, 응답 화살표 옆의 곁말은 그 상태 코드가 알리는 것이다.
const noteOwner: Record<string, string> = {
  'guest-sent': 'req-guest',
  'guest-meaning': 'res-401',
  'user-sent': 'req-user',
  'user-meaning': 'res-403',
  'typo-sent': 'req-typo',
  'typo-meaning': 'res-404',
}
const noteIds = Object.keys(noteLabels)
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
// 요청은 브라우저 기둥 안에, 서버가 요청에서 알아낸 것과 응답은 서버 기둥 안에 있다. 곁말은 모두 브라우저 기둥 안에 있다.
const members: Record<string, string[]> = {
  browser: ['req-guest', 'req-user', 'req-typo'],
  server: ['no-credentials', 'res-401', 'not-admin', 'res-403', 'no-path', 'res-404'],
}

const tallPaths: Record<string, string> = {
  'guest-request': 'M134 48 H168',
  'guest-check': 'M216 64 V88',
  'guest-response': 'M168 104 H136',
  'user-request': 'M134 152 H168',
  'user-check': 'M216 168 V192',
  'user-response': 'M168 208 H136',
  'typo-request': 'M134 256 H168',
  'typo-check': 'M216 272 V296',
  'typo-response': 'M168 312 H136',
}
const widePaths: Record<string, string> = {
  'guest-request': 'M188 48 H268',
  'guest-check': 'M334 64 V88',
  'guest-response': 'M268 104 H204',
  'user-request': 'M188 152 H268',
  'user-check': 'M334 168 V192',
  'user-response': 'M268 208 H204',
  'typo-request': 'M188 256 H268',
  'typo-check': 'M334 272 V296',
  'typo-response': 'M268 312 H204',
}
// 화살표마다 출발과 도착 — 요청은 브라우저의 요청 상자에서 서버가 알아낸 것으로, 그것에서 응답 상자로 가고, 응답은 브라우저 기둥의 변까지 간다.
const ends: Record<string, [string, string]> = {
  'guest-request': ['req-guest', 'no-credentials'],
  'guest-check': ['no-credentials', 'res-401'],
  'guest-response': ['res-401', 'browser'],
  'user-request': ['req-user', 'not-admin'],
  'user-check': ['not-admin', 'res-403'],
  'user-response': ['res-403', 'browser'],
  'typo-request': ['req-typo', 'no-path'],
  'typo-check': ['no-path', 'res-404'],
  'typo-response': ['res-404', 'browser'],
}

const question = '같은 주소인데 왜 받는 오류가 다를까?'
const figureName = '같은 경로 /admin에 보낸 요청이라도 인증 정보가 없으면 401, 인증 정보가 있어도 관리자가 아니면 403으로 답하고, 없는 경로 /adimn에는 404로 답하는 차례를 보이는 도식'
const svgName = '브라우저 기둥 안에 GET /admin, GET /admin, GET /adimn 상자를, 서버 www.example.com 기둥 안에 인증 정보 없음과 401, 관리자가 아님과 403, 없는 경로와 404 상자를 위에서 아래로 놓은 그림'
const idleCaption = '브라우저가 서버 www.example.com에 보낸 요청 셋과 그 응답을 위에서 아래로 놓은 그림이다. 버튼을 고르면 같은 /admin 요청에 401이 오는 때와 403이 오는 때, 없는 경로 요청에 404가 오는 때를 나눠 볼 수 있다.'
const legend = '요청은 브라우저 기둥 안에, 서버가 요청에서 알아낸 것과 응답은 서버 기둥 안에 있고, 화살표는 차례대로 다음 일을 가리킨다. 요청 상자 아래의 곁말은 그 요청을 어떻게 보냈는지, 응답 화살표 옆의 곁말은 그 상태 코드가 알리는 것이다.'
const expectedScenarios = [
  {
    id: 'unauthenticated', label: '로그인 안 함',
    nodes: ['req-guest', 'no-credentials', 'res-401'],
    paths: ['guest-request', 'guest-check', 'guest-response'],
    brightNotes: ['guest-sent', 'guest-meaning'],
    caption: '로그인하지 않은 사람의 브라우저가 인증 정보 없이 GET /admin을 보내면, 서버는 누가 보냈는지 확인할 수 없으므로 401로 답하고, WWW-Authenticate 헤더로 어떤 방식으로 인증하면 되는지 알린다.',
  },
  {
    id: 'forbidden', label: '권한 없음',
    nodes: ['req-user', 'not-admin', 'res-403'],
    paths: ['user-request', 'user-check', 'user-response'],
    brightNotes: ['user-sent', 'user-meaning'],
    caption: '로그인한 일반 사용자의 브라우저는 인증 정보를 실어 같은 GET /admin을 보낸다. 서버는 누가 보냈는지는 확인했지만 관리자가 아니므로 들어주기를 거부하고 403으로 답한다. 같은 인증 정보로 다시 보내도 결과는 같을 것으로 봐야 한다.',
  },
  {
    id: 'not-found', label: '없는 자원',
    nodes: ['req-typo', 'no-path', 'res-404'],
    paths: ['typo-request', 'typo-check', 'typo-response'],
    brightNotes: ['typo-sent', 'typo-meaning'],
    caption: '주소를 잘못 입력해 서버에 없는 경로 /adimn을 요청하면, 서버는 그 경로의 자원을 찾지 못하므로 404로 답한다.',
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
const noteIsBright = (id: string) => (note(id)!.getAttribute('opacity') ?? '1') === '1'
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

// 두 선분이 같은 직선 위에 있고 길이가 있는 구간을 함께 쓰는가.
function collinearOverlap(a: Segment, b: Segment) {
  const shared = (a1: number, a2: number, b1: number, b2: number) => Math.min(Math.max(a1, a2), Math.max(b1, b2)) - Math.max(Math.min(a1, a2), Math.min(b1, b2)) > 0
  if (a.x1 === a.x2 && b.x1 === b.x2 && a.x1 === b.x1) return shared(a.y1, a.y2, b.y1, b.y2)
  if (a.y1 === a.y2 && b.y1 === b.y2 && a.y1 === b.y1) return shared(a.x1, a.x2, b.x1, b.x2)
  return false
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

// 화살표 끝은 노드의 변이나, 응답을 받는 브라우저 기둥의 변에 닿는다.
const endAt = (point: { x: number, y: number }) => nodeIds.find((id) => onEdge(point.x, point.y, nodeBox(id)))
  ?? groupIds.find((id) => onEdge(point.x, point.y, groupBox(id)))
const groupLabelBox = (id: string) => textBox(svg().querySelector(`[data-group-label="${id}"]`)!, `${id}-label`)
// 응답 상자는 서버 기둥 안에서 상태 코드 세 자리만 적은 상자다.
const responseIds = () => members.server.filter((id) => /^\d{3}$/u.test(label(id)))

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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 344] : [0, 0, 280, 344]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<ClientErrorCodesDiagram />)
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
    const { container } = render(<ClientErrorCodesDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual(noteIds)
    for (const id of noteIds) expect(noteIsBright(id), id).toBe(true)
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 선명하고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<ClientErrorCodesDiagram />)
    await select(scenario.label)
    for (const id of nodeIds) expect(svg().querySelector(`[data-node="${id}"]`), id).toHaveAttribute('opacity', scenario.nodes.includes(id) ? '1' : '0.25')
    expect(shownNotes()).toEqual(noteIds)
    for (const id of noteIds) {
      expect(note(id)!.textContent).toBe(noteLabels[id])
      expect(noteIsBright(id), id).toBe(scenario.brightNotes.includes(id))
      // 곁말은 자기 상자와 같이 선명하거나 흐리다.
      expect(noteIsBright(id), id).toBe(isBright(noteOwner[id]))
    }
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
    render(<ClientErrorCodesDiagram />)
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
    // 두 기둥은 서로 겹치지 않는다.
    expect(overlaps(groupBox('browser'), groupBox('server'))).toBe(false)
    const groupTexts = groupIds.map((id) => {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      for (const node of nodeIds) expect(overlaps(box, nodeBox(node)), `${id} 라벨 ↔ ${node}`).toBe(false)
      return box
    })
    const noteTexts = noteIds.map((id) => {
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
    // 곁말은 브라우저 기둥 안의 노드 사이 빈자리에 놓이고, 같은 세로줄의 노드와 위아래로 4 이상 떨어진다.
    for (const box of noteTexts) {
      expect(groupIds.filter((id) => contains(groupBox(id), box)), box.id).toEqual(['browser'])
      for (const id of nodeIds) {
        const node = nodeBox(id)
        const sideBySide = box.x + box.width <= node.x || node.x + node.width <= box.x
        if (!sideBySide) expect(box.y >= node.y + node.height + 4 || box.y + box.height + 4 <= node.y, `${box.id} ↔ ${id}`).toBe(true)
      }
    }
    for (let i = 0; i < texts.length; i += 1) {
      for (const other of texts.slice(i + 1)) expect(overlaps(texts[i], other), `${texts[i].id} ↔ ${other.id}`).toBe(false)
    }
    // 요청 곁말은 자기 요청 상자 바로 아래에, 응답 곁말은 그 응답의 화살표와 같은 높이에 있다.
    for (const [id, owner] of Object.entries(noteOwner)) {
      const box = noteTexts.find((item) => item.id === id)!
      if (owner.startsWith('req-')) {
        expect(box.y, id).toBeGreaterThanOrEqual(nodeBox(owner).y + nodeBox(owner).height + 4)
      } else {
        const response = Object.entries(ends).find(([, [from, to]]) => from === owner && to === 'browser')![0]
        const arrowY = segments(paths[response])[0].y1
        expect(arrowY, id).toBeGreaterThanOrEqual(box.y)
        expect(arrowY, id).toBeLessThanOrEqual(box.y + box.height)
      }
    }
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  it('화살표는 정해 둔 노드나 브라우저 기둥의 변에서 시작하고 끝나며, 어떤 선분도 노드 안이나 그룹 라벨을 지나지 않고 서로 겹치지 않는다', () => {
    render(<ClientErrorCodesDiagram />)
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
    const ids = Object.keys(paths)
    for (const a of ids) for (const b of ids.filter((other) => other !== a)) {
      for (const sa of segments(paths[a])) for (const sb of segments(paths[b])) expect(collinearOverlap(sa, sb), `${a} ↔ ${b}`).toBe(false)
    }
  })

  // 요점: 시나리오마다 선명한 응답 상자는 하나이고, 세 시나리오의 응답이 401·403·404로 모두 다르다.
  // 401과 403 시나리오의 요청은 같은 경로 /admin이고, 그 둘을 가르는 것은 요청이 인증 정보를 실었는가와 서버가 알아낸 것이다.
  it('같은 /admin 요청에도 인증 정보가 없으면 401, 있어도 관리자가 아니면 403이 오고, 없는 경로에는 404가 온다', async () => {
    render(<ClientErrorCodesDiagram />)
    const seen: Record<string, { request: string, response: string, sent: string, found: string }> = {}
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      const responses = responseIds().filter(isBright)
      expect(responses, scenario.id).toHaveLength(1)
      const requests = members.browser.filter(isBright)
      expect(requests, scenario.id).toHaveLength(1)
      const findings = members.server.filter((id) => isBright(id) && !responses.includes(id))
      expect(findings, scenario.id).toHaveLength(1)
      // 화살표를 따라가면 요청 → 서버가 알아낸 것 → 응답 → 브라우저로 이어진다.
      const chain = shownPaths().map((id) => ends[id])
      expect(chain, scenario.id).toEqual([[requests[0], findings[0]], [findings[0], responses[0]], [responses[0], 'browser']])
      const sent = noteIds.find((id) => noteOwner[id] === requests[0])!
      seen[scenario.id] = { request: label(requests[0]), response: label(responses[0]), sent: note(sent)!.textContent!, found: label(findings[0]) }
    }
    expect(Object.values(seen).map(({ response }) => response)).toEqual(['401', '403', '404'])
    expect(new Set(Object.values(seen).map(({ response }) => response)).size).toBe(3)
    expect(seen.unauthenticated.request).toBe('GET /admin')
    expect(seen.forbidden.request).toBe(seen.unauthenticated.request)
    expect(seen['not-found'].request).not.toBe(seen.unauthenticated.request)
    expect(seen.unauthenticated.sent).not.toBe(seen.forbidden.sent)
    expect(seen.unauthenticated.found).not.toBe(seen.forbidden.found)
    // 같은 경로를 요청한 두 장면은 서로 다른 상자다.
    expect(nodeBox('req-guest').y).not.toBe(nodeBox('req-user').y)

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      '첫째, 로그인하지 않은 사람의 브라우저가 인증 정보 없이 요청줄 `GET /admin HTTP/1.1`로 요청하면, 서버는 누가 보냈는지 확인할 수 없으므로 상태줄 `HTTP/1.1 401 Unauthorized`와 `WWW-Authenticate` 헤더가 든 응답을 돌려준다',
      '둘째, 관리자가 아닌 일반 사용자가 로그인한 뒤 같은 요청을 보내면, 브라우저는 그 사용자의 인증 정보를 요청에 실어 보낸다',
      '서버는 인증 정보로 누가 보냈는지는 확인했지만 그 사람이 관리자가 아니므로 요청을 들어주지 않기로 하고, 상태줄이 `HTTP/1.1 403 Forbidden`인 응답을 돌려준다',
      '셋째, 사용자가 주소를 잘못 입력해 `/admin` 대신 서버에 없는 경로 `/adimn`으로 요청하면, 서버는 그 경로의 자원을 찾지 못하므로 상태줄이 `HTTP/1.1 404 Not Found`인 응답을 돌려준다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('ClientErrorCodesDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<ClientErrorCodesDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 344')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('권한 없음')
      const tallShown = shownPaths()
      const tallNotes = shownNotes()
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 344')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '권한 없음' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(shownNotes()).toEqual(tallNotes)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))

      await select('없는 자원')
      change(false)
      expect(screen.getByRole('button', { name: '없는 자원' })).toHaveAttribute('aria-pressed', 'true')
      expect(shownPaths()).toEqual(['typo-request', 'typo-check', 'typo-response'])
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><ClientErrorCodesDiagram /><ClientErrorCodesDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '로그인 안 함' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<ClientErrorCodesDiagram />)
    const text = visualsByTopicId[topicId].diagrams['client-error-codes']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(clientErrorCodesScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = clientErrorCodesScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 4xx 클라이언트 오류 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
