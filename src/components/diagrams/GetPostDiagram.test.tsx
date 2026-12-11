import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { GetPostDiagram, getPostScenarios } from './GetPostDiagram'

const topicId = 'http-messages'
const anchorConceptId = `${topicId}.get-post`
// 상자 하나가 요청 메시지의 한 줄이고, 첫 줄인 요청줄은 칸마다 나눠 그린다. GET의 요청 대상은 경로·?·쿼리 세 칸이다.
const labels: Record<string, string> = {
  'get-method': 'GET',
  'get-path': '/search',
  'get-mark': '?',
  'get-query': 'q=network',
  'get-version': 'HTTP/1.1',
  'get-host': 'Host: www.example.com',
  'get-empty': '빈 줄',
  'post-method': 'POST',
  'post-target': '/orders',
  'post-version': 'HTTP/1.1',
  'post-host': 'Host: www.example.com',
  'post-empty': '빈 줄',
  'post-body': '주문 내용',
}
const groupLabels: Record<string, string> = { get: 'GET 요청', post: 'POST 요청' }
// 「본문 없음」은 늘 보이고 GET의 빈 줄 상자를 따라 흐려진다. 나머지 둘은 자기 시나리오에서만 보인다.
const noteLabels: Record<string, string> = {
  'query-note': '조건을 실은 쿼리',
  'no-body': '본문 없음',
  'body-note': '데이터를 실은 본문',
}
const noteOwner: Record<string, string> = { 'query-note': 'get-query', 'no-body': 'get-empty', 'body-note': 'post-body' }
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const rows: Record<string, string[][]> = {
  get: [['get-method', 'get-path', 'get-mark', 'get-query', 'get-version'], ['get-host'], ['get-empty']],
  post: [['post-method', 'post-target', 'post-version'], ['post-host'], ['post-empty'], ['post-body']],
}
const members: Record<string, string[]> = { get: rows.get.flat(), post: rows.post.flat() }

