import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { CookieLifetimeDiagram, cookieLifetimeScenarios } from './CookieLifetimeDiagram'

const topicId = 'http-cookie'
const anchorConceptId = `${topicId}.cookie-lifetime`
// 쿠키 셋을 저마다 상자 하나에 두고 위에서 아래로 쌓는다. 쿠키의 이름=값·쌍반점·속성을 칸으로 나누고, 곁에 그 쿠키가 지워지는 때를 놓는다.
const labels: Record<string, string> = {
  's-pair': 'theme=dark',
  's-semi': ';',
  's-attr': 'Path=/',
  'r-session': '브라우저를 닫으면 지워짐',
  'm-pair': 'lang=ko',
  'm-semi': ';',
  'm-attr': 'Max-Age=3600',
  'r-max-age': '3600초 뒤 지워짐',
  'e-pair': 'notice=off',
  'e-semi': ';',
  'e-attr': 'Expires=Thu, 31 Dec 2026 23:59:59 GMT',
  'r-expires': '그 시각에 지워짐',
}
const groupLabels: Record<string, string> = {
  'session-cookie': '기한 속성이 없는 쿠키',
  'max-age-cookie': 'Max-Age를 적은 쿠키',
  'expires-cookie': 'Expires를 적은 쿠키',
}
const noteLabels: Record<string, string> = {
  's-note': '기한이 아니라 경로',
  'm-note': '닫아도 그때까지 남음',
  'e-note': '닫아도 그때까지 남음',
}
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const nodeGroup = (id: string) => ({ s: 'session-cookie', m: 'max-age-cookie', e: 'expires-cookie' } as Record<string, string>)[id.startsWith('r-') ? id.slice(2, 3) : id[0]]
const noteGroup: Record<string, string> = {
  's-note': 'session-cookie',
  'm-note': 'max-age-cookie',
  'e-note': 'expires-cookie',
}
// 쿠키 하나를 이루는 칸(이름=값·쌍반점·속성)과 그 쿠키가 지워지는 때.
const cookieLines: Record<string, { cells: string[], line: string, result: string }> = {
  'session': { cells: ['s-pair', 's-semi', 's-attr'], line: 'theme=dark; Path=/', result: 'r-session' },
  'max-age': { cells: ['m-pair', 'm-semi', 'm-attr'], line: 'lang=ko; Max-Age=3600', result: 'r-max-age' },
  'expires': { cells: ['e-pair', 'e-semi', 'e-attr'], line: 'notice=off; Expires=Thu, 31 Dec 2026 23:59:59 GMT', result: 'r-expires' },
}
const pairCells = Object.values(cookieLines).map(({ cells }) => cells[0])
const resultNodes = Object.values(cookieLines).map(({ result }) => result)

const tallPaths: Record<string, string> = {
  'session': 'M52 60 V80',
  'max-age': 'M52 188 V208',
  'expires': 'M52 348 V368',
}
const widePaths: Record<string, string> = {
  'session': 'M172 44 H272',
  'max-age': 'M188 120 H272',
  'expires': 'M276 244 H312',
}

