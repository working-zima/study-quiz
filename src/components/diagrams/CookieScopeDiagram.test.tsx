import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { CookieScopeDiagram, cookieScopeScenarios } from './CookieScopeDiagram'

const topicId = 'http-cookie'
const anchorConceptId = `${topicId}.cookie-domain-path`
// 위에는 www.example.com이 보낸 Set-Cookie 줄을 칸으로 나눠 놓고, 아래에는 브라우저가 보내는 요청 셋을 서버 이름 칸과 경로 칸으로 나눠 놓는다.
// 쿠키가 실리는 요청에만 경로 칸 뒤에 쿠키 lang=ko를 붙인다.
const labels: Record<string, string> = {
  'set-name': 'Set-Cookie:',
  'set-pair': 'lang=ko',
  'set-semi1': ';',
  'set-domain': 'Domain=example.com',
  'set-semi2': ';',
  'set-path': 'Path=/docs',
  'shop-host': 'shop.example.com',
  'shop-path': '/docs/guide',
  'shop-cookie': 'lang=ko',
  'org-host': 'www.example.org',
  'org-path': '/docs/guide',
  'blog-host': 'www.example.com',
  'blog-path': '/blog',
}
const groupLabels: Record<string, string> = {
  set: 'www.example.com이 보낸 응답의 Set-Cookie 줄',
  requests: '브라우저가 보내는 요청',
}
const noteLabels: Record<string, string> = {
  'shop-yes': '실림',
  'org-no': '실리지 않음 — 도메인',
  'blog-no': '실리지 않음 — 경로',
}
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const nodeGroup = (id: string) => (id.startsWith('set-') ? 'set' : 'requests')
const noteGroup: Record<string, string> = {
  'shop-yes': 'requests',
  'org-no': 'requests',
  'blog-no': 'requests',
}
// Set-Cookie 줄을 이루는 칸. 왼쪽부터 차례로 빈틈없이 잇고, 한 줄에 들지 않으면 쌍반점 뒤에서 아랫줄로 넘긴다.
const headerCells = ['set-name', 'set-pair', 'set-semi1', 'set-domain', 'set-semi2', 'set-path']
const headerLine = 'Set-Cookie: lang=ko; Domain=example.com; Path=/docs'
// 요청 하나를 이루는 칸 — 서버 이름, 경로, (실린다면) 쿠키.
const requestRows: Record<string, string[]> = {
  shop: ['shop-host', 'shop-path', 'shop-cookie'],
  org: ['org-host', 'org-path'],
  blog: ['blog-host', 'blog-path'],
}
const noteRow: Record<string, string> = {
  'shop-yes': 'shop',
  'org-no': 'org',
  'blog-no': 'blog',
}

