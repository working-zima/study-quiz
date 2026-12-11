import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { PutPatchDiagram, putPatchScenarios } from './PutPatchDiagram'

const topicId = 'http-messages'
const anchorConceptId = `${topicId}.put-patch`
// 칸 하나가 값 하나다. 박스마다 칸을 왼쪽부터 틈 없이 잇는다.
const labels: Record<string, string> = {
  'before-name': '이름',
  'before-email': '이메일',
  'before-phone': '전화번호',
  'put-body-name': '이름',
  'put-body-email': '새 이메일',
  'patch-body-email': '새 이메일',
  'put-after-name': '이름',
  'put-after-email': '새 이메일',
  'patch-after-name': '이름',
  'patch-after-email': '새 이메일',
  'patch-after-phone': '전화번호',
}
const groupLabels: Record<string, string> = {
  'before': '바꾸기 전 /users/7',
  'put-body': 'PUT 요청 본문',
  'patch-body': 'PATCH 요청 본문',
  'put-after': 'PUT 뒤 /users/7',
  'patch-after': 'PATCH 뒤 /users/7',
}
// 곁말은 자기 시나리오를 골랐을 때만, 그 결과 박스의 칸 아래 빈자리에 보인다.
const noteLabels: Record<string, string> = { 'phone-gone': '전화번호가 사라짐', 'rest-kept': '이름과 전화번호는 그대로' }
const noteGroup: Record<string, string> = { 'phone-gone': 'put-after', 'rest-kept': 'patch-after' }
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const members: Record<string, string[]> = {
  'before': ['before-name', 'before-email', 'before-phone'],
  'put-body': ['put-body-name', 'put-body-email'],
  'patch-body': ['patch-body-email'],
  'put-after': ['put-after-name', 'put-after-email'],
  'patch-after': ['patch-after-name', 'patch-after-email', 'patch-after-phone'],
}