const question = '보낼 데이터는 요청의 어디에 실릴까?'
const figureName = '브라우저가 보내는 GET 요청과 POST 요청 메시지를 줄마다 나눠 쌓아, 보낼 데이터가 어느 자리에 실리는지 견주는 도식'
const svgName = 'GET 요청 박스 안에 GET, /search, ?, q=network, HTTP/1.1과 Host: www.example.com, 빈 줄을, POST 요청 박스 안에 POST, /orders, HTTP/1.1과 Host: www.example.com, 빈 줄, 주문 내용을 위에서 아래로 쌓은 그림'
const idleCaption = '브라우저가 www.example.com에 보내는 GET 요청과 POST 요청을 줄마다 나눠 위에서부터 차례대로 쌓았다. 버튼을 고르면 두 요청이 보낼 데이터를 메시지의 어느 자리에 싣는지 볼 수 있다.'
const legend = '상자 하나가 메시지의 한 줄이고, 본문은 상자 하나로 묶어 그렸다. 첫 줄인 요청줄은 칸마다 나눠 그렸고, 빈 줄 상자는 아무 글자도 없는 줄이다.'
const expectedScenarios = [
  {
    id: 'get', label: 'GET',
    nodes: members.get,
    notes: ['query-note'],
    caption: 'GET 요청은 찾을 조건을 요청 대상의 ? 뒤 쿼리 q=network에 실어 요청줄에 적는다. 조건이 이미 요청줄에 실렸으므로 본문 없이 빈 줄에서 메시지가 끝난다.',
  },
  {
    id: 'post', label: 'POST',
    nodes: members.post,
    notes: ['body-note'],
    caption: 'POST 요청은 요청 대상 /orders에 쿼리를 붙이지 않고, 처리해 달라는 주문 내용을 빈 줄 다음의 본문에 싣는다. 서버는 받은 주문 내용으로 새 주문을 만든다.',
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
const note = (id: string) => svg().querySelector(`[data-note="${id}"]`)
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 362] : [0, 0, 280, 362]

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<GetPostDiagram />)
    expect(screen.getAllByRole('img')).toHaveLength(1)
    expect(svg()).toHaveAttribute('viewBox', viewBox.join(' '))
    expect(svg().parentElement).toHaveAttribute('class', wide ? 'w-full' : '-mx-4 w-full max-w-[380px] max-sm:w-[calc(100%+2rem)] sm:mx-0')
    const title = screen.getByText(question)
    expect(title.tagName).toBe('P')
    expect(title).toHaveClass('text-sm', 'text-title')
    expect(title.compareDocumentPosition(screen.getByRole('button', { name: '전체' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('처음에는 노드가 모두 선명하고, 화살표와 시나리오 곁말 없이 「본문 없음」만 보이며 선택 안내가 나온다', () => {
    const { container } = render(<GetPostDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownNotes()).toEqual(['no-body'])
    expect(note('no-body')!.textContent).toBe(noteLabels['no-body'])
    expect(note('no-body')).toHaveAttribute('opacity', '1')
    expect(svg().querySelectorAll('path')).toHaveLength(0)
    expect(svg().querySelector('marker')).toBeNull()
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 그 요청의 줄과 곁말만 선명하고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<GetPostDiagram />)
    await select(scenario.label)
    for (const id of nodeIds) expect(svg().querySelector(`[data-node="${id}"]`), id).toHaveAttribute('opacity', scenario.nodes.includes(id) ? '1' : '0.25')
    expect(shownNotes()).toEqual(['no-body', ...scenario.notes])
    for (const id of shownNotes()) {
      expect(note(id)!.textContent).toBe(noteLabels[id])
      expect(note(id), id).toHaveAttribute('opacity', scenario.nodes.includes(noteOwner[id]) ? '1' : '0.25')
    }
    expect(svg().querySelectorAll('[data-path]')).toHaveLength(0)
    for (const id of groupIds) expect(svg().querySelector(`[data-group="${id}"]`)!.closest('[opacity]'), id).toBeNull()
    expect(container.querySelector('figcaption')!.textContent).toBe(scenario.caption)
    expect(container.querySelector('figcaption')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('button', { name: scenario.label })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'false')
  })

  it(`모든 rect가 ${viewBox[2]}×${viewBox[3]} 안에 있고 라벨·곁말·그룹 라벨이 자리에 들어간다`, async () => {
    render(<GetPostDiagram />)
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
    expect(overlaps(groupBox('get'), groupBox('post'))).toBe(false)
    const groupTexts = groupIds.map((id) => {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      return box
    })
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      // 곁말은 자기 상자와 같은 메시지 박스 안에 놓이고, 위아래로 겹쳐 놓인 상자와는 4 이상 떨어진다.
      const noteTexts = shownNotes().map((id) => {
        const element = note(id)!
        expect(element).toHaveAttribute('font-size', '9')
        expect(element).toHaveClass('fill-muted')
        const box = textBox(element, id)
        const group = groupIds.find((item) => members[item].includes(noteOwner[id]))!
        expect(contains(groupBox(group), box), `${id} ⊂ ${group}`).toBe(true)
        for (const node of nodeIds) {
          const other = nodeBox(node)
          const sideBySide = box.x + box.width <= other.x || other.x + other.width <= box.x
          if (!sideBySide) expect(box.y >= other.y + other.height + 4 || box.y + box.height + 4 <= other.y, `${id} ↔ ${node}`).toBe(true)
        }
        return box
      })
      const texts = [...noteTexts, ...groupTexts]
      for (const box of texts) {
        expect(box.x, box.id).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width, box.id).toBeLessThanOrEqual(viewBox[2])
        expect(box.y, box.id).toBeGreaterThanOrEqual(0)
        expect(box.y + box.height, box.id).toBeLessThanOrEqual(viewBox[3])
        for (const id of nodeIds) expect(overlaps(box, nodeBox(id)), `${box.id} ↔ ${id}`).toBe(false)
      }
      for (let i = 0; i < texts.length; i += 1) {
        for (const other of texts.slice(i + 1)) expect(overlaps(texts[i], other), `${texts[i].id} ↔ ${other.id}`).toBe(false)
      }
    }
    // 쿼리를 짚는 곁말은 쿼리 칸 바로 아래, 본문을 짚는 곁말은 본문 상자 바로 옆에 있다.
    await select('GET')
    const queryNote = textBox(note('query-note')!, 'query-note')
    const query = nodeBox('get-query')
    expect(queryNote.x).toBeLessThan(query.x + query.width)
    expect(queryNote.x + queryNote.width).toBeGreaterThan(query.x)
    expect(queryNote.y).toBeGreaterThanOrEqual(query.y + query.height + 4)
    await select('POST')
    const bodyNote = textBox(note('body-note')!, 'body-note')
    const body = nodeBox('post-body')
    expect(bodyNote.x).toBeGreaterThanOrEqual(body.x + body.width)
    expect(bodyNote.y).toBeGreaterThanOrEqual(body.y)
    expect(bodyNote.y + bodyNote.height).toBeLessThanOrEqual(body.y + body.height)
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  // 요점: GET에서는 선명한 칸 가운데 ?가 든 것이 있고 본문 상자는 선명하지 않다 — 조건이 요청줄의 쿼리에 실린다.
  // POST에서는 선명한 본문 상자가 같은 박스의 빈 줄 상자보다 아래에 있다 — 데이터가 빈 줄 뒤의 본문에 실린다.
  it('GET은 조건을 요청줄의 쿼리에 싣고 본문이 없으며, POST는 데이터를 빈 줄 아래의 본문에 싣는다', async () => {
    render(<GetPostDiagram />)
    // 요청줄의 칸은 틈 없이 이어지고, 메서드·요청 대상·버전 사이에 공백을 넣어 이으면 본문의 요청줄과 같다.
    const startLine: Record<string, string> = {
      get: `${label('get-method')} ${label('get-path')}${label('get-mark')}${label('get-query')} ${label('get-version')}`,
      post: `${label('post-method')} ${label('post-target')} ${label('post-version')}`,
    }
    expect(startLine).toEqual({ get: 'GET /search?q=network HTTP/1.1', post: 'POST /orders HTTP/1.1' })
    for (const group of groupIds) {
      const [start] = rows[group]
      for (let i = 1; i < start.length; i += 1) {
        expect(nodeBox(start[i]).y).toBe(nodeBox(start[0]).y)
        expect(nodeBox(start[i]).x, `${start[i - 1]} → ${start[i]}`).toBe(nodeBox(start[i - 1]).x + nodeBox(start[i - 1]).width)
      }
      for (let i = 1; i < rows[group].length; i += 1) {
        expect(nodeBox(rows[group][i][0]).x, `${group} ${i}`).toBe(nodeBox(start[0]).x)
        expect(nodeBox(rows[group][i][0]).y, `${group} ${i}`).toBeGreaterThan(nodeBox(rows[group][i - 1][0]).y + 32)
      }
    }

    await select('GET')
    const brightGet = nodeIds.filter(isBright)
    expect(brightGet.some((id) => label(id).includes('?'))).toBe(true)
    expect(isBright('post-body')).toBe(false)
    expect(brightGet.every((id) => members.get.includes(id))).toBe(true)

    await select('POST')
    const brightPost = nodeIds.filter(isBright)
    expect(brightPost).toContain('post-body')
    expect(brightPost.some((id) => label(id).includes('?'))).toBe(false)
    expect(nodeBox('post-body').y).toBeGreaterThanOrEqual(nodeBox('post-empty').y + 32)
    expect(contains(groupBox('post'), nodeBox('post-body'))).toBe(true)

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      '첫째 줄 `GET /search?q=network HTTP/1.1`은 요청줄이다',
      '`?` 뒤의 `q=network`가 찾을 조건을 실은 쿼리다',
      '본문 없이 빈 줄에서 메시지가 끝난다',
      '첫째 줄 `POST /orders HTTP/1.1`은 요청줄로',
      '그 빈 줄 다음부터가 본문이다',
      '주문 내용이 이 본문에 실린다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('GetPostDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<GetPostDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 362')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('POST')
      const tallBright = nodeIds.filter(isBright)
      const tallNotes = shownNotes()
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 362')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: 'POST' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)
      expect(shownNotes()).toEqual(tallNotes)

      await select('GET')
      change(false)
      expect(screen.getByRole('button', { name: 'GET' })).toHaveAttribute('aria-pressed', 'true')
      expect(shownNotes()).toEqual(['no-body', 'query-note'])
    })
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<GetPostDiagram />)
    const text = visualsByTopicId[topicId].diagrams['get-post']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(getPostScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = getPostScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual([])
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 GET과 POST 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
