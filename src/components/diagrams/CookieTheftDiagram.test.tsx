import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { CookieTheftDiagram, cookieTheftScenarios } from './CookieTheftDiagram'

const topicId = 'http-cookie'
const anchorConceptId = `${topicId}.cookie-security`
// 상자 셋 — 사용자 A의 브라우저, 다른 사람, 서버. 사용자 A의 요청과 서버 사이에 「http 연결」을 놓고,
// 다른 사람은 그 연결에서 쿠키를 엿보아 같은 쿠키를 실은 요청을 서버에 보낸다.
const labels: Record<string, string> = {
  'owner-line': 'GET /my/orders',
  'owner-cookie-name': 'Cookie:',
  'owner-cookie-pair': 'sid=a1b2c3',
  channel: 'http 연결',
  peek: '엿봄',
  'attacker-line': 'GET /my/orders',
  'attacker-cookie-name': 'Cookie:',
  'attacker-cookie-pair': 'sid=a1b2c3',
  'owner-served': '사용자 A로 알아봄',
  'attacker-served': '사용자 A로 알아봄',
}
const groupLabels: Record<string, string> = {
  owner: '사용자 A의 브라우저',
  attacker: '다른 사람',
  server: '서버',
}
const noteLabels: Record<string, string> = {
  plain: '암호화하지 않음',
  'cannot-tell': '가려내지 못함',
}
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
// 「http 연결」은 어느 상자에도 들지 않는다.
const nodeGroup: Record<string, string | null> = {
  'owner-line': 'owner',
  'owner-cookie-name': 'owner',
  'owner-cookie-pair': 'owner',
  channel: null,
  peek: 'attacker',
  'attacker-line': 'attacker',
  'attacker-cookie-name': 'attacker',
  'attacker-cookie-pair': 'attacker',
  'owner-served': 'server',
  'attacker-served': 'server',
}
// 곁말이 놓인 상자. 상자 밖이면 null이다.
const noteGroup: Record<string, string | null> = {
  plain: null,
  'cannot-tell': 'server',
}

const tallPaths: Record<string, string> = {
  'to-channel': 'M148 76 H184',
  'to-server': 'M220 92 V292',
  peek: 'M200 92 V152 H152',
  reuse: 'M132 168 V208',
  'attacker-send': 'M100 240 V292',
}
const widePaths: Record<string, string> = {
  'to-channel': 'M152 76 H184',
  'to-server': 'M256 76 H300',
  peek: 'M220 92 V140',
  reuse: 'M220 172 V188 H152',
  'attacker-send': 'M114 204 V228 H358 V204',
}
const ends: Record<string, [string, string]> = {
  'to-channel': ['owner-cookie-pair', 'channel'],
  'to-server': ['channel', 'owner-served'],
  peek: ['channel', 'peek'],
  reuse: ['peek', 'attacker-cookie-pair'],
  'attacker-send': ['attacker-cookie-pair', 'attacker-served'],
}

