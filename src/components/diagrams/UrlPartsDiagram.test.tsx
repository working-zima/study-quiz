import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { UrlPartsDiagram, urlPartsScenarios } from './UrlPartsDiagram'

const topicId = 'uri-web-server'
const anchorConceptId = `${topicId}.url-structure`
const url = 'https://www.example.com:8443/docs/guide?lang=ko&page=2#install'
// 칸은 URL을 앞에서부터 나눈 차례대로 둔다. 구분 글자 칸(://·?·#)에는 이름이 붙지 않는다.
const cellLabels: Record<string, string> = {
  'scheme': 'https',
  'scheme-sep': '://',
  'authority': 'www.example.com:8443',
  'path': '/docs/guide',
  'query-sep': '?',
  'query': 'lang=ko&page=2',
  'fragment-sep': '#',
  'fragment': 'install',
}
const nameLabels: Record<string, string> = {
  'scheme-name': '스킴',
  'authority-name': 'authority',
  'path-name': '경로',
  'query-name': '쿼리',
  'fragment-name': '프래그먼트',
}
// 이름 상자마다 그 이름이 붙는 칸.
const nameOf: Record<string, string> = {
  'scheme-name': 'scheme',
  'authority-name': 'authority',
  'path-name': 'path',
  'query-name': 'query',
  'fragment-name': 'fragment',
}
const labels = { ...cellLabels, ...nameLabels }
const cellIds = Object.keys(cellLabels)
const nameIds = Object.keys(nameLabels)
const nodeIds = Object.keys(labels)