const question = '일부만 보내면 나머지는 어떻게 될까?'
const figureName = '사용자 자원 /users/7에 PUT과 PATCH로 일부 값만 담아 보낸 뒤, 자원에 남는 값이 어떻게 다른지 견주는 도식'
const svgName = '바꾸기 전 /users/7 박스에 이름, 이메일, 전화번호 칸이 있고, PUT 요청 본문 박스에 이름과 새 이메일, PATCH 요청 본문 박스에 새 이메일, PUT 뒤 /users/7 박스에 이름과 새 이메일, PATCH 뒤 /users/7 박스에 이름, 새 이메일, 전화번호 칸을 둔 그림'
const idleCaption = '이름, 이메일, 전화번호를 가진 사용자 자원 /users/7에 클라이언트가 PUT과 PATCH로 일부 값만 담아 보낸 뒤의 모습을 견준 그림이다. 버튼을 고르면 두 요청이 무엇을 보내고 자원에 무엇이 남는지 볼 수 있다.'
const legend = '칸 하나가 값 하나다. PATCH 요청 본문의 새 이메일 칸은 이메일을 새 값으로 바꾸라는 변경 사항을 나타낸다.'
const expectedScenarios = [
  {
    id: 'put', label: 'PUT',
    nodes: [...members.before, ...members['put-body'], ...members['put-after']],
    notes: ['phone-gone'],
    caption: 'PUT 요청 본문에 이름과 새 이메일 두 값만 담아 보내면, PUT의 뜻대로 처리하는 서버는 그 두 값을 /users/7의 새 상태로 삼는다. 본문에 없던 전화번호는 새 상태에 남지 않는다.',
  },
  {
    id: 'patch', label: 'PATCH',
    nodes: [...members.before, ...members['patch-body'], ...members['patch-after']],
    notes: ['rest-kept'],
    caption: 'PATCH 요청 본문에 이메일을 새 값으로 바꾸라는 변경 사항 하나만 담아 보내면, 서버는 지금의 /users/7에 그 변경만 적용한다. 이메일만 바뀌고 이름과 전화번호는 그대로 남는다.',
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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 246] : [0, 0, 280, 316]

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<PutPatchDiagram />)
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
    const { container } = render(<PutPatchDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(shownNotes()).toEqual([])
    expect(svg().querySelectorAll('path')).toHaveLength(0)
    expect(svg().querySelector('marker')).toBeNull()
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 바꾸기 전과 그 요청의 본문·결과만 선명하고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<PutPatchDiagram />)
    await select(scenario.label)
    for (const id of nodeIds) expect(svg().querySelector(`[data-node="${id}"]`), id).toHaveAttribute('opacity', scenario.nodes.includes(id) ? '1' : '0.25')
    expect(shownNotes()).toEqual(scenario.notes)
    for (const id of shownNotes()) expect(note(id)!.textContent).toBe(noteLabels[id])
    expect(svg().querySelectorAll('[data-path]')).toHaveLength(0)
    for (const id of groupIds) expect(svg().querySelector(`[data-group="${id}"]`)!.closest('[opacity]'), id).toBeNull()
    expect(container.querySelector('figcaption')!.textContent).toBe(scenario.caption)
    expect(container.querySelector('figcaption')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('button', { name: scenario.label })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'false')
  })

  it(`모든 rect가 ${viewBox[2]}×${viewBox[3]} 안에 있고 라벨·곁말·그룹 라벨이 자리에 들어간다`, async () => {
    render(<PutPatchDiagram />)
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
    for (const scenario of expectedScenarios) {
      await select(scenario.label)
      // 곁말은 자기 결과 박스 안, 칸 아래 빈자리에 놓이고 칸과 4 이상 떨어진다.
      const noteTexts = shownNotes().map((id) => {
        const element = note(id)!
        expect(element).toHaveAttribute('font-size', '9')
        expect(element).toHaveClass('fill-muted')
        const box = textBox(element, id)
        expect(contains(groupBox(noteGroup[id]), box), `${id} ⊂ ${noteGroup[id]}`).toBe(true)
        for (const cell of members[noteGroup[id]]) expect(box.y, `${id} ↔ ${cell}`).toBeGreaterThanOrEqual(nodeBox(cell).y + nodeBox(cell).height + 4)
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

  // 요점: PUT의 결과 줄에서 선명한 칸은 둘(이름·새 이메일)이고 전화번호 칸이 없다. PATCH의 결과 줄에서는 셋(이름·새 이메일·전화번호)이다.
  // 두 결과 줄은 서로 다른 id의 칸이고 다른 자리에 있다.
  it('PUT 뒤에는 칸이 둘 남고 PATCH 뒤에는 셋이 남으며, 두 결과 줄은 다른 자리에 있다', async () => {
    render(<PutPatchDiagram />)
    // 박스마다 칸은 같은 높이에 서고 왼쪽부터 틈 없이 이어진다.
    for (const group of groupIds) {
      const cells = members[group]
      for (let i = 1; i < cells.length; i += 1) {
        expect(nodeBox(cells[i]).y).toBe(nodeBox(cells[0]).y)
        expect(nodeBox(cells[i]).x, `${cells[i - 1]} → ${cells[i]}`).toBe(nodeBox(cells[i - 1]).x + nodeBox(cells[i - 1]).width)
      }
    }
    expect(members.before.map(label)).toEqual(['이름', '이메일', '전화번호'])
    expect(members['put-body'].map(label)).toEqual(['이름', '새 이메일'])
    expect(members['patch-body'].map(label)).toEqual(['새 이메일'])

    await select('PUT')
    const putResult = members['put-after'].filter(isBright)
    expect(putResult).toHaveLength(2)
    expect(putResult.map(label)).toEqual(['이름', '새 이메일'])
    expect(members['patch-after'].filter(isBright)).toEqual([])

    await select('PATCH')
    const patchResult = members['patch-after'].filter(isBright)
    expect(patchResult).toHaveLength(3)
    expect(patchResult.map(label)).toEqual(['이름', '새 이메일', '전화번호'])
    expect(members['put-after'].filter(isBright)).toEqual([])

    expect(putResult.filter((id) => patchResult.includes(id))).toEqual([])
    for (const a of members['put-after']) for (const b of members['patch-after']) expect(overlaps(nodeBox(a), nodeBox(b)), `${a} ↔ ${b}`).toBe(false)
    expect(overlaps(groupBox('put-after'), groupBox('patch-after'))).toBe(false)

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      '`/users/7`이 이름, 이메일, 전화번호 세 값을 갖고 있다고 하자',
      '본문에 이름과 새 이메일 두 값만 담아 보낸다',
      '`/users/7`에는 이름과 새 이메일만 남고, 본문에 없던 전화번호는 사라진다',
      '본문에 이메일을 새 값으로 바꾸라는 변경 사항 하나만 담아 보낸다고 하자',
      '이메일만 새 값으로 바뀌고, 본문에 적지 않은 이름과 전화번호는 그대로 남는다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('PutPatchDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹 id 집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<PutPatchDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 316')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      await select('PATCH')
      const tallBright = nodeIds.filter(isBright)
      const tallNotes = shownNotes()
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 246')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(screen.getByRole('button', { name: 'PATCH' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)
      expect(shownNotes()).toEqual(tallNotes)

      await select('PUT')
      change(false)
      expect(screen.getByRole('button', { name: 'PUT' })).toHaveAttribute('aria-pressed', 'true')
      expect(shownNotes()).toEqual(['phone-gone'])
    })
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<PutPatchDiagram />)
    const text = visualsByTopicId[topicId].diagrams['put-patch']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(putPatchScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = putPatchScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual([])
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 PUT과 PATCH 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
