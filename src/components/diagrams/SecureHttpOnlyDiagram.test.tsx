import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { SecureHttpOnlyDiagram, secureHttpOnlyScenarios } from './SecureHttpOnlyDiagram'

const topicId = 'http-cookie'
const anchorConceptId = `${topicId}.secure-httponly`
// 위에는 브라우저가 HTTPS로 받은 응답의 Set-Cookie 줄을 칸으로 나눠 놓는다. 가운데는 브라우저가 www.example.com에 보내는 요청 둘(https·http),
// 아래는 그 서버의 페이지에 든 스크립트 — 쿠키를 읽으려는 스크립트와 스크립트가 보낸 요청이다. 쿠키가 실리는 요청에만 쿠키 칸을 바로 옆에 붙인다.
const labels: Record<string, string> = {
  'set-name': 'Set-Cookie:',
  'set-pair': 'sid=a1b2c3',
  'set-semi1': ';',
  'set-secure': 'Secure',
  'set-semi2': ';',
  'set-httponly': 'HttpOnly',
  'https-request': 'https://www.example.com',
  'https-cookie': 'sid=a1b2c3',
  'http-request': 'http://www.example.com',
  'script-read': '쿠키를 읽으려는 스크립트',
  'script-request': '스크립트가 보낸 요청',
  'script-cookie': 'sid=a1b2c3',
}
const groupLabels: Record<string, string> = {
  set: '브라우저가 HTTPS로 받은 응답의 Set-Cookie 줄',
  requests: '브라우저가 www.example.com에 보내는 요청',
  page: 'www.example.com의 페이지에 든 스크립트',
}
const noteLabels: Record<string, string> = {
  'http-none': '실리지 않음',
  'script-hidden': 'sid가 보이지 않음',
}
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const nodeGroup = (id: string) => (id.startsWith('set-') ? 'set' : id.startsWith('script-') ? 'page' : 'requests')
const noteGroup: Record<string, string> = {
  'http-none': 'requests',
  'script-hidden': 'page',
}
// Set-Cookie 줄을 이루는 칸. 왼쪽부터 차례로 빈틈없이 잇고, 한 줄에 들지 않으면 쌍반점 뒤에서 아랫줄로 넘긴다.
const headerCells = ['set-name', 'set-pair', 'set-semi1', 'set-secure', 'set-semi2', 'set-httponly']
const headerLine = 'Set-Cookie: sid=a1b2c3; Secure; HttpOnly'
// 요청 칸과 그 요청에 붙인 쿠키 칸. http 요청에는 쿠키 칸이 없다.
const requestCookie: Record<string, string | null> = {
  'https-request': 'https-cookie',
  'http-request': null,
  'script-request': 'script-cookie',
}
// 곁말이 딸린 노드 — 그 노드 바로 오른쪽(같은 높이)이나 바로 아래(같은 세로줄)에 놓는다.
const noteOwner: Record<string, string> = {
  'http-none': 'http-request',
  'script-hidden': 'script-read',
}