const question = '쿠키는 언제 지워질까?'
const figureName = '서버 www.example.com이 맡긴 쿠키 셋 가운데, 기한 속성이 없는 theme=dark는 브라우저를 닫으면 지워지고, Max-Age=3600을 적은 lang=ko는 받은 때부터 3600초 뒤에, Expires를 적은 notice=off는 적힌 시각에 지워지는 것을 보이는 도식'
const svgName = '쿠키 셋 theme=dark; Path=/, lang=ko; Max-Age=3600, notice=off; Expires=Thu, 31 Dec 2026 23:59:59 GMT를 칸으로 나눠 놓고, 저마다 곁에 브라우저를 닫으면 지워짐, 3600초 뒤 지워짐, 그 시각에 지워짐을 놓은 그림'
const idleCaption = '서버 www.example.com이 Set-Cookie 줄 셋으로 쿠키 theme=dark, lang=ko, notice=off를 맡겼다. 세 줄은 쿠키를 남겨 둘 기한을 적은 방법이 다르다. 버튼을 고르면 쿠키마다 언제 지워지는지 볼 수 있다.'
const legend = '화살표는 쿠키에서 그 쿠키가 지워지는 때로 간다. 쿠키의 이름=값, 쌍반점, 속성을 칸으로 나눴다. 이 그림의 브라우저는 창을 닫을 때 세션을 끝내고, 다시 열 때 앞의 세션을 되살리지 않는다.'
const expectedScenarios = [
  {
    id: 'session', label: '세션 쿠키',
    nodes: ['s-pair', 's-semi', 's-attr', 'r-session'],
    paths: ['session'],
    notes: ['s-note'],
    caption: 'theme=dark의 줄에는 Expires도 Max-Age도 없다. Path=/는 쿠키를 실을 경로일 뿐 기한이 아니므로 이 쿠키는 세션 쿠키이고, 브라우저가 정한 세션이 끝날 때 지워진다. 이 그림의 브라우저는 창을 닫을 때 세션을 끝낸다.',
  },
  {
    id: 'max-age', label: 'Max-Age',
    nodes: ['m-pair', 'm-semi', 'm-attr', 'r-max-age'],
    paths: ['max-age'],
    notes: ['m-note'],
    caption: 'Max-Age=3600은 쿠키를 받은 때부터 3600초, 곧 한 시간이 지나면 지우라는 뜻이다. 그 사이에 브라우저를 닫았다 다시 열어도 lang=ko는 남아 있다.',
  },
  {
    id: 'expires', label: 'Expires',
    nodes: ['e-pair', 'e-semi', 'e-attr', 'r-expires'],
    paths: ['expires'],
    notes: ['e-note'],
    caption: 'Expires는 쿠키를 지울 날짜와 시각을 적는다. notice=off는 2026년 12월 31일 목요일 그리니치 표준시 23시 59분 59초까지 남고, 그때까지는 브라우저를 닫아도 지워지지 않는다.',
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

const months: Record<string, number> = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 }
const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 288] : [0, 0, 280, 416]
  const paths = wide ? widePaths : tallPaths

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<CookieLifetimeDiagram />)
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(svg()).toHaveAttribute('viewBox', viewBox.join(' '))
    expect(svg().parentElement).toHaveAttribute('class', wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0')
    const title = screen.getByText(question)
    expect(title.tagName).toBe('P')
    expect(title).toHaveClass('text-sm', 'text-title')
    expect(title.compareDocumentPosition(screen.getByRole('button', { name: '전체' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('처음에는 노드가 모두 선명하고 화살표·곁말 없이 선택 안내가 나온다', () => {
    const { container } = render(<CookieLifetimeDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownPaths()).toEqual([])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·화살표·곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<CookieLifetimeDiagram />)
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
    for (const id of shownNotes()) expect(svg().querySelector(`[data-note="${id}"]`)!.textContent).toBe(noteLabels[id])
    for (const id of groupIds) expect(svg().querySelector(`[data-group="${id}"]`)!.closest('[opacity]'), id).toBeNull()
    expect(container.querySelector('figcaption')!.textContent).toBe(scenario.caption)
    expect(container.querySelector('figcaption')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('button', { name: scenario.label })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'false')
  })

  it(`모든 rect가 ${viewBox[2]}×${viewBox[3]} 안에 있고 라벨·곁말·그룹 라벨이 자리에 들어간다`, async () => {
    render(<CookieLifetimeDiagram />)
    const boxes = Array.from(svg().querySelectorAll('rect'), (rect) => readBox(rect))
    expect(boxes).toHaveLength(nodeIds.length + groupIds.length)
    expect(boxesOutsideViewBox(boxes, viewBox)).toEqual([])
    for (const id of nodeIds) {
      expect(label(id)).toBe(labels[id])
      expect(svg().querySelector(`[data-node="${id}"] text`)).toHaveAttribute('font-size', '10')
      expect(nodeBox(id).height).toBe(32)
      expect(svg().querySelector(`[data-node="${id}"] rect`)).toHaveClass('stroke-disabled')
      expect(estimateTextWidth(label(id), 10) * 1.15 + 12, id).toBeLessThanOrEqual(nodeBox(id).width)
      expect(contains(groupBox(nodeGroup(id)), nodeBox(id)), id).toBe(true)
      for (const other of nodeIds.filter((item) => item !== id)) expect(overlaps(nodeBox(id), nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
    }
    // 쿠키 상자 셋은 겹치지 않고 위에서 아래로 쌓인다.
    for (let i = 1; i < groupIds.length; i += 1) {
      const above = groupBox(groupIds[i - 1])
      expect(above.y + above.height, groupIds[i]).toBeLessThanOrEqual(groupBox(groupIds[i]).y)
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
        expect(contains(groupBox(noteGroup[id]), box), id).toBe(true)
        noteTexts.push(box)
      }
    }
    expect(noteTexts.map(({ id }) => id)).toEqual(Object.keys(noteLabels))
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

  it('화살표는 그 쿠키의 칸에서 시작해 지워지는 때 노드의 변에서 끝나고, 어떤 선분도 노드 안이나 그룹 라벨을 지나지 않는다', () => {
    render(<CookieLifetimeDiagram />)
    expect(new Set(Object.keys(paths))).toEqual(new Set(Object.keys(cookieLines)))
    for (const [id, d] of Object.entries(paths)) {
      for (const segment of segments(d)) {
        for (const node of nodeIds) expect(crossesInside(segment, nodeBox(node)), `${id} ↔ ${node}`).toBe(false)
        for (const group of groupIds) expect(touches(segment, groupLabelBox(group)), `${id} ↔ ${group} 라벨`).toBe(false)
      }
      const { start, end } = lineEnds(d)
      expect(cookieLines[id].cells, `${id} 시작`).toContain(endAt(start))
      expect(endAt(end), `${id} 끝`).toBe(cookieLines[id].result)
    }
  })

  it('쿠키의 칸은 빈틈없이 이어지고, 이어 읽으면 본문의 Set-Cookie 줄이 된다', () => {
    render(<CookieLifetimeDiagram />)
    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const { cells, line } of Object.values(cookieLines)) {
      for (let i = 1; i < cells.length; i += 1) {
        const previous = nodeBox(cells[i - 1])
        const current = nodeBox(cells[i])
        // 같은 줄이면 바로 오른쪽에 붙고, 넘기면 쌍반점 뒤에서 바로 아랫줄로 간다.
        const sameLine = current.y === previous.y && current.x === previous.x + previous.width
        const nextLine = current.y === previous.y + 32 && label(cells[i - 1]) === ';'
        expect(sameLine || nextLine, cells[i]).toBe(true)
      }
      const joined = cells.map(label).reduce((text, cell) => (text.endsWith(';') ? `${text} ${cell}` : `${text}${cell}`))
      expect(joined).toBe(line)
      expect(body, line).toContain(`\`Set-Cookie: ${line}\``)
    }
  })

  // 요점: 시나리오마다 선명한 쿠키(이름=값 칸)는 하나이고, 보이는 화살표는 그 쿠키에서 그 쿠키가 지워지는 때로 가는 것 하나다.
  // 기한 속성이 없는 쿠키의 줄에는 Expires·Max-Age 칸이 없고, Path=/ 곁에 「기한이 아니라 경로」가 보인다.
  // Expires 칸의 날짜는 요일까지 달력과 맞는다.
  it('시나리오마다 쿠키 하나가 그 쿠키가 지워지는 때로 이어지고, 기한 속성이 셋을 가른다', async () => {
    render(<CookieLifetimeDiagram />)
    // 지워지는 때 노드는 셋이 서로 다른 자리에 있고, 쿠키마다 기한 속성이 다르다.
    expect(new Set(resultNodes.map(label)).size).toBe(3)
    expect(cookieLines.session.cells.map(label).some((cell) => /^(Expires|Max-Age)=/u.test(cell))).toBe(false)
    expect(cookieLines['max-age'].cells.map(label).filter((cell) => cell.startsWith('Max-Age='))).toHaveLength(1)
    expect(cookieLines.expires.cells.map(label).filter((cell) => cell.startsWith('Expires='))).toHaveLength(1)

    const [, weekday, day, month, year] = /^Expires=(\w{3}), (\d{2}) (\w{3}) (\d{4}) \d{2}:\d{2}:\d{2} GMT$/u.exec(label('e-attr'))!
    expect(weekdays[new Date(Date.UTC(Number(year), months[month], Number(day))).getUTCDay()]).toBe(weekday)

    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      const { cells, result } = cookieLines[scenario.id]
      expect(pairCells.filter(isBright), scenario.id).toEqual([cells[0]])
      expect(resultNodes.filter(isBright), scenario.id).toEqual([result])
      const shown = shownPaths()
      expect(shown).toHaveLength(1)
      const { start, end } = lineEnds(paths[shown[0]])
      expect(cells).toContain(endAt(start))
      expect(endAt(end)).toBe(result)
    }
    await select('세션 쿠키')
    expect(isBright('s-attr')).toBe(true)
    expect(shownNotes()).toEqual(['s-note'])

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      '브라우저는 받은 때부터 3600초가 지나면 `lang=ko`를 지운다. 그 사이에 브라우저를 닫았다 다시 열어도 이 쿠키는 남아 있다',
      '브라우저는 그 시각까지 `notice=off`를 남겨 두었다가 그 시각이 지나면 지운다',
      '이 줄의 `Path=/`는 쿠키를 실을 경로일 뿐 기한이 아니므로 `theme=dark`는 기한 속성이 없는 세션 쿠키다',
      '브라우저는 사용자가 브라우저를 닫으면 이 쿠키를 지운다',
      '이 예의 브라우저는 창을 닫을 때 세션을 끝내고, 다시 열 때 앞의 세션을 되살리지 않는다고 하자',
      '2026년 12월 31일 목요일, 그리니치 표준시로 23시 59분 59초에 이 쿠키를 지우라는 뜻이다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('CookieLifetimeDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합과 화살표 id 합집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<CookieLifetimeDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 416')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('Expires')
      const tallShown = shownPaths()
      const tallNotes = shownNotes()
      const tallBright = nodeIds.filter(isBright)
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 288')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: 'Expires' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownPaths()).toEqual(tallShown)
      expect(shownNotes()).toEqual(tallNotes)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)
      for (const path of svg().querySelectorAll('[data-path]')) expect(path).toHaveAttribute('d', widePaths[path.getAttribute('data-path')!])
      expect(new Set(Object.keys(tallPaths))).toEqual(new Set(Object.keys(widePaths)))

      await select('세션 쿠키')
      change(false)
      expect(screen.getByRole('button', { name: '세션 쿠키' })).toHaveAttribute('aria-pressed', 'true')
      expect(nodeIds.filter(isBright)).toEqual(expectedScenarios[0].nodes)
    })
  })

  it('두 번 렌더해도 화살표 마커 id가 겹치지 않는다', async () => {
    render(<><CookieLifetimeDiagram /><CookieLifetimeDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    for (const figure of figures) {
      await act(async () => { await userEvent.click(within(figure).getByRole('button', { name: 'Max-Age' })) })
      for (const path of figure.querySelectorAll('[data-path]')) expect(path).toHaveAttribute('marker-end', `url(#${figure.querySelector('marker')!.id})`)
    }
    expect(new Set(figures.map((figure) => figure.querySelector('marker')!.id)).size).toBe(2)
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<CookieLifetimeDiagram />)
    const text = visualsByTopicId[topicId].diagrams['cookie-lifetime']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(cookieLifetimeScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = cookieLifetimeScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 쿠키의 유효 기간 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