const question = '세션 ID가 든 쿠키가 새면 무슨 일이 생길까?'
const figureName = '사용자 A의 브라우저가 암호화하지 않은 http 연결로 Cookie: sid=a1b2c3을 실어 보낸 요청을 다른 사람이 엿보아, 같은 쿠키를 실은 요청을 서버에 보내면 서버가 그 요청도 사용자 A로 알아보아 두 요청을 가려내지 못하는 것을 보이는 도식'
const svgName = '사용자 A의 브라우저 상자에 GET /my/orders와 Cookie: sid=a1b2c3을, 다른 사람 상자에 엿봄과 같은 GET /my/orders와 Cookie: sid=a1b2c3을, 서버 상자에 사용자 A로 알아봄 둘을 놓고, 사용자 A의 요청과 서버 사이에 http 연결을 놓은 그림'
const idleCaption = '사용자 A는 서버 www.example.com에 로그인해 세션 ID를 담은 쿠키 sid=a1b2c3을 맡아 두었고, 이 사이트를 암호화하지 않는 http 연결로 쓰고 있다. 다른 사람은 그 연결 위를 오가는 내용을 엿보는 사람이다. 버튼을 고르면 각 요청을 서버가 누구의 것으로 알아보는지 볼 수 있다.'
const legend = '화살표는 요청과 쿠키의 값이 가는 방향이다. 상자 이름은 그 요청을 누가 보냈는지 알린다.'
const expectedScenarios = [
  {
    id: 'owner', label: '사용자 A의 요청',
    nodes: ['owner-line', 'owner-cookie-name', 'owner-cookie-pair', 'channel', 'owner-served'],
    paths: ['to-channel', 'to-server'],
    notes: ['plain'],
    caption: '사용자 A의 브라우저가 GET /my/orders에 Cookie: sid=a1b2c3을 실어 보낸다. 이 요청은 암호화하지 않은 http 연결로 가므로, 헤더 줄의 쿠키가 누구나 알아볼 수 있는 그대로 지나가 중간에서 엿보일 수 있다. 서버는 a1b2c3으로 세션을 찾아 사용자 A로 알아본다.',
  },
  {
    id: 'attacker', label: '빼앗은 사람의 요청',
    nodes: ['channel', 'peek', 'attacker-line', 'attacker-cookie-name', 'attacker-cookie-pair', 'attacker-served'],
    paths: ['peek', 'reuse', 'attacker-send'],
    notes: ['cannot-tell'],
    caption: '다른 사람이 연결 위를 지나가는 요청을 엿보아 sid=a1b2c3을 읽어 내고, 같은 쿠키를 실은 GET /my/orders를 서버에 보낸다. 서버는 실려 온 세션 ID로 사용자 A의 세션을 찾아 이 요청도 사용자 A로 알아본다. 같은 세션 ID를 실은 두 요청을 가려내지 못한다.',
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 236] : [0, 0, 280, 360]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<CookieTheftDiagram />)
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
    const { container } = render(<CookieTheftDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<CookieTheftDiagram />)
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
    render(<CookieTheftDiagram />)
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
    // 세 상자는 서로 겹치지 않는다.
    for (let i = 0; i < groupIds.length; i += 1) {
      for (const other of groupIds.slice(i + 1)) expect(overlaps(groupBox(groupIds[i]), groupBox(other)), `${groupIds[i]} ↔ ${other}`).toBe(false)
    }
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
        const group = noteGroup[id]
        if (group) expect(contains(groupBox(group), box), id).toBe(true)
        else for (const other of groupIds) expect(overlaps(groupBox(other), box), `${id} ↔ ${other}`).toBe(false)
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

  it('화살표는 노드의 변에서 시작하고 끝나며, 어떤 선분도 노드 안이나 그룹 라벨을 지나지 않는다', () => {
    render(<CookieTheftDiagram />)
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

  // 요점: 다른 사람이 엿본 쿠키의 값은 사용자 A의 쿠키와 같고, 그 값을 실은 요청도 서버는 사용자 A로 알아본다.
  // 빼앗은 사람의 요청에서는 다른 사람 상자에서 서버 상자로 가는 화살표와 「가려내지 못함」이 보인다. 나쁜 상태는 색이 아니라 곁말로 보인다.
  it('두 요청의 쿠키 값이 같고, 빼앗은 사람의 요청도 서버가 사용자 A로 알아보아 가려내지 못한다', async () => {
    render(<CookieTheftDiagram />)
    expect(label('attacker-cookie-pair')).toBe(label('owner-cookie-pair'))
    expect(label('attacker-line')).toBe(label('owner-line'))
    expect(label('attacker-served')).toBe(label('owner-served'))
    expect(label('owner-served')).toContain('사용자 A')

    const toServer = (id: string) => {
      const { start, end } = lineEnds(paths[id])
      return nodeGroup[endAt(start)!] === 'attacker' && nodeGroup[endAt(end)!] === 'server'
    }
    await select('사용자 A의 요청')
    expect(shownPaths().filter(toServer)).toEqual([])
    expect(isBright('peek')).toBe(false)
    // 사용자 A의 요청은 「http 연결」을 거쳐 서버에 간다.
    expect(endAt(lineEnds(paths['to-channel']).end)).toBe('channel')
    expect(endAt(lineEnds(paths['to-server']).start)).toBe('channel')
    expect(shownNotes()).toEqual(['plain'])

    await select('빼앗은 사람의 요청')
    expect(shownPaths().filter(toServer)).toEqual(['attacker-send'])
    expect(endAt(lineEnds(paths['attacker-send']).end)).toBe('attacker-served')
    expect(shownNotes()).toContain('cannot-tell')
    // 엿본 값은 「http 연결」에서 다른 사람에게 가고, 다른 사람의 쿠키 칸으로 이어진다.
    expect(endAt(lineEnds(paths.peek).start)).toBe('channel')
    expect(endAt(lineEnds(paths.reuse).end)).toBe('attacker-cookie-pair')
    expect(isBright('owner-cookie-pair')).toBe(false)
    expect(isBright('attacker-served')).toBe(true)
    // 「가려내지 못함」은 서버 상자 안, 빼앗은 사람의 요청을 받은 노드와 같은 세로줄에 있다.
    const note = textBox(svg().querySelector('[data-note="cannot-tell"]')!, 'cannot-tell')
    const served = nodeBox('attacker-served')
    expect(contains(groupBox('server'), note)).toBe(true)
    expect(note.x < served.x + served.width && served.x < note.x + note.width).toBe(true)
    expect(svg().querySelector('[class*="red"], [class*="green"], [fill^="#"], [stroke^="#"]')).toBeNull()

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      '첫 줄이 `GET /my/orders HTTP/1.1`인 요청에 헤더 줄 `Cookie: sid=a1b2c3`을 실어 보낸다',
      '이 요청은 암호화하지 않은 `http` 연결로 간다',
      '이 요청을 보낸 사람을 사용자 A로 알아보고',
      '다른 사람이 연결 위를 지나가는 이 요청을 엿보아',
      '다른 사람이 같은 서버에 첫 줄이 `GET /my/orders HTTP/1.1`인 요청을 보내면서 헤더 줄 `Cookie: sid=a1b2c3`을 싣는다',
      '이 요청을 보낸 사람도 사용자 A로 알아보고',
      '같은 값을 실어 보낸 두 요청을 가려내지 못한다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('CookieTheftDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<CookieTheftDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 360')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('빼앗은 사람의 요청')
      const tallShown = shownPaths()
      const tallNotes = shownNotes()
      const tallBright = nodeIds.filter(isBright)
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 236')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '빼앗은 사람의 요청' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(shownNotes()).toEqual(tallNotes)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))

      await select('사용자 A의 요청')
      change(false)
      expect(screen.getByRole('button', { name: '사용자 A의 요청' })).toHaveAttribute('aria-pressed', 'true')
      expect(nodeIds.filter(isBright)).toEqual(expectedScenarios[0].nodes)
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><CookieTheftDiagram /><CookieTheftDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: '빼앗은 사람의 요청' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<CookieTheftDiagram />)
    const text = visualsByTopicId[topicId].diagrams['cookie-theft']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(cookieTheftScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = cookieTheftScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 쿠키 보안 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