const question = 'Secure와 HttpOnly는 각각 무엇을 막을까?'
const figureName = '서버 www.example.com이 HTTPS로 보낸 응답의 Set-Cookie 줄로 쿠키 sid=a1b2c3을 Secure, HttpOnly와 함께 맡겼을 때, 브라우저가 https://www.example.com으로 가는 요청에는 쿠키를 싣고 http://www.example.com으로 가는 요청에는 싣지 않으며, 페이지의 스크립트는 쿠키를 읽지 못해도 스크립트가 보낸 요청에는 쿠키가 실리는 것을 보이는 도식'
const svgName = '위에 Set-Cookie: sid=a1b2c3; Secure; HttpOnly 줄을 칸으로 나눠 놓고, 가운데에 브라우저가 https://www.example.com과 http://www.example.com으로 보내는 요청을, 아래에 쿠키를 읽으려는 스크립트와 스크립트가 보낸 요청을 놓았으며, https://www.example.com으로 가는 요청과 스크립트가 보낸 요청에만 쿠키 sid=a1b2c3을 붙인 그림'
const idleCaption = '서버 www.example.com이 HTTPS로 보낸 응답에서 세션 ID를 담은 쿠키 sid=a1b2c3을 Secure와 HttpOnly를 붙여 맡겼다. 가운데는 브라우저가 이 서버에 보내는 요청이고, 아래는 이 서버의 페이지에 든 스크립트다. 버튼을 고르면 두 속성이 저마다 무엇을 막는지 볼 수 있다.'
const legend = '요청 칸 바로 옆에 붙여 놓은 sid=a1b2c3은 그 요청에 함께 실린 쿠키다. 헤더 줄은 헤더 이름, 쿠키의 이름=값, 쌍반점, 속성을 칸으로 나눴다.'
const expectedScenarios = [
  {
    id: 'secure', label: 'Secure',
    nodes: ['set-name', 'set-pair', 'set-secure', 'https-request', 'https-cookie', 'http-request'],
    notes: ['http-none'],
    caption: 'Secure가 붙은 쿠키 sid=a1b2c3은 암호화한 HTTPS 연결로 가는 요청에만 실린다. https://www.example.com으로 가는 요청에는 실리지만, 같은 서버라도 암호화하지 않은 http://www.example.com으로 가는 요청에는 실리지 않아 연결 위에서 엿보이지 않는다.',
  },
  {
    id: 'httponly', label: 'HttpOnly',
    nodes: ['set-name', 'set-pair', 'set-httponly', 'script-read', 'script-request', 'script-cookie'],
    notes: ['script-hidden'],
    caption: 'HttpOnly가 붙은 쿠키는 쿠키를 읽으려는 스크립트에게 보이지 않는다. 그래도 HTTP 요청에는 그대로 실려, 스크립트가 보낸 요청에도 sid=a1b2c3이 함께 간다. HttpOnly는 끼어든 스크립트가 쿠키를 빼내 가는 피해를 줄일 뿐, 스크립트가 끼어드는 XSS를 막지는 않는다.',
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

const groupLabelBox = (id: string) => textBox(svg().querySelector(`[data-group-label="${id}"]`)!, `${id}-label`)
const noteBox = (id: string) => textBox(svg().querySelector(`[data-note="${id}"]`)!, id)

// 곁말이 노드 바로 오른쪽(노드와 같은 높이 띠 안)이나 바로 아래(곁말 가운데가 노드의 가로 범위 안)에 있는가.
function besideOrBelow(note: SvgBox, node: SvgBox) {
  const beside = note.x >= node.x + node.width && note.y >= node.y && note.y + note.height <= node.y + node.height
  const center = note.x + note.width / 2
  const below = center >= node.x && center <= node.x + node.width && note.y >= node.y + node.height
  return beside || below
}

// 쿠키 칸이 요청 칸 바로 오른쪽에 같은 높이로 빈틈없이 붙어 있는가.
function attached(request: string, cookie: string) {
  const left = nodeBox(request)
  const right = nodeBox(cookie)
  return right.y === left.y && right.x === left.x + left.width
}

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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 260] : [0, 0, 280, 340]

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<SecureHttpOnlyDiagram />)
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(svg()).toHaveAttribute('viewBox', viewBox.join(' '))
    expect(svg().parentElement).toHaveAttribute('class', wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0')
    const title = screen.getByText(question)
    expect(title.tagName).toBe('P')
    expect(title).toHaveClass('text-sm', 'text-title')
    expect(title.compareDocumentPosition(screen.getByRole('button', { name: '전체' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('처음에는 노드가 모두 선명하고 곁말 없이 선택 안내가 나온다', () => {
    const { container } = render(<SecureHttpOnlyDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<SecureHttpOnlyDiagram />)
    await select(scenario.label)
    for (const id of nodeIds) expect(svg().querySelector(`[data-node="${id}"]`), id).toHaveAttribute('opacity', scenario.nodes.includes(id) ? '1' : '0.25')
    expect(shownNotes()).toEqual(scenario.notes)
    for (const id of shownNotes()) expect(svg().querySelector(`[data-note="${id}"]`)!.textContent).toBe(noteLabels[id])
    for (const id of groupIds) expect(svg().querySelector(`[data-group="${id}"]`)!.closest('[opacity]'), id).toBeNull()
    expect(container.querySelector('figcaption')!.textContent).toBe(scenario.caption)
    expect(container.querySelector('figcaption')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('button', { name: scenario.label })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('화살표가 없는 그림이라 마커와 경로를 그리지 않는다', async () => {
    render(<SecureHttpOnlyDiagram />)
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      expect(svg().querySelector('[data-path], path, marker')).toBeNull()
    }
  })

  it(`모든 rect가 ${viewBox[2]}×${viewBox[3]} 안에 있고 라벨·곁말·그룹 라벨이 자리에 들어간다`, async () => {
    render(<SecureHttpOnlyDiagram />)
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
    // 세 그룹 박스는 겹치지 않고 Set-Cookie 줄 → 요청 → 스크립트 차례로 위에서 아래로 쌓인다.
    for (let i = 0; i < groupIds.length; i += 1) {
      for (const other of groupIds.slice(i + 1)) expect(overlaps(groupBox(groupIds[i]), groupBox(other)), `${groupIds[i]} ↔ ${other}`).toBe(false)
    }
    expect(groupBox('set').y + groupBox('set').height).toBeLessThanOrEqual(groupBox('requests').y)
    expect(groupBox('requests').y + groupBox('requests').height).toBeLessThanOrEqual(groupBox('page').y)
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
        const box = noteBox(id)
        expect(contains(groupBox(noteGroup[id]), box), id).toBe(true)
        noteTexts.push(box)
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
    }
    for (let i = 0; i < texts.length; i += 1) {
      for (const other of texts.slice(i + 1)) expect(overlaps(texts[i], other), `${texts[i].id} ↔ ${other.id}`).toBe(false)
    }
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"], [fill^="#"], [stroke^="#"]')).toBeNull()
  })

  it('헤더 줄의 칸은 빈틈없이 이어지고, 이어 읽으면 본문의 Set-Cookie 줄이 된다', () => {
    render(<SecureHttpOnlyDiagram />)
    for (let i = 1; i < headerCells.length; i += 1) {
      const previous = nodeBox(headerCells[i - 1])
      const current = nodeBox(headerCells[i])
      // 같은 줄이면 바로 오른쪽에 붙고, 넘기면 쌍반점 뒤에서 바로 아랫줄로 간다.
      const sameLine = current.y === previous.y && current.x === previous.x + previous.width
      const nextLine = current.y === previous.y + 32 && label(headerCells[i - 1]) === ';'
      expect(sameLine || nextLine, headerCells[i]).toBe(true)
    }
    const joined = headerCells.map(label).reduce((text, cell) => (text.endsWith(':') || text.endsWith(';') ? `${text} ${cell}` : `${text}${cell}`))
    expect(joined).toBe(headerLine)
    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    expect(body).toContain(`\`${headerLine}\``)
  })

  // 요점: Secure 시나리오에서는 Secure 칸이, HttpOnly 시나리오에서는 HttpOnly 칸이 밝고 다른 속성 칸은 흐리다.
  // 쿠키 칸은 https 요청과 스크립트가 보낸 요청에만 붙고, 같은 서버로 가는 http 요청 곁에는 쿠키 칸이 없이 「실리지 않음」이 놓인다.
  // HttpOnly 시나리오에서 스크립트는 쿠키를 보지 못하지만(곁말), 스크립트가 보낸 요청에 붙은 쿠키 칸은 밝게 보인다 — 요청에는 실린다(L23).
  it('Secure는 http 요청에 쿠키를 싣지 않고, HttpOnly는 스크립트에게 쿠키를 숨기되 요청에는 싣는다', async () => {
    render(<SecureHttpOnlyDiagram />)
    const cookie = label('set-pair')
    const cookieName = cookie.split('=')[0]
    // 쿠키 칸은 맡긴 쿠키와 같은 이름=값이고, 실리는 요청 바로 옆에만 붙는다.
    const cookieCells = nodeIds.filter((id) => label(id) === cookie && id !== 'set-pair')
    expect(cookieCells.sort()).toEqual(['https-cookie', 'script-cookie'])
    for (const [request, cell] of Object.entries(requestCookie)) {
      if (cell) expect(attached(request, cell), request).toBe(true)
      else for (const other of cookieCells) expect(attached(request, other), `${request} ↔ ${other}`).toBe(false)
    }
    // 두 요청은 같은 서버로 가고, 하나는 https, 다른 하나는 http 주소다.
    expect(label('https-request').startsWith('https://')).toBe(true)
    expect(label('http-request').startsWith('http://')).toBe(true)
    const host = label('https-request').replace(/^https:\/\//u, '')
    expect(label('http-request').replace(/^http:\/\//u, '')).toBe(host)
    expect(groupLabels.requests).toContain(host)
    expect(groupLabels.set).toContain('HTTPS')

    await select('Secure')
    expect(isBright('set-secure')).toBe(true)
    expect(isBright('set-httponly')).toBe(false)
    expect(isBright('http-request')).toBe(true)
    expect(isBright('https-cookie')).toBe(true)
    expect(shownNotes()).toEqual(['http-none'])
    expect(besideOrBelow(noteBox('http-none'), nodeBox('http-request'))).toBe(true)
    expect(besideOrBelow(noteBox('http-none'), nodeBox('https-request'))).toBe(false)

    await select('HttpOnly')
    expect(isBright('set-httponly')).toBe(true)
    expect(isBright('set-secure')).toBe(false)
    expect(isBright('script-read')).toBe(true)
    expect(isBright('script-cookie')).toBe(true)
    expect(attached('script-request', 'script-cookie')).toBe(true)
    expect(shownNotes()).toEqual(['script-hidden'])
    expect(noteLabels['script-hidden'].startsWith(cookieName)).toBe(true)
    expect(besideOrBelow(noteBox('script-hidden'), nodeBox('script-read'))).toBe(true)
    expect(besideOrBelow(noteBox('script-hidden'), nodeBox('script-request'))).toBe(false)

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      '응답에 헤더 줄 `Set-Cookie: sid=a1b2c3; Secure; HttpOnly`를 싣는다',
      '사용자 A가 `https://www.example.com/my/orders`를 열면',
      '`Cookie` 헤더 줄에 `sid=a1b2c3`을 싣는다',
      '`http://www.example.com/my/orders`로 열면, 브라우저는 암호화하지 않은 연결로 가는 이 요청에는 `sid=a1b2c3`을 싣지 않는다',
      '쿠키를 읽으려는 스크립트',
      '돌려받는 쿠키 가운데 `sid`는 보이지 않는다',
      '브라우저는 스크립트가 보낸 이 요청에도 `sid=a1b2c3`을 싣는다',
      '`HttpOnly`는 XSS가 일어났을 때 쿠키를 빼앗기는 피해를 줄인다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('SecureHttpOnlyDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<SecureHttpOnlyDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 340')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('HttpOnly')
      const tallNotes = shownNotes()
      const tallBright = nodeIds.filter(isBright)
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 260')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: 'HttpOnly' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownNotes()).toEqual(tallNotes)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)

      await select('Secure')
      change(false)
      expect(screen.getByRole('button', { name: 'Secure' })).toHaveAttribute('aria-pressed', 'true')
      expect(nodeIds.filter(isBright)).toEqual(expectedScenarios[0].nodes)
    })
  })

  it('두 번 렌더해도 두 도식이 서로의 선택을 건드리지 않는다', async () => {
    render(<><SecureHttpOnlyDiagram /><SecureHttpOnlyDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    expect(figures).toHaveLength(2)
    await act(async () => { await userEvent.click(within(figures[0]).getByRole('button', { name: 'Secure' })) })
    expect(within(figures[0]).getByRole('button', { name: 'Secure' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(figures[1]).getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<SecureHttpOnlyDiagram />)
    const text = visualsByTopicId[topicId].diagrams['secure-httponly']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(secureHttpOnlyScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
    expect(text.nodes).toEqual(labels)
    expect(text.groups).toEqual(groupLabels)
    expect(text.notes).toEqual(noteLabels)
    expect(Object.keys(noteLabels)).toEqual(expectedScenarios.flatMap(({ notes }) => notes))
    expect(Object.keys(noteOwner)).toEqual(Object.keys(noteLabels))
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
      const scenario = secureHttpOnlyScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual([])
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 Secure와 HttpOnly 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