const question = '이 쿠키는 어느 요청에 실릴까?'
const figureName = '서버 www.example.com이 Set-Cookie 줄로 쿠키 lang=ko를 Domain=example.com, Path=/docs와 함께 맡겼을 때, 브라우저가 shop.example.com의 /docs/guide로 가는 요청에는 이 쿠키를 싣고, www.example.org의 /docs/guide와 www.example.com의 /blog로 가는 요청에는 싣지 않는 것을 보이는 도식'
const svgName = '위에 Set-Cookie: lang=ko; Domain=example.com; Path=/docs 줄을 칸으로 나눠 놓고, 아래에 브라우저가 보내는 요청 셋을 서버 이름 칸과 경로 칸으로 나눠 놓았으며, shop.example.com의 /docs/guide로 가는 요청에만 쿠키 lang=ko를 붙인 그림'
const idleCaption = '서버 www.example.com이 쿠키 lang=ko를 Domain=example.com과 Path=/docs를 적어 맡겼다. 그 아래는 브라우저가 보내는 요청 셋이고, 요청마다 왼쪽 칸은 요청이 가는 서버의 이름, 오른쪽 칸은 경로다. 버튼을 고르면 두 범위가 저마다 어느 요청을 가르는지 볼 수 있다.'
const legend = '요청의 경로 칸에 붙여 놓은 lang=ko는 그 요청에 함께 실린 쿠키다. 헤더 줄은 헤더 이름, 쿠키의 이름=값, 쌍반점, 속성을 칸으로 나눴다.'
const expectedScenarios = [
  {
    id: 'domain', label: 'Domain',
    nodes: ['set-name', 'set-pair', 'set-domain', 'shop-host', 'shop-path', 'shop-cookie', 'org-host', 'org-path'],
    notes: ['shop-yes', 'org-no'],
    caption: 'Domain=example.com이면 쿠키는 example.com과 그 서브 도메인으로 가는 요청에 실린다. 서브 도메인인 shop.example.com으로 가는 요청에는 실리지만, 다른 사이트의 서버 www.example.org로 가는 요청에는 같은 경로 /docs/guide라도 실리지 않는다.',
  },
  {
    id: 'path', label: 'Path',
    nodes: ['set-name', 'set-pair', 'set-path', 'shop-host', 'shop-path', 'shop-cookie', 'blog-host', 'blog-path'],
    notes: ['shop-yes', 'blog-no'],
    caption: 'Path=/docs이면 쿠키는 /docs와 그 아래 경로로 가는 요청에 실린다. /docs 아래인 /docs/guide로 가는 요청에는 실리지만, 쿠키를 맡긴 www.example.com으로 가더라도 경로가 /blog인 요청에는 실리지 않는다.',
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

// 요청 한 줄이 차지하는 상자.
function rowBox(row: string): SvgBox {
  const boxes = requestRows[row].map(nodeBox)
  const left = Math.min(...boxes.map(({ x }) => x))
  const right = Math.max(...boxes.map(({ x, width }) => x + width))
  return { id: row, x: left, y: boxes[0].y, width: right - left, height: 32 }
}

// 곁말과 가장 가까운 요청 줄(세로 가운데끼리의 거리).
function nearestRow(note: SvgBox) {
  const center = note.y + note.height / 2
  return Object.keys(requestRows)
    .map((row) => ({ row, distance: Math.abs(rowBox(row).y + 16 - center) }))
    .sort((a, b) => a.distance - b.distance)[0].row
}

// RFC 6265 §5.1.3·§5.1.4의 맞춤 규칙. 서버 이름은 Domain 값과 같거나 「.값」으로 끝나야 하고,
// 경로는 Path 값과 같거나, Path 값으로 시작하면서 그 값이 /로 끝나거나 바로 뒤 글자가 /여야 한다.
const domainMatches = (host: string, domain: string) => host === domain || host.endsWith(`.${domain}`)
const pathMatches = (path: string, cookiePath: string) => path === cookiePath
  || (path.startsWith(cookiePath) && (cookiePath.endsWith('/') || path[cookiePath.length] === '/'))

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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 232] : [0, 0, 280, 306]

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<CookieScopeDiagram />)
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
    const { container } = render(<CookieScopeDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownNotes()).toEqual([])
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 노드·곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<CookieScopeDiagram />)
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
    render(<CookieScopeDiagram />)
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      expect(svg().querySelector('[data-path], path, marker')).toBeNull()
    }
  })

  it(`모든 rect가 ${viewBox[2]}×${viewBox[3]} 안에 있고 라벨·곁말·그룹 라벨이 자리에 들어간다`, async () => {
    render(<CookieScopeDiagram />)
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
    // Set-Cookie 줄은 요청들 위에 있고, 두 그룹 박스는 겹치지 않는다.
    expect(overlaps(groupBox('set'), groupBox('requests'))).toBe(false)
    expect(groupBox('set').y + groupBox('set').height).toBeLessThanOrEqual(groupBox('requests').y)
    const groupTexts = groupIds.map((id) => {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      return box
    })
    // 곁말은 시나리오에서만 보이므로 시나리오를 차례로 골라 잰다. 두 시나리오에 함께 쓰는 곁말은 한 번만 잰다.
    const noteTexts: SvgBox[] = []
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      for (const id of scenario.notes.filter((item) => !noteTexts.some((box) => box.id === item))) {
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
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  it('헤더 줄의 칸은 빈틈없이 이어지고, 이어 읽으면 본문의 Set-Cookie 줄이 된다', () => {
    render(<CookieScopeDiagram />)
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
    // 요청마다 칸은 같은 높이에서 빈틈없이 이어지고, 요청은 위에서 아래로 쌓인다.
    for (const cells of Object.values(requestRows)) {
      for (let i = 1; i < cells.length; i += 1) {
        expect(nodeBox(cells[i]).y, cells[i]).toBe(nodeBox(cells[0]).y)
        expect(nodeBox(cells[i]).x, cells[i]).toBe(nodeBox(cells[i - 1]).x + nodeBox(cells[i - 1]).width)
      }
    }
    expect(rowBox('shop').y).toBeLessThan(rowBox('org').y)
    expect(rowBox('org').y).toBeLessThan(rowBox('blog').y)
    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    expect(body).toContain(`\`${headerLine}\``)
  })

  // 요점: 쿠키가 붙은 요청은 Domain과 Path가 모두 맞는 요청 하나뿐이다. 「실림」 곁말은 시나리오마다 그 요청 하나에 붙고,
  // 「실리지 않음」 곁말이 붙은 요청에는 쿠키 칸이 없으며, 그 까닭(도메인·경로)은 RFC 6265의 맞춤 규칙으로 따진 결과와 같다.
  // Domain 시나리오에서는 Path 칸이, Path 시나리오에서는 Domain 칸이 흐리다.
  it('두 범위가 모두 맞는 요청에만 쿠키가 실리고, 실리지 않는 까닭이 맞춤 규칙과 같다', async () => {
    render(<CookieScopeDiagram />)
    const domain = label('set-domain').replace(/^Domain=/u, '')
    const cookiePath = label('set-path').replace(/^Path=/u, '')
    const cookie = label('set-pair')
    const verdict = (row: string) => {
      const [host, path] = requestRows[row].map(label)
      return { domain: domainMatches(host, domain), path: pathMatches(path, cookiePath) }
    }
    // 맞춤 규칙으로 따지면 shop만 실리고, org는 도메인이, blog는 경로가 맞지 않는다.
    expect(verdict('shop')).toEqual({ domain: true, path: true })
    expect(verdict('org')).toEqual({ domain: false, path: true })
    expect(verdict('blog')).toEqual({ domain: true, path: false })
    for (const row of Object.keys(requestRows)) {
      const { domain: domainOk, path: pathOk } = verdict(row)
      const hasCookie = requestRows[row].some((id) => label(id) === cookie)
      expect(hasCookie, row).toBe(domainOk && pathOk)
    }
    // 쿠키를 맡긴 서버도 Domain 값과 맞아, 브라우저가 이 쿠키를 받아들인다.
    expect(domainMatches(groupLabels.set.split('이 ')[0], domain)).toBe(true)

    await select('Domain')
    expect(isBright('set-domain')).toBe(true)
    expect(isBright('set-path')).toBe(false)
    await select('Path')
    expect(isBright('set-path')).toBe(true)
    expect(isBright('set-domain')).toBe(false)

    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      const carried = shownNotes().filter((id) => noteLabels[id] === '실림')
      expect(carried, scenario.id).toHaveLength(1)
      expect(nearestRow(noteBox(carried[0]))).toBe('shop')
      for (const id of shownNotes().filter((item) => noteLabels[item].startsWith('실리지 않음'))) {
        const row = nearestRow(noteBox(id))
        expect(row, id).toBe(noteRow[id])
        expect(requestRows[row].some((cell) => label(cell) === cookie), id).toBe(false)
        const { domain: domainOk } = verdict(row)
        expect(noteLabels[id].endsWith(domainOk ? '경로' : '도메인'), id).toBe(true)
        for (const cell of requestRows[row]) expect(isBright(cell), cell).toBe(true)
      }
    }

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      '`Domain=example.com`이면 브라우저는 `example.com` 자체로 가는 요청과, 그 서브 도메인인 `www.example.com`·`shop.example.com`으로 가는 요청에 쿠키를 싣는다',
      '`Path=/docs`이면 브라우저는 `/docs`와 그 아래 경로인 `/docs/guide`로 가는 요청에는 쿠키를 싣고, `/blog`로 가는 요청에는 싣지 않는다',
      '브라우저가 서버 `shop.example.com`에 경로 `/docs/guide`를 요청할 때는, 서버 이름이 `example.com`의 서브 도메인이고 경로가 `/docs` 아래라서 요청의 `Cookie` 줄에 `lang=ko`를 싣는다',
      '다른 사이트의 서버 `www.example.org`에 같은 경로 `/docs/guide`를 요청할 때는, 경로는 맞아도 서버 이름이 `example.com`과 맞지 않아 싣지 않는다',
      '쿠키를 맡긴 `www.example.com`에 경로 `/blog`를 요청할 때는, 서버 이름은 맞아도 경로가 `/docs` 아래가 아니라서 싣지 않는다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('CookieScopeDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<CookieScopeDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 306')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('Path')
      const tallNotes = shownNotes()
      const tallBright = nodeIds.filter(isBright)
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 232')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: 'Path' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(shownNotes()).toEqual(tallNotes)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)

      await select('Domain')
      change(false)
      expect(screen.getByRole('button', { name: 'Domain' })).toHaveAttribute('aria-pressed', 'true')
      expect(nodeIds.filter(isBright)).toEqual(expectedScenarios[0].nodes)
    })
  })

  it('두 번 렌더해도 두 도식이 서로의 선택을 건드리지 않는다', async () => {
    render(<><CookieScopeDiagram /><CookieScopeDiagram /></>)
    const figures = screen.getAllByRole('figure', { name: figureName })
    expect(figures).toHaveLength(2)
    await act(async () => { await userEvent.click(within(figures[0]).getByRole('button', { name: 'Domain' })) })
    expect(within(figures[0]).getByRole('button', { name: 'Domain' })).toHaveAttribute('aria-pressed', 'true')
    expect(within(figures[1]).getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<CookieScopeDiagram />)
    const text = visualsByTopicId[topicId].diagrams['cookie-scope']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(cookieScopeScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = cookieScopeScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual([])
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 쿠키의 Domain과 Path 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
