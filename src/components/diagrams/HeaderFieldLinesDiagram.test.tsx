import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { topics, visualsByTopicId } from '../../data/network'
import { WIDE_DIAGRAM_QUERY } from '../../hooks/useWideDiagram'
import { stripListMarker } from '../../lib/paragraph-blocks'
import { boxesOutsideViewBox, estimateTextWidth, type SvgBox } from '../../lib/svg-bounds'
import { ConceptList } from '../ConceptList'
import { HeaderFieldLinesDiagram, headerFieldLinesScenarios } from './HeaderFieldLinesDiagram'

const topicId = 'http-headers'
const anchorConceptId = `${topicId}.http-header`
// 상자 하나가 메시지의 한 줄이고, 헤더 줄만 쌍점 앞의 이름과 뒤의 값 두 칸으로 나눈다. 빈 줄은 「글자 없음」 상자다.
const labels: Record<string, string> = {
  'req-line': 'GET /docs/guide HTTP/1.1',
  'req-name': 'Host:',
  'req-value': 'www.example.com',
  'req-empty': '글자 없음',
  'res-line': 'HTTP/1.1 200 OK',
  'res-name': 'Content-Type:',
  'res-value': 'text/html; charset=utf-8',
  'res-empty': '글자 없음',
  'res-body': 'HTML 문서 내용',
}
const groupLabels: Record<string, string> = { request: '요청 메시지', response: '응답 메시지' }
// 줄 이름 곁말은 늘 보이고, 자기 줄의 첫 상자를 따라 흐려진다.
const lineNoteLabels: Record<string, string> = {
  'request-start': '시작줄',
  'request-header': '헤더',
  'request-empty': '빈 줄',
  'response-start': '시작줄',
  'response-header': '헤더',
  'response-empty': '빈 줄',
  'response-body': '본문',
}
const lineNoteOwner: Record<string, string> = {
  'request-start': 'req-line',
  'request-header': 'req-name',
  'request-empty': 'req-empty',
  'response-start': 'res-line',
  'response-header': 'res-name',
  'response-empty': 'res-empty',
  'response-body': 'res-body',
}
// 칸 이름 곁말도 늘 보이고, 헤더 줄의 이름 칸·값 칸 바로 아래에 놓여 그 칸을 따라 흐려진다.
const cellNoteLabels: Record<string, string> = {
  'request-name': '이름',
  'request-value': '값',
  'response-name': '이름',
  'response-value': '값',
}
const cellNoteOwner: Record<string, string> = {
  'request-name': 'req-name',
  'request-value': 'req-value',
  'response-name': 'res-name',
  'response-value': 'res-value',
}
const noteLabels = { ...lineNoteLabels, ...cellNoteLabels }
const noteOwner = { ...lineNoteOwner, ...cellNoteOwner }
const nodeIds = Object.keys(labels)
const groupIds = Object.keys(groupLabels)
const cellNoteIds = Object.keys(cellNoteLabels)
const noteIds = Object.keys(noteLabels)
// 메시지마다 위에서부터 시작줄 → 헤더 줄(이름·값) → 빈 줄(→ 본문) 차례다.
const rows: Record<string, string[][]> = {
  request: [['req-line'], ['req-name', 'req-value'], ['req-empty']],
  response: [['res-line'], ['res-name', 'res-value'], ['res-empty'], ['res-body']],
}
const members: Record<string, string[]> = { request: rows.request.flat(), response: rows.response.flat() }
const headerRows: Record<string, [string, string]> = { request: ['req-name', 'req-value'], response: ['res-name', 'res-value'] }