const question = 'URL은 어떤 부분으로 나뉠까?'
const figureName = 'URL 하나를 부분마다 칸으로 나눠 차례대로 잇고, 칸마다 그 부분의 이름을 붙인 도식'
const svgName = 'https, ://, www.example.com:8443, /docs/guide, ?, lang=ko&page=2, #, install을 칸으로 이어 놓고, 칸 아래에 스킴·authority·경로·쿼리·프래그먼트라는 이름을 붙인 그림'
const idleCaption = '칸을 차례대로 이으면 URL https://www.example.com:8443/docs/guide?lang=ko&page=2#install 하나가 된다. 버튼을 고르면 앞부분과 뒷부분이 저마다 무엇을 정하는지 볼 수 있다.'
const legend = '위쪽 칸들은 URL을 부분마다 나눈 것이고, 칸 바로 아래 상자는 그 부분의 이름이다. 이름이 붙지 않은 좁은 칸은 부분 사이를 가르는 구분 글자다.'
const expectedScenarios = [
  {
    id: 'server', label: '어느 서버로',
    nodes: ['scheme', 'scheme-sep', 'authority', 'scheme-name', 'authority-name'], paths: [] as string[],
    caption: '앞부분은 스킴 https와 authority www.example.com:8443이다. 스킴은 URL의 나머지를 어떤 규칙으로 읽을지 정하고, authority는 자원을 가진 서버가 어느 컴퓨터인지와 그 안의 몇 번 포트인지 적는다. 둘이 함께 어떤 규칙으로 어느 서버에 닿을지 정한다.',
  },
  {
    id: 'resource', label: '서버 안의 무엇을',
    nodes: ['path', 'query-sep', 'query', 'fragment-sep', 'fragment', 'path-name', 'query-name', 'fragment-name'], paths: [] as string[],
    caption: '뒷부분은 경로 /docs/guide, 쿼리 lang=ko&page=2, 프래그먼트 install이다. 경로와 쿼리는 그 서버 안에서 어느 자원인지 가리키고, 프래그먼트는 받은 자원 안의 한 부분을 가리킨다. 구분 글자 ?와 #는 쿼리와 프래그먼트가 시작되는 곳을 알린다.',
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
const label = (id: string) => svg().querySelector(`[data-node="${id}"] text`)!.textContent!
const isBright = (id: string) => svg().querySelector(`[data-node="${id}"]`)!.getAttribute('opacity') === '1'

function overlaps(a: SvgBox, b: SvgBox) {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height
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

// 칸을 읽는 차례: 위 줄부터, 같은 줄 안에서는 왼쪽부터.
function readingOrder(ids: string[]) {
  return [...ids].sort((a, b) => nodeBox(a).y - nodeBox(b).y || nodeBox(a).x - nodeBox(b).x)
}

function layoutTests(wide: boolean) {
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 184] : [0, 0, 280, 272]

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<UrlPartsDiagram />)
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(svg()).toHaveAttribute('viewBox', viewBox.join(' '))
    expect(svg().parentElement).toHaveAttribute('class', wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0')
    const title = screen.getByText(question)
    expect(title.tagName).toBe('P')
    expect(title).toHaveClass('text-sm', 'text-title')
    expect(title.compareDocumentPosition(screen.getByRole('button', { name: '전체' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('처음에는 노드가 모두 선명하고 화살표 없이 선택 안내가 나온다', () => {
    const { container } = render(<UrlPartsDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    expect(svg().querySelectorAll('path')).toHaveLength(0)
    expect(svg().querySelector('marker')).toBeNull()
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 지정한 칸과 이름만 선명하고 화살표는 없다', async (scenario) => {
    const { container } = render(<UrlPartsDiagram />)
    await select(scenario.label)
    for (const id of nodeIds) expect(svg().querySelector(`[data-node="${id}"]`), id).toHaveAttribute('opacity', scenario.nodes.includes(id) ? '1' : '0.25')
    expect(svg().querySelectorAll('[data-path]')).toHaveLength(0)
    expect(container.querySelector('figcaption')!.textContent).toBe(scenario.caption)
    expect(container.querySelector('figcaption')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('button', { name: scenario.label })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'false')
  })

  it(`모든 rect가 ${viewBox[2]}×${viewBox[3]} 안에 있고 라벨이 자리에 들어가며 상자끼리 겹치지 않는다`, () => {
    render(<UrlPartsDiagram />)
    const boxes = Array.from(svg().querySelectorAll('rect'), (rect) => readBox(rect))
    expect(boxes).toHaveLength(nodeIds.length)
    expect(boxesOutsideViewBox(boxes, viewBox)).toEqual([])
    for (const id of nodeIds) {
      expect(label(id)).toBe(labels[id])
      expect(svg().querySelector(`[data-node="${id}"] text`)).toHaveAttribute('font-size', '10')
      expect(nodeBox(id).height).toBe(32)
      expect(svg().querySelector(`[data-node="${id}"] rect`)).toHaveClass('stroke-disabled')
      expect(estimateTextWidth(label(id), 10) * 1.15 + 12, id).toBeLessThanOrEqual(nodeBox(id).width)
      for (const other of nodeIds.filter((item) => item !== id)) expect(overlaps(nodeBox(id), nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
    }
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  // 요점: 칸을 읽는 차례대로 이으면 예시 URL과 글자 하나까지 같다. 같은 줄의 칸은 틈 없이 붙어 있고, 줄은 부분의 경계에서만 바뀐다.
  // 이름 상자는 그 부분의 칸 바로 아래에 놓인다. 두 시나리오는 겹치지 않고, 합치면 노드 전부다.
  it('칸을 차례대로 이으면 예시 URL이 되고, 이름은 제 칸 바로 아래에 있으며, 두 시나리오가 칸을 앞뒤로 나눈다', async () => {
    render(<UrlPartsDiagram />)
    const order = readingOrder(cellIds)
    expect(order).toEqual(cellIds)
    expect(order.map(label).join('')).toBe(url)
    for (let i = 1; i < order.length; i += 1) {
      const before = nodeBox(order[i - 1])
      const after = nodeBox(order[i])
      if (after.y === before.y) expect(after.x, `${order[i - 1]} → ${order[i]}`).toBe(before.x + before.width)
      else expect(after.y, `${order[i - 1]} → ${order[i]}`).toBeGreaterThan(before.y)
    }
    // 줄이 바뀌는 곳은 authority와 경로 사이(앞부분과 뒷부분의 경계)를 거친다.
    expect(nodeBox('path').y).toBeGreaterThan(nodeBox('authority').y)
    expect(nodeBox('scheme-sep').y).toBe(nodeBox('scheme').y)
    expect(nodeBox('authority').y).toBe(nodeBox('scheme').y)
    for (const id of nameIds) {
      const name = nodeBox(id)
      const cell = nodeBox(nameOf[id])
      const center = name.x + name.width / 2
      expect(center, id).toBeGreaterThanOrEqual(cell.x)
      expect(center, id).toBeLessThanOrEqual(cell.x + cell.width)
      expect(name.y, id).toBeGreaterThan(cell.y + cell.height)
      expect(name.y - (cell.y + cell.height), id).toBeLessThanOrEqual(8)
    }

    const sets = expectedScenarios.map((scenario) => new Set(scenario.nodes))
    expect([...sets[0]].filter((id) => sets[1].has(id))).toEqual([])
    expect(new Set([...sets[0], ...sets[1]])).toEqual(new Set(nodeIds))
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      expect(nodeIds.filter(isBright), scenario.id).toEqual(nodeIds.filter((id) => scenario.nodes.includes(id)))
    }

    const concept = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!
    const body = concept.paragraphs.join('\n')
    expect(body).toContain(`\`${url}\``)
    expect(body).toContain('맨 앞에서 쌍점 앞까지인 `https`다')
    expect(body).toContain('`/`·`?`·`#` 앞까지인 `www.example.com:8443`이다')
    expect(body).toContain('`?` 앞까지인 `/docs/guide`다')
    expect(body).toContain('`#` 앞까지인 `lang=ko&page=2`다')
    expect(body).toContain('URL 끝까지인 `install`이다')
  })
}

describe('UrlPartsDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드 id 집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<UrlPartsDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 272')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      await select('서버 안의 무엇을')
      const tallBright = nodeIds.filter(isBright)
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 184')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(screen.getByRole('button', { name: '서버 안의 무엇을' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)
    })
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<UrlPartsDiagram />)
    const text = visualsByTopicId[topicId].diagrams['url-parts']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(urlPartsScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
    expect(text.nodes).toEqual(labels)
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
      const scenario = urlPartsScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual(expected.paths)
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 URL의 구조 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
    const concept = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!
    render(<ConceptList concepts={[concept]} headingLevel={headingLevel} />)
    const figure = screen.getByRole('figure', { name: figureName })
    expect(figure.closest('article')).toHaveAttribute('id', concept.id)
    expect(figure.previousElementSibling?.textContent).toBe(concept.paragraphs.map(stripListMarker).join('').replace(/\*\*|`/gu, ''))
    expect(figure.closest('article')!.lastElementChild).toBe(figure)
    expect(screen.getAllByRole('figure')).toEqual([figure])
  })
})
