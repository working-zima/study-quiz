import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { SafeIdempotentDiagram, safeIdempotentScenarios } from './SafeIdempotentDiagram'

const topicId = 'http-messages'
const anchorConceptId = `${topicId}.safe-idempotent`
const labels: Record<string, string> = {
  get: 'GET',
  head: 'HEAD',
  options: 'OPTIONS',
  trace: 'TRACE',
  put: 'PUT',
  delete: 'DELETE',
  post: 'POST',
  patch: 'PATCH',
  connect: 'CONNECT',
}
const groupLabels: Record<string, string> = {
  'safe-box': '안전하고 멱등',
  'idempotent-box': '안전하지 않지만 멱등',
  'neither-box': '안전하지 않고 멱등도 아님',
}
// 곁말은 늘 보이고, 자기 박스 안의 메서드 상자를 따라 흐려진다.
const noteLabels: Record<string, string> = {
  'safe-note': '몇 번 보내도 자원이 그대로',
  'idempotent-note': '몇 번 보내도 한 번 보낸 것과 같은 상태',
  'neither-note': '다시 보내면 결과가 달라질 수 있음',
}
const noteGroup: Record<string, string> = { 'safe-note': 'safe-box', 'idempotent-note': 'idempotent-box', 'neither-note': 'neither-box' }
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const noteIds = Object.keys(noteLabels)
const members: Record<string, string[]> = {
  'safe-box': ['get', 'head', 'options', 'trace'],
  'idempotent-box': ['put', 'delete'],
  'neither-box': ['post', 'patch', 'connect'],
}

