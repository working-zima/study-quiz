import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { SuccessCodesDiagram, successCodesScenarios } from './SuccessCodesDiagram'

const topicId = 'http-messages'
const anchorConceptId = `${topicId}.success-2xx`
const labels: Record<string, string> = {
  'code-200': '200 OK',
  'code-201': '201 Created',
  'code-202': '202 Accepted',
  'code-204': '204 No Content',
  'when-200': '결과를 본문에 담음',
  'when-201': '새 자원을 만듦',
  'when-202': '처리를 아직 마치지 않음',
  'when-204': '돌려줄 본문이 없음',
}
const groupLabels: Record<string, string> = { success: '2xx 성공' }
const noteLabels: Record<string, string> = { 'by-body': '본문이 있는가로 갈림', 'by-done': '처리가 끝났는가로 갈림' }
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const codeIds = ['code-200', 'code-201', 'code-202', 'code-204']
const conditionOf: Record<string, string> = {
  'code-200': 'when-200',
  'code-201': 'when-201',
  'code-202': 'when-202',
  'code-204': 'when-204',
}

const question = '성공 응답은 어떤 경우에 어떤 코드일까?'
const figureName = '2xx 성공 범주의 상태 코드 200 OK, 201 Created, 202 Accepted, 204 No Content와, 서버가 각 코드로 응답하는 조건을 줄마다 나란히 보이는 도식'
const svgName = '2xx 성공 박스 안에 200 OK, 201 Created, 202 Accepted, 204 No Content 상자를 위에서 아래로 쌓고, 줄마다 오른쪽에 결과를 본문에 담음, 새 자원을 만듦, 처리를 아직 마치지 않음, 돌려줄 본문이 없음 상자를 둔 그림'
const idleCaption = '2xx 성공 범주의 코드 넷을 위에서 아래로 놓고, 줄마다 서버가 그 코드로 응답하는 조건을 오른쪽에 둔 그림이다. 버튼을 고르면 본문이 있는가로 갈리는 200과 204, 처리가 끝났는가로 갈리는 201과 202를 나눠 볼 수 있다.'
const legend = '줄마다 왼쪽은 상태 코드이고, 오른쪽은 서버가 그 코드로 응답하는 조건이다.'
const expectedScenarios = [
  {
    id: 'body', label: '본문이 있나',
    nodes: ['code-200', 'code-204', 'when-200', 'when-204'],
    notes: ['by-body'],
    caption: '200과 204는 둘 다 요청을 처리했다는 성공이다. 처리 결과나 요청한 자원의 내용을 본문에 담아 돌려주면 200이고, 처리를 마쳤어도 돌려줄 본문이 없으면 204다. 204 응답은 본문 없이 빈 줄에서 끝난다.',
  },
  {
    id: 'done', label: '끝났나',
    nodes: ['code-201', 'code-202', 'when-201', 'when-202'],
    notes: ['by-done'],
    caption: '201과 202는 둘 다 요청을 받아들였다는 성공이다. 처리를 마쳐 새 자원을 만들었으면 201이고 그 자리를 Location 헤더로 알린다. 받아들이기만 하고 처리가 아직 남았으면 202다.',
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
const note = (id: string) => svg().querySelector(`[data-note="${id}"]`)!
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 220] : [0, 0, 280, 220]

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<SuccessCodesDiagram />)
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
    const { container } = render(<SuccessCodesDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownNotes()).toEqual([])
    expect(svg().querySelectorAll('path')).toHaveLength(0)
    expect(svg().querySelector('marker')).toBeNull()
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 견주는 두 코드와 그 조건, 곁말만 보이고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<SuccessCodesDiagram />)
    await select(scenario.label)
    for (const id of nodeIds) expect(svg().querySelector(`[data-node="${id}"]`), id).toHaveAttribute('opacity', scenario.nodes.includes(id) ? '1' : '0.25')
    expect(shownNotes()).toEqual(scenario.notes)
    for (const id of shownNotes()) expect(note(id).textContent).toBe(noteLabels[id])
    expect(svg().querySelectorAll('[data-path]')).toHaveLength(0)
    for (const id of groupIds) expect(svg().querySelector(`[data-group="${id}"]`)!.closest('[opacity]'), id).toBeNull()
    expect(container.querySelector('figcaption')!.textContent).toBe(scenario.caption)
    expect(container.querySelector('figcaption')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('button', { name: scenario.label })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'false')
  })

  it(`모든 rect가 ${viewBox[2]}×${viewBox[3]} 안에 있고 라벨·곁말·그룹 라벨이 자리에 들어간다`, async () => {
    render(<SuccessCodesDiagram />)
    const boxes = Array.from(svg().querySelectorAll('rect'), (rect) => readBox(rect))
    expect(boxes).toHaveLength(nodeIds.length + groupIds.length)
    expect(boxesOutsideViewBox(boxes, viewBox)).toEqual([])
    for (const id of nodeIds) {
      expect(label(id)).toBe(labels[id])
      expect(svg().querySelector(`[data-node="${id}"] text`)).toHaveAttribute('font-size', '10')
      expect(nodeBox(id).height).toBe(32)
      expect(svg().querySelector(`[data-node="${id}"] rect`)).toHaveClass('stroke-disabled')
      expect(estimateTextWidth(label(id), 10) * 1.15 + 12, id).toBeLessThanOrEqual(nodeBox(id).width)
      // 코드 상자는 2xx 성공 박스 안에, 조건 상자는 그 박스 밖에 있다.
      const inside = codeIds.includes(id)
      expect(contains(groupBox('success'), nodeBox(id)), `${id} ⊂ success`).toBe(inside)
      if (!inside) expect(overlaps(groupBox('success'), nodeBox(id)), `${id}는 박스 밖`).toBe(false)
      for (const other of nodeIds.filter((item) => item !== id)) expect(overlaps(nodeBox(id), nodeBox(other)), `${id} ↔ ${other}`).toBe(false)
    }
    // 줄마다 조건 상자는 자기 코드 상자와 같은 높이에서 오른쪽에 놓인다.
    for (const code of codeIds) {
      const condition = conditionOf[code]
      expect(nodeBox(condition).y, condition).toBe(nodeBox(code).y)
      expect(nodeBox(condition).x, condition).toBeGreaterThan(nodeBox(code).x + nodeBox(code).width)
    }
    const groupTexts = groupIds.map((id) => {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      return box
    })
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      const noteTexts = shownNotes().map((id) => {
        expect(note(id)).toHaveAttribute('font-size', '9')
        expect(note(id)).toHaveClass('fill-muted')
        const box = textBox(note(id), id)
        // 곁말은 그룹 박스 밖, 그림 아래의 빈자리에 놓이고 박스와 4 이상 떨어진다.
        expect(box.y, id).toBeGreaterThanOrEqual(groupBox('success').y + groupBox('success').height + 4)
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
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  // 요점: 두 시나리오의 선명한 코드 상자 집합은 겹치지 않고 합치면 넷이다. 코드 상자는 위에서 아래로 200 → 201 → 202 → 204 차례다.
  // 시나리오마다 선명한 조건 상자는 선명한 코드 상자의 조건뿐이다.
  it('견주는 두 짝은 서로 겹치지 않고 합치면 코드 넷이며, 코드는 위에서부터 200 → 201 → 202 → 204 차례다', async () => {
    render(<SuccessCodesDiagram />)
    const ys = codeIds.map((id) => nodeBox(id).y)
    expect(codeIds.map(label)).toEqual(['200 OK', '201 Created', '202 Accepted', '204 No Content'])
    for (let i = 1; i < ys.length; i += 1) expect(ys[i], codeIds[i]).toBeGreaterThanOrEqual(ys[i - 1] + 32)

    const brightCodes: string[][] = []
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      const codes = codeIds.filter(isBright)
      expect(codes).toHaveLength(2)
      expect(nodeIds.filter((id) => !codeIds.includes(id) && isBright(id))).toEqual(codes.map((code) => conditionOf[code]))
      brightCodes.push(codes)
    }
    expect(brightCodes[0].filter((id) => brightCodes[1].includes(id))).toEqual([])
    expect([...brightCodes[0], ...brightCodes[1]].sort()).toEqual([...codeIds].sort())
    expect(brightCodes[0].map(label)).toEqual(['200 OK', '204 No Content'])
    expect(brightCodes[1].map(label)).toEqual(['201 Created', '202 Accepted'])

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      '- **200 OK**는 요청을 처리했고, 그 결과를 응답 본문에 담아 보낸다는 코드다',
      '- **201 Created**는 요청을 처리해 새 자원을 만들었다는 코드다',
      '- **202 Accepted**는 요청을 처리하려고 받아들였지만, 처리는 아직 끝나지 않았다는 코드다',
      '- **204 No Content**는 요청을 처리했지만, 응답 본문에 담아 돌려줄 내용이 없다는 코드다',
      '200과 204는 둘 다 요청을 처리했다는 성공이지만, 응답에 본문이 있는가가 다르다',
      '201과 202는 둘 다 요청을 받아들였다는 성공이지만, 처리가 끝났는가가 다르다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('SuccessCodesDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<SuccessCodesDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 220')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('끝났나')
      const tallBright = nodeIds.filter(isBright)
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 220')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: '끝났나' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)
      expect(shownNotes()).toEqual(['by-done'])

      await select('본문이 있나')
      change(false)
      expect(screen.getByRole('button', { name: '본문이 있나' })).toHaveAttribute('aria-pressed', 'true')
      expect(shownNotes()).toEqual(['by-body'])
    })
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<SuccessCodesDiagram />)
    const text = visualsByTopicId[topicId].diagrams['success-codes']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(successCodesScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = successCodesScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual([])
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 2xx 성공 응답 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