const question = '헤더 줄은 메시지의 어디에 있을까?'
const figureName = '브라우저가 보낸 요청 메시지와 서버가 돌려준 응답 메시지에서, 헤더 줄이 시작줄 아래·빈 줄 위에 놓이고 쌍점 앞의 이름과 뒤의 값으로 나뉘는 것을 보이는 도식'
const svgName = '요청 메시지 박스 안에 GET /docs/guide HTTP/1.1, Host:와 www.example.com, 글자 없음을, 응답 메시지 박스 안에 HTTP/1.1 200 OK, Content-Type:과 text/html; charset=utf-8, 글자 없음, HTML 문서 내용을 위에서 아래로 쌓은 그림'
const idleCaption = '브라우저가 www.example.com에 보낸 요청 메시지와 서버가 돌려준 응답 메시지를 줄마다 위에서부터 쌓고, 헤더 줄은 쌍점 앞의 이름과 뒤의 값으로 나눠 그렸다. 버튼을 고르면 요청과 응답에서 헤더 줄이 놓인 자리를 따로 볼 수 있다.'
const legend = '상자 하나가 메시지의 한 줄이고, 헤더 줄만 이름과 값 두 칸으로 나눴다. 곁말 시작줄·헤더·빈 줄·본문은 곁의 줄이 메시지의 어느 부분인지 알리고, 글자 없음 상자는 아무 글자도 없는 빈 줄이다.'
const expectedScenarios = [
  {
    id: 'request', label: '요청의 헤더',
    nodes: ['req-line', 'req-name', 'req-value', 'req-empty'],
    caption: '요청 메시지에서 헤더 줄 Host: www.example.com은 시작줄 GET /docs/guide HTTP/1.1 아래, 빈 줄 위에 온다. 쌍점 앞의 Host가 이름, 뒤의 www.example.com이 값이고, 이 요청이 향하는 서버의 이름을 알린다.',
  },
  {
    id: 'response', label: '응답의 헤더',
    nodes: ['res-line', 'res-name', 'res-value', 'res-empty', 'res-body'],
    caption: '응답 메시지에서도 헤더 줄 Content-Type: text/html; charset=utf-8은 시작줄 HTTP/1.1 200 OK 아래, 빈 줄 위에 온다. 이름 Content-Type 뒤의 값이 본문이 HTML 문서라는 것을 알리고, 빈 줄 다음부터 그 본문이 이어진다.',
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
const groupOf = (nodeId: string) => groupIds.find((group) => members[group].includes(nodeId))!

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
  const viewBox: [number, number, number, number] = wide ? [0, 0, 440, 396] : [0, 0, 280, 474]

  it('물음형 제목을 헤딩 없이 버튼보다 앞에 보이고 SVG는 하나다', () => {
    render(<HeaderFieldLinesDiagram />)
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
    const { container } = render(<HeaderFieldLinesDiagram />)
    expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(nodeIds)
    for (const element of svg().querySelectorAll('[data-node]')) expect(element).toHaveAttribute('opacity', '1')
    expect(shownNotes()).toEqual(noteIds)
    for (const id of noteIds) {
      expect(note(id).textContent).toBe(noteLabels[id])
      expect(note(id)).toHaveAttribute('opacity', '1')
    }
    for (const id of groupIds) expect(svg().querySelector(`[data-group-label="${id}"]`)!.textContent).toBe(groupLabels[id])
    expect(svg().querySelectorAll('path')).toHaveLength(0)
    expect(svg().querySelector('marker')).toBeNull()
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'true')
    expect(container.querySelector('figcaption')!.textContent).toBe(idleCaption)
  })

  it.each(expectedScenarios)('$label: 그 메시지의 줄과 곁말만 선명하고 그룹 박스는 흐려지지 않는다', async (scenario) => {
    const { container } = render(<HeaderFieldLinesDiagram />)
    await select(scenario.label)
    for (const id of nodeIds) expect(svg().querySelector(`[data-node="${id}"]`), id).toHaveAttribute('opacity', scenario.nodes.includes(id) ? '1' : '0.25')
    expect(shownNotes()).toEqual(noteIds)
    for (const id of noteIds) expect(note(id), id).toHaveAttribute('opacity', scenario.nodes.includes(noteOwner[id]) ? '1' : '0.25')
    expect(svg().querySelectorAll('[data-path]')).toHaveLength(0)
    for (const id of groupIds) expect(svg().querySelector(`[data-group="${id}"]`)!.closest('[opacity]'), id).toBeNull()
    expect(container.querySelector('figcaption')!.textContent).toBe(scenario.caption)
    expect(container.querySelector('figcaption')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByRole('button', { name: scenario.label })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '전체' })).toHaveAttribute('aria-pressed', 'false')
  })

  it(`모든 rect가 ${viewBox[2]}×${viewBox[3]} 안에 있고 라벨·곁말·그룹 라벨이 자리에 들어간다`, () => {
    render(<HeaderFieldLinesDiagram />)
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
    expect(overlaps(groupBox('request'), groupBox('response'))).toBe(false)
    const groupTexts = groupIds.map((id) => {
      expect(svg().querySelector(`[data-group-label="${id}"]`)).toHaveAttribute('font-size', '9')
      const box = groupLabelBox(id)
      expect(contains(groupBox(id), box), id).toBe(true)
      for (const node of nodeIds) expect(overlaps(box, nodeBox(node)), `${id} 라벨 ↔ ${node}`).toBe(false)
      return box
    })
    const noteTexts = noteIds.map((id) => {
      const element = note(id)
      expect(element).toHaveAttribute('font-size', '9')
      expect(element).toHaveClass('fill-muted')
      const box = textBox(element, id)
      const owner = nodeBox(noteOwner[id])
      // 곁말은 자기 상자와 같은 메시지 박스 안에 놓인다.
      expect(contains(groupBox(groupOf(noteOwner[id])), box), `${id} ⊂ ${groupOf(noteOwner[id])}`).toBe(true)
      if (cellNoteIds.includes(id)) {
        // 칸 이름은 자기 칸 바로 아래, 그 칸의 가로 범위 안에 놓인다.
        expect(box.x, id).toBeGreaterThanOrEqual(owner.x)
        expect(box.x + box.width, id).toBeLessThanOrEqual(owner.x + owner.width)
        expect(box.y - (owner.y + owner.height), id).toBeGreaterThanOrEqual(4)
        expect(box.y - (owner.y + owner.height), id).toBeLessThanOrEqual(12)
      } else {
        // 줄 이름은 자기 줄의 첫 상자 왼쪽(같은 높이) 아니면 그 상자 바로 위(같은 가로 범위)에 놓인다.
        const left = box.x + box.width <= owner.x && box.y >= owner.y && box.y + box.height <= owner.y + owner.height
        const above = box.x >= owner.x && box.x + box.width <= owner.x + owner.width
          && owner.y - (box.y + box.height) >= 4 && owner.y - (box.y + box.height) <= 12
        expect(left || above, id).toBe(true)
      }
      // 같은 세로줄에 겹치는 노드와는 위아래로 4 이상 떨어진다.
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
    expect(svg().querySelector('[class*="green"], [class*="red"], [class*="amber"], [class*="orange"], [class*="diagram-"]')).toBeNull()
  })

  // 요점: 두 메시지 모두 헤더 줄이 시작줄보다 아래, 빈 줄보다 위에 있다. 헤더 줄은 쌍점으로 끝나는 이름 칸과 값 칸이 틈 없이 이어지고,
  // 두 칸을 공백으로 이으면 본문의 예시 헤더 줄과 글자 하나까지 같다. 요청의 헤더를 고르면 응답 박스가, 응답의 헤더를 고르면 요청 박스가 흐려진다.
  it('헤더 줄은 시작줄 아래·빈 줄 위에 있고, 쌍점으로 끝나는 이름 칸과 값 칸을 이으면 본문의 헤더 줄이 된다', async () => {
    render(<HeaderFieldLinesDiagram />)
    const expectedHeaderLines: Record<string, string> = { request: 'Host: www.example.com', response: 'Content-Type: text/html; charset=utf-8' }
    const expectedStartLines: Record<string, string> = { request: 'GET /docs/guide HTTP/1.1', response: 'HTTP/1.1 200 OK' }
    for (const group of groupIds) {
      const [start, header, empty] = rows[group]
      const [name, value] = headerRows[group]
      expect(header).toEqual([name, value])
      expect(label(start[0]), group).toBe(expectedStartLines[group])
      expect(label(empty[0]), group).toBe('글자 없음')
      expect(label(name).endsWith(':'), name).toBe(true)
      expect(label(value).includes(':'), value).toBe(false)
      expect(`${label(name)} ${label(value)}`, group).toBe(expectedHeaderLines[group])
      expect(nodeBox(value).y).toBe(nodeBox(name).y)
      expect(nodeBox(value).x, `${name} → ${value}`).toBe(nodeBox(name).x + nodeBox(name).width)
      expect(nodeBox(name).y, group).toBeGreaterThan(nodeBox(start[0]).y + 32)
      expect(nodeBox(empty[0]).y, group).toBeGreaterThan(nodeBox(name).y + 32)
      // 줄의 첫 상자는 같은 세로줄에 선다.
      for (const row of rows[group]) expect(nodeBox(row[0]).x, `${group} ${row[0]}`).toBe(nodeBox(start[0]).x)
    }
    expect(nodeBox('res-body').y).toBeGreaterThan(nodeBox('res-empty').y + 32)

    await select('요청의 헤더')
    for (const id of members.response) expect(isBright(id), id).toBe(false)
    for (const id of headerRows.request) expect(isBright(id), id).toBe(true)
    await select('응답의 헤더')
    for (const id of members.request) expect(isBright(id), id).toBe(false)
    for (const id of headerRows.response) expect(isBright(id), id).toBe(true)

    const body = topics.find(({ id }) => id === topicId)!.concepts.find(({ id }) => id === anchorConceptId)!.paragraphs.join('\n')
    for (const phrase of [
      '요청 메시지의 첫째 줄은 시작줄 `GET /docs/guide HTTP/1.1`이다',
      '둘째 줄 `Host: www.example.com`은 헤더 줄이다',
      '쌍점 앞의 `Host`가 이름이고 쌍점 뒤의 `www.example.com`이 값으로',
      '셋째 줄은 빈 줄이고, 문서를 보내 달라는 이 요청은 실어 보낼 내용이 없어 여기서 메시지가 끝난다',
      '첫째 줄 `HTTP/1.1 200 OK`는 시작줄로',
      '둘째 줄 `Content-Type: text/html; charset=utf-8`은 헤더 줄이다',
      '쌍점 앞의 `Content-Type`이 이름이고, 쌍점 뒤의 `text/html; charset=utf-8` 전체가 값이다',
      '셋째 줄은 빈 줄이고, 그 아래부터 HTML 문서가 본문으로 이어진다',
    ]) expect(body, phrase).toContain(phrase)
  })
}

describe('HeaderFieldLinesDiagram', () => {
  describe('세로형', () => {
    layoutTests(false)
  })

  describe('가로형 (768px 이상)', () => {
    beforeEach(() => { mockMatchMedia(true) })
    afterEach(() => { vi.unstubAllGlobals() })

    layoutTests(true)

    it('노드·그룹·곁말 id 집합이 세로형과 같고, 고른 시나리오와 캡션이 폭이 바뀌어도 유지된다', async () => {
      const change = mockMatchMedia(false)
      const { container } = render(<HeaderFieldLinesDiagram />)
      expect(svg()).toHaveAttribute('viewBox', '0 0 280 474')
      const tallNodes = Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))
      const tallGroups = Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))
      const tallNotes = shownNotes()
      await select('응답의 헤더')
      const tallBright = nodeIds.filter(isBright)
      const caption = container.querySelector('figcaption')!.textContent

      change(true)

      expect(svg()).toHaveAttribute('viewBox', '0 0 440 396')
      expect(Array.from(svg().querySelectorAll('[data-node]'), (node) => node.getAttribute('data-node'))).toEqual(tallNodes)
      expect(Array.from(svg().querySelectorAll('[data-group]'), (group) => group.getAttribute('data-group'))).toEqual(tallGroups)
      expect(shownNotes()).toEqual(tallNotes)
      expect(screen.getByRole('button', { name: '응답의 헤더' })).toHaveAttribute('aria-pressed', 'true')
      expect(container.querySelector('figcaption')!.textContent).toBe(caption)
      expect(nodeIds.filter(isBright)).toEqual(tallBright)

      await select('요청의 헤더')
      change(false)
      expect(screen.getByRole('button', { name: '요청의 헤더' })).toHaveAttribute('aria-pressed', 'true')
      expect(nodeIds.filter(isBright)).toEqual(members.request)
    })
  })

  it('JSON과 컴포넌트의 시나리오 id가 같고 문구와 존재하는 근거 개념을 JSON에서 읽는다', () => {
    render(<HeaderFieldLinesDiagram />)
    const text = visualsByTopicId[topicId].diagrams['header-field-lines']
    const conceptIds = topics.find(({ id }) => id === topicId)!.concepts.map(({ id }) => id)
    expect(headerFieldLinesScenarios.map(({ id }) => id)).toEqual(text.scenarios.map(({ id }) => id))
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
      const scenario = headerFieldLinesScenarios.find(({ id }) => id === expected.id)!
      expect(wording).toEqual({ id: expected.id, label: expected.label, caption: expected.caption, sources: [anchorConceptId] })
      expect(scenario.label).toBe(wording.label)
      expect(scenario.caption).toBe(wording.caption)
      expect(scenario.nodes).toEqual(expected.nodes)
      expect(scenario.paths).toEqual([])
    }
    for (const source of [...text.sources, ...text.scenarios.flatMap(({ sources }) => sources)]) expect(conceptIds).toContain(source)
  })

  it.each([2, 4] as const)('공유 본문 h%i에서 HTTP 헤더 개념 본문 바로 뒤에 도식을 붙인다', (headingLevel) => {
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