const question = '여러 번 보내도 괜찮은 메서드는 무엇일까?'
const figureName = '표준이 정한 메서드 아홉을 안전한가와 멱등인가로 나눠, 안전하고 멱등인 것, 안전하지 않지만 멱등인 것, 안전하지 않고 멱등도 아닌 것 세 묶음으로 보이는 도식'
const svgName = '안전하고 멱등 박스에 GET, HEAD, OPTIONS, TRACE, 안전하지 않지만 멱등 박스에 PUT, DELETE, 안전하지 않고 멱등도 아님 박스에 POST, PATCH, CONNECT 상자를 둔 그림'
const idleCaption = '표준이 정한 메서드 아홉을, 요청이 서버의 자원을 바꾸는가와 같은 요청을 여러 번 보내도 서버에 남는 결과가 같은가로 나눠 세 묶음에 담은 그림이다. 버튼을 고르면 안전한 메서드, 멱등 메서드, 멱등이 아닌 메서드가 어느 것인지 볼 수 있다.'
const legend = '박스 하나가 메서드 묶음 하나다. 박스 안의 곁말은 그 묶음의 메서드로 같은 요청을 거듭 보냈을 때 서버에 남는 결과를 적은 것이다.'
const expectedScenarios = [
  {
    id: 'safe', label: '안전한 메서드',
    nodes: members['safe-box'],
    brightNotes: ['safe-note'],
    caption: 'GET·HEAD·OPTIONS·TRACE는 안전한 메서드다. 표준이 정한 뜻이 자원을 읽기만 하는 것이라 요청해도 서버의 자원이 바뀌지 않으니, 같은 요청을 몇 번 보내도 자원은 그대로다.',
  },
  {
    id: 'idempotent', label: '멱등 메서드',
    nodes: [...members['safe-box'], ...members['idempotent-box']],
    brightNotes: ['safe-note', 'idempotent-note'],
    caption: '멱등 메서드는 같은 요청을 여러 번 보내도 서버에 남는 결과가 한 번 보낸 것과 같다. 안전한 메서드 넷이 모두 여기에 들고, 자원을 바꾸는 PUT과 DELETE도 멱등이다.',
  },
  {
    id: 'neither', label: '멱등이 아닌 메서드',
    nodes: members['neither-box'],
    brightNotes: ['neither-note'],
    caption: 'POST·PATCH·CONNECT는 멱등으로 정해진 메서드가 아니어서, 같은 요청을 다시 보내면 서버에 남는 결과가 달라질 수 있다. 받은 주문마다 새 주문을 만드는 서버에 같은 POST를 두 번 보내면 주문이 둘 생길 수 있다.',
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 212] : [0, 0, 280, 248]

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<SafeIdempotentDiagram />)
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
    const { container } = render(<SafeIdempotentDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownNotes()).toEqual(noteIds)
    for (const id of noteIds) expect(note(id)).toHaveAttribute('opacity', '1')
    expect(svg().querySelectorAll('path')).toHaveLength(0)
    expect(svg().querySelector('marker')).toBeNull()
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 그 묶음의 메서드와 곁말만 선명하고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<SafeIdempotentDiagram />)
    await select(scenario.label)
    for (const id of nodeIds) expect(svg().querySelector(`[data-node="${id}"]`), id).toHaveAttribute('opacity', scenario.nodes.includes(id) ? '1' : '0.25')
    expect(shownNotes()).toEqual(noteIds)
    for (const id of noteIds) {
      expect(note(id).textContent).toBe(noteLabels[id])
      expect(note(id), id).toHaveAttribute('opacity', scenario.brightNotes.includes(id) ? '1' : '0.25')
    }
    expect(svg().querySelectorAll('[data-path]')).toHaveLength(0)
    for (const id of groupIds) expect(svg().querySelector(`[data-group="${id}"]`)!.closest('[opacity]'), id).toBeNull()
    expect(container.querySelector('figcaption')!.textContent).toBe(scenario.caption)
    expect(container.querySelector('figcaption')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('button', { name: scenario.label })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'false')
  })

  it(`모든 rect가 ${viewBox[2]}×${viewBox[3]} 안에 있고 라벨·곁말·그룹 라벨이 자리에 들어간다`, () => {
    render(<SafeIdempotentDiagram />)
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
    for (let i = 0; i < groupIds.length; i += 1) {
      for (const other of groupIds.slice(i + 1)) expect(overlaps(groupBox(groupIds[i]), groupBox(other)), `${groupIds[i]} ↔ ${other}`).toBe(false)
    }
    const groupTexts = groupIds.map((id) => {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      return box
    })
    // 곁말은 자기 박스 안의 빈자리에 놓이고, 같은 세로줄에 겹치는 메서드 상자와는 위아래로 4 이상 떨어진다.
    const noteTexts = noteIds.map((id) => {
      expect(note(id)).toHaveAttribute('font-size', '9')
      expect(note(id)).toHaveClass('fill-muted')
      const box = textBox(note(id), id)
      expect(contains(groupBox(noteGroup[id]), box), `${id} ⊂ ${noteGroup[id]}`).toBe(true)
      for (const node of nodeIds) {
        const nodeRect = nodeBox(node)
        const sideBySide = box.x >= nodeRect.x + nodeRect.width || box.x + box.width <= nodeRect.x
        if (!sideBySide) expect(box.y >= nodeRect.y + nodeRect.height + 4 || box.y + box.height + 4 <= nodeRect.y, `${id} ↔ ${node}`).toBe(true)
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
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  // 요점: 멱등 메서드의 선명한 집합은 안전한 메서드의 집합을 모두 품고 더 크다(PUT·DELETE가 더 있다).
  // 멱등이 아닌 메서드의 선명한 집합은 멱등 메서드의 집합과 겹치지 않는다. 같은 메서드 이름의 상자는 하나뿐이다.
  it('멱등 메서드는 안전한 메서드를 모두 품고 PUT·DELETE를 더하며, 멱등이 아닌 메서드와 겹치지 않는다', async () => {
    render(<SafeIdempotentDiagram />)
    const allLabels = nodeIds.map(label)
    expect(new Set(allLabels).size).toBe(allLabels.length)

    await select('안전한 메서드')
    const safe = nodeIds.filter(isBright)
    await select('멱등 메서드')
    const idempotent = nodeIds.filter(isBright)
    await select('멱등이 아닌 메서드')
    const neither = nodeIds.filter(isBright)

    expect(safe.map(label)).toEqual(['GET', 'HEAD', 'OPTIONS', 'TRACE'])
    for (const id of safe) expect(idempotent, id).toContain(id)
    expect(idempotent.length).toBeGreaterThan(safe.length)
    expect(idempotent.filter((id) => !safe.includes(id)).map(label)).toEqual(['PUT', 'DELETE'])
    expect(neither.map(label)).toEqual(['POST', 'PATCH', 'CONNECT'])
    expect(neither.filter((id) => idempotent.includes(id))).toEqual([])
    expect([...idempotent, ...neither].sort()).toEqual([...nodeIds].sort())

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      '표준이 정한 메서드 가운데 GET·HEAD·OPTIONS·TRACE가 안전하다',
      '표준이 정한 메서드 가운데 PUT과 DELETE, 그리고 안전한 메서드 넷이 멱등이다',
      'POST·PATCH·CONNECT는 멱등으로 정해진 메서드가 아니어서',
      '자원을 바꾸지 않는 요청은 몇 번 보내도 자원이 그대로이므로, 안전한 메서드는 모두 멱등이다',
      '셋째, 서버는 이 요청도 새 주문으로 처리하므로 같은 주문이 둘 생긴다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('SafeIdempotentDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹·곁말 id 집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<SafeIdempotentDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 248')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      const tallNotes = shownNotes()
      await select('멱등 메서드')
      const tallBright = nodeIds.filter(isBright)
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 212')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(shownNotes()).toEqual(tallNotes)
      expect(screen.getByRole('button', { name: '멱등 메서드' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)

      await select('멱등이 아닌 메서드')
      change(false)
      expect(screen.getByRole('button', { name: '멱등이 아닌 메서드' })).toHaveAttribute('aria-pressed', 'true')
      expect(nodeIds.filter(isBright)).toEqual(members['neither-box'])
    })
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<SafeIdempotentDiagram />)
    const text = visualsByTopicId[topicId].diagrams['safe-idempotent']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(safeIdempotentScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = safeIdempotentScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual([])
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 안전한 메서드와 멱등 메서드 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
